import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { doc, updateDoc, increment, deleteField, serverTimestamp } from "firebase/firestore";
import { ArrowBigUpIcon, ArrowBigDownIcon, MessageSquareIcon, TrashIcon, ShareIcon } from "../icons/index.jsx";

import ImageViewer from "./ImageViewer";
import { Flag, FilePenLine } from "lucide-react";

// NEW: Accept isModerator prop
export default function PostCard({ post, onReportClick, onDeleteClick, moderatorPermissions, isJoined }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const userVote = post.voters?.[currentUser?.uid] || 0;
  const [localVote, setLocalVote] = useState(userVote);
  const [localVotesCount, setLocalVotesCount] = useState(post.votes || 0);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  
  const hasReported = post.reports?.[currentUser?.uid] || false;
  
  const isAuthor = currentUser?.uid === post.authorId;

  const formatTime = (timestamp) => {
    if (!timestamp) return "Just now";
    try {
      const date = timestamp.toDate();
      return date.toLocaleDateString("en-US", {
        year: "numeric", month: "long", day: "numeric",
      });
    } catch { return "Just now"; }
  };

  const handleEdit = (e) => {
    e.stopPropagation();
    navigate(`/app/edit-post/${post.id}`);
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    onDeleteClick(post.id); 
  };

  const handleVote = async (voteValue) => {
    if (!currentUser) return;
    const postRef = doc(db, "posts", post.id);
    let change = 0;
    if (localVote === voteValue) {
      change = -voteValue;
      setLocalVote(0);
      setLocalVotesCount(prev => prev - voteValue);
      await updateDoc(postRef, {
        votes: increment(-voteValue),
        [`voters.${currentUser.uid}`]: deleteField(),
      });
      return;
    }
    change = localVote !== 0 ? 2 * voteValue : voteValue;
    setLocalVote(voteValue);
    setLocalVotesCount(prev => prev + change);
    await updateDoc(postRef, {
      votes: increment(change),
      [`voters.${currentUser.uid}`]: voteValue,
    });
  };

  const handleOpenPost = () => navigate(`/app/post/${post.id}`);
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
          by u/{post.authorName || '...'} • {formatTime(post.createdAt)}
          {isAuthor && (
            <button 
              onClick={handleEdit} 
              className=" text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Edit Post"
              disabled={!isJoined} // <-- ADD THIS
              title={!isJoined ? "Join community to edit" : "Edit Post"} // <-- Add helpful title
            > <span><FilePenLine size={16} /> </span>
            </button>
          )} 
        </p> 

        <h3 className="text-lg font-bold mb-2 text-gray-100">{post.title}</h3>

        {post.imageUrl && (
          <div className="my-2 rounded-lg overflow-hidden max-h-96" onClick={handleImageClick}>
            <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover"/>
          </div>
        )}

        <p className="text-gray-300 text-sm leading-relaxed mb-3 line-clamp-4">{post.content}</p>

        <div className="flex items-center gap-4 text-gray-400" onClick={(e) => e.stopPropagation()}>
          {/* Voting */}
          <div className="flex items-center gap-1 bg-gray-700/50 px-2 py-1 rounded-full">
            <button onClick={() => handleVote(1)} className={`p-1 rounded-full ${localVote === 1 ? "text-green-500" : "hover:text-green-500"}`}><ArrowBigUpIcon /></button>
            <span className="font-bold text-xs text-gray-200">{localVotesCount}</span>
            <button onClick={() => handleVote(-1)} className={`p-1 rounded-full ${localVote === -1 ? "text-red-500" : "hover:text-red-500"}`}><ArrowBigDownIcon /></button>
          </div>

          {/* Comments */}
          <button onClick={handleOpenPost} className="flex items-center gap-2  text-gray-400 hover:text-white">
            <MessageSquareIcon />
            <span className="text-sm font-medium">{post.commentsCount || 0} Comments</span>
          </button>

          {/* Share */}
         {/* <button className="flex items-center gap-2  text-gray-400 hover:text-white">
            <ShareIcon />
            <span className="text-sm font-medium">Share</span>
          </button>
*/}
          {/* NEW: Show delete button if user is author OR moderator */}
          {isJoined && (isAuthor || moderatorPermissions?.canDeletePosts) && (
            <button onClick={handleDelete} className="flex items-center gap-1 text-gray-400 hover:text-red-400" title="Delete Post">
              <span > <TrashIcon size={18} /> </span> 
              <span className="text-sm font-medium">Delete</span>
            </button>
          )}
          
          {/* Report Button */}
          {!isAuthor && (
            <button 
              onClick={() => onReportClick(post)} 
              // Add !isJoined to disabled check
              disabled={!isJoined || hasReported || !currentUser} 
              className={`flex items-center gap-2 px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50 ${hasReported ? "text-red-500" : "text-gray-400 hover:text-white"}`} // Cleaned up classes
              // Add helpful title
              title={!isJoined ? "Join community to report" : (hasReported ? "Reported" : "Report")}
            >
              <Flag size={18}  />
              <span className="text-sm font-medium">
                {hasReported ? 'Reported' : 'Report'}
              </span>
            </button>
          )}
        </div>
      </div>

      <ImageViewer imageUrl={post.imageUrl} alt={post.title} isOpen={isImageViewerOpen} onClose={() => setIsImageViewerOpen(false)} />
    </div>
  );
}