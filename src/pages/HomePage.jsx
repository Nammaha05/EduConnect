import React from 'react';

// --- MOCK DATA & CONFIGURATION ---
const joinedCommunities = [
  { name: 'Calculus Crew', href: '#' },
  { name: 'Java Developers', href: '#' },
  { name: 'History Buffs', href: '#' },
  { name: 'Quantum Physics Fans', href: '#' },
  { name: 'Creative Writing', href: '#' },
];

const mockPosts = [
  {
    id: 1,
    type: 'text',
    community: 'Calculus Crew',
    author: 'mathwiz',
    time: '2 hours ago',
    title: 'Having trouble with Integration by Parts',
    content: "Can anyone explain the LIATE rule for choosing 'u'? I keep getting stuck on problems involving logs and trig functions. It feels like I'm just guessing every time. Any tips or resources would be amazing!",
    upvotes: 128,
    comments: 42,
  },
  {
    id: 4,
    type: 'image',
    community: 'Quantum Physics Fans',
    author: 'AstroGirl',
    time: '4 hours ago',
    title: "First image from the James Webb Telescope's new deep field scan!",
    content: "The level of detail is just breathtaking. Look at the gravitational lensing happening in the center. Mind-blowing stuff.",
    imageUrl: 'https://placehold.co/600x400/0f172a/9333ea?text=JWST+Deep+Field',
    upvotes: 542,
    comments: 112,
  },
  {
    id: 2,
    type: 'text',
    community: 'Java Developers',
    author: 'CodeNinja',
    time: '5 hours ago',
    title: 'Is Spring Boot still the best choice for new microservices in 2024?',
    content: "My team is starting a new project and we're debating between Spring Boot, Quarkus, and Micronaut. Performance and developer productivity are key. What are your experiences?",
    upvotes: 256,
    comments: 89,
  },
    {
    id: 3,
    type: 'text',
    community: 'History Buffs',
    author: 'HistoryExplorer',
    time: '1 day ago',
    title: 'The real impact of the Silk Road on cultural exchange',
    content: "Beyond just trading goods like silk and spices, how did the Silk Road facilitate the spread of ideas, religions, and technologies between the East and West? Looking for some in-depth discussion.",
    upvotes: 98,
    comments: 15,
  },
];


// --- ICON COMPONENTS (from lucide-react) ---
// Using inline SVGs for compatibility and to avoid external dependencies in the preview.
const SearchIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>;
const BellIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>;
const MailIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>;
const UserIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>;
const ArrowBigUpIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l7 7h-4v6h-6v-6H5l7-7z"/></svg>;
const ArrowBigDownIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5l-7-7h4v-6h6v6h4l-7 7z"/></svg>;
const MessageSquareIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
const ShareIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/></svg>;


// --- SUB-COMPONENTS ---

