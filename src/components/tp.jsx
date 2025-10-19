//CommentCard.jsx:
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

import { 
  ArrowBigUpIcon, 
  ArrowBigDownIcon, 
  MessageSquareIcon,
  EditIcon,
  TrashIcon,
  ChevronDownIcon,
  ChevronRightIcon
} from '../icons/index.jsx';
import {
  Flag
 } from "lucide-react"; 
import CommentForm from './CommentForm';

export default function CommentCard({ 
  comment, 
  onReply, 
  onEdit, 
  onDelete, 
  onVote,
   onReportComment, // Add this
  onReportUser,    // Add this
  depth = 0,
  onReportRequest,
  onReport,
  isCollapsed = false,
  onToggleCollapse 
}) {
  const { currentUser } = useAuth();
  
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [showReplyForm, setShowReplyForm] = useState(false);
   // 3. Add state for the report dropdown menu
  const [showReportMenu, setShowReportMenu] = useState(false);
  const reportMenuRef = useRef(null);
  const userVote = comment.upvoters?.includes(currentUser?.uid) ? 1 : 
                   comment.downvoters?.includes(currentUser?.uid) ? -1 : 0;
// 4. Add useEffect to close the dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (reportMenuRef.current && !reportMenuRef.current.contains(event.target)) {
        setShowReportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const formatTime = (timestamp) => {
    if (!timestamp) return "Just now";
    try {
      const date = timestamp.toDate();
      const now = new Date();
      const diffInSeconds = Math.floor((now - date) / 1000);

      if (diffInSeconds < 60) return "Just now";
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
      if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
      if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;

      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "Just now";
    }
  };

  const handleVote = async (voteType) => {
    if (!currentUser || !onVote) return;
    await onVote(comment.id, voteType);
  };

  const handleEdit = async () => {
    if (!onEdit) return;
    if (editContent.trim() && editContent !== comment.content) {
      await onEdit(comment.id, editContent.trim());
    }
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    if (window.confirm('Are you sure you want to delete this comment?')) {
      await onDelete(comment.id);
    }
  };

  const handleReply = (replyContent) => {
    if (!onReply) return;
    onReply(comment.id, replyContent);
    setShowReplyForm(false);
  };
  //new hander
  /*const handleReport = (reportType) => {
    if (!onReport) return;
    onReport(comment.id, comment.authorId, reportType);
    setShowReportDropdown(false); // Close dropdown after selection
  };*/
  const canModify = currentUser && currentUser.uid === comment.authorId;
  // 👇 NEW VARIABLE: canReport is true if currentUser exists and is NOT the author
 // const canReport = currentUser && currentUser.uid !== comment.authorId; 
  const netVotes = (comment.upvotes || 0) - (comment.downvotes || 0);

  const maxDepth = 6;
  const actualDepth = Math.min(depth, maxDepth);
  const indentStyle = { marginLeft: actualDepth * 20 }; // px for indentation

  return (
    <div className="mb-4 flex" style={indentStyle}>
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mt-1">
        {comment.authorPhoto ? (
          <img
            src={comment.authorPhoto}
            alt={comment.authorName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-8 h-8 bg-purple-600 flex items-center justify-center text-white text-sm font-semibold">
            {comment.authorName?.charAt(0)?.toUpperCase() || "U"}
          </div>
        )}
      </div>

      {/* Comment Content */}
      <div className="flex-1 ml-3">
        {/* Header */}
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
          {comment.replyCount > 0 && (
            <button onClick={onToggleCollapse} className="hover:text-white transition-colors">
              {isCollapsed ? <ChevronRightIcon /> : <ChevronDownIcon />}
            </button>
          )}
          <span className="font-semibold text-gray-300">u/{comment.authorName}</span>
          <span>•</span>
          <span>{formatTime(comment.createdAt)}</span>
          {comment.isEdited && (
            <>
              <span>•</span>
              <span className="text-gray-500">edited</span>
            </>
          )}
        </div>

        {/* Body */}
        {!isCollapsed && (
          <>
            {isEditing ? (
              <div className="mb-2">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full p-2 bg-gray-800/50 border border-gray-600 rounded text-white resize-none focus:outline-none focus:border-purple-500"
                  rows="3"
                  placeholder="Edit your comment..."
                />
                <div className="flex gap-2 mt-1">
                  <button
                    onClick={handleEdit}
                    className="px-2 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700 transition-colors"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => { setIsEditing(false); setEditContent(comment.content); }}
                    className="px-2 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-gray-200 mb-2 whitespace-pre-wrap">
                {comment.isDeleted ? (
                  <span className="text-gray-500 italic">[deleted]</span>
                ) : (
                  comment.content
                )}
              </div>
            )}

            {/* Actions */}
            {!comment.isDeleted && (
              <div className="flex items-center gap-4 text-sm">
                {/* Voting */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleVote('up')}
                    className={`p-1 rounded hover:bg-gray-700 transition-colors ${
                      userVote === 1 ? "text-green-500" : "text-gray-400 hover:text-green-500"
                    }`}
                  >
                    <ArrowBigUpIcon />
                  </button>
                  <span className={`text-xs font-medium px-1 ${
                    netVotes > 0 ? "text-green-500" : netVotes < 0 ? "text-red-500" : "text-gray-400"
                  }`}>{netVotes}</span>
                  <button
                    onClick={() => handleVote('down')}
                    className={`p-1 rounded hover:bg-gray-700 transition-colors ${
                      userVote === -1 ? "text-red-500" : "text-gray-400 hover:text-red-500"
                    }`}
                  >
                    <ArrowBigDownIcon />
                  </button>
                </div>

                {/* Reply */}
                <button
                  onClick={() => setShowReplyForm(!showReplyForm)}
                  className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
                >
                  <MessageSquareIcon />
                  <span>Reply</span>
                </button>

                {/* Edit/Delete */}
                {canModify && (
                  <>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
                    >
                      <EditIcon />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={handleDelete}
                      className="flex items-center gap-1 text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <TrashIcon />
                      <span>Delete</span>
                    </button>
                  </>
                )}
                {/* Report Button & Dropdown */}
             {!canModify && currentUser && ( // Also check if user is logged in
            <div className="relative" ref={reportMenuRef}>
              <button
                onClick={() => setShowReportMenu(!showReportMenu)}
                className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
              >
                <Flag size={16} /> {/* Using Lucide-react Flag */}
                <span>Report</span>
              </button>

              {showReportMenu && (
                <div className="absolute top-full mt-2 w-48 bg-gray-800 border border-gray-700 rounded-md shadow-lg z-10">
                  <button
                    onClick={() => {
                      onReportRequest({ type: 'comment', id: comment.id, authorId: comment.authorId });
                      setShowReportMenu(false);
                    }}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700"
                  >
                    Report comment
                  </button>
                  <button
                    onClick={() => {
                      onReportRequest({ type: 'user', authorId: comment.authorId, commentId: comment.id });
                      setShowReportMenu(false);
                    }}
                    className="block w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700"
                  >
                    Report user
                  </button>
                </div>
              )}
              </div>
            )}
                {/* ☝️ END REPORT BUTTON AND DROPDOWN */}
                
              </div>
            )}

            {/* Reply Form */}
            {showReplyForm && (
              <div className="mt-2">
                <CommentForm
                  onSubmit={handleReply}
                  onCancel={() => setShowReplyForm(false)}
                  placeholder={`Reply to u/${comment.authorName}...`}
                  submitText="Reply"
                />
              </div>
            )}
          </>
        )}

        {/* Collapsed Summary */}
        {isCollapsed && comment.replyCount > 0 && (
          <div className="text-gray-500 text-sm">
            {comment.replyCount} {comment.replyCount === 1 ? 'reply' : 'replies'}
          </div>
        )}
      </div>
    </div>
  );
}