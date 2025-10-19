import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchIcon, BellIcon, UserIcon, MessageSquareIcon } from "../icons/index.jsx";
import { auth, db } from '../firebase.jsx'; 
import { useAuth } from '../context/AuthContext.jsx';
import { useVoice } from '../context/VoiceContext.jsx'; // 👈 ADD THIS IMPORT
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';


export default function Header() {
  const [showDropdown, setShowDropdown] = useState(false);
  const [userProfile, setUserProfile] = useState(null); // To store user's profile data
  const { currentUser } = useAuth(); 
  const { leaveVoiceChannel } = useVoice(); // 👈 GET THE FUNCTION
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef(null); // ✅ for detecting outside click

 // 🟣 Auto-search on typing (debounced for performance)
useEffect(() => {
  const delayDebounce = setTimeout(() => {
    if (searchQuery.trim() !== "") {
      handleSearch();
    } else {
      setSearchResults([]);
      setShowResults(false);
    }
  }, 400); // 400ms delay after typing stops

  return () => clearTimeout(delayDebounce);
}, [searchQuery]);

const handleSearch = async () => {
  if (!searchQuery.trim()) {
    setSearchResults([]);
    setShowResults(false);
    return;
  }

  try {
    const postsRef = collection(db, "posts");
    const querySnapshot = await getDocs(postsRef);
    const searchTerm = searchQuery.toLowerCase();
    const results = [];

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.title) {
        const titleLower = data.title.toLowerCase();
        if (titleLower.includes(searchTerm)) {
          results.push({ id: docSnap.id, ...data });
        }
      }
    });

    // ✅ Sort: starts-with results first
    results.sort((a, b) => {
      const aTitle = a.title.toLowerCase();
      const bTitle = b.title.toLowerCase();
      const aStarts = aTitle.startsWith(searchTerm);
      const bStarts = bTitle.startsWith(searchTerm);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return aTitle.localeCompare(bTitle);
    });

    setSearchResults(results);
    setShowResults(true);
  } catch (err) {
    console.error("Search error:", err);
  }
};

  // Fetch the user's profile data (like their profile picture) when they log in
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (currentUser) {
        const userDocRef = doc(db, 'users', currentUser.uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          setUserProfile(userDocSnap.data());
        }
      }
    };
    fetchUserProfile();
  }, [currentUser]);

  const handleLogout = async () => {
    try {
      // 1. Clean up voice connection FIRST
      await leaveVoiceChannel();
      await auth.signOut(); 
      navigate('/');
    } catch (error) {
      console.error("Failed to log out", error);
      auth.signOut().catch(err => console.error("Fallback signOut failed", err));
      navigate('/');
    }
  };

  // ✅ Hide results when clicking outside search area
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const dropdownContainerRef = useRef(null);
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownContainerRef.current && !dropdownContainerRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 bg-gray-800/80 backdrop-blur-sm border-b border-gray-700 h-16 flex items-center justify-between px-4 sm:px-6 z-50">
      <Link to="/app" className="flex items-center gap-2">
        <div className="text-purple-400 hidden sm:block">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-graduation-cap"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
        </div>
        <h1 className="text-xl font-bold text-gray-100">EduConnect</h1>
      </Link>
      {/* ✅ SEARCH BOX */}
      <div ref={searchRef} className="relative w-full max-w-md hidden md:block">
        <div 
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 cursor-pointer"
          onClick={handleSearch}
        >
          <SearchIcon />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search posts..."
          className="bg-gray-700 w-full rounded-full pl-12 pr-4 py-2.5 text-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
        />

        {showResults && (
          <div className="absolute mt-2 w-full bg-gray-800 rounded-lg shadow-lg max-h-60 overflow-y-auto z-50">
            {searchResults.length > 0 ? (
              searchResults.map((post) => (
                <div
                  key={post.id}
                  className="px-4 py-2 text-gray-200 hover:bg-gray-700 cursor-pointer"
                  onClick={() => {
                    navigate(`/app/post/${post.id}`);
                    setShowResults(false);
                    setSearchQuery("");
                  }}
                >
                  {post.title}
                </div>
              ))
            ) : (
              <div className="px-4 py-2 text-gray-400">No posts found</div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"><MessageSquareIcon /></button>
        <button className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"><BellIcon /></button>
        
        {currentUser && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center overflow-hidden"
            >
              {/* Show profile picture if available, otherwise show default icon */}
              {userProfile?.profilePictureUrl ? (
                <img src={userProfile.profilePictureUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <UserIcon />
              )}
            </button>

            <AnimatePresence>
              {showDropdown && (
               <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 mt-2 w-48 bg-slate-800 rounded-md shadow-lg py-1 z-50 border border-white/10"
                >
                  <Link to={`/app/profile/${userProfile?.username}`} onClick={() => setShowDropdown(false)} className="block w-full text-left px-4 py-2 text-md text-gray-300 hover:bg-gray-700 hover:text-white">
                    View Profile
                  </Link>
                  <Link to="/app/settings" onClick={() => setShowDropdown(false)} className="block w-full text-left px-4 py-2 text-md text-gray-300 hover:bg-gray-700 hover:text-white">
                    Settings
                  </Link>
                  <div className="border-t border-gray-700 my-1"></div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-md text-red-400 hover:bg-red-500/20 hover:text-red-300"
                  >
                    Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </header>
  );
}