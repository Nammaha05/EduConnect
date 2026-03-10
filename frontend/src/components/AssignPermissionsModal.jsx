// src/components/AssignPermissionsModal.jsx
import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { LoaderCircle, ShieldCheck } from 'lucide-react';

export const ALL_PERMISSIONS = [
    { id: 'canDeletePosts', label: 'Delete Posts' },
    { id: 'canDeleteComments', label: 'Delete Comments' },
    { id: 'canReviewPosts', label: 'Review Reported Posts' },
    { id: 'canReviewComments', label: 'Review Reported Comments' },
    { id: 'canAssignModerator', label: 'Assign/Edit Moderators' },
    { id: 'canRemoveMember', label: 'Remove Members' },
   // { id: 'canBanMember', label: 'Ban Members' },
  //  { id: 'canEditCommunity', label: 'Edit Community Details' }, // Added this common permission
];

function AssignPermissionsModal({ isOpen, onClose, member, communityName, onSubmit, initialPermissions }) {
    const [permissions, setPermissions] = useState(() => {
        // Initialize all permissions to false
        const initialPerms = {};
        ALL_PERMISSIONS.forEach(p => initialPerms[p.id] = false);
        return initialPerms;
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Reset state when modal opens/closes or member changes
    useEffect(() => {
        if (isOpen && member) {
            const startingPerms = {};
            ALL_PERMISSIONS.forEach(p => {
                // Use initialPermissions if provided, otherwise default to false
                startingPerms[p.id] = initialPermissions ? !!initialPermissions[p.id] : false;
            });
            setPermissions(startingPerms);
            setIsSubmitting(false);
        }
    }, [isOpen, member, initialPermissions]);

    const handleCheckboxChange = (event) => {
        const { name, checked } = event.target;
        setPermissions(prev => ({ ...prev, [name]: checked }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        // Basic validation - ensure at least one permission is selected (optional)
        // const hasSelectedPermission = Object.values(permissions).some(val => val === true);
        // if (!hasSelectedPermission) {
        //     alert("Please select at least one permission.");
        //     return;
        // }

        setIsSubmitting(true);
        try {
            // Pass the member's ID and the permissions object back to the parent
            await onSubmit(member.id, permissions);
            onClose(); // Close modal on success
        } catch (error) {
            console.error("Error assigning permissions:", error);
            alert("Failed to assign permissions. Please try again.");
            // Keep modal open on error
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen || !member) return null;

    const modalContent = (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={onClose} // Close on backdrop click
        >
            <div
                className="bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg border border-purple-500/30 text-gray-100 animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside modal
            >
                <div className="p-6 border-b border-gray-700">
                    <h3 className="text-xl font-bold flex items-center gap-2 text-purple-300">
                        <ShieldCheck size={20} /> Assign Permissions
                    </h3>
                    <p className="text-sm text-gray-400 mt-1">
                        Select permissions for <span className="font-semibold text-gray-200">{member.username}</span> in r/{communityName}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="p-6">
                    <fieldset className="space-y-3 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                        <legend className="sr-only">Permissions</legend> {/* Screen reader only */}
                        {ALL_PERMISSIONS.map((perm) => (
                            <label key={perm.id} className="flex items-center text-sm cursor-pointer hover:bg-slate-700/50 p-2 rounded-lg transition-colors">
                                <input
                                    type="checkbox"
                                    name={perm.id}
                                    checked={permissions[perm.id]}
                                    onChange={handleCheckboxChange}
                                    className="mr-3 w-4 h-4 text-purple-500 bg-gray-700 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
                                />
                                {perm.label}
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
                            className="flex items-center justify-center px-4 py-2 text-sm font-medium rounded-full transition-all bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSubmitting && <LoaderCircle className="animate-spin mr-2" size={16} />}
                            {isSubmitting ? 'Assigning...' : 'Confirm Permissions'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );

    // Render using a portal
    return ReactDOM.createPortal(modalContent, document.body);
}

export default AssignPermissionsModal;