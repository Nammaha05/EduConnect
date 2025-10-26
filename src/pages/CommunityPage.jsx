// src/pages/CommunityPage.jsx

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  increment,
  serverTimestamp,
  setDoc,
  deleteDoc,
  deleteField
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import PostCard from "../components/PostCard.jsx";
import ReportModal from "../components/ReportModal.jsx";
import { LoaderCircle } from "lucide-react"; // Or your preferred loading spinner
import SkeletonCommunityHeader from "../components/SkeletonCommunityHeader.jsx";
import SkeletonPostCard from "../components/SkeletonPostCard.jsx";
import Toast from "../components/Toast.jsx";
const POSTS_PER_PAGE = 10;

export default function CommunityPage() {
  const { communityId } = useParams();
  const [community, setCommunity] = useState(null);
  const [isJoined, setIsJoined] = useState(false);
  const [posts, setPosts] = useState([]);
  
  // --- STATE CHANGES ---
  const [pageLoading, setPageLoading] = useState(true); // NEW: Master loading state
  const [isProcessing, setIsProcessing] = useState(false); // For join/leave button
  const [isLoading, setIsLoading] = useState(false); // For loading more posts
  
  const { currentUser } = useAuth();
  const [hasMore, setHasMore] = useState(true);
  const [lastVisible, setLastVisible] = useState(null);
  const navigate = useNavigate();
  const observer = useRef();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [postToReport, setPostToReport] = useState(null);
const [currentUserPermissions, setCurrentUserPermissions] = useState(null);
const [postToDelete, setPostToDelete] = useState(null);
  const [isDeleteToastOpen, setIsDeleteToastOpen] = useState(false);
 /*const isModerator =
    (currentUser && community?.moderators && community.moderators[currentUser.uid]) || // Check if user UID is a key in the moderators object
    community?.ownerId === currentUser?.uid;*/

  // --- NEW: COMBINED USEEFFECT FOR INITIAL DATA ---
  useEffect(() => {
    const fetchInitialData = async () => {
      setPageLoading(true);
      try {
        // Fetch community details and join status at the same time
        const communityDocRef = doc(db, "communities", communityId);
        const communityPromise = getDoc(communityDocRef);
        
        let joinPromise = Promise.resolve(null); // Default promise
        if (currentUser) {
          const userDocRef = doc(db, "users", currentUser.uid);
          joinPromise = getDoc(userDocRef);
        }

        // Wait for both to complete
        const [communitySnap, userSnap] = await Promise.all([communityPromise, joinPromise]);

        // Process community data
        if (communitySnap.exists()) {
         // --- DEFINE communityData FIRST ---
          const communityData = { id: communitySnap.id, ...communitySnap.data() };
          setCommunity(communityData);
        // --- PASTE THE PERMISSION CHECK BLOCK HERE ---
          if (currentUser) {
            if (communityData.ownerId === currentUser.uid) {
              // Owner gets all permissions...
              setCurrentUserPermissions(communityData.moderators?.[currentUser.uid] || {
                  canDeletePosts: true, canDeleteComments: true, canReviewPosts: true,
                  canReviewComments: true, canAssignModerator: true, canRemoveMember: true,
                  canBanMember: true, canEditCommunity: true
              });
            } else if (communityData.moderators && communityData.moderators[currentUser.uid]) {
              // If user is listed in moderators object...
              setCurrentUserPermissions(communityData.moderators[currentUser.uid]);
            } else {
              // User is not owner or listed moderator
              setCurrentUserPermissions(null);
            }
          } else {
            setCurrentUserPermissions(null); // No user logged in
          }
          // --- END PERMISSION CHECK BLOCK ---
        } else {
          console.error("Community not found");
          setCurrentUserPermissions(null);
          // Optionally navigate to a 404 page
        }

        // Process user join status
        if (userSnap && userSnap.exists()) {
          const userData = userSnap.data();
          setIsJoined(
            userData.joinedCommunitiesIDs?.includes(communityId) || false
          );
        }
      } catch (err) {
        console.error("Error fetching initial community data:", err);
      setCurrentUserPermissions(null); // Reset on error
      } finally {
        setPageLoading(false); // Turn off the main loader
      }
    };

    fetchInitialData();
  }, [communityId, currentUser]);


  // This useEffect now ONLY fetches posts, and it depends on `community`
  useEffect(() => {
    if (!community) return; // Don't fetch posts until we have community info

    // Reset post state when community changes
    setPosts([]);
    setLastVisible(null);
    setHasMore(true);
    
    // Fetch the first page of posts
    fetchPosts(true); 
  }, [community]); // It re-runs if the community object changes


  const fetchPosts = useCallback(
    async (isInitialLoad = false) => {
      if ((!hasMore && !isInitialLoad) || isLoading) return;
      
      setIsLoading(true);
      try {
        const postsRef = collection(db, "posts");
        const queryConstraints = [
          where("communityId", "==", communityId),
          where("isDeleted", "==", false),
          where("isDeleted", "==", false),
          orderBy("createdAt", "desc"),
          limit(POSTS_PER_PAGE),
        ];

        if (!isInitialLoad && lastVisible) {
          queryConstraints.push(startAfter(lastVisible));
        }

        const q = query(postsRef, ...queryConstraints);
        const snapshot = await getDocs(q);

        const newPosts = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          communityName: community?.communityName || communityId,
        }));
        
        const lastDoc = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
        setLastVisible(lastDoc);
        
        setPosts((prev) => (isInitialLoad ? newPosts : [...prev, ...newPosts]));
        
        if (newPosts.length < POSTS_PER_PAGE) {
          setHasMore(false);
        }
      } catch (error) {
        console.error("Error fetching posts:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [communityId, lastVisible, hasMore, isLoading, community]
  );
  
  // ... other functions (handleDeletePost, handleJoinLeave, etc.) remain the same ...
  // handleDeletePost, handleReportSubmit, lastPostElementRef, handleJoinLeave...

  const lastPostElementRef = useCallback(
    (node) => {
      if (isLoading) return;
      if (observer.current) observer.current.disconnect();

      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          fetchPosts(false); // Always pass false for subsequent loads
        }
      });

      if (node) observer.current.observe(node);
    },
    [isLoading, hasMore, fetchPosts]
  );
  
  const handleJoinLeave = async () => {
    if (!currentUser || isProcessing) return;
    setIsProcessing(true);
    const userDocRef = doc(db, "users", currentUser.uid);
    const communityDocRef = doc(db, "communities", communityId);
    const memberDocId = `${currentUser.uid}_${communityId}`;
    const communityMemberRef = doc(db, "communityMembers", memberDocId);

    try {
      if (isJoined) {
        await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayRemove(communityId) });
        await updateDoc(communityDocRef, { numMembers: increment(-1) });
        await deleteDoc(communityMemberRef);
        // Check if user is a moderator and remove them if they leave
        if (community?.moderators?.[currentUser.uid]) {
          await updateDoc(communityDocRef, {
            [`moderators.${currentUser.uid}`]: deleteField()
          });
          // Also remove from the user's list of moderated communities
          await updateDoc(userDocRef, {
            moderatorInCommunitiesIDs: arrayRemove(communityId)
          });
        }
        // --- END OF ADDED BLOCK ---
        setIsJoined(false);
      } else {
        // 1. Check for ban
        const communitySnap = await getDoc(communityDocRef); // Re-fetch community data for the check
        const communityData = communitySnap.data();
        const banInfo = communityData.removedMembers?.[currentUser.uid];

        if (banInfo) {
            const canJoinAt = banInfo.canJoinAt.toDate(); // Convert Firestore timestamp to JS Date
            if (new Date() < canJoinAt) {
                // User is still banned
                alert(`You are temporarily removed from this community. You can rejoin on ${canJoinAt.toLocaleDateString()}.`);
                setIsProcessing(false);
                return;
            }
        }
        
        // 2. User is not banned (or ban expired), proceed with join
        // We'll prepare an update object to either remove the ban or just join
        const updateData = {
            numMembers: increment(1)
        };
        
        if (banInfo) {
            // If ban expired, remove them from the removedMembers map
            updateData[`removedMembers.${currentUser.uid}`] = deleteField();
        }
        await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayUnion(communityId) });
        await updateDoc(communityDocRef, updateData, { numMembers: increment(1) });
        const memberData = {
          communityId: communityId,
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

  const openReportModal = (post) => {
    if (!currentUser) {
      alert("You must be logged in to report a post.");
      return;
    }
    if (currentUser.uid === post.authorId) {
      alert("You cannot report your own post.");
      return;
    }
    setPostToReport(post);
    setIsReportModalOpen(true);
  };
  
  const handleDeletePost = async (postId, communityId) => {
    if (!currentUser) return;
  // Store the post info and open the confirmation toast
    setPostToDelete({ id: postId, communityId: communityId });
    setIsDeleteToastOpen(true);
    // --- END ADD ---
  };
// --- ADD THIS FUNCTION ---
  // Runs when user clicks "Confirm" on the delete toast
  const confirmDeletePost = async () => {
    if (!postToDelete || !currentUser) return; // Safety check

    const { id: postId, communityId: commId } = postToDelete; // Get data from state

    try {
      const postRef = doc(db, "posts", postId);
      await updateDoc(postRef, { isDeleted: true });

      // communityId is NOT from useParams here, so we use the one from state
      if (commId) {
        const communityRef = doc(db, "communities", commId);
        await updateDoc(communityRef, { numPosts: increment(-1) });
      }
      
      setPosts((prevPosts) => prevPosts.filter((p) => p.id !== postId));
    } catch (err) {
      console.error("Error deleting post:", err);
    } finally {
      // Clean up state
      setIsDeleteToastOpen(false);
      setPostToDelete(null);
    }
  };

  // --- ADD THIS FUNCTION ---
  // Runs when user clicks "Cancel" on the delete toast
  const cancelDeletePost = () => {
    setIsDeleteToastOpen(false);
    setPostToDelete(null);
  };
  const handleReportSubmit = async (finalReason) => {
    if (!currentUser || !postToReport || !finalReason) return;
    const postRef = doc(db, "posts", postToReport.id);
    const userId = currentUser.uid;
    if (postToReport.reports?.[userId]) {
      setIsReportModalOpen(false);
      return;
    }
    const reportData = {
      reason: finalReason,
      reportedAt: serverTimestamp(),
    };
    try {
      await updateDoc(postRef, {
        isReported: true,
        reportCount: increment(1),
        [`reports.${userId}`]: reportData,
        reportedTitle: postToReport.title,
        reportedContent: postToReport.content || "",
        reportedImageUrl: postToReport.imageUrl || null,
        lastReportedAt: serverTimestamp(),
      });
      setPosts(
        posts.map((p) =>
          p.id === postToReport.id
            ? { ...p, reports: { ...p.reports, [userId]: true } }
            : p
        )
      );
      setIsReportModalOpen(false);
    } catch (err) {
      console.error("Error reporting post:", err);
    }
  };

  if (pageLoading) {
    return (
      <div className="w-full lg:w-[42rem] p-4 text-white">
        <SkeletonCommunityHeader />
        {Array.from({ length: 4 }).map((_, index) => (
          <SkeletonPostCard key={index} />
        ))}
      </div>
    );
  }

  return (
    <>
      <div className="w-full p-4 text-white">  
        {/* Community Header */}
        <div className="bg-slate-900 rounded-lg p-6 mb-6 border border-white/10">
          <div className="h-24 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg mb-4"></div>
          <h1 className="text-2xl font-bold mb-2">
            {community?.communityName || "Community"}
          </h1>
          <p className="text-gray-400 mb-4">
            {community?.description || "..."}
          </p>
          <div className="flex gap-2">
            <button
              onClick={handleJoinLeave}
              disabled={isProcessing || community?.ownerId === currentUser?.uid}
              className={`px-4 py-2 rounded-lg font-medium ${
                isJoined
                  ? "bg-gray-700 text-gray-300"
                  : "bg-indigo-600 hover:bg-indigo-500 text-white"
              } ${
                isProcessing || community?.ownerId === currentUser?.uid
                  ? "opacity-50 cursor-not-allowed"
                  : ""
              }`}
            >
              {isJoined ? "Joined" : "Join"}
            </button>
            <button
              onClick={() => navigate(`/app/create-post/${communityId}`)}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium"
            >
              Create Post
            </button>
          </div>
        </div>

        {/* Posts Feed */}
        {/* Posts Feed */}
        {posts.map((post, index) => {
          // Define props once
          const postCardProps = {
           // key: post.id, // Key should be on the outer element if using ref
            post: post,
            onReportClick: openReportModal,
            onDeleteClick: handleDeletePost,
            moderatorPermissions: currentUserPermissions, // Pass permissions
            isJoined: isJoined // <-- ADD THIS LINE
          };
        

          // Conditionally render with ref on the last element's wrapper
          return posts.length === index + 1 ? (
            <div ref={lastPostElementRef} key={post.id}> {/* Key moved here */}
              <PostCard {...postCardProps} /> {/* Spread props */}
            </div>
          ) : (
            // Key is needed here too for React list rendering
            <PostCard key={post.id} {...postCardProps} />  
          )
        
      })}

        
        {/* Status Messages */}
        {isLoading && (
          <p className="text-center text-gray-400 py-4">Loading more posts...</p>
        )}
        {!hasMore && posts.length > 0 && (
          <p className="text-center text-gray-500 py-4">You've reached the end!</p>
        )}
        {!isLoading && !pageLoading && posts.length === 0 && (
          <p className="text-center text-gray-500 py-4">No posts yet.</p>
        )}
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        post={postToReport}
        currentUser={currentUser}
        onReportSubmit={handleReportSubmit}
      />
      {isDeleteToastOpen && (
        <Toast
          message="Are you sure you want to delete this post?"
          type="error"
          mode="confirm"
          onConfirm={confirmDeletePost}
          onCancel={cancelDeletePost}
          confirmText="Delete"
          cancelText="Cancel"
        />
      )}
    </>
  );
}