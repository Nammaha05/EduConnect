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
    deleteDoc ,
    deleteField,
    serverTimestamp
} from 'firebase/firestore'; 
import AssignPermissionsModal, { ALL_PERMISSIONS } from './AssignPermissionsModal.jsx'; // <-- ADD THIS
import { db } from '../firebase.jsx';
import { useAuth } from '../context/AuthContext';
import RemoveMemberModal from './RemoveMemberModal.jsx';
// UPDATED ICON IMPORT
import { Edit, ChevronDown, Eye, MoreVertical } from 'lucide-react';
import SkeletonCommunityRightSidebar from './SkeletonCommunityRightSidebar.jsx';

// --- DYNAMICALLY CREATE LABELS OBJECT ---
const PERMISSION_LABELS = ALL_PERMISSIONS.reduce((acc, perm) => {
    acc[perm.id] = perm.label;
    return acc;
}, {});
// --- END DYNAMIC CREATION ---
const CommunityRightSidebar = () => {
    const { communityId } = useParams();
    const navigate = useNavigate();
    const { currentUser } = useAuth();
    const [community, setCommunity] = useState(null);
    const [ownerUsername, setOwnerUsername] = useState('');
    const [moderatorDetails, setModeratorDetails] = useState([]);
    const [currentUserPermissions, setCurrentUserPermissions] = useState(null);
    const [viewPermissionsFor, setViewPermissionsFor] = useState(null);
    //const [moderatorUsernames, setModeratorUsernames] = useState([]);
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

    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
const [memberToManage, setMemberToManage] = useState(null);
const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
const [memberToRemove, setMemberToRemove] = useState(null);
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
                    setCurrentUserPermissions(null); // Reset permissions
                    setLoading(false);
                    return;
                }
                const communityData = communityDocSnap.data();
                setCommunity(communityData);
                const ownerId = communityData.ownerId;
                // --- MODIFICATION START ---
            // Check the 'moderators' object instead of 'moderatorIds'
            const moderatorsMap = communityData.moderators || {};
                const moderatorIds = Object.keys(moderatorsMap); 
                const isUserOwner = ownerId === currentUser.uid;
                // Check if current user's UID is a key in the moderators object
            const isUserModerator = !!moderatorsMap[currentUser.uid];

                setIsOwner(isUserOwner);
                setIsModerator(isUserOwner || isUserModerator);
                // --- SET CURRENT USER PERMISSIONS ---
                if (isUserOwner) {
                     setCurrentUserPermissions(moderatorsMap[currentUser.uid] || { /* Default full owner perms */
                        canDeletePosts: true, canDeleteComments: true, canReviewPosts: true,
                        canReviewComments: true, canAssignModerator: true, canRemoveMember: true,
                        canBanMember: true, canEditCommunity: true
                     });
                } else if (isUserModerator) {
                     setCurrentUserPermissions(moderatorsMap[currentUser.uid]);
                } else {
                     setCurrentUserPermissions(null);
                }
                // --- END SET CURRENT USER PERMISSIONS ---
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
                    
                   // Build the moderatorDetails array
                    const details = modUserDocSnaps
                        .filter(snap => snap.exists())
                        .map(snap => ({
                            id: snap.id,
                            username: snap.data().username,
                            permissions: moderatorsMap[snap.id] // Get permissions from the map
                        }));

                    // Ensure owner is first in the list if they exist
                    const ownerIndex = details.findIndex(mod => mod.id === ownerId);
                    if (ownerIndex > 0) {
                         const ownerDetails = details.splice(ownerIndex, 1)[0];
                         details.unshift(ownerDetails);
                    } else if (ownerIndex === -1 && currentOwnerUsername) {
                        // Add owner if somehow missing (shouldn't happen with new structure)
                        details.unshift({ id: ownerId, username: currentOwnerUsername, permissions: moderatorsMap[ownerId] })
                    }

                    setModeratorDetails(details); // Set the new state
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
                username: doc.data().username,
            }));
            setMembers(membersList);
        }, (err) => {
            console.error("Error fetching community members:", err);
        });
        return () => unsubscribeMembers();
    }, [communityId]);
    
    // Step 1: This function now just opens the modal
    const handleOpenRemoveModal = (member) => {
        if (!isModerator || !community) return;
        if (member.id === community.ownerId) {
            alert("The community owner cannot be removed.");
            return;
        }
        if (member.id === currentUser.uid) {
            alert("You cannot remove yourself. Please use the 'Leave' button.");
            return;
        }
        if (!isOwner && !currentUserPermissions?.canRemoveMember) {
             alert("You don't have permission to remove members.");
             return;
        }
        
        setMemberToRemove(member); // Set the member to be removed
        setIsRemoveModalOpen(true); // Open the modal
        setMemberMenuOpen(null); // Close the small dropdown
    };

    // Step 2: This new function handles the modal's submit logic
    const handleConfirmRemove = async (memberToRemove, duration) => {
        // Double-check permissions
        if (!isOwner && !currentUserPermissions?.canRemoveMember) {
             alert("You don't have permission to remove members.");
             throw new Error("Unauthorized.");
        }
        
        try {
            const userDocRef = doc(db, 'users', memberToRemove.id);
            const communityDocRef = doc(db, 'communities', communityId);
            const communityMemberDocRef = doc(db, 'communityMembers', `${memberToRemove.id}_${communityId}`);

            // Calculate canJoinAt timestamp
            const now = new Date();
            const canJoinAtDate = new Date(now.getTime() + duration.days * 24 * 60 * 60 * 1000);

            // 1. Remove from user's joined list and decrement member count
            await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayRemove(communityId) });
            await updateDoc(communityDocRef, { numMembers: increment(-1) });

            // 2. Delete their communityMember doc
            await deleteDoc(communityMemberDocRef);

            // 3. Revoke moderator status if they are one
            if (community?.moderators?.[memberToRemove.id]) {
                await updateDoc(communityDocRef, {
                    [`moderators.${memberToRemove.id}`]: deleteField()
                });
                await updateDoc(userDocRef, {
                    moderatorInCommunitiesIDs: arrayRemove(communityId)
                });
            }

            // 4. Add them to the removedMembers map
            await updateDoc(communityDocRef, {
                [`removedMembers.${memberToRemove.id}`]: {
                    removedAt: serverTimestamp(),
                    durationOfBan: duration.label,
                    canJoinAt: canJoinAtDate // Store as a Firestore Timestamp
                }
            });

        } catch (err) {
            console.error("Error removing member:", err);
            // Re-throw error to be caught by the modal
            throw new Error(`Failed to remove member: ${err.message}`);
        }
    };
    // --- END REPLACEMENT ---
    // Function for the owner to promote a member
    // NEW: Opens the permission assignment modal
    const handleOpenAssignModal = (member) => {
        setMemberToManage(member);
        setIsAssignModalOpen(true);
        setMemberMenuOpen(null); // Close the member action menu
    };
