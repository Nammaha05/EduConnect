import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  arrayUnion,
  arrayRemove,
  increment,
} from "firebase/firestore";
import { db, auth } from "../firebase"; // 👈 make sure this exports your Firestore instance
import { useAuth } from "../context/AuthContext";
import PostCard from "../components/PostCard.jsx";

// --- CONFIG ---
const POSTS_PER_PAGE = 10;

// --- REUSABLE SUB-COMPONENT ---
// const PostCard = ({ post }) => {
//   const formatTime = (timestamp) => {
//     if (!timestamp) return "Just now";
//     const date = timestamp.toDate();
//     return date.toLocaleDateString("en-US", {
//       year: "numeric",
//       month: "long",
//       day: "numeric",
//     });
//   };


  // return (
  //   <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg mb-4 border border-white/10 p-4">
  //     <p className="text-xs text-gray-400 mb-2">
  //       {/* Posted by {post.authorName || ("u/" + post.authorId?.slice(0, 8))} • {formatTime(post.createdAt)} */}
  //       <p className="text-xs text-gray-400 mb-2">
  //           Posted by u/{post.authorName || post.authorId?.slice(0, 8)} • {formatTime(post.createdAt)}
  //       </p>

  //     </p>
  //     <h3 className="text-lg font-bold mb-2 text-gray-100">{post.title}</h3>
  //     {post.imageUrl && (
  //       <div className="my-2 rounded-lg overflow-hidden max-h-96">
  //         <img
  //           src={post.imageUrl}
  //           alt={post.title}
  //           className="w-full h-full object-cover"
  //         />
  //       </div>
  //     )}
  //     <p className="text-gray-300 text-sm leading-relaxed mb-3">{post.content}</p>
  //   </div>
  // );

// --- MAIN COMPONENT ---
export default function CommunityPage() {
  const { communityId } = useParams(); // 👈 safer than props
  const [community, setCommunity] = useState(null);
  const [isJoined, setIsJoined] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { currentUser } = useAuth();


  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastVisible, setLastVisible] = useState(null);

  const navigate = useNavigate();
  const handleCreatePost = () => {
    navigate(`/create-post/${communityId}`);
  };

  const observer = useRef();

  // Infinite scroll observer
  const lastPostElementRef = useCallback(
    (node) => {
      if (isLoading) return;
      if (observer.current) observer.current.disconnect();

      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          fetchPosts();
        }
      });

      if (node) observer.current.observe(node);
    },
    [isLoading, hasMore]
  );

useEffect(() => {
  const fetchCommunity = async () => {
    try {
      const docRef = doc(db, "communities", communityId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setCommunity({ id: docSnap.id, ...docSnap.data() });
      }
    } catch (err) {
      console.error("Error fetching community:", err);
    }
  };

  fetchCommunity();
}, [communityId]);

// useEffect(() => {
//   const checkMembership = async () => {
//     if (!auth.currentUser) return;

//     const membersRef = collection(db, "communityMembers");
//     const q = query(
//       membersRef,
//       where("communityId", "==", communityId),
//       where("userId", "==", auth.currentUser.uid)
//     );

//     const snapshot = await getDocs(q);
//     setIsMember(!snapshot.empty);
//   };

//   checkMembership();
// }, [communityId]);

