import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import GradientBg from "./GradientBg.jsx";
import LightGradientBg from './LightGradientBg.jsx';
import Header from "./Header.jsx";
import LightHeader from "./LightHeader.jsx";
import LeftSidebar from "./LeftSidebar.jsx";
import LLeftSideBar from './LLeftSideBar.jsx';
import RightSidebar from "./RightSidebar.jsx";
import LRightSidebar from './LRightSidebar.jsx';
import FloatingVoiceWidget from './FloatingVoiceWidget.jsx';

// This is the main component that assembles the page layout.
export default function AppLayout({ darkMode, setDarkMode }) {
    const location = useLocation();
    const isStudyGroupPage = location.pathname.includes('/study-group');

    return (
        <div className="text-gray-200 font-sans relative bg-[#020617]">
              {darkMode ? <GradientBg /> : <LightGradientBg />}

             {darkMode ? <Header /> : <LightHeader/>}
            <main className="flex pt-16 relative z-10">
                {/* Left Sidebar - Fixed at left edge */}
                <div className="hidden md:block w-64 flex-shrink-0">
                    {darkMode ? <LeftSidebar/> : <LLeftSideBar /> }
                </div>

                {/* Main Content - Conditional max width based on page */}
                <div className={`flex-1 p-4 ${isStudyGroupPage ? '' : 'max-w-4xl mx-auto'}`}>
                    <Outlet />
                </div>

                {/* Right Sidebar - Fixed at right edge */}
                {!isStudyGroupPage && (
                    <div className="hidden lg:block w-80 flex-shrink-0">
                        {darkMode ? <RightSidebar />:<LRightSidebar/>}
                    </div>
                )}
            </main>

            {/* Floating Voice Widget - Appears when connected to voice */}
            <FloatingVoiceWidget />
        </div>
    );
}
