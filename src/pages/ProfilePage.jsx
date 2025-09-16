// src/pages/ProfilePage.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db } from "../firebase";
import { doc, getDoc } from "firebase/firestore";
import { LoaderCircle, Edit2 } from "lucide-react";

export default function ProfilePage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!currentUser) return;
      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (userDoc.exists()) {
          setProfile(userDoc.data());
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [currentUser]);

  if (loading) {
    return (
      <div className="w-full bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 border border-white/10 flex justify-center py-20 text-gray-400">
        <LoaderCircle className="animate-spin mr-2" />
        Loading profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="w-full bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 border border-white/10 text-gray-400">
        No profile data found.
      </div>
    );
  }

  return (
    <div className="p-6 flex justify_center">
      <div className="w-full max-w-3xl bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 border border-white/10">
      
    {/* Header with Edit button */}
    <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-4">
      <h1 className="text-3xl font-bold text-white">My Profile</h1>
      <button
        onClick={() => navigate("/profile-setup")}
        className="bg-purple-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
      >
        <Edit2 size={18} />
        Edit Profile
      </button>
    </div>

        {/* Profile Top */}
        <div className="flex items-center gap-6 mb-8">
          <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-700">
            {profile.profilePictureUrl ? (
              <img
                src={profile.profilePictureUrl}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400 text-2xl">
                👤
              </div>
            )}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">
              {profile.displayName}
            </h2>
            <p className="text-gray-400">@{profile.username}</p>
            <p className="text-sm text-gray-500">{profile.email}</p>
          </div>
        </div>

        {/* Bio */}
        {profile.bio && (
          <div className="mb-6">
            <h3 className="text-gray-300 font-semibold mb-2">About Me</h3>
            <p className="text-gray-400">{profile.bio}</p>
          </div>
        )}

        {/* DOB */}
        {profile.dob && (
          <div className="mb-6">
            <h3 className="text-gray-300 font-semibold mb-2">Date of Birth</h3>
            <p className="text-gray-400">{profile.dob}</p>
          </div>
        )}

        {/* Interests */}
        {profile.selectedTags?.length > 0 && (
          <div className="mb-6">
            <h3 className="text-gray-300 font-semibold mb-3">Interests</h3>
            <div className="flex flex-wrap gap-2">
              {profile.selectedTags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-purple-600/50 text-white text-sm"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Edit Button */}
        {/* <div className="mt-8 flex justify-end">
          <button
            onClick={() => navigate("/profile-setup")}
            className="bg-purple-600 text-white font-semibold py-2 px-6 rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
          >
            <Edit2 size={18} />
            Edit Profile
          </button>
        </div> */}
      </div>
    </div>
  );
}
