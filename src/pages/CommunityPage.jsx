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
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import PostCard from "../components/PostCard.jsx";
import ReportModal from "../components/ReportModal.jsx";
import SkeletonCommunityHeader from "../components/SkeletonCommunityHeader.jsx";
import SkeletonPostCard from "../components/SkeletonPostCard.jsx";

const POSTS_PER_PAGE = 10;

export default function CommunityPage() {
  const { communityId } = useParams();
  const [community, setCommunity] = useState(null);
  const [isJoined, setIsJoined] = useState(false);
  const [posts, setPosts] = useState([]);
  
  const [pageLoading, setPageLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoading, setIsLoading] = useState(false); 
  
  const { currentUser } = useAuth();
  const [hasMore, setHasMore] = useState(true);
  const [lastVisible, setLastVisible] = useState(null);
  const navigate = useNavigate();
  const observer = useRef();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [postToReport, setPostToReport] = useState(null);

  const isModerator =
    community?.moderatorIds?.includes(currentUser?.uid) ||
    community?.ownerId === currentUser?.uid;

  useEffect(() => {
    const fetchInitialData = async () => {
      setPageLoading(true);
      try {
        const communityDocRef = doc(db, "communities", communityId);
        const communityPromise = getDoc(communityDocRef);
        
        let joinPromise = Promise.resolve(null);
        if (currentUser) {
          const userDocRef = doc(db, "users", currentUser.uid);
          joinPromise = getDoc(userDocRef);
        }

        const [communitySnap, userSnap] = await Promise.all([communityPromise, joinPromise]);

        if (communitySnap.exists()) {
          setCommunity({ id: communitySnap.id, ...communitySnap.data() });
        } else {
          console.error("Community not found");
        }

        if (userSnap && userSnap.exists()) {
          const userData = userSnap.data();
          setIsJoined(
            userData.joinedCommunitiesIDs?.includes(communityId) || false
          );
        }
      } catch (err) {
        console.error("Error fetching initial community data:", err);
      } finally {
        setPageLoading(false);
      }
    };

    fetchInitialData();
  }, [communityId, currentUser]);

  useEffect(() => {
    if (!community) return; 

    setPosts([]);
    setLastVisible(null);
    setHasMore(true);
    
    fetchPosts(true); 
  }, [community]); 


  const fetchPosts = useCallback(
    async (isInitialLoad = false) => {
      if ((!hasMore && !isInitialLoad) || isLoading) return;
      
      setIsLoading(true);
      try {
        const postsRef = collection(db, "posts");
        const queryConstraints = [
          where("communityId", "==", communityId),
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
  
  const lastPostElementRef = useCallback(
    (node) => {
      if (isLoading) return;
      if (observer.current) observer.current.disconnect();

      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          fetchPosts(false);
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
        setIsJoined(false);
      } else {
        await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayUnion(communityId) });
        await updateDoc(communityDocRef, { numMembers: increment(1) });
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
  
  const handleDeletePost = async (postId) => {
    if (!currentUser) return;
    if (window.confirm("Are you sure you want to delete this post?")) {
      try {
        const postRef = doc(db, "posts", postId);
        await updateDoc(postRef, { isDeleted: true });
        const communityRef = doc(db, "communities", communityId);
        await updateDoc(communityRef, { numPosts: increment(-1) });
        setPosts((prevPosts) => prevPosts.filter((p) => p.id !== postId));
      } catch (err) {
        console.error("Error deleting post:", err);
      }
    }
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
      <div className="w-full lg:w-[42rem] p-4 text-white">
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

        {posts.map((post, index) =>
          posts.length === index + 1 ? (
            <div ref={lastPostElementRef} key={post.id}>
              <PostCard
                post={post}
                onReportClick={openReportModal}
                onDeleteClick={handleDeletePost}
                isModerator={isModerator}
              />
            </div>
          ) : (
            <PostCard
              key={post.id}
              post={post}
              onReportClick={openReportModal}
              onDeleteClick={handleDeletePost}
              isModerator={isModerator}
            />
          )
        )}
        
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
    </>
  );
}