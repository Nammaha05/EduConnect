import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { db } from '../firebase.jsx';
// Import onSnapshot for real-time updates
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import SkeletonCommunityItem from './SkeletonCommunityItem.jsx';

const LLeftSideBar = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [joinedCommunities, setJoinedCommunities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) {
      setJoinedCommunities([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    
    // --- REAL-TIME LISTENER ---
    // This now subscribes to any changes in the user's document.
    const userDocRef = doc(db, 'users', currentUser.uid);
    const unsubscribe = onSnapshot(userDocRef, async (userDocSnap) => {
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        const communityIds = userData.joinedCommunitiesIDs || [];

        if (communityIds.length > 0) {
          // Fetch the details for each community ID
          const communityPromises = communityIds.map(id => getDoc(doc(db, 'communities', id)));
          const communityDocs = await Promise.all(communityPromises);
          
          const communities = communityDocs
            .filter(docSnap => docSnap.exists())
            .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
          
          setJoinedCommunities(communities);
        } else {
          setJoinedCommunities([]);
        }
      }
      setLoading(false);
    }, (error) => {
      console.error("Error listening to user document:", error);
      setLoading(false);
    });

    // This is a cleanup function. It stops listening when the component is no longer on the screen.
    return () => unsubscribe();
  }, [currentUser]); // The listener re-attaches if the user logs in or out.

  const handleCreateClick = () => {
    navigate('/app/create-community');
  };

  return (
  <aside className="w-64 sticky top-16 h-[calc(100vh-4rem)] p-4 hidden md:block">
<div className="bg-purple-200/30 backdrop-blur-sm rounded-lg p-4 h-full flex flex-col border border-black/10">
    <h2 className="font-bold text-black mb-4 text-lg">My Communities</h2>
    <nav className="flex-grow">
      {loading ? (
        <ul>
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonCommunityItem key={index} />
          ))}
        </ul>
      ) : (
        <ul>
          {joinedCommunities.length > 0 ? (
            joinedCommunities.map((community) => (
              <li key={community.id} className="mb-1">
                <Link
                  to={`/app/community/${community.id}`}
                  className="flex items-center gap-3 p-2 rounded-md text-black hover:bg-purple-200 hover:text-black transition-colors"
                >
                  <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                  {community.communityName}
                </Link>
              </li>
            ))
          ) : (
            <p className="text-sm text-black/60">You haven't joined any communities yet.</p>
          )}
        </ul>
      )}
    </nav>
    <div className="mt-4 flex flex-col gap-2">
      <Link 
        to="/app/discover"
        className="bg-purple-500 w-full text-black text-center font-semibold py-2 rounded-lg hover:bg-purple-600 transition-all duration-300 transform hover:scale-105"
      >
        Discover
      </Link>
      <button
        onClick={handleCreateClick}
        className="bg-purple-500 w-full text-black font-semibold py-2 rounded-lg hover:bg-purple-600 transition-colors"
      >
        Create
      </button>
    </div>
  </div>
</aside>
);
};

export default LLeftSideBar;
