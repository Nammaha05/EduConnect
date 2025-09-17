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
    getDoc,
} from 'firebase/firestore';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash, X, LoaderCircle } from 'lucide-react';
import { debounce } from 'lodash';
import TagSelectorModal from '../components/TagSelectorModal';

const CommunityCreationPage = () => {
    const { currentUser } = useAuth();
    const navigate = useNavigate();
    const { communityId } = useParams();

    // ----------------------------
    // State for form fields
    // ----------------------------
    const [communityName, setCommunityName] = useState('');
    const [description, setDescription] = useState('');
    const [title, setTitle] = useState('');
    const [rules, setRules] = useState(['']);
    const [selectedTags, setSelectedTags] = useState([]);
    const [availabletags, setAvailabletags] = useState([]);

    // ----------------------------
    // UI / Feedback state
    // ----------------------------
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');
    const [nameError, setNameError] = useState('');
    const [isCheckingName, setIsCheckingName] = useState(false);
    const [isTagModalOpen, setIsTagModalOpen] = useState(false);

    // ----------------------------
    // Validation errors object
    // ----------------------------
    const [errors, setErrors] = useState({
        communityName: '',
        description: '',
        title: '',
        tags: '',
    });

    // ----------------------------
    // Refs for auto-scroll
    // ----------------------------
    const communityNameRef = useRef(null);
    const descriptionRef = useRef(null);
    const tagsRef = useRef(null);

    // ----------------------------
    // Constants for limits
    // ----------------------------
    const NAME_LIMIT = 25;
    const DESCRIPTION_LIMIT = 200;

    // ----------------------------
    // Debounced uniqueness check for community name
    // ----------------------------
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
            }
        } catch (err) {
            console.error('Error checking community name:', err);
            setNameError('Error checking name. Please try again.');
        } finally {
            setIsCheckingName(false);
        }
    }, 1000);

    // ----------------------------
    // Fetch tags + community data
    // ----------------------------
    useEffect(() => {
        if (!currentUser) return;
        const fetchTags = async () => {
            try {
                const tagsCollectionRef = collection(db, 'tags');
                const tagsSnapshot = await getDocs(tagsCollectionRef);
                const tagsList = tagsSnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                }));
                setAvailabletags(tagsList);
            } catch (err) {
                console.error("Error fetching tags:", err);
                setError("Failed to load tags.");
            }
        };
        const fetchCommunityData = async () => {
            if (!communityId) return;
            setLoading(true);
            try {
                const communityDocRef = doc(db, 'communities', communityId);
                const communityDocSnap = await getDoc(communityDocRef);
                if (communityDocSnap.exists()) {
                    const data = communityDocSnap.data();
                    if (data.ownerId !== currentUser.uid) {
                        navigate(`/app/community/${communityId}`);
                        return;
                    }
                    setCommunityName(data.communityName);
                    setDescription(data.description);
                    setTitle(data.title);
                    setRules(data.rules.length > 0 ? data.rules : ['']);
                    setSelectedTags(data.tags);
                    setError('');
                } else {
                    setError('Community not found.');
                    navigate('/app');
                }
            } catch (err) {
                console.error("Error fetching community:", err);
                setError("Failed to load community details.");
            } finally {
                setLoading(false);
            }
        };

        fetchTags();
        fetchCommunityData();

        if (!communityId) {
            checkCommunityNameUniqueness(communityName);
            return () => checkCommunityNameUniqueness.cancel();
        }
    }, [currentUser, communityId, communityName]);

    // ----------------------------
    // Handle rules add/remove
    // ----------------------------
    const handleRuleChange = (index, value) => {
        const newRules = [...rules];
        newRules[index] = value;
        setRules(newRules);
    };

    const handleAddRule = () => {
        if (rules.length < 7) setRules([...rules, '']);
    };

    const handleRemoveRule = (index) => {
        setRules(rules.filter((_, i) => i !== index));
    };

    // ----------------------------
    // Handle form submit (FIXED)
    // ----------------------------
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSuccess('');
        setErrors({ communityName: '', description: '', title: '', tags: '' });
        
        // --- Start Validation ---
        if (!communityId && (!communityName || nameError || communityName.length > NAME_LIMIT)) {
            const message = !communityName
                ? 'Community name is required.'
                : communityName.length > NAME_LIMIT
                    ? `Community name must be under ${NAME_LIMIT} characters.`
                    : 'This Community Name already exists.';
            setErrors((prev) => ({ ...prev, communityName: message }));
            communityNameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        if (!title.trim()) {
            setErrors(prev => ({ ...prev, title: 'Title is required.' }));
            return;
        }
        if (!description.trim() || description.length > DESCRIPTION_LIMIT) {
            const message = !description.trim()
                ? 'Description is required.'
                : `Description must be under ${DESCRIPTION_LIMIT} characters.`;
            setErrors((prev) => ({ ...prev, description: message }));
            descriptionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        if (selectedTags.length === 0) {
            setErrors((prev) => ({ ...prev, tags: 'Select at least one tag.' }));
            tagsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }
        // --- End Validation ---

        setLoading(true);
        let finalCommunityId = communityId; // Declare here to make it accessible to navigate

        try {
            const communityData = {
                communityName: communityName.trim(),
                title,
                description,
                tags: selectedTags,
                rules: rules.filter(rule => rule.trim() !== ''),
                updatedAt: serverTimestamp(),
            };

            if (communityId) {
                // EDIT MODE
                const communityDocRef = doc(db, 'communities', communityId);
                await updateDoc(communityDocRef, communityData);
                setSuccess('Community updated successfully!');
            } else {
                // CREATE MODE
                const newCommunityRef = await addDoc(collection(db, 'communities'), {
                    ...communityData,
                    ownerId: currentUser.uid,
                    moderatorIds: [currentUser.uid],
                    numMembers: 1,
                    numPosts: 0,
                    createdAt: serverTimestamp(),
                });
                finalCommunityId = newCommunityRef.id;

                await addDoc(collection(db, 'communityMembers'), {
                    communityId: finalCommunityId,
                    userId: currentUser.uid,
                    joinedAt: serverTimestamp(),
                    role: 'owner',
                });

                const userRef = doc(db, 'users', currentUser.uid);
                await updateDoc(userRef, {
                    createdCommunitiesIDs: arrayUnion(finalCommunityId),
                    joinedCommunitiesIDs: arrayUnion(finalCommunityId),
                    moderatorInCommunitiesIDs: arrayUnion(finalCommunityId),
                });
                setSuccess('Community created successfully!');
            }
            setTimeout(() => {
                navigate(`/app/community/${finalCommunityId}`);
            }, 2500);
        } catch (err) {
            console.error("Failed to save community:", err);
            setErrors((prev) => ({ ...prev, communityName: 'Failed to save community. Please try again.' }));
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div className="min-h-screen from-[#4c3a7a] via-[#5c4a8d] to-[#3a2a60] text-white flex items-center justify-center py-12">
                <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 shadow-xl w-full max-w-4xl mx-4 my-8 border border-white/10">
                    <h2 className="text-3xl font-bold text-center text-gray-200 mb-6">
                        {communityId ? 'Edit Community' : 'Create a New Community'}
                    </h2>
                    {success && <p className="bg-green-500 text-white p-3 rounded mb-4 text-center">{success}</p>}
                    {error && <p className="bg-red-500 text-white p-3 rounded mb-4 text-center">{error}</p>}
                    <form onSubmit={handleSubmit}>
                        {/* Community Name */}
                        <div className="mb-6" ref={communityNameRef}>
                            <label htmlFor="communityName" className="block text-lg font-medium text-gray-400 mb-2">
                                Community Name
                            </label>
                            <input
                                type="text"
                                id="communityName"
                                value={communityName}
                                onChange={(e) => {
                                    setCommunityName(e.target.value);
                                    setErrors((prev) => ({ ...prev, communityName: '' }));
                                }}
                                maxLength={NAME_LIMIT}
                                className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${
                                    errors.communityName || nameError
                                        ? 'border-red-500 focus:ring-red-500'
                                        : 'border-gray-600 focus:ring-purple-500'
                                }`}
                                placeholder="e.g., Python Developers"
                                required
                                disabled={!!communityId}
                            />
                            <div className="flex justify-between mt-1 text-sm">
                                <p className="text-gray-400">{communityName.length} / {NAME_LIMIT}</p>
                            </div>
                            {(errors.communityName || nameError) && (
                                <p className="text-red-400 mt-2 text-sm">{errors.communityName || nameError}</p>
                            )}
                            {communityId && (
                                <p className="text-gray-500 text-sm mt-1">Community names cannot be changed.</p>
                            )}
                        </div>
                        
                        {/* Title */}
                        <div className="mb-6">
                            <label htmlFor="title" className="block text-lg font-medium text-gray-400 mb-2">Title</label>
                            <input
                                type="text"
                                id="title"
                                value={title}
                                onChange={(e) => {
                                    setTitle(e.target.value);
                                    setErrors((prev) => ({ ...prev, title: '' }));
                                }}
                                className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${
                                    errors.title ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'
                                }`}
                                placeholder="Enter a title for your community"
                                required
                            />
                            {errors.title && <p className="text-red-400 mt-2 text-sm">{errors.title}</p>}
                        </div>

                        {/* Description */}
                        <div className="mb-6" ref={descriptionRef}>
                            <label htmlFor="description" className="block text-lg font-medium text-gray-400 mb-2">
                                Description
                            </label>
                            <textarea
                                id="description"
                                value={description}
                                onChange={(e) => {
                                    setDescription(e.target.value);
                                    setErrors((prev) => ({ ...prev, description: '' }));
                                }}
                                maxLength={DESCRIPTION_LIMIT}
                                rows="4"
                                className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${
                                    errors.description
                                        ? 'border-red-500 focus:ring-red-500'
                                        : 'border-gray-600 focus:ring-purple-500'
                                }`}
                                placeholder="Describe your community in a few sentences."
                                required
                            />
                            <div className="flex justify-between mt-1 text-sm">
                                <p className="text-gray-400">{description.length} / {DESCRIPTION_LIMIT}</p>
                            </div>
                            {errors.description && <p className="text-red-400 mt-2 text-sm">{errors.description}</p>}
                        </div>

                        {/* Tags */}
                        <div ref={tagsRef}>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Community Tags</label>
                            <div className="p-3 bg-white/5 border border-white/20 rounded-lg">
                                <div className="flex flex-wrap gap-2 mb-3 min-h-[2rem]">
                                    {selectedTags.length === 0 && <p className="text-gray-400 text-sm">No tags selected</p>}
                                    {selectedTags.map(tag => (
                                        <div
                                            key={tag}
                                            className="flex items-center gap-2 bg-purple-600/50 text-white px-3 py-1 rounded-full text-sm"
                                        >
                                            <span>{tag}</span>
                                            <button type="button" onClick={() => setSelectedTags(selectedTags.filter(t => t !== tag))}>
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
                            {errors.tags && <p className="text-red-400 mt-2 text-sm">{errors.tags}</p>}
                        </div>

                        {/* Rules */}
                        <div className="mb-6 mt-6">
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
                        <div className="flex justify-end gap-4 pt-4">
                            <button
                                type="button"
                                onClick={() => navigate(communityId ? `/app/community/${communityId}` : '/app')}
                                className="bg-gray-700 text-white font-semibold py-2 px-6 rounded-lg hover:bg-gray-600 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="w-full md:w-auto px-8 py-3 rounded-md font-bold transition-colors duration-200 bg-purple-500 hover:bg-purple-600"
                                disabled={loading}
                            >
                                {loading ? <LoaderCircle className="animate-spin mr-2" /> : null}
                                {loading ? 'Saving...' : (communityId ? 'Save Changes' : 'Create Community')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
            {/* Tag Selector Modal */}
            <TagSelectorModal
                isOpen={isTagModalOpen}
                onClose={() => setIsTagModalOpen(false)}
                availableTags={availabletags}
                selectedTags={selectedTags}
                onTagSelect={setSelectedTags}
            />
        </>
    );
};

export default CommunityCreationPage;