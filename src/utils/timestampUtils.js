/**
 * Format timestamps in Discord style
 * @param {Date|Timestamp} timestamp - Firebase timestamp or Date object
 * @returns {string} Formatted timestamp like "01-09-2025 04:39 PM"
 */
export const formatDiscordTimestamp = (timestamp) => {
  if (!timestamp) return '';

  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);

  // Format: DD-MM-YYYY HH:MM AM/PM
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();

  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');

  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12; // Convert 0 to 12 for 12 AM

  return `${day}-${month}-${year} ${displayHours}:${minutes} ${ampm}`;
};

/**
 * Get date string for grouping messages by day
 * @param {Date|Timestamp} timestamp - Firebase timestamp or Date object
 * @returns {string} Date string in YYYY-MM-DD format for grouping
 */
export const getDateKey = (timestamp) => {
  if (!timestamp) return '';

  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toISOString().split('T')[0]; // YYYY-MM-DD format
};

/**
 * Format date for date separators
 * @param {string} dateKey - Date key in YYYY-MM-DD format
 * @returns {string} Formatted date like "September 1, 2025"
 */
export const formatDateSeparator = (dateKey) => {
  if (!dateKey) return '';

  const date = new Date(dateKey + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const dateStr = date.toISOString().split('T')[0];
  const todayStr = today.toISOString().split('T')[0];
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  if (dateStr === todayStr) {
    return 'Today';
  } else if (dateStr === yesterdayStr) {
    return 'Yesterday';
  } else {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
};

/**
 * Group messages by date for date separators
 * @param {Array} messages - Array of message objects
 * @returns {Object} Grouped messages by date key
 */
export const groupMessagesByDate = (messages) => {
  const grouped = {};

  messages.forEach(message => {
    const dateKey = getDateKey(message.createdAt);
    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(message);
  });

  return grouped;
};
