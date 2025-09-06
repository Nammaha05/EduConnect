import React from 'react';
import { motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';

const LoadingPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#4c3a7a] via-[#5c4a8d] to-[#3a2a60] flex flex-col items-center justify-center text-white font-josefin">
      <motion.div
        // Animation to gently pulse the icon
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.7, 1, 0.7],
        }}
        transition={{
          duration: 2,
          ease: "easeInOut",
          repeat: Infinity,
        }}
      >
        {/* We use the BookOpen icon as a placeholder for the logo */}
        <BookOpen size={64} className="text-white" />
      </motion.div>
      <p className="mt-4 text-lg text-gray-300">Connecting...</p>
    </div>
  );
};

export default LoadingPage;
