import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search } from 'lucide-react';

const TagSelectorModal = ({ isOpen, onClose, availableTags, selectedTags, onTagSelect }) => {
  const [searchTerm, setSearchTerm] = useState('');

  // Filter tags based on the search term
  const filteredTags = availableTags.filter(tag =>
  typeof tag.name === 'string' && tag.name.toLowerCase().includes(searchTerm.toLowerCase())
);

  const handleTagClick = (tagName) => {
  onTagSelect(prevTags => {
    if (prevTags.includes(tagName)) {
      return prevTags.filter(t => t !== tagName);
    }
    if (prevTags.length >= 5) {
      return prevTags; // max 5 tags
    }
    return [...prevTags, tagName];
  });
};


  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: -30, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -30, opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="bg-slate-900 rounded-2xl w-full max-w-lg border border-white/20 shadow-xl flex flex-col h-full max-h-[500px]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex-shrink-0 flex justify-between items-center p-4 border-b border-white/10">
            <h2 className="text-xl font-bold text-white">Add tags to your post</h2>
            <button onClick={onClose} className="p-2 rounded-full text-gray-400 hover:bg-gray-700">
              <X size={20} />
            </button>
          </div>

          {/* Search Bar */}
          <div className="p-4 flex-shrink-0">
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input 
                type="text"
                placeholder="Search for tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-800 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* Tag List */}
          <div className="flex-grow overflow-y-auto p-4 space-y-2">
            {filteredTags.map(tag => (
              <div 
                key={tag.id}
                onClick={() => handleTagClick(tag.name)}
                className="flex items-center p-3 rounded-lg hover:bg-slate-700/50 cursor-pointer transition-colors"
              >
                <input 
                  type="checkbox"
                  readOnly
                  checked={selectedTags.includes(tag.name)}
                  className="w-5 h-5 rounded-md bg-slate-700 border-slate-600 text-purple-500 focus:ring-purple-600"
                />
                <span className="ml-4 text-gray-200">{tag.name}</span>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="flex-shrink-0 flex justify-end p-4 border-t border-white/10">
            <button 
              onClick={onClose}
              className="bg-purple-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-purple-700 transition-colors"
            >
              Done
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default TagSelectorModal;
