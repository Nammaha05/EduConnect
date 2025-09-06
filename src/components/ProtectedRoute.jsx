import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { db } from '../firebase.jsx';
import { doc, getDoc } from 'firebase/firestore';
import LoadingPage from '../pages/LoadingPage.jsx'; // <-- Import our new loading page

const ProtectedRoute = ({ children }) => {
  const { currentUser } = useAuth();
  const [hasProfile, setHasProfile] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkUserProfile = async () => {
      if (!currentUser) {
        setIsChecking(false);
        return;
      }
      try {
        const userProfileRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(userProfileRef);
        setHasProfile(docSnap.exists());
      } catch (error) {
        console.error("Error checking user profile:", error);
        setHasProfile(false);
      } finally {
        // --- TEMPORARY DELAY FOR DEVELOPMENT ---
        // await new Promise(resolve => setTimeout(resolve, 150));
        setIsChecking(false);
      }
    };
    checkUserProfile();
  }, [currentUser]);

  // --- The Gatekeeper Logic ---

  // 1. While we are checking, show our new, beautiful loading page.
  if (isChecking) {
    return <LoadingPage />;
  }

  // 2. If the check is done and there's NO user, redirect to the login page.
  if (!currentUser) {
    return <Navigate to="/login" />;
  }

  // 3. If there IS a user but they DON'T have a profile, redirect to profile setup.
  if (!hasProfile) {
    return <Navigate to="/profile-setup" />;
  }

  // 4. If all checks pass, show the page they were trying to access.
  return children;
};

export default ProtectedRoute;
