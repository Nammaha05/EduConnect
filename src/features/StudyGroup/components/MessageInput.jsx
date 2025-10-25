import React, { useState, useRef } from 'react';
<<<<<<< Updated upstream
import { Send, Image, BarChart3, Smile } from 'lucide-react';
import { uploadFile, validateFile, getFileType } from '../../../utils/uploadFile';
import { useToast } from '../../../context/ToastContext';
import data from '@emoji-mart/data';
import { init } from 'emoji-mart';
import Picker from '@emoji-mart/react';
=======
import { Send, Image, BarChart3, Smile, Mic, MicOff } from 'lucide-react';
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';
import { uploadToCloudinary } from '../../../utils/uploadFile';
>>>>>>> Stashed changes

const MessageInput = ({ onSendMessage, replyingTo, onCancelReply, onTypingStart, onTypingStop }) => {
  const [message, setMessage] = useState('');
<<<<<<< Updated upstream
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
=======
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
>>>>>>> Stashed changes
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollMultiple, setPollMultiple] = useState(false);
  const [pollEndsAt, setPollEndsAt] = useState('');
<<<<<<< Updated upstream
  const fileInputRef = useRef(null);
  const { showToast } = useToast();

  // Initialize emoji picker
  React.useEffect(() => {
    init({ data });
  }, []);
=======
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [shouldUploadRecording, setShouldUploadRecording] = useState(false);
  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingIntervalRef = useRef(null);
