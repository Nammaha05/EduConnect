import React from 'react';
import { useNavigate } from 'react-router-dom';

const HomeRightSidebar = () => {
  const navigate = useNavigate();

  return (
    <aside className="w-80 sticky top-16 h-[calc(100vh-4rem)] p-4 hidden lg:block overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent hover:scrollbar-thumb-gray-500">
      {/* Main content block */}
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 mb-4 border border-white/10">
        <h2 className="font-bold text-gray-200 text-lg mb-3">Home</h2>
        <p className="text-sm text-gray-400 mb-4">
          Your personal EduConnect frontpage. Come here to check in with your favorite communities.
        </p>
        <div className="flex flex-col gap-2">
          <button
            onClick={() => navigate('/app/create-post')}
            className="bg-purple-600 w-full text-white font-semibold py-2 rounded-full hover:bg-purple-700 transition-colors"
          >
            Create Post
          </button>
        </div>
      </div>

      {/* Footer block */}
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 text-xs text-gray-400 border border-white/10">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <button className="hover:underline text-left">Help</button>
          <button className="hover:underline text-left">About</button>
          <button className="hover:underline text-left">Content Policy</button>
          <button className="hover:underline text-left">Privacy Policy</button>
        </div>
        <p className="mt-4">EduConnect © 2024. All rights reserved.</p>
      </div>
    </aside>
  );
};

export default HomeRightSidebar;
