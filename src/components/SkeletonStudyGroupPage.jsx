import React from "react";

export default function SkeletonStudyGroupPage() {
  return (
    <div className="w-full h-[calc(100vh-8rem)] bg-slate-900 rounded-xl overflow-hidden border border-slate-700/50 shadow-2xl animate-pulse">
      <div className="flex h-full">
        {/* Left Sidebar Skeleton */}
        <div className="w-64 bg-slate-800 flex flex-col border-r border-slate-700">
          {/* Study Group Header Skeleton */}
          <div className="p-6 border-b border-slate-700 bg-gradient-to-r from-indigo-600/20 to-purple-600/20">
            <div className="h-6 bg-slate-700/50 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-slate-700/50 rounded w-1/2 mb-3"></div>
            <div className="w-12 h-1 bg-gradient-to-r from-indigo-500/50 to-purple-500/50 rounded-full"></div>
          </div>

          {/* Voice Chat Section Skeleton */}
          <div className="p-6">
            <div className="h-5 bg-slate-700/50 rounded w-32 mb-2"></div>
            <div className="h-4 bg-slate-700/50 rounded w-20 mb-3"></div>
            <div className="p-3 bg-slate-700/50 rounded-lg border border-slate-600/50">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-slate-500 rounded-full"></div>
                <div className="h-4 bg-slate-700/50 rounded w-24"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Chat Area Skeleton */}
        <div className="flex-1 flex flex-col bg-slate-900">
          {/* Chat Header Skeleton */}
          <div className="h-12 bg-slate-800 border-b border-slate-700 flex items-center px-4">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-slate-700/50 rounded mr-2"></div>
              <div className="h-4 bg-slate-700/50 rounded w-16"></div>
            </div>
            <div className="ml-auto flex items-center space-x-3">
              <div className="h-3 bg-slate-700/50 rounded w-12"></div>
              <div className="w-6 h-6 bg-slate-700/50 rounded"></div>
            </div>
          </div>

          {/* Messages Area Skeleton */}
          <div className="flex-1 overflow-y-auto bg-slate-900 p-4">
            <div className="space-y-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex items-start space-x-3">
                  {/* Avatar */}
                  <div className="w-10 h-10 bg-slate-700/50 rounded-full flex-shrink-0"></div>

                  {/* Message Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline space-x-2 mb-1">
                      <div className="h-4 bg-slate-700/50 rounded w-20"></div>
                      <div className="h-3 bg-slate-700/50 rounded w-12"></div>
                    </div>
                    <div className="space-y-1">
                      <div className="h-4 bg-slate-700/50 rounded w-full"></div>
                      <div className="h-4 bg-slate-700/50 rounded w-3/4"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Message Input Skeleton */}
          <div className="bg-slate-800 p-4 border-t border-slate-700">
            <div className="flex items-center space-x-3">
              <div className="flex-1 h-10 bg-slate-700/50 rounded-lg"></div>
              <div className="w-20 h-10 bg-slate-700/50 rounded-lg"></div>
            </div>
          </div>
        </div>

        {/* Right Sidebar Skeleton */}
        <div className="w-56 bg-slate-800 border-l border-slate-700">
          <div className="h-12 border-b border-slate-700 flex items-center px-3">
            <div className="h-4 bg-slate-700/50 rounded w-24"></div>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center space-x-3 p-2">
                  <div className="w-8 h-8 bg-slate-700/50 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-slate-700/50 rounded w-16 mb-1"></div>
                    <div className="h-3 bg-slate-700/50 rounded w-12"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
