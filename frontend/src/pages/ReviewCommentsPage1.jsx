// src/pages/ReviewCommentsPage.jsx

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { collection, query, where, getDocs, doc, updateDoc,increment } from 'firebase/firestore';
import { db } from '../firebase';
import { ArrowLeft, Trash2 } from 'lucide-react';

const ReviewCommentsPage = () => {
  const { communityId } = useParams();
  const navigate = useNavigate();
  const [reportedComments, setReportedComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchReportedComments = async () => {
      try {
        setLoading(true);
        const commentsRef = collection(db, 'comments');
        
        // This query is now possible because we added communityId to comments
        const q = query(
          commentsRef,
          where('communityId', '==', communityId),
          where('isReported', '==', true),
          where('isDeleted', '==', false)
        );

        const querySnapshot = await getDocs(q);
        const comments = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        // Sort by report count, descending
        comments.sort((a, b) => (b.reportCount || 0) - (a.reportCount || 0));
        setReportedComments(comments);

      } catch (err) {
        console.error("Error fetching reported comments:", err);
        setError("Failed to fetch comments. You may need to create a Firestore index. Check the browser console for a link.");
      } finally {
        setLoading(false);
      }
    };

    fetchReportedComments();
  }, [communityId]);

  const handleDelete = async (commentId, postId) => {
    if (!window.confirm("Are you sure you want to delete this comment? This will remove it from public view.")) return;
    try {
      const commentRef = doc(db, 'comments', commentId);
      await updateDoc(commentRef, { isDeleted: true });
      // Remove the comment from the local state to update the UI instantly
      const postRef = doc(db, 'posts', postId);
    await updateDoc(postRef, {
      commentsCount: increment(-1)
    });
      setReportedComments(prev => prev.filter(c => c.id !== commentId));
    } catch (err) {
      console.error("Error deleting comment:", err);
      alert("Failed to delete comment.");
    }
  };
  
  // A helper to format the timestamp
  const formatTime = (timestamp) => {
    if (!timestamp) return "N/A";
    return timestamp.toDate().toLocaleDateString();
  };

  return (
    <div className="max-w-4xl mx-auto p-4 text-white">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-purple-400 hover:text-purple-300 mb-4">
        <ArrowLeft size={20} /> Back
      </button>
      <h1 className="text-3xl font-bold mb-6">Review Reported Comments</h1>

      {loading && <p>Loading reports...</p>}
      {error && <p className="text-red-400">{error}</p>}

      {!loading && reportedComments.length === 0 && (
        <p className="text-gray-400">There are no reported comments to review in this community.</p>
      )}

      <div className="space-y-4">
        {reportedComments.map(comment => {
          // Safely access the first report's data
          const firstReport = comment.reports && Object.values(comment.reports)[0];
          
          return (
            <div key={comment.id} className="bg-slate-800/50 rounded-lg p-4 border border-white/10">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="text-sm text-gray-400">
                    Comment by <span className="font-semibold text-gray-300">u/{comment.authorName}</span> on post <Link to={`/app/post/${comment.postId}`} className="text-purple-400 hover:underline">view post</Link>
                  </p>
                  <p className="text-xs text-gray-500">
                    {comment.reportCount || 1} report(s) • Reported on: {formatTime(firstReport?.reportedAt)}
                  </p>
                </div>
                <button onClick={() => handleDelete(comment.id, comment.postId)} 
                  className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300">
                  <Trash2 size={16} /> Delete
                </button>
              </div>
              <div className="mt-2 border-t border-gray-700 pt-2">
                <h3 className="font-semibold text-purple-400 mb-1 text-xs">Content at time of report</h3>
                <p className="text-sm text-gray-300 whitespace-pre-wrap p-2 bg-black/20 rounded">{comment.reportedComment}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ReviewCommentsPage;