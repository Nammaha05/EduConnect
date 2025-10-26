
import { useState, useEffect, React } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
// RESOLVED: Combined imports from both versions
import { 
    doc, 
    getDoc, 
    updateDoc, 
    arrayUnion, 
    arrayRemove, 
    increment,
  setDoc,         // NEW: Import setDoc
  deleteDoc,      // NEW: Import deleteDoc
  serverTimestamp, // NEW: Import serverTimestamp
  deleteField
} from 'firebase/firestore';
import { Users, Check } from 'lucide-react';
import { Link } from 'react-router-dom';

const CommunityCard = ({ community }) => {
  const { currentUser } = useAuth();
  const [isJoined, setIsJoined] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // ✅ Check if user already joined this community
  useEffect(() => {
    const checkIfJoined = async () => {
      if (!currentUser) return;
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        setIsJoined(userData.joinedCommunitiesIDs?.includes(community.id));
      }
    };
    if (currentUser) {
        checkIfJoined();
    }
  }, [currentUser, community.id]);

  // ✅ Handles join/leave action
  const handleJoinLeave = async () => {
    if (!currentUser || isProcessing) return;
    setIsProcessing(true);
    
    const userDocRef = doc(db, 'users', currentUser.uid);
    const communityDocRef = doc(db, 'communities', community.id);
    // NEW: Create a unique ID for the community member document
    const memberDocId = `${currentUser.uid}_${community.id}`;
    const communityMemberRef = doc(db, "communityMembers", memberDocId);
    
    try {
      if (isJoined) {
        // --- LEAVE LOGIC ---
        await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayRemove(community.id) });
        await updateDoc(communityDocRef, { numMembers: increment(-1) });
        // NEW: Delete the community member document
        await deleteDoc(communityMemberRef);

        if (community?.moderators?.[currentUser.uid]) {
          await updateDoc(communityDocRef, {
            [`moderators.${currentUser.uid}`]: deleteField()
          });
          await updateDoc(userDocRef, {
            moderatorInCommunitiesIDs: arrayRemove(community.id)
          });
        }
        setIsJoined(false);
      } else {
        // --- JOIN LOGIC ---
        await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayUnion(community.id) });
        await updateDoc(communityDocRef, { numMembers: increment(1) });
        // NEW: Create the community member document
        const memberData = {
          communityId: community.id,
          userId: currentUser.uid,
          role: "user",
          joinedAt: serverTimestamp(),
          isReported: false,
          reportCount: 0,
        };
        await setDoc(communityMemberRef, memberData);
        setIsJoined(true);
      }
    } catch (error) {
      console.error("Error joining/leaving community:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 flex items-center justify-between border border-white/10 hover:border-purple-500/50 transition-all duration-300">
      {/* Left: Avatar */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center text-white font-bold text-lg">
          {community.communityName?.charAt(0).toUpperCase()}
        </div>

        {/* Middle: Info */}
        <div className="min-w-0">
          <Link to={`/app/community/${community.id}`}>
            <h3 className="text-base font-bold text-white hover:underline truncate">
              {community.communityName}
            </h3>
          </Link>
          <p className="text-sm text-gray-400 line-clamp-2">
            {community.description || "No description"}
          </p>
          {/* IMPROVED: Added Users icon for better UI */}
          <p className="text-xs text-gray-500 flex items-center gap-1">
            <Users size={12} /> 
            {community.numMembers} Members
          </p>
        </div>
      </div>

      {/* Right: Join button */}
      <button
        onClick={handleJoinLeave}
        disabled={isProcessing || community.ownerId === currentUser?.uid}
        className={`ml-4 px-4 py-1.5 rounded-lg font-semibold text-sm transition-colors duration-300 
          ${isJoined 
            ? 'bg-gray-700 text-gray-300 flex items-center gap-1' 
            : 'bg-purple-600 text-white hover:bg-purple-700'} 
          ${isProcessing || community.ownerId === currentUser?.uid ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isJoined ? <> Leave</> : 'Join'}
      </button>
    </div>
  );
};

export default CommunityCard;