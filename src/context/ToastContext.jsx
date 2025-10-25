import React, { createContext, useContext, useState, useRef } from 'react';
import Toast from '../components/Toast.jsx';

const ToastContext = createContext();

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export const ToastProvider = ({ children }) => {
  const [toastConfig, setToastConfig] = useState(null);
  const timeoutRef = useRef(null);

  const showToast = (config) => {
    // Clear any existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    setToastConfig(config);

    // Auto-hide if duration is provided and no actions (buttons)
    if (config.duration && !config.onConfirm && !config.onCancel) {
      timeoutRef.current = setTimeout(() => {
        hideToast();
      }, config.duration);
    }
  };

  const hideToast = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setToastConfig(null);
  };

  const confirm = (message, options = {}) => {
    return new Promise((resolve) => {
      showToast({
        message,
        type: options.type || 'warning',
        confirmText: options.confirmText || 'Delete',
        cancelText: options.cancelText || 'Cancel',
        onConfirm: () => {
          hideToast();
          resolve(true);
        },
        onCancel: () => {
          hideToast();
          resolve(false);
        }
      });
    });
  };

  return (
    <ToastContext.Provider value={{ showToast, hideToast, confirm }}>
      {children}
      {toastConfig && (
        <Toast
          message={toastConfig.message}
          type={toastConfig.type}
          confirmText={toastConfig.confirmText}
          cancelText={toastConfig.cancelText}
          onConfirm={toastConfig.onConfirm}
          onCancel={toastConfig.onCancel}
        />
      )}
    </ToastContext.Provider>
  );
};
