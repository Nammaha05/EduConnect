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
import {
  ArrowBigUpIcon,
  ArrowBigDownIcon,
  MessageSquareIcon,
  TrashIcon
} from "../icons/index.jsx";
import { Flag, ArrowLeft, FilePenLine } from "lucide-react";
import ImageViewer from "../components/ImageViewer";
import CommentSection from "../components/CommentSection";
import SkeletonPostPage from "../components/SkeletonPostPage";
import ReportModal from "../components/ReportModal";
import ReportModal1 from "../components/ReportModal1";
import Toast from "../components/Toast.jsx";
export default function PostPage() {
  const { postId } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [community, setCommunity] = useState(null);
  const [isModerator, setIsModerator] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userVote, setUserVote] = useState(0);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReportModalOpen1, setIsReportModalOpen1] = useState(false);
  const [reportingTarget, setReportingTarget] = useState(null);
  const [isJoined, setIsJoined] = useState(false); // <-- ADD THIS
  const [currentUserPermissions, setCurrentUserPermissions] = useState(null);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'info' }); // For report/join toasts
  const [isDeleteToastOpen, setIsDeleteToastOpen] = useState(false); // For delete confirmation
  // --- END ADD STATE ---  
  useEffect(() => {
    if (!postId) {
      setIsLoading(false);
      return;
    }
    const postRef = doc(db, "posts", postId);
    const unsubscribe = onSnapshot(
      postRef,
      async (postSnap) => {
        if (!postSnap.exists() || postSnap.data().isDeleted) {
          setPost(null);
          setCurrentUserPermissions(null); // Reset permissions
          setIsJoined(false); // Reset join status
          setIsLoading(false);
          return;
        }
        const postData = { id: postSnap.id, ...postSnap.data() };
        setPost(postData);
        // --- FETCH COMMUNITY & PERMISSIONS ---
        if (postData.communityId) {
          const communityRef = doc(db, "communities", postData.communityId);
          const communitySnap = await getDoc(communityRef);
          if (communitySnap.exists()) {
            const communityData = { id: communitySnap.id, ...communitySnap.data() };
            // setCommunity(communityData); // Only if needed elsewhere

            if (currentUser) {
              // Check Permissions
              if (communityData.ownerId === currentUser.uid) {
                setCurrentUserPermissions(communityData.moderators?.[currentUser.uid] || { /* Default owner perms */
                    canDeletePosts: true, canDeleteComments: true, canReviewPosts: true,
                    canReviewComments: true, canAssignModerator: true, canRemoveMember: true,
                    canBanMember: true, canEditCommunity: true
                });
              } else if (communityData.moderators && communityData.moderators[currentUser.uid]) {
                setCurrentUserPermissions(communityData.moderators[currentUser.uid]);
              } else {
                setCurrentUserPermissions(null);
              }

              // Check Join Status (needed for reporting)
              const userDocRef = doc(db, "users", currentUser.uid);
              const userDocSnap = await getDoc(userDocRef);
              if (userDocSnap.exists()) {
                setIsJoined(userDocSnap.data().joinedCommunitiesIDs?.includes(communityData.id) || false);
              } else {
                 setIsJoined(false);
              }

            } else { // No current user
              setCurrentUserPermissions(null);
              setIsJoined(false);
            }
          } else { // Community doesn't exist
             setCurrentUserPermissions(null);
             setIsJoined(false);
          }
        } else { // Post has no community ID
           setCurrentUserPermissions(null);
           setIsJoined(false);
        }
        // --- END FETCH COMMUNITY & PERMISSIONS ---
        if (currentUser) {
          const voteStatus = postData.voters?.[currentUser.uid] || 0;
          setUserVote(voteStatus);
        } else {
          setUserVote(0);
        }
        setIsLoading(false);
      },
      (error) => {
        console.error("Error listening to post:", error);
        setCurrentUserPermissions(null); // Reset on error
        setIsJoined(false); // Reset on error
        setIsLoading(false);
      }
    );
    return () => unsubscribe();
  }, [postId, currentUser]);

  // --- Delete handler ---
  const handleDelete = async () => {
    if (!currentUser || !post) return;

    // Check if user is author OR has delete permission
    const canDelete = post.authorId === currentUser.uid || currentUserPermissions?.canDeletePosts;

    if (!canDelete) {
      console.warn("User does not have permission to delete this post.");
      return; // Exit if no permission
    }

    setIsDeleteToastOpen(true);
    // --- END REPLACEMENT ---
  };// Runs when user clicks "Confirm" on the delete toast
  const confirmDeletePost = async () => {
    if (!currentUser || !post) return; // Safety check

    try {
      const postRef = doc(db, "posts", post.id);
      await updateDoc(postRef, { isDeleted: true });

      // Decrement post count only if communityId exists
      if (post.communityId) {
        const communityRef = doc(db, "communities", post.communityId);
        await updateDoc(communityRef, { numPosts: increment(-1) });
        navigate(`/app/community/${post.communityId}`); // Navigate back to community
      } else {
        navigate('/app'); // Navigate to home if no community context
      }
    } catch (err) {
      console.error("Error deleting post:", err);
      alert("Failed to delete post.");
    } finally {
      setIsDeleteToastOpen(false); // Close toast
    }
  };

  // Runs when user clicks "Cancel" on the delete toast
  const cancelDeletePost = () => {
    setIsDeleteToastOpen(false); // Just close the toast
  };
  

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

  const openReportModal1 = (target) => {
    if (!currentUser) {
      alert("You must be logged in to report.");
      return;
    }
    setReportingTarget(target);
    setIsReportModalOpen1(true);
  };

  const handleGoBackToCommunity = () => {
    if (post?.communityId) navigate(`/app/community/${post.communityId}`);
    else navigate(-1);
  };

  const handleReportSubmit = async (finalReason) => {
    if (!currentUser || !post || !finalReason) return;
    if (currentUser.uid === post.authorId) {
      alert("You cannot report your own post.");
      setIsReportModalOpen(false);
      return;
    }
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
        reportedTitle: post.title,
        reportedContent: post.content || "",
        reportedImageUrl: post.imageUrl || null,
        lastReportedAt: serverTimestamp(),
      });
      setIsReportModalOpen(false);
    } catch (err) {
      console.error("Error reporting post:", err);
    }
  };

  const handleReportSubmit1 = async (reason) => {
    if (!currentUser || !post || !reportingTarget || !reason) return;
    try {
      const userDocSnap = await getDoc(doc(db, "users", currentUser.uid));
      if (!userDocSnap.exists() || !userDocSnap.data().joinedCommunitiesIDs?.includes(post.communityId)) {
        alert("You must join this community to report content or members.");
        return;
      }
      if (currentUser.uid === reportingTarget.authorId) {
        alert("You cannot report yourself.");
        return;
      }
      const reportData = { reason, reportedAt: serverTimestamp() };
      if (reportingTarget.type === "comment") {
        const commentRef = doc(db, "comments", reportingTarget.id);
        const commentSnap = await getDoc(commentRef);
        if (commentSnap.exists() && commentSnap.data().reports?.[currentUser.uid]) {
          alert("You have already reported this comment.");
          return;
        }
        const commentContent = commentSnap.data()?.content || "[content not found]";
        await updateDoc(commentRef, {
          isReported: true,
          reportCount: increment(1),
          [`reports.${currentUser.uid}`]: reportData,
          reportedComment: commentContent,
        });
        alert("Comment reported successfully.");
      }
      if (reportingTarget.type === "user") {
        const membersRef = collection(db, "communityMembers");
        const q = query(
          membersRef,
          where("userId", "==", reportingTarget.authorId),
          where("communityId", "==", post.communityId)
        );
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const memberDocRef = querySnapshot.docs[0].ref;
          const memberSnap = await getDoc(memberDocRef);
          if (memberSnap.exists() && memberSnap.data().reports?.[currentUser.uid]) {
            alert("You have already reported this user in this community.");
            return;
          }
          await updateDoc(memberDocRef, {
            isReported: true,
            reportCount: increment(1),
            [`reports.${currentUser.uid}`]: reportData,
            reason,
          });
          const commentRef = doc(db, "comments", reportingTarget.commentId);
          await updateDoc(commentRef, {
            [`authorReports.${currentUser.uid}`]: true,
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
      setIsReportModalOpen1(false);
      setReportingTarget(null);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "Just now";
    try {
      return timestamp.toDate().toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "Just now";
    }
  };

  const handleImageClick = () => setIsImageViewerOpen(true);

  if (isLoading)
    return (
      <div className="flex justify-center items-center min-h-screen text-white">
        Loading post...
      </div>
    );

  if (!post)
    return (
      <div className="flex justify-center items-center min-h-screen text-red-400">
        Post not found.
      </div>
    );
  

  const hasReported = post.reports?.[currentUser?.uid] || false;
  const isAuthor = currentUser?.uid === post?.authorId;
  //const canDelete = isAuthor || isModerator;

  return (
    <div className="w-full">
      <div className="max-w-2xl mx-auto mb-4">
        <button
          onClick={handleGoBackToCommunity}
          className="flex items-center gap-2 text-purple-400 hover:text-purple-300"
        >
          <ArrowLeft size={20} /> Back to r/
          {post.communityName || post.communityId}
        </button>
      </div>

      <div className="max-w-2xl mx-auto">
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg border border-white/10 p-6 mb-6">
          <p className="text-xs text-gray-400 mb-2">
            Posted by u/{post.authorName || "..."} • {formatTime(post.createdAt)}
          </p>
          <h1 className="text-2xl font-bold text-gray-100 mb-4">
            {post.title}
          </h1>
          {post.imageUrl && (
            <div
              className="my-4 rounded-lg overflow-hidden max-h-[30rem] cursor-pointer"
              onClick={handleImageClick}
            >
              <img
                src={post.imageUrl}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {post.content && (
            <p className="text-gray-300 whitespace-pre-wrap">{post.content}</p>
          )}
          <div className="flex items-center gap-4 text-gray-400 mt-4">
            <div className="flex items-center gap-1 bg-gray-700/50 px-3 py-1 rounded-full">
              <button
                onClick={() => handleVote(1)}
                className={`p-1 rounded-full ${
                  userVote === 1 ? "text-green-500" : "hover:text-green-500"
                }`}
              >
                <ArrowBigUpIcon />
              </button>

              <span className="font-bold text-xs text-gray-200">
                {post.votes || 0}
              </span>

              <button
                onClick={() => handleVote(-1)}
                className={`p-1 rounded-full ${
                  userVote === -1 ? "text-red-500" : "hover:text-red-500"
                }`}
              >
                <ArrowBigDownIcon />
              </button>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <MessageSquareIcon />
              <span>{post.commentsCount || 0} Comments</span>
            </div>
            {isAuthor && (
              <button
                onClick={() => navigate(`/app/edit-post/${post.id}`)}
                className="flex items-center gap-2 text-sm text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!isJoined} // Disable if not joined
                title={!isJoined ? "Join community to edit" : "Edit Post"}
              >
                <FilePenLine size={18} />
                <span className="font-medium">Edit</span>
              </button>
            )}
                {/* --- UPDATED Delete Button --- */}
            {isJoined && (isAuthor || currentUserPermissions?.canDeletePosts) && (
              <button
                onClick={handleDelete}
                className="flex items-center gap-1 text-gray-400 hover:text-red-400"
              >
                <TrashIcon size={18} />
                <span className="text-sm font-medium">Delete</span>
              </button>
              )}
            
            
            {/* --- END Delete Button --- */}
            {!isAuthor && (
              <button
                onClick={() => setIsReportModalOpen(true)}
                className={`flex items-center gap-2 text-sm ${
                  hasReported ? "text-red-500" : "text-gray-400  hover:text-white"
                }disabled:opacity-50 disabled:cursor-not-allowed`}
                disabled={hasReported || !currentUser || !isJoined} // Add !isJoined
                title={!isJoined ? "Join community to report" : (hasReported ? "Reported" : "Report")}
              >
                <Flag size={18} />
                <span className="font-medium">
                  {hasReported ? "Reported" : "Report"}
                </span>
              </button>
            )}
            
           </div>
        </div>

        <CommentSection
          postId={post.id}
          communityId={post.communityId}
          onReportRequest={openReportModal1}
          currentUserPermissions={currentUserPermissions} // <-- PASS PROP
        isJoined={isJoined}
        />
      </div>
      <ImageViewer
        imageUrl={post.imageUrl}
        isOpen={isImageViewerOpen}
        onClose={() => setIsImageViewerOpen(false)}
      />
      <ReportModal1
        isOpen={isReportModalOpen1}
        onClose={() => setIsReportModalOpen1(false)}
        onSubmit={handleReportSubmit1}
        targetType={reportingTarget?.type}
      />
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        post={post}
        currentUser={currentUser}
        onReportSubmit={handleReportSubmit}
      />
      {/* --- ADD THIS BLOCK FOR DELETE CONFIRMATION --- */}
      {isDeleteToastOpen && (
        <Toast
          message="Are you sure you want to delete this post?"
          type="error" // This will use your custom gray/red border bg
          mode="confirm"
          onConfirm={confirmDeletePost}
          onCancel={cancelDeletePost}
          confirmText="Delete"
          cancelText="Cancel"
        />
      )}
      {/* --- END ADD BLOCK --- */}
      
      {/* Toast for reporting (from previous steps) */}
      {toast.isOpen && (
        <Toast
          message={toast.message}
          type={toast.type}
          mode="notify"
          cancelText="OK"
          onCancel={() => setToast({ isOpen: false, message: '', type: 'info' })}
        />
      )}
    </div>
  );
}