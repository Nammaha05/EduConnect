import React from "react";

export default function SkeletonCommunityHeader() {
  return (
    <div className="bg-slate-900 rounded-lg p-6 mb-6 border border-white/10 animate-pulse">
      <div className="h-24 bg-gradient-to-r from-indigo-600/50 to-purple-600/50 rounded-lg mb-4"></div>
      <div className="h-8 bg-slate-700/50 rounded w-1/2 mb-2"></div>
      <div className="space-y-2 mb-4">
        <div className="h-4 bg-slate-700/50 rounded w-full"></div>
        <div className="h-4 bg-slate-700/50 rounded w-3/4"></div>
      </div>
      <div className="flex gap-2">
        <div className="h-10 bg-indigo-600/50 rounded-lg w-16"></div>
        <div className="h-10 bg-gray-700/50 rounded-lg w-24"></div>
      </div>
    </div>
  );
}
