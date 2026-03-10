// src/components/RemoveMemberModal.jsx
import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { LoaderCircle, XCircle } from 'lucide-react';

const DURATIONS = [
  { id: '1d', label: '1 Day', days: 1 },
  { id: '7d', label: '1 Week', days: 7 },
  { id: '14d', label: '2 Weeks', days: 14 },
  { id: '30d', label: '1 Month (30 days)', days: 30 },
  { id: '365d', label: '1 Year (365 days)', days: 365 },
];

function RemoveMemberModal({ isOpen, onClose, member, communityName, onSubmit }) {
  const [duration, setDuration] = useState(DURATIONS[0].id); // Default to 1 day
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!duration) {
      alert("Please select a removal duration.");
      return;
    }
    
    const selectedDuration = DURATIONS.find(d => d.id === duration);
    if (!selectedDuration) {
        alert("Invalid duration selected.");
        return;
    }

    setIsSubmitting(true);
    try {
      // Pass back the member and the selected duration object
      await onSubmit(member, selectedDuration);
      onClose();
    } catch (error) {
      console.error("Error removing member:", error);
      alert("Failed to remove member. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !member) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-slate-800 rounded-xl shadow-2xl w-full max-w-md border border-red-500/30 text-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-700">
          <h3 className="text-xl font-bold flex items-center gap-2 text-red-400">
            <XCircle size={20} /> Remove Member
          </h3>
          <p className="text-sm text-gray-400 mt-1">
            Temporarily remove <span className="font-semibold text-gray-200">{member.username}</span> from r/{communityName}?
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <fieldset className="space-y-3 mb-6">
            <legend className="text-sm font-semibold mb-2 text-gray-300">Select duration</legend>
            {DURATIONS.map((d) => (
              <label key={d.id} className="flex items-center text-sm cursor-pointer hover:bg-slate-700/50 p-2 rounded-lg transition-colors">
                <input
                  type="radio"
                  name="removalDuration"
                  value={d.id}
                  checked={duration === d.id}
                  onChange={(e) => setDuration(e.target.value)}
                  className="mr-3 w-4 h-4 text-red-500 bg-gray-700 border-gray-600 focus:ring-red-500"
                />
                {d.label}
              </label>
            ))}
          </fieldset>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-full text-gray-300 bg-slate-700 hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center justify-center px-4 py-2 text-sm font-medium rounded-full transition-all bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isSubmitting && <LoaderCircle className="animate-spin mr-2" size={16} />}
              {isSubmitting ? 'Removing...' : 'Confirm Removal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}

export default RemoveMemberModal;