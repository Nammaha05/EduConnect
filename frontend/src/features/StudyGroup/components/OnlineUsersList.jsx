import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebase.jsx';
import { formatRelativeTime, isOnline } from '../utils/activityUtils.js';

const OnlineUsersList = ({ communityId }) => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Cache key for this community
  const cacheKey = `studyGroup_members_${communityId}`;
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes in milliseconds

  // Check if cached data is still valid
  const getCachedData = () => {
    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (!cached) return null;

      const { data, timestamp } = JSON.parse(cached);
      const now = Date.now();

      // Check if cache is less than 5 minutes old
      if (now - timestamp < CACHE_DURATION) {
        return data;
      }

      // Cache expired, remove it
      sessionStorage.removeItem(cacheKey);
      return null;
    } catch (error) {
      // Invalid cache, remove it
      sessionStorage.removeItem(cacheKey);
      return null;
    }
  };

  // Store data in cache - convert Firestore Timestamps to milliseconds
  const setCachedData = (data) => {
    try {
      // Convert Firestore Timestamps to milliseconds for caching
      const serializedData = data.map(member => ({
        ...member,
        lastActive: member.lastActive?.toMillis ? member.lastActive.toMillis() : member.lastActive
      }));

      const cacheData = {
        data: serializedData,
        timestamp: Date.now()
      };
      sessionStorage.setItem(cacheKey, JSON.stringify(cacheData));
    } catch (error) {
      // sessionStorage might be full or disabled
      console.warn('Failed to cache member data:', error);
    }
  };

  useEffect(() => {
    const fetchMembers = async () => {
      if (!communityId) return;

      // Check cache first
      const cachedData = getCachedData();
      if (cachedData) {
        // Convert cached timestamps back to Date objects
        const processedData = cachedData.map(member => ({
          ...member,
          lastActive: member.lastActive ? new Date(member.lastActive) : null
        }));
        setMembers(processedData);
        setLoading(false);
        return;
      }

      try {
        // Get all users who have this community in their joinedCommunitiesIDs
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('joinedCommunitiesIDs', 'array-contains', communityId));
        const snapshot = await getDocs(q);

        const memberList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        // Fetch last active timestamps for each member
        const membersWithActivity = await Promise.all(
          memberList.map(async (member) => {
            try {
              const lastActiveRef = doc(db, 'communities', communityId, 'lastActiveUsers', member.id);
              const lastActiveSnap = await getDoc(lastActiveRef);
              const lastActive = lastActiveSnap.exists() ? lastActiveSnap.data().lastActive : null;
              return { ...member, lastActive };
            } catch (error) {
              console.error(`Error fetching last active for ${member.id}:`, error);
              return { ...member, lastActive: null };
            }
          })
        );

        // Cache the fetched data
        setCachedData(membersWithActivity);
        setMembers(membersWithActivity);
      } catch (error) {
        console.error('Error fetching members:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMembers();
  }, [communityId]);

  if (loading) {
    return (
      <div className="p-4">
        <div className="text-sm text-gray-400 mb-2">Study Buddies - {members.length}</div>
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-6 bg-slate-700 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4">
        <div className="text-sm text-gray-400 mb-4">Study Buddies - {members.length}</div>
        <div className="space-y-2">
          {members.map((member) => (
            <div key={member.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-slate-700 transition-colors">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold overflow-hidden flex-shrink-0">
                {member.profilePictureUrl ? (
                  <img
                    src={member.profilePictureUrl}
                    alt={member.username || 'User'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback to initial if image fails to load
                      e.target.style.display = 'none';
                      e.target.parentElement.innerHTML = (member.username?.charAt(0).toUpperCase() || '?');
                      e.target.parentElement.className = 'w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0';
                    }}
                  />
                ) : (
                  <div className="w-full h-full bg-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {member.username?.charAt(0).toUpperCase() || '?'}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-gray-200 truncate">
                  {member.username || 'Anonymous'}
                </div>
                <div className={`text-xs ${isOnline(member.lastActive) ? 'text-green-400' : 'text-gray-400'}`}>
                  {isOnline(member.lastActive) ? 'Online' : formatRelativeTime(member.lastActive)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OnlineUsersList;
