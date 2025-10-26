import React, { useState, useEffect } from 'react';
import { db } from '../firebase.jsx';
import { collection, onSnapshot, query, orderBy, where } from 'firebase/firestore';
import CommunityCard from '../components/CommunityCard.jsx';
import { Search, LoaderCircle } from 'lucide-react';

const CommunitiesExplorePage = () => {
  const [communities, setCommunities] = useState([]);
  const [filteredCommunities, setFilteredCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Computer Science', 'Medical Sciences', 'Business Majors', 'Engineering Exchange'];

  useEffect(() => {
    const communitiesRef = collection(db, 'communities');
    const unsubscribe = onSnapshot(communitiesRef, (snapshot) => {
      const communitiesList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      setCommunities(communitiesList);
      setFilteredCommunities(communitiesList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let filtered = communities;

    if (selectedCategory !== 'All') {
      filtered = filtered.filter(community => community.category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(community =>
        community.communityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (community.description && community.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredCommunities(filtered);
  }, [communities, searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#4c3a7a] via-[#5c4a8d] to-[#3a2a60] text-white">
      {/* Hero Section */}
      <section className="py-24 px-6">
        <div className="container mx-auto text-center">
          <h1 className="text-5xl md:text-7xl font-extrabold mb-6">Explore All Communities</h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto mb-12">
            Discover vibrant communities where students connect, learn, and grow together. Find your academic tribe.
          </p>

          {/* Search Bar */}
          <div className="relative max-w-md mx-auto mb-8">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search communities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-full text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap justify-center gap-2 mb-12">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  selectedCategory === category
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/10 text-gray-300 hover:bg-white/20'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Communities Grid */}
      <section className="pb-24 px-6">
        <div className="container mx-auto">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <LoaderCircle className="w-12 h-12 text-purple-400 animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCommunities.length > 0 ? (
                filteredCommunities.map(community => (
                  <CommunityCard key={community.id} community={community} variant="landing" />
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <p className="text-gray-400 text-lg">No communities found matching your criteria.</p>
                  <p className="text-gray-500">Try adjusting your search or category filter.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default CommunitiesExplorePage;
