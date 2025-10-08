// src/pages/ReviewPostsPage.jsx

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, query, where, orderBy, getDocs, doc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Trash2 } from 'lucide-react';

const ReviewPostsPage = () => {
  const { communityId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [reportedPosts, setReportedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch reported posts
  useEffect(() => {
    const fetchReportedPosts = async () => {
      try {
        setLoading(true);
        const postsRef = collection(db, 'posts');
        const q = query(
          postsRef,
          where('communityId', '==', communityId),
          where('isReported', '==', true),
          where('isDeleted', '==', false), // Only show non-deleted posts
          orderBy('lastReportedAt', 'desc') // Order by our new field
        );

        const querySnapshot = await getDocs(q);
        const posts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setReportedPosts(posts);
      } catch (err) {
        console.error("Error fetching reported posts:", err);
        setError("Failed to fetch posts. You may need to create a Firestore index. Check the browser console for a link.");
      } finally {
        setLoading(false);
      }
    };
    fetchReportedPosts();
  }, [communityId]);

  // Handle deleting a post
  const handleDelete = async (postId) => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;

    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, { isDeleted: true });
       const communityRef = doc(db, 'communities', communityId);
    await updateDoc(communityRef, {
      numPosts: increment(-1)
    });
      // Remove the post from the local state to update the UI instantly
      setReportedPosts(prevPosts => prevPosts.filter(p => p.id !== postId));
    } catch (err) {
      console.error("Error deleting post:", err);
      alert("Failed to delete post.");
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return "Unknown";
    return timestamp.toDate().toLocaleString();
  };

  return (
    <div className="max-w-4xl mx-auto p-4 text-white">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-purple-400 hover:text-purple-300 mb-4">
        <ArrowLeft size={20} /> Back to Community
      </button>
      <h1 className="text-3xl font-bold mb-6">Review Reported Posts</h1>

      {loading && <p>Loading reports...</p>}
      {error && <p className="text-red-400">{error}</p>}

      {!loading && reportedPosts.length === 0 && (
        <p className="text-gray-400">There are no reported posts to review in this community.</p>
      )}

      <div className="space-y-6">
        {reportedPosts.map(post => (
          <div key={post.id} className="bg-slate-800/50 rounded-lg p-4 border border-white/10">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-400">Posted by u/{post.authorName}</p>
                <p className="text-xs text-gray-500">Last reported on: {formatTime(post.lastReportedAt)}</p>
              </div>
              <button onClick={() => handleDelete(post.id)} className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300">
                <Trash2 size={18} /> Delete Post
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 border-t border-gray-700 pt-4">
              {/* Reported Content Column */}
              <div>
                <h3 className="font-bold text-purple-400 mb-2">Reported Content (at time of report)</h3>
                <div className="p-3 bg-black/20 rounded">
                  <h4 className="font-semibold text-lg">{post.reportedTitle}</h4>
                  {post.reportedImageUrl && <img src={post.reportedImageUrl} alt="Reported" className="my-2 rounded max-h-60" />}
                  <p className="text-sm text-gray-300 whitespace-pre-wrap">{post.reportedContent}</p>
                </div>
              </div>
              {/* Current Content Column */}
              <div>
                <h3 className="font-bold text-gray-300 mb-2">Current Post</h3>
                <div className="p-3 bg-black/20 rounded">
                  <h4 className="font-semibold text-lg">{post.title}</h4>
                  {post.imageUrl && <img src={post.imageUrl} alt="Current" className="my-2 rounded max-h-60" />}
                  <p className="text-sm text-gray-300 whitespace-pre-wrap">{post.content}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ReviewPostsPage;