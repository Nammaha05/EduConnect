import React from 'react';
import { X } from 'lucide-react';

const PinnedMessagesModal = ({ isOpen, onClose, pinnedMessages, userProfiles, formatTime }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70">
      <div className="bg-purple-900 rounded-lg w-11/12 max-w-lg p-4 space-y-4">
        <div className="flex justify-between items-center border-b border-purple-700 pb-2">
          <h2 className="text-lg text-gray-200 font-semibold">Pinned Messages</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto space-y-3">
          {pinnedMessages.map((msg) => {
            const userProfile = userProfiles[msg.authorId];
            const displayName = userProfile?.username || msg.username || 'Anonymous';
            const profilePic = userProfile?.profilePictureUrl;

            return (
              <div key={msg.id} className="flex items-start space-x-3 bg-purple-800/20 p-3 rounded-lg">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0 overflow-hidden">
                  {profilePic ? (
                    <img
                      src={profilePic}
                      alt={displayName}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.parentElement.innerHTML = displayName.charAt(0).toUpperCase();
                        e.target.parentElement.className = 'w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-purple-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
                      {displayName.charAt(0).toUpperCase() || '?'}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline space-x-2 mb-1">
                    <span className="font-semibold text-gray-200 text-sm">{displayName}</span>
                    <span className="text-xs text-yellow-400 font-medium">Pinned</span>
                    <span className="text-xs text-gray-400">{formatTime(msg.createdAt)}</span>
                  </div>

                  {/* Reply Context */}
                  {msg.replyTo && msg.replyToData && (
                    <div className="mb-2">
                      <div className="flex items-center space-x-2 bg-purple-900/20 border border-purple-600/30 rounded-lg p-2">
                        <div className="flex-shrink-0">
                          <svg className="w-3 h-3 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M7.707 3.293a1 1 0 010 1.414L5.414 7H11a7 7 0 017 7v2a1 1 0 11-2 0v-2a5 5 0 00-5-5H5.414l2.293 2.293a1 1 0 11-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-purple-300 font-medium truncate">
                            {msg.replyToData.username || 'Anonymous'}
                          </p>
                          <p className="text-xs text-gray-400 truncate">
                            {msg.replyToData.text || 'Media message'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <p className="text-gray-300 text-sm break-words">{msg.text}</p>

                  {/* Reactions */}
                  {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {Object.entries(msg.reactions).map(([emoji, userIds]) => {
                        const count = userIds.length;
                        return (
                          <div
                            key={emoji}
                            className="flex items-center space-x-1 px-2 py-1 rounded-full bg-purple-800/50 text-gray-300 text-xs"
                            title={`${count} ${count === 1 ? 'reaction' : 'reactions'}`}
                          >
                            <span>{emoji}</span>
                            <span className="text-xs">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default PinnedMessagesModal;
