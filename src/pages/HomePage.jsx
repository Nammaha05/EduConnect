import React from 'react';
// Correcting the import path by letting the build process resolve the file extension.
import MainFeed from '../components/MainFeed';

// The HomePage component now only needs to display the main content for that route.
export default function HomePage() {
  return (
    <MainFeed />
  );
}

