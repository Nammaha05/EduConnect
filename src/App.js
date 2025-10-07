import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { VoiceProvider } from './context/VoiceContext.jsx';

// Import Layouts and Components
import AppLayout from './components/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import GradientBg from "./components/GradientBg.jsx";
import LightGradientBg from "./components/LightGradientBg.jsx";

// Import Pages (assuming all page files are now .jsx for consistency)
import WelcomePage from './pages/WelcomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ProfileSetupPage from './pages/ProfileSetupPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import HomePage from './pages/HomePage.jsx';
import CommunityCreationPage from './pages/CommunityCreationPage.jsx';
import DiscoverPage from './components/DiscoverPage.jsx';
import CreatePostPage from './pages/CreatePostPage.jsx';
import CommunityPage from './pages/CommunityPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import PostPage from './pages/PostPage.jsx';
import StudyGroupPage from './features/StudyGroup/pages/StudyGroupPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';



function App() {
  
// ✅ Step 1: Load theme from localStorage or default to true
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    return saved ? JSON.parse(saved) : true;
  });

  // ✅ Step 2: Save theme to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
  }, [darkMode]);
  return (
    <div
  className={
    darkMode
      ? "bg-gradient-to-br from-slate-900 via-purple-900 to-black text-white min-h-screen"
      : "bg-gradient-to-br from-white via-gray-100 to-gray-300 text-gray-900 min-h-screen"
  }
>
    <AuthProvider>
      <VoiceProvider>
        <ToastProvider>
          <BrowserRouter>
      <div className="relative min-h-screen">
      {/* Gradient switch based on theme */}
          {darkMode ? <GradientBg /> : <LightGradientBg />}  
       {/* Foreground content */}
          <div className="relative z-10">
        
        <Routes>
          {/* Public routes that DON'T use the main app layout */}
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/profile-setup" element={<ProfileSetupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          
          {/* Protected routes that DO use the main app layout */}
          <Route 
            path="/app" 
            element={
              <ProtectedRoute>
                <AppLayout darkMode={darkMode} setDarkMode={setDarkMode}  />
              </ProtectedRoute>
            }
          >
            {/* The HomePage is the default page for the "/app" route */}
            <Route index element={<HomePage />} /> 
            
            {/* The Community Creation page is a nested route inside the app layout */}
            <Route path="create-community" element={<CommunityCreationPage />} />
            <Route path="discover" element={<DiscoverPage />} />
            <Route path="/app/create-post" element={<CreatePostPage />} />
            <Route path="/app/create-post/:communityId" element={<CreatePostPage />} />
            <Route path="/app/community/:communityId/edit" element={<CommunityCreationPage />} />

            {/* NEW → Dedicated Post Page */}
            <Route path="post/:postId" element={<PostPage />} />

            {/* Community Feed (dynamic communityId) */}
            <Route path="community/:communityId" element={<CommunityPage />} />
            <Route path="community/:communityId/study-group" element={<StudyGroupPage />} />
            <Route path="/app/profile/:username" element={<ProfilePage />} />
            <Route path="/app/settings" element={<SettingsPage darkMode={darkMode} setDarkMode={setDarkMode}/>}/>

            {/* Add future protected pages here, for example: */}
            {/* <Route path="community/:id" element={<CommunityPage />} /> */}
          </Route>

          {/* 404 Page - must be last */}
          <Route path="*" element={<NotFoundPage />} />

           {/* <Route path="/" element={<HomePage />} /> */}


        </Routes>
        </div>
        </div>
          </BrowserRouter>
        </ToastProvider>
      </VoiceProvider>
    </AuthProvider>
   </div>

  );
}

export default App;
