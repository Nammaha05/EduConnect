import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase.jsx';
import { useAuth } from '../context/AuthContext';
import { Edit } from 'lucide-react';
import SkeletonCommunityRightSidebar from './SkeletonCommunityRightSidebar.jsx';

const CommunityRightSidebar = () => {
  const { communityId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [community, setCommunity] = useState(null);
  const [ownerUsername, setOwnerUsername] = useState('');
  const [moderatorUsernames, setModeratorUsernames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isTruncated, setIsTruncated] = useState(true);
  const [isOwner, setIsOwner] = useState(false);
  const [isJoined, setIsJoined] = useState(false);

  const MAX_DESCRIPTION_LENGTH = 150;

  useEffect(() => {
    const fetchCommunityAndUserData = async () => {
      if (!communityId || !currentUser) {
        setLoading(false);
        return;
      }
      try {
        const communityDocRef = doc(db, 'communities', communityId);
        const communityDocSnap = await getDoc(communityDocRef);

        if (!communityDocSnap.exists()) {
          setError('Community not found.');
          setLoading(false);
          return;
        }

        const communityData = communityDocSnap.data();
        setCommunity(communityData);

        const ownerId = communityData.ownerId;
        const moderatorIds = communityData.moderatorIds || [];

        const isUserOwner = ownerId === currentUser.uid;
        setIsOwner(isUserOwner);

        // Fetch owner username
        let currentOwnerUsername = '';
        if (isUserOwner) {
          currentOwnerUsername = 'you';
        } else if (ownerId) {
          const ownerDocRef = doc(db, 'users', ownerId);
          const ownerDocSnap = await getDoc(ownerDocRef);
          if (ownerDocSnap.exists()) {
            currentOwnerUsername = ownerDocSnap.data().username;
          }
        }
        setOwnerUsername(currentOwnerUsername);

        // Fetch moderator usernames
        const modUsernames = [];
        for (const modId of moderatorIds) {
          if (modId === currentUser.uid) continue; // skip current user if already "you"
          const modUserDocRef = doc(db, 'users', modId);
          const modUserDocSnap = await getDoc(modUserDocRef);
          if (modUserDocSnap.exists()) {
            modUsernames.push(modUserDocSnap.data().username);
          }
        }
        setModeratorUsernames([...new Set(modUsernames)]);
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load community data.');
      } finally {
        setLoading(false);
      }
    };

    fetchCommunityAndUserData();
  }, [communityId, currentUser]);

  useEffect(() => {
    const checkIfJoined = async () => {
      if (!currentUser || !communityId) return;
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        setIsJoined(Array.isArray(userData.joinedCommunitiesIDs) && userData.joinedCommunitiesIDs.includes(communityId));
      }
    };
    checkIfJoined();
  }, [currentUser, communityId]);

  const toggleTruncate = () => setIsTruncated(!isTruncated);
  const handleEditClick = () => navigate(`/app/community/${communityId}/edit`);
  const handleJoinStudyGroup = () => navigate(`/app/community/${communityId}/study-group`);

  if (loading) return <SkeletonCommunityRightSidebar />;
  if (error) return <p className="text-center mt-8 text-red-400">{error}</p>;
  if (!community) return null;

  const createdByText = ownerUsername ? `Created by ${ownerUsername}` : '';
  const descriptionText = community.description || '';
  const shouldTruncate = descriptionText.length > MAX_DESCRIPTION_LENGTH;
  const displayedDescription = shouldTruncate && isTruncated
    ? `${descriptionText.substring(0, MAX_DESCRIPTION_LENGTH)}...`
    : descriptionText;

  return (
    <aside className="w-80 sticky top-16 h-[calc(100vh-4rem)] p-4 hidden lg:block overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent hover:scrollbar-thumb-gray-500">
      {/* About Community */}
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 mb-4 border border-white/10">
        <h2 className="font-bold text-gray-200 text-lg mb-3">About Community</h2>
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-gray-200 text-xl">{community.communityName}</h3>
          {isOwner && (
            <button
              onClick={handleEditClick}
              className="text-gray-400 hover:text-white transition-colors focus:outline-none"
              aria-label="Edit community"
            >
              <Edit size={16} />
            </button>
          )}
        </div>
        {createdByText && <p className="text-xs text-gray-500 mb-2">{createdByText}</p>}
        <p className="text-sm text-gray-400 mb-4">{displayedDescription}</p>
        {shouldTruncate && (
          <button
            onClick={toggleTruncate}
            className="text-purple-400 hover:text-purple-300 transition-colors text-sm font-medium focus:outline-none"
          >
            {isTruncated ? 'View More' : 'View Less'}
          </button>
        )}

        <div className="flex justify-start gap-4 text-sm font-medium mt-4">
          <p>{community.postCount} Posts</p>
          <p>{community.numMembers} Members</p>
        </div>

        {community.rules?.length > 0 && (
          <div className="mt-4 border-t border-gray-700 pt-4">
            <h4 className="font-bold text-gray-200 text-md mb-2">Community Rules</h4>
            <ol className="list-decimal list-inside text-sm text-gray-400 space-y-2">
              {community.rules.map((rule, idx) => <li key={idx}>{rule}</li>)}
            </ol>
          </div>
        )}

        {moderatorUsernames.length > 0 && (
          <div className="mt-4 border-t border-gray-700 pt-4">
            <h4 className="font-bold text-gray-200 text-md mb-2">Moderators</h4>
            <div className="flex flex-wrap gap-x-2 text-sm text-gray-400">
              {moderatorUsernames.map((username, idx) => (
                <span key={idx} className="flex items-center text-sm font-medium">
                  m/{username}{idx < moderatorUsernames.length - 1 && ','}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Study Group */}
      {isJoined && (
        <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 mb-4 border border-white/10">
          <h2 className="font-bold text-gray-200 text-lg mb-3">Study Group</h2>
          <p className="text-sm text-gray-400 mb-4">Chat with community members in real-time</p>
          <button
            onClick={handleJoinStudyGroup}
            className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-colors duration-300"
          >
            Study Group
          </button>
        </div>
      )}

      {/* Footer */}
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 text-xs text-gray-400 border border-white/10">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <button className="hover:underline text-left">Help</button>
          <button className="hover:underline text-left">About</button>
          <button className="hover:underline text-left">Content Policy</button>
          <button className="hover:underline text-left">Privacy Policy</button>
        </div>
        <p className="mt-4">EduConnect © 2024. All rights reserved.</p>
      </div>
    </aside>
  );
};

export default CommunityRightSidebar;
