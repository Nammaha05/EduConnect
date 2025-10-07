import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVoice } from '../../../context/VoiceContext.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';

const VoiceChannel = ({ communityId, communityName }) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const {
    participants,
    isConnected,
    isMuted,
    speakingUsers,
    joinVoiceChannel,
    leaveVoiceChannel,
    toggleMute
  } = useVoice();

  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);

  // Note: isCurrentChannel variable was unused, removed

  // Handle joining voice channel
  const handleJoinVoice = async () => {
    if (!communityId || !communityName) {
      console.error('VoiceChannel: Missing community data', { communityId, communityName });
      setError('Community information not available. Please refresh the page.');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      console.log('VoiceChannel: Joining voice channel', { communityId, communityName });
      await joinVoiceChannel(communityId, communityName);
      console.log('VoiceChannel: Successfully joined voice channel');
    } catch (error) {
      console.error('VoiceChannel: Error joining voice channel:', error);
      setError('Failed to access microphone. Please check permissions.');
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="p-6">
      <h3 className="text-lg font-semibold text-slate-300 mb-2">Voice Channels</h3>

      {!isConnected ? (
        <div className="mt-3">
          <button
            onClick={handleJoinVoice}
            disabled={isConnecting || !communityId || !communityName}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-600 text-white px-4 py-2 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isConnecting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Connecting...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                </svg>
                Join Voice Channel
              </>
            )}
          </button>
          {error && (
            <p className="text-red-400 text-sm mt-2">{error}</p>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {/* Voice Controls */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex gap-2 flex-1">
              <button
                onClick={toggleMute}
                className={`flex-1 px-2 py-2 rounded-lg transition-colors flex items-center justify-center gap-1 text-sm ${
                  isMuted
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  {isMuted ? (
                    <path fillRule="evenodd" d="M13.477 14.89A6 6 0 015 10a6 6 0 1112 0 6 6 0 01-1.523 4.89l-2.317-2.317A3.5 3.5 0 008.5 10a3.5 3.5 0 00-1.965 1.172l-2.317-2.317zM10 18a8 8 0 100-16 8 8 0 000 16zM7.708 5.293l2.317 2.317A3.5 3.5 0 0111.5 10a3.5 3.5 0 01-1.172 2.586l2.317 2.317A6 6 0 0015 10a6 6 0 00-7.292-5.707z" clipRule="evenodd" />
                  ) : (
                    <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                  )}
                </svg>
                <span className="hidden sm:inline truncate">{isMuted ? 'Unmute' : 'Mute'}</span>
              </button>

              <button
                onClick={() => navigate('/app/settings')}
                className="px-3 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition-colors flex items-center justify-center"
                title="Voice Settings"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c1.56.379 2.978-1.56 2.978-2.978a1.533 1.533 0 01.947-2.287c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01-2.287-.947c.379-1.561-1.56-2.978-2.978-2.978a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            <button
              onClick={leaveVoiceChannel}
              className="w-full sm:flex-1 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
              title="Leave Voice Channel"
            >
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <span className="truncate">Leave</span>
            </button>
          </div>

          {/* Participants List */}
          <div className="bg-slate-700/50 rounded-lg border border-slate-600/50 p-3">
            <h4 className="text-sm font-medium text-slate-300 mb-2">
              In Voice ({participants.length})
            </h4>
            <div className="space-y-2">
              {participants.map((participant) => {
                const isSpeaking = speakingUsers.has(participant.userId);
                const displayName = participant.userId === currentUser.uid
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
        </div>
      )}
    </div>
  );
};

export default VoiceChannel;
