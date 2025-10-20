import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebase.jsx';
import { Edit2, Trash2, Check, X, Pin } from 'lucide-react';
import { useToast } from '../../../context/ToastContext.jsx';
import PollMessage from './PollMessage.jsx';
import ImageViewer from '../../../components/ImageViewer.jsx';

const MessageList = ({ messages, pinnedMessages = [], currentUserId, communityId, onEditMessage, onDeleteMessage, onPinMessage, showRecentPin = true }) => {
  const [userProfiles, setUserProfiles] = useState({});
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const { confirm } = useToast();

  // Fetch profile pictures for unique users in messages
  useEffect(() => {
    const fetchUserProfiles = async () => {
      const uniqueUserIds = [...new Set(messages.map(msg => msg.authorId).filter(id => id))];

      const profiles = {};
      for (const userId of uniqueUserIds) {
        if (!userProfiles[userId]) { // Only fetch if not already cached
          try {
            const userDoc = await getDoc(doc(db, 'users', userId));
            if (userDoc.exists()) {
              const userData = userDoc.data();
              profiles[userId] = {
                profilePictureUrl: userData.profilePictureUrl,
                username: userData.username
              };
            }
          } catch (error) {
            console.error('Error fetching user profile:', error);
          }
        }
      }

      if (Object.keys(profiles).length > 0) {
        setUserProfiles(prev => ({ ...prev, ...profiles }));
      }
    };

    if (messages.length > 0) {
      fetchUserProfiles();
    }
  }, [messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate();
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const handleEditClick = (message) => {
    setEditingMessageId(message.id);
    setEditText(message.text);
  };

  const handleEditSave = () => {
    if (editText.trim() && editingMessageId) {
      onEditMessage(editingMessageId, editText);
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

    if (confirmed) {
      onDeleteMessage(messageId);
    }
  };

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        <div className="text-center">
          <p className="text-lg mb-2">Welcome to the Study Group!</p>
          <p className="text-sm">Be the first to send a message.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Most Recent Pinned Message - WhatsApp Style */}
      {showRecentPin && pinnedMessages.length > 0 && (
        <div className="mb-4">
          {(() => {
            const recentPin = pinnedMessages[0]; // Most recent (first in sorted array)
            const userProfile = userProfiles[recentPin.authorId];
            const displayName = userProfile?.username || recentPin.username || 'Anonymous';
            const profilePic = userProfile?.profilePictureUrl;

            return (
              <div className="bg-yellow-400/10 border border-yellow-400/30 rounded-lg p-3">
                <div className="flex items-start space-x-3">
                  {/* Pin Icon */}
                  <div className="flex-shrink-0 mt-0.5">
                    <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </div>

                  {/* Avatar */}
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 overflow-hidden">
                    {profilePic ? (
                      <img
                        src={profilePic}
                        alt={displayName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.parentElement.innerHTML = displayName.charAt(0).toUpperCase();
                          e.target.parentElement.className = 'w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
                        {displayName.charAt(0).toUpperCase() || '?'}
                      </div>
                    )}
                  </div>

                  {/* Message Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline space-x-2 mb-1">
                      <span className="font-semibold text-gray-200 text-sm">
                        {displayName}
                      </span>
                      <span className="text-xs text-yellow-400 font-medium">
                        Pinned
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatTime(recentPin.createdAt)}
                      </span>
                    </div>
                    <p className="text-gray-300 text-sm leading-relaxed break-words">
                      {recentPin.text}
                    </p>
                    {pinnedMessages.length > 1 && (
                      <button className="text-yellow-400 hover:text-yellow-300 text-xs mt-1 font-medium">
                        +{pinnedMessages.length - 1} more pinned
                      </button>
                    )}
                  </div>

                  {/* Unpin button */}
                  <button
                    onClick={() => onPinMessage(recentPin.id)}
                    className="p-1 text-yellow-400 hover:text-yellow-300 transition-colors opacity-60 hover:opacity-100 flex-shrink-0"
                    title="Unpin message"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Regular Messages */}
      {messages.map((message) => {
        const userProfile = userProfiles[message.authorId];
        const displayName = userProfile?.username || message.username || 'Anonymous';
        const profilePic = userProfile?.profilePictureUrl;
        const isOwnMessage = message.authorId === currentUserId;
        const isEditing = editingMessageId === message.id;
        const isDeleted = message.deleted;

        // Skip rendering deleted messages for non-authors
        if (isDeleted && !isOwnMessage) {
          return null;
        }

        return (
          <div key={message.id} id={`message-${message.id}`} className="flex items-start space-x-3 group relative">
            {/* Avatar */}
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden">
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

            {/* Message Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline space-x-2">
                <span className="font-semibold text-gray-200 text-sm">
                  {displayName}
                </span>
                <span className="text-xs text-gray-500">
                  {formatTime(message.createdAt)}
                </span>
                {message.editedAt && (
                  <span className="text-xs text-gray-500 italic">(edited)</span>
                )}
              </div>

              {isDeleted ? (
                <p className="text-gray-500 text-sm italic">
                  This message was deleted
                </p>
              ) : isEditing ? (
                <div className="flex items-center space-x-2 mt-1">
                  <input
                    type="text"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="flex-1 px-3 py-1 bg-slate-700 border border-slate-600 rounded text-gray-200 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') handleEditSave();
                      if (e.key === 'Escape') handleEditCancel();
                    }}
                    autoFocus
                  />
                  <button
                    onClick={handleEditSave}
                    className="p-1 text-green-400 hover:text-green-300"
                    title="Save"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={handleEditCancel}
                    className="p-1 text-red-400 hover:text-red-300"
                    title="Cancel"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : message.type === 'media' ? (
                <div className="space-y-2">
                  {message.mediaType === 'image' ? (
                    <div className="relative">
                      <img
                        src={message.mediaUrl}
                        alt={message.mediaName}
                        className="max-w-xs max-h-64 rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                        onClick={() => {
                          setSelectedImage({ url: message.mediaUrl, alt: message.mediaName });
                          setImageViewerOpen(true);
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center space-x-3 p-3 bg-slate-700 rounded-lg">
                      <div className="p-2 bg-red-600 rounded">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9 12l2 2 4-4m6 2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2h14a2 2 0 002-2z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-200">{message.mediaName}</p>
                        <p className="text-xs text-gray-400">
                          PDF • {(message.mediaSize / (1024 * 1024)).toFixed(1)}MB
                        </p>
                      </div>
                      <a
                        href={message.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs rounded transition-colors"
                      >
                        View
                      </a>
                    </div>
                  )}
                  {message.text && (
                    <p className="text-gray-300 text-sm leading-relaxed break-words">
                      {message.text}
                    </p>
                  )}
                </div>
              ) : message.type === 'poll' ? (
                <PollMessage
                  pollData={message}
                  messageId={message.id}
                  currentUserId={currentUserId}
                  communityId={communityId}
                />
              ) : (
                <p className="text-gray-300 text-sm leading-relaxed break-words">
                  {message.text}
                </p>
              )}
            </div>

            {/* Actions - Show on hover */}
            {!isEditing && !isDeleted && (
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1">
                {/* Pin/Unpin button - available to all users */}
                <button
                  onClick={() => onPinMessage(message.id)}
                  className={`p-1 transition-colors ${
                    message.isPinned
                      ? 'text-yellow-400 hover:text-yellow-300'
                      : 'text-gray-400 hover:text-yellow-400'
                  }`}
                  title={message.isPinned ? "Unpin message" : "Pin message"}
                >
                  <Pin size={14} />
                </button>

                {/* Edit/Delete - Only for own messages */}
                {isOwnMessage && (
                  <>
                    <button
                      onClick={() => handleEditClick(message)}
                      className="p-1 text-gray-400 hover:text-gray-200 transition-colors"
                      title="Edit message"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(message.id)}
                      className="p-1 text-gray-400 hover:text-red-400 transition-colors"
                      title="Delete message"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        );
      })}

      {/* Image Viewer Modal */}
      {selectedImage && (
        <ImageViewer
          imageUrl={selectedImage.url}
          alt={selectedImage.alt}
          isOpen={imageViewerOpen}
          onClose={() => {
            setImageViewerOpen(false);
            setSelectedImage(null);
          }}
        />
      )}
    </div>
  );
};

export default MessageList;
