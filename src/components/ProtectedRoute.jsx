import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { db } from '../firebase.jsx';
import { doc, getDoc } from 'firebase/firestore';
import { LoaderCircle } from 'lucide-react';

const ProtectedRoute = ({ children }) => {
  const { currentUser } = useAuth();
  const [hasProfile, setHasProfile] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkUserProfile = async () => {
      // If there's no logged-in user, we don't need to check for a profile.
      if (!currentUser) {
        setIsChecking(false);
        return;
      }

      // Check Firestore for a user profile document.
      try {
        const userProfileRef = doc(db, 'users', currentUser.uid);
        const docSnap = await getDoc(userProfileRef);
        setHasProfile(docSnap.exists());
      } catch (error) {
        console.error("Error checking user profile:", error);
        // On error, assume no profile exists to be safe.
        setHasProfile(false);
      } finally {
        setIsChecking(false);
      }
    };

    checkUserProfile();
  }, [currentUser]); // This check runs whenever the user's login state changes.


  // --- The Gatekeeper Logic ---

  // 1. While we are checking, show a full-screen loading spinner.
  if (isChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#4c3a7a] to-[#3a2a60] flex items-center justify-center">
        <LoaderCircle className="w-16 h-16 text-white animate-spin" />
      </div>
    );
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

