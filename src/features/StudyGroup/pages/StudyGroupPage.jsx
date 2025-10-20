import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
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
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [community, setCommunity] = useState(null);
  const [isJoined, setIsJoined] = useState(false);
  const [loading, setLoading] = useState(true);
  const [membersCollapsed, setMembersCollapsed] = useState(false);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [showPinDropdown, setShowPinDropdown] = useState(false);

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
          // Auto-scroll only if user is near bottom
          if (isNearBottom) {
            setTimeout(() => scrollToBottom(), 100);
          }
        }

        return newMessages;
      });
    });

    return () => unsubscribe();
  }, [communityId, isJoined, currentUser.uid]);

  // Pinned messages listener
  useEffect(() => {
    if (!isJoined || !communityId) return;

    const messagesRef = collection(db, 'communities', communityId, 'studyGroupMessages');
    const q = query(messagesRef, orderBy('pinnedAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const pinnedMsgs = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        .filter(msg => msg.isPinned && !msg.deleted)
        .slice(0, 5); // Limit to 5 pinned messages

      setPinnedMessages(pinnedMsgs);
    });

    return () => unsubscribe();
  }, [communityId, isJoined]);

  // Scroll event listener to track user position
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
      setIsNearBottom(distanceFromBottom < 100); // Within 100px of bottom
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-scroll to bottom on initial load
  useEffect(() => {
    if (messages.length > 0 && !hasScrolledToBottom) {
      // Small delay to ensure DOM is updated
      setTimeout(() => {
        scrollToBottom();
        setHasScrolledToBottom(true);
      }, 100);
    }
  }, [messages.length, hasScrolledToBottom]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (messageData) => {
    if (!currentUser || !communityId) return;

    try {
      // Get current user data for username
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      const username = userDocSnap.exists() ? userDocSnap.data().username : 'Anonymous';

      const messagesRef = collection(db, 'communities', communityId, 'studyGroupMessages');

      // Base message data
      const baseMessage = {
        authorId: currentUser.uid,
        username: username,
        createdAt: serverTimestamp()
      };

      // Handle different message types
      if (typeof messageData === 'string') {
        // Regular text message
        if (!messageData.trim()) return;
        await addDoc(messagesRef, {
          ...baseMessage,
          type: 'text',
          text: messageData.trim()
        });
      } else if (messageData.type === 'media') {
        await addDoc(messagesRef, {
          ...baseMessage,
          type: 'media',
          text: messageData.caption || '',
          mediaUrl: messageData.mediaUrl,
          mediaName: messageData.mediaName,
          mediaSize: messageData.mediaSize,
          mediaType: messageData.mediaType
        });
      } else if (messageData.type === 'poll') {
        await addDoc(messagesRef, {
          ...baseMessage,
          type: 'poll',
          text: messageData.pollQuestion,
          pollQuestion: messageData.pollQuestion,
          pollOptions: messageData.pollOptions,
          pollMultiple: messageData.pollMultiple,
          pollEndsAt: messageData.pollEndsAt || null
        });
      }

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

  const handlePinMessage = async (messageId) => {
    if (!communityId) return;

    try {
      const messageRef = doc(db, 'communities', communityId, 'studyGroupMessages', messageId);
      const messageDoc = await getDoc(messageRef);

      if (!messageDoc.exists()) return;

      const messageData = messageDoc.data();
      const isCurrentlyPinned = messageData.isPinned;

      // Check if we're trying to pin and already have 5 pinned messages
      if (!isCurrentlyPinned && pinnedMessages.length >= 5) {
        // Could show a toast here, but for now just prevent
        return;
      }

      await updateDoc(messageRef, {
        isPinned: !isCurrentlyPinned,
        pinnedAt: !isCurrentlyPinned ? serverTimestamp() : null,
        pinnedBy: !isCurrentlyPinned ? currentUser.uid : null
      });
    } catch (error) {
      console.error('Error pinning/unpinning message:', error);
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
            <Link to={`/app/community/${communityId}`} className="text-xl font-bold text-white mb-1 hover:text-blue-300 transition-colors cursor-pointer">{community.communityName}</Link>
            <p className="text-sm text-slate-300 font-medium">Study Group Chat</p>
            <div className="mt-2 w-12 h-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"></div>
          </div>

          {/* Voice Chat Section */}
          {memoizedVoiceChannel}
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-slate-900">
          {/* Chat Header */}
          <div className="h-12 bg-slate-800 border-b border-slate-700 flex items-center px-4 relative">
           
            <div className="ml-auto flex items-center space-x-3">
              <div className="text-xs text-slate-400">
                {community.numMembers} members
              </div>

              {/* Pin Dropdown Button */}
              {pinnedMessages.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setShowPinDropdown(!showPinDropdown)}
                    className="relative text-slate-400 hover:text-yellow-400 p-1.5 rounded hover:bg-slate-700 transition-colors"
                    title="View pinned messages"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    {pinnedMessages.length > 0 && (
                      <span className="absolute -top-1 -right-1 bg-yellow-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                        {pinnedMessages.length}
                      </span>
                    )}
                  </button>

                  {/* Pin Dropdown */}
                  {showPinDropdown && (
                    <div className="absolute right-0 top-full mt-1 w-80 bg-slate-800 border border-slate-600 rounded-lg shadow-xl z-50 max-h-96 overflow-y-auto">
                      <div className="p-3 border-b border-slate-600">
                        <h3 className="text-white font-semibold text-sm">Pinned Messages</h3>
                        <p className="text-slate-400 text-xs">Click a message to jump to it</p>
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {pinnedMessages.map((message) => {
                          const userProfile = {}; // We could fetch this, but for now just use message data
                          const displayName = message.username || 'Anonymous';

                          return (
                            <div
                              key={message.id}
                              className="p-3 border-b border-slate-700/50 hover:bg-slate-700/50 cursor-pointer transition-colors"
                              onClick={() => {
                                // Find and scroll to the message
                                const messageElement = document.getElementById(`message-${message.id}`);
                                if (messageElement) {
                                  messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                  setShowPinDropdown(false);
                                }
                              }}
                            >
                              <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0 mt-0.5">
                                  <svg className="w-3 h-3 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                  </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-baseline space-x-2 mb-1">
                                    <span className="font-semibold text-gray-200 text-sm">
                                      {displayName}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                      {message.createdAt?.toDate ? message.createdAt.toDate().toLocaleDateString() : 'Unknown'}
                                    </span>
                                  </div>
                                  <p className="text-gray-300 text-sm leading-relaxed break-words line-clamp-2">
                                    {message.text}
                                  </p>
                                </div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handlePinMessage(message.id);
                                  }}
                                  className="p-1 text-yellow-400 hover:text-yellow-300 transition-colors opacity-60 hover:opacity-100 flex-shrink-0"
                                  title="Unpin message"
                                >
                                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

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
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto bg-slate-900 p-4">
            <MessageList
              messages={messages}
              pinnedMessages={pinnedMessages}
              currentUserId={currentUser.uid}
              communityId={communityId}
              onEditMessage={handleEditMessage}
              onDeleteMessage={handleDeleteMessage}
              onPinMessage={handlePinMessage}
            />
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <div className="bg-slate-800 p-4 border-t border-slate-700">
            <MessageInput onSendMessage={handleSendMessage} />
          </div>
        </div>

        {/* Right Sidebar Container - Fixed width when expanded */}
        {!membersCollapsed && (
          <div className="w-56 bg-slate-800 border-l border-slate-700">
            <div className="h-12 border-b border-slate-700 flex items-center px-3">
              <h3 className="text-white font-semibold text-sm">Online — {community.numMembers}</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              <OnlineUsersList communityId={communityId} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudyGroupPage;