>>>>>>> Stashed changes

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    onSendMessage(message);
    setMessage('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

<<<<<<< Updated upstream
  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const validationError = validateFile(file);
    if (validationError) {
      console.error('File validation error:', validationError);
=======
  const handleEmojiSelect = (emoji) => {
    setMessage(prev => prev + emoji.native);
    setShowEmojiPicker(false);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Basic file validation
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      alert('File size must be less than 10MB');
>>>>>>> Stashed changes
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
<<<<<<< Updated upstream
      const result = await uploadFile(file, 'edu_connect_chat', (progress) => {
        setUploadProgress(progress);
      });

      const fileType = getFileType(file.type);
      const messageData = {
        type: 'media',
        mediaUrl: result.url,
        mediaName: file.name,
        mediaSize: result.size,
        mediaType: fileType,
        caption: message.trim() || null
      };

      onSendMessage(messageData);
      setMessage('');
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      // Reset file input
=======
      // Upload to Cloudinary with progress tracking
      const uploadResult = await uploadToCloudinary(file, {}, (progress) => {
        setUploadProgress(progress);
      });

      // Create a message with the uploaded file
      const fileMessage = {
        type: file.type.startsWith('image/') ? 'media' : 'file',
        fileName: uploadResult.originalFilename,
        fileSize: uploadResult.bytes,
        fileType: file.type,
        fileUrl: uploadResult.url,
        publicId: uploadResult.publicId,
        width: uploadResult.width,
        height: uploadResult.height,
      };

      onSendMessage(JSON.stringify(fileMessage));

      // Reset progress after a short delay
      setTimeout(() => setUploadProgress(0), 1000);
    } catch (error) {
      console.error('Upload failed:', error);
      alert(`Upload failed: ${error.message}`);
    } finally {
      setIsUploading(false);
      // Clear the file input
>>>>>>> Stashed changes
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

<<<<<<< Updated upstream
  const handleEmojiSelect = (emoji) => {
    setMessage(prev => prev + emoji.native);
    setShowEmojiPicker(false);
  };

  const handlePollSubmit = (e) => {
    e.preventDefault();

    if (!pollQuestion.trim()) {
      console.error('Poll validation error: Please enter a poll question');
      return;
    }

    const validOptions = pollOptions.filter(opt => opt.trim());
    if (validOptions.length < 2) {
      console.error('Poll validation error: Please provide at least 2 options');
=======
  const handlePollSubmit = async (e) => {
    e.preventDefault();

    if (!pollQuestion.trim() || pollOptions.filter(opt => opt.trim()).length < 2) {
>>>>>>> Stashed changes
      return;
    }

    const pollData = {
      type: 'poll',
      pollQuestion: pollQuestion.trim(),
<<<<<<< Updated upstream
      pollOptions: validOptions.map((text, index) => ({
        id: `option_${index}`,
        text: text.trim()
      })),
      pollMultiple,
      pollEndsAt: pollEndsAt ? new Date(pollEndsAt) : null
    };

    onSendMessage(pollData);

    // Reset poll form
=======
      pollOptions: pollOptions.filter(opt => opt.trim()).map((text, index) => ({
        id: `option_${index}`,
        text: text.trim()
      })),
      pollMultiple: pollMultiple,
      pollEndsAt: pollEndsAt ? new Date(pollEndsAt) : null
    };

    onSendMessage(JSON.stringify(pollData));

    // Reset form
>>>>>>> Stashed changes
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollMultiple(false);
    setPollEndsAt('');
    setShowPollModal(false);
  };

<<<<<<< Updated upstream
  const addPollOption = () => {
    if (pollOptions.length < 6) {
      setPollOptions([...pollOptions, '']);
    }
  };

  const updatePollOption = (index, value) => {
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    setPollOptions(newOptions);
  };

  const removePollOption = (index) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== index));
=======
  const updatePollOption = (index, value) => {
    setPollOptions(prev => prev.map((opt, i) => i === index ? value : opt));
  };

  const addPollOption = () => {
    setPollOptions(prev => [...prev, '']);
  };

  const removePollOption = (index) => {
    setPollOptions(prev => prev.filter((_, i) => i !== index));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Only upload if we should upload (i.e., not cancelled)
        if (shouldUploadRecording) {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
          await handleVoiceUpload(audioBlob);
        }

        // Reset the flag
        setShouldUploadRecording(false);

        // Stop all tracks to release microphone
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      setShouldUploadRecording(false); // Reset flag when starting

      // Start duration counter
      recordingIntervalRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      setShouldUploadRecording(true); // Set flag to upload when stopping normally
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }
    }
  };

  const handleVoiceUpload = async (audioBlob) => {
    if (audioBlob.size === 0) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Create a file from the blob
      const audioFile = new File([audioBlob], `voice_${Date.now()}.wav`, { type: 'audio/wav' });

      // Upload to Cloudinary
      const uploadResult = await uploadToCloudinary(audioFile, {}, (progress) => {
        setUploadProgress(progress);
      });

      // Create voice message
      const voiceMessage = {
        type: 'voice',
        fileName: uploadResult.originalFilename,
        fileSize: uploadResult.bytes,
        fileType: 'audio/wav',
        fileUrl: uploadResult.url,
        publicId: uploadResult.publicId,
        duration: recordingDuration
      };

      onSendMessage(JSON.stringify(voiceMessage));

      // Reset duration after a short delay
      setTimeout(() => {
        setRecordingDuration(0);
        setUploadProgress(0);
      }, 1000);

    } catch (error) {
      console.error('Voice upload failed:', error);
      alert(`Voice upload failed: ${error.message}`);
    } finally {
      setIsUploading(false);
>>>>>>> Stashed changes
    }
  };

  return (
    <div className="space-y-3">
<<<<<<< Updated upstream
=======
      {/* Reply Context */}
      {replyingTo && (
        <div className="bg-purple-900/20 border border-purple-600/30 rounded-lg p-3 flex items-start space-x-3">
          <div className="flex-shrink-0">
            <svg className="w-4 h-4 text-purple-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.707 3.293a1 1 0 010 1.414L5.414 7H11a7 7 0 017 7v2a1 1 0 11-2 0v-2a5 5 0 00-5-5H5.414l2.293 2.293a1 1 0 11-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-purple-300 font-medium truncate">
              Replying to {replyingTo.username || 'Anonymous'}
            </p>
            <p className="text-xs text-gray-400 truncate">
              {replyingTo.text || (replyingTo.type === 'media' ? 'Media message' : 'Message')}
            </p>
          </div>
          <button
            onClick={onCancelReply}
            className="flex-shrink-0 p-1 text-gray-400 hover:text-gray-200 transition-colors"
            title="Cancel reply"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}

>>>>>>> Stashed changes
      {/* Attachment buttons */}
      <div className="flex items-center space-x-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
<<<<<<< Updated upstream
          disabled={isUploading}
=======
          disabled={isUploading || isRecording}
>>>>>>> Stashed changes
          className="p-2 text-gray-400 hover:text-gray-200 hover:bg-slate-600 rounded-lg transition-colors disabled:opacity-50"
          title="Upload image or PDF"
        >
          <Image size={18} />
        </button>

        <button
          type="button"
          onClick={() => setShowPollModal(true)}
<<<<<<< Updated upstream
          className="p-2 text-gray-400 hover:text-gray-200 hover:bg-slate-600 rounded-lg transition-colors"
=======
          disabled={isRecording}
          className="p-2 text-gray-400 hover:text-gray-200 hover:bg-slate-600 rounded-lg transition-colors disabled:opacity-50"
>>>>>>> Stashed changes
          title="Create poll"
        >
          <BarChart3 size={18} />
        </button>

        <button
          type="button"
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
<<<<<<< Updated upstream
          className="p-2 text-gray-400 hover:text-gray-200 hover:bg-slate-600 rounded-lg transition-colors"
=======
          disabled={isRecording}
          className="p-2 text-gray-400 hover:text-gray-200 hover:bg-slate-600 rounded-lg transition-colors disabled:opacity-50"
>>>>>>> Stashed changes
          title="Add emoji"
        >
          <Smile size={18} />
        </button>
<<<<<<< Updated upstream
      </div>

=======

        {/* Voice Recording Button */}
        <button
          type="button"
          onMouseDown={isRecording ? stopRecording : startRecording}
          disabled={isUploading}
          className={`p-2 rounded-lg transition-colors ${
            isRecording
              ? 'bg-red-600 text-white animate-pulse'
              : 'text-gray-400 hover:text-gray-200 hover:bg-slate-600'
          } disabled:opacity-50`}
          title={isRecording ? 'Stop recording' : 'Record voice message'}
        >
          {isRecording ? <MicOff size={18} /> : <Mic size={18} />}
        </button>
      </div>

      {/* Voice Recording Indicator */}
      {isRecording && (
        <div className="flex items-center space-x-3 px-4 py-2 bg-red-900/20 border border-red-600/30 rounded-lg">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
            <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
          </div>
          <span className="text-sm text-red-300 font-medium">
            Recording... {recordingDuration}s
          </span>
          <div className="flex space-x-2">
            <button
              onClick={stopRecording}
              className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded transition-colors"
              title="Stop recording and send voice message"
            >
              Stop & Send
            </button>
            <button
              onClick={() => {
                // Cancel recording - stop media recorder and don't upload
                if (mediaRecorderRef.current && isRecording) {
                  mediaRecorderRef.current.stop();
                  setIsRecording(false);
                  if (recordingIntervalRef.current) {
                    clearInterval(recordingIntervalRef.current);
                    recordingIntervalRef.current = null;
                  }
                  setRecordingDuration(0);
                  // Stop all tracks to release microphone
                  if (mediaRecorderRef.current.stream) {
                    mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
                  }
                }
              }}
              className="px-3 py-1 bg-gray-600 hover:bg-gray-700 text-white text-xs rounded transition-colors"
              title="Cancel recording (don't send)"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

>>>>>>> Stashed changes
      {/* Message input form */}
      <form onSubmit={handleSubmit} className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <textarea
            value={message}
<<<<<<< Updated upstream
            onChange={(e) => setMessage(e.target.value)}
=======
            onChange={(e) => {
              setMessage(e.target.value);
              // Trigger typing start when user types
              if (onTypingStart) onTypingStart();
            }}
>>>>>>> Stashed changes
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none min-h-[44px] max-h-32"
            rows={1}
            style={{ height: 'auto', minHeight: '44px' }}
            onInput={(e) => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
            }}
<<<<<<< Updated upstream
=======
            onBlur={() => {
              // Stop typing when user leaves the input
              if (onTypingStop) onTypingStop();
            }}
>>>>>>> Stashed changes
          />

          {/* Upload progress bar */}
          {isUploading && (
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-600 rounded-b-lg overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>

        <div className="flex-shrink-0">
          <button
            type="submit"
            disabled={!message.trim() || isUploading}
            className="h-[44px] w-[44px] bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors duration-200 flex items-center justify-center"
          >
            <Send size={18} />
          </button>
        </div>
      </form>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowEmojiPicker(false)}
        >
          <div
            className="absolute bottom-16 left-4 z-50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-800 border border-slate-600 rounded-lg shadow-xl">
              <Picker
                data={data}
                onEmojiSelect={handleEmojiSelect}
                theme="dark"
                previewPosition="none"
                skinTonePosition="none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Poll Creation Modal */}
      {showPollModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            // Close modal when clicking backdrop
            if (e.target === e.currentTarget) {
              setShowPollModal(false);
            }
          }}
          onKeyDown={(e) => {
            // Close modal on Escape key
            if (e.key === 'Escape') {
              setShowPollModal(false);
            }
          }}
          tabIndex={-1}
        >
          <div className="bg-slate-800 rounded-lg p-6 w-full max-w-md border border-slate-600">
            <h3 className="text-lg font-semibold text-white mb-4">Create Poll</h3>

            <form onSubmit={handlePollSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Question
                </label>
                <input
                  type="text"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder="What's your question?"
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Options
                </label>
                <div className="space-y-2">
                  {pollOptions.map((option, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={option}
                        onChange={(e) => updatePollOption(index, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                        className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                      {pollOptions.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removePollOption(index)}
                          className="p-2 text-red-400 hover:text-red-300"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                {pollOptions.length < 6 && (
                  <button
                    type="button"
                    onClick={addPollOption}
                    className="mt-2 text-indigo-400 hover:text-indigo-300 text-sm"
                  >
                    + Add option
                  </button>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="multiple"
                  checked={pollMultiple}
                  onChange={(e) => setPollMultiple(e.target.checked)}
                  className="rounded border-slate-600 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="multiple" className="text-sm text-gray-300">
                  Allow multiple selections
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  End Date (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={pollEndsAt}
                  onChange={(e) => setPollEndsAt(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPollModal(false)}
                  className="flex-1 px-4 py-2 bg-slate-600 hover:bg-slate-500 text-white rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded transition-colors"
                >
                  Create Poll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MessageInput;
