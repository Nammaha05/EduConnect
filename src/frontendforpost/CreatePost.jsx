// src/frontendforpost/CreatePost.jsx
import React, { useState, useEffect } from "react";

function CreatePost({ onPostCreated, onCancel }) {
  const [name, setName] = useState("");
  const [caption, setCaption] = useState("");
  const [image, setImage] = useState(null);
  const [community, setCommunity] = useState(""); 
  const [joinedCommunities, setJoinedCommunities] = useState([]);

  // Load joined communities from localStorage
  useEffect(() => {
    const savedCommunities = JSON.parse(localStorage.getItem("joinedCommunities")) || [];
    setJoinedCommunities(savedCommunities);
    if (savedCommunities.length > 0) {
      setCommunity(savedCommunities[0]); // default first option
    }
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newPost = {
      name,
      caption,
      image,
      community, // ✅ save selected community
      createdAt: new Date().toLocaleString(),
    };

    const existingPosts = JSON.parse(localStorage.getItem("posts")) || [];
    const updatedPosts = [newPost, ...existingPosts];
    localStorage.setItem("posts", JSON.stringify(updatedPosts));

    if (onPostCreated) onPostCreated();

    setName("");
    setCaption("");
    setImage(null);
    setCommunity(joinedCommunities[0] || ""); 
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <input
        type="text"
        placeholder="Your name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="w-full px-4 py-3 bg-white/5 border border-white/20 
                   rounded-lg text-white placeholder-gray-400 
                   focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
      />

      <textarea
        placeholder="Write a caption..."
        rows="4"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        className="w-full px-4 py-3 bg-white/5 border border-white/20 
                   rounded-lg text-white placeholder-gray-400 
                   focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
      ></textarea>

     {/* ✅ Community Dropdown with placeholder */}
<select
  value={community}
  onChange={(e) => setCommunity(e.target.value)}
  className="w-full px-4 py-3 bg-white/5 border border-white/20 
             rounded-lg text-white placeholder-gray-400
             focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
>
  <option value="" disabled>
    Choose a community
  </option>

  {joinedCommunities.length === 0 ? (
    <option disabled>No joined communities</option>
  ) : (
    joinedCommunities.map((comm, idx) => (
      <option key={idx} value={comm}>
        {comm}
      </option>
    ))
  )}
</select>



      <input
        type="file"
        onChange={handleImageChange}
        className="w-full text-white file:mr-4 file:py-2 file:px-4
                   file:rounded-lg file:border-0
                   file:text-sm file:font-semibold
                   file:bg-purple-500/80 file:text-white
                   hover:file:bg-purple-600 transition-all"
      />

      <div className="flex gap-4">
        <button
          type="submit"
          className="w-1/2 bg-purple-500 text-white font-bold py-3 px-6 
                     rounded-lg shadow-lg hover:bg-purple-600 transition-all"
        >
          Post
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="w-1/2 bg-gray-500/70 text-white font-bold py-3 px-6 
                     rounded-lg shadow-lg hover:bg-gray-600 transition-all"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default CreatePost;
