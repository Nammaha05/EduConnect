import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
    doc, 
    getDoc, 
    onSnapshot, 
    collection, 
    query, 
    where, 
    updateDoc, 
    arrayRemove, 
    arrayUnion, 
    increment, 
    deleteDoc 
} from 'firebase/firestore'; 
import { db } from '../firebase.jsx';
import { useAuth } from '../context/AuthContext';
// UPDATED ICON IMPORT
import { Edit, ChevronDown, Trash2, MoreVertical } from 'lucide-react';
import SkeletonCommunityRightSidebar from './SkeletonCommunityRightSidebar.jsx';

const CommunityRightSidebar = () => {
    const { communityId } = useParams();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [community, setCommunity] = useState(null);
    const [ownerUsername, setOwnerUsername] = useState('');
    const [moderatorUsernames, setModeratorUsernames] = useState([]);
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isTruncated, setIsTruncated] = useState(true);
    const [isOwner, setIsOwner] = useState(false);
    const [isModerator, setIsModerator] = useState(false); 
    const [isRulesOpen, setIsRulesOpen] = useState(false);
    const [isModeratorsOpen, setIsModeratorsOpen] = useState(false);
    const [isMembersOpen, setIsMembersOpen] = useState(true);
// ADD THIS LINE
    const [memberMenuOpen, setMemberMenuOpen] = useState(null); 
    const [isJoined, setIsJoined] = useState(false);

    const MAX_DESCRIPTION_LENGTH = 150;

    useEffect(() => {
        if (!communityId || !currentUser) {
            setLoading(false);
            return;
        }
        const communityDocRef = doc(db, 'communities', communityId);
        const unsubscribeCommunity = onSnapshot(
            communityDocRef,
            async (communityDocSnap) => {
                if (!communityDocSnap.exists()) {
                    setError('Community not found.');
                    setCommunity(null);
                    setLoading(false);
                    return;
                }
                const communityData = communityDocSnap.data();
                setCommunity(communityData);
                const ownerId = communityData.ownerId;
                const moderatorIds = communityData.moderatorIds || [];
                const isUserOwner = ownerId === currentUser.uid;
                const isUserModerator = moderatorIds.includes(currentUser.uid);
                setIsOwner(isUserOwner);
                setIsModerator(isUserOwner || isUserModerator);
                // =========================================start
                try {
                    const userDocRef = doc(db, 'users', currentUser.uid);
                    const userDocSnap = await getDoc(userDocRef);
                    if (userDocSnap.exists()) {
                        const userData = userDocSnap.data();
                        const hasJoined = userData.joinedCommunitiesIDs?.includes(communityId) || false;
                        setIsJoined(hasJoined);
                    }
                } catch (err) {
                    console.error("Error checking user membership:", err);
                }
                // ======================================end
                try {
                    let currentOwnerUsername = '';
                    if (ownerId) {
                        const ownerDocRef = doc(db, 'users', ownerId);
                        const ownerDocSnap = await getDoc(ownerDocRef);
                        if (ownerDocSnap.exists()) {
                            currentOwnerUsername = ownerDocSnap.data().username;
                        }
                    }
                    setOwnerUsername(currentOwnerUsername);
                    const modUsernamesPromises = moderatorIds.map(modId => getDoc(doc(db, 'users', modId)));
                    const modUserDocSnaps = await Promise.all(modUsernamesPromises);
                    const modUsernames = modUserDocSnaps
                        .filter(snap => snap.exists())
                        .map(snap => snap.data().username);
                    setModeratorUsernames([...new Set(modUsernames)]);
                } catch (err) {
                    console.error('Error fetching user data:', err);
                } finally {
                    setLoading(false);
                }
            },
            (err) => {
                console.error('Error listening to community data:', err);
                setError('Failed to load community data.');
                setLoading(false);
            }
        );
        return () => unsubscribeCommunity();
    }, [communityId, currentUser]);

    useEffect(() => {
        if (!communityId) return;
        const membersQuery = query(
            collection(db, 'users'), 
            where('joinedCommunitiesIDs', 'array-contains', communityId)
        );
        const unsubscribeMembers = onSnapshot(membersQuery, (querySnapshot) => {
            const membersList = querySnapshot.docs.map(doc => ({
                id: doc.id,
                displayName: doc.data().displayName,
            }));
            setMembers(membersList);
        }, (err) => {
            console.error("Error fetching community members:", err);
        });
        return () => unsubscribeMembers();
    }, [communityId]);
    
    const handleRemoveMember = async (memberToRemove) => {
        if (!isModerator || !community) return;
        if (memberToRemove.id === community.ownerId) {
            alert("The community owner cannot be removed.");
            return;
        }
        if (memberToRemove.id === currentUser.uid) {
            alert("You cannot remove yourself. Please use the 'Leave' button.");
            return;
        }
        if (window.confirm(`Are you sure you want to remove ${memberToRemove.displayName} from the community?`)) {
            try {
                const userDocRef = doc(db, 'users', memberToRemove.id);
                const communityDocRef = doc(db, 'communities', communityId);
                const communityMemberDocRef = doc(db, 'communityMembers', `${memberToRemove.id}_${communityId}`);
                await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayRemove(communityId) });
                await updateDoc(communityDocRef, { numMembers: increment(-1) });
                await deleteDoc(communityMemberDocRef);
            } catch (err) {
                console.error("Error removing member:", err);
                alert("Failed to remove member. Please try again.");
            }
        }
    };
    // Function for the owner to promote a member
    const handlePromoteToModerator = async (memberToPromote) => {
        setMemberMenuOpen(null); // Close the menu
        if (!isOwner || !community) return;
        try {
            const userDocRef = doc(db, 'users', memberToPromote.id);
            const communityDocRef = doc(db, 'communities', communityId);
            // Add communityId to the user's moderator list
            await updateDoc(userDocRef, { moderatorInCommunitiesIDs: arrayUnion(communityId) });
            // Add the user's ID to the community's moderator list
            await updateDoc(communityDocRef, { moderatorIds: arrayUnion(memberToPromote.id) });
        } catch(err) {
            console.error("Error promoting member:", err);
            alert("Failed to promote member. Please try again.");
        }
    };

    // Function for the owner to demote a moderator
    const handleDemoteModerator = async (memberToDemote) => {
        setMemberMenuOpen(null); // Close the menu
        if (!isOwner || !community) return;
        if (memberToDemote.id === community.ownerId) {
            alert("Cannot change the owner's role.");
            return;
        }
        try {
            const userDocRef = doc(db, 'users', memberToDemote.id);
            const communityDocRef = doc(db, 'communities', communityId);
            // Remove communityId from the user's moderator list
            await updateDoc(userDocRef, { moderatorInCommunitiesIDs: arrayRemove(communityId) });
            // Remove the user's ID from the community's moderator list
            await updateDoc(communityDocRef, { moderatorIds: arrayRemove(memberToDemote.id) });
        } catch(err) {
            console.error("Error demoting moderator:", err);
            alert("Failed to demote moderator. Please try again.");
        }
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return "Just now";
        try {
            const date = timestamp.toDate(); 
            return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
        } catch { return "Just now"; }
    };

    const toggleTruncate = () => setIsTruncated(!isTruncated);
    const handleEditClick = () => navigate(`/app/community/${communityId}/edit`);
