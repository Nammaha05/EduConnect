import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
// Correct the import path to match your teammate's file structure
import { 
  SearchIcon, 
  BellIcon, 
  UserIcon,  
  MessageSquareIcon, 
} from "../icons/index.jsx";
import { auth } from '../firebase.jsx'; // Import auth for the logout function
import { useAuth } from '../context/AuthContext.jsx';

export default function Header () {
  const [showDropdown, setShowDropdown] = useState(false);
  const { currentUser } = useAuth(); 
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
   
  // Function to handle logout and redirect
  const handleLogout = async () => {
    try {
      await auth.signOut(); 
      navigate('/');
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  // Effect to handle clicks outside the dropdown to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 bg-gray-800/80 backdrop-blur-sm border-b border-gray-700 h-16 flex items-center justify-between px-4 sm:px-6 z-50">
      <Link to="/app" className="flex items-center gap-2">
        <div className="text-purple-400 hidden sm:block">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-graduation-cap"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
        </div>
        <h1 className="text-xl font-bold text-gray-100">EduConnect</h1>
      </Link>
      <div className="relative w-full max-w-md hidden md:block">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            {/* Using the custom SearchIcon component */}
            <SearchIcon />
        </div>
        <input
          type="text"
          placeholder="Search communities, posts..."
          className="bg-gray-700 w-full rounded-full pl-12 pr-4 py-2.5 text-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
        />
      </div>
      <div className="flex items-center gap-2">
        {/* Using the custom icon components */}
        <button className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0"><MessageSquareIcon /></button>
        <button className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0"><BellIcon /></button>
        {currentUser && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0"
            >
              <UserIcon />
            </button>
            {showDropdown && (
             <div
              className="absolute right-0 mt-2 w-48 bg-gray-800 rounded-md shadow-lg py-1 z-50"
              onMouseLeave={() => {
              // Start 4s timer to close
              const timeout = setTimeout(() => {
              setShowDropdown(false);
              }, 3000);

             // If user re-enters, cancel the timer
             const cancelClose = () => clearTimeout(timeout);
             dropdownRef.current?.addEventListener("mouseenter", cancelClose, { once: true });
             }}
             >
                <button
                  onClick={handleLogout}
                  className="w-full text-center px-4 py-2 text-md text-gray-300 hover:bg-gray-700 hover:text-white"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

