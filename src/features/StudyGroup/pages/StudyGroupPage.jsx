import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../../firebase.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import MessageList from '../components/MessageList.jsx';
import MessageInput from '../components/MessageInput.jsx';
import OnlineUsersList from '../components/OnlineUsersList.jsx';
import VoiceChannel from '../components/VoiceChannel.jsx';
import { updateLastActive } from '../utils/activityUtils.js';
import useSoundManager from '../../../hooks/useSoundManager.js';
import SkeletonStudyGroupPage from '../../../components/SkeletonStudyGroupPage.jsx';

const StudyGroupPage = () => {
  const { communityId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { playSound } = useSoundManager();
  const [messages, setMessages] = useState([]);
  const [community, setCommunity] = useState(null);
  const [isJoined, setIsJoined] = useState(false);
  const [loading, setLoading] = useState(true);
  const [membersCollapsed, setMembersCollapsed] = useState(false);
  const messagesEndRef = useRef(null);

  // Memoize VoiceChannel to prevent unnecessary re-renders
  const memoizedVoiceChannel = useMemo(() => (
    <VoiceChannel communityId={communityId} communityName={community?.communityName} />
  ), [communityId, community?.communityName]);

  // Check membership and fetch community data
  useEffect(() => {
    const checkAccess = async () => {
      if (!currentUser || !communityId) {
        navigate('/app');
        return;
      }

      try {
        // Check if user is member
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          const joined = Array.isArray(userData.joinedCommunitiesIDs) &&
                         userData.joinedCommunitiesIDs.includes(communityId);
          setIsJoined(joined);

          if (!joined) {
            navigate(`/app/community/${communityId}`);
            return;
          }
        }

        // Fetch community data
        const communityDocRef = doc(db, 'communities', communityId);
        const communityDocSnap = await getDoc(communityDocRef);
        if (communityDocSnap.exists()) {
          setCommunity({ id: communityDocSnap.id, ...communityDocSnap.data() });
        } else {
          navigate('/app');
        }
      } catch (error) {
        console.error('Error checking access:', error);
        navigate('/app');
      } finally {
        setLoading(false);
      }
    };

    checkAccess();
  }, [communityId, currentUser, navigate]);

  // Update last active when user visits the study group
  useEffect(() => {
    if (!isJoined || !communityId || !currentUser) return;

    updateLastActive(communityId, currentUser.uid);
  }, [communityId, isJoined, currentUser]);

  // Real-time message listener
  useEffect(() => {
    if (!isJoined || !communityId) return;

    const messagesRef = collection(db, 'communities', communityId, 'studyGroupMessages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newMessages = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      setMessages(prevMessages => {
        // Check for new incoming messages (not from current user)
        const genuinelyNewMessages = newMessages.filter(msg =>
          !prevMessages.find(existing => existing.id === msg.id) &&
          msg.authorId !== currentUser.uid
        );

        if (genuinelyNewMessages.length > 0) {
          playSound('message_received');
        }

        return newMessages;
      });
      scrollToBottom();
    });

    return () => unsubscribe();
  }, [communityId, isJoined, currentUser.uid]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (text) => {
    if (!text.trim() || !currentUser || !communityId) return;

    try {
      // Get current user data for username
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      const username = userDocSnap.exists() ? userDocSnap.data().username : 'Anonymous';

      const messagesRef = collection(db, 'communities', communityId, 'studyGroupMessages');
      await addDoc(messagesRef, {
        authorId: currentUser.uid,
        username: username,
        text: text.trim(),
        createdAt: serverTimestamp()
      });

      // Play message sent sound
      playSound('message_sent');

      // Update last active when sending message
      await updateLastActive(communityId, currentUser.uid);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleEditMessage = async (messageId, newText) => {
    if (!newText.trim() || !communityId) return;

    try {
      const messageRef = doc(db, 'communities', communityId, 'studyGroupMessages', messageId);
      await updateDoc(messageRef, {
        text: newText.trim(),
        editedAt: serverTimestamp(),
        editedBy: currentUser.uid
      });
    } catch (error) {
      console.error('Error editing message:', error);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!communityId) return;

    try {
      const messageRef = doc(db, 'communities', communityId, 'studyGroupMessages', messageId);
      await updateDoc(messageRef, {
        deleted: true,
        deletedAt: serverTimestamp(),
        deletedBy: currentUser.uid
      });
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  if (loading) {
    return <SkeletonStudyGroupPage />;
  }

  if (!isJoined || !community) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-200 mb-2">Access Denied</h2>
          <p className="text-gray-400">You must be a member of this community to join the study group.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-[calc(100vh-8rem)] bg-slate-900 rounded-xl overflow-hidden border border-slate-700/50 shadow-2xl">
      <div className="flex h-full">
        {/* Left Sidebar - Study Group Info + Voice Chat */}
        <div className="w-64 min-w-64 max-w-80 bg-slate-800 flex flex-col border-r border-slate-700">
          {/* Study Group Header */}
          <div className="p-6 border-b border-slate-700 bg-gradient-to-r from-indigo-600/20 to-purple-600/20">
            <h2 className="text-xl font-bold text-white mb-1">{community.communityName}</h2>
            <p className="text-sm text-slate-300 font-medium">Study Group Chat</p>
            <div className="mt-2 w-12 h-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"></div>
          </div>

          {/* Voice Chat Section */}
          {memoizedVoiceChannel}
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-slate-900">
          {/* Chat Header */}
          <div className="h-12 bg-slate-800 border-b border-slate-700 flex items-center px-4">
            <div className="flex items-center">
              <span className="text-lg text-white mr-2">#</span>
              <span className="text-white font-semibold">general</span>
            </div>
            <div className="ml-auto flex items-center space-x-3">
              <div className="text-xs text-slate-400">
                {community.numMembers} members
              </div>
              <button
                onClick={() => setMembersCollapsed(!membersCollapsed)}
                className="text-slate-400 hover:text-white p-1.5 rounded hover:bg-slate-700 transition-colors"
                title={membersCollapsed ? "Show Members" : "Hide Members"}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto bg-slate-900 p-4">
            <MessageList
              messages={messages}
              currentUserId={currentUser.uid}
              onEditMessage={handleEditMessage}
              onDeleteMessage={handleDeleteMessage}
            />
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <div className="bg-slate-800 p-4 border-t border-slate-700">
            <MessageInput onSendMessage={handleSendMessage} />
          </div>
        </div>

        {/* Right Sidebar - Members (Collapsible) */}
        <div className={`bg-slate-800 border-l border-slate-700 transition-all duration-300 ease-in-out ${membersCollapsed ? 'w-0 overflow-hidden opacity-0' : 'w-56 opacity-100'}`}>
          <div className="h-12 border-b border-slate-700 flex items-center px-3">
            <h3 className="text-white font-semibold text-sm">Online — {community.numMembers}</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <OnlineUsersList communityId={communityId} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudyGroupPage;