useEffect(() => {
  const checkIfJoined = async () => {
    if (!currentUser || !communityId) return;
    const userDocRef = doc(db, "users", currentUser.uid);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      const userData = userDocSnap.data();
      setIsJoined(Array.isArray(userData.joinedCommunitiesIDs) && userData.joinedCommunitiesIDs.includes(communityId));
    }
  };
  checkIfJoined();
}, [currentUser, communityId]);


  // Fetch posts
  const fetchPosts = useCallback(
    async (isInitialLoad = false) => {
      if (!hasMore && !isInitialLoad) return;
      //if (!community) return; // make sure community is loaded

      setIsLoading(true);
      try {
        const postsRef = collection(db, "posts");
        let q = query(
          postsRef,
          where("communityId", "==", communityId),
          orderBy("createdAt", "desc"),
          limit(POSTS_PER_PAGE)
        );

        if (!isInitialLoad && lastVisible) {
          q = query(
            postsRef,
            where("communityId", "==", communityId),
            orderBy("createdAt", "desc"),
            startAfter(lastVisible),
            limit(POSTS_PER_PAGE)
          );
        }

         
        console.log("Looking for posts in communityId:", communityId);
        // snapshot.docs.forEach((doc) => {
        //   console.log("Found doc:", doc.id, doc.data());
        // });



        const snapshot = await getDocs(q);

        // console.log("Docs returned:", snapshot.docs.length);
        // snapshot.docs.forEach(doc => console.log(doc.id, doc.data()));
        console.log("Docs returned:", snapshot.docs.length);
        snapshot.docs.forEach((doc) => {
            const data = doc.data();
            console.log("Found doc:", doc.id, data);
            console.log("Post communityId:", data.communityId, "vs route:", communityId);
        });

        const newPosts = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
           communityName: community?.communityName || communityId,
        }));

        // 
        const lastDoc = snapshot.docs.length > 0 
        ? snapshot.docs[snapshot.docs.length - 1] 
        : null;
        setLastVisible(lastDoc);

        setPosts((prev) =>
          isInitialLoad ? newPosts : [...prev, ...newPosts]
        );

        if (newPosts.length < POSTS_PER_PAGE) {
          setHasMore(false);
        }
      } catch (error) {
        console.error("Error fetching posts:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [db,community, communityId, lastVisible, hasMore]
  );

  // Initial load
  useEffect(() => {
    if (!community) return; // wait until community is loaded
    setPosts([]);
    setLastVisible(null);
    setHasMore(true);
    fetchPosts(true);
  }, [communityId, community]);

  // after your "Initial load" useEffect
// useEffect(() => {
//   if (community) {
//     setPosts((prev) =>
//       prev.map((p) => ({
//         ...p,
//         communityName: community.communityName, // overwrite ID with the real name
//       }))
//     );
//   }
// }, [community]);
useEffect(() => {
  if (community) {
    setPosts((prev) =>
      prev.map((p) => ({
        ...p,
        communityName: community.communityName, // overwrite ID with the real name
      }))
    );
  }
}, [community]);



const handleJoinLeave = async () => {
  if (!currentUser || isProcessing) return;
  setIsProcessing(true);

  const userDocRef = doc(db, "users", currentUser.uid);
  const communityDocRef = doc(db, "communities", communityId);

  try {
    if (isJoined) {
      await updateDoc(userDocRef, {
        joinedCommunitiesIDs: arrayRemove(communityId),
      });
      await updateDoc(communityDocRef, { numMembers: increment(-1) });
      setIsJoined(false);
    } else {
      await updateDoc(userDocRef, {
        joinedCommunitiesIDs: arrayUnion(communityId),
      });
      await updateDoc(communityDocRef, { numMembers: increment(1) });
      setIsJoined(true);
    }
  } catch (error) {
    console.error("Error joining/leaving community:", error);
  } finally {
    setIsProcessing(false);
  }
};



  return (
    
      <div className="w-full lg:w-[42rem] p-4 text-white">
        {/* <h1 className="text-3xl font-bold mb-4">
          Community Feed for {communityId}
        </h1> */}
        <div className="bg-slate-900 rounded-lg p-6 mb-6 border border-white/10">
          <div className="h-24 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg mb-4"></div>
          <h1 className="text-2xl font-bold mb-2">
              {community ? community.communityName : "Loading..."}
          </h1>
          <p className="text-gray-400 mb-4">
              {community ? community.description : "Fetching description..."}
          </p>
          <div className="flex gap-2">
              {/* <button
                  onClick={() => setIsMember(!isMember)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white font-medium"
              >
                  {isMember ? "Leave" : "Join"}
              </button> */}
              {/* <button
                  onClick={isMember ? handleLeave : handleJoin}
                  className={`px-4 py-2 rounded-lg text-white font-medium ${
                      isMember ? "bg-gray-600 hover:bg-gray-500" : "bg-indigo-600 hover:bg-indigo-500"
                  }`}
              >
                  {isMember ? "Joined" : "Join"}
              </button> */}
              <button
              onClick={handleJoinLeave}
              disabled={isProcessing || community?.ownerId === currentUser?.uid}
              className={`px-4 py-2 rounded-lg font-medium transition-colors duration-300 ${
                  isJoined
                  ? "bg-gray-700 text-gray-300 flex items-center justify-center gap-2"
                  : "bg-indigo-600 hover:bg-indigo-500 text-white"
              } ${isProcessing || community?.ownerId === currentUser?.uid ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                  {isJoined ? "Joined" : "Join"}
              </button>


              <button onClick={() => navigate(`/app/create-post/${communityId}`)} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium">
                  Create Post
              </button>
          </div>
      </div>



        {posts.map((post, index) =>
          posts.length === index + 1 ? (
            <div ref={lastPostElementRef} key={post.id}>
              <PostCard post={post} />
            </div>
          ) : (
            <PostCard key={post.id} post={post} />
          )
        )}

        {isLoading && (
          <p className="text-center text-gray-400 py-4">Loading more posts...</p>
        )}
        {!hasMore && posts.length > 0 && (
          <p className="text-center text-gray-500 py-4">You've reached the end!</p>
        )}
        {!isLoading && posts.length === 0 && (
          <p className="text-center text-gray-500 py-4">
            No posts in this community yet. Be the first!
          </p>
        )}
      </div>
    
  );
}
