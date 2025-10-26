import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import {
  doc,
  getDoc,
  collection,
  getDocs,
  addDoc,
  serverTimestamp,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { ImagePlus, LoaderCircle, X } from 'lucide-react';
import TagSelectorModal from '../components/TagSelectorModal';
import Toast from '../components/Toast.jsx'; // <-- ADD TOAST IMPORT
const CreatePostPage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { communityId: routeCommunityId, postId } = useParams();
  const isEditMode = !!postId;

  // State for data & form
  const [joinedCommunities, setJoinedCommunities] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);
  const [userDisplayName, setUserDisplayName] = useState('');
  const [isFetching, setIsFetching] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isTagModalOpen, setIsTagModalOpen] = useState(false);

  // Form State
  const [communityId, setCommunityId] = useState(routeCommunityId || '');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const imageInputRef = useRef(null);

  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'info' }); // <-- ADD TOAST STATE
    const [userJoinedCommunityIds, setUserJoinedCommunityIds] = useState([]);
  // Effect for fetching general form data (communities, tags)
  useEffect(() => {
    if (!currentUser) return;
    const fetchFormData = async () => {
      if (!isEditMode) setIsFetching(true);
      try {
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          setUserDisplayName(userData.displayName || 'Anonymous');
          const communityIds = userData.joinedCommunitiesIDs || [];
          setUserJoinedCommunityIds(communityIds); // Store just the IDs
          if (communityIds.length > 0) {
            const communityPromises = communityIds.map((id) => getDoc(doc(db, 'communities', id)));
            const communityDocs = await Promise.all(communityPromises);
            const communities = communityDocs.filter((d) => d.exists()).map((d) => ({ id: d.id, ...d.data() }));
            setJoinedCommunities(communities);
          } else {
                         setJoinedCommunities([]); // Ensure it's empty if no IDs
                    }
        }
        const tagsCollectionRef = collection(db, 'tags');
        const tagsSnapshot = await getDocs(tagsCollectionRef);
        const tagsList = tagsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        setAvailableTags(tagsList);
      } catch (err) {
        console.error('Error fetching form data:', err);
        setError('Failed to load form data.');
      } finally {
        if (!isEditMode) setIsFetching(false);
      }
    };
    fetchFormData();
  }, [currentUser, isEditMode]);

  // Effect for fetching post data in Edit Mode
  useEffect(() => {
    if (!isEditMode || !currentUser) return;
    const fetchPostForEdit = async () => {
      setIsFetching(true);
      try {
        const postDocRef = doc(db, 'posts', postId);
        const postDocSnap = await getDoc(postDocRef);
        if (postDocSnap.exists()) {
          const postData = postDocSnap.data();
          if (postData.authorId !== currentUser.uid) {
            setError("You are not authorized to edit this post.");
            setTimeout(() => navigate('/app'), 2000);
            return;
          }
          setTitle(postData.title);
          setContent(postData.content || '');
          setSelectedTags(postData.tags || []);
          setCommunityId(postData.communityId);
          setImagePreview(postData.imageUrl || '');
        } else {
          setError("Post not found.");
        }
      } catch (err) {
        console.error("Error fetching post for edit:", err);
        setError("Failed to load post data for editing.");
      } finally {
        setIsFetching(false);
      }
    };
    fetchPostForEdit();
  }, [postId, isEditMode, currentUser, navigate]);

  const handleImageChange = (e) => {
    setError('');
    const file = e.target.files[0];
    if (file) {
      if (!['image/jpeg', 'image/png'].includes(file.type)) return setError('Invalid file type. Please select a JPG or PNG.');
      if (file.size > 5 * 1024 * 1024) return setError('File is too large. Maximum size is 5MB.');
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    if (imageInputRef.current) { imageInputRef.current.value = ''; }
  };

  const uploadImageToCloudinary = async (file) => {
    const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;
    if (!cloudName || !uploadPreset) throw new Error('Missing Cloudinary configuration');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: formData });
    if (!res.ok) throw new Error('Cloudinary upload failed');
    const data = await res.json();
    return data.secure_url;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');
    if (!communityId || !title.trim() || selectedTags.length === 0) {
      setError('A community, title, and at least one tag are required.');
      setIsLoading(false);
      return;
    }
    // --- ADD JOIN CHECK (only for CREATE mode) ---
        if (!isEditMode && !userJoinedCommunityIds.includes(communityId)) {
            const selectedCommunity = joinedCommunities.find(c => c.id === communityId);
            const communityName = selectedCommunity?.communityName || 'the selected community';
            setToast({
                isOpen: true,
                message: `Join ${communityName} to post`,
                type: 'error',
            });
            setIsLoading(false); // Stop loading
            return; // Stop submission
        }
        // --- END JOIN CHECK ---
    try {
      let imageUrl = imagePreview;
      if (imageFile) {
        imageUrl = await uploadImageToCloudinary(imageFile);
      }
      if (isEditMode) {
        const postRef = doc(db, 'posts', postId);
        await updateDoc(postRef, {
          title: title.trim(),
          content: content.trim(),
          tags: selectedTags,
          imageUrl,
          updatedAt: serverTimestamp(),
          isEdited: true,
        });
        setSuccess('✅ Post updated successfully!');
        setTimeout(() => navigate(`/app/post/${postId}`), 1200);
      } else {
        const selectedCommunity = joinedCommunities.find((c) => c.id === communityId);
        const communityName = selectedCommunity?.communityName || communityId;
        const postData = {
          title: title.trim(),
          content: content.trim(),
          tags: selectedTags,
          authorId: currentUser.uid,
          authorName: userDisplayName || 'Anonymous',
          createdAt: serverTimestamp(),
          imageUrl,
          communityId,
          communityName,
          commentsCount: 0,
          votes: 0,
          voters: {},
          isEdited: false,
          isReported: false,
          isApproved: false, // Changed from null to false for consistency
          isDeleted: false,  // THIS IS THE NEW LINE
          upvotes: 0,
          downvotes: 0,
          upvoters: [],
          downvoters: [],
        };
        const newPostRef = await addDoc(collection(db, 'posts'), postData);
        await updateDoc(doc(db, 'communities', communityId), { numPosts: increment(1) });
        setSuccess('✅ Post created successfully!');
        setTimeout(() => navigate(`/app/post/${newPostRef.id}`), 1200);
      }
    } catch (err) {
      console.error('Post submission error:', err);
      setError(`Failed to submit post: ${err.message}`);
    } finally {
      if (!success) setIsLoading(false);
    }
  };

  return (
    <>
      <div className="w-full bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 border border-white/10">
        <h1 className="text-3xl font-bold text-white mb-6 border-b border-white/10 pb-4">
          {isEditMode ? 'Edit Post' : 'Create a Post'}
        </h1>
        {error && <p className="bg-red-500/30 text-white text-center p-3 rounded-lg mb-4">{error}</p>}
        {success && <p className="bg-green-500/30 text-white text-center p-3 rounded-lg mb-4">{success}</p>}
        {isFetching ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <LoaderCircle className="animate-spin mr-2" />
            Loading form...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              {isEditMode ? (
                <div className="p-4 bg-slate-700/40 border border-white/20 rounded-lg">
                  <p className="text-gray-300 text-sm mb-1">Community (cannot be changed)</p>
                  <h2 className="text-xl font-semibold text-white">
                    {joinedCommunities.find((c) => c.id === communityId)?.communityName || '...'}
                  </h2>
                </div>
              ) : (
                <>
                  <label htmlFor="community" className="block text-sm font-medium text-gray-300 mb-2">
                    Choose a community <span className="text-red-400">*</span>
                  </label>
                  <select id="community" value={communityId} onChange={(e) => setCommunityId(e.target.value)} required className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-400">
                    <option value="" disabled>Select a community</option>
                    {joinedCommunities.map((comm) => (
                      <option key={comm.id} value={comm.id} className="bg-slate-700 text-gray-200">{comm.communityName}</option>
                    ))}
                  </select>
                </>
              )}
            </div>
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
                Title <span className="text-red-400">*</span>
              </label>
              <input type="text" id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="An interesting title" required className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400" />
            </div>
            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-300 mb-2">Content</label>
              <textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="What's on your mind? (optional)" rows={8} className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Tags <span className="text-red-400">*</span></label>
              <div className="p-3 bg-white/5 border border-white/20 rounded-lg">
                <div className="flex flex-wrap gap-2 mb-3 min-h-[2rem]">
                  {selectedTags.map((tag) => (
                    <div key={tag} className="flex items-center gap-2 bg-purple-600/50 text-white px-3 py-1 rounded-full text-sm">
                      <span>{tag}</span>
                      <button type="button" onClick={() => setSelectedTags(selectedTags.filter((t) => t !== tag))}>
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={() => setIsTagModalOpen(true)} className="w-full text-purple-300 font-semibold hover:bg-white/10 py-2 rounded-lg">
                  Add Tags
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="image-upload" className="w-full cursor-pointer flex items-center justify-center gap-3 px-4 py-4 bg-white/5 border-2 border-dashed border-white/20 rounded-lg text-gray-300 hover:border-purple-400 hover:text-white">
                <ImagePlus size={20} />
                <span>{imagePreview ? 'Change Image' : 'Upload Image (Optional)'}</span>
              </label>
              <input ref={imageInputRef} type="file" id="image-upload" className="hidden" accept="image/png, image/jpeg" onChange={handleImageChange} />
              {imagePreview && (
                <div className="mt-4 relative">
                  <img src={imagePreview} alt="Preview" className="w-full max-h-80 rounded-lg object-contain bg-black/20" />
                  <button type="button" onClick={handleRemoveImage} className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full text-white hover:bg-black/80">
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-4 pt-4">
              <button type="button" onClick={() => navigate(-1)} className="bg-gray-700 text-white font-semibold py-2 px-6 rounded-lg hover:bg-gray-600">Cancel</button>
              <button type="submit" disabled={isLoading || success} className="bg-purple-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-purple-700 flex items-center justify-center disabled:opacity-50">
                {isLoading && <LoaderCircle className="animate-spin mr-2" />}
                {isLoading ? (isEditMode ? 'Saving...' : 'Posting...') : (isEditMode ? 'Save Changes' : 'Post')}
              </button>
            </div>
          </form>
        )}
      </div>

      <TagSelectorModal
        isOpen={isTagModalOpen}
        onClose={() => setIsTagModalOpen(false)}
        availableTags={availableTags}
        selectedTags={selectedTags}
        onTagSelect={setSelectedTags}
      />
      {/* --- ADD TOAST RENDERING --- */}
            {toast.isOpen && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    mode="notify" // Use notify mode
                    cancelText="OK" // Set button text
                    onCancel={() => setToast({ isOpen: false, message: '', type: 'info' })} // Action to close toast
                />
            )}
    </>
  );
};

export default CreatePostPage;