import React from "react";

export default function SkeletonCommunityRightSidebar() {
  return (
    <aside className="w-80 sticky top-16 h-[calc(100vh-4rem)] p-4 hidden lg:block overflow-y-auto animate-pulse">
      {/* About Community */}
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 mb-4 border border-white/10">
        <div className="h-6 bg-slate-700/50 rounded w-1/2 mb-3"></div>
        <div className="h-8 bg-slate-700/50 rounded w-3/4 mb-2"></div>
        <div className="h-4 bg-slate-700/50 rounded w-1/3 mb-2"></div>
        <div className="space-y-2 mb-4">
          <div className="h-4 bg-slate-700/50 rounded w-full"></div>
          <div className="h-4 bg-slate-700/50 rounded w-5/6"></div>
        </div>
        <div className="flex gap-4">
          <div className="h-4 bg-slate-700/50 rounded w-12"></div>
          <div className="h-4 bg-slate-700/50 rounded w-16"></div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 text-xs border border-white/10">
        <div className="flex flex-wrap gap-x-4 gap-y-2 mb-4">
          <div className="h-4 bg-slate-700/50 rounded w-8"></div>
          <div className="h-4 bg-slate-700/50 rounded w-10"></div>
          <div className="h-4 bg-slate-700/50 rounded w-20"></div>
          <div className="h-4 bg-slate-700/50 rounded w-20"></div>
        </div>
        <div className="h-4 bg-slate-700/50 rounded w-3/4"></div>
      </div>
    </aside>
  );
}
