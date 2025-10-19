import React from "react";
import PostCard from "./PostCard.jsx";
// const mockPosts = [/* your sample posts array here */
//     {
//     id: 1,
//     type: 'text',
//     community: 'Calculus Crew',
//     author: 'mathwiz',
//     time: '2 hours ago',
//     title: 'Having trouble with Integration by Parts',
//     content: "Can anyone explain the LIATE rule for choosing 'u'? I keep getting stuck on problems involving logs and trig functions. It feels like I'm just guessing every time. Any tips or resources would be amazing!",
//     upvotes: 128,
//     comments: 42,
//   },
//   {
//     id: 4,
//     type: 'image',
//     community: 'Quantum Physics Fans',
//     author: 'AstroGirl',
//     time: '4 hours ago',
//     title: "First image from the James Webb Telescope's new deep field scan!",
//     content: "The level of detail is just breathtaking. Look at the gravitational lensing happening in the center. Mind-blowing stuff.",
//     imageUrl: 'https://placehold.co/600x400/0f172a/9333ea?text=JWST+Deep+Field',
//     upvotes: 542,
//     comments: 112,
//   },
//   {
//     id: 2,
//     type: 'text',
//     community: 'Java Developers',
//     author: 'CodeNinja',
//     time: '5 hours ago',
//     title: 'Is Spring Boot still the best choice for new microservices in 2024?',
//     content: "My team is starting a new project and we're debating between Spring Boot, Quarkus, and Micronaut. Performance and developer productivity are key. What are your experiences?",
//     upvotes: 256,
//     comments: 89,
//   },
//     {
//     id: 3,
//     type: 'text',
//     community: 'History Buffs',
//     author: 'HistoryExplorer',
//     time: '1 day ago',
//     title: 'The real impact of the Silk Road on cultural exchange',
//     content: "Beyond just trading goods like silk and spices, how did the Silk Road facilitate the spread of ideas, religions, and technologies between the East and West? Looking for some in-depth discussion.",
//     upvotes: 98,
//     comments: 15,
//   },
// ];

 export default function MainFeed({ posts, onReportClick, onDeleteClick }) {
    console.log("In MainFeed, is onReportClick a function?", typeof onReportClick); // Add this line

  if (!posts || posts.length === 0) {
    return <p className="text-gray-400 text-center">No posts yet.</p>;
  }
  return (
    <div className="w-full lg:w-[42rem] p-4">
      {posts.map(post => (
        <PostCard key={post.id} post={post}
         onReportClick={onReportClick}  onDeleteClick={() => onDeleteClick(post.id, post.communityId)}/*NEW: Pass it down to each PostCard *//>
      ))}
     </div>
   );
  
 }
