//CommentForm.jsx:
import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

export default function CommentForm({
  onSubmit,
  onCancel,
  placeholder = "What are your thoughts?",
  submitText = "Comment",
  initialContent = "",
  isEditing = false,
}) {
  const { currentUser } = useAuth();
  const [content, setContent] = useState(initialContent);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [avatarUrl, setAvatarUrl] = useState(null);

  // Fetch profilePictureUrl from Firestore
  useEffect(() => {
    const fetchProfilePicture = async () => {
      if (!currentUser) return;

      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        const data = userDoc.data();
        setAvatarUrl(data?.profilePictureUrl || currentUser.photoURL || null);
      } catch (err) {
        console.error("Failed to fetch profile picture:", err);
        setAvatarUrl(currentUser.photoURL || null);
      }
    };

    fetchProfilePicture();
  }, [currentUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!content.trim()) return;
    if (!currentUser) {
      alert("You must be logged in to comment");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(content.trim());
      if (!isEditing) setContent("");
    } catch (err) {
      console.error("Error submitting comment:", err);
      setError("Failed to submit comment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setContent(initialContent);
    if (onCancel) onCancel();
  };

  if (!currentUser) {
    return (
      <div className="bg-gray-800/50 border border-gray-600 rounded-lg p-4 text-center">
        <p className="text-gray-400 mb-3">You must be logged in to comment</p>
        <button className="text-purple-400 hover:text-purple-300 transition-colors">
          Log in to comment
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <p className="text-red-400 text-sm bg-red-900/40 p-2 rounded">{error}</p>
      )}
      <div className="flex items-start gap-3">
        {/* User Avatar */}
        <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={currentUser.displayName || "User"}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = ""; // fallback to placeholder
              }}
            />
          ) : (
            <div className="w-8 h-8 bg-purple-600 flex items-center justify-center text-white text-sm font-semibold">
              {currentUser.displayName?.charAt(0)?.toUpperCase() || "U"}
            </div>
          )}
        </div>

        {/* Comment Input */}
        <div className="flex-1">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={placeholder}
            className="w-full p-3 bg-gray-800/50 border border-gray-600 rounded-lg text-white resize-none focus:outline-none focus:border-purple-500 transition-colors"
            rows="3"
            disabled={isSubmitting}
          />

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 mt-3">
            {onCancel && (
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
            )}

            <button
              type="submit"
              disabled={!content.trim() || isSubmitting}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  {isEditing ? "Updating..." : "Posting..."}
                </>
              ) : (
                submitText
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}