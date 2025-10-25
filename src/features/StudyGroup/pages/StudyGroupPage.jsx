import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDoc, updateDoc, setDoc, deleteDoc, where, limit, getDocs } from 'firebase/firestore';
import { db } from '../../../firebase.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useVoice } from '../../../context/VoiceContext.jsx';
import MessageList from '../components/MessageList.jsx';
import MessageInput from '../components/MessageInput.jsx';
import MessageSearch from '../components/MessageSearch.jsx';
import OnlineUsersList from '../components/OnlineUsersList.jsx';

import { updateLastActive } from '../utils/activityUtils.js';
import useSoundManager from '../../../hooks/useSoundManager.js';
import SkeletonStudyGroupPage from '../../../components/SkeletonStudyGroupPage.jsx';

const StudyGroupPage = () => {
  const { communityId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { playSound } = useSoundManager();
  const { isConnected, isMuted, speakingUsers, participants, joinVoiceChannel, leaveVoiceChannel, toggleMute } = useVoice();
  const [messages, setMessages] = useState([]);
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [community, setCommunity] = useState(null);
  const [isJoined, setIsJoined] = useState(false);
  const [loading, setLoading] = useState(true);
  const [membersCollapsed, setMembersCollapsed] = useState(true);
  const [replyingTo, setReplyingTo] = useState(null);
  const [showPinDropdown, setShowPinDropdown] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [userProfiles, setUserProfiles] = useState({});
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [lastMessageDoc, setLastMessageDoc] = useState(null);
  const [previousParticipants, setPreviousParticipants] = useState([]);
  const [lastReadMessageId, setLastReadMessageId] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const typingTimeoutRef = useRef(null);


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
    });

    return () => unsubscribe();
  }, [communityId, isJoined, currentUser.uid]);

  // Real-time pinned messages listener
  useEffect(() => {
    if (!isJoined || !communityId) return;

    const pinnedMessagesRef = collection(db, 'communities', communityId, 'studyGroupMessages');
    const pinnedQuery = query(
      pinnedMessagesRef,
      where('isPinned', '==', true),
      orderBy('pinnedAt', 'desc')
    );

    const unsubscribe = onSnapshot(pinnedQuery, (snapshot) => {
      const pinned = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPinnedMessages(pinned);
    });

    return () => unsubscribe();
  }, [communityId, isJoined]);

  // Real-time typing listener
  useEffect(() => {
    if (!isJoined || !communityId) return;

    const typingRef = collection(db, 'communities', communityId, 'typing');

    const unsubscribe = onSnapshot(typingRef, (snapshot) => {
      const typingData = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        typingData[doc.id] = data; // doc.id is the userId
      });
      setTypingUsers(typingData);
    });

    return () => unsubscribe();
  }, [communityId, isJoined]);



  const handleSendMessage = async (input) => {
    if (!input || !currentUser || !communityId) return;

    try {
      // Get current user data for username
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      const username = userDocSnap.exists() ? userDocSnap.data().username : 'Anonymous';

      const messagesRef = collection(db, 'communities', communityId, 'studyGroupMessages');

      // Check if input is a JSON string (for media/poll messages)
      let messageData;
      try {
        const parsed = JSON.parse(input);
        if (parsed && typeof parsed === 'object' && parsed.type) {
          // This is a structured message (media/poll)
          messageData = {
            authorId: currentUser.uid,
            username: username,
            type: parsed.type,
            createdAt: serverTimestamp(),
            ...parsed
          };
        } else {
          // This is regular text that happens to be JSON-parseable
          messageData = {
            authorId: currentUser.uid,
            username: username,
            text: input.trim(),
            createdAt: serverTimestamp()
          };
        }
      } catch (e) {
        // Not JSON, treat as regular text
        messageData = {
          authorId: currentUser.uid,
          username: username,
          text: input.trim(),
          createdAt: serverTimestamp()
        };
      }

      // Include reply context if replying to a message
      if (replyingTo) {
        messageData.replyTo = replyingTo.id;
        messageData.replyToData = {
          username: replyingTo.username,
          text: replyingTo.text || (replyingTo.type === 'media' ? 'Media message' : 'Message'),
          createdAt: replyingTo.createdAt
        };
      }

      await addDoc(messagesRef, messageData);

      // Clear reply state after successful send
      if (replyingTo) {
        setReplyingTo(null);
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

  const handleReplyTo = (message) => {
    setReplyingTo(message);
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
  };

  const handleTypingStart = async () => {
    if (!communityId || !currentUser) return;

    // Clear any existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    try {
      const typingRef = doc(db, 'communities', communityId, 'typing', currentUser.uid);
      await setDoc(typingRef, {
        userId: currentUser.uid,
        timestamp: serverTimestamp()
      });

      // Auto-stop typing after 3 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        handleTypingStop();
      }, 3000);
    } catch (error) {
      console.error('Error setting typing status:', error);
    }
  };

  const handleTypingStop = async () => {
    if (!communityId || !currentUser) return;

    // Clear the timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    try {
      const typingRef = doc(db, 'communities', communityId, 'typing', currentUser.uid);
      await deleteDoc(typingRef);
    } catch (error) {
      console.error('Error removing typing status:', error);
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

      await updateDoc(messageRef, {
        isPinned: !isCurrentlyPinned,
        pinnedAt: !isCurrentlyPinned ? serverTimestamp() : null,
        pinnedBy: !isCurrentlyPinned ? currentUser.uid : null
      });
    } catch (error) {
      console.error('Error pinning/unpinning message:', error);
    }
  };

  const handleAddReaction = async (messageId, emoji) => {
    if (!communityId || !currentUser) return;

    try {
      const messageRef = doc(db, 'communities', communityId, 'studyGroupMessages', messageId);
      const messageDoc = await getDoc(messageRef);

      if (!messageDoc.exists()) return;

      const messageData = messageDoc.data();
      const reactions = messageData.reactions || {};

      // Initialize emoji array if it doesn't exist
      if (!reactions[emoji]) {
        reactions[emoji] = [];
      }

      // Add user to emoji reactions if not already there
      if (!reactions[emoji].includes(currentUser.uid)) {
        reactions[emoji].push(currentUser.uid);

        await updateDoc(messageRef, {
          reactions: reactions
        });
      }
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  };

  const handleRemoveReaction = async (messageId, emoji) => {
    if (!communityId || !currentUser) return;

    try {
      const messageRef = doc(db, 'communities', communityId, 'studyGroupMessages', messageId);
      const messageDoc = await getDoc(messageRef);

      if (!messageDoc.exists()) return;

      const messageData = messageDoc.data();
      const reactions = messageData.reactions || {};

      // Remove user from emoji reactions
      if (reactions[emoji]) {
        reactions[emoji] = reactions[emoji].filter(userId => userId !== currentUser.uid);

        // Remove emoji if no users left
        if (reactions[emoji].length === 0) {
          delete reactions[emoji];
        }

        await updateDoc(messageRef, {
          reactions: reactions
        });
      }
    } catch (error) {
      console.error('Error removing reaction:', error);
    }
  };

  const handleScrollToMessage = (messageId) => {
    const messageElement = document.getElementById(`message-${messageId}`);
    if (messageElement) {
      messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
    );
  }

  return (
    <div className="w-full h-[calc(100vh-8rem)] bg-slate-900 rounded-xl overflow-hidden border border-slate-700/50 shadow-2xl relative">
      <div className="flex h-full">
        {/* Community Sidebar - Removed for cleaner UI */}

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-slate-900">
          {/* Unified Full-Width Header */}
          <div className={`${isConnected ? 'h-24' : 'h-16'} bg-gradient-to-r from-indigo-600/20 to-purple-600/20 flex items-center px-6 relative transition-all duration-300`}>
            {/* Community Info - Left Side */}
            <div className="flex items-center space-x-4">
              <div>
                <Link to={`/app/community/${communityId}`} className="text-xl font-bold text-white hover:text-blue-300 transition-colors cursor-pointer">{community.communityName}</Link>
                <p className="text-sm text-slate-300 font-medium">Study Group Chat</p>
              </div>
            </div>

            {/* Voice Controls - Center */}
            <div className="flex-1 flex justify-center">
              {isConnected ? (
                /* Connected: Simple Voice UI */
                <div className="flex items-center space-x-4">
                  {/* Voice Participants - Simple Horizontal Row */}
                  <div className="flex items-center space-x-2">
                    {participants.slice(0, 6).map((participant) => {
                      const isSpeaking = speakingUsers.has(participant.userId);
                      const isMuted = participant.isMuted;

                      return (
                        <div
                          key={participant.userId}
                          className={`relative w-8 h-8 rounded-full border-2 transition-all duration-300 ${
                            isSpeaking
                              ? 'border-green-400 shadow-lg shadow-green-400/50'
                              : 'border-slate-600'
                          } ${isMuted ? 'opacity-60' : ''}`}
                          title={`${participant.username}${isMuted ? ' (Muted)' : ''}`}
                        >
                          <img
                            src={participant.profilePictureUrl || '/default-avatar.png'}
                            alt={participant.username}
                            className="w-full h-full rounded-full object-cover"
                            onError={(e) => {
                              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(participant.username)}&background=6366f1&color=fff&size=32`;
                            }}
                          />
                          {/* Mute Indicator */}
                          {isMuted && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                              <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015 10a6 6 0 1112 0 6 6 0 01-1.523 4.89l-2.317-2.317A3.5 3.5 0 008.5 10a3.5 3.5 0 00-1.965 1.172l-2.317-2.317zM10 18a8 8 0 100-16 8 8 0 000 16zM7.708 5.293l2.317 2.317A3.5 3.5 0 0111.5 10a3.5 3.5 0 01-1.172 2.586l2.317 2.317A6 6 0 0015 10a6 6 0 00-7.292-5.707z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                          {/* Speaking Indicator */}
                          {isSpeaking && (
                            <div className="absolute inset-0 rounded-full border-2 border-green-400 animate-pulse"></div>
                          )}
                        </div>
                      );
                    })}
                    {participants.length > 6 && (
                      <span className="text-xs text-slate-400 bg-slate-700/50 px-2 py-1 rounded-full">
                        +{participants.length - 6}
                      </span>
                    )}
                  </div>

                  {/* Voice Controls */}
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={toggleMute}
                      className={`px-3 py-2 rounded-lg transition-colors flex items-center gap-2 text-sm ${
                        isMuted
                          ? 'bg-red-600 hover:bg-red-700 text-white'
                          : 'bg-green-600 hover:bg-green-700 text-white'
                      }`}
                      title={isMuted ? 'Unmute' : 'Mute'}
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        {isMuted ? (
                          <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015 10a6 6 0 1112 0 6 6 0 01-1.523 4.89l-2.317-2.317A3.5 3.5 0 008.5 10a3.5 3.5 0 00-1.965 1.172l-2.317-2.317zM10 18a8 8 0 100-16 8 8 0 000 16zM7.708 5.293l2.317 2.317A3.5 3.5 0 0111.5 10a3.5 3.5 0 01-1.172 2.586l2.317 2.317A6 6 0 0015 10a6 6 0 00-7.292-5.707z" clipRule="evenodd" />
                        ) : (
                          <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                        )}
                      </svg>
                      <span>{isMuted ? 'Unmute' : 'Mute'}</span>
                    </button>

                    <button
                      onClick={leaveVoiceChannel}
                      className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm"
                      title="Leave Voice Channel"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      <span>Leave</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Not Connected: Preview Mode */
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => joinVoiceChannel(communityId, community?.communityName)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm"
                    title="Join Voice Channel"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                    </svg>
                    <span>Join Voice</span>
                  </button>

                  {/* Preview Avatars */}
                  {participants.length > 0 && (
                    <div className="flex items-center space-x-1">
                      {participants.slice(0, 3).map((participant) => (
                        <div
                          key={participant.userId}
                          className="w-6 h-6 rounded-full border border-slate-600 overflow-hidden"
                          title={participant.username}
                        >
                          <img
                            src={participant.profilePictureUrl || '/default-avatar.png'}
                            alt={participant.username}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(participant.username)}&background=6366f1&color=fff&size=24`;
                            }}
                          />
                        </div>
                      ))}
                      {participants.length > 3 && (
                        <span className="text-xs text-slate-400 bg-slate-700/50 px-2 py-1 rounded-full">
                          +{participants.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Chat Controls - Right Side */}
            <div className="flex items-center space-x-3">
              {/* Unread Messages Counter */}
              {(() => {
                const unreadCount = messages.length > 0 && lastReadMessageId
                  ? messages.filter(msg => msg.id > lastReadMessageId && msg.authorId !== currentUser.uid).length
                  : 0;
                return unreadCount > 0 ? (
                  <div className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full font-medium">
                    {unreadCount} new
                  </div>
                ) : null;
              })()}

              <div className="text-xs text-slate-400">
                {community.numMembers} members
              </div>

              {/* Pin Dropdown Button */}
              {pinnedMessages.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setShowPinDropdown(!showPinDropdown)}
                    className="relative text-slate-400 hover:text-yellow-400 p-1.5 rounded hover:bg-slate-700/50 transition-colors"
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

              {/* Search Button */}
              <button
                onClick={() => setShowSearch(true)}
                className="text-slate-400 hover:text-white p-1.5 rounded hover:bg-slate-700/50 transition-colors"
                title="Search messages"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>

              <button
                onClick={() => setMembersCollapsed(!membersCollapsed)}
                className="text-slate-400 hover:text-white p-1.5 rounded hover:bg-slate-700/50 transition-colors"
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
              pinnedMessages={pinnedMessages}
              currentUserId={currentUser.uid}
              communityId={communityId}
              onEditMessage={handleEditMessage}
              onDeleteMessage={handleDeleteMessage}
              onPinMessage={handlePinMessage}
              onAddReaction={handleAddReaction}
              onRemoveReaction={handleRemoveReaction}
              onReplyTo={handleReplyTo}
              onScrollToMessage={handleScrollToMessage}
              typingUsers={typingUsers}
              userProfiles={userProfiles}
              lastReadMessageId={lastReadMessageId}
            />
          </div>

          {/* Message Input */}
          <div className="bg-slate-800 p-4 border-t border-slate-700">
            <MessageInput
              onSendMessage={handleSendMessage}
              replyingTo={replyingTo}
              onCancelReply={handleCancelReply}
              onTypingStart={handleTypingStart}
              onTypingStop={handleTypingStop}
            />
          </div>
        </div>

        {/* Right Sidebar - Study Buddies (Collapsible) */}
        <div className={`bg-slate-800 border-l border-slate-700 transition-all duration-300 ease-in-out ${membersCollapsed ? 'w-0 overflow-hidden opacity-0' : 'w-56 opacity-100'}`}>
          <div className={`${isConnected ? 'h-24' : 'h-16'} bg-gradient-to-r from-indigo-600/20 to-purple-600/20 flex items-center px-3 transition-all duration-300`}>
            <h3 className="text-white font-semibold text-sm">Study Buddies — {community.numMembers}</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <OnlineUsersList communityId={communityId} />
          </div>
        </div>
      </div>

      {/* Message Search Overlay */}
      <MessageSearch
        messages={messages}
        onJumpToMessage={handleScrollToMessage}
        isOpen={showSearch}
        onClose={() => setShowSearch(false)}
      />
    </div>
  );
};

export default StudyGroupPage;
