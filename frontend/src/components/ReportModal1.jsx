// src/components/ReportModal1.jsx

import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom'; // Import ReactDOM for using Portals
import { Flag } from 'lucide-react';

const reportReasons = [
  "Spam or Misleading",
  "Harassment or Bullying",
  "Hate Speech",
  "Impersonation",
  "Sharing Private Information",
  "Threatening Violence",
  "It breaks the community rules",
];

export default function ReportModal1({ isOpen, onClose, onSubmit, targetType }) {
  const [currentReason, setCurrentReason] = useState(reportReasons[0]);
  const [customReason, setCustomReason] = useState('');

  // Reset state when the modal is closed or opened
  useEffect(() => {
    if (isOpen) {
      setCurrentReason(reportReasons[0]);
      setCustomReason("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isSubmitDisabled = currentReason === "Other" && !customReason.trim();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitDisabled) return;

    const finalReason = currentReason === "Other"
      ? `Other: ${customReason.trim()}`
      : currentReason;

    onSubmit(finalReason);
  };

  const handleReasonChange = (e) => {
    setCurrentReason(e.target.value);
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
        className="bg-slate-800 rounded-xl shadow-2xl w-full max-w-md border border-purple-500/30 text-gray-100 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-700">
          <h3 className="text-xl font-bold flex items-center gap-2 text-purple-400">
            <Flag size={20} /> Report {targetType === 'comment' ? 'Comment' : 'User'}
          </h3>
          <p className="text-sm text-gray-400 mt-1">Help us keep this community safe by providing a reason.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold mb-2 text-gray-300">Select a reason (required)</legend>

            {[...reportReasons, "Other"].map((reason) => (
                <label key={reason} className="flex items-start text-sm cursor-pointer hover:bg-slate-700/50 p-2 rounded-lg transition-colors">
                    <input
                        type="radio"
                        name="reportReason"
                        value={reason}
                        checked={currentReason === reason}
                        onChange={handleReasonChange}
                        className="mt-1 mr-3 w-4 h-4 text-purple-500 bg-gray-700 border-gray-600 focus:ring-purple-500"
                    />
                    {reason}
                </label>
            ))}

          </fieldset>

          {currentReason === "Other" && (
            <textarea
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="Please describe the issue..."
              className="w-full p-3 text-sm bg-slate-700/70 border border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 min-h-24 text-gray-200"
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
                  ? 'bg-purple-900/50 text-gray-500 cursor-not-allowed'
                  : 'bg-purple-600 text-white hover:bg-purple-700'
              }`}
            >
              Confirm Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
}