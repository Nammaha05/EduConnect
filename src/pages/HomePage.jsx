import React, { useState, useEffect } from "react";
import MainFeed from "../components/MainFeed";
import { collection, query, where, or, orderBy, limit, getDocs, getDoc, doc, startAfter } from "firebase/firestore";
import { db, auth } from "../firebase"; // make sure you have this
import { onAuthStateChanged } from "firebase/auth";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const [posts, setPosts] = useState([]);
  const [lastDoc, setLastDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const { currentUser } = useAuth(); 

  // useEffect(() => {
  //   const unsubscribe = onAuthStateChanged(auth, async (user) => {
  //     if (!user) return;

  //     // fetch user profile to get joined communities + selected tags
  //     const userSnap = await getDocs(query(collection(db, "users"), where("uid", "==", user.uid)));
  //     if (userSnap.empty) return;
  //     const userData = userSnap.docs[0].data();

  //     const joinedCommunities = userData.joinedCommunitiesIDs || [];
  //     const selectedTags = userData.selectedTags || [];

  //     await loadPosts(joinedCommunities, selectedTags);
  //   });

  //   return () => unsubscribe();
  // }, []);

//   
useEffect(() => {
  const fetchPosts = async () => {
    if (!currentUser) return;

    try {
      // 1. get user data
      const userDocRef = doc(db, "users", currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) return;

      const userData = userDocSnap.data();
      const joinedCommunities = userData.joinedCommunitiesIDs
        ? Object.values(userData.joinedCommunitiesIDs) // <-- convert object to array
        : [];
      const selectedTags = userData.selectedTags || [];

      console.log("joinedCommunities:", joinedCommunities);
      console.log("selectedTags:", selectedTags);

      // 2. build query
      const postsRef = collection(db, "posts");
      let postsArray = [];

      // --- Query by communities ---
      if (joinedCommunities.length > 0) {
        const communityQuery = query(
          postsRef,
          where("communityId", "in", joinedCommunities.slice(0, 10)),
          orderBy("createdAt", "desc"),
          limit(5)
        );
        const snap = await getDocs(communityQuery);
        postsArray = [...postsArray, ...snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))];
      }

      // --- Query by tags ---
      if (selectedTags.length > 0) {
        const tagQuery = query(
          postsRef,
          where("tags", "array-contains-any", selectedTags.slice(0, 10)),
          orderBy("createdAt", "desc"),
          limit(5)
        );
        const snap = await getDocs(tagQuery);
        postsArray = [...postsArray, ...snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))];
      }

      // --- Attach community names ---
const postsWithNames = await Promise.all(
  postsArray.map(async (post) => {
    if (!post.communityName) {
      const commSnap = await getDoc(doc(db, "communities", post.communityId));
      return {
        ...post,
        communityName: commSnap.exists() ? commSnap.data().communityName : post.communityId
      };
    }
    return post;
  })
);


      // --- Remove duplicates + sort by createdAt ---
      const uniquePosts = postsWithNames.filter(
        (post, index, self) => index === self.findIndex(p => p.id === post.id)
      );
      uniquePosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());

      setPosts(uniquePosts); // ✅ update state so MainFeed sees 
      
      setLoading(false);
    } catch (err) {
      console.error("Error fetching posts:", err);
    }
  };

  fetchPosts();
}, [currentUser]);



  const loadPosts = async (joinedCommunities, selectedTags) => {
  setLoading(true);

  let postsArray = [];

  // --- Query 1: by communities ---
  if (joinedCommunities.length > 0) {
    const communityQuery = query(
      collection(db, "posts"),
      where("communityId", "in", joinedCommunities.slice(0, 10)), // Firestore limit
      orderBy("createdAt", "desc"),
      limit(5)
    );
    const snap = await getDocs(communityQuery);
    postsArray = [...postsArray, ...snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))];
  }

  // --- Query 2: by tags ---
  if (selectedTags.length > 0) {
    const tagQuery = query(
      collection(db, "posts"),
      where("tags", "array-contains-any", selectedTags.slice(0, 10)), // Firestore limit
      orderBy("createdAt", "desc"),
      limit(5)
    );
    const snap = await getDocs(tagQuery);
    postsArray = [...postsArray, ...snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))];
  }

  // --- Merge + sort by createdAt ---
  const uniquePosts = postsArray.filter(
    (post, index, self) => index === self.findIndex((p) => p.id === post.id)
  );

  uniquePosts.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());

  setPosts(uniquePosts);
  setLoading(false);
};


  return (
    <div>
      <MainFeed posts={posts} />
      {loading && <p className="text-gray-400 text-center">Loading...</p>}
      {!hasMore && <p className="text-gray-500 text-center">No more posts</p>}
    </div>
  );
}
