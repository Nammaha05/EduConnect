// FULL COMPLETE CODE FOR HomePage.jsx

import React, { useState, useEffect, useRef, useCallback } from "react";
import MainFeed from "../components/MainFeed";
import ReportModal from "../components/ReportModal";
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

  // State for reporting
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [postToReport, setPostToReport] = useState(null);
  
  const observer = useRef();

  // This effect handles fetching the initial set of posts when the user changes
  useEffect(() => {
    if (!currentUser) {
      setPosts([]);
      setLoading(false);
      return;
    }

    const fetchInitialPosts = async () => {
      setLoading(true);
      setPosts([]);
      setLastCommunityPost(null);
      setLastTagPost(null);
      setHasMore(true);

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

        if (joinedCommunities.length > 0) {
          const commQuery = query(collection(db, "posts"), where("communityId", "in", joinedCommunities.slice(0, 10)), where("isDeleted", "==", false), orderBy("createdAt", "desc"), limit(POSTS_PER_PAGE));
          const commSnap = await getDocs(commQuery);
          newPosts.push(...commSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          if (commSnap.docs.length > 0) {
            setLastCommunityPost(commSnap.docs[commSnap.docs.length - 1]);
          }
        }

        if (selectedTags.length > 0) {
          const tagQuery = query(collection(db, "posts"), where("tags", "array-contains-any", selectedTags.slice(0, 10)), where("isDeleted", "==", false), orderBy("createdAt", "desc"), limit(POSTS_PER_PAGE));
          const tagSnap = await getDocs(tagQuery);
          newPosts.push(...tagSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          if (tagSnap.docs.length > 0) {
            setLastTagPost(tagSnap.docs[tagSnap.docs.length - 1]);
          }
        }
        
        if (newPosts.length < POSTS_PER_PAGE) {
            setHasMore(false);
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
        
        const uniquePosts = postsWithNames.filter((post, index, self) => index === self.findIndex(p => p.id === post.id));
        uniquePosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
        setPosts(uniquePosts);

      } catch (err) {
        console.error("Error fetching initial posts:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialPosts();
  }, [currentUser]);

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
          const commQuery = query(collection(db, "posts"), where("communityId", "in", joinedCommunities.slice(0, 10)), where("isDeleted", "==", false), orderBy("createdAt", "desc"), limit(POSTS_PER_PAGE), startAfter(lastCommunityPost));
          const commSnap = await getDocs(commQuery);
          newPosts.push(...commSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          if (commSnap.docs.length > 0) newLastCommPost = commSnap.docs[commSnap.docs.length - 1];
      }

      if (selectedTags.length > 0 && lastTagPost) {
          const tagQuery = query(collection(db, "posts"), where("tags", "array-contains-any", selectedTags.slice(0, 10)), where("isDeleted", "==", false), orderBy("createdAt", "desc"), limit(POSTS_PER_PAGE), startAfter(lastTagPost));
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
      
      setPosts(prevPosts => {
          const allPosts = [...prevPosts, ...postsWithNames];
          const uniquePosts = allPosts.filter((post, index, self) => index === self.findIndex(p => p.id === post.id));
          uniquePosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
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
    if (window.confirm("Are you sure you want to delete this post?")) {
      try {
        const postRef = doc(db, "posts", postId);
        await updateDoc(postRef, { isDeleted: true });
        const communityRef = doc(db, "communities", communityId);
        await updateDoc(communityRef, { numPosts: increment(-1) });
        setPosts(prevPosts => prevPosts.filter(p => p.id !== postId));
      } catch (err) {
        console.error("Error deleting post:", err);
      }
    }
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
      <MainFeed 
        posts={posts} 
        loading={loading} // Pass loading state to MainFeed
        onReportClick={openReportModal} 
        onDeleteClick={handleDeletePost}
        lastPostElementRef={lastPostElementRef}
      />
      {loading && posts.length > 0 && <p className="text-gray-400 text-center py-4">Loading more posts...</p>}
      {!loading && !hasMore && posts.length > 0 && <p className="text-gray-500 text-center py-4">You've reached the end!</p>}
      {!loading && posts.length === 0 && <p className="text-gray-500 text-center py-4">Your feed is empty. Join some communities or follow tags to get started!</p>}
      <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} post={postToReport} currentUser={currentUser} onReportSubmit={handleReportSubmit} />
    </div>
  );
}