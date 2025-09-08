import React, { useState } from "react";
// Correcting the import path by letting the build process resolve the file extension.
import MainFeed from '../components/MainFeed';
import RightSidebar from "../components/RightSidebar";
import App from '../frontendforpost/PostApp';

// The HomePage component now only needs to display the main content for that route.
export default function HomePage() {
  const [showApp, setShowApp] = useState(false);
return (
  <div>
    <MainFeed />
    {showApp ? <App/>:<RightSidebar onCreateClick={() => setShowApp(true)} />}
  </div>

  );
}

