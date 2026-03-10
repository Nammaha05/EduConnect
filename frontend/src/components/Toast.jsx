import React, { useState, useEffect } from 'react';
import { Check, X, AlertTriangle, Info } from 'lucide-react';

const Toast = ({ message, type = 'info', onConfirm, onCancel, confirmText = 'Confirm', cancelText = 'Cancel',  mode = 'confirm'}) => {
  const handleConfirm = () => {
    onConfirm?.();
  };

  const handleCancel = () => {
    onCancel?.();
  };

  const getIcon = () => {
    switch (type) {
      case 'success':
        case 'notification': // Use check for general notifications too
        return <Check className="w-5 h-5 text-green-400" />;
      case 'error':
        return <X className="w-5 h-5 red-text-red-800" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      default:
        return <Info className="w-5 h-5 text-blue-400" />;
    }
  };

  const getBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-900/90 border-green-700';
      case 'error':
        return 'bg-gray-900/95 border-purple-800';
      case 'warning':
        return 'bg-yellow-900/90 border-yellow-700';
      default:
        return 'bg-slate-800/95 border-slate-600';
    }
  };

  const hasActions = onConfirm || onCancel;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className={`max-w-md w-full ${getBgColor()} border rounded-lg shadow-xl`}>
        <div className="p-6">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              {getIcon()}
            </div>
            <div className="flex-1">
              <p className="text-gray-200 text-sm leading-relaxed">
                {message}
              </p>
            </div>
          </div>

          {hasActions && (
            <div className="flex items-center justify-end space-x-3 mt-6">
              {mode === 'confirm' ? (
              <>
                <button
                    onClick={handleCancel}
                    className="px-4 py-2 text-sm text-gray-300 hover:text-gray-100 transition-colors rounded-md hover:bg-slate-700/50"
                  >
                    {cancelText}
                  </button>
              <button
                onClick={handleConfirm}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  type === 'error'
                    ? 'bg-red-600 hover:bg-red-500 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                {confirmText}
              </button>
              </>
            ) : ( // 'notify' mode only has one 'OK' button
              <button
                onClick={handleCancel} // Calls onCancel, which acts as 'onClose'
                className="px-4 py-2 text-sm font-medium rounded-md transition-colors bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                {cancelText || 'OK'} {/* Default to OK if cancelText isn't provided */}
              </button>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Toast;