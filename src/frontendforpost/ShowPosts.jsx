// src/frontendforpost/ShowPosts.jsx
import React, { useEffect, useState } from "react";

function ShowPosts({ refreshTrigger }) {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const storedPosts = JSON.parse(localStorage.getItem("posts")) || [];
    setPosts(storedPosts);
  }, [refreshTrigger]);

  if (posts.length === 0) {
    return <p className="text-center text-gray-400">No posts yet. Be the first!</p>;
  }

  return (
    <div className="space-y-6">
      {posts.map((post, index) => (
        <div
          key={index}
          className="p-6 bg-white/10 border border-white/20 rounded-2xl shadow-lg backdrop-blur-md"
        >
          <h3 className="text-xl font-semibold text-white">{post.name}</h3>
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
