import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, ArrowLeft, MailCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { auth } from '../firebase.jsx'; // Corrected the file extension
import { sendPasswordResetEmail } from 'firebase/auth';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      // This is the core Firebase function for password resets
      await sendPasswordResetEmail(auth, email);
      setSuccess("Success! If an account exists for this email, a reset link has been sent to your inbox.");
    } catch (err) {
      // Provide a generic error to avoid revealing which emails are registered
      setError("Failed to send reset email. Please try again.");
      console.error("Forgot Password Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#4c3a7a] via-[#5c4a8d] to-[#3a2a60] text-gray-100 font-josefin flex flex-col items-center justify-center p-6">
      
      <Link to="/" className="text-center mb-10 group">
        <BookOpen className="w-16 h-16 text-white mx-auto mb-4 group-hover:scale-110 transition-transform" />
        <h1 className="text-4xl font-bold text-white">Edu Connect</h1>
      </Link>

      <motion.div 
        className="w-full max-w-md p-8 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 shadow-xl"
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      >
        {success ? (
          // --- Success State ---
          <div className="text-center">
            <MailCheck className="w-16 h-16 text-green-400 mx-auto mb-4" />
            <h2 className="text-3xl font-bold text-white mb-4">Check Your Inbox</h2>
            <p className="text-gray-300">
              {success}
            </p>
          </div>
        ) : (
          // --- Initial Form State ---
          <>
            <h2 className="text-3xl font-bold text-white text-center mb-4">Forgot Password?</h2>
            <p className="text-gray-300 text-center mb-8">
              No worries! Enter your email and we'll send you a reset link.
            </p>
            
            {error && <p className="bg-red-500/30 text-white text-center p-3 rounded-lg mb-4">{error}</p>}
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
                  Email Address
                </label>
                <input 
                  type="email" 
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  required
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"
                />
              </div>
              <div>
                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-white text-[#3a2a60] font-bold py-3 px-8 rounded-lg shadow-2xl hover:bg-gray-200 transition-all transform hover:scale-105 disabled:opacity-50"
                >
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>
          </>
        )}

        <div className="text-center mt-8">
            <Link to="/login" className="font-bold text-purple-300 hover:underline inline-flex items-center gap-2">
              <ArrowLeft size={16} />
              Back to Login
            </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default ForgotPasswordPage;

