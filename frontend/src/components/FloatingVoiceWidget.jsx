import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useVoice } from '../context/VoiceContext.jsx';

const FloatingVoiceWidget = () => {
  const navigate = useNavigate();
  const {
    activeChannel,
    participants,
    isConnected,
    isMuted,
    speakingUsers,
    isWidgetExpanded,
    setIsWidgetExpanded,
    toggleMute,
    leaveVoiceChannel
  } = useVoice();

  // Don't render if not connected
  if (!isConnected || !activeChannel) {
    return null;
  }

  const speakingCount = speakingUsers.size;
  const totalParticipants = participants.length;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-slate-800/95 backdrop-blur-lg rounded-lg border border-slate-600/50 shadow-2xl overflow-hidden">
        {/* Header - Always visible */}
        <div
          className="flex items-center gap-3 p-3 cursor-pointer hover:bg-slate-700/50 transition-colors"
          onClick={() => setIsWidgetExpanded(!isWidgetExpanded)}
        >
          {/* Connection indicator */}
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-white">
              {activeChannel.communityName}
            </span>
          </div>

          {/* Participant count */}
          <div className="flex items-center gap-1 text-xs text-slate-300">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
            </svg>
            <span>{totalParticipants}</span>
          </div>

          {/* Speaking indicator */}
          {speakingCount > 0 && (
            <div className="flex items-center gap-1 text-xs text-green-400">
              <svg className="w-3 h-3 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
              </svg>
              <span>{speakingCount}</span>
            </div>
          )}

          {/* Expand/collapse icon */}
          <div className="ml-auto">
            <svg
              className={`w-4 h-4 text-slate-400 transition-transform ${isWidgetExpanded ? 'rotate-180' : ''}`}
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </div>
        </div>

        {/* Expanded content */}
        {isWidgetExpanded && (
          <div className="border-t border-slate-600/50">
            {/* Voice controls */}
            <div className="p-3 border-b border-slate-600/50">
              <div className="flex items-center justify-center gap-2">
                {/* Mute button */}
                <button
                  onClick={toggleMute}
                  className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm ${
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
                  <span className="hidden sm:inline">{isMuted ? 'Unmute' : 'Mute'}</span>
                </button>

                {/* Settings button */}
                <button
                  onClick={() => navigate('/app/settings')}
                  className="px-3 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition-colors"
                  title="Voice Settings"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c1.56.379 2.978-1.56 2.978-2.978a1.533 1.533 0 01.947-2.287c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01-2.287-.947c.379-1.561-1.56-2.978-2.978-2.978a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                  </svg>
                </button>

                {/* Leave button */}
                <button
                  onClick={leaveVoiceChannel}
                  className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                  title="Leave Voice Channel"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Participants list */}
            <div className="max-h-48 overflow-y-auto">
              <div className="p-3 space-y-2">
                <h4 className="text-sm font-medium text-slate-300 mb-2">
                  In Voice Channel ({totalParticipants})
                </h4>
                {participants.map((participant) => {
                  const isSpeaking = speakingUsers.has(participant.userId);
                  const displayName = participant.userId === participants.find(p => p.userId === participant.userId)?.userId
                    ? `${participant.username} (You)`
                    : participant.username;

                  return (
                    <div
                      key={participant.userId}
                      className={`flex items-center gap-2 p-2 rounded-lg transition-all duration-200 ${
                        isSpeaking ? 'bg-green-600/20 border border-green-500/50' : 'hover:bg-slate-600/30'
                      }`}
                      title={displayName}
                    >
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isSpeaking ? 'bg-green-400 animate-pulse' : 'bg-green-500'}`}></div>
                      <span className={`text-sm truncate flex-1 min-w-0 ${isSpeaking ? 'text-green-200 font-medium' : 'text-slate-200'}`}>
                        {displayName}
                      </span>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {isSpeaking && (
                          <svg className="w-3 h-3 text-green-400 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                          </svg>
                        )}
                        {participant.isMuted && (
                          <svg className="w-3 h-3 text-red-400" fill="currentColor" viewBox="0 0 20 20" title="Muted">
                            <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015 10a6 6 0 1112 0 6 6 0 01-1.523 4.89l-2.317-2.317A3.5 3.5 0 008.5 10a3.5 3.5 0 00-1.965 1.172l-2.317-2.317zM10 18a8 8 0 100-16 8 8 0 000 16zM7.708 5.293l2.317 2.317A3.5 3.5 0 0111.5 10a3.5 3.5 0 01-1.172 2.586l2.317 2.317A6 6 0 0015 10a6 6 0 00-7.292-5.707z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer with navigation */}
            <div className="p-3 border-t border-slate-600/50 bg-slate-700/30">
              <button
                onClick={() => navigate(`/app/community/${activeChannel.communityId}/study-group`)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" clipRule="evenodd" />
                </svg>
                Open Study Group
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FloatingVoiceWidget;
