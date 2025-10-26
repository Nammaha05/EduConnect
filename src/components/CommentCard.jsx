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
import { Flag } from "lucide-react";
import CommentForm from './CommentForm';

export default function CommentCard({
  isJoined,
  comment,
  onReply,
  onEdit,
  onDelete,
  onVote,
  onReportRequest,
  depth = 0,
  isCollapsed = false,
  onToggleCollapse,
  currentUserPermissions // <-- ACCEPT PROP
  
}) {
  const { currentUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [showReplyForm, setShowReplyForm] = useState(false);
  //const [showReportMenu, setShowReportMenu] = useState(false);
 // const reportMenuRef = useRef(null);

  const userVote = comment.upvoters?.includes(currentUser?.uid) ? 1
    : comment.downvoters?.includes(currentUser?.uid) ? -1 : 0;

  // Create two separate variables for each report type
  const hasReportedComment = !!comment.reports?.[currentUser?.uid];
 // const hasReportedAuthor = !!comment.authorReports?.[currentUser?.uid];
/*
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (reportMenuRef.current && !reportMenuRef.current.contains(event.target)) {
        setShowReportMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
*/
  // ... (all other handler functions like formatTime, handleVote, etc. remain the same)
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

      return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    } catch {
      return "Just now";
    }
  };

  const handleVote = async (voteType) => { if (!currentUser || !onVote) return; await onVote(comment.id, voteType); };
  const handleEdit = async () => { if (!onEdit) return; if (editContent.trim() && editContent !== comment.content) { await onEdit(comment.id, editContent.trim()); } setIsEditing(false); };
  const handleDelete = async () => { if (!onDelete) return; if (window.confirm('Are you sure you want to delete this comment?')) { await onDelete(comment.id); } };
  const handleReply = (replyContent) => { if (!onReply) return; onReply(comment.id, replyContent); setShowReplyForm(false); };
const isAuthor = currentUser && currentUser.uid === comment.authorId;
const handleReportComment = () => {
    // Check for all conditions before firing
    if (hasReportedComment || !currentUser || !isJoined) return;
      // Call the onReportRequest prop with only the comment info
    onReportRequest({
      type: 'comment',
      id: comment.id,
      authorId: comment.authorId
    }); };
//const isAuthor = currentUser && currentUser.uid === comment.authorId;
  const canEditComment = isAuthor && isJoined; // Must be author AND joined
  const canDeleteComment = isJoined && (isAuthor || currentUserPermissions?.canDeleteComments);
  // --- END UPDATE --- // Only author can edit
 // const canModify = currentUser && currentUser.uid === comment.authorId;
  const netVotes = (comment.upvotes || 0) - (comment.downvotes || 0);
  const indentStyle = { marginLeft: Math.min(depth, 6) * 20 };

  return (
    <div className="mb-4 flex" style={indentStyle}>
      <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 mt-1">
        {comment.authorPhoto ? (
          <img src={comment.authorPhoto} alt={comment.authorName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-8 h-8 bg-purple-600 flex items-center justify-center text-white text-sm font-semibold">
            {comment.authorName?.charAt(0)?.toUpperCase() || "U"}
          </div>
        )}
      </div>

      <div className="flex-1 ml-3">
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
          {comment.replyCount > 0 && (<button onClick={onToggleCollapse} className="hover:text-white"><i className={`fas fa-chevron-${isCollapsed ? 'right' : 'down'}`} /></button>)}
          <span className="font-semibold text-gray-300">u/{comment.authorName}</span>
          <span>•</span>
          <span>{formatTime(comment.createdAt)}</span>
          {comment.isEdited && (<><span>•</span><span className="text-gray-500">edited</span></>)}
        </div>

        {!isCollapsed && (
          <>
            {/* ... (Editing form and comment body) ... */}
            {isEditing ? (
              <div className="mb-2">
                <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className="w-full p-2 bg-gray-800/50 border border-gray-600 rounded text-white" rows="3" />
                <div className="flex gap-2 mt-1">
                  <button onClick={handleEdit} className="px-2 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700">Save</button>
                  <button onClick={() => { setIsEditing(false); setEditContent(comment.content); }} className="px-2 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700">Cancel</button>
                </div>
              </div>
            ) : (
              <div className="text-gray-200 mb-2 whitespace-pre-wrap">{comment.isDeleted ? <span className="text-gray-500 italic">[deleted]</span> : comment.content}</div>
            )}
            
            {!comment.isDeleted && (
              <div className="flex items-center gap-4 text-sm">
                {/* ... (Voting and Reply buttons) ... */}
                <div className="flex items-center gap-1"><button onClick={() => handleVote('up')} className={`p-1 rounded ${userVote === 1 ? "text-green-500" : "text-gray-400 hover:text-green-500"}`}><ArrowBigUpIcon /></button><span className={`text-xs font-medium ${netVotes > 0 ? "text-green-500" : netVotes < 0 ? "text-red-500" : "text-gray-400"}`}>{netVotes}</span><button onClick={() => handleVote('down')} className={`p-1 rounded ${userVote === -1 ? "text-red-500" : "text-gray-400 hover:text-red-500"}`}><ArrowBigDownIcon /></button></div>
                <button onClick={() => setShowReplyForm(!showReplyForm)} className="flex items-center gap-1 text-gray-400 hover:text-white"><MessageSquareIcon /><span>Reply</span></button>

              {/* Edit Button */}
                {canEditComment && (
                    <button onClick={() => setIsEditing(true)} className="flex items-center gap-1 text-gray-400 hover:text-white"><EditIcon /><span>Edit</span></button>
                )}

                {/* Delete Button */}
                {canDeleteComment && (
                    <button onClick={handleDelete} className="flex items-center gap-1 text-gray-400 hover:text-red-400"><TrashIcon /><span>Delete</span></button>
                )}
                
                {/* Report Button (Now a single button) */}
                {!isAuthor && currentUser && isJoined && (
                    <button
                      onClick={handleReportComment} // Use new handler
                      disabled={hasReportedComment} // Disable if already reported
                      className={`flex items-center gap-1 text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed ${
                        hasReportedComment ? 'text-red-500 hover:text-red-500' : ''
                      }`}
                      title={hasReportedComment ? "Comment Reported" : "Report Comment"}
                    >
                      <Flag size={16} />
                      <span>{hasReportedComment ? 'Reported' : 'Report'}</span>
                    </button>
                )}
                {/* --- END UPDATED ACTION BUTTONS --- */}  
              </div>
            )}
            {showReplyForm && <div className="mt-2"><CommentForm onSubmit={handleReply} onCancel={() => setShowReplyForm(false)} placeholder={`Reply to u/${comment.authorName}...`} submitText="Reply" /></div>}
          </>
        )}
      </div>
    </div>
  );
}