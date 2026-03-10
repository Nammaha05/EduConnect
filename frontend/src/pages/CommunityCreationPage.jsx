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
    setDoc 
} from 'firebase/firestore';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash, X, LoaderCircle } from 'lucide-react';
import { debounce } from 'lodash';
import TagSelectorModal from '../components/TagSelectorModal.jsx';

const CommunityCreationPage = () => {
    const { currentUser } = useAuth();
    const navigate = useNavigate();
    const { communityId } = useParams(); // This determines if we are in "edit" mode

    // State for form fields
    const [communityName, setCommunityName] = useState('');
    const [description, setDescription] = useState('');
    const [title, setTitle] = useState('');
    const [rules, setRules] = useState(['']);
    const [selectedTags, setSelectedTags] = useState([]);
    const [availabletags, setAvailabletags] = useState([]);

    // UI / Feedback state
    const [loading, setLoading] = useState(false); // For the submit button
    const [pageLoading, setPageLoading] = useState(true); // NEW: For initial data fetch in edit mode
    const [success, setSuccess] = useState('');
    const [nameError, setNameError] = useState('');
    const [error, setError] = useState('');
    const [errors, setErrors] = useState({
         communityName: '',
        description: '',
        title: '',
        tags: '',
    });
    const [isTagModalOpen, setIsTagModalOpen] = useState(false);

    // Refs for auto-scroll on validation error
    const communityNameRef = useRef(null);
    const descriptionRef = useRef(null);
    const tagsRef = useRef(null);

    const NAME_LIMIT = 25;
    const DESCRIPTION_LIMIT = 200;

    // Debounced check for community name uniqueness (only for create mode)
    const checkCommunityNameUniqueness = useRef(
        debounce(async (name) => {
            if (!name || name.trim().length < 2) {
                setNameError('');
                return;
            }
            try {
                const q = query(collection(db, 'communities'), where('communityName', '==', name.trim()));
                const querySnapshot = await getDocs(q);
                if (!querySnapshot.empty) {
                    setNameError('This Community Name already exists.');
                } else {
                    setNameError('');
                }
            } catch (err) {
                console.error('Error checking community name:', err);
                setNameError('Error checking name.');
            }
        }, 500)
    ).current;

    // Handles changes to the community name input
    const handleNameChange = (e) => {
        const newName = e.target.value;
        setCommunityName(newName);
        setErrors((prev) => ({ ...prev, communityName: '' }));
        if (!communityId) { // Only check uniqueness in create mode
            checkCommunityNameUniqueness(newName);
        }
    };
    
    // This useEffect fetches data for BOTH create and edit modes
    useEffect(() => {
        if (!currentUser) return;
        setPageLoading(true);

        // Fetch all available tags for the tag selector
        const fetchTags = async () => {
            try {
                const tagsCollectionRef = collection(db, 'tags');
                const tagsSnapshot = await getDocs(collection(db, 'tags'));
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

        // If in edit mode, fetch the community's existing data
        const fetchCommunityData = async () => {
            if (!communityId) {
                setPageLoading(false);
                return; // Not in edit mode, so just finish
            }
            try {
                const communityDocRef = doc(db, 'communities', communityId);
                const communityDocSnap = await getDoc(communityDocRef);
                if (communityDocSnap.exists()) {
                    const data = communityDocSnap.data();
                    // Security check: only owner or mods can edit
                    const canEdit = data.ownerId === currentUser.uid || data.moderatorIds?.includes(currentUser.uid);
                    if (!canEdit) {
                        navigate(`/app/community/${communityId}`); // Redirect if not authorized
                        return;
                    }
                    // Populate the form with existing data
                    setCommunityName(data.communityName);
                    setDescription(data.description);
                    setTitle(data.title);
                    setRules(data.rules?.length > 0 ? data.rules : ['']);
                    setSelectedTags(data.tags || []);
                } else {
                    navigate('/app'); // Community not found
                }
            } catch (err) {
                console.error("Error fetching community:", err);
            } finally {
                setPageLoading(false);
            }
        };

        fetchTags();
        fetchCommunityData();

    }, [communityId, currentUser, navigate]);

    // Cleanup for the debounced function
    useEffect(() => {
        return () => {
            checkCommunityNameUniqueness.cancel();
        };
    }, [checkCommunityNameUniqueness]);


    // Rule handlers (no changes needed)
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

    // --- UPDATED handleSubmit function ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSuccess('');
        setErrors({});

        let validationErrors = {};
        // Validation (slightly different for create vs edit)
        if (!communityId) { // Only validate name in create mode
            if (!communityName.trim()) validationErrors.communityName = 'Community name is required.';
            else if (nameError) validationErrors.communityName = nameError;
        }
        if (!title.trim()) validationErrors.title = 'Title is required.';
        if (!description.trim()) validationErrors.description = 'Description is required.';
        if (selectedTags.length === 0) validationErrors.tags = 'Select at least one tag.';

        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        setLoading(true); // Disable button and show spinner

        try {
            const communityData = {
                communityName: communityName.trim(),
                title: title.trim(),
                description: description.trim(),
                tags: selectedTags,
                rules: rules.filter(rule => rule.trim() !== ''),
                updatedAt: serverTimestamp(),
            };

            let targetCommunityId = communityId;

            if (communityId) { // EDIT MODE
                const communityDocRef = doc(db, 'communities', communityId);
                await updateDoc(communityDocRef, communityData);
                setSuccess('Community updated successfully!');
            } else { // CREATE MODE
                // Define the owner's moderator permissions object
            const ownerPermissions = {
                canDeletePosts: true,
                canDeleteComments: true,
                canReviewPosts: true,
                canReviewComments: true,
                canEditCommunity: true,
                canAssignModerator: true,
                canRemoveMember: true,
                canBanMember: true // Added this based on your request
            };
                
                const newCommunityRef = await addDoc(collection(db, 'communities'), {
                    ...communityData,
                    ownerId: currentUser.uid,
                    moderatorIds: [currentUser.uid],
                    moderators: {
                    [currentUser.uid]: ownerPermissions // Store permissions under the user's UID
                    },
                    removedMembers: {},
                    numMembers: 1,
                    numPosts: 0,
                    createdAt: serverTimestamp(),
                });
                targetCommunityId = newCommunityRef.id;

                const memberDocId = `${currentUser.uid}_${targetCommunityId}`;
                await setDoc(doc(db, "communityMembers", memberDocId), {
                    communityId: targetCommunityId,
                    userId: currentUser.uid,
                    joinedAt: serverTimestamp(),
                    role: 'owner',
                });

                const userRef = doc(db, 'users', currentUser.uid);
                await updateDoc(userRef, {
                    createdCommunitiesIDs: arrayUnion(targetCommunityId),
                    joinedCommunitiesIDs: arrayUnion(targetCommunityId),
                    moderatorInCommunitiesIDs: arrayUnion(targetCommunityId),
                });
                setSuccess('Community created successfully!');
            }
            
            // Navigate back to the community page after a short delay
            setTimeout(() => {
                navigate(`/app/community/${targetCommunityId}`);
            }, 1500);

        } catch (err) {
            console.error("Failed to save community:", err);
            setErrors({ general: 'Failed to save community. Please try again.' });
        } finally {
            // Keep the button disabled on success to prevent double-clicks before redirect
            if(!success) setLoading(false);
        }
    };

    if (pageLoading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <LoaderCircle className="w-12 h-12 text-purple-400 animate-spin" />
            </div>
        );
    }

    return (
        <>
            <div className="min-h-screen text-white flex items-center justify-center py-12">
                <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 shadow-xl w-full max-w-4xl mx-4 my-8 border border-white/10">
                    <h2 className="text-3xl font-bold text-center text-gray-200 mb-6">
                        {communityId ? 'Edit Community' : 'Create a New Community'}
                    </h2>
                    {success && <p className="bg-green-500 text-white p-3 rounded mb-4 text-center">{success}</p>}
                    {errors.general && <p className="bg-red-500 text-white p-3 rounded mb-4 text-center">{errors.general}</p>}
                    
                    <form onSubmit={handleSubmit} noValidate>
                        {/* Community Name */}
                        <div className="mb-6" ref={communityNameRef}>
                            <label htmlFor="communityName" className="block text-lg font-medium text-gray-400 mb-2">Community Name</label>
                            <input
                                type="text"
                                id="communityName"
                                value={communityName}
                                onChange={handleNameChange}
                                maxLength={NAME_LIMIT}
                                className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${errors.communityName || nameError ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'}`}
                                placeholder="e.g., Python Developers"
                                required
                                disabled={!!communityId} // Correctly disables name field in edit mode
                            />
                            <div className="flex justify-between mt-1 text-sm text-gray-400">
                                <p>{communityName.length} / {NAME_LIMIT}</p>
                            </div>
                            {(errors.communityName || nameError) && <p className="text-red-400 mt-2 text-sm">{errors.communityName || nameError}</p>}
                            {communityId && <p className="text-gray-500 text-sm mt-1">Community names cannot be changed after creation.</p>}
                        </div>
                        
                        {/* Title */}
                        <div className="mb-6">
                            <label htmlFor="title" className="block text-lg font-medium text-gray-400 mb-2">Title</label>
                            <input
                                type="text"
                                id="title"
                                value={title}
                                onChange={(e) => { setTitle(e.target.value); setErrors((prev) => ({ ...prev, title: '' })); }}
                                className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${errors.title ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'}`}
                                placeholder="A short, catchy title for your community"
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
                                onChange={(e) => { setDescription(e.target.value); setErrors((prev) => ({ ...prev, description: '' })); }}
                                maxLength={DESCRIPTION_LIMIT}
                                rows="4"
                                className={`w-full px-4 py-2 rounded-md bg-gray-700 focus:outline-none focus:ring-2 ${errors.description ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-purple-500'}`}
                                placeholder="Describe what your community is about."
                                required
                            />
                            <div className="flex justify-between mt-1 text-sm text-gray-400">
                                <p>{description.length} / {DESCRIPTION_LIMIT}</p>
                            </div>
                            {errors.description && <p className="text-red-400 mt-2 text-sm">{errors.description}</p>}
                        </div>

                        {/* Tags */}
                        <div className="mb-6" ref={tagsRef}>
                            <label className="block text-lg font-medium text-gray-400 mb-2">Community Tags</label>
                            <div className="p-3 bg-white/5 border border-white/20 rounded-lg">
                                <div className="flex flex-wrap gap-2 mb-3 min-h-[2rem]">
                                    {selectedTags.length === 0 && <p className="text-gray-400 text-sm">No tags selected</p>}
                                    {selectedTags.map(tag => (
                                        <div key={tag} className="flex items-center gap-2 bg-purple-600/50 text-white px-3 py-1 rounded-full text-sm">
                                            <span>{tag}</span>
                                            <button type="button" onClick={() => setSelectedTags(selectedTags.filter(t => t !== tag))}>
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <button type="button" onClick={() => setIsTagModalOpen(true)} className="w-full text-purple-300 font-semibold hover:bg-white/10 py-2 rounded-lg transition-colors">
                                    Add tags
                                </button>
                            </div>
                            {errors.tags && <p className="text-red-400 mt-2 text-sm">{errors.tags}</p>}
                        </div>

                        {/* Rules */}
                        <div className="mb-6">
                            <h3 className="text-lg font-medium text-gray-400 mb-2">Community Rules</h3>
                            {rules.map((rule, index) => (
                                <div key={index} className="flex items-center mb-2">
                                    <input type="text" value={rule} onChange={(e) => handleRuleChange(index, e.target.value)} className="w-full px-4 py-2 border border-gray-600 rounded-md bg-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-600 mr-2" placeholder={`Rule ${index + 1}`} />
                                    {rules.length > 1 && (<button type="button" onClick={() => handleRemoveRule(index)} className="p-2 rounded-full text-gray-400 hover:bg-gray-700"><Trash /></button>)}
                                </div>
                            ))}
                            {rules.length < 7 && (<button type="button" onClick={handleAddRule} className="flex items-center text-purple-400 hover:text-purple-500 mt-2"><Plus className="mr-2" /> Add Rule</button>)}
                        </div>

                        {/* Submit */}
                        <div className="flex justify-end gap-4 pt-4 border-t border-gray-700">
                            <button type="button" onClick={() => navigate(communityId ? `/app/community/${communityId}` : '/app')} className="bg-gray-700 text-white font-semibold py-2 px-6 rounded-lg hover:bg-gray-600 transition-colors">
                                Cancel
                            </button>
                            <button type="submit" className="flex items-center justify-center bg-purple-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed" disabled={loading}>
                                {loading && <LoaderCircle className="animate-spin mr-2" size={20} />}
                                {loading ? 'Saving...' : (communityId ? 'Save Changes' : 'Create Community')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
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