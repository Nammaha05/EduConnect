import React from "react";

export default function SkeletonPostCard() {
  return (
    <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg mb-4 border border-white/10 flex flex-col gap-3 p-4 animate-pulse">
      {/* Community/Author/Time line */}
      <div className="h-4 bg-slate-700/50 rounded w-3/4"></div>

      {/* Title */}
      <div className="h-6 bg-slate-700/50 rounded w-full"></div>

      {/* Image placeholder (optional, but show sometimes) */}
      <div className="h-48 bg-slate-700/50 rounded-lg"></div>

      {/* Content */}
      <div className="space-y-2">
        <div className="h-4 bg-slate-700/50 rounded w-full"></div>
        <div className="h-4 bg-slate-700/50 rounded w-5/6"></div>
        <div className="h-4 bg-slate-700/50 rounded w-4/5"></div>
      </div>

      {/* Buttons */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1 bg-gray-700/50 px-2 py-1 rounded-full">
          <div className="w-4 h-4 bg-slate-700/50 rounded"></div>
          <div className="w-6 h-4 bg-slate-700/50 rounded"></div>
          <div className="w-4 h-4 bg-slate-700/50 rounded"></div>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-gray-700/50">
          <div className="w-4 h-4 bg-slate-700/50 rounded"></div>
          <div className="w-16 h-4 bg-slate-700/50 rounded"></div>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-gray-700/50">
          <div className="w-4 h-4 bg-slate-700/50 rounded"></div>
          <div className="w-12 h-4 bg-slate-700/50 rounded"></div>
        </div>
      </div>
    </div>
  );
}
