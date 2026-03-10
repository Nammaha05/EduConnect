// RightSidebarSwitcher.jsx
import React from 'react';
import { useLocation } from 'react-router-dom';
import HomeRightSidebar from './HomeRightSidebar';
import CommunityRightSidebar from './CommunityRightSidebar';
import PostRightSidebar from './PostRightSidebar'; // For post pages

const RightSidebar = () => {
  const location = useLocation();
  const isCommunityPage = location.pathname.startsWith('/app/community/');
  const isPostPage = location.pathname.startsWith('/app/post/');

  if (isPostPage) {
    return <PostRightSidebar />;
  } else if (isCommunityPage) {
    return <CommunityRightSidebar />;
  } else {
    return <HomeRightSidebar />;
  }
};

export default RightSidebar;
