import React, { useState, useEffect } from 'react';
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react';

const MessageSearch = ({
  messages,
  onJumpToMessage,
  isOpen,
  onClose
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [currentResultIndex, setCurrentResultIndex] = useState(0);

  // Search through messages when query changes
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setCurrentResultIndex(0);
      return;
    }

    const query = searchQuery.toLowerCase().trim();
    const results = messages
      .filter(message => {
        // Skip deleted messages
        if (message.deleted) return false;

        // Search in message text
        if (message.text && message.text.toLowerCase().includes(query)) {
          return true;
        }

        // Search in username
        if (message.username && message.username.toLowerCase().includes(query)) {
          return true;
        }

        // Search in file names for media messages
        if (message.type === 'media' && message.fileName && message.fileName.toLowerCase().includes(query)) {
          return true;
        }

        return false;
      })
      .map(message => ({
        ...message,
        // Add context about where the match was found
        matchType: message.text && message.text.toLowerCase().includes(query) ? 'text' :
                   message.username && message.username.toLowerCase().includes(query) ? 'username' :
                   'filename'
      }));

    setSearchResults(results);
    setCurrentResultIndex(0);
  }, [searchQuery, messages]);

  const handleJumpToResult = (resultIndex) => {
    if (searchResults.length === 0) return;

    const result = searchResults[resultIndex];
    onJumpToMessage(result.id);
    setCurrentResultIndex(resultIndex);
  };

  const handleNext = () => {
    if (searchResults.length === 0) return;
    const nextIndex = (currentResultIndex + 1) % searchResults.length;
    handleJumpToResult(nextIndex);
  };

  const handlePrevious = () => {
    if (searchResults.length === 0) return;
    const prevIndex = currentResultIndex === 0 ? searchResults.length - 1 : currentResultIndex - 1;
    handleJumpToResult(prevIndex);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleJumpToResult(currentResultIndex);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      handlePrevious();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute top-4 left-4 right-4 bg-slate-800 border border-slate-600 rounded-lg shadow-xl z-50 max-h-96 overflow-hidden">
      {/* Search Header */}
      <div className="p-3 border-b border-slate-600">
        <div className="flex items-center space-x-2">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-white placeholder-slate-400 focus:outline-none text-sm"
            autoFocus
          />
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results Summary */}
        {searchQuery && (
          <div className="flex items-center justify-between mt-2 text-xs text-slate-400">
            <span>
              {searchResults.length === 0
                ? 'No results found'
                : `${searchResults.length} result${searchResults.length === 1 ? '' : 's'}`
              }
            </span>
            {searchResults.length > 1 && (
              <div className="flex items-center space-x-1">
                <button
                  onClick={handlePrevious}
                  className="p-1 hover:bg-slate-700 rounded transition-colors"
                  title="Previous result"
                >
                  <ChevronUp className="w-3 h-3" />
                </button>
                <span className="text-slate-300">
                  {currentResultIndex + 1} of {searchResults.length}
                </span>
                <button
                  onClick={handleNext}
                  className="p-1 hover:bg-slate-700 rounded transition-colors"
                  title="Next result"
                >
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search Results */}
      {searchQuery && searchResults.length > 0 && (
        <div className="max-h-64 overflow-y-auto">
          {searchResults.map((result, index) => (
            <button
              key={result.id}
              onClick={() => handleJumpToResult(index)}
              className={`w-full p-3 text-left hover:bg-slate-700 transition-colors border-b border-slate-700/50 ${
                index === currentResultIndex ? 'bg-blue-600/20 border-blue-500/50' : ''
              }`}
            >
              <div className="flex items-start space-x-3">
                {/* Avatar */}
                <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                  {result.username?.charAt(0)?.toUpperCase() || '?'}
                </div>

                {/* Message Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline space-x-2 mb-1">
                    <span className="font-semibold text-white text-sm truncate">
                      {result.username || 'Anonymous'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {result.createdAt?.toDate?.()?.toLocaleDateString() || 'Unknown date'}
                    </span>
                  </div>

                  {/* Message Content with Highlighting */}
                  <div className="text-sm text-slate-300">
                    {result.matchType === 'text' && result.text ? (
                      <div
                        dangerouslySetInnerHTML={{
                          __html: highlightText(result.text, searchQuery)
                        }}
                      />
                    ) : result.matchType === 'username' ? (
                      <div className="text-blue-400 font-medium">
                        User: {result.username}
                      </div>
                    ) : result.matchType === 'filename' ? (
                      <div className="text-green-400">
                        📎 {result.fileName}
                      </div>
                    ) : (
                      <div className="text-slate-400 italic">
                        {result.type === 'media' ? 'Media message' :
                         result.type === 'poll' ? 'Poll message' :
                         'Message'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No Results */}
      {searchQuery && searchResults.length === 0 && (
        <div className="p-6 text-center text-slate-400">
          <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No messages found matching "{searchQuery}"</p>
          <p className="text-xs mt-1">Try searching for usernames or message content</p>
        </div>
      )}
    </div>
  );
};

// Helper function to highlight search text
const highlightText = (text, query) => {
  if (!query) return text;

  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(regex, '<mark class="bg-yellow-400 text-slate-900 px-1 rounded">$1</mark>');
};

export default MessageSearch;