// --- handleOpenEditModal (Used for Editing Existing Mods) ---
    const handleOpenEditModal = (member) => {
        const modDetails = community?.moderators?.[member.id];
        if (!modDetails) {
            console.error("Moderator details not found for editing");
            return;
        }
        setMemberToManage({ id: member.id, username: member.username }); // Pass essential info
        // The modal will use the initialPermissions prop to pre-fill
        setIsAssignModalOpen(true);
        setMemberMenuOpen(null); // Close the member action menu
    };
    // --- END ADDED FUNCTION ---
    // NEW: Handles the submission from the AssignPermissionsModal
    const handleAssignPermissions = async (moderatorId, permissions) => {
      // --- Allow Owner OR Mod with canAssignModerator ---
        if (!isOwner && !currentUserPermissions?.canAssignModerator) {
             alert("You don't have permission to assign moderators.");
             throw new Error("Unauthorized."); // Prevent submission
        }
        if (!community) throw new Error("Community not loaded.");
        // --- End Permission Check ---

        try {
            const communityDocRef = doc(db, 'communities', communityId);
            const userDocRef = doc(db, 'users', moderatorId);

            // Update the community document with the new moderator's permissions
            // Use dot notation to set the nested object field
            await updateDoc(communityDocRef, {
                [`moderators.${moderatorId}`]: permissions
            });

            // Also update the user's list of moderated communities (optional but good practice)
            await updateDoc(userDocRef, {
                moderatorInCommunitiesIDs: arrayUnion(communityId)
            });

            console.log("Permissions assigned successfully for", moderatorId);
            // The modal will close itself on success via its own logic

        } catch (err) {
            console.error("Error assigning permissions:", err);
            // Re-throw the error so the modal can catch it and display an alert
            throw err;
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
           //Modification start
            // Remove the user's entry from the community's 'moderators' object
            await updateDoc(communityDocRef, {
                 [`moderators.${memberToDemote.id}`]: deleteField()
            });
            //modification end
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
        <>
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
              {(isOwner || currentUserPermissions?.canReviewPosts || currentUserPermissions?.canReviewComments) && (
              <div className="mt-4 pt-4 border-t border-gray-700 space-y-2">
                  {/* Show Review Posts button if owner OR has canReviewPosts permission */}
                  {(isOwner || currentUserPermissions?.canReviewPosts) && (
                      <button
                          onClick={() => navigate(`/app/community/${communityId}/review`)}
                          className="w-full bg-purple-600/20 text-purple-300 font-semibold py-2 px-4 rounded-lg hover:bg-purple-600/30"
                      >
                          Review Reported Posts
                      </button>
                  )}
                  {/* Show Review Comments button if owner OR has canReviewComments permission */}
                  {(isOwner || currentUserPermissions?.canReviewComments) && (
                      <button
                          onClick={() => navigate(`/app/community/${communityId}/review-comments`)}
                          className="w-full bg-purple-600/20 text-purple-300 font-semibold py-2 px-4 rounded-lg hover:bg-purple-600/30"
                      >
                          Review Reported Comments
                      </button>
                  )}
              </div>
          )}
                
                {/* Community Members Dropdown */}
                {isModerator && members.length > 0 && ( 
                          <div className="mt-4 border-t border-gray-700 pt-4">
                              <button className="flex justify-between items-center w-full" onClick={() => setIsMembersOpen(!isMembersOpen)}>
                            <h4 className="font-bold text-gray-200 text-md">Community Members</h4>
                            <ChevronDown size={20} className={`text-gray-400 transition-transform ${isMembersOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isMembersOpen && (
                            <div className="mt-3 animate-in fade-in duration-300 space-y-2">
                                {members.map((member) => {
                                    const isMemberOwner = member.id === community.ownerId;
                                   // --- MODIFICATION: Check moderators object ---
                                    const isMemberModerator = !!community?.moderators?.[member.id];
                                    // --- END MODIFICATION ---
                                    
                                   const canManagePermissions = (isOwner || currentUserPermissions?.canAssignModerator) && !isMemberOwner;
                                        // Check if current user can remove this member
                                        const canRemoveThisMember = (isOwner || currentUserPermissions?.canRemoveMember) && !isMemberOwner && member.id !== currentUser.uid; // Cannot remove self
                                        // Determine if the menu should be shown at all
                                        const showMenuTrigger = canManagePermissions || canRemoveThisMember;
                                    return (
                                        <div key={member.id} className="flex justify-between items-center text-sm text-gray-300 group">
                                            <div className='flex items-center gap-2'>
                                                <span>{member.username}</span>
                                                {isMemberOwner && <span className='text-xs font-bold text-purple-400'>(Owner)</span>}
                                                {isMemberModerator && !isMemberOwner && <span className='text-xs font-semibold text-cyan-400'>(Moderator)</span>}
                                            </div>

                                           <div className="relative">
                                                    {showMenuTrigger && (
                                                        <button onClick={() => setMemberMenuOpen(memberMenuOpen === member.id ? null : member.id)} className="text-gray-500 hover:text-white">
                                                            <MoreVertical size={16}/>
                                                        </button>
                                                    )}

                                                    {memberMenuOpen === member.id && (
                                                        <div className="absolute right-0 mt-2 w-max bg-slate-900 border border-gray-700 rounded-md shadow-lg z-10 p-1">
                                                            {/* Manage Permissions (Promote/Edit/Demote) */}
                                                            {canManagePermissions && (
                                                                isMemberModerator ? (
                                                                    <>
                                                                        <button onClick={() => handleOpenEditModal(member)} className="block w-full text-left px-3 py-1.5 text-sm text-gray-300 hover:bg-slate-700 rounded">
                                                                            Edit Permissions
                                                                        </button>
                                                                        {/* Only Owner can Demote */}
                                                                        {isOwner && (
                                                                         <button onClick={() => handleDemoteModerator(member)} className="block w-full text-left px-3 py-1.5 text-sm text-gray-300 hover:bg-slate-700 rounded">
                                                                            Demote to Member
                                                                         </button>
                                                                        )}
                                                                    </>
                                                                ) : (
                                                                    <button onClick={() => handleOpenAssignModal(member)} className="block w-full text-left px-3 py-1.5 text-sm text-gray-300 hover:bg-slate-700 rounded">
                                                                        Promote to Moderator
                                                                    </button>
                                                                )
                                                            )}
                                                            {/* --- UPDATE Remove Member Button --- */}
                                                            {canRemoveThisMember && (
                                                            <button 
                                                            onClick={() => handleOpenRemoveModal(member)} // <-- UPDATE onClick
                                                            className="block w-full text-left px-3 py-1.5 text-sm text-red-400 hover:bg-slate-700 rounded"
                                                             >
                                                            Remove Member
                                                           </button>
                                )}
                        {/* --- END UPDATE --- */}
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
                    {/* --- END Community Members --- */}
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
                {moderatorDetails.length > 0 && (
                    <div className="mt-4 border-t border-gray-700 pt-4">
                        <button className="flex justify-between items-center w-full focus:outline-none" onClick={() => setIsModeratorsOpen(!isModeratorsOpen)}>
                            <h4 className="font-bold text-gray-200 text-md">Moderators</h4>
                            <ChevronDown size={20} className={`text-gray-400 transition-transform ${isModeratorsOpen ? 'rotate-180' : ''}`} />
                        </button>
                       {isModeratorsOpen && (
                                <div className="mt-2 text-sm text-gray-400 space-y-1">
                                    {moderatorDetails.map((mod) => (
                                        <div key={mod.id}>
                                            <div className="flex items-center justify-between">
                                               <span>
                                                   m/{mod.username} {mod.id === community.ownerId ? <span className='text-xs font-bold text-purple-400'>(Owner)</span> : ''}
                                                </span>
                                                {/* View Permissions Button (Owner viewing others) */}
                                                {isOwner && mod.id !== currentUser.uid && (
                                                    <button
                                                       onClick={() => setViewPermissionsFor(viewPermissionsFor === mod.id ? null : mod.id)}
                                                       className={`p-1 rounded-full hover:bg-slate-700 ${viewPermissionsFor === mod.id ? 'text-purple-300' : 'text-gray-500'}`}
                                                       title="View Permissions"
                                                    >
                                                        <Eye size={14}/>
                                                    </button>
                                                )}
                                            </div>
                                            {/* Permissions List (conditionally rendered) */}
                                            {isOwner && viewPermissionsFor === mod.id && mod.permissions && (
                                                <ul className="list-disc list-inside ml-4 mt-1 text-xs text-gray-500 bg-slate-900/50 p-2 rounded border border-slate-700">
                                                    {Object.entries(mod.permissions)
                                                        .filter(([_, value]) => value === true) // Only show granted permissions
                                                        .map(([key, _]) => ( // Use _ for unused value variable
                                                             <li key={key}>{PERMISSION_LABELS[key] || key}</li>
                                                    ))}
                                                    {/* Check if ALL permissions are false */}
                                                    {Object.values(mod.permissions).every(v => v === false) && (
                                                        <li>No specific permissions assigned.</li>
                                                    )}
                                                </ul>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    {/* --- END Moderators --- */}

                </div> {/* End About Community div */}
            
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
        {/* --- ADD THIS MODAL RENDERING --- */}
        <AssignPermissionsModal
           isOpen={isAssignModalOpen}
                onClose={() => { setIsAssignModalOpen(false); setMemberToManage(null);}} // Clear member on close
                member={memberToManage} // Use correct state
                communityName={community?.communityName || ''}
                onSubmit={handleAssignPermissions}
                // Pass initial permissions based on memberToManage
                initialPermissions={memberToManage ? community?.moderators?.[memberToManage.id] : null}
            />
        {/* --- END ADDED MODAL --- */}
        {/* --- ADD NEW MODAL RENDERING --- */}
            <RemoveMemberModal
                isOpen={isRemoveModalOpen}
                onClose={() => { setIsRemoveModalOpen(false); setMemberToRemove(null); }}
                member={memberToRemove}
                communityName={community?.communityName || ''}
                onSubmit={handleConfirmRemove}
            />
            {/* --- END NEW MODAL --- */}
      </>  
    );
    
};

export default CommunityRightSidebar;