import { 
  ArrowBigUpIcon, 
  ArrowBigDownIcon, 
  MessageSquareIcon, 
  ShareIcon 
} from "../icons/index.jsx";




export default function PostCard ({ post }) {
  const formatTime = (timestamp) => {
  if (!timestamp) return "Just now";
    try {
      const date = timestamp.toDate(); // Firestore Timestamp → JS Date
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
    return "Just now";
    }
  };
    return (
    <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg mb-4 border border-white/10 transition-all duration-300 hover:border-purple-500/50 flex flex-col gap-3 p-4">
      {/* Content section */}
      <div className="flex-grow">
        <p className="text-xs text-gray-400 mb-2">
          Posted in <a href="#" className="font-semibold text-purple-400 hover:underline">r/{post.communityName}</a> by u/{post.authorName || post.authorId?.slice(0, 8)} • {formatTime(post.createdAt)}
        </p>
        <h3 className="text-lg font-bold mb-2 text-gray-100">{post.title}</h3>
        
        {post.type === 'image' && post.imageUrl && (
            <div className="my-2 rounded-lg overflow-hidden max-h-96">
                <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover"/>
            </div>
        )}
        <p className="text-gray-300 text-sm leading-relaxed mb-3">
          {post.content}
        </p>
        
        <div className="flex items-center gap-4 text-gray-400">
           {/* Voting section - now at the bottom */}
          <div className="flex items-center gap-1 bg-gray-700/50 px-2 py-1 rounded-full">
            <button className="p-1 rounded-full hover:bg-gray-600 text-gray-400 hover:text-green-500 transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0"><ArrowBigUpIcon /></button>
            <span className="font-bold text-xs text-gray-200">{post.upvotes}</span>
            <button className="p-1 rounded-full hover:bg-gray-600 text-gray-400 hover:text-red-500 transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0"><ArrowBigDownIcon /></button>
          </div>

          <button className="flex items-center gap-2 hover:bg-gray-700/50 px-3 py-2 rounded-full cursor-pointer transition-colors text-sm font-medium border-none outline-none focus:outline-none ring-0 focus:ring-0">
            <MessageSquareIcon />
            <span>{post.comments} Comments</span>
          </button>
          <button className="flex items-center gap-2 hover:bg-gray-700/50 px-3 py-2 rounded-full cursor-pointer transition-colors text-sm font-medium border-none outline-none focus:outline-none ring-0 focus:ring-0">
            <ShareIcon />
            <span>Share</span>
          </button>
        </div>
      </div>
    </div>
  );
}