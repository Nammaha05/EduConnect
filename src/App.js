import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';

// Import Layouts and Components
import AppLayout from './components/AppLayout.jsx'; 
import ProtectedRoute from './components/ProtectedRoute.jsx'; 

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



function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {/* The HomePage is the default page for the "/app" route */}
            <Route index element={<HomePage />} /> 
            
            {/* The Community Creation page is a nested route inside the app layout */}
            <Route path="create-community" element={<CommunityCreationPage />} />
            <Route path="discover" element={<DiscoverPage />} />
            <Route path="create-post" element={<CreatePostPage />} />
            <Route path="/app/create-post/:communityId" element={<CreatePostPage />} />

            {/* Community Feed (dynamic communityId) */}
            <Route path="community/:communityId" element={<CommunityPage />} />

            {/* Add future protected pages here, for example: */}
            {/* <Route path="community/:id" element={<CommunityPage />} /> */}
          </Route>

           <Route path="/" element={<HomePage />} />
           

        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

