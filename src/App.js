import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { VoiceProvider } from './context/VoiceContext.jsx';
import { init } from 'emoji-mart';
import data from '@emoji-mart/data';

// Import Layouts and Components
import AppLayout from './components/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import GradientBg from "./components/GradientBg.jsx";
import LightGradientBg from "./components/LightGradientBg.jsx";

// Import Pages (All pages from both versions are included)
import WelcomePage from './pages/WelcomePage.jsx';
import CommunitiesExplorePage from './pages/CommunitiesExplorePage.jsx';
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

import ReviewPostsPage from './pages/ReviewPostspage.jsx'; // Import the new component
import ReviewCommentsPage from './pages/ReviewCommentsPage1.jsx';

import StudyGroupPage from './features/StudyGroup/pages/StudyGroupPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

/*import EditPostPage from './pages/EditPostPage.jsx';
import CommunityEditPage from './pages/CommunityEditPage.jsx';*/
//import ReviewPage from './pages/ReviewPage.jsx';

//import StudyGroupPage from './pages/StudyGroupPage.jsx';
//import NotFoundPage from './pages/NotFoundPage.jsx';

function App() {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    return saved ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
  }, [darkMode]);

  // Initialize emoji picker globally
  useEffect(() => {
    init({ data });
  }, []);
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
              {/* This div handles the background color switching */}
              <div className={`absolute inset-0 -z-10 transition-colors duration-300 ${darkMode ? 'bg-slate-900' : 'bg-gray-100'}`}>
                {darkMode ? <GradientBg /> : <LightGradientBg />}
              </div>
              
              <div className="relative z-10">
                <Routes>
                  {/* Public routes */}
                  <Route path="/" element={<WelcomePage />} />
                  <Route path="/explore-communities" element={<CommunitiesExplorePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/profile-setup" element={<ProfileSetupPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  
                  {/* Protected routes using the AppLayout */}
                  <Route 
                    path="/app" 
                    element={
                      <ProtectedRoute>
                        <AppLayout darkMode={darkMode} setDarkMode={setDarkMode} />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<HomePage />} /> 
                    
                    <Route path="create-community" element={<CommunityCreationPage />} />
                    <Route path="discover" element={<DiscoverPage />} />
                    <Route path="create-post" element={<CreatePostPage />} />
                    <Route path="/app/create-post/:communityId" element={<CreatePostPage />} />
                    <Route path="/app/edit-post/:postId" element={<CreatePostPage />} />
                    <Route path="community/:communityId" element={<CommunityPage />} />
                      <Route path="/app/edit-post/:postId" element={<CreatePostPage />} />
            <Route path="/app/community/:communityId/edit" element={<CommunityCreationPage />} />

                                {/* Community Feed (dynamic communityId) */}
            <Route path="community/:communityId" element={<CommunityPage />} />
             {/* NEW ROUTE FOR REVIEWING POSTS */}
             <Route path="/app/community/:communityId/review" element={<ReviewPostsPage />} />
              {/* NEW ROUTE FOR REVIEWING COMMENTS */}
            <Route path="/app/community/:communityId/review-comments" element={<ReviewCommentsPage />} />
  
             {/* NEW ROUTE FOR REVIEWING POSTS */}
             {/*<Route path="/app/community/:communityId/review" element={<ReviewPostsPage />} />*/}
              {/* NEW ROUTE FOR REVIEWING COMMENTS */}
           {/* <Route path="/app/community/:communityId/review-comments" element={<ReviewCommentsPage />} />*/}

                    <Route path="community/:communityId/study-group" element={<StudyGroupPage />} />
                    <Route path="post/:postId" element={<PostPage />} />
                    <Route path="profile/:username" element={<ProfilePage />} />
                    <Route path="/app/settings" element={<SettingsPage darkMode={darkMode} setDarkMode={setDarkMode}/>}/>
                  </Route>

                  {/* 404 Page - must be the last route */}
                  <Route path="*" element={<NotFoundPage />} />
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
