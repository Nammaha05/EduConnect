import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { auth } from '../firebase.jsx';
import { useNavigate } from 'react-router-dom';

const DashboardPage = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigate('/'); // Redirect to welcome page after logout
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#4c3a7a] to-[#3a2a60] text-white font-josefin flex flex-col items-center justify-center">
      <div className="text-center">
        <h1 className="text-5xl font-bold">Welcome!</h1>
        <p className="mt-4 text-xl text-gray-300">
          You are logged in as {currentUser?.email}
        </p>
        <button 
          onClick={handleLogout}
          className="mt-8 bg-white text-[#3a2a60] font-semibold py-2 px-6 rounded-lg shadow-lg hover:bg-gray-200 transition-all"
        >
          Logout
        </button>
      </div>
    </div>
  );
};

export default DashboardPage;

