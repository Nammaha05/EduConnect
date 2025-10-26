import React, { useState, useEffect } from 'react';
import { motion, useScroll, useTransform, useMotionValue, animate } from 'framer-motion';
import { BookOpen, Users, Volume2, Hash } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { auth, db } from '../firebase.jsx';
import { collection, onSnapshot, query, orderBy, limit, where } from 'firebase/firestore';
import CommunityCard from '../components/CommunityCard.jsx';

const InfiniteMovingCards = ({ items, direction = "left", speed = "fast" }) => {
  const containerRef = React.useRef(null);
  const scrollerRef = React.useRef(null);

  useEffect(() => {
    if (containerRef.current && scrollerRef.current) {
      const scrollerContent = Array.from(scrollerRef.current.children);

      scrollerContent.forEach((item) => {
        const duplicatedItem = item.cloneNode(true);
        if (scrollerRef.current) {
          scrollerRef.current.appendChild(duplicatedItem);
        }
      });

      setDirection();
      setSpeed();
      getDirection();
      getSpeed();
    }
  }, [direction, speed]);

  const setDirection = () => {
    if (containerRef.current) {
      if (direction === "left") {
        containerRef.current.style.setProperty("--animation-direction", "forwards");
      } else {
        containerRef.current.style.setProperty("--animation-direction", "reverse");
      }
    }
  };

  const setSpeed = () => {
    if (containerRef.current) {
      if (speed === "fast") {
        containerRef.current.style.setProperty("--animation-duration", "20s");
      } else if (speed === "normal") {
        containerRef.current.style.setProperty("--animation-duration", "40s");
      } else if (speed === "slow") {
        containerRef.current.style.setProperty("--animation-duration", "80s");
      } else {
        containerRef.current.style.setProperty("--animation-duration", "120s");
      }
    }
  };

  const getDirection = () => {
    return direction === "left" ? "forwards" : "reverse";
  };

  const getSpeed = () => {
    if (speed === "fast") {
      return "20s";
    } else if (speed === "normal") {
      return "40s";
    } else if (speed === "slow") {
      return "80s";
    } else {
      return "120s";
    }
  };

  return (
    <div
      ref={containerRef}
      className="scroller relative z-20 max-w-7xl overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_20%,white_80%,transparent)]"
    >
      <ul
        ref={scrollerRef}
        className="flex min-w-full shrink-0 gap-4 py-4 w-max flex-nowrap animate-scroll"
        style={{
          animation: `scroll ${getSpeed()} linear infinite ${getDirection()}`,
        }}
      >
        {items.map((item, idx) => (
          <li
            key={idx}
            className="w-[350px] max-w-full relative rounded-2xl border border-b-0 flex-shrink-0 border-slate-700 px-8 py-6 md:w-[450px] bg-white/5 backdrop-blur-md"
            style={{
              background: "linear-gradient(180deg, var(--slate-800), var(--slate-900))",
            }}
          >
            <blockquote>
              <div
                aria-hidden="true"
                className="user-select-none -z-1 pointer-events-none absolute -left-0.5 -top-0.5 h-[calc(100%_+_4px)] w-[calc(100%_+_4px)]"
              ></div>
              <span className="relative z-20 text-sm leading-[1.6] text-gray-100 font-normal">
                {item.quote}
              </span>
              <div className="relative z-20 mt-6 flex flex-row items-center">
                <span className="flex flex-col gap-1">
                  <span className="text-sm leading-[1.6] text-gray-400 font-normal">
                    {item.name}
                  </span>
                  <span className="text-sm leading-[1.6] text-gray-400 font-normal">
                    {item.title}
                  </span>
                </span>
              </div>
            </blockquote>
          </li>
        ))}
      </ul>
    </div>
  );
};

