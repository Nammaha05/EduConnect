import React from 'react';
import { Outlet } from 'react-router-dom';
import GradientBg from "./GradientBg.jsx";
import Header from "./Header.jsx";
import LeftSidebar from "./LeftSidebar.jsx";
import RightSidebar from "./RightSidebar.jsx";

// This is the main component that assembles the page layout.
export default function AppLayout() {
    return (
        <div className="text-gray-200 font-sans relative bg-[#020617]">
            <GradientBg />
            <Header />
            <main className="flex justify-center max-w-screen-xl mx-auto pt-16 relative z-10">
                <LeftSidebar />
                <div className="w-full lg:w-[42rem] p-4">
                    <Outlet />
                </div>
                {/* RightSidebar no longer needs modal props */}
                <RightSidebar />
            </main>
        </div>
    );
}
