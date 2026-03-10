import React from "react";

export default function SkeletonStudyGroupPage() {
  return (
    <div className="w-full h-[calc(100vh-8rem)] bg-slate-900 rounded-xl overflow-hidden border border-slate-700/50 shadow-2xl animate-pulse">
      <div className="flex h-full">
        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-slate-900">
          {/* Unified Full-Width Header */}
          <div className="h-16 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 flex items-center px-6 relative transition-all duration-300">
            {/* Community Info - Left Side */}
            <div className="flex items-center space-x-4">
              <div className="h-6 bg-slate-700/50 rounded w-32"></div>
              <div className="h-4 bg-slate-700/50 rounded w-24"></div>
            </div>

            {/* Voice Controls - Center */}
            <div className="flex-1 flex justify-center">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-slate-700/50 rounded-full"></div>
                <div className="w-8 h-8 bg-slate-700/50 rounded-full"></div>
                <div className="w-8 h-8 bg-slate-700/50 rounded-full"></div>
                <div className="h-8 bg-slate-700/50 rounded-lg w-20"></div>
                <div className="h-8 bg-slate-700/50 rounded-lg w-16"></div>
              </div>
            </div>

            {/* Chat Controls - Right Side */}
            <div className="flex items-center space-x-3">
              <div className="h-3 bg-slate-700/50 rounded w-12"></div>
              <div className="w-6 h-6 bg-slate-700/50 rounded"></div>
              <div className="w-6 h-6 bg-slate-700/50 rounded"></div>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto bg-slate-900 p-4">
            <div className="space-y-4">
              {Array.from({ length: 8 }).map((_, index) => (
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
                      <div className={`h-4 bg-slate-700/50 rounded ${index % 3 === 0 ? 'w-full' : index % 3 === 1 ? 'w-3/4' : 'w-1/2'}`}></div>
                      {index % 4 === 0 && <div className="h-4 bg-slate-700/50 rounded w-2/3"></div>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Message Input */}
          <div className="bg-slate-800 p-4 border-t border-slate-700">
            <div className="flex items-center space-x-3">
              <div className="flex-1 h-10 bg-slate-700/50 rounded-lg"></div>
              <div className="w-20 h-10 bg-slate-700/50 rounded-lg"></div>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Members List */}
        <div className="w-56 bg-slate-800 border-l border-slate-700">
          <div className="h-16 bg-gradient-to-r from-indigo-600/20 to-purple-600/20 flex items-center px-3 transition-all duration-300">
            <div className="h-4 bg-slate-700/50 rounded w-32"></div>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="flex items-center space-x-3 p-2">
                  <div className="w-8 h-8 bg-slate-700/50 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-slate-700/50 rounded w-20 mb-1"></div>
                    <div className="h-3 bg-slate-700/50 rounded w-16"></div>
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
