// src/frontendforpost/PostApp.jsx
import React, { useState } from "react";
import CreatePost from "./CreatePost";
import ShowPost from "./ShowPosts";
import GradientBg from "../components/GradientBg";
import Header from "../components/Header";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";  
import LeftSidebar from "../components/LeftSideBar";
import RightSidebar from "../components/RightSidebar";

function PostApp() {
  const [showCreate, setShowCreate] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const toggleCreatePost = () => setShowCreate((prev) => !prev);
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

        {/* Main Feed */}
        <main className="flex-1 space-y-8">
          {!showCreate && (
            <div className="flex items-center justify-center">
              <button
                onClick={toggleCreatePost}
                className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-full font-semibold text-white transition"
              >
                Create Post
              </button>
            </div>
          )}

          <AnimatePresence>
            {showCreate && (
              <motion.div
                className="relative w-full max-w-md mx-auto"
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
              >
                <div className="relative p-8 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 shadow-xl">
                  <button
                    onClick={() => setShowCreate(false)}
                    className="absolute top-4 right-4 text-white hover:text-red-400 transition"
                  >
                    <X size={24} />
                  </button>

                  <h2 className="text-3xl font-bold text-white text-center mb-6">
                    Create a Post
                  </h2>

                  <CreatePost
                    onPostCreated={() => {
                      refreshPosts();
                      setShowCreate(false);
                    }}
                    onCancel={() => setShowCreate(false)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <h2 className="text-2xl font-bold text-center text-white">Your Feed</h2>

          <ShowPost refreshTrigger={refreshTrigger} />
        </main>

      </div>
    </div>
  );
}

export default PostApp;