const handleJoinStudyGroup = () => navigate(`/app/community/${communityId}/study-group`);

  if (loading) return <SkeletonCommunityRightSidebar />;
    if (error) return <p className="text-center mt-8 text-red-400">{error}</p>;
    if (!community) return null;

    const createdByText = ownerUsername ? `Created by ${ownerUsername}` : '';
    const descriptionText = community.description || '';
    const shouldTruncate = descriptionText.length > MAX_DESCRIPTION_LENGTH;
    const displayedDescription = shouldTruncate && isTruncated
        ? `${descriptionText.substring(0, MAX_DESCRIPTION_LENGTH)}...`
        : descriptionText;

    return (
        <aside className="w-80 sticky top-16 h-[calc(100vh-4rem)] p-4 hidden lg:block overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent hover:scrollbar-thumb-gray-500">
            <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 mb-4 border border-white/10">
                {/* About Community Section */}
                <div className="flex items-center justify-between">
                    <h2 className="font-bold text-gray-200 text-lg mb-3">About Community</h2>
                    {isOwner && (<button onClick={handleEditClick} className="text-gray-400 hover:text-white"><Edit size={16} /></button>)}
                </div>
                <h3 className="font-bold text-gray-200 text-xl">{community.communityName}</h3>
                {createdByText && <p className="text-xs text-gray-500 mb-2">{createdByText}</p>}
                <p className="text-sm text-gray-400 mb-4">{displayedDescription}</p>
                {shouldTruncate && (<button onClick={toggleTruncate} className="text-purple-400 hover:text-purple-300 text-sm font-medium mb-4">{isTruncated ? 'View More' : 'View Less'}</button>)}
                <p className="text-sm text-gray-400 mb-1">📅 Created on {formatTime(community.createdAt)}</p>
                <div className="flex justify-start gap-4 text-sm font-medium mt-4">
                    <p>📝 posts: {community.numPosts || 0}</p>
                    <p>👥 Members: {community.numMembers}</p>
                </div>

                {/* Moderator Tools Section */}
                {isModerator && (
                    <div className="mt-4 pt-4 border-t border-gray-700 space-y-2">
                        <button onClick={() => navigate(`/app/community/${communityId}/review`)} className="w-full bg-purple-600/20 text-purple-300 font-semibold py-2 px-4 rounded-lg hover:bg-purple-600/30">Review Reported Posts</button>
                        <button onClick={() => navigate(`/app/community/${communityId}/review-comments`)} className="w-full bg-purple-600/20 text-purple-300 font-semibold py-2 px-4 rounded-lg hover:bg-purple-600/30">Review Reported Comments</button>
                    </div>
                )}
                
                {/* Community Members Dropdown */}
                {members.length > 0 && (
                    <div className="mt-4 border-t border-gray-700 pt-4">
                        <button className="flex justify-between items-center w-full" onClick={() => setIsMembersOpen(!isMembersOpen)}>
                            <h4 className="font-bold text-gray-200 text-md">Community Members</h4>
                            <ChevronDown size={20} className={`text-gray-400 transition-transform ${isMembersOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isMembersOpen && (
                            <div className="mt-3 animate-in fade-in duration-300 space-y-2">
                                {members.map((member) => {
                                    const isMemberOwner = member.id === community.ownerId;
                                    const isMemberModerator = community.moderatorIds?.includes(member.id);
                                    
                                    const canManage = 
                                        (isOwner && !isMemberOwner) || 
                                        (isModerator && !isOwner && !isMemberOwner && !isMemberModerator);

                                    return (
                                        <div key={member.id} className="flex justify-between items-center text-sm text-gray-300 group">
                                            <div className='flex items-center gap-2'>
                                                <span>{member.displayName}</span>
                                                {isMemberOwner && <span className='text-xs font-bold text-purple-400'>(Owner)</span>}
                                                {isMemberModerator && !isMemberOwner && <span className='text-xs font-semibold text-cyan-400'>(Moderator)</span>}
                                            </div>

                                            <div className="relative">
                                                {canManage && (
                                                    <button onClick={() => setMemberMenuOpen(memberMenuOpen === member.id ? null : member.id)} className="text-gray-500 hover:text-white">
                                                        <MoreVertical size={16}/>
                                                    </button>
                                                )}

                                                {memberMenuOpen === member.id && (
                                                    <div className="absolute right-0 mt-2 w-max bg-slate-900 border border-gray-700 rounded-md shadow-lg z-10 p-1">
                                                        {isOwner && !isMemberOwner && (
                                                            isMemberModerator ? (
                                                                <button onClick={() => handleDemoteModerator(member)} className="block w-full text-left px-3 py-1.5 text-sm text-gray-300 hover:bg-slate-700 rounded">
                                                                    Demote to Member
                                                                </button>
                                                            ) : (
                                                                <button onClick={() => handlePromoteToModerator(member)} className="block w-full text-left px-3 py-1.5 text-sm text-gray-300 hover:bg-slate-700 rounded">
                                                                    Promote to Moderator
                                                                </button>
                                                            )
                                                        )}
                                                        <button onClick={() => handleRemoveMember(member)} className="block w-full text-left px-3 py-1.5 text-sm text-red-400 hover:bg-slate-700 rounded">
                                                            Remove Member
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* Community Rules Dropdown */}
                {community.rules?.length > 0 && (
                    <div className="mt-4 border-t border-gray-700 pt-4">
                        <button className="flex justify-between items-center w-full focus:outline-none" onClick={() => setIsRulesOpen(!isRulesOpen)}>
                            <h4 className="font-bold text-gray-200 text-md">Community Rules</h4>
                            <ChevronDown size={20} className={`text-gray-400 transition-transform ${isRulesOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isRulesOpen && (
                            <div className="mt-2 animate-in fade-in duration-300">
                                <ol className="list-decimal list-inside text-sm text-gray-400 space-y-2">
                                    {community.rules.map((rule, idx) => <li key={idx}>{rule}</li>)}
                                </ol>
                            </div>
                        )}
                    </div>
                )}
                
                {/* Moderators Dropdown */}
                {moderatorUsernames.length > 0 && (
                    <div className="mt-4 border-t border-gray-700 pt-4">
                        <button className="flex justify-between items-center w-full focus:outline-none" onClick={() => setIsModeratorsOpen(!isModeratorsOpen)}>
                            <h4 className="font-bold text-gray-200 text-md">Moderators</h4>
                            <ChevronDown size={20} className={`text-gray-400 transition-transform ${isModeratorsOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isModeratorsOpen && (
                             <div className="mt-2 text-sm text-gray-400">
                                <p>m/{ownerUsername} (Owner)</p>
                                {moderatorUsernames.map((username, idx) => (
                                    <p key={idx}>m/{username}</p>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
            
              {/* Study Group */}
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 mb-4 border border-white/10">
      {isJoined && (
        <div  className="flex flex-col items-center">
          <h2 className="font-bold text-gray-200 text-lg mb-3">Study Group</h2>
          <p className="text-sm text-gray-400 mb-4">Chat with community members in real-time</p>
          <button
            onClick={handleJoinStudyGroup}
            className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-colors duration-300"
          >
            Study Group
          </button>
        </div>
      )}
      </div>
            {/* Footer */}
            <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 text-xs text-gray-400 border border-white/10">
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                    <a href="#" className="hover:underline">Help</a>
                    <a href="#" className="hover:underline">About</a>
                    <a href="#" className="hover:underline">Content Policy</a>
                    <a href="#" className="hover:underline">Privacy Policy</a>
                </div>
                <p className="mt-4">EduConnect © 2024. All rights reserved.</p>
            </div>
        </aside>
    );
    
};

export default CommunityRightSidebar;