import PostCard from "./PostCard.jsx";
import SkeletonPostCard from "./SkeletonPostCard.jsx";

export default function MainFeed({ posts, loading }) {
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
    return <p className="text-gray-400 text-center">No posts yet.</p>;
  }

  return (
    <div className="w-full lg:w-[42rem] p-4">
      {posts.map(post => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
}
