import React from 'react';
import { useNavigate } from 'react-router-dom'; // 1. Import useNavigate

const joinedCommunities = [
  { name: 'Calculus Crew', href: '#' },
  { name: 'Java Developers', href: '#' },
  { name: 'History Buffs', href: '#' },
  { name: 'Quantum Physics Fans', href: '#' },
  { name: 'Creative Writing', href: '#' },
];

export default function LeftSidebar() {
  const navigate = useNavigate(); // 2. Initialize useNavigate

  const handleCreateClick = () => {
    navigate('/app/create-community'); // 3. Use navigate to redirect
  };

  return (
    <aside className="w-64 sticky top-16 h-[calc(100vh-4rem)] p-4">
      <div className="bg-slate-800/50 backdrop-blur-lg rounded-lg p-4 h-full flex flex-col border border-white/10">
        <h2 className="font-bold text-gray-200 mb-4 text-lg">My Communities</h2>
        <nav className="flex-grow">
          <ul>
            {joinedCommunities.map((community) => (
              <li key={community.name} className="mb-1">
                <a href={community.href} className="flex items-center gap-3 p-2 rounded-md text-gray-300 hover:bg-gray-700 hover:text-white transition-colors">
                  <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
                  {community.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-4 flex flex-col gap-2">
          <button className="bg-purple-600 w-full text-white font-semibold py-2 rounded-lg hover:bg-purple-700 transition-all duration-300 transform hover:scale-105">
            Discover
          </button>
          <button
            onClick={handleCreateClick} // This line triggers the navigation
            className="bg-gray-700 w-full text-white font-semibold py-2 rounded-lg hover:bg-gray-600 transition-colors"
          >
            Create
          </button>
        </div>
      </div>
    </aside>
  );
}