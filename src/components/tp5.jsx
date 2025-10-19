//ReportModa.jsx
import React, { useState } from 'react';
import ReactDOM from 'react-dom'; // Import ReactDOM for using Portals
import { Flag } from 'lucide-react';

/**
 * ReportModal
 * Displays a modal form for users to select a reason when reporting a post.
 * Renders via a Portal to ensure it overlays the entire page correctly.
 * * Props:
 * @param {boolean} isOpen - Controls the visibility of the modal.
 * @param {function} onClose - Function to close the modal.
 * @param {object} post - The post object being reported.
 * @param {object} currentUser - The current authenticated user object.
 * @param {function} onReportSubmit - The async function (reason) to handle the Firestore update.
 */
function ReportModal({ isOpen, onClose, post, currentUser, onReportSubmit }) {
  const REASONS = [
    "Broke Community Rules",
    "Hate Speech / Harassment",
    "Spam / Misinformation",
    "Self-Harm / Suicide Threat",
  ];
  
  // State for form control, initialized to the first reason
  const [currentReason, setCurrentReason] = useState(REASONS[0] || null); 
  const [customReason, setCustomReason] = useState('');

  // Determine if the submit button should be disabled
  const isSubmitDisabled = 
    !currentReason || 
    (currentReason === "Other" && !customReason.trim());

  const handleSubmit = (e) => {
    e.preventDefault();
    let finalReason = currentReason;

    // If 'Other' is selected, include the custom text
    if (currentReason === "Other") {
      finalReason = `Other: ${customReason.trim() || 'No specific reason provided'}`;
    }
    
    // Call the Firestore submission handler passed from the parent
    onReportSubmit(finalReason);
    
    // Reset form state after submission
    setCurrentReason(REASONS[0] || null);
    setCustomReason('');
  };
  
  if (!isOpen || !currentUser || !post) return null;

  const handleReasonChange = (e) => {
    setCurrentReason(e.target.value);
    // Clear custom reason if switching away from 'Other'
    if (e.target.value !== "Other") {
        setCustomReason('');
    }
  };

  const modalContent = (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose} 
    >
      <div 
        className="bg-slate-800 rounded-xl shadow-2xl w-full max-w-md border border-red-500/30 text-gray-100 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-700">
          <h3 className="text-xl font-bold flex items-center gap-2 text-red-400">
            <Flag size={20} /> Report Post: 
          </h3>
          <p className="text-sm text-gray-400 mt-1">Help us moderate this community by providing a reason for your report.</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold mb-2 text-gray-300">Select a reason (required)</legend>
            
            {[...REASONS, "Other"].map((reason) => (
                <label key={reason} className="flex items-start text-sm cursor-pointer hover:bg-slate-700/50 p-2 rounded-lg transition-colors">
                    <input
                        type="radio"
                        name="reportReason"
                        value={reason}
                        checked={currentReason === reason}
                        onChange={handleReasonChange}
                        className="mt-1 mr-3 w-4 h-4 text-red-500 bg-gray-700 border-gray-600 focus:ring-red-500"
                    />
                    {reason}
                </label>
            ))}
            
          </fieldset>
          
          {currentReason === "Other" && (
            <textarea
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Please describe the issue in detail..."
              className="w-full p-3 text-sm bg-slate-700/70 border border-gray-600 rounded-lg focus:ring-red-500 focus:border-red-500 min-h-24 text-gray-200"
              required={currentReason === "Other"}
            />
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-full text-gray-300 bg-slate-700 hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitDisabled}
              className={`px-4 py-2 text-sm font-medium rounded-full transition-all ${
                isSubmitDisabled
                  ? 'bg-red-900/50 text-gray-500 cursor-not-allowed'
                  : 'bg-red-600 text-white hover:bg-red-700'
              }`}
            >
              Confirm Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // Use ReactDOM.createPortal to render the modal directly to the document body
  // This ensures it overlays all content correctly.
  return ReactDOM.createPortal(modalContent, document.body);
}

export default ReportModal;
