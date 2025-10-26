//CommentSection:
import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import {
  Flag
} from "lucide-react";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  addDoc,
  updateDoc,
  doc,
  increment,
  arrayUnion,
  arrayRemove,
  getDoc,
} from "firebase/firestore";
import CommentCard from "./CommentCard";
import CommentForm from "./CommentForm";
import Toast from "./Toast.jsx"; // <-- 1. IMPORT TOAST
export default function CommentSection({ postId,communityId,  onReportRequest, currentUserPermissions, isJoined }) {
  const { currentUser } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("best"); // best, new, old, top
  const [collapsedComments, setCollapsedComments] = useState(new Set());
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [isDeleteToastOpen, setIsDeleteToastOpen] = useState(false);
  useEffect(() => {
    if (!postId) {
      setError("No post ID provided");
      setLoading(false);
      return;
    }

    const commentsRef = collection(db, "comments");
    const q = query(
      commentsRef,
      where("postId", "==", postId),
      where("isDeleted", "==", false),
      orderBy("createdAt", "asc")
    );

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        const commentsData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        // Build tree and attach profile pictures dynamically
        const tree = buildCommentTree(commentsData);
        const treeWithPhotos = await attachProfilePictures(tree);
        setComments(treeWithPhotos);
        setLoading(false);
      },
      (err) => {
        console.error("Firestore snapshot error:", err);
        setError(`Failed to load comments: ${err.message || err}`);
        setComments([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [postId]);

  // -----------------------------
  // Build comment tree
  // -----------------------------
  const buildCommentTree = (comments) => {
    const commentMap = new Map();
    const rootComments = [];

    comments.forEach((comment) => {
      commentMap.set(comment.id, { ...comment, replies: [] });
    });

    comments.forEach((comment) => {
      const commentWithReplies = commentMap.get(comment.id);
      if (comment.parentId) {
        const parent = commentMap.get(comment.parentId);
        if (parent) parent.replies.push(commentWithReplies);
      } else {
        rootComments.push(commentWithReplies);
      }
    });

    return rootComments;
  };

  // -----------------------------
  // Attach profile pictures dynamically
  // -----------------------------
  const attachProfilePictures = async (commentTree) => {
    const authorIds = new Set();
    const collectIds = (comments) => {
      comments.forEach((c) => {
        authorIds.add(c.authorId);
        if (c.replies && c.replies.length > 0) collectIds(c.replies);
      });
    };

    collectIds(commentTree);

    const profiles = {};
    await Promise.all(
      Array.from(authorIds).map(async (uid) => {
        const userDoc = await getDoc(doc(db, "users", uid));
        if (userDoc.exists()) profiles[uid] = userDoc.data().profilePictureUrl || null;
      })
    );

    const attachPhotos = (comments) =>
      comments.map((c) => ({
        ...c,
        authorPhoto: profiles[c.authorId] || null,
        replies: c.replies ? attachPhotos(c.replies) : [],
      }));

    return attachPhotos(commentTree);
  };

  // -----------------------------
  // Sorting
  // -----------------------------
  const sortComments = (comments, sortType) => {
    const sorted = [...comments];

    switch (sortType) {
      case "new":
        return sorted.sort(
          (a, b) => new Date(b.createdAt?.toDate()) - new Date(a.createdAt?.toDate())
        );
      case "old":
        return sorted.sort(
          (a, b) => new Date(a.createdAt?.toDate()) - new Date(b.createdAt?.toDate())
        );
      case "top":
        return sorted.sort(
          (a, b) =>
            (b.upvotes || 0) - (b.downvotes || 0) -
            ((a.upvotes || 0) - (a.downvotes || 0))
        );
      case "best":
      default:
        return sorted.sort((a, b) => {
          const aScore = (a.upvotes || 0) - (a.downvotes || 0);
          const bScore = (b.upvotes || 0) - (b.downvotes || 0);
          const aTotal = (a.upvotes || 0) + (a.downvotes || 0);
          const bTotal = (b.upvotes || 0) + (b.downvotes || 0);

          if (Math.abs(aScore - bScore) < 2) return bTotal - aTotal;
          return bScore - aScore;
        });
    }
  };

  // -----------------------------
  // Create, edit, delete, vote
  // -----------------------------
  const handleCreateComment = async (content, parentId = null) => {
    if (!currentUser || !content.trim()) return;

    try {
      const commentData = {
        postId,
        parentId,
        communityId, 
        authorId: currentUser.uid,
        authorName: currentUser.displayName || "Anonymous",
        content: content.trim(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        upvotes: 0,
        downvotes: 0,
        upvoters: [],
        downvoters: [],
        isEdited: false,
        isDeleted: false,
         isReported: false,
         reportCount: 0,
        replyCount: 0,
        depth: parentId ? 1 : 0,
      };

      await addDoc(collection(db, "comments"), commentData);
      await updateDoc(doc(db, "posts", postId), {
        commentsCount: increment(1),
        lastCommentAt: serverTimestamp(),
      });

      if (parentId) {
        await updateDoc(doc(db, "comments", parentId), {
          replyCount: increment(1),
        });
      }
    } catch (err) {
      console.error("Error creating comment:", err);
      setError("Failed to add comment.");
    }
  };
const requestDelete = (commentId) => {
    setCommentToDelete(commentId);
    setIsDeleteToastOpen(true);
  };
  const confirmDelete = async () => {
    if (!commentToDelete) return; // Safety check

    try {
      // This is your old logic from handleDelete
      await updateDoc(doc(db, "comments", commentToDelete), {
        isDeleted: true,
        deletedAt: serverTimestamp(),
        content: "[deleted]",
      });

      await updateDoc(doc(db, "posts", postId), {
        commentsCount: increment(-1),
      });
      // onSnapshot will handle the UI update automatically
    } catch (err) {
      console.error("Error deleting comment:", err);
      setError("Failed to delete comment.");
    } finally {
      // 3. Clean up and close the toast
      setCommentToDelete(null);
      setIsDeleteToastOpen(false);
    }
  };

  // 3. This new function runs when the user clicks "Cancel"
  const cancelDelete = () => {
    setCommentToDelete(null);
    setIsDeleteToastOpen(false);
  };

  const handleEdit = async (commentId, newContent) => {
    try {
      await updateDoc(doc(db, "comments", commentId), {
        content: newContent,
        updatedAt: serverTimestamp(),
        isEdited: true,
      });
    } catch (err) {
      console.error("Error editing comment:", err);
      setError("Failed to edit comment.");
    }
  };

  const handleVote = async (commentId, voteType) => {
    if (!currentUser) return;

    try {
      const commentRef = doc(db, "comments", commentId);
      const comment = comments
        .flatMap((c) => [c, ...(c.replies || [])])
        .find((c) => c.id === commentId);

      if (!comment) return;

      const currentVote = comment.upvoters?.includes(currentUser.uid)
        ? 1
        : comment.downvoters?.includes(currentUser.uid)
          ? -1
          : 0;

      let updates = {};

      if (currentVote === 0) {
        updates =
          voteType === "up"
            ? { upvotes: increment(1), upvoters: arrayUnion(currentUser.uid) }
            : { downvotes: increment(1), downvoters: arrayUnion(currentUser.uid) };
      } else if (currentVote === 1 && voteType === "up") {
        updates = { upvotes: increment(-1), upvoters: arrayRemove(currentUser.uid) };
      } else if (currentVote === -1 && voteType === "down") {
        updates = { downvotes: increment(-1), downvoters: arrayRemove(currentUser.uid) };
      } else if (currentVote === 1 && voteType === "down") {
        updates = {
          upvotes: increment(-1),
          downvotes: increment(1),
          upvoters: arrayRemove(currentUser.uid),
          downvoters: arrayUnion(currentUser.uid),
        };
      } else if (currentVote === -1 && voteType === "up") {
        updates = {
          upvotes: increment(1),
          downvotes: increment(-1),
          upvoters: arrayUnion(currentUser.uid),
          downvoters: arrayRemove(currentUser.uid),
        };
      }

      if (Object.keys(updates).length > 0) {
        await updateDoc(commentRef, updates);
      }
    } catch (err) {
      console.error("Error voting on comment:", err);
      setError("Failed to vote on comment.");
    }
  };

  const handleToggleCollapse = (commentId) => {
    const newCollapsed = new Set(collapsedComments);
    if (newCollapsed.has(commentId)) newCollapsed.delete(commentId);
    else newCollapsed.add(commentId);
    setCollapsedComments(newCollapsed);
  };

  const renderComments = (comments, depth = 0) =>
    comments.map((comment) => (
      <div key={comment.id}>
        <CommentCard
          comment={comment}
          onReply={(parentId, content) => handleCreateComment(content, parentId)}
          onDelete={requestDelete}
          onEdit={(commentId, newContent) => handleEdit(commentId, newContent)}
          onVote={(commentId, voteType) => handleVote(commentId, voteType)}
          onReportRequest={onReportRequest}
          depth={depth}
          isCollapsed={collapsedComments.has(comment.id)}
          onToggleCollapse={() => handleToggleCollapse(comment.id)}
          isJoined={isJoined} // <-- PASS PROP DOWN
          currentUserPermissions={currentUserPermissions} // <-- PASS PROP DOWN
        />
        {comment.replies &&
          comment.replies.length > 0 &&
          !collapsedComments.has(comment.id) && (
            <div className="ml-4">{renderComments(comment.replies, depth + 1)}</div>
          )}
      </div>
    ));

  const sortedComments = sortComments(comments, sortBy);

  return (
    <div className="bg-slate-900/40 rounded-lg border border-white/10 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-white">
          Comments ({sortedComments.length})
        </h2>

        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-gray-800 border border-gray-600 rounded px-3 py-1 text-sm text-white focus:outline-none focus:border-purple-500"
          >
            <option value="best">Best</option>
            <option value="new">New</option>
            <option value="old">Old</option>
            <option value="top">Top</option>
          </select>
        </div>
      </div>

      <CommentForm onSubmit={(content) => handleCreateComment(content)}  isJoined={isJoined} />

      {loading && (
        <div className="mt-4 space-y-4 animate-pulse">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex items-start gap-3">
              <div className="w-8 h-8 bg-slate-700/50 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-slate-700/50 rounded w-24 mb-2"></div>
                <div className="space-y-1">
                  <div className="h-4 bg-slate-700/50 rounded w-full"></div>
                  <div className="h-4 bg-slate-700/50 rounded w-5/6"></div>
                </div>
                <div className="flex items-center gap-4 mt-2">
                  <div className="h-4 bg-slate-700/50 rounded w-8"></div>
                  <div className="h-4 bg-slate-700/50 rounded w-12"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {error && <p className="text-red-500 mt-2">{error}</p>}

      {!loading && sortedComments.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-400 mb-2">No comments yet</p>
          <p className="text-sm text-gray-500">Be the first to share your thoughts!</p>
        </div>
      )}

      <div className="space-y-4 mt-4">{renderComments(sortedComments)}</div>
       {isDeleteToastOpen && (
        <Toast
          message="Are you sure you want to delete this comment?"
          type="error"
          mode="confirm"
          onConfirm={confirmDelete}
          onCancel={cancelDelete}
          confirmText="Delete"
          cancelText="Cancel"
        />
      )}
    </div>
  );
}