import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Camera, LoaderCircle, CheckCircle2, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
// Correcting the import paths to be more robust
import { useAuth } from '../context/AuthContext';
import { db, auth } from '../firebase'; 
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';

// Debounce hook for username check
const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => { clearTimeout(handler); };
  }, [value, delay]);
  return debouncedValue;
};

const popularTags = [
  'JavaScript', 'React', 'Calculus', 'Linear Algebra', 'Data Structures',
  'History', 'Chemistry', 'Physics', 'Python', 'Java', 'UI/UX Design', 'Economics'
];

const ProfileSetupPage = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [dob, setDob] = useState('');
  const [bio, setBio] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [profileImage, setProfileImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [isUsernameAvailable, setIsUsernameAvailable] = useState(null);
  const debouncedUsername = useDebounce(username, 500);

  const checkUsernameAvailability = useCallback(async (uname) => {
    if (uname.length > 3) {
      setIsCheckingUsername(true);
      try {
        const usernameDocRef = doc(db, 'usernames', uname.toLowerCase());
        const docSnap = await getDoc(usernameDocRef);
        setIsUsernameAvailable(!docSnap.exists());
      } catch (err) {
        console.error("Error checking username:", err);
        setIsUsernameAvailable(false);
      } finally {
        setIsCheckingUsername(false);
      }
    } else {
      setIsUsernameAvailable(null);
    }
  }, []);

  useEffect(() => {
    checkUsernameAvailability(debouncedUsername);
  }, [debouncedUsername, checkUsernameAvailability]);

  const handleTagClick = (tag) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const handleImageChange = (e) => {
    setError('');
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png'];
      const maxSizeInBytes = 2 * 1024 * 1024; // 2MB
      if (!allowedTypes.includes(file.type)) return setError('Invalid file type. Please select a JPG or PNG.');
      if (file.size > maxSizeInBytes) return setError('File is too large. Maximum size is 2MB.');
      setProfileImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    if (age < 13) return setError("You must be at least 13 years old.");
    if (!isUsernameAvailable && username.length > 3) return setError("Username is already taken.");
    if (!currentUser) return setError("You must be logged in to create a profile.");

    setIsLoading(true);

    try {
      let imageUrl = '';
      if (profileImage) {
        const formData = new FormData();
        formData.append('file', profileImage);
        formData.append('upload_preset', 'edu_connect_profiles'); 
        
        const response = await fetch(`https://api.cloudinary.com/v1_1/${process.env.REACT_APP_CLOUDINARY_CLOUD_NAME}/image/upload`, {
          method: 'POST',
          body: formData,
        });

        const data = await response.json();
        if (data.secure_url) {
          imageUrl = data.secure_url;
        } else {
          throw new Error('Image upload failed.');
        }
      }

      const userDocRef = doc(db, 'users', currentUser.uid);
      const usernameDocRef = doc(db, 'usernames', username.toLowerCase());

      const userProfile = {
        uid: currentUser.uid,
        username: username,
        displayName: displayName,
        email: currentUser.email,
        dob: dob,
        bio: bio,
        selectedTags: selectedTags,
        profilePictureUrl: imageUrl || '',
        createdAt: serverTimestamp(),
      };
      
      const usernameMapping = {
        uid: currentUser.uid,
      };

      await setDoc(userDocRef, userProfile);
      await setDoc(usernameDocRef, usernameMapping);

      // Update Firebase Auth displayName as well
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: displayName
        });
      }

      navigate('/app'); 

    } catch (err) {
      setError("Failed to save profile. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const UsernameStatusIcon = () => {
    if (isCheckingUsername) return <LoaderCircle className="animate-spin text-gray-400" size={20} />;
    if (username.length > 3) {
      if (isUsernameAvailable) return <CheckCircle2 className="text-green-400" size={20} />;
      return <XCircle className="text-red-400" size={20} />;
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#4c3a7a] via-[#5c4a8d] to-[#3a2a60] text-gray-100 font-josefin flex flex-col items-center justify-center p-6">
      <motion.div 
        className="w-full max-w-2xl p-8 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 shadow-xl"
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      >
        <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-white">Set Up Your Profile</h1>
            <p className="text-gray-300 mt-2">Welcome! Let's get your profile ready.</p>
        </div>
        
        {error && <p className="bg-red-500/30 text-white text-center p-3 rounded-lg mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-center">
            <label htmlFor="profile-upload" className="relative cursor-pointer group">
              <div className="w-32 h-32 rounded-full bg-white/10 border-2 border-dashed border-white/30 flex items-center justify-center transition-all group-hover:border-white">
                {imagePreview ? <img src={imagePreview} alt="Preview" className="w-full h-full rounded-full object-cover" /> : <UserPlus className="w-16 h-16 text-white/50 transition-all group-hover:text-white" />}
                <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="w-8 h-8 text-white" />
                </div>
              </div>
            </label>
            <input type="file" id="profile-upload" className="hidden" accept="image/png, image/jpeg" onChange={handleImageChange} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-300 mb-2">Unique Username <span className="text-red-400">*</span></label>
              <div className="relative">
                <input type="text" id="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g., student_dev01" required pattern="^[a-zA-Z0-9_.]+$" title="Only letters, numbers, underscores, and periods." className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all" />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3"><UsernameStatusIcon /></div>
              </div>
            </div>
            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-gray-300 mb-2">Display Name <span className="text-red-400">*</span></label>
              <input type="text" id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g., Alex" required className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all" />
            </div>
          </div>

          <div>
            <label htmlFor="bio" className="block text-sm font-medium text-gray-300 mb-2">About Me / Bio</label>
            <textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell us a little about yourself..." rows="3" maxLength="150" className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all"></textarea>
            <p className="text-right text-xs text-gray-400 mt-1">{bio.length}/150</p>
          </div>

          <div>
            <label htmlFor="dob" className="block text-sm font-medium text-gray-300 mb-2">Date of Birth <span className="text-red-400">*</span></label>
            <input type="date" id="dob" value={dob} onChange={(e) => setDob(e.target.value)} required className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Select Your Interests <span className="text-red-400">*</span></label>
            <p className="text-xs text-gray-400 mb-4">Choose at least 3. This helps us personalize your feed from day one!</p>
            <div className="flex flex-wrap gap-3">
              {popularTags.map(tag => <button key={tag} type="button" onClick={() => handleTagClick(tag)} className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${selectedTags.includes(tag) ? 'bg-white text-[#3a2a60]' : 'bg-white/10 text-white hover:bg-white/20'}`}>{tag}</button>)}
            </div>
          </div>
          
          <div className="pt-4">
            <button type="submit" className="w-full bg-white text-[#3a2a60] font-bold py-3 px-8 rounded-lg shadow-2xl flex items-center justify-center transition-all transform hover:scale-105 disabled:opacity-50 disabled:scale-100" disabled={selectedTags.length < 3 || isLoading || !isUsernameAvailable}>
              {isLoading ? (<><LoaderCircle className="animate-spin mr-2" /> Saving...</>) : "Complete Profile"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default ProfileSetupPage;

