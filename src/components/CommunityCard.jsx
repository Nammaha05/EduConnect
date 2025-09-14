import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, arrayUnion, arrayRemove, increment } from 'firebase/firestore';
import { Users, Check } from 'lucide-react';
import { Link } from 'react-router-dom';

const CommunityCard = ({ community }) => {
  const { currentUser } = useAuth();
  const [isJoined, setIsJoined] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  useEffect(() => {
    const checkIfJoined = async () => {
      if (!currentUser) return;
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        setIsJoined(userData.joinedCommunitiesIDs?.includes(community.id));
      }
    };
    checkIfJoined();
  }, [currentUser, community.id]);

  const handleJoinLeave = async () => {
    if (!currentUser || isProcessing) return;
    setIsProcessing(true);
    const userDocRef = doc(db, 'users', currentUser.uid);
    const communityDocRef = doc(db, 'communities', community.id);
    try {
      if (isJoined) {
        await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayRemove(community.id) });
        await updateDoc(communityDocRef, { numMembers: increment(-1) });
        setIsJoined(false);
      } else {
        await updateDoc(userDocRef, { joinedCommunitiesIDs: arrayUnion(community.id) });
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
    <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-6 flex flex-col justify-between border border-white/10 transition-all duration-300 hover:border-purple-500/50">
      <div>
        <Link to={`/app/community/${community.id}`}>
          <h3 className="text-xl font-bold text-white mb-2 hover:underline ">{community.communityName}</h3>
        </Link>
        <p className="text-sm text-gray-400 mb-4 h-[4.5rem] line-clamp-3">
          {community.description}
        </p>
        <div className="flex items-center text-sm text-gray-400 mb-4">
          <Users size={16} className="mr-2" />
          <span>{community.numMembers} Members</span>
        </div>
      </div>
      <button
        onClick={handleJoinLeave}
        disabled={isProcessing || community.ownerId === currentUser?.uid}
        className={`w-full font-semibold py-2 rounded-lg transition-colors duration-300 ${isJoined ? 'bg-gray-700 text-gray-300 flex items-center justify-center gap-2' : 'bg-purple-600 text-white hover:bg-purple-700'} ${isProcessing || community.ownerId === currentUser?.uid ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isJoined ? <><Check size={18}/> Joined</> : 'Join'}
      </button>
    </div>
  );
};

export default CommunityCard;