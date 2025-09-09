import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ImagePlus, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { db } from '../firebase.jsx';
import { doc, getDoc } from 'firebase/firestore';

const CreatePostModal = ({ isOpen, onClose }) => {
  const { currentUser } = useAuth();
  const [joinedCommunities, setJoinedCommunities] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [community, setCommunity] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  // Fetch the user's joined communities to populate the dropdown
  useEffect(() => {
    if (!currentUser || !isOpen) return;

    const fetchJoinedCommunities = async () => {
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        const communityIds = userData.joinedCommunitiesIDs || [];

        if (communityIds.length > 0) {
          const communityPromises = communityIds.map(id => getDoc(doc(db, 'communities', id)));
          const communityDocs = await Promise.all(communityPromises);
          
          const communities = communityDocs
            .filter(docSnap => docSnap.exists())
            .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
          
          setJoinedCommunities(communities);
          if (!community && communities.length > 0) {
            setCommunity(communities[0].id);
          }
        }
      }
    };
    fetchJoinedCommunities();
  }, [currentUser, isOpen, community]);


  const handleImageChange = (e) => {
    setError('');
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png'];
      const maxSizeInBytes = 5 * 1024 * 1024; // 5MB limit for posts
      if (!allowedTypes.includes(file.type)) return setError('Invalid file type. Please select a JPG or PNG.');
      if (file.size > maxSizeInBytes) return setError('File is too large. Maximum size is 5MB.');
      
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // --- TODO: Full Backend Logic ---
    console.log({ community, title, content, tags: tags.split(',').map(t => t.trim()), imageFile });
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setIsLoading(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        {/* --- RESTRUCTURED MODAL LAYOUT --- */}
        <motion.div
          initial={{ y: -50, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -50, opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="bg-slate-800/80 backdrop-blur-lg rounded-2xl w-full max-w-2xl border border-white/10 shadow-xl flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 1. Modal Header (Fixed) */}
          <div className="flex-shrink-0 flex justify-between items-center p-6 border-b border-white/10">
            <h2 className="text-2xl font-bold text-white">Create a Post</h2>
            <button 
              onClick={onClose}
              className="p-2 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white transition-colors"
            >
              <X size={24} />
            </button>
          </div>
          
          {/* 2. Modal Body (Scrollable) */}
          <div className="flex-grow overflow-y-auto p-6">
            {error && <p className="bg-red-500/30 text-white text-center p-3 rounded-lg mb-4">{error}</p>}
            
            <form id="create-post-form" onSubmit={handleSubmit} className="space-y-4">
              {/* Community Selector */}
              <div>
                <label htmlFor="community" className="block text-sm font-medium text-gray-300 mb-2">Community</label>
                <select id="community" value={community} onChange={(e) => setCommunity(e.target.value)} required className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all">
                  <option value="" disabled>Select a community...</option>
                  {joinedCommunities.map(comm => (<option key={comm.id} value={comm.id} className="bg-slate-700 text-white">{comm.communityName}</option>))}
                </select>
              </div>
              
              {/* Title, Content, Tags... */}
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">Title</label>
                <input type="text" id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="An interesting title" required className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all" />
              </div>
              <div>
                <label htmlFor="content" className="block text-sm font-medium text-gray-300 mb-2">Content</label>
                <textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="What's on your mind?" rows={5} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all" />
              </div>
              <div>
                <label htmlFor="tags" className="block text-sm font-medium text-gray-300 mb-2">Tags</label>
                <input type="text" id="tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g., calculus, homework-help, integration" className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all" />
              </div>
              
              {/* Image Upload & Preview */}
              <div>
                <label htmlFor="image-upload" className="w-full cursor-pointer flex items-center justify-center gap-3 px-4 py-3 bg-white/5 border-2 border-dashed border-white/20 rounded-lg text-gray-300 hover:border-purple-400 hover:text-white transition-all">
                  <ImagePlus size={20} />
                  <span>{imageFile ? "Change Image" : "Add an Image"}</span>
                </label>
                <input type="file" id="image-upload" className="hidden" accept="image/png, image/jpeg" onChange={handleImageChange}/>
                {imagePreview && (
                  <div className="mt-4">
                    <img src={imagePreview} alt="Preview" className="w-full max-h-64 rounded-lg object-contain bg-black/20" />
                  </div>
                )}
              </div>
            </form>
          </div>

          {/* 3. Modal Footer (Fixed) */}
          <div className="flex-shrink-0 flex justify-end gap-4 p-6 border-t border-white/10">
            <button 
              type="button" 
              onClick={onClose}
              className="bg-gray-700 text-white font-semibold py-2 px-6 rounded-lg hover:bg-gray-600 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit"
              form="create-post-form" // This links the button to the form
              disabled={isLoading}
              className="bg-purple-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center disabled:opacity-50"
            >
              {isLoading ? <LoaderCircle className="animate-spin mr-2" /> : null}
              {isLoading ? 'Posting...' : 'Post'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CreatePostModal;