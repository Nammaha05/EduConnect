import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../../firebase.jsx';

/**
 * Updates the last active timestamp for a user in a specific community
 * @param {string} communityId - The community ID
 * @param {string} userId - The user ID
 */
export const updateLastActive = async (communityId, userId) => {
  if (!communityId || !userId) return;

  try {
    const lastActiveRef = doc(db, 'communities', communityId, 'lastActiveUsers', userId);
    await setDoc(lastActiveRef, {
      lastActive: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    console.error('Error updating last active:', error);
  }
};

/**
 * Formats a timestamp into a relative time string
 * @param {Date|number} timestamp - The timestamp to format
 * @returns {string} - Formatted relative time
 */
export const formatRelativeTime = (timestamp) => {
  if (!timestamp) return 'Never seen';

  const now = new Date();
  const time = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const diffMs = now - time;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Active now';
  if (diffMins < 60) return `Active ${diffMins} min ago`;
  if (diffHours < 24) return `Active ${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `Active ${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

  return time.toLocaleDateString();
};

/**
 * Checks if a user is considered "online" (active within 10 minutes)
 * @param {Date|number} timestamp - The last active timestamp
 * @returns {boolean} - True if online
 */
export const isOnline = (timestamp) => {
  if (!timestamp) return false;

  const now = new Date();
  const time = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const diffMs = now - time;
  const diffMins = diffMs / (1000 * 60);

  return diffMins <= 10;
};
