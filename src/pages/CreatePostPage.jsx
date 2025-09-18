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

const CreatePostPage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { communityId: routeCommunityId } = useParams();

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

  // Fetch Communities + Tags
  useEffect(() => {
    if (!currentUser) return;

    const fetchData = async () => {
      try {
        setIsFetching(true);

        // Fetch user's joined communities
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (userDocSnap.exists()) {
          const userData = userDocSnap.data();
          setUserDisplayName(userData.displayName || 'Anonymous');

          const communityIds = userData.joinedCommunitiesIDs || [];
          if (communityIds.length > 0) {
            const communityPromises = communityIds.map((id) =>
              getDoc(doc(db, 'communities', id))
            );
            const communityDocs = await Promise.all(communityPromises);
            const communities = communityDocs
              .filter((d) => d.exists())
              .map((d) => ({ id: d.id, ...d.data() }));
            setJoinedCommunities(communities);
          }
        }

        // Fetch all tags from Firestore
        const tagsCollectionRef = collection(db, 'tags');
        const tagsSnapshot = await getDocs(tagsCollectionRef);
        const tagsList = tagsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setAvailableTags(tagsList);
      } catch (err) {
        console.error('Error fetching form data:', err);
        setError('Failed to load form data.');
      } finally {
        setIsFetching(false);
      }
    };

    fetchData();
  }, [currentUser, routeCommunityId]);

  // Handle image selection
  const handleImageChange = (e) => {
    setError('');
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png'];
      const maxSizeInBytes = 5 * 1024 * 1024; // 5MB
      if (!allowedTypes.includes(file.type))
        return setError('Invalid file type. Please select a JPG or PNG.');
      if (file.size > maxSizeInBytes)
        return setError('File is too large. Maximum size is 5MB.');
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Remove selected image
  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  // Upload image to Cloudinary
  const uploadImageToCloudinary = async (file) => {
    const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      throw new Error('Missing Cloudinary configuration in .env file');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!res.ok) throw new Error('Cloudinary upload failed');

    const data = await res.json();
    return data.secure_url;
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    if (!communityId) {
      setError('You must select a community to create a post.');
      setIsLoading(false);
      return;
    }

    if (!title.trim() || !selectedTags.length) {
      setError('A title and at least one tag are required for your post.');
      setIsLoading(false);
      return;
    }

    try {
      let imageUrl = null;
      if (imageFile) {
        imageUrl = await uploadImageToCloudinary(imageFile);
      }

      const selectedCommunity = joinedCommunities.find(
        (c) => c.id === communityId
      );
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
        upvotes: 0,
        downvotes: 0,
        upvoters: [],
        downvoters: [],
      };

      await addDoc(collection(db, 'posts'), postData);

      await updateDoc(doc(db, 'communities', communityId), {
        postCount: increment(1),
      });

      setSuccess('✅ Post created successfully!');
      setTimeout(() => navigate(`/app/community/${communityId}`), 1200);
    } catch (err) {
      console.error('Post creation error:', err);
      setError(`Failed to create post: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // JSX UI
  return (
    <>
      <div className="w-full bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 border border-white/10">
        <h1 className="text-3xl font-bold text-white mb-6 border-b border-white/10 pb-4">
          Create a Post
        </h1>

        {/* Error / Success Messages */}
        {error && (
          <p className="bg-red-500/30 text-white text-center p-3 rounded-lg mb-4">
            {error}
          </p>
        )}
        {success && (
          <p className="bg-green-500/30 text-white text-center p-3 rounded-lg mb-4">
            {success}
          </p>
        )}

        {isFetching ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <LoaderCircle className="animate-spin mr-2" />
            Loading form...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Community Selection */}
            <div>
              {routeCommunityId ? (
                <div className="p-4 bg-slate-700/40 border border-purple-500/40 rounded-lg">
                  <p className="text-gray-300 text-sm mb-1">Posting to</p>
                  <h2 className="text-xl font-semibold text-white">
                    {joinedCommunities.find((c) => c.id === routeCommunityId)
                      ?.communityName || 'Selected Community'}
                  </h2>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="community"
                    className="block text-sm font-medium text-gray-300 mb-2"
                  >
                    Choose a community <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="community"
                    value={communityId}
                    onChange={(e) => setCommunityId(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
                  >
                    <option value="" disabled>
                      Select a community
                    </option>
                    {joinedCommunities.length === 0 ? (
                      <option value="" disabled>
                        No communities joined yet
                      </option>
                    ) : (
                      joinedCommunities.map((comm) => (
                        <option
                          key={comm.id}
                          value={comm.id}
                          className="bg-slate-700 text-gray-200"
                        >
                          {comm.communityName}
                        </option>
                      ))
                    )}
                  </select>
                </>
              )}
            </div>

            {/* Title */}
            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                Title <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="An interesting title"
                required
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
              />
            </div>

            {/* Content */}
            <div>
              <label
                htmlFor="content"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                Content
              </label>
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What's on your mind? (optional)"
                rows={8}
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Tags
              </label>
              <div className="p-3 bg-white/5 border border-white/20 rounded-lg">
                <div className="flex flex-wrap gap-2 mb-3 min-h-[2rem]">
                  {selectedTags.length === 0 && (
                    <p className="text-gray-400 text-sm">No tags selected</p>
                  )}
                  {selectedTags.map((tag) => (
                    <div
                      key={tag}
                      className="flex items-center gap-2 bg-purple-600/50 text-white px-3 py-1 rounded-full text-sm"
                    >
                      <span>{tag.name || tag}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedTags(
                            selectedTags.filter(
                              (t) => (t.id || t) !== (tag.id || tag)
                            )
                          )
                        }
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setIsTagModalOpen(true)}
                  className="w-full text-purple-300 font-semibold hover:bg-white/10 py-2 rounded-lg transition-colors"
                >
                  Add Tags
                </button>
              </div>
            </div>

            {/* Image Upload */}
            <div>
              <label
                htmlFor="image-upload"
                className="w-full cursor-pointer flex items-center justify-center gap-3 px-4 py-4 bg-white/5 border-2 border-dashed border-white/20 rounded-lg text-gray-300 hover:border-purple-400 hover:text-white transition-all"
              >
                <ImagePlus size={20} />
                <span>{imageFile ? 'Change Image' : 'Upload Image'}</span>
              </label>
              <input
                ref={imageInputRef}
                type="file"
                id="image-upload"
                className="hidden"
                accept="image/png, image/jpeg"
                onChange={handleImageChange}
              />
              {imagePreview && (
                <div className="mt-4 relative">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full max-h-80 rounded-lg object-contain bg-black/20"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full text-white hover:bg-black/80"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>

            {/* Buttons */}
            <div className="flex justify-end gap-4 pt-4">
              <button
                type="button"
                onClick={() => navigate('/app')}
                className="bg-gray-700 text-white font-semibold py-2 px-6 rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="bg-purple-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center disabled:opacity-50"
              >
                {isLoading ? <LoaderCircle className="animate-spin mr-2" /> : null}
                {isLoading ? 'Posting...' : 'Post'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Tag Selector Modal */}
      <TagSelectorModal
        isOpen={isTagModalOpen}
        onClose={() => setIsTagModalOpen(false)}
        availableTags={availableTags}
        selectedTags={selectedTags}
        onTagSelect={setSelectedTags}
      />
    </>
  );
};

export default CreatePostPage;
