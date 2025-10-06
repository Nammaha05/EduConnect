// src/pages/PostPage.jsx

import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  doc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  increment,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import {
  ArrowBigUpIcon,
  ArrowBigDownIcon,
  MessageSquareIcon,
} from "../icons/index.jsx";
import ImageViewer from "../components/ImageViewer";
import CommentSection from "../components/CommentSection";

/**
 * PostPage
 * - Displays a single post in full view.
 * - Includes working voting system (like/dislike).
 * - Shows community info in the right sidebar.
 */
export default function PostPage() {
  const { postId } = useParams(); // Get postId from route
  const { currentUser } = useAuth();

  // --- State ---
  const [post, setPost] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userVote, setUserVote] = useState(null); // "up", "down", or null
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false); // Image viewer state

  // --- Fetch Post Data ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);

        // Fetch Post
        const postRef = doc(db, "posts", postId);
        const postSnap = await getDoc(postRef);
        if (postSnap.exists()) {
          const postData = { id: postSnap.id, ...postSnap.data() };
          
          // Fetch community name if not already present
          if (!postData.communityName && postData.communityId) {
            const communityRef = doc(db, "communities", postData.communityId);
            const communitySnap = await getDoc(communityRef);
            if (communitySnap.exists()) {
              postData.communityName = communitySnap.data().communityName;
            }
          }
          
          setPost(postData);

          // If user has voted, check vote status
          if (currentUser) {
            const upvoters = postData.upvoters || [];
            const downvoters = postData.downvoters || [];
            if (upvoters.includes(currentUser.uid)) setUserVote("up");
            else if (downvoters.includes(currentUser.uid)) setUserVote("down");
          }
        }
      } catch (err) {
        console.error("Error fetching post:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [postId, currentUser]);


  // --- Voting Logic ---
  const handleVote = async (voteType) => {
    if (!currentUser || !post) return;
    const postRef = doc(db, "posts", post.id);

    try {
      let newVote = null;
      let voteChange = 0;

      if (userVote === voteType) {
        // Remove vote
        newVote = null;
        voteChange = voteType === "up" ? -1 : 1;

        await updateDoc(postRef, {
          upvotes: increment(voteChange),
          upvoters:
            voteType === "up"
              ? arrayRemove(currentUser.uid)
              : arrayUnion(currentUser.uid),
          downvoters:
            voteType === "down"
              ? arrayRemove(currentUser.uid)
              : arrayUnion(currentUser.uid),
        });
      } else {
        // Cast new vote
        newVote = voteType;
        if (voteType === "up") {
          voteChange = userVote === "down" ? 2 : 1; // Switching from down to up
          await updateDoc(postRef, {
            upvotes: increment(voteChange),
            upvoters: arrayUnion(currentUser.uid),
            downvoters: arrayRemove(currentUser.uid),
          });
        } else if (voteType === "down") {
          voteChange = userVote === "up" ? -2 : -1; // Switching from up to down
          await updateDoc(postRef, {
            upvotes: increment(voteChange),
            downvoters: arrayUnion(currentUser.uid),
            upvoters: arrayRemove(currentUser.uid),
          });
        }
      }

      // Update local state
      setPost((prev) => ({
        ...prev,
        upvotes: (prev.upvotes || 0) + voteChange,
      }));
      setUserVote(newVote);
    } catch (err) {
      console.error("Error voting:", err);
    }
  };

  // --- Format Firestore Timestamp ---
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

  // --- Handle image click to open full screen ---
  const handleImageClick = () => {
    setIsImageViewerOpen(true);
  };

  // --- Loading State ---
  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen text-white">
        Loading post...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex justify-center items-center min-h-screen text-red-400">
        Post not found.
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* --- Main Post Content --- */}
      <div className="max-w-2xl mx-auto">
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg border border-white/10 p-6 mb-6">
          {/* Post Header */}
          <p className="text-xs text-gray-400 mb-2">
            Posted in{" "}
            <a href={`/app/community/${post.communityId}`} className="font-semibold text-purple-400">
              r/{post.communityName || post.communityId}
            </a>{" "}
            by u/{post.authorName || post.authorId?.slice(0, 8)} •{" "}
            {formatTime(post.createdAt)}
          </p>

          {/* Title */}
          <h1 className="text-2xl font-bold text-gray-100 mb-4">{post.title}</h1>

          {/* Image */}
          {post.imageUrl && (
            <div className="my-4 rounded-lg overflow-hidden max-h-[30rem] cursor-pointer" onClick={handleImageClick}>
              <img
                src={post.imageUrl}
                alt={post.title}
                className="w-full h-full object-cover hover:opacity-90 transition-opacity"
              />
            </div>
          )}

          {/* Content */}
          {post.content && (
            <p className="text-gray-300 text-base leading-relaxed mb-4">
              {post.content}
            </p>
          )}

          {/* Voting + Comments */}
          <div className="flex items-center gap-4 text-gray-400 mt-4">
            {/* Voting */}
            <div className="flex items-center gap-1 bg-gray-700/50 px-3 py-1 rounded-full">
              <button
                onClick={() => handleVote("up")}
                className={`p-1 rounded-full hover:bg-gray-600 transition-colors ${
                  userVote === "up"
                    ? "text-green-500"
                    : "text-gray-400 hover:text-green-500"
                }`}
              >
                <ArrowBigUpIcon />
              </button>
              <span className="font-bold text-xs text-gray-200">
                {post.upvotes || 0}
              </span>
              <button
                onClick={() => handleVote("down")}
                className={`p-1 rounded-full hover:bg-gray-600 transition-colors ${
                  userVote === "down"
                    ? "text-red-500"
                    : "text-gray-400 hover:text-red-500"
                }`}
              >
                <ArrowBigDownIcon />
              </button>
            </div>

            {/* Comments Button */}
            <div className="flex items-center gap-2 text-sm">
              <MessageSquareIcon />
              <span>{post.commentsCount || 0} Comments</span>
            </div>
          </div>
        </div>

        {/* Comment Section */}
        <CommentSection postId={post.id} />
      </div>

      {/* Image Viewer Modal */}
      <ImageViewer
        imageUrl={post.imageUrl}
        alt={post.title}
        isOpen={isImageViewerOpen}
        onClose={() => setIsImageViewerOpen(false)}
      />
    </div>
  );
}
