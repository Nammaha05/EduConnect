import GradientBg from "./GradientBg";
import Header from "./Header";
import LeftSidebar from "./LeftSideBar";


// This is the main component that assembles the page layout.

export default function AppLayout({ children }) {
    return (
        <div className="text-gray-200 font-sans relative">
            {/* Gradient background lives behind everything */}
            <GradientBg />

            {/* Foreground content */}
            <Header />
            <main className="flex justify-center max-w-screen-xl mx-auto pt-16 relative z-10">
                <LeftSidebar />
                { children }
            </main>
        </div>
    );
}