// Card component for a single post in the feed
const PostCard = ({ post }) => {
  return (
    <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg mb-4 border border-white/10 transition-all duration-300 hover:border-purple-500/50 flex flex-col gap-3 p-4">
      {/* Content section */}
      <div className="flex-grow">
        <p className="text-xs text-gray-400 mb-2">
          Posted in <a href="#" className="font-semibold text-purple-400 hover:underline">r/{post.community}</a> by u/{post.author} • {post.time}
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
};


// Center column: The main, scrollable post feed
const MainFeed = () => {
  return (
    <div className="w-full lg:w-[42rem] p-4">
      {mockPosts.map(post => (
        <PostCard key={post.id} post={post} />
      ))}
    </div>
  );
};

// Left column: Navigation for communities
const LeftSidebar = () => {
  return (
    <aside className="w-64 sticky top-16 h-[calc(100vh-4rem)] p-4">
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 h-full flex flex-col border border-white/10">
        <h2 className="font-bold text-gray-200 mb-4 text-lg">My Communities</h2>
        <nav className="flex-grow">
          <ul>
            {joinedCommunities.map((community) => (
              <li key={community.name} className="mb-1">
                <a href={community.href} className="flex items-center gap-3 p-2 rounded-md text-gray-300 hover:bg-gray-700 hover:text-white transition-colors">
                  <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                  {community.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-4 flex flex-col gap-2">
            <button className="bg-purple-600 w-full text-white font-semibold py-2 rounded-lg hover:bg-purple-700 transition-all duration-300 transform hover:scale-105">
                Discover
            </button>
            <button className="bg-gray-700 w-full text-white font-semibold py-2 rounded-lg hover:bg-gray-600 transition-colors">
                Create
            </button>
        </div>
      </div>
    </aside>
  );
};

// Right column: Home info, trending topics, etc.
const RightSidebar = () => {
    return (
        <aside className="w-80 sticky top-16 h-[calc(100vh-4rem)] p-4">
            {/* Home Card */}
            <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 mb-4 border border-white/10">
                <h2 className="font-bold text-gray-200 text-lg mb-3">Home</h2>
                <p className="text-sm text-gray-400 mb-4">Your personal EduConnect frontpage. Come here to check in with your favorite communities.</p>
                <div className="flex flex-col gap-2">
                    <button className="bg-purple-600 w-full text-white font-semibold py-2 rounded-full hover:bg-purple-700 transition-colors">Create Post</button>
                </div>
            </div>
            
            {/* Footer Card */}
            <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 text-xs text-gray-400 border border-white/10">
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                    <a href="#" className="hover:underline">Help</a>
                    <a href="#" className="hover:underline">About</a>
                    <a href="#" className="hover:underline">Content Policy</a>
                    <a href="#" className="hover:underline">Privacy Policy</a>
                </div>
                <p className="mt-4">EduConnect © 2024. All rights reserved.</p>
            </div>
        </aside>
    );
};


// Top bar: Persistent header with logo, search, and icons
const Header = () => {
  return (
    <header className="fixed top-0 left-0 right-0 bg-gray-800/80 backdrop-blur-sm border-b border-gray-700 h-16 flex items-center justify-between px-4 sm:px-6 z-50">
      <a href="HomePage.jsx" className="flex items-center gap-2">
        <div className="text-purple-400 hidden sm:block">
             <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-graduation-cap"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
        </div>
        <h1 className="text-xl font-bold text-gray-100">EduConnect</h1>
      </a>

      <div className="relative w-full max-w-md hidden md:block">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <SearchIcon />
        </div>
        <input
          type="text"
          placeholder="Search communities, posts..."
          className="bg-gray-700 w-full rounded-full pl-12 pr-4 py-2.5 text-gray-200 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
        />
      </div>

      <div className="flex items-center gap-2">
        <button className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0"><MessageSquareIcon /></button>
        <button className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0"><BellIcon /></button>
        <button className="p-2 rounded-full text-gray-300 hover:bg-gray-700 hover:text-white transition-colors border-none outline-none focus:outline-none ring-0 focus:ring-0"><UserIcon /></button>
      </div>
    </header>
  );
};

// --- MAIN APP COMPONENT ---
// This is the main component that assembles the page layout.
export default function App() {
  return (
    <div className="bg-gradient-to-br from-[#0f172a] via-[#020617] to-[#4a044e] text-gray-200 min-h-screen font-sans relative overflow-hidden">
      {/* A style tag is used here to define the keyframes for the floating animation */}
      <style>{`
        @keyframes float {
          0% { transform: translateY(0px) rotate(0deg); opacity: 0.1; }
          50% { transform: translateY(-20px) rotate(180deg); opacity: 0.2; }
          100% { transform: translateY(0px) rotate(360deg); opacity: 0.1; }
        }
        .animate-float {
          animation: float 30s ease-in-out infinite;
        }
        .animation-delay-1 { animation-delay: -8s; }
        .animation-delay-2 { animation-delay: -15s; }
        .animation-duration-slow { animation-duration: 45s; }
      `}</style>

      {/* Container for the decorative, floating background shapes */}
      {/* { <div aria-hidden="true" className="absolute inset-0 -z-0 overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[28rem] h-[28rem] bg-blue-900/20 rounded-full filter blur-2xl animate-float ring-1 ring-white/10"></div>
        
        <div className="absolute bottom-[5%] right-[5%] w-[70rem] h-[70rem] 
                bg-fuchsia-900/5 rounded-full filter blur-[120px] 
                animate-float ring-1 ring-white/5"></div>

        <div className="absolute top-1/4 left-1/3 w-80 h-80 bg-indigo-800/30 rounded-full filter blur-2xl animate-float animation-delay-2 ring-1 ring-white/10"></div>
      </div> } */}
      {/* Top Blob (warm glow) */}
<div className="absolute top-[-10%] left-[20%] w-[70rem] h-[70rem] bg-fuchsia-600/20 rounded-full blur-[200px]"></div>

{/* Mid Blob (soft blue center) */}
<div className="absolute top-[40%] left-[50%] w-[60rem] h-[60rem] bg-blue-700/15 rounded-full blur-[180px]"></div>

{/* Bottom Blob (deep indigo footer glow) */}
<div className="absolute bottom-[-15%] right-[10%] w-[75rem] h-[75rem] bg-indigo-900/20 rounded-full blur-[220px]"></div>


      


      <Header />
      <main className="flex justify-center max-w-screen-xl mx-auto pt-16 relative z-10">
        <LeftSidebar />
        <MainFeed />
        <RightSidebar />
      </main>
    </div>
  );
}


