import React from "react";
import PostCard from "./PostCard.jsx";
import SkeletonPostCard from "./SkeletonPostCard.jsx";

export default function MainFeed({ posts, loading, onReportClick, onDeleteClick, lastPostElementRef, moderatorPermissionsMap, joinedCommunities }) {
  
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
    <div className="w-full p-4">
      {posts.map((post, index) => {
        // --- LOOK UP PERMISSIONS FOR THIS POST ---
        const permissions = moderatorPermissionsMap?.[post.communityId] || null;
        const isJoined = joinedCommunities.includes(post.communityId);
        // --- END LOOK UP ---
        
        const postCardProps = {
          post: post,
          onReportClick: onReportClick,
          onDeleteClick: () => onDeleteClick(post.id, post.communityId),
          moderatorPermissions: permissions, // <-- PASS SPECIFIC PERMISSIONS
        isJoined: isJoined
        };
        // If this is the last post in the array...
        if (posts.length === index + 1) {
          // ...render it inside a div with the special ref attached.
          return (
            <div ref={lastPostElementRef} key={post.id}>
              <PostCard {...postCardProps} />
            </div>
          )
        } else {
          // Otherwise, render it normally.
          return (
            <PostCard key={post.id} {...postCardProps} />
          )
        }
      })}
    </div>
  );
}