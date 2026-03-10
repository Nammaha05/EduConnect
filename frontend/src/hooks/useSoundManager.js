import { useCallback, useRef, useState } from 'react';

// Sound manager hook for handling both custom audio files and generated tones
const useSoundManager = () => {
  const audioContextRef = useRef(null);
  const loadedSoundsRef = useRef(new Map());
  const [isEnabled, setIsEnabled] = useState(true);
  const [masterVolume, setMasterVolume] = useState(0.3); // Default 30% volume

  // Initialize audio context
  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContextRef.current;
  }, []);

  // Load custom audio file
  const loadSound = useCallback(async (soundName, filePath) => {
    if (loadedSoundsRef.current.has(soundName)) {
      return loadedSoundsRef.current.get(soundName);
    }

    try {
      const response = await fetch(filePath);
      const arrayBuffer = await response.arrayBuffer();
      const audioContext = getAudioContext();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

      loadedSoundsRef.current.set(soundName, audioBuffer);
      return audioBuffer;
    } catch (error) {
      console.warn(`Failed to load sound: ${soundName}`, error);
      return null;
    }
  }, [getAudioContext]);

  // Play custom audio file
  const playCustomSound = useCallback(async (soundName, filePath) => {
    if (!isEnabled) return;

    const audioBuffer = await loadSound(soundName, filePath);
    if (!audioBuffer) return;

    try {
      const audioContext = getAudioContext();
      const source = audioContext.createBufferSource();
      const gainNode = audioContext.createGain();

      source.buffer = audioBuffer;
      gainNode.gain.value = masterVolume;

      source.connect(gainNode);
      gainNode.connect(audioContext.destination);

      source.start();
    } catch (error) {
      console.warn(`Failed to play custom sound: ${soundName}`, error);
    }
  }, [isEnabled, masterVolume, loadSound, getAudioContext]);

  // Generate and play simple tones
  const playTone = useCallback((frequency, duration = 200, type = 'sine') => {
    if (!isEnabled) return;

    try {
      const audioContext = getAudioContext();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      oscillator.type = type;

      gainNode.gain.setValueAtTime(masterVolume, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.start();
      oscillator.stop(audioContext.currentTime + duration / 1000);
    } catch (error) {
      console.warn('Failed to play tone:', error);
    }
  }, [isEnabled, masterVolume, getAudioContext]);

  // Predefined sound effects
  const playSound = useCallback((soundType) => {
    switch (soundType) {
      case 'voice_join':
        playCustomSound('voice_join', '/sounds/voice_join.mp3');
        break;
      case 'voice_leave':
        playCustomSound('voice_leave', '/sounds/voice_leave.mp3');
        break;
      case 'mute':
        playTone(800, 150, 'square'); // Quick click for mute
        break;
      case 'unmute':
        playTone(600, 150, 'square'); // Different tone for unmute
        break;
      case 'message_sent':
        playTone(1000, 100, 'sine'); // Short confirmation beep
        break;
      case 'message_received':
        playTone(800, 150, 'triangle'); // Gentle notification
        break;
      default:
        console.warn(`Unknown sound type: ${soundType}`);
    }
  }, [playCustomSound, playTone]);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(console.warn);
    }
    loadedSoundsRef.current.clear();
  }, []);

  return {
    playSound,
    setIsEnabled,
    setMasterVolume,
    isEnabled,
    masterVolume,
    cleanup
  };
};

export default useSoundManager;
