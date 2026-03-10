import React from "react";

export default function SkeletonPostPage() {
  return (
    <div className="w-full animate-pulse">
      {/* --- Main Post Content --- */}
      <div className="max-w-2xl mx-auto">
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg border border-white/10 p-6 mb-6">
          {/* Post Header */}
          <div className="h-4 bg-slate-700/50 rounded w-3/4 mb-2"></div>

          {/* Title */}
          <div className="h-8 bg-slate-700/50 rounded w-full mb-4"></div>

          {/* Image Placeholder */}
          <div className="h-64 bg-slate-700/50 rounded-lg mb-4"></div>

          {/* Content */}
          <div className="space-y-2 mb-4">
            <div className="h-4 bg-slate-700/50 rounded w-full"></div>
            <div className="h-4 bg-slate-700/50 rounded w-5/6"></div>
            <div className="h-4 bg-slate-700/50 rounded w-4/5"></div>
          </div>

          {/* Voting + Comments */}
          <div className="flex items-center gap-4">
            {/* Voting */}
            <div className="flex items-center gap-1 bg-gray-700/50 px-3 py-1 rounded-full">
              <div className="w-4 h-4 bg-slate-700/50 rounded"></div>
              <div className="w-6 h-4 bg-slate-700/50 rounded"></div>
              <div className="w-4 h-4 bg-slate-700/50 rounded"></div>
            </div>

            {/* Comments Button */}
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-slate-700/50 rounded"></div>
              <div className="w-16 h-4 bg-slate-700/50 rounded"></div>
            </div>
          </div>
        </div>

        {/* Comment Section Skeleton */}
        <div className="bg-slate-900/40 rounded-lg border border-white/10 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="h-6 bg-slate-700/50 rounded w-32"></div>
            <div className="flex items-center gap-2">
              <div className="h-4 bg-slate-700/50 rounded w-12"></div>
              <div className="h-8 bg-gray-800 rounded w-20"></div>
            </div>
          </div>

          {/* Comment Form Skeleton */}
          <div className="mb-4">
            <div className="h-24 bg-slate-700/50 rounded-lg"></div>
          </div>

          {/* Skeleton Comments */}
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="mb-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-slate-700/50 rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-slate-700/50 rounded w-24 mb-2"></div>
                  <div className="space-y-1">
                    <div className="h-4 bg-slate-700/50 rounded w-full"></div>
                    <div className="h-4 bg-slate-700/50 rounded w-5/6"></div>
                  </div>
                  <div className="flex items-center gap-4 mt-2">
                    <div className="h-4 bg-slate-700/50 rounded w-8"></div>
                    <div className="h-4 bg-slate-700/50 rounded w-12"></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