const WelcomePage = () => {
  const { currentUser } = useAuth(); // <-- Use the global state!
  
  const handleLogout = () => {
    auth.signOut();
  };

  // Simplified scroll tracking based on the window scroll
  const { scrollYProgress } = useScroll();

  // Create different parallax effects based on scroll progress
  const yBg1 = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const yBg2 = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const yBg3 = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);


  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.2 } },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.8, ease: 'easeOut' } },
  };

  const cardVariants = {
    hidden: { y: 50, opacity: 0, scale: 0.95 },
    visible: { y: 0, opacity: 1, scale: 1, transition: { duration: 0.7, ease: 'easeOut' } },
  };

  const [topCommunities, setTopCommunities] = useState([]);

  useEffect(() => {
    const commRef = collection(db, 'communities');
    const commQuery = query(commRef, orderBy('numMembers', 'desc'), limit(6));
    const unsubscribeComm = onSnapshot(commQuery, (snapshot) => {
      setTopCommunities(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubscribeComm();
    };
  }, []);



  return (
    <div className="text-gray-100 font-josefin">
      {/* --- FIXED BACKGROUND & PARALLAX LAYER --- */}
      <div className="fixed top-0 left-0 w-full h-full z-0">
          <div className="absolute inset-0 bg-gradient-to-br from-[#4c3a7a] via-[#5c4a8d] to-[#3a2a60]"></div>
          {/* Background Parallax Shapes with increased opacity */}
          <motion.div
            className="absolute top-0 left-[5%] w-72 h-72 bg-purple-400 rounded-full filter blur-3xl opacity-50"
            style={{ y: yBg1 }}
          />
          <motion.div
            className="absolute top-[30%] right-[10%] w-96 h-96 bg-indigo-400 rounded-full filter blur-3xl opacity-50"
            style={{ y: yBg2 }}
          />
          <motion.div
            className="absolute bottom-0 left-[20%] w-80 h-80 bg-fuchsia-400 rounded-full filter blur-3xl opacity-50"
            style={{ y: yBg3 }}
          />
      </div>
      
      {/* --- SCROLLABLE CONTENT --- */}
      <div className="relative z-10 overflow-x-clip">
        {/* Header */}
        <motion.header 
          className="absolute top-0 left-0 w-full p-6 flex justify-between items-center"
          initial={{ y: -100 }}
          animate={{ y: 0 }}
          transition={{ duration: 1, ease: 'easeOut' }}
        >
          <div className="flex items-center gap-3">
            <BookOpen className="w-10 h-10 text-white" />
            <span className="text-2xl font-bold text-white">Edu Connect</span>
          </div>
          <div>
            {currentUser && (
              <button onClick={handleLogout} className="text-gray-200 hover:text-white font-semibold py-2 px-4 rounded-md transition-colors">
                Logout
              </button>
            )}
          </div>
        </motion.header>

        {/* Hero Section */}
        <main className="min-h-screen flex flex-col justify-center items-center text-center px-6">
          <motion.div
            className="max-w-4xl"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.h1 
              variants={itemVariants} 
              className="text-5xl md:text-7xl font-extrabold tracking-tight mb-4 text-white"
            >
              A New Way to Learn, Together.
            </motion.h1>
            <motion.p 
              variants={itemVariants} 
              className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto mb-10"
            >
              For Students, By Students.
            </motion.p>
            <motion.p 
              variants={itemVariants} 
              className="max-w-2xl mx-auto text-lg text-gray-300 mb-12"
            >
              Edu Connect is your all-in-one platform for collaborative learning. Create study groups, join communities, and connect with peers in real-time.
            </motion.p>
            <motion.div 
              variants={itemVariants} 
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              {currentUser ? (
                 <Link to="/App" className="bg-white text-[#3a2a60] font-semibold py-3 px-8 rounded-lg shadow-2xl hover:bg-gray-200 transition-all transform hover:scale-105">
                  Open App
                </Link>
              ) : (
                <>
                  <Link to="/register" className="bg-white text-[#3a2a60] font-semibold py-3 px-8 rounded-lg shadow-2xl hover:bg-gray-200 transition-all transform hover:scale-105 flex items-center justify-center">
                    Sign Up
                  </Link>
                  <Link to="/login" className="bg-white/20 border-2 border-white/30 text-white font-semibold py-3 px-8 rounded-lg shadow-lg backdrop-blur-sm hover:bg-white/30 transition-all transform hover:scale-105 flex items-center justify-center">
                    Login
                  </Link>
                </>
              )}
            </motion.div>
          </motion.div>
        </main>




        {/* --- REVISED CHAT BUBBLE FEATURE SECTION --- */}
        <section className="py-24">
          <div className="container mx-auto px-6 flex flex-col gap-16">
            
            {/* Feature 1: Communities (Received) */}
            <motion.div 
              className="w-full flex justify-start"
              initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }} variants={cardVariants}
            >
              <div className="w-full md:w-5/6 lg:w-3/4 p-8 bg-white/10 rounded-3xl rounded-bl-lg backdrop-blur-md border border-white/20 shadow-xl">
                <div className="flex flex-col md:flex-row gap-8 items-center">
                  <div className="w-full md:w-1/2 h-64 bg-gradient-to-br from-purple-400/20 to-indigo-400/20 rounded-2xl flex items-center justify-center border border-white/10">
                    <div className="text-center">
                      <Users className="w-16 h-16 text-white mx-auto mb-4 animate-bounce" />
                      <div className="flex gap-2 justify-center">
                        <div className="w-8 h-8 bg-yellow-400 rounded-full animate-pulse"></div>
                        <div className="w-8 h-8 bg-pink-400 rounded-full animate-pulse delay-75"></div>
                        <div className="w-8 h-8 bg-blue-400 rounded-full animate-pulse delay-150"></div>
                      </div>
                    </div>
                  </div>
                  <div className="w-full md:w-1/2 text-center md:text-left">
                    <h2 className="text-3xl font-bold mb-3 text-white"># Communities</h2>
                    <p className="text-gray-300 leading-relaxed">
                      Build a dedicated space for your class, club, or study group. With robust topic organization and flexible permissions, you can create the perfect environment for learning.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Feature 2: Study Rooms (Sent) */}
            <motion.div 
              className="w-full flex justify-end"
              initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }} variants={cardVariants}
            >
              <div className="w-full md:w-5/6 lg:w-3/4 p-8 bg-purple-500/10 rounded-3xl rounded-br-lg backdrop-blur-md border border-white/20 shadow-xl">
                 <div className="flex flex-col md:flex-row-reverse gap-8 items-center">
                  <div className="w-full md:w-1/2 h-64 bg-gradient-to-br from-pink-400/20 to-yellow-400/20 rounded-2xl flex items-center justify-center border border-white/10">
                    <div className="text-center">
                      <Volume2 className="w-16 h-16 text-white mx-auto mb-4 animate-pulse" />
                      <div className="flex gap-1 justify-center">
                        <div className="w-2 h-8 bg-green-400 rounded-full animate-pulse"></div>
                        <div className="w-2 h-12 bg-green-400 rounded-full animate-pulse delay-100"></div>
                        <div className="w-2 h-6 bg-green-400 rounded-full animate-pulse delay-200"></div>
                      </div>
                    </div>
                  </div>
                  <div className="w-full md:w-1/2 text-center md:text-right">
                    <h2 className="text-3xl font-bold mb-3 text-white">🔊 Voice & Study Rooms</h2>
                    <p className="text-gray-300 leading-relaxed">
                      Hop into a voice channel for a live study session or use the persistent text chat to share notes and ask questions. It’s like having a virtual library available 24/7.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Feature 3: Personalized Feed (Received) */}
            <motion.div 
              className="w-full flex justify-start"
              initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.3 }} variants={cardVariants}
            >
               <div className="w-full md:w-5/6 lg:w-3/4 p-8 bg-white/10 rounded-3xl rounded-bl-lg backdrop-blur-md border border-white/20 shadow-xl">
                <div className="flex flex-col md:flex-row gap-8 items-center">
                  <div className="w-full md:w-1/2 h-64 bg-gradient-to-br from-cyan-400/20 to-violet-400/20 rounded-2xl flex items-center justify-center border border-white/10">
                    <div className="text-center">
                      <Hash className="w-16 h-16 text-white mx-auto mb-4 animate-spin" />
                      <div className="text-white text-sm">Smart Feed</div>
                    </div>
                  </div>
                  <div className="w-full md:w-1/2 text-center md:text-left">
                    <h2 className="text-3xl font-bold mb-3 text-white"># Smart Feed</h2>
                    <p className="text-gray-300 leading-relaxed">
                      Follow topics and communities that matter to you. Our smart feed brings you the most relevant posts and discussions, so you spend less time searching and more time learning.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* --- Testimonials Section --- */}
        <section className="py-24">
          <div className="container mx-auto px-6">
            <h2 className="text-4xl font-bold text-white text-center mb-16">From Students, For Students</h2>
            <InfiniteMovingCards
              items={[
                {
                  quote: "The study rooms were a lifesaver for my calculus finals. Being able to hop on a voice call to solve problems together was a game-changer.",
                  name: "Jessica P.",
                  title: "Computer Science",
                },
                {
                  quote: "I finally found a community for my niche history class. Sharing resources and notes has never been easier. Highly recommend!",
                  name: "David L.",
                  title: "History Major",
                },
                {
                  quote: "Edu Connect's feed is amazing. It cuts through the noise and shows me exactly the posts I need to see for my courses.",
                  name: "Maria K.",
                  title: "Mechanical Engineering",
                },
                {
                  quote: "Joined a study group for AI and learned more in one week than a month alone!",
                  name: "Alex R.",
                  title: "AI Enthusiast",
                },
                {
                  quote: "Voice rooms made late-night cramming sessions actually fun.",
                  name: "Sarah K.",
                  title: "Med Student",
                },
                {
                  quote: "The feed algorithm is spot-on—only relevant posts show up.",
                  name: "Mike T.",
                  title: "Engineering Major",
                },
                {
                  quote: "Created my own community for rare languages. Found my tribe!",
                  name: "Lena P.",
                  title: "Linguistics Student",
                },
                {
                  quote: "From zero to hero in quantum physics thanks to Edu Connect.",
                  name: "Jordan L.",
                  title: "Physics Grad",
                },
              ]}
              direction="right"
              speed="slower"
            />
          </div>
        </section>

        {/* Popular Communities Section */}
        <section className="py-24">
          <div className="container mx-auto px-6">
            <h2 className="text-4xl font-bold text-white text-center mb-16">Popular Communities</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto mb-12">
              {topCommunities.map(community => (
                <CommunityCard key={community.id} community={community} variant="landing" />
              ))}
            </div>
            <div className="text-center">
              <Link to="/explore-communities" className="px-8 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold rounded-xl shadow-2xl hover:shadow-yellow-500/25 transition-all duration-300 transform hover:scale-105 border border-yellow-400/30">
                Explore All Communities
              </Link>
            </div>
          </div>
        </section>

        {/* Our Mission Section */}
        <section className="py-24">
          <div className="container mx-auto px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="text-center max-w-4xl mx-auto"
            >
              <h3 className="text-3xl font-bold text-white mb-6">Our Mission</h3>
              <p className="text-gray-300 text-lg leading-relaxed">
                Edu Connect was born from the belief that learning should be collaborative, accessible, and enjoyable.
                We're building a platform where students can connect, share knowledge, and grow together—creating
                a global community that supports academic success and personal development.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Footer */}
        <footer className="text-gray-400 py-12">
          <div className="container mx-auto px-6 text-center">
              <p>&copy; 2025 Edu Connect. All rights reserved.</p>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default WelcomePage;
