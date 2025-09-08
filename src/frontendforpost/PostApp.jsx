// src/frontendforpost/PostApp.jsx
import React, { useState } from "react";
import CreatePost from "./CreatePost";
import ShowPost from "./ShowPosts";
import GradientBg from "../components/GradientBg";
import Header from "../components/Header";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";  
import LeftSidebar from "../components/LeftSideBar";

function PostApp() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [showFeed, setShowFeed] = useState(false); // ✅ Feed toggle

  const refreshPosts = () => setRefreshTrigger((prev) => prev + 1);

  return (
    <div className="relative min-h-screen text-gray-200 font-sans">
      {/* ✅ Fullscreen Gradient Background */}
      <div className="fixed inset-0 -z-10">
        <GradientBg />
      </div>

      {/* ✅ Header */}
      <div className="w-full fixed top-0 left-0 z-50 bg-gradient-to-r from-purple-700 via-indigo-800 to-purple-900 shadow-lg">
        <Header />
      </div>

      {/* ✅ Layout with Sidebar */}
      <div className="relative z-10 flex mt-20 max-w-7xl mx-auto px-6 gap-6">
        
        {/* Left Sidebar */}
        <div className="hidden lg:block w-64">
          <LeftSidebar />
        </div>

        {/* Main Content */}
        <main className="flex-1 space-y-8">
          {/* ✅ Create Post is always visible in center */}
          <motion.div
            className="relative w-full max-w-md mx-auto"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="relative p-8 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 shadow-xl">
              <h2 className="text-3xl font-bold text-white text-center mb-6">
                Create a Post
              </h2>

              <CreatePost
                onPostCreated={() => {
                  refreshPosts();
                }}
              />
            </div>
          </motion.div>

          {/* ✅ Show feed only if toggled from right sidebar */}
          <AnimatePresence>
            {showFeed && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-2xl font-bold text-center text-white mb-4">Your Feed</h2>
                <ShowPost refreshTrigger={refreshTrigger} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* ✅ Right Sidebar */}
        <aside className="hidden lg:block w-64 space-y-4">
          <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 border border-white/10">
            <h2 className="font-bold text-gray-200 text-lg mb-3">Options</h2>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => setShowFeed((prev) => !prev)}
                className="bg-purple-600 w-full text-white font-semibold py-2 rounded-full hover:bg-purple-700 transition-colors"
              >
                {showFeed ? "Hide Feed" : "View Your Feed"}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default PostApp;
