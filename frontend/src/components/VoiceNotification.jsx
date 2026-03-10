import React, { useState, useEffect } from 'react';

const VoiceNotification = ({ user, action, onDismiss, duration = 3000 }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onDismiss, 300); // Allow animation to complete
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  const actionText = action === 'joined' ? 'joined voice chat' : 'left voice chat';
  const actionColor = action === 'joined' ? 'text-green-400' : 'text-gray-400';

  return (
    <div
      className={`fixed bottom-4 right-4 z-40 transform transition-all duration-300 ${
        isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
      }`}
    >
      <div className="bg-slate-800/95 border border-slate-600 rounded-lg shadow-lg backdrop-blur-sm p-3 max-w-xs">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
            <img
              src={user.profilePictureUrl || '/default-avatar.png'}
              alt={user.username}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=6366f1&color=fff&size=32`;
              }}
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-200 truncate">
              <span className="font-medium">{user.username}</span>
              <span className={`ml-1 ${actionColor}`}>{actionText}</span>
            </p>
          </div>
          <button
            onClick={() => {
              setIsVisible(false);
              setTimeout(onDismiss, 300);
            }}
            className="text-gray-400 hover:text-gray-200 transition-colors p-1"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default VoiceNotification;
