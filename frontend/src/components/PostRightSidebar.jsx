import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment, deleteDoc,
    deleteField,
    setDoc,           // <-- ADD THIS
    serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

const PostRightSidebar = () => {
  const { postId } = useParams();
  const { currentUser } = useAuth();
  
  const [community, setCommunity] = useState(null);
  const [isJoined, setIsJoined] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch community data from post
  useEffect(() => {
    const fetchCommunityData = async () => {
      if (!postId) return;
      
      try {
        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);
        
        if (postSnap.exists()) {
          const postData = postSnap.data();
          
          if (postData.communityId) {
            const communityRef = doc(db, "communities", postData.communityId);
            const communitySnap = await getDoc(communityRef);
            
            if (communitySnap.exists()) {
              setCommunity({ id: communitySnap.id, ...communitySnap.data() });
            }
          }
        }
      } catch (err) {
        console.error("Error fetching community data:", err);
      }
    };

    fetchCommunityData();
  }, [postId]);

  // Check if user has joined community
  useEffect(() => {
    const checkMembership = async () => {
      if (!currentUser || !community) return;
      
      try {
        const userRef = doc(db, "users", currentUser.uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
          const userData = userSnap.data();
          setIsJoined(userData.joinedCommunitiesIDs?.includes(community.id));
        }
      } catch (err) {
        console.error("Error checking membership:", err);
      }
    };

    checkMembership();
  }, [currentUser, community]);

  // Handle join/leave community
  const handleJoinLeave = async () => {
    if (!currentUser || !community || isProcessing) return;
    setIsProcessing(true);

    const userRef = doc(db, "users", currentUser.uid);
    const communityRef = doc(db, "communities", community.id);
// --- ADD THIS LINE ---
    const memberDocId = `${currentUser.uid}_${community.id}`;
    const communityMemberRef = doc(db, "communityMembers", memberDocId);
    // --- END OF ADDED LINE ---
    try {
      if (isJoined) {
        // --- LEAVE LOGIC ---
        await updateDoc(userRef, {
          joinedCommunitiesIDs: arrayRemove(community.id),
        });
        await updateDoc(communityRef, { numMembers: increment(-1) });
        await deleteDoc(communityMemberRef);

        // Check if user is a moderator and remove them if they leave
        // We use the 'community' state here, which is fine for leaving
        if (community?.moderators?.[currentUser.uid]) {
          await updateDoc(communityRef, {
            [`moderators.${currentUser.uid}`]: deleteField()
          });
          await updateDoc(userRef, {
            moderatorInCommunitiesIDs: arrayRemove(community.id)
          });
        }
        setIsJoined(false);

      } else {
        // --- JOIN LOGIC (WITH BAN CHECK) ---

        // 1. Re-fetch community doc to get latest ban list
        const communitySnap = await getDoc(communityRef);
        if (!communitySnap.exists()) {
            throw new Error("Community not found.");
        }
        const communityData = communitySnap.data();
        const banInfo = communityData.removedMembers?.[currentUser.uid];

        // 2. Check for an active ban
        if (banInfo) {
            const canJoinAt = banInfo.canJoinAt.toDate(); // Convert Firestore timestamp
            if (new Date() < canJoinAt) {
                // User is still banned
                alert(`You are temporarily removed from this community. You can rejoin on ${canJoinAt.toLocaleDateString()}.`);
                setIsProcessing(false);
                return; // Stop the function
            }
        }

        // 3. User is not banned (or ban expired), proceed with join
        const updateData = {
            numMembers: increment(1)
        };
        
        if (banInfo) {
            // If ban expired, remove them from the removedMembers map
            updateData[`removedMembers.${currentUser.uid}`] = deleteField();
        }

        // Apply updates
        await updateDoc(userRef, {
          joinedCommunitiesIDs: arrayUnion(community.id),
        });
        await updateDoc(communityRef, updateData); // Apply numMembers and ban removal

        // Create the communityMember document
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
    } catch (err) {
      console.error("Error joining/leaving:", err);
      alert(`An error occurred: ${err.message}`); // Show error to user
    } finally {
      setIsProcessing(false);
    }
  };
  // Format timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return "Just now";
    try {
      const date = timestamp.toDate();
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "Just now";
    }
  };

  if (!community) {
    return (
      <aside className="w-80 sticky top-16 h-[calc(100vh-4rem)] p-4 hidden lg:block">
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 border border-white/10">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-700 rounded mb-3"></div>
            <div className="h-4 bg-gray-700 rounded mb-2"></div>
            <div className="h-4 bg-gray-700 rounded mb-2"></div>
            <div className="h-4 bg-gray-700 rounded mb-4"></div>
            <div className="h-10 bg-gray-700 rounded"></div>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="w-80 sticky top-16 h-[calc(100vh-4rem)] p-4 hidden lg:block overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent hover:scrollbar-thumb-gray-500">
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-6 border border-white/10">
        <h2 className="text-lg font-bold text-white mb-4">About Community</h2>
        <p className="text-gray-300 mb-3">{community.description}</p>
        <p className="text-sm text-gray-400 mb-1">
          📅 Created: {formatTime(community.createdAt)}
        </p>
        <p className="text-sm text-gray-400 mb-1">
          👥 Members: {community.numMembers || 0}
        </p>
        <p className="text-sm text-gray-400 mb-4">
          {/* THIS IS THE CORRECTED LINE */}
          📝 Posts: {community.numPosts || 0}
        </p>

        <button
          onClick={handleJoinLeave}
          disabled={isProcessing || community.ownerId === currentUser?.uid}
          className={`w-full py-2 rounded-lg font-semibold transition-colors duration-300 ${
            isJoined
              ? "bg-gray-700 text-gray-300"
              : "bg-purple-600 hover:bg-purple-700 text-white"
          } ${isProcessing ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          {isJoined ? "Joined" : "Join"}
        </button>
      </div>
    </aside>
  );
};

export default PostRightSidebar;