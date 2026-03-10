import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "firebase/auth";
import { auth } from "../firebase"; // aapke firebase config se

const SettingsPage = ({darkMode, setDarkMode }) => {
  const navigate = useNavigate();

  //for working of change password
   // Add these states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

const handleChangePassword = async () => {
  setError("");
  setSuccess("");

  if (newPassword !== confirmPassword) {
    setError("New passwords do not match ");
    return;
  }

  try {
    const user = auth.currentUser;
    if (!user) {
      setError("No user logged in");
      return;
    }

    // Re-authenticate
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);

    // Update password
    await updatePassword(user, newPassword);
    setSuccess("Password updated successfully ");

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    // Optional: Auto clear success message after 3 sec
    setTimeout(() => setSuccess(""), 3000);

  } catch (err) {
    setError(err.message);
  }
};



  // Local state for toggles
  const [notifications, setNotifications] = useState(true);
  const [privacy, setPrivacy] = useState("public");
  const [activityVisibility, setActivityVisibility] = useState(true);

  // Voice settings state
  const [audioDevices, setAudioDevices] = useState({ microphones: [], speakers: [] });
  const [selectedMic, setSelectedMic] = useState('');
  const [selectedSpeaker, setSelectedSpeaker] = useState('');
  const [inputVolume, setInputVolume] = useState(1);
  const [outputVolume, setOutputVolume] = useState(1);

  // Load voice settings from localStorage and audio devices
  useEffect(() => {
    // Load saved settings
    const savedSettings = localStorage.getItem('voiceSettings');
    if (savedSettings) {
      try {
        const settings = JSON.parse(savedSettings);
        setSelectedMic(settings.selectedMic || '');
        setSelectedSpeaker(settings.selectedSpeaker || '');
        setInputVolume(settings.inputVolume || 1);
        setOutputVolume(settings.outputVolume || 1);
      } catch (error) {
        console.error('Error loading voice settings:', error);
      }
    }

    // Load audio devices
    const loadAudioDevices = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const microphones = devices.filter(device => device.kind === 'audioinput');
        const speakers = devices.filter(device => device.kind === 'audiooutput');

        setAudioDevices({ microphones, speakers });

        // Set defaults if not already set
        if (microphones.length > 0 && !selectedMic) {
          setSelectedMic(microphones[0].deviceId);
        }
        if (speakers.length > 0 && !selectedSpeaker) {
          setSelectedSpeaker(speakers[0].deviceId);
        }
      } catch (error) {
        console.error('Error loading audio devices:', error);
      }
    };

    loadAudioDevices();
  }, []);

  // Save voice settings to localStorage whenever they change
  useEffect(() => {
    const settings = {
      selectedMic,
      selectedSpeaker,
      inputVolume,
      outputVolume
    };
    localStorage.setItem('voiceSettings', JSON.stringify(settings));
  }, [selectedMic, selectedSpeaker, inputVolume, outputVolume]);
  

  return (
    
    <div className="w-full bg-slate-800/50 backdrop-blur-lg rounded-lg p-8 border border-white/10 text-white">
      <h1 className="text-3xl font-bold mb-6 border-b border-white/10 pb-4">
        Settings
      </h1>

      {/* Profile Settings */}
      <div
        onClick={() => navigate("/app/profile/:username")}
        className="py-4 cursor-pointer hover:bg-white/5 rounded-lg px-2 transition"
      >
        <h2 className="text-lg font-semibold">Profile Details & Settings</h2>
        <p className="text-sm text-gray-400">
          Update your display name, bio, and profile picture
        </p>
      </div>
    <hr className="border-white/10 my-4" />

{/* Change Mode */}
{/* <div className="py-4">
<div className="flex items-center justify-between">
  <div>
    <h2 className="text-lg font-semibold">Change Mode</h2>
    <p className="text-sm text-gray-400 mb-0">By default dark mode. You can switch to light mode</p>
  </div>
  <button
    onClick={() => {setDarkMode(!darkMode)
              console.log("Dark mode toggled:", !darkMode);
    }}
    className={`px-4 py-2 rounded-lg font-semibold transition-colors duration-300 ${
      darkMode ? "bg-gray-600 text-white hover:bg-gray-500" : "bg-purple-600 text-white hover:bg-purple-700"
    }`}
  >
    {darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
  </button>
</div>
</div> 
<hr className="border-white/10 my-4" />*/}

      {/* Notifications */}
      <div className="py-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Notifications</h2>
            <p className="text-sm text-gray-400">Enable or disable notifications</p>
          </div>
          <label className="inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="hidden"
              checked={notifications}
              onChange={() => setNotifications(!notifications)}
            />
            <span className={`w-12 h-6 flex items-center rounded-full p-1 ${notifications ? "bg-purple-600" : "bg-gray-600"}`}>
              <span
                className={`bg-white w-4 h-4 rounded-full shadow transform transition ${notifications ? "translate-x-6" : ""}`}
              />
            </span>
          </label>
        </div>
        <p className="text-sm text-gray-400 mt-2">
          Email Notifications: New course added / new course created of your interest
        </p>
      </div>
      <hr className="border-white/10 my-4" />

      {/* Privacy */}
      <div className="py-4">
        <h2 className="text-lg font-semibold">Privacy</h2>

        <div className="mt-2 space-y-3">
          {/* Profile Visibility */}
          <div>
            <p className="text-sm text-gray-400 mb-1">Profile Visibility</p>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="profileVisibility"
                  value="public"
                  checked={privacy === "public"}
                  onChange={() => setPrivacy("public")}
                />
                Public
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="profileVisibility"
                  value="private"
                  checked={privacy === "private"}
                  onChange={() => setPrivacy("private")}
                />
                Private
              </label>
            </div>
          </div>

          {/* Activity Visibility */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Show my joined communities</span>
            <label className="inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="hidden"
                checked={activityVisibility}
                onChange={() => setActivityVisibility(!activityVisibility)}
              />
              <span className={`w-12 h-6 flex items-center rounded-full p-1 ${activityVisibility ? "bg-purple-600" : "bg-gray-600"}`}>
                <span
                  className={`bg-white w-4 h-4 rounded-full shadow transform transition ${activityVisibility ? "translate-x-6" : ""}`}
                />
              </span>
            </label>
          </div>
        </div>
      </div>
      <hr className="border-white/10 my-4" />

      {/* Voice & Audio Settings */}
      <div className="py-4">
        <h2 className="text-lg font-semibold mb-4">Voice & Audio</h2>
        <p className="text-sm text-gray-400 mb-4">
          Configure your microphone, speakers, and voice chat preferences
        </p>

        <div className="space-y-6">
          {/* Device Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Microphone Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Microphone
              </label>
              <select
                value={selectedMic}
                onChange={(e) => setSelectedMic(e.target.value)}
                className="w-full bg-slate-800 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                {audioDevices.microphones.map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `Microphone ${device.deviceId.slice(0, 8)}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Speaker Selection */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Speaker
              </label>
              <select
                value={selectedSpeaker}
                onChange={(e) => setSelectedSpeaker(e.target.value)}
                className="w-full bg-slate-800 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              >
                {audioDevices.speakers.map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || `Speaker ${device.deviceId.slice(0, 8)}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Volume Controls */}
          <div className="space-y-4">
            {/* Input Volume */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-slate-300">
                  Input Volume
                </label>
                <span className="text-sm text-slate-400">{Math.round(inputVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={inputVolume}
                onChange={(e) => setInputVolume(parseFloat(e.target.value))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Output Volume */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-slate-300">
                  Output Volume
                </label>
                <span className="text-sm text-slate-400">{Math.round(outputVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={outputVolume}
                onChange={(e) => setOutputVolume(parseFloat(e.target.value))}
                className="w-full h-2 bg-white/20 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          {/* Audio Quality Info */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <h4 className="text-sm font-medium text-slate-300 mb-3">Audio Quality Features</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Echo Cancellation
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Noise Suppression
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                Auto Gain Control
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                48kHz Sample Rate
              </div>
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10">
            <h4 className="text-sm font-medium text-slate-300 mb-3">Voice Chat Shortcuts</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-400">
              <div><kbd className="px-1 py-0.5 bg-slate-600 rounded text-xs">M</kbd> Mute/Unmute</div>
              <div><kbd className="px-1 py-0.5 bg-slate-600 rounded text-xs">S</kbd> Open Settings</div>
              <div><kbd className="px-1 py-0.5 bg-slate-600 rounded text-xs">L</kbd> Leave Channel</div>
              <div><kbd className="px-1 py-0.5 bg-slate-600 rounded text-xs">Esc</kbd> Close Modals</div>
            </div>
          </div>
        </div>
      </div>
      <hr className="border-white/10 my-4" />

      {/* Change Password */}
<div className="py-4">
  <h2 className="text-lg font-semibold mb-2">Change Password</h2>
  <div className="space-y-3">
    {/* Current Password */}
    <input
      type="password"
      placeholder="Current Password"
      value={currentPassword}
      onChange={(e) => setCurrentPassword(e.target.value)}
      className="w-full bg-white/5 border border-white/20 rounded-lg px-3 py-2 focus:outline-none"
       autoComplete="off"
      key="current-password"
    />

    {/* New Password */}
    <input
      type="password"
      placeholder="New Password"
      value={newPassword}
      onChange={(e) => setNewPassword(e.target.value)}
      className="w-full bg-white/5 border border-white/20 rounded-lg px-3 py-2 focus:outline-none"
      autoComplete="new-password"
      key="new-password"
     />

    {/* Confirm Password */}
    <input
      type="password"
      placeholder="Confirm New Password"
      value={confirmPassword}
      onChange={(e) => setConfirmPassword(e.target.value)}
      className="w-full bg-white/5 border border-white/20 rounded-lg px-3 py-2 focus:outline-none"
       autoComplete="new-password"
        key="confirmPassword"
    />

    {/* Update Button */}
    <button
      type="button" // ✅ ensure button doesn't submit a form
      onClick={async () => {
        await handleChangePassword(); 
        // clear fields only after success
        if (!error) {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          setTimeout(() => setSuccess(""), 3000); // auto hide success
        }
      }}
      className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg font-semibold text-white"
    >
      Update Password
    </button>

    {/* Show messages */}
    {error && <p className="text-red-500 text-sm">{error}</p>}
    {success && <p className="text-green-500 text-sm">{success}</p>}
  </div>
</div>


      <hr className="border-white/10 my-4" />

      {/* Deactivate Account */}
      {/* <div className="py-4">
        <h2 className="text-lg font-semibold mb-2">Deactivate Account Temporarily</h2>
        <p className="text-sm text-gray-400 mb-2">
          You can deactivate your account temporarily and reactivate anytime by logging in again.
        </p>
        <button className="bg-yellow-600 hover:bg-yellow-700 px-4 py-2 rounded-lg font-semibold">
          Deactivate Account
        </button>
      </div> 
      <hr className="border-white/10 my-4" /> */}

      {/* Delete Account */}
      <div className="py-4">
        <h2 className="text-lg font-semibold mb-2">Delete Account</h2>
        <p className="text-sm text-gray-400 mb-2">
          Once deleted, your account cannot be recovered.
        </p>
        <button className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg font-semibold">
          Delete Account
        </button>
      </div>
    </div>
  );
};

export default SettingsPage;
