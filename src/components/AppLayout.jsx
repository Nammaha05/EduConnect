import React, { useState } from 'react'; // <-- Add { useState }
import { Outlet } from 'react-router-dom';
import GradientBg from "./GradientBg.jsx";
import Header from "./Header.jsx";
import LeftSidebar from "./LeftSidebar.jsx";
import RightSidebar from "./RightSidebar.jsx";
import CreatePostModal from './CreatePostModal.jsx';


// This is the main component that assembles the page layout.
export default function AppLayout() {
    // --- ADD THIS STATE ---
    // This is the "switch" to control the modal's visibility.
    const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);

    return (
        <div className="text-gray-200 font-sans relative bg-[#020617]">
            <GradientBg />
            <Header />
            <main className="flex justify-center max-w-screen-xl mx-auto pt-16 relative z-10">
                <LeftSidebar />
                <div className="w-full lg:w-[42rem] p-4">
                    <Outlet />
                </div>
                {/* We pass the "switch" function to the RightSidebar */}
                <RightSidebar onOpenCreatePost={() => setIsCreatePostOpen(true)} />
            </main>

            {/* --- ADD THE MODAL COMPONENT HERE --- */}
            {/* The modal lives here, waiting for the switch to be turned on */}
            <CreatePostModal 
              isOpen={isCreatePostOpen} 
              onClose={() => setIsCreatePostOpen(false)} 
            />
        </div>
    );
}

