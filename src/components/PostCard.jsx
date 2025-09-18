import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { doc, updateDoc, increment, deleteField } from "firebase/firestore";
import { ArrowBigUpIcon, ArrowBigDownIcon, MessageSquareIcon, ShareIcon } from "../icons/index.jsx";
import ImageViewer from "./ImageViewer";

export default function PostCard({ post }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Track votes
  const userVote = post.voters?.[currentUser?.uid] || 0;
  const [localVote, setLocalVote] = useState(userVote);
  const [localVotesCount, setLocalVotesCount] = useState(post.votes || 0);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);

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

  // Vote logic
  const handleVote = async (voteValue) => {
    if (!currentUser) return;

    const postRef = doc(db, "posts", post.id);
    let change = 0;

    if (localVote === voteValue) {
      change = -voteValue;
      setLocalVote(0);
      setLocalVotesCount(localVotesCount - voteValue);
      await updateDoc(postRef, {
        votes: increment(-voteValue),
        [`voters.${currentUser.uid}`]: deleteField(),
      });
      return;
    }

    if (localVote !== 0) {
      change = 2 * voteValue;
    } else {
      change = voteValue;
    }

    setLocalVote(voteValue);
    setLocalVotesCount(localVotesCount + change);

    await updateDoc(postRef, {
      votes: increment(change),
      [`voters.${currentUser.uid}`]: voteValue,
    });
  };

  // Navigate to post page
  const handleOpenPost = () => {
    navigate(`/app/post/${post.id}`);
  };

  // Image click
  const handleImageClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsImageViewerOpen(true);
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg mb-4 border border-white/10 transition-all duration-300 hover:border-purple-500/50 flex flex-col gap-3 p-4">
      <div className="flex-grow cursor-pointer" onClick={handleOpenPost}>
        <p className="text-xs text-gray-400 mb-2">
          Posted in{" "}
          <a href={`/app/community/${post.communityId}`} className="font-semibold text-purple-400 hover:underline">
            r/{post.communityName || post.communityId}
          </a>{" "}
          by u/{post.authorName || post.authorId?.slice(0, 8)} • {formatTime(post.createdAt)}
        </p>
        <h3 className="text-lg font-bold mb-2 text-gray-100">{post.title}</h3>

        {post.imageUrl && (
          <div
            className="my-2 rounded-lg overflow-hidden max-h-96 cursor-pointer"
            onClick={handleImageClick}
          >
            <img
              src={post.imageUrl}
              alt={post.title}
              className="w-full h-full object-cover hover:opacity-90 transition-opacity"
            />
          </div>
        )}

        <p className="text-gray-300 text-sm leading-relaxed mb-3">{post.content}</p>

        <div className="flex items-center gap-4 text-gray-400" onClick={(e) => e.stopPropagation()}>
          {/* Voting */}
          <div className="flex items-center gap-1 bg-gray-700/50 px-2 py-1 rounded-full">
            <button
              onClick={() => handleVote(1)}
              className={`p-1 rounded-full hover:bg-gray-600 transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0 ${
                localVote === 1 ? "text-green-500" : "text-gray-400 hover:text-green-500"
              }`}
            >
              <ArrowBigUpIcon />
            </button>
            <span className="font-bold text-xs text-gray-200">{localVotesCount}</span>
            <button
              onClick={() => handleVote(-1)}
              className={`p-1 rounded-full hover:bg-gray-600 transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0 ${
                localVote === -1 ? "text-red-500" : "text-gray-400 hover:text-red-500"
              }`}
            >
              <ArrowBigDownIcon />
            </button>
          </div>

          {/* Comments */}
          <button
            onClick={handleOpenPost}
            className="flex items-center gap-2 hover:bg-gray-700/50 px-3 py-2 rounded-full cursor-pointer transition-colors text-sm font-medium border-none outline-none focus:outline-none ring-0 focus:ring-0"
          >
            <MessageSquareIcon />
            <span>{post.commentsCount || 0} Comments</span>
          </button>

          {/* Share */}
          <button className="flex items-center gap-2 hover:bg-gray-700/50 px-3 py-2 rounded-full cursor-pointer transition-colors text-sm font-medium border-none outline-none focus:outline-none ring-0 focus:ring-0">
            <ShareIcon />
            <span>Share</span>
          </button>
        </div>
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
