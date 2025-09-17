// RightSidebarSwitcher.jsx
import React from 'react';
import { useLocation } from 'react-router-dom';
import HomeRightSidebar from './HomeRightSidebar'; // Assuming this is your Home component
import CommunityRightSidebar from './CommunityRightSidebar'; // The new component

const RightSidebar = () => {
    const location = useLocation();
    const isCommunityPage = location.pathname.startsWith('/app/community/');

    return isCommunityPage ? <CommunityRightSidebar /> : <HomeRightSidebar />;
};

export default RightSidebar;