import React from 'react';
import AppLayout from "../components/AppLayout";
import MainFeed from "../components/MainFeed";


// Right column: Home info, trending topics, etc.
const RightSidebar = () => {
    return (
        <aside className="w-80 sticky top-16 h-[calc(100vh-4rem)] p-4">
            {/* Home Card */}
            <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 mb-4 border border-white/10">
                <h2 className="font-bold text-gray-200 text-lg mb-3">Home</h2>
                <p className="text-sm text-gray-400 mb-4">Your personal EduConnect frontpage. Come here to check in with your favorite communities.</p>
                <div className="flex flex-col gap-2">
                    <button className="bg-purple-600 w-full text-white font-semibold py-2 rounded-full hover:bg-purple-700 transition-colors">Create Post</button>
                </div>
            </div>
            
            {/* Footer Card */}
            <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 text-xs text-gray-400 border border-white/10">
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                    <a href="#" className="hover:underline">Help</a>
                    <a href="#" className="hover:underline">About</a>
                    <a href="#" className="hover:underline">Content Policy</a>
                    <a href="#" className="hover:underline">Privacy Policy</a>
                </div>
                <p className="mt-4">EduConnect © 2024. All rights reserved.</p>
            </div>
        </aside>
    );
};

// --- MAIN APP COMPONENT ---
// This is the main component that assembles the page layout.
export default function HomePage() {
  return (
    <AppLayout>
      {/* Page-specific content */}
      
        <MainFeed />
        <RightSidebar />
      
    </AppLayout>
  );
}


