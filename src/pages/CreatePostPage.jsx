import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { doc, getDoc, collection, getDocs, addDoc, serverTimestamp, updateDoc, increment } from 'firebase/firestore';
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
            const communityPromises = communityIds.map(id => getDoc(doc(db, 'communities', id)));
            const communityDocs = await Promise.all(communityPromises);
            const communities = communityDocs
              .filter(d => d.exists())
              .map(d => ({ id: d.id, ...d.data() }));
            setJoinedCommunities(communities);
          }
        }

        // Fetch all tags from Firestore
        const tagsCollectionRef = collection(db, 'tags');
        const tagsSnapshot = await getDocs(tagsCollectionRef);
        const tagsList = tagsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setAvailableTags(tagsList);

      } catch (err) {
        console.error("Error fetching form data:", err);
        setError("Failed to load form data.");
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
      if (!allowedTypes.includes(file.type)) return setError('Invalid file type. Please select a JPG or PNG.');
      if (file.size > maxSizeInBytes) return setError('File is too large. Maximum size is 5MB.');
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  // Remove selected image
  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview('');
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  // Upload image to Cloudinary
  const uploadImageToCloudinary = async (file) => {
    const cloudName = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) throw new Error("Missing Cloudinary configuration");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error("Cloudinary upload failed");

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
      let imageUrl = imageFile ? await uploadImageToCloudinary(imageFile) : null;

      const selectedCommunity = joinedCommunities.find(c => c.id === communityId);
      const communityName = selectedCommunity?.communityName || communityId;

      const postData = {
        title: title.trim(),
        content: content.trim(),
        tags: selectedTags,
        authorId: currentUser.uid,
        authorName: userDisplayName || "Anonymous",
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

      setSuccess("✅ Post created successfully!");
      setTimeout(() => navigate(`/app/community/${communityId}`), 1200);

    } catch (err) {
      console.error(err);
      setError(`Failed to create post: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 border border-white/10">
      <h1 className="text-3xl font-bold text-white mb-6 border-b border-white/10 pb-4">Create a Post</h1>

      {error && <p className="bg-red-500/30 text-white text-center p-3 rounded-lg mb-4">{error}</p>}
      {success && <p className="bg-green-500/30 text-white text-center p-3 rounded-lg mb-4">{success}</p>}

      {isFetching ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <LoaderCircle className="animate-spin mr-2" />
          Loading form...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Community, Title, Content, Tags, Image Upload, Buttons */}
          {/* ...keep the same as your original JSX... */}
        </form>
      )}

      {/* Tag Selector Modal */}
      <TagSelectorModal
        isOpen={isTagModalOpen}
        onClose={() => setIsTagModalOpen(false)}
        availableTags={availableTags}
        selectedTags={selectedTags}
        onTagSelect={setSelectedTags}
      />
    </div>
  );
};

export default CreatePostPage;
