import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchIcon, BellIcon, UserIcon, MessageSquareIcon } from "../icons/index.jsx";
import { auth, db } from '../firebase.jsx'; 
import { useAuth } from '../context/AuthContext.jsx';
import { doc, getDoc } from 'firebase/firestore';

export default function Header() {
  const [showDropdown, setShowDropdown] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const { currentUser } = useAuth(); 
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  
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
      await auth.signOut(); 
      navigate('/');
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 bg-purple-200/80 backdrop-blur-sm border-b border-purple-300 h-16 flex items-center justify-between px-4 sm:px-6 z-50">
      <Link to="/app" className="flex items-center gap-2">
        <div className="text-purple-600 hidden sm:block">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-graduation-cap"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
        </div>
        <h1 className="text-xl font-bold text-black">EduConnect</h1>
      </Link>
      <div className="relative w-full max-w-md hidden md:block">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-black">
            <SearchIcon />
        </div>
        <input
          type="text"
          placeholder="Search communities, posts..."
          className="bg-purple-200/80 w-full rounded-full pl-12 pr-4 py-2.5 text-black placeholder-black focus:ring-2 focus:ring-purple-400 focus:outline-none transition-all"
        />
      </div>
      <div className="flex items-center gap-2">
        <button className="p-2 rounded-full text-black hover:bg-purple-300 transition-colors"><MessageSquareIcon /></button>
        <button className="p-2 rounded-full text-black hover:bg-purple-300 transition-colors"><BellIcon /></button>
        
        {currentUser && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="w-10 h-10 rounded-full bg-purple-200/80 text-black flex items-center justify-center overflow-hidden"
            >
              {userProfile?.profilePictureUrl ? (
                <img src={userProfile.profilePictureUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="text-black"/>
              )}
            </button>

            <AnimatePresence>
              {showDropdown && (
               <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 mt-2 w-48 bg-purple-100 rounded-md shadow-lg py-1 z-50 border border-purple-300"
                >
                  <Link to={`/app/profile/${userProfile?.username}`} onClick={() => setShowDropdown(false)} className="block w-full text-left px-4 py-2 text-md text-black hover:bg-purple-300">
                    View Profile
                  </Link>
                  <Link to="/app/settings" onClick={() => setShowDropdown(false)} className="block w-full text-left px-4 py-2 text-md text-black hover:bg-purple-300">
                    Settings
                  </Link>
                  <div className="border-t border-purple-300 my-1"></div>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-md text-red-600 hover:bg-red-500/20 hover:text-red-700"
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
