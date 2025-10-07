import React, { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebase.jsx';
import { Edit2, Trash2, Check, X } from 'lucide-react';
import { useToast } from '../../../context/ToastContext.jsx';

const MessageList = ({ messages, currentUserId, onEditMessage, onDeleteMessage }) => {
  const [userProfiles, setUserProfiles] = useState({});
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState('');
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
          <div key={message.id} className="flex items-start space-x-3 group relative">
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
              ) : (
                <p className="text-gray-300 text-sm leading-relaxed break-words">
                  {message.text}
                </p>
              )}
            </div>

            {/* Edit/Delete Actions - Only show for own messages and when not editing */}
            {isOwnMessage && !isEditing && !isDeleted && (
              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1">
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
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default MessageList;
