import React from "react";

export default function SkeletonCommunityItem() {
  return (
    <li className="mb-1 animate-pulse">
      <div className="flex items-center gap-3 p-2 rounded-md">
        <div className="w-2 h-2 bg-purple-400/50 rounded-full"></div>
        <div className="h-4 bg-black/20 rounded w-24"></div>
      </div>
    </li>
  );
}
