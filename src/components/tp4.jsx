//PostPage.jsx
// PostPage.jsx

import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  updateDoc,
  deleteField,
  increment,
  serverTimestamp,
  onSnapshot,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { ArrowBigUpIcon, ArrowBigDownIcon, MessageSquareIcon } from "../icons/index.jsx";
import {
  Flag,
  ArrowLeft
} from "lucide-react";
import ImageViewer from "../components/ImageViewer";
import CommentSection from "../components/CommentSection";
import ReportModal from "../components/ReportModal";
import ReportModal1 from "../components/ReportModal1";

export default function PostPage() {
  const { postId } = useParams();
  const { currentUser } = useAuth();

  // --- State ---
  const [post, setPost] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userVote, setUserVote] = useState(0);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false); // For posts
  const [isReportModalOpen1, setIsReportModalOpen1] = useState(false); // For comments/users
  const [reportingTarget, setReportingTarget] = useState(null);
  const navigate = useNavigate();

  // --- Fetch Post Data (Real-time updates) ---
  useEffect(() => {
    if (!postId) {
      setIsLoading(false);
      return;
    }
    const postRef = doc(db, "posts", postId);
    const unsubscribe = onSnapshot(postRef, async (postSnap) => {
      if (!postSnap.exists()) {
        setPost(null);
        setIsLoading(false);
        return;
      }
      const postData = { id: postSnap.id, ...postSnap.data() };
      if (!postData.communityName && postData.communityId) {
        const communityRef = doc(db, "communities", postData.communityId);
        const communitySnap = await getDoc(communityRef);
        if (communitySnap.exists()) {
          postData.communityName = communitySnap.data().communityName;
        }
      }
      if (currentUser) {
        const voteStatus = postData.voters?.[currentUser.uid] || 0;
        setUserVote(voteStatus);
      } else {
        setUserVote(0);
      }
      setPost(postData);
      setIsLoading(false);
    }, (error) => {
      console.error("Error listening to post:", error);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, [postId, currentUser]);

  // --- Voting Logic ---
  const handleVote = async (voteValue) => {
    if (!currentUser || !post) return;
    const postRef = doc(db, "posts", post.id);
    try {
      let change = 0;
      const currentVote = userVote;
      if (currentVote === voteValue) {
        change = -voteValue;
        setUserVote(0);
        await updateDoc(postRef, {
          votes: increment(change),
          [`voters.${currentUser.uid}`]: deleteField(),
        });
        return;
      }
      change = currentVote !== 0 ? 2 * voteValue : voteValue;
      setUserVote(voteValue);
      await updateDoc(postRef, {
        votes: increment(change),
        [`voters.${currentUser.uid}`]: voteValue,
      });
    } catch (err) {
      console.error("Error voting:", err);
    }
  };

  // --- Open Comment/User Report Modal ---
  const openReportModal1 = (target) => {
    if (!currentUser) {
      alert("You must be logged in to report.");
      return;
    }
    setReportingTarget(target);
    setIsReportModalOpen1(true);
  };

  const handleGoBackToCommunity = () => {
    if (post?.communityId) {
      navigate(`/app/community/${post.communityId}`);
    } else {
      navigate(-1);
    }
  };

  // --- Reporting Logic for POSTS (Unchanged) ---
  const handleReportSubmit = async (finalReason) => {
    if (!currentUser || !post || !finalReason) return;
    const postRef = doc(db, "posts", post.id);
    const userId = currentUser.uid;
    if (post.reports?.[userId]) {
      setIsReportModalOpen(false);
      return;
    }
    const reportData = { reason: finalReason, reportedAt: serverTimestamp() };
    try {
      await updateDoc(postRef, {
        isReported: true,
        reportCount: increment(1),
        [`reports.${userId}`]: reportData,
      });
      setIsReportModalOpen(false);
    } catch (err) {
      console.error("Error reporting post:", err);
    }
  };

  // --- UPDATED Reporting Logic for COMMENTS and USERS ---
  const handleReportSubmit1 = async (reason) => {
    if (!currentUser || !post || !reportingTarget || !reason) return;

    try {
      // 1. Permission Check: Ensure user is a member of the community
      const userDocSnap = await getDoc(doc(db, "users", currentUser.uid));
      if (!userDocSnap.exists() || !userDocSnap.data().joinedCommunitiesIDs?.includes(post.communityId)) {
        alert("You must join this community to report content or members.");
        return;
      }
      // 2. Permission Check: Prevent self-reporting
      if (currentUser.uid === reportingTarget.authorId) {
        alert("You cannot report yourself.");
        return;
      }

      // 3. Standardized report data object
      const reportData = { reason, reportedAt: serverTimestamp() };

      // --- Logic for Comment Reporting ---
      if (reportingTarget.type === 'comment') {
        const commentRef = doc(db, "comments", reportingTarget.id);
        const commentSnap = await getDoc(commentRef);

        if (commentSnap.exists() && commentSnap.data().reports?.[currentUser.uid]) {
            alert("You have already reported this comment.");
            return;
        }

        await updateDoc(commentRef, {
          isReported: true,
          reportCount: increment(1),
          [`reports.${currentUser.uid}`]: reportData,
        });
        alert("Comment reported successfully.");
      }

      // --- Logic for User (Author) Reporting ---
      if (reportingTarget.type === 'user') {
        const membersRef = collection(db, 'communityMembers');
        const q = query(membersRef, where("userId", "==", reportingTarget.authorId), where("communityId", "==", post.communityId));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            const memberDocRef = querySnapshot.docs[0].ref;
            const memberSnap = await getDoc(memberDocRef);

            if(memberSnap.exists() && memberSnap.data().reports?.[currentUser.uid]) {
                alert("You have already reported this user in this community.");
                return;
            }

            await updateDoc(memberDocRef, {
              isReported: true,
              reportCount: increment(1),
              [`reports.${currentUser.uid}`]: reportData,
            });
            alert("User reported successfully.");
        } else {
           console.warn("Could not find the author in the community's member list to report.");
        }
      }

    } catch (err) {
      console.error("Error submitting report:", err);
      alert("Failed to submit report. Please try again.");
    } finally {
      setIsReportModalOpen1(false); // Close the correct modal
      setReportingTarget(null);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "Just now";
    try {
      return timestamp.toDate().toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      });
    } catch { return "Just now"; }
  };

  const handleImageClick = () => setIsImageViewerOpen(true);

  if (isLoading) return <div className="flex justify-center items-center min-h-screen text-white">Loading post...</div>;
  if (!post) return <div className="flex justify-center items-center min-h-screen text-red-400">Post not found.</div>;

  const hasReported = post.reports?.[currentUser?.uid] || false;

  return (
    <div className="w-full">
      <div className="max-w-2xl mx-auto mb-4">
        <button onClick={handleGoBackToCommunity} className="flex items-center gap-2 text-purple-400 hover:text-purple-300">
          <ArrowLeft size={20} /> Back to r/{post.communityName || post.communityId}
        </button>
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg border border-white/10 p-6 mb-6">
          <p className="text-xs text-gray-400 mb-2">
            Posted by u/{post.authorName || '...'} • {formatTime(post.createdAt)}
          </p>
          <h1 className="text-2xl font-bold text-gray-100 mb-4">{post.title}</h1>
          {post.imageUrl && (
            <div className="my-4 rounded-lg overflow-hidden max-h-[30rem] cursor-pointer" onClick={handleImageClick}>
              <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover"/>
            </div>
          )}
          {post.content && <p className="text-gray-300 whitespace-pre-wrap">{post.content}</p>}
          <div className="flex items-center gap-4 text-gray-400 mt-4">
            <div className="flex items-center gap-1 bg-gray-700/50 px-3 py-1 rounded-full">
              <button onClick={() => handleVote(1)} className={`p-1 rounded-full ${userVote === 1 ? "text-green-500" : "hover:text-green-500"}`}><ArrowBigUpIcon /></button>
              <span className="font-bold text-xs text-gray-200">{post.votes || 0}</span>
              <button onClick={() => handleVote(-1)} className={`p-1 rounded-full ${userVote === -1 ? "text-red-500" : "hover:text-red-500"}`}><ArrowBigDownIcon /></button>
            </div>
            <div className="flex items-center gap-2 text-sm"><MessageSquareIcon/><span>{post.commentsCount || 0} Comments</span></div>
            <button onClick={() => setIsReportModalOpen(true)} className={`flex items-center gap-2 text-sm ${hasReported ? "text-red-500" : "hover:text-red-500"}`} disabled={hasReported || !currentUser}>
              <Flag size={18} />
              <span className="font-medium">{hasReported ? 'Reported' : 'Report Post'}</span>
            </button>
          </div>
        </div>
        <CommentSection postId={post.id} onReportRequest={openReportModal1} />
      </div>

      {/* --- Modals --- */}
      <ImageViewer imageUrl={post.imageUrl} isOpen={isImageViewerOpen} onClose={() => setIsImageViewerOpen(false)} />
      <ReportModal1 isOpen={isReportModalOpen1} onClose={() => setIsReportModalOpen1(false)} onSubmit={handleReportSubmit1} targetType={reportingTarget?.type} />
      <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} post={post} currentUser={currentUser} onReportSubmit={handleReportSubmit} />
    </div>
  );
}