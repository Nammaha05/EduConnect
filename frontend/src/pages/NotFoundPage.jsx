import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import catVideo from '../icons/oiia-cat-02.gif';

const NotFoundPage = () => {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center text-center px-6">
      <div className="max-w-md">
        <img
          src={catVideo}
          alt="Cute cat animation"
          className="w-32 h-32 mx-auto mb-6 rounded-full object-cover"
        />
        <h1 className="text-6xl font-bold text-white mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-gray-300 mb-4">Page Not Found</h2>
        <p className="text-gray-400 mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
        >
          <Home className="w-5 h-5" />
          Go Home
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
