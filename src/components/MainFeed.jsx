import React from "react";
import PostCard from "./PostCard.jsx";
import SkeletonPostCard from "./SkeletonPostCard.jsx";

export default function MainFeed({ posts, loading, onReportClick, onDeleteClick, lastPostElementRef }) {
  
  if (loading && (!posts || posts.length === 0)) {
    return (
      <div className="w-full lg:w-[42rem] p-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <SkeletonPostCard key={index} />
        ))}
      </div>
    );
  }

  if (!posts || posts.length === 0) {
    return null; // The parent component now handles empty state messages
  }

  return (
    <div className="w-full lg:w-[42rem] p-4">
      {posts.map((post, index) => {
        if (posts.length === index + 1) {
          return (
            <div ref={lastPostElementRef} key={post.id}>
              <PostCard 
                post={post}
                onReportClick={onReportClick} 
                onDeleteClick={() => onDeleteClick(post.id, post.communityId)}
              />
            </div>
          );
        } else {
          return (
            <PostCard 
              key={post.id} 
              post={post}
              onReportClick={onReportClick}
              onDeleteClick={() => onDeleteClick(post.id, post.communityId)}
            />
          );
        }
      })}
    </div>
  );
}