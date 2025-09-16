import React , { useState }from 'react';
import { Outlet } from 'react-router-dom';
import GradientBg from "./GradientBg.jsx";
import LightGradientBg from './LightGradientBg.jsx';
import Header from "./Header.jsx";
import LightHeader from "./LightHeader.jsx";
import LeftSideBar from "./LeftSidebar.jsx";
import LLeftSideBar from './LLeftSideBar.jsx';
import RightSidebar from "./RightSidebar.jsx";
import LRightSidebar from './LRightSidebar.jsx';

// This is the main component that assembles the page layout.
export default function AppLayout({ darkMode, setDarkMode }) {
    return (
        <div className="text-gray-200 font-sans relative bg-[#020617]">
              {darkMode ? <GradientBg /> : <LightGradientBg />}  
            
             {darkMode ? <Header /> : <LightHeader/>}
            <main className="flex justify-center max-w-screen-xl mx-auto pt-16 relative z-10">
                {darkMode ? <LeftSideBar/> : <LLeftSideBar /> }
                <div className="w-full lg:w-[42rem] p-4">
                    <Outlet />
                </div>
                {/* RightSidebar no longer needs modal props */}
                {darkMode ? <RightSidebar />:<LRightSidebar/>}
            </main>
        </div>
    );
}
