import React, { useState, useEffect } from 'react';
import { db } from '../firebase.jsx';
import { collection, getDocs } from 'firebase/firestore';
import CommunityCard from '../components/CommunityCard.jsx'; // We will create this next
import { LoaderCircle } from 'lucide-react';

const DiscoverPage = () => {
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCommunities = async () => {
      setLoading(true);
      try {
        const querySnapshot = await getDocs(collection(db, "communities"));
        const communitiesList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setCommunities(communitiesList);
      } catch (error) {
        console.error("Error fetching communities: ", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCommunities();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold text-white mb-6">Discover Communities</h1>
      {loading ? (
        <div className="flex justify-center items-center h-64">
          <LoaderCircle className="w-12 h-12 text-purple-400 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {communities.length > 0 ? (
            communities.map(community => (
              <CommunityCard key={community.id} community={community} />
            ))
          ) : (
            <p className="text-gray-400 col-span-full text-center">No communities have been created yet.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default DiscoverPage;
    