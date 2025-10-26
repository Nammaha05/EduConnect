// FULL COMPLETE CODE FOR HomePage.jsx

import React, { useState, useEffect, useRef, useCallback } from "react";
import MainFeed from "../components/MainFeed";
import ReportModal from "../components/ReportModal";
import Toast from "../components/Toast.jsx";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  increment,
  serverTimestamp,
  startAfter,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

const POSTS_PER_PAGE = 4;

export default function HomePage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();
  
  // State for infinite scroll
  const [lastCommunityPost, setLastCommunityPost] = useState(null);
  const [lastTagPost, setLastTagPost] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [joinedCommunities, setJoinedCommunities] = useState([]);
  // State for reporting
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [postToReport, setPostToReport] = useState(null);
  const [moderatorPermissionsMap, setModeratorPermissionsMap] = useState({});
  const [sortBy, setSortBy] = useState("new");
  const [postToDelete, setPostToDelete] = useState(null); // Will store { id, communityId }
  const [isDeleteToastOpen, setIsDeleteToastOpen] = useState(false);
  const observer = useRef();

  // This effect handles fetching the initial set of posts when the user changes
  useEffect(() => {
    if (!currentUser) {
      setPosts([]);
      setJoinedCommunities([]); // Clear joined communities on logout
      setModeratorPermissionsMap({}); // Clear permissions on logout
      setLoading(false);
      return;
    }

    const fetchInitialPosts = async () => {
      setLoading(true);
      setPosts([]);
      setLastCommunityPost(null);
      setLastTagPost(null);
      setHasMore(true);
      setModeratorPermissionsMap({}); // Reset permissions map      if (observer.current) observer.current.disconnect();

      try {
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (!userDocSnap.exists()) {
          setHasMore(false);
          setLoading(false);
          return;
        }
        
        const userData = userDocSnap.data();
        const userJoinedCommunities = userData.joinedCommunitiesIDs || [];
        const selectedTags = userData.selectedTags || [];
        setJoinedCommunities(userJoinedCommunities);

        // --- FETCH MODERATOR PERMISSIONS ---
        const moderatedCommunityIds = userData.moderatorInCommunitiesIDs || [];
        const permissionsMap = {};
        if (moderatedCommunityIds.length > 0) {
            const communityPromises = moderatedCommunityIds.map(id => getDoc(doc(db, "communities", id)));
            const communitySnaps = await Promise.all(communityPromises);

            communitySnaps.forEach(snap => {
                if (snap.exists()) {
                    const communityData = snap.data();
                    // Store the specific user's permissions for this community
                    if (communityData.moderators && communityData.moderators[currentUser.uid]) {
                       permissionsMap[snap.id] = communityData.moderators[currentUser.uid];
                    }
                    // Handle owner case specifically if needed (might be redundant if owner is always in moderators object)
                    else if (communityData.ownerId === currentUser.uid && communityData.moderators?.[currentUser.uid]) {
                       permissionsMap[snap.id] = communityData.moderators[currentUser.uid];
                    }
                }
            });
            setModeratorPermissionsMap(permissionsMap);
        }
        // --- END FETCH MODERATOR PERMISSIONS ---
        
        let newPosts = [];

        if (joinedCommunities.length > 0) {
          const commQuery = query(
            collection(db, "posts"),
            where("communityId", "in", joinedCommunities.slice(0, 10)),
            where("isDeleted", "==", false),
            orderBy(sortBy === "top" ? "votes" : "createdAt", "desc"),
            limit(POSTS_PER_PAGE)
          );
          const commSnap = await getDocs(commQuery);
          newPosts.push(...commSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          if (commSnap.docs.length > 0) {
            setLastCommunityPost(commSnap.docs[commSnap.docs.length - 1]);
          }
        }
        if (selectedTags.length > 0) {
            const tagQuery = query(
            collection(db, "posts"),
            where("tags", "array-contains-any", selectedTags.slice(0, 10)),
            where("isDeleted", "==", false),
            orderBy(sortBy === "top" ? "votes" : "createdAt", "desc"),
            limit(POSTS_PER_PAGE)
          );

            const tagSnap = await getDocs(tagQuery);
            newPosts.push(...tagSnap.docs.map(d => ({ id: d.id, ...d.data() })));
            if (tagSnap.docs.length > 0) {
              setLastTagPost(tagSnap.docs[tagSnap.docs.length - 1]);
            }
        }
        if (newPosts.length < POSTS_PER_PAGE) {
            setHasMore(false);
        }
        // --- END FETCH POSTS ---

        // --- ADD COMMUNITY NAMES ---
        // This part was also missing, re-adding it
        const postsWithNames = await Promise.all(
          newPosts.map(async (post) => {
            if (post.communityId && !post.communityName) {
              const commSnap = await getDoc(doc(db, "communities", post.communityId));
              return { ...post, communityName: commSnap.exists() ? commSnap.data().communityName : post.communityId };
            }
            return post;
          })
        );
        // --- END ADD COMMUNITY NAMES ---
        
        const uniquePosts = postsWithNames.filter((post, index, self) => index === self.findIndex(p => p.id === post.id));
        //uniquePosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
        // if (sortBy === "new") {
        //   uniquePosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
        // } else if (sortBy === "top") {
        //   uniquePosts.sort((a, b) => (b.votes || 0) - (a.votes || 0));
        // } 
        if (sortBy === "best") {
          uniquePosts.sort((a, b) => {
            const scoreA = (a.votes || 0) * 0.7 + (a.commentsCount || 0) * 0.3;
            const scoreB = (b.votes || 0) * 0.7 + (b.commentsCount || 0) * 0.3;
            return scoreB - scoreA;
          });
        }


        setPosts(uniquePosts);

      } catch (err) {
        console.error("Error fetching initial posts:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialPosts();
  }, [currentUser, sortBy]);

  // This function loads subsequent pages of posts for infinite scroll
  const loadMorePosts = useCallback(async () => {
    if (loading || !hasMore || !currentUser) return;
    setLoading(true);

    try {
      const userDocRef = doc(db, "users", currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (!userDocSnap.exists()) {
        setHasMore(false);
        setLoading(false);
        return;
      }

      const userData = userDocSnap.data();
      const joinedCommunities = userData.joinedCommunitiesIDs || [];
      const selectedTags = userData.selectedTags || [];
      let newPosts = [];
      let newLastCommPost = lastCommunityPost;
      let newLastTagPost = lastTagPost;

      if (joinedCommunities.length > 0 && lastCommunityPost) {
          const commQuery = query(
            collection(db, "posts"),
            where("communityId", "in", joinedCommunities.slice(0, 10)),
            where("isDeleted", "==", false),
            orderBy(sortBy === "top" ? "votes" : "createdAt", "desc"),
            limit(POSTS_PER_PAGE),
            startAfter(lastCommunityPost)
          );
          const commSnap = await getDocs(commQuery);
          newPosts.push(...commSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          if (commSnap.docs.length > 0) newLastCommPost = commSnap.docs[commSnap.docs.length - 1];
      }

      if (selectedTags.length > 0 && lastTagPost) {
          const tagQuery = query(
            collection(db, "posts"),
            where("tags", "array-contains-any", selectedTags.slice(0, 10)),
            where("isDeleted", "==", false),
            orderBy(sortBy === "top" ? "votes" : "createdAt", "desc"),
            limit(POSTS_PER_PAGE),
            startAfter(lastTagPost)
          );
          const tagSnap = await getDocs(tagQuery);
          newPosts.push(...tagSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          if (tagSnap.docs.length > 0) newLastTagPost = tagSnap.docs[tagSnap.docs.length - 1];
      }
      
      if (newPosts.length === 0) {
          setHasMore(false);
          setLoading(false);
          return;
      }
      
      const postsWithNames = await Promise.all(
        newPosts.map(async (post) => {
          if (post.communityId && !post.communityName) {
            const commSnap = await getDoc(doc(db, "communities", post.communityId));
            return { ...post, communityName: commSnap.exists() ? commSnap.data().communityName : post.communityId };
          }
          return post;
        })
      );

      // if (sortBy === "new") {
      //     newPosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
      //     } else if (sortBy === "top") {
      //       //uniquePosts.sort((a, b) => (b.votes || 0) - (a.votes || 0));
      //         const topQuery = query(
      //           collection(db, "posts"),
      //           where("isDeleted", "==", false),
      //           orderBy("votes", "desc"),
      //           limit(POSTS_PER_PAGE)
      //         );
      //         const topSnap = await getDocs(topQuery);
      //         newPosts.push(...topSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      //     } else if (sortBy === "best") {
      //       // Mix of recency + engagement
      //       uniquePosts.sort((a, b) => {
      //         const scoreA = (a.votes || 0) * 0.7 + (a.commentsCount || 0) * 0.3;
      //         const scoreB = (b.votes || 0) * 0.7 + (b.commentsCount || 0) * 0.3;
      //         return scoreB - scoreA;
      //       });
      //     }
      // Add this before setPosts:
      // if (sortBy === "top") {
      //   // Sort newPosts or prevPosts by votes, don’t query Firestore again
      //   newPosts.sort((a, b) => (b.votes || 0) - (a.votes || 0));
      // } else if (sortBy === "best") {
      //   newPosts.sort((a, b) => {
      //     const scoreA = (a.votes || 0) * 0.7 + (a.commentsCount || 0) * 0.3;
      //     const scoreB = (b.votes || 0) * 0.7 + (b.commentsCount || 0) * 0.3;
      //     return scoreB - scoreA;
      //   });
      // } else if (sortBy === "new") {
      //   newPosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
      // }
      
      // setPosts(prevPosts => {
      //     const allPosts = [...prevPosts, ...postsWithNames];
      //     const uniquePosts = allPosts.filter((post, index, self) => index === self.findIndex(p => p.id === post.id));
      //     //uniquePosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
      //     // if (sortBy === "new") {
      //     //   uniquePosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
      //     // } else if (sortBy === "top") {
      //     //   uniquePosts.sort((a, b) => (b.votes || 0) - (a.votes || 0));
      //     // } else if (sortBy === "best") {
      //     //   // Mix of recency + engagement
      //     //   uniquePosts.sort((a, b) => {
      //     //     const scoreA = (a.votes || 0) * 0.7 + (a.commentsCount || 0) * 0.3;
      //     //     const scoreB = (b.votes || 0) * 0.7 + (b.commentsCount || 0) * 0.3;
      //     //     return scoreB - scoreA;
      //     //   });
      //     // }
      //     return uniquePosts;
      // });
      setPosts(prevPosts => {
        // combine and dedupe based on id (preserve latest occurrence)
        const combined = [...prevPosts, ...postsWithNames];
        const seen = new Map();
        // keep the later post in the combined array (so new posts override duplicate older ones)
        for (const p of combined) {
          seen.set(p.id, p);
        }
        const uniquePosts = Array.from(seen.values());

        // ensure createdAt exists and is a Firestore Timestamp (defensive)
        uniquePosts.forEach(p => {
          if (!p.createdAt) p.createdAt = { toMillis: () => 0 };
        });

        // final sorting on the entire merged list
        if (sortBy === "new") {
          uniquePosts.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        } else if (sortBy === "top") {
          uniquePosts.sort((a, b) => (b.votes || 0) - (a.votes || 0));
        } else if (sortBy === "best") {
          uniquePosts.sort((a, b) => {
            const scoreA = (a.votes || 0) * 0.7 + (a.commentsCount || 0) * 0.3;
            const scoreB = (b.votes || 0) * 0.7 + (b.commentsCount || 0) * 0.3;
            return scoreB - scoreA;
          });
        }

        return uniquePosts;
      });

      
      setLastCommunityPost(newLastCommPost);
      setLastTagPost(newLastTagPost);
      
    } catch (err) {
      console.error("Error loading more posts:", err);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, currentUser, lastCommunityPost, lastTagPost]);

  // This sets up the IntersectionObserver to trigger 'loadMorePosts'
  const lastPostElementRef = useCallback(node => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        loadMorePosts();
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, loadMorePosts]);

  const openReportModal = (post) => {
    if (!currentUser) { alert("You must be logged in to report a post."); return; }
    if (currentUser.uid === post.authorId) { alert("You cannot report your own post."); return; }
    setPostToReport(post);
    setIsReportModalOpen(true);
  };
  
  const handleDeletePost = async (postId, communityId) => {
    if (!currentUser) return;
    setPostToDelete({ id: postId, communityId: communityId });
    setIsDeleteToastOpen(true);
    // --- END ADD ---
  };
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
    if (postToReport.reports?.[userId]) { setIsReportModalOpen(false); return; }
    const reportData = { reason: finalReason, reportedAt: serverTimestamp() };
    try {
      await updateDoc(postRef, {
        isReported: true,
        reportCount: increment(1),
        [`reports.${userId}`]: reportData,
        reportedTitle: postToReport.title,
        reportedContent: postToReport.content || '',
        reportedImageUrl: postToReport.imageUrl || null,
        lastReportedAt: serverTimestamp(),
      });
      setPosts(posts.map(p => p.id === postToReport.id ? { ...p, reports: { ...p.reports, [userId]: true } } : p));
      setIsReportModalOpen(false);
    } catch (err) {
      console.error("Error reporting post:", err);
    }
  };

  return (
    <div>
      <div className="flex justify-end px-6 py-3">
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="bg-gray-800 text-white rounded-lg px-3 py-2 outline-none cursor-pointer"
        >
          <option value="best">Best</option>
          <option value="top">Top</option>
          <option value="new">New</option>
        </select>
      </div>

      <MainFeed 
        posts={posts} 
        loading={loading} // Pass loading state to MainFeed
        onReportClick={openReportModal} 
        onDeleteClick={handleDeletePost}
        lastPostElementRef={lastPostElementRef}
        moderatorPermissionsMap={moderatorPermissionsMap} // <-- PASS MAP DOWN
      joinedCommunities={joinedCommunities}
      />
      {loading && posts.length > 0 && <p className="text-gray-400 text-center py-4">Loading more posts...</p>}
      {!loading && !hasMore && posts.length > 0 && <p className="text-gray-500 text-center py-4">You've reached the end!</p>}
      {!loading && posts.length === 0 && <p className="text-gray-500 text-center py-4">Your feed is empty. Join some communities or follow tags to get started!</p>}
      <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} post={postToReport} currentUser={currentUser} onReportSubmit={handleReportSubmit} />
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
    </div>
  );
}