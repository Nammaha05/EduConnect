import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { db } from '../firebase.jsx';
// Import onSnapshot for real-time updates
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

const LeftSideBar = () => {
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
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 h-full flex flex-col border border-white/10">
        <h2 className="font-bold text-gray-200 mb-4 text-lg">My Communities</h2>
        <nav className="flex-grow">
          {loading ? (
            <p className="text-gray-400">Loading...</p>
          ) : (
            <ul>
              {joinedCommunities.length > 0 ? (
                joinedCommunities.map((community) => (
                  <li key={community.id} className="mb-1">
                    <Link to={`/app/community/${community.id}`} className="flex items-center gap-3 p-2 rounded-md text-gray-300 hover:bg-gray-700 hover:text-white transition-colors">
                      <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                      {community.communityName}
                    </Link>
                  </li>
                ))
              ) : (
                <p className="text-sm text-gray-400">You haven't joined any communities yet.</p>
              )}
            </ul>
          )}
        </nav>
        <div className="mt-4 flex flex-col gap-2">
          <Link 
            to="/app/discover"
            className="bg-purple-600 w-full text-white text-center font-semibold py-2 rounded-lg hover:bg-purple-700 transition-all duration-300 transform hover:scale-105"
          >
            Discover
          </Link>
          <button
            onClick={handleCreateClick}
            className="bg-gray-700 w-full text-white font-semibold py-2 rounded-lg hover:bg-gray-600 transition-colors"
          >
            Create
          </button>
        </div>
      </div>
    </aside>
  );
};

export default LeftSideBar;