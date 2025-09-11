import React, { useState, useEffect, useRef } from 'react'; 
import { useAuth } from '../context/AuthContext.jsx';
import { db } from '../firebase.jsx';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  arrayUnion,
} from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash } from 'lucide-react';
import { debounce } from 'lodash';
import TagSelectorModal from '../components/TagSelectorModal'; //  import your modal

const CommunityCreationPage = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [communityName, setCommunityName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [rules, setRules] = useState(['']); 
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [nameError, setNameError] = useState('');
  const [isCheckingName, setIsCheckingName] = useState(false);
  const [title, setTitle] = useState('');
  const [isTagModalOpen, setIsTagModalOpen] = useState(false);

  // if you want to use the modal's onTagSelect callback
  // (modal calls onTagSelect with updated tags)

  // One centralized errors object
  const [errors, setErrors] = useState({
    communityName: '',
    description: '',
    tags: '',
    title: ''
  });

  // Refs for auto-scroll
  const communityNameRef = useRef(null);
  const descriptionRef = useRef(null);
  const tagsRef = useRef(null);

  const availableTags = [
    'Java', 'Python', 'Web Development', 'React', 'Data Science',
    'Machine Learning', 'AI', 'Cybersecurity', 'Mobile Development',
    'Game Development', 'UX/UI Design', 'Cloud Computing', 'Networking'
  ];

  //  Debounced uniqueness check
  const checkCommunityNameUniqueness = debounce(async (name) => {
    if (!name || name.trim().length < 2) {
      setNameError('');
      return;
    }

    setIsCheckingName(true);
    setNameError('');

    try {
      const communitiesRef = collection(db, 'communities');
      const q = query(communitiesRef, where('communityName', '==', name.trim()));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        setNameError('This Community Name already exists.');
      } else {
        setNameError('');
      }
    } catch (err) {
      console.error('Error checking community name:', err);
      setNameError('Error checking name. Please try again.');
    } finally {
      setIsCheckingName(false);
    }
  }, 1000);

  useEffect(() => {
    checkCommunityNameUniqueness(communityName);

    return () => {
      checkCommunityNameUniqueness.cancel();
    };
  }, [communityName]);

  const handleTagSelection = (tag) => {
    setSelectedTags((prevTags) => {
      const newTags = prevTags.includes(tag)
        ? prevTags.filter((t) => t !== tag)
        : [...prevTags, tag];

      // ✅ Clear error if at least one tag is selected
      if (newTags.length > 0) {
        setErrors((prev) => ({ ...prev, tags: '' }));
      }

      return newTags;
    });
  };

  const handleRuleChange = (index, value) => {
    const newRules = [...rules];
    newRules[index] = value;
    setRules(newRules);
  };

  const handleAddRule = () => {
    if (rules.length < 7) {
      setRules([...rules, '']);
    }
  };

  const handleRemoveRule = (index) => {
    setRules(rules.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccess('');
    setErrors({ communityName: '', description: '', tags: '' });

    // ✅ Community Name validation
    if (!communityName || nameError) {
      const message = !communityName
        ? 'Community name is required.'
        : 'This Community Name already exists.';
      setErrors((prev) => ({ ...prev, communityName: message }));
      communityNameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!title.trim()) {
    setErrors(prev => ({ ...prev, title: 'Title is required.' }));
    return;
    }

    // ✅ Description validation
    if (!description.trim()) {
      setErrors((prev) => ({ ...prev, description: 'Description is required.' }));
      descriptionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // ✅ Tags validation
    if (selectedTags.length === 0) {
      setErrors((prev) => ({ ...prev, tags: 'Select at least one tag.' }));
      tagsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setLoading(true);

    try {
      const communityData = {
        communityName: communityName.trim(),
        title,
        description,
        ownerId: currentUser.uid,
        moderatorIds: [currentUser.uid],
        tags: selectedTags,
        numMembers: 1,
        numPosts: 0,
        rules: rules.filter(rule => rule.trim() !== ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const newCommunityRef = await addDoc(collection(db, 'communities'), communityData);
      const communityId = newCommunityRef.id;

      await addDoc(collection(db, 'communityMembers'), {
        communityId,
        userId: currentUser.uid,
        joinedAt: serverTimestamp(),
        role: 'owner',
      });

      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        createdCommunitiesIDs: arrayUnion(communityId),
        joinedCommunitiesIDs: arrayUnion(communityId),
        moderatorInCommunitiesIDs: arrayUnion(communityId),
      });

      setSuccess('Community created successfully!');
      setTimeout(() => {
        navigate(`/app/community/${communityId}`);
      }, 2500);
    } catch (err) {
      console.error("Failed to create community: ", err);
      setErrors((prev) => ({ ...prev, communityName: 'Failed to create community. Please try again.' }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen from-[#4c3a7a] via-[#5c4a8d] to-[#3a2a60] text-white flex items-center justify-center py-12">
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 shadow-xl w-full max-w-4xl mx-4 my-8 border border-white/10">
        <h2 className="text-3xl font-bold text-center text-gray-200 mb-6">Create a New Community</h2>

        {success && <p className="bg-green-500 text-white p-3 rounded mb-4 text-center">{success}</p>}

        <form onSubmit={handleSubmit}>
          {/* Community Name */}
          <div className="mb-6" ref={communityNameRef}>
            <label htmlFor="communityName" className="block text-lg font-medium text-gray-400 mb-2">Community Name</label>
            <input
              type="text"
              id="communityName"
              value={communityName}
              onChange={(e) => {
                setCommunityName(e.target.value);
                setErrors((prev) => ({ ...prev, communityName: '' })); // ✅ clear error on typing
              }}
              className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${
                errors.communityName || nameError
                  ? 'border-red-500 focus:ring-red-500'
                  : 'border-gray-600 focus:ring-purple-500'
              }`}
              placeholder="e.g., Python Developers"
              required
            />
            {(errors.communityName || nameError) && (
              <p className="text-red-400 mt-2 text-sm">{errors.communityName || nameError}</p>
            )}
          </div>

          {/* Title */}
         <div className="mb-6">
         <label htmlFor="title" className="block text-lg font-medium text-gray-400 mb-2">
         Title
         </label>
         <input
         type="text"
         id="title"
         value={title}
         onChange={(e) => {
         setTitle(e.target.value);
         setErrors((prev) => ({ ...prev, title: '' })); // ✅ clear error on typing
        }}
         className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${
         errors.title
         ? 'border-red-500 focus:ring-red-500'
         : 'border-gray-600 focus:ring-purple-500'
        }`}
         placeholder="Enter a title for your community"
         required
        />
         {errors.title && <p className="text-red-400 mt-2 text-sm">{errors.title}</p>}
        </div>

          {/* Description */}
          <div className="mb-6" ref={descriptionRef}>
            <label htmlFor="description" className="block text-lg font-medium text-gray-400 mb-2">Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((prev) => ({ ...prev, description: '' })); // ✅ clear error on typing
              }}
              rows="4"
              className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${
                errors.description
                  ? 'border-red-500 focus:ring-red-500'
                  : 'border-gray-600 focus:ring-purple-500'
              }`}
              placeholder="Describe your community in a few sentences."
              required
            />
            {errors.description && <p className="text-red-400 mt-2 text-sm">{errors.description}</p>}
          </div>

          {/* Tags (Modal-based) */}
          <div className="mb-6" ref={tagsRef}>
          <h3 className="text-lg font-medium text-gray-400 mb-2">Community Tags</h3>
          <p className="text-sm text-gray-500 mb-4">Select at least one tag that best represents your community's topic.</p>

          <button
          type="button"
          onClick={() => setIsTagModalOpen(true)}
          className="bg-gray-700 hover:bg-gray-600 text-gray-200 px-4 py-2 rounded-lg transition-colors"
          >
          Choose Tags
         </button>

         {/* Show selected tags */}
         {selectedTags.length > 0 && (
         <div className="flex flex-wrap gap-2 mt-3">
         {selectedTags.map(tag => (
         <span
          key={tag}
          className="px-4 py-1 bg-purple-900 text-white rounded-full text-sm"
         >
          {tag}
        </span>
        ))}
        </div>
        )}

        {errors.tags && <p className="text-red-400 mt-2 text-sm">{errors.tags}</p>}

        {/* Modal */}
        <TagSelectorModal
        isOpen={isTagModalOpen}
        onClose={() => setIsTagModalOpen(false)}
        availableTags={availableTags.map(tag => ({ id: tag, name: tag }))} // modal expects {id, name}
        selectedTags={selectedTags}
        onTagSelect={setSelectedTags} // modal will handle toggling tags
        />
       </div>


          {/* Rules */}
          <div className="mb-6">
            <h3 className="text-lg font-medium text-gray-400 mb-2">Community Rules</h3>
            <p className="text-sm text-gray-500 mb-4">You can set up to 7 rules for your community.</p>
            {rules.map((rule, index) => (
              <div key={index} className="flex items-center mb-2">
                <input
                  type="text"
                  value={rule}
                  onChange={(e) => handleRuleChange(index, e.target.value)}
                  className="w-full px-4 py-2 border border-gray-600 rounded-md bg-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-600 mr-2"
                  placeholder={`Rule ${index + 1}`}
                />
                {rules.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRule(index)}
                    className="p-2 rounded-full text-gray-400 hover:bg-gray-700 transition-colors duration-200"
                  >
                    <Trash />
                  </button>
                )}
              </div>
            ))}
            {rules.length < 7 && (
              <button
                type="button"
                onClick={handleAddRule}
                className="flex items-center text-purple-400 hover:text-purple-500 mt-2 transition-colors duration-200"
              >
                <Plus className="mr-2" /> Add another rule
              </button>
            )}
          </div>

          {/* Submit */}
          <div className="text-center">
            <button
              type="submit"
              className="w-full md:w-auto px-8 py-3 rounded-md font-bold transition-colors duration-200 bg-purple-500 hover:bg-purple-600"
            >
              {loading ? 'Creating...' : 'Create Community'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CommunityCreationPage;
