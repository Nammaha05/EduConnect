import React, { useState, useEffect } from 'react';
import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../../firebase';

const PollMessage = ({ pollData, messageId, currentUserId, communityId }) => {
  const [votes, setVotes] = useState({});
  const [userVote, setUserVote] = useState(null);
  const [totalVotes, setTotalVotes] = useState(0);
  const [hasEnded, setHasEnded] = useState(false);

  useEffect(() => {
    // Check if poll has ended
    if (pollData.pollEndsAt) {
      const endTime = pollData.pollEndsAt.toDate ? pollData.pollEndsAt.toDate() : new Date(pollData.pollEndsAt);
      setHasEnded(new Date() > endTime);
    }

    // Listen to votes
    const votesRef = collection(db, 'communities', communityId, 'studyGroupMessages', messageId, 'votes');
    const unsubscribe = onSnapshot(votesRef, (snapshot) => {
      const votesData = {};
      let total = 0;

      snapshot.docs.forEach(doc => {
        const vote = doc.data();
        if (vote.userId === currentUserId) {
          setUserVote(vote.optionIds || [vote.optionId]);
        }

        if (pollData.pollMultiple) {
          // Multiple choice: count each option separately
          vote.optionIds?.forEach(optionId => {
            votesData[optionId] = (votesData[optionId] || 0) + 1;
            total += 1;
          });
        } else {
          // Single choice
          const optionId = vote.optionId || vote.optionIds?.[0];
          if (optionId) {
            votesData[optionId] = (votesData[optionId] || 0) + 1;
            total += 1;
          }
        }
      });

      setVotes(votesData);
      setTotalVotes(total);
    });

    return () => unsubscribe();
  }, [messageId, currentUserId, communityId, pollData.pollMultiple]);

  const handleVote = async (optionId) => {
    if (hasEnded || !currentUserId) return;

    const voteRef = doc(db, 'communities', communityId, 'studyGroupMessages', messageId, 'votes', currentUserId);

    if (pollData.pollMultiple) {
      // Multiple choice
      const currentVotes = userVote || [];
      const newVotes = currentVotes.includes(optionId)
        ? currentVotes.filter(id => id !== optionId)
        : [...currentVotes, optionId];

      if (newVotes.length > 0) {
        await setDoc(voteRef, {
          userId: currentUserId,
          optionIds: newVotes,
          votedAt: new Date()
        });
      } else {
        // Remove vote if no options selected
        await deleteDoc(voteRef);
      }
    } else {
      // Single choice
      if (userVote && userVote.includes(optionId)) {
        // User clicked their current selection - remove vote
        await deleteDoc(voteRef);
      } else {
        // User selected a different option
        await setDoc(voteRef, {
          userId: currentUserId,
          optionId: optionId,
          votedAt: new Date()
        });
      }
    }
  };

  const getVotePercentage = (optionId) => {
    if (totalVotes === 0) return 0;
    return Math.round((votes[optionId] || 0) / totalVotes * 100);
  };

  const isSelected = (optionId) => {
    return userVote?.includes(optionId) || false;
  };

  return (
    <div className="space-y-3 p-4 bg-slate-700/50 rounded-lg border border-slate-600">
      {/* Poll Question */}
      <div className="flex items-center space-x-2">
        <svg className="w-5 h-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
          <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
        </svg>
        <h4 className="font-semibold text-gray-200">{pollData.pollQuestion}</h4>
        {hasEnded && (
          <span className="text-xs bg-red-600 text-white px-2 py-1 rounded">Ended</span>
        )}
      </div>

      {/* Poll Options */}
      <div className="space-y-2">
        {pollData.pollOptions?.map((option) => {
          const percentage = getVotePercentage(option.id);
          const selected = isSelected(option.id);
<<<<<<< Updated upstream
=======
          const isWinning = hasEnded && percentage === Math.max(...pollData.pollOptions.map(opt => getVotePercentage(opt.id)));
>>>>>>> Stashed changes

          return (
            <div
              key={option.id}
              className={`relative p-3 rounded-lg border transition-all cursor-pointer ${
                selected
                  ? 'bg-indigo-600/20 border-indigo-500'
                  : hasEnded
<<<<<<< Updated upstream
                    ? 'bg-slate-600 border-slate-500'
=======
                    ? isWinning
                      ? 'bg-gradient-to-r from-yellow-600/20 to-orange-600/20 border-yellow-500 shadow-lg shadow-yellow-500/50'
                      : 'bg-slate-600 border-slate-500'
>>>>>>> Stashed changes
                    : 'bg-slate-600 border-slate-500 hover:bg-slate-500'
              }`}
              onClick={() => !hasEnded && handleVote(option.id)}
            >
              {/* Progress bar background */}
              <div className="absolute inset-0 bg-slate-700 rounded-lg opacity-50" />

              {/* Progress bar fill */}
              <div
<<<<<<< Updated upstream
                className="absolute inset-0 bg-indigo-600/30 rounded-lg transition-all duration-300"
=======
                className={`absolute inset-0 rounded-lg transition-all duration-300 ${
                  isWinning && hasEnded ? 'bg-gradient-to-r from-yellow-500 to-orange-500' : 'bg-indigo-600/30'
                }`}
>>>>>>> Stashed changes
                style={{ width: `${percentage}%` }}
              />

              {/* Content */}
              <div className="relative flex items-center justify-between">
<<<<<<< Updated upstream
                <span className={`font-medium ${selected ? 'text-indigo-200' : 'text-gray-200'}`}>
                  {option.text}
=======
                <span className={`font-medium ${selected ? 'text-indigo-200' : isWinning && hasEnded ? 'text-yellow-200' : 'text-gray-200'}`}>
                  {option.text}
                  {isWinning && hasEnded && <span className="ml-2 text-yellow-400">🏆</span>}
>>>>>>> Stashed changes
                </span>
                <div className="flex items-center space-x-2">
                  {selected && (
                    <svg className="w-4 h-4 text-indigo-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
<<<<<<< Updated upstream
                  <span className="text-sm text-gray-400">
=======
                  <span className={`text-sm ${isWinning && hasEnded ? 'text-yellow-300 font-semibold' : 'text-gray-400'}`}>
>>>>>>> Stashed changes
                    {votes[option.id] || 0} ({percentage}%)
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Poll Footer */}
      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>{totalVotes} vote{totalVotes !== 1 ? 's' : ''}</span>
        {pollData.pollEndsAt && (
          <span>
            {hasEnded ? 'Ended' : 'Ends'} {pollData.pollEndsAt.toDate ? pollData.pollEndsAt.toDate().toLocaleString() : new Date(pollData.pollEndsAt).toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
};

export default PollMessage;
