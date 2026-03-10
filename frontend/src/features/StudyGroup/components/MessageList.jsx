import React, { useState, useEffect, useRef } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebase.jsx';
import { Edit2, Trash2, Check, X, Pin, Smile, MessageCircle } from 'lucide-react';
import PollMessage from './PollMessage.jsx';
import VoiceMessagePlayer from './VoiceMessagePlayer.jsx';
import ImageViewer from '../../../components/ImageViewer.jsx';
import { useToast } from '../../../context/ToastContext.jsx';
import PinnedMessagesModal from './PinnedMessagesModal.jsx';
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';
import { formatDiscordTimestamp, groupMessagesByDate, formatDateSeparator } from '../../../utils/timestampUtils.js';

const MessageList = ({
  messages,
  pinnedMessages = [],
  currentUserId,
  communityId,
  onEditMessage,
  onDeleteMessage,
  onPinMessage,
  onAddReaction,
  onRemoveReaction,
  onReplyTo,
  onScrollToMessage,
  typingUsers = {},
  userProfiles: passedUserProfiles = {},
  showRecentPin = true,
  lastReadMessageId
}) => {
  const [fetchedUserProfiles, setFetchedUserProfiles] = useState({});
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [pinnedModalOpen, setPinnedModalOpen] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const { confirm } = useToast();
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);

  // Smart auto-scroll: only scroll if user is near bottom
  const scrollToBottom = () => {
    if (messagesEndRef.current && isNearBottom) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Track scroll position to determine if user is near bottom
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;

    const container = scrollContainerRef.current;
    const threshold = 100; // pixels from bottom
    const isNearBottomNow = container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
    setIsNearBottom(isNearBottomNow);
  };

  // Auto-scroll when new messages arrive (only if user is near bottom)
  useEffect(() => {
    scrollToBottom();
  }, [messages, isNearBottom]);

  // Fetch profile pictures for unique users
  useEffect(() => {
    const fetchUserProfiles = async () => {
      const uniqueUserIds = [...new Set(messages.map(message => message.authorId).filter(Boolean))];
      const profiles = {};

      for (const userId of uniqueUserIds) {
        if (!fetchedUserProfiles[userId]) {
          try {
            const userDoc = await getDoc(doc(db, 'users', userId));
            if (userDoc.exists()) {
              const data = userDoc.data();
              profiles[userId] = {
                profilePictureUrl: data.profilePictureUrl,
                username: data.username
              };
            }
          } catch (err) {
            console.error('Error fetching user profile:', err);
          }
        }
      }

      if (Object.keys(profiles).length > 0) {
        setFetchedUserProfiles(prev => ({ ...prev, ...profiles }));
      }
    };

    if (messages.length > 0) fetchUserProfiles();
  }, [messages, fetchedUserProfiles]);

  const handleEditClick = (msg) => {
    setEditingMessageId(msg.id);
    setEditText(msg.text || '');
  };

  const handleEditSave = () => {
    if (editText.trim() && editingMessageId) {
      onEditMessage(editingMessageId, editText.trim());
      setEditingMessageId(null);
      setEditText('');
    }
  };

  const handleEditCancel = () => {
    setEditingMessageId(null);
    setEditText('');
  };

  const handleDeleteClick = async (messageId) => {
    const confirmed = await confirm(
      'Are you sure you want to delete this message? This action cannot be undone.',
      { type: 'error', confirmText: 'Delete', cancelText: 'Cancel' }
    );
    if (confirmed) onDeleteMessage(messageId);
  };

  const handleEmojiSelect = (emoji, messageId) => {
    onAddReaction?.(messageId, emoji.native);
    setShowEmojiPicker(null);
  };

  const handleReactionClick = (messageId, emoji) => {
    const message = messages.find(msg => msg.id === messageId);
    if (!message || !message.reactions) return;

    const userReacted = message.reactions[emoji]?.includes(currentUserId);
    if (userReacted) {
      onRemoveReaction?.(messageId, emoji);
    } else {
      onAddReaction?.(messageId, emoji);
    }
  };

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400">
        <div className="text-center">
          <p className="text-lg mb-2">Welcome to the Study Group!</p>
          <p className="text-sm">Be the first to send a message.</p>
        </div>
      </div>
    );
  }

  // Group messages by date for date separators
  const groupedMessages = groupMessagesByDate(messages);

  // Group consecutive messages from same user (Discord-style)
  const groupConsecutiveMessages = (messages) => {
    if (!messages.length) return [];

    const groups = [];
    let currentGroup = [messages[0]];

    for (let i = 1; i < messages.length; i++) {
      const currentMessage = messages[i];
      const previousMessage = messages[i - 1];

      // Check if messages should be grouped
      const sameAuthor = currentMessage.authorId === previousMessage.authorId;
      const timeDiff = currentMessage.createdAt?.toMillis ?
        (currentMessage.createdAt.toMillis() - previousMessage.createdAt.toMillis()) / 1000 / 60 : 0; // minutes
      const withinTimeWindow = timeDiff < 5; // 5 minutes
      const noInterruptingElements = !currentMessage.replyTo && !previousMessage.replyTo &&
                                    !currentMessage.isPinned && !previousMessage.isPinned;

      if (sameAuthor && withinTimeWindow && noInterruptingElements) {
        // Add to current group
        currentGroup.push(currentMessage);
      } else {
        // Start new group
        groups.push(currentGroup);
        currentGroup = [currentMessage];
      }
    }

    // Add the last group
    groups.push(currentGroup);

    return groups;
  };

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto relative"
    >
      <div className="space-y-4">
        {Object.entries(groupedMessages).map(([dateKey, dayMessages]) => (
          <React.Fragment key={dateKey}>
            {/* Date Separator */}
            <div className="flex items-center justify-center my-4">
              <div className="bg-slate-700/50 border border-slate-600/50 rounded-full px-4 py-1">
                <span className="text-xs text-slate-300 font-medium">
                  {formatDateSeparator(dateKey)}
                </span>
              </div>
            </div>

            {/* Messages for this date - Grouped by consecutive author */}
            {groupConsecutiveMessages(dayMessages).map((messageGroup, groupIndex) => {
              const firstMessage = messageGroup[0];
              const userProfile = passedUserProfiles[firstMessage.authorId] || fetchedUserProfiles[firstMessage.authorId];
              const displayName = userProfile?.username || firstMessage.username || 'Anonymous';
              const profilePic = userProfile?.profilePictureUrl;
              const isOwn = firstMessage.authorId === currentUserId;

              return (
                <React.Fragment key={`group-${firstMessage.id}`}>
                  {/* New Message Marker - Show for first message in group */}
                  {(() => {
                    const firstMessageIndex = dayMessages.findIndex(msg => msg.id === firstMessage.id);
                    const isFirstUnread = lastReadMessageId && firstMessage.id > lastReadMessageId &&
                      !dayMessages.slice(0, firstMessageIndex).some(prevMsg => prevMsg.id > lastReadMessageId);
                    return isFirstUnread ? (
                      <div className="flex items-center justify-center my-4">
                        <div className="bg-blue-600 text-white text-xs px-3 py-1 rounded-full font-medium flex items-center space-x-2">
                          <span>NEW</span>
                          <div className="w-1 h-1 bg-white rounded-full animate-pulse"></div>
                        </div>
                      </div>
                    ) : null;
                  })()}

                  {/* Render each message in the group */}
                  {messageGroup.map((message, messageIndex) => {
                    const isEditing = editingMessageId === message.id;
                    const isDeleted = message.deleted;
                    const isCardMessage = message.type === 'media' || message.type === 'poll' || message.type === 'voice';
                    const isFirstInGroup = messageIndex === 0;

                    if (isDeleted && !isOwn) return null;

                    return (
                      <div
                        key={message.id}
                        id={`message-${message.id}`}
                        className={`flex items-start group relative ${isFirstInGroup ? 'mb-1' : 'mb-0.5'}`}
                      >
                        {/* Avatar - Only show for first message in group */}
                        {isFirstInGroup && (
                          <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden mr-3">
                            {profilePic ? (
                              <img
                                src={profilePic}
                                alt={displayName}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  // Fallback to initial if image fails to load
                                  e.target.style.display = 'none';
                                  e.target.parentElement.innerHTML = displayName.charAt(0).toUpperCase();
                                  e.target.parentElement.className = 'w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0';
                                }}
                              />
                            ) : (
                              <div className="w-full h-full bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                                {displayName.charAt(0).toUpperCase() || '?'}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Spacer for non-first messages */}
                        {!isFirstInGroup && <div className="w-10 mr-3" />}

                        {/* Message Content */}
                        <div className="flex-1 min-w-0">
                          {/* Message Header - Only show for first message in group */}
                          {isFirstInGroup && (
                            <div className="flex items-baseline space-x-2 mb-1">
                              <span className="font-semibold text-gray-200 text-sm">{displayName}</span>
                              <span className="text-xs text-gray-400">{formatDiscordTimestamp(message.createdAt)}</span>
                              {message.editedAt && <span className="text-xs text-gray-400 italic">(edited)</span>}
                              {message.isPinned && (
                                <svg className="w-3 h-3 text-yellow-400" fill="currentColor" viewBox="0 0 20 20" title="Pinned message">
                                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                </svg>
                              )}
                            </div>
                          )}

                          {/* Reply Context */}
                          {message.replyTo && message.replyToData && (
                            <div className="mt-2 mb-2">
                              <button
                                onClick={() => onScrollToMessage?.(message.replyTo)}
                                className="flex items-center space-x-2 bg-purple-900/20 border border-purple-600/30 rounded-lg p-2 hover:bg-purple-900/30 transition-colors cursor-pointer w-full text-left"
                              >
                                <div className="flex-shrink-0">
                                  <svg className="w-3 h-3 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M7.707 3.293a1 1 0 010 1.414L5.414 7H11a7 7 0 017 7v2a1 1 0 11-2 0v-2a5 5 0 00-5-5H5.414l2.293 2.293a1 1 0 11-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-purple-300 font-medium truncate">
                                    {message.replyToData.username || 'Anonymous'}
                                  </p>
                                  <p className="text-xs text-gray-400 truncate">
                                    {message.replyToData.text || 'Media message'}
                                  </p>
                                </div>
                              </button>
                            </div>
                          )}

                          {/* Message Content - Soft Card Style */}
                          <>
                            {isDeleted ? (
                              <div className="p-0 m-0">
                                <p className="text-gray-500 italic text-sm m-0">This message was deleted</p>
                              </div>
                            ) : isEditing ? (
                              <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-3">
                                <div className="flex items-center space-x-2">
                                  <input
                                    type="text"
                                    value={editText}
                                    onChange={(e) => setEditText(e.target.value)}
                                    className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded text-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleEditSave();
                                      if (e.key === 'Escape') handleEditCancel();
                                    }}
                                    autoFocus
                                  />
                                  <button onClick={handleEditSave} className="p-1 text-green-400 hover:text-green-300"><Check size={16} /></button>
                                  <button onClick={handleEditCancel} className="p-1 text-red-400 hover:text-red-300"><X size={16} /></button>
                                </div>
                              </div>
                            ) : isCardMessage ? (
                            /* Card Style for Polls and Media */
                            <div className="bg-gradient-to-r from-slate-800/80 to-slate-800/60 border border-slate-700/50 rounded-lg p-3 shadow-sm">
                              {/* Message Content - Handle different types */}
                              {message.type === 'media' ? (
                                /* Media Message */
                                <div className="space-y-2">
                                  {message.fileType?.startsWith('image/') ? (
                                    <div className="relative">
                                      <img
                                        src={message.fileUrl}
                                        alt={message.fileName}
                                        className="max-w-full max-h-96 rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                                        onClick={() => {
                                          setSelectedImage(message.fileUrl);
                                          setImageViewerOpen(true);
                                        }}
                                        onError={(e) => {
                                          e.target.src = '/placeholder-image.png';
                                        }}
                                      />
                                      <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                                        {message.fileName}
                                      </div>
                                    </div>
                                  ) : (
                                    /* File Message */
                                    <div className="flex items-center space-x-3 p-3 bg-slate-700/50 rounded-lg">
                                      <div className="flex-shrink-0">
                                        <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                        </svg>
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-200 truncate">
                                          {message.fileName}
                                        </p>
                                        <p className="text-xs text-gray-400">
                                          {(message.fileSize / 1024 / 1024).toFixed(2)} MB
                                        </p>
                                      </div>
                                      <a
                                        href={message.fileUrl}
                                        download={message.fileName}
                                        className="flex-shrink-0 p-2 text-gray-400 hover:text-white hover:bg-slate-600 rounded transition-colors"
                                        title="Download file"
                                      >
                                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                          <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                                        </svg>
                                      </a>
                                    </div>
                                  )}
                                </div>
                              ) : message.type === 'poll' ? (
                                /* Poll Message */
                                <PollMessage
                                  pollData={message}
                                  messageId={message.id}
                                  currentUserId={currentUserId}
                                  communityId={communityId}
                                />
                              ) : message.type === 'voice' ? (
                                /* Voice Message Player */
                                <VoiceMessagePlayer
                                  audioUrl={message.fileUrl}
                                  duration={message.duration}
                                />
                              ) : null}

                              {/* Message Actions - Hover Menu */}
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end space-x-1 mt-2">
                                <button
                                  onClick={() => onReplyTo?.(message)}
                                  className="p-1 text-gray-400 hover:text-blue-400 transition-colors rounded"
                                  title="Reply to message"
                                >
                                  <MessageCircle size={14} />
                                </button>

                                <button
                                  onClick={() => setShowEmojiPicker(showEmojiPicker === message.id ? null : message.id)}
                                  className="p-1 text-gray-400 hover:text-yellow-400 transition-colors rounded"
                                  title="Add reaction"
                                >
                                  <Smile size={14} />
                                </button>

                                {isOwn && message.type !== 'poll' && (
                                  <>
                                    <button
                                      onClick={() => handleEditClick(message)}
                                      className="p-1 text-gray-400 hover:text-gray-200 transition-colors rounded"
                                      title="Edit message"
                                    >
                                      <Edit2 size={14} />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteClick(message.id)}
                                      className="p-1 text-gray-400 hover:text-red-400 transition-colors rounded"
                                      title="Delete message"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </>
                                )}

                                <button
                                  onClick={() => onPinMessage?.(message.id)}
                                  className={`p-1 transition-colors rounded ${message.isPinned ? 'text-yellow-400' : 'text-gray-400 hover:text-yellow-400'}`}
                                  title={message.isPinned ? 'Unpin message' : 'Pin message'}
                                >
                                  <Pin size={14} />
                                </button>
                              </div>

                              {/* Emoji Picker */}
                              {showEmojiPicker === message.id && (
                                <div className="mt-2">
                                  <Picker
                                    data={data}
                                    onEmojiSelect={(emoji) => {
                                      onAddReaction?.(message.id, emoji.native);
                                      setShowEmojiPicker(null);
                                    }}
                                    theme="dark"
                                    previewPosition="none"
                                    skinTonePosition="none"
                                  />
                                </div>
                              )}

                              {/* Enhanced Reactions Display with Avatars */}
                              {message.reactions && Object.keys(message.reactions).length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {Object.entries(message.reactions).map(([emoji, users]) => {
                                    // Get user profiles for tooltip
                                    const reactionUsers = users.map(userId => {
                                      const userProfile = passedUserProfiles[userId] || fetchedUserProfiles[userId];
                                      return {
                                        userId,
                                        username: userProfile?.username || 'Unknown',
                                        avatar: userProfile?.profilePictureUrl
                                      };
                                    });

                                    const tooltipText = reactionUsers
                                      .map(user => user.username)
                                      .join(', ');

                                    return (
                                      <div key={emoji} className="relative group">
                                        <button
                                          onClick={() => onRemoveReaction?.(message.id, emoji)}
                                          className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs transition-colors ${users.includes(currentUserId) ? 'bg-blue-600/30 border border-blue-500/50' : 'bg-slate-700/50 hover:bg-slate-600/50'}`}
                                          title={tooltipText}
                                        >
                                          <span>{emoji}</span>
                                          <span className="text-gray-400">{users.length}</span>
                                        </button>

                                        {/* Enhanced Tooltip with Avatars */}
                                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                                          <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-xl min-w-max">
                                            <div className="text-xs text-slate-300 font-medium mb-2">
                                              {users.length} reaction{users.length > 1 ? 's' : ''}
                                            </div>
                                            <div className="flex flex-wrap gap-2 max-w-xs">
                                              {reactionUsers.slice(0, 6).map((user) => (
                                                <div key={user.userId} className="flex items-center space-x-2">
                                                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 overflow-hidden bg-indigo-600">
                                                    {user.avatar ? (
                                                      <img
                                                        src={user.avatar}
                                                        alt={user.username}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                          e.target.style.display = 'none';
                                                          e.target.parentElement.innerHTML = user.username.charAt(0).toUpperCase();
                                                          e.target.parentElement.className = 'w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0';
                                                        }}
                                                      />
                                                    ) : (
                                                      <span>{user.username.charAt(0).toUpperCase()}</span>
                                                    )}
                                                  </div>
                                                  <span className="text-xs text-slate-200 truncate max-w-20">
                                                    {user.username}
                                                  </span>
                                                </div>
                                              ))}
                                              {reactionUsers.length > 6 && (
                                                <div className="text-xs text-slate-400 self-center">
                                                  +{reactionUsers.length - 6} more
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ) : (
                            /* Plain Style for Text Messages */
                            <div className="p-0 m-0">
                              {/* Text Message */}
                              <p className="text-gray-300 text-sm leading-tight break-words m-0">
                                {message.text}
                              </p>

                              {/* Message Actions - Hover Menu */}
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end space-x-1 absolute right-0 top-0">
                                <button
                                  onClick={() => onReplyTo?.(message)}
                                  className="p-1 text-gray-400 hover:text-blue-400 transition-colors rounded"
                                  title="Reply to message"
                                >
                                  <MessageCircle size={14} />
                                </button>

                                <button
                                  onClick={() => setShowEmojiPicker(showEmojiPicker === message.id ? null : message.id)}
                                  className="p-1 text-gray-400 hover:text-yellow-400 transition-colors rounded"
                                  title="Add reaction"
                                >
                                  <Smile size={14} />
                                </button>

                                {isOwn && message.type !== 'poll' && (
                                  <>
                                    <button
                                      onClick={() => handleEditClick(message)}
                                      className="p-1 text-gray-400 hover:text-gray-200 transition-colors rounded"
                                      title="Edit message"
                                    >
                                      <Edit2 size={14} />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteClick(message.id)}
                                      className="p-1 text-gray-400 hover:text-red-400 transition-colors rounded"
                                      title="Delete message"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </>
                                )}

                                <button
                                  onClick={() => onPinMessage?.(message.id)}
                                  className={`p-1 transition-colors rounded ${message.isPinned ? 'text-yellow-400' : 'text-gray-400 hover:text-yellow-400'}`}
                                  title={message.isPinned ? 'Unpin message' : 'Pin message'}
                                >
                                  <Pin size={14} />
                                </button>
                              </div>

                              {/* Emoji Picker */}
                              {showEmojiPicker === message.id && (
                                <div className="mt-1">
                                  <Picker
                                    data={data}
                                    onEmojiSelect={(emoji) => {
                                      onAddReaction?.(message.id, emoji.native);
                                      setShowEmojiPicker(null);
                                    }}
                                    theme="dark"
                                    previewPosition="none"
                                    skinTonePosition="none"
                                  />
                                </div>
                              )}

                              {/* Enhanced Reactions Display with Avatars */}
                              {message.reactions && Object.keys(message.reactions).length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {Object.entries(message.reactions).map(([emoji, users]) => {
                                    // Get user profiles for tooltip
                                    const reactionUsers = users.map(userId => {
                                      const userProfile = passedUserProfiles[userId] || fetchedUserProfiles[userId];
                                      return {
                                        userId,
                                        username: userProfile?.username || 'Unknown',
                                        avatar: userProfile?.profilePictureUrl
                                      };
                                    });

                                    const tooltipText = reactionUsers
                                      .map(user => user.username)
                                      .join(', ');

                                    return (
                                      <div key={emoji} className="relative group">
                                        <button
                                          onClick={() => onRemoveReaction?.(message.id, emoji)}
                                          className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs transition-colors ${users.includes(currentUserId) ? 'bg-blue-600/30 border border-blue-500/50' : 'bg-slate-700/50 hover:bg-slate-600/50'}`}
                                          title={tooltipText}
                                        >
                                          <span>{emoji}</span>
                                          <span className="text-gray-400">{users.length}</span>
                                        </button>

                                        {/* Enhanced Tooltip with Avatars */}
                                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                                          <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-xl min-w-max">
                                            <div className="text-xs text-slate-300 font-medium mb-2">
                                              {users.length} reaction{users.length > 1 ? 's' : ''}
                                            </div>
                                            <div className="flex flex-wrap gap-2 max-w-xs">
                                              {reactionUsers.slice(0, 6).map((user) => (
                                                <div key={user.userId} className="flex items-center space-x-2">
                                                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 overflow-hidden bg-indigo-600">
                                                    {user.avatar ? (
                                                      <img
                                                        src={user.avatar}
                                                        alt={user.username}
                                                        className="w/full h-full object-cover"
                                                        onError={(e) => {
                                                          e.target.style.display = 'none';
                                                          e.target.parentElement.innerHTML = user.username.charAt(0).toUpperCase();
                                                          e.target.parentElement.className = 'w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0';
                                                        }}
                                                      />
                                                    ) : (
                                                      <span>{user.username.charAt(0).toUpperCase()}</span>
                                                    )}
                                                  </div>
                                                  <span className="text-xs text-slate-200 truncate max-w-20">
                                                    {user.username}
                                                  </span>
                                                </div>
                                              ))}
                                              {reactionUsers.length > 6 && (
                                                <div className="text-xs text-slate-400 self-center">
                                                  +{reactionUsers.length - 6} more
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                          </>
                        </div>
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </React.Fragment>
        ))}
      </div>

      {/* Enhanced Typing Indicators */}
      {(() => {
        // Filter out current user from typing indicators
        const otherTypingUsers = Object.keys(typingUsers).filter(userId => userId !== currentUserId);
        return otherTypingUsers.length > 0 ? (
          <div className="flex items-center space-x-3 px-4 py-2 text-slate-400">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
            <span className="text-sm italic">
              {(() => {
                const typingUsernames = otherTypingUsers
                  .map(userId => {
                    // Get username from userProfiles or fetched profiles
                    const userProfile = passedUserProfiles[userId] || fetchedUserProfiles[userId];
                    return userProfile?.username || 'Someone';
                  })
                  .filter(name => name !== 'Someone'); // Filter out unknown users

                if (typingUsernames.length === 0) return 'Someone is typing...';
                if (typingUsernames.length === 1) return `${typingUsernames[0]} is typing...`;
                if (typingUsernames.length === 2) return `${typingUsernames[0]} and ${typingUsernames[1]} are typing...`;
                return `${typingUsernames[0]}, ${typingUsernames[1]} and ${typingUsernames.length - 2} others are typing...`;
              })()}
            </span>
          </div>
        ) : null;
      })()}

      <div ref={messagesEndRef} />

      {/* Jump to Latest Button */}
      {!isNearBottom && messages.length > 0 && (
        <button
          onClick={() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            setIsNearBottom(true);
          }}
          className="absolute bottom-4 right-4 bg-indigo-600 hover:bg-indigo-700 text-white p-3 rounded-full shadow-lg transition-all duration-200 hover:scale-105 z-10"
          title="Jump to latest message"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
          </svg>
        </button>
      )}

      {/* Image Viewer Modal */}
      <ImageViewer
        imageUrl={selectedImage}
        alt="Chat image"
        isOpen={imageViewerOpen}
        onClose={() => {
          setImageViewerOpen(false);
          setSelectedImage(null);
        }}
      />
    </div>
  );
};

export default MessageList;
