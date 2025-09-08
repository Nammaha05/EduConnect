// src/frontendforpost/ShowPosts.jsx
import React, { useEffect, useState } from "react";
import { FaTrash } from "react-icons/fa"; // ✅ Import dustbin icon

function ShowPosts({ refreshTrigger }) {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const storedPosts = JSON.parse(localStorage.getItem("posts")) || [];
    setPosts(storedPosts);
  }, [refreshTrigger]);

  // ✅ Delete post function
  const handleDelete = (index) => {
    const updatedPosts = [...posts];
    updatedPosts.splice(index, 1); // remove post by index
    setPosts(updatedPosts);
    localStorage.setItem("posts", JSON.stringify(updatedPosts)); // update localStorage
  };

  if (posts.length === 0) {
    return <p className="text-center text-gray-400">No posts yet. Be the first!</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {posts.map((post, index) => (
        <div
          key={index}
          className="p-6 bg-white/10 border border-white/20 rounded-2xl shadow-lg backdrop-blur-md"
        >
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold text-white">{post.name}</h3>
            {/* ✅ Dustbin Icon Button */}
            <button
              onClick={() => handleDelete(index)}
              className="text-red-400 hover:text-red-600 transition-colors"
              title="Delete Post"
            >
              <FaTrash size={18} />
            </button>
          </div>

          <p className="text-gray-300 mt-2">{post.caption}</p>

          {post.image && (
            <img
              src={post.image}
              alt="Post"
              className="mt-4 rounded-lg max-h-60 object-cover mx-auto"
            />
          )}

          <p className="text-sm text-gray-400 mt-2">
            {post.createdAt?.seconds
              ? new Date(post.createdAt.seconds * 1000).toLocaleString()
              : post.createdAt}
          </p>
        </div>
      ))}
    </div>
  );
}

export default ShowPosts;
