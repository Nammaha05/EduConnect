import React, { useState, useRef } from 'react';
import { Send, Image, BarChart3, Smile } from 'lucide-react';
import { uploadFile, validateFile, getFileType } from '../../../utils/uploadFile';
import { useToast } from '../../../context/ToastContext';
import data from '@emoji-mart/data';
import { init } from 'emoji-mart';
import Picker from '@emoji-mart/react';

const MessageInput = ({ onSendMessage }) => {
  const [message, setMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollMultiple, setPollMultiple] = useState(false);
  const [pollEndsAt, setPollEndsAt] = useState('');
  const fileInputRef = useRef(null);
  const { showToast } = useToast();

  // Initialize emoji picker
  React.useEffect(() => {
    init({ data });
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim()) {
      onSendMessage(message);
      setMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleFileSelect = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const validationError = validateFile(file);
    if (validationError) {
      console.error('File validation error:', validationError);
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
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
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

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
      return;
    }

    const pollData = {
      type: 'poll',
      pollQuestion: pollQuestion.trim(),
      pollOptions: validOptions.map((text, index) => ({
        id: `option_${index}`,
        text: text.trim()
      })),
      pollMultiple,
      pollEndsAt: pollEndsAt ? new Date(pollEndsAt) : null
    };

    onSendMessage(pollData);

    // Reset poll form
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollMultiple(false);
    setPollEndsAt('');
    setShowPollModal(false);
  };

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
    }
  };

  return (
    <div className="space-y-3">
      {/* Attachment buttons */}
      <div className="flex items-center space-x-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="p-2 text-gray-400 hover:text-gray-200 hover:bg-slate-600 rounded-lg transition-colors disabled:opacity-50"
          title="Upload image or PDF"
        >
          <Image size={18} />
        </button>

        <button
          type="button"
          onClick={() => setShowPollModal(true)}
          className="p-2 text-gray-400 hover:text-gray-200 hover:bg-slate-600 rounded-lg transition-colors"
          title="Create poll"
        >
          <BarChart3 size={18} />
        </button>

        <button
          type="button"
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          className="p-2 text-gray-400 hover:text-gray-200 hover:bg-slate-600 rounded-lg transition-colors"
          title="Add emoji"
        >
          <Smile size={18} />
        </button>
      </div>

      {/* Message input form */}
      <form onSubmit={handleSubmit} className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none min-h-[44px] max-h-32"
            rows={1}
            style={{ height: 'auto', minHeight: '44px' }}
            onInput={(e) => {
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
            }}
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
