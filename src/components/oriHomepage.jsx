// src/pages/HomePage.jsx

import React, { useState, useEffect } from "react";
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
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { currentUser } = useAuth();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [postToReport, setPostToReport] = useState(null);

  const openReportModal = (post) => {
    if (!currentUser) { alert("You must be logged in to report a post."); return; }
    if (currentUser.uid === post.authorId) { alert("You cannot report your own post."); return; }
    setPostToReport(post);
    setIsReportModalOpen(true);
  };
  
    // NEW: Delete handler
  const handleDeletePost = async (postId, communityId) => {
    if (!currentUser) return;
    if (window.confirm("Are you sure you want to delete this post?")) {
      try {
        const postRef = doc(db, "posts", postId);
        await updateDoc(postRef, { isDeleted: true });
          // NEW: Decrement the community's post count
        const communityRef = doc(db, "communities", communityId);
        await updateDoc(communityRef, {
          numPosts: increment(-1),
        });
        // Update state locally to remove post from view instantly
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
        reportedTitle: postToReport.title,                   // THIS LINE IS NEW
        reportedContent: postToReport.content || '',       // THIS LINE IS UPDATED
        reportedImageUrl: postToReport.imageUrl || null,
        lastReportedAt: serverTimestamp(), // ADD THIS LINE
      });
      setPosts(posts.map(p => p.id === postToReport.id ? { ...p, reports: { ...p.reports, [userId]: true } } : p));
      setIsReportModalOpen(false);
    } catch (err) {
      console.error("Error reporting post:", err);
    }
  };
  
  // ... (useEffect for fetching posts remains the same)
  useEffect(() => {
    const fetchPosts = async () => {
      if (!currentUser) { setLoading(false); return; };
      setLoading(true);
      try {
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (!userDocSnap.exists()) { setLoading(false); return; }
        const userData = userDocSnap.data();
        const joinedCommunities = userData.joinedCommunitiesIDs || [];
        const selectedTags = userData.selectedTags || [];
        let postsArray = [];

        const baseQueryConstraints = [
            where("isDeleted", "==", false),
            orderBy("createdAt", "desc"),
            limit(10)
        ];

        if (joinedCommunities.length > 0) {
          const communityQuery = query(collection(db, "posts"), where("communityId", "in", joinedCommunities.slice(0, 10)), where("isDeleted", "==", false),  orderBy("createdAt", "desc"), limit(10));
          const snap = await getDocs(communityQuery);
          postsArray.push(...snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }
        if (selectedTags.length > 0) {
          const tagQuery = query(collection(db, "posts"), where("tags", "array-contains-any", selectedTags.slice(0, 10)), ...baseQueryConstraints); 
          const snap = await getDocs(tagQuery);
          postsArray.push(...snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        }
        const postsWithNames = await Promise.all(
          postsArray.map(async (post) => {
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
      } catch (err) { console.error("Error fetching posts:", err); } 
      finally { setLoading(false); }
    };
    fetchPosts();
  }, [currentUser]);

 console.log("In HomePage, is openReportModal a function?", typeof openReportModal); // Add this line
  return (
    <div>
      <MainFeed posts={posts} onReportClick={openReportModal} onDeleteClick={handleDeletePost}/>
      {loading && <p className="text-gray-400 text-center py-4">Loading your feed...</p>}
      {!loading && posts.length === 0 && <p className="text-gray-500 text-center py-4">Your feed is empty.</p>}
      <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} post={postToReport} currentUser={currentUser} onReportSubmit={handleReportSubmit} />
    </div>
  );
}