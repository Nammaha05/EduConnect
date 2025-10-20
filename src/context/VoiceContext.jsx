import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { collection, addDoc, onSnapshot, query, where, deleteDoc, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase.jsx';
import { useAuth } from './AuthContext.jsx';

const VoiceContext = createContext();

export const useVoice = () => {
  const context = useContext(VoiceContext);
  if (!context) {
    throw new Error('useVoice must be used within a VoiceProvider');
  }
  return context;
};

export const VoiceProvider = ({ children }) => {
  const { currentUser } = useAuth();

  // Global voice state
  const [activeChannel, setActiveChannel] = useState(null); // { communityId, communityName }
  const [participants, setParticipants] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speakingUsers, setSpeakingUsers] = useState(new Set());
  const [isWidgetExpanded, setIsWidgetExpanded] = useState(false);

  // Audio references
  const localStreamRef = useRef(null);
  const peerConnectionsRef = useRef(new Map());
  const remoteStreamsRef = useRef(new Map());
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const speakingTimeoutRef = useRef(null);

  // Get user data for display
  const getUserData = useCallback(async (userId) => {
    try {
      const userDocRef = doc(db, 'users', userId);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        return userDocSnap.data();
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
    return null;
  }, []);

  // Initialize WebRTC peer connection
  const createPeerConnection = useCallback(async (targetUserId) => {
    if (!currentUser?.uid) return null;

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });

    // Add local stream tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // Handle remote stream
    pc.ontrack = (event) => {
      remoteStreamsRef.current.set(targetUserId, event.streams[0]);
      // Play remote audio
      const audioElement = new Audio();
      audioElement.srcObject = event.streams[0];
      audioElement.play().catch(console.error);
    };

    // Handle ICE candidates
    pc.onicecandidate = async (event) => {
      if (event.candidate && activeChannel && currentUser?.uid) {
        try {
          await addDoc(collection(db, 'communities', activeChannel.communityId, 'voiceCandidates'), {
            candidate: event.candidate.toJSON(),
            fromUserId: currentUser.uid,
            toUserId: targetUserId,
            timestamp: new Date()
          });
        } catch (error) {
          console.error('Error sending ICE candidate:', error);
        }
      }
    };

    return pc;
  }, [activeChannel, currentUser?.uid]);

  // Initialize speaking detection
  const initializeSpeakingDetection = useCallback(async () => {
    if (!localStreamRef.current || !currentUser?.uid) return;

    try {
      // Create AudioContext if it doesn't exist
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }

      // Resume AudioContext if it's suspended (required by Chrome)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      analyserRef.current = audioContextRef.current.createAnalyser();
      const microphone = audioContextRef.current.createMediaStreamSource(localStreamRef.current);

      analyserRef.current.fftSize = 256;
      analyserRef.current.smoothingTimeConstant = 0.8;
      microphone.connect(analyserRef.current);

      const bufferLength = analyserRef.current.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkSpeaking = () => {
        if (!analyserRef.current || isMuted || !currentUser?.uid) return;

        analyserRef.current.getByteFrequencyData(dataArray);

        // Calculate average volume
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;

        // Speaking threshold (adjust as needed)
        const speakingThreshold = 15;

        if (average > speakingThreshold) {
          setSpeakingUsers(prev => new Set([...prev, currentUser.uid]));

          // Clear previous timeout
          if (speakingTimeoutRef.current) {
            clearTimeout(speakingTimeoutRef.current);
          }

          // Stop speaking indicator after 500ms of silence
          speakingTimeoutRef.current = setTimeout(() => {
            setSpeakingUsers(prev => {
              const newSet = new Set(prev);
              newSet.delete(currentUser.uid);
              return newSet;
            });
          }, 500);
        }

        requestAnimationFrame(checkSpeaking);
      };

      checkSpeaking();
    } catch (error) {
      console.error('Error initializing speaking detection:', error);
    }
  }, [currentUser?.uid, isMuted]);

  // Create WebRTC offer
  const createOffer = useCallback(async (targetUserId, communityId) => {
    if (!currentUser?.uid) return;

    try {
      const pc = await createPeerConnection(targetUserId);
      if (!pc) return; // If createPeerConnection returned null

      peerConnectionsRef.current.set(targetUserId, pc);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      await addDoc(collection(db, 'communities', communityId, 'voiceOffers'), {
        offer: offer,
        fromUserId: currentUser.uid,
        toUserId: targetUserId,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  }, [createPeerConnection, currentUser?.uid]);

  // Connect to existing participants
  const connectToExistingParticipants = useCallback(async (communityId) => {
    if (!currentUser?.uid) return;

    try {
      const participantsSnapshot = await getDocs(collection(db, 'communities', communityId, 'voiceParticipants'));
      const existingParticipants = participantsSnapshot.docs
        .map(doc => doc.data())
        .filter(p => p.userId !== currentUser.uid);

      for (const participant of existingParticipants) {
        await createOffer(participant.userId, communityId);
      }
    } catch (error) {
      console.error('Error connecting to existing participants:', error);
    }
  }, [currentUser?.uid, createOffer]);

  // Join voice channel
  const joinVoiceChannel = useCallback(async (communityId, communityName) => {
    if (!currentUser || !communityId) {
      console.error('joinVoiceChannel: Missing required parameters', { currentUser: !!currentUser, communityId });
      return;
    }

    // Ensure communityId is a string
    const communityIdStr = String(communityId);
    console.log('joinVoiceChannel: Joining with', { communityId: communityIdStr, communityName });

    try {
      // Load voice settings from localStorage
      const savedSettings = localStorage.getItem('voiceSettings');
      const voiceSettings = savedSettings ? JSON.parse(savedSettings) : {
        selectedMic: '',
        selectedSpeaker: '',
        inputVolume: 1,
        outputVolume: 1
      };

      // Get microphone access
      const constraints = {
        audio: {
          deviceId: voiceSettings.selectedMic ? { exact: voiceSettings.selectedMic } : undefined,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          volume: voiceSettings.inputVolume
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      localStreamRef.current = stream;

      // Add user to voice participants
      console.log('VoiceContext: Adding user to voice participants');
      await addDoc(collection(db, 'communities', communityId, 'voiceParticipants'), {
        userId: currentUser.uid,
        joinedAt: new Date(),
        isMuted: false
      });
      console.log('VoiceContext: User added to voice participants');

      // Set active channel
      console.log('VoiceContext: Setting active channel', { communityId, communityName });
      setActiveChannel({ communityId, communityName });
      setIsConnected(true);

      // Initialize speaking detection
      console.log('VoiceContext: Initializing speaking detection');
      initializeSpeakingDetection();

      // Connect to existing participants
      console.log('VoiceContext: Connecting to existing participants');
      await connectToExistingParticipants(communityId);

      console.log('VoiceContext: Voice channel joined successfully');

    } catch (error) {
      console.error('Error joining voice channel:', error);
      throw error; // Re-throw for error handling
    }
  }, [currentUser, initializeSpeakingDetection, connectToExistingParticipants]);

  // Leave voice channel
  const leaveVoiceChannel = useCallback(async () => {
    // Close all peer connections
    peerConnectionsRef.current.forEach(pc => pc.close());
    peerConnectionsRef.current.clear();

    // Stop local stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }

    // Remove from participants
    if (activeChannel && currentUser?.uid) {
      try {
        const participantsSnapshot = await getDocs(
          query(collection(db, 'communities', activeChannel.communityId, 'voiceParticipants'),
          where('userId', '==', currentUser.uid))
        );
        participantsSnapshot.docs.forEach(async (doc) => {
          await deleteDoc(doc.ref);
        });
      } catch (error) {
        console.error('Error leaving voice channel:', error);
      }
    }

    // Reset state
    setActiveChannel(null);
    setParticipants([]);
    setIsConnected(false);
    setIsMuted(false);
    setSpeakingUsers(new Set());
  }, [activeChannel, currentUser?.uid]);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  }, [isMuted]);

  // Handle incoming offer
  const handleOffer = useCallback(async (offerData, offerId, communityId) => {
    if (!currentUser?.uid) return;

    try {
      const pc = await createPeerConnection(offerData.fromUserId);
      if (!pc) return;

      peerConnectionsRef.current.set(offerData.fromUserId, pc);

      await pc.setRemoteDescription(new RTCSessionDescription(offerData.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await addDoc(collection(db, 'communities', communityId, 'voiceAnswers'), {
        answer: answer,
        fromUserId: currentUser.uid,
        toUserId: offerData.fromUserId,
        timestamp: new Date()
      });
    } catch (error) {
      console.error('Error handling offer:', error);
    }
  }, [createPeerConnection, currentUser?.uid]);

  // Handle incoming answer
  const handleAnswer = useCallback(async (answerData) => {
    try {
      const pc = peerConnectionsRef.current.get(answerData.fromUserId);
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(answerData.answer));
      }
    } catch (error) {
      console.error('Error handling answer:', error);
    }
  }, []);

  // Handle ICE candidate
  const handleIceCandidate = useCallback(async (candidateData) => {
    try {
      const pc = peerConnectionsRef.current.get(candidateData.fromUserId);
      if (pc) {
        await pc.addIceCandidate(new RTCIceCandidate(candidateData.candidate));
      }
    } catch (error) {
      console.error('Error handling ICE candidate:', error);
    }
  }, []);

  // Listen for voice participants when connected
  useEffect(() => {
    if (!activeChannel || !isConnected) {
      console.log('VoiceContext: Not listening for participants - activeChannel:', !!activeChannel, 'isConnected:', isConnected);
      return;
    }

    console.log('VoiceContext: Listening for participants in', activeChannel.communityId);

    const unsubscribe = onSnapshot(
      collection(db, 'communities', activeChannel.communityId, 'voiceParticipants'),
      async (snapshot) => {
        console.log('VoiceContext: Participants snapshot received, docs:', snapshot.docs.length);
        const participantsData = [];
        for (const doc of snapshot.docs) {
          const data = doc.data();
          console.log('VoiceContext: Participant data:', data);
          const userData = await getUserData(data.userId);
          participantsData.push({
            ...data,
            username: userData?.username || 'Anonymous',
            profilePictureUrl: userData?.profilePictureUrl
          });
        }
        console.log('VoiceContext: Setting participants:', participantsData.length);
        setParticipants(participantsData);

        // Note: Removed auto-disconnect logic as it was causing issues during join process
        // The user should only disconnect when explicitly leaving or on errors
      },
      (error) => {
        console.error('VoiceContext: Error listening to participants:', error);
      }
    );

    return () => {
      console.log('VoiceContext: Unsubscribing from participants listener');
      unsubscribe();
    };
  }, [activeChannel, isConnected, getUserData, currentUser?.uid]);

  // Listen for WebRTC offers when connected
  useEffect(() => {
    if (!activeChannel || !isConnected || !currentUser) return;

    const unsubscribe = onSnapshot(
      query(collection(db, 'communities', activeChannel.communityId, 'voiceOffers'),
      where('toUserId', '==', currentUser.uid)),
      async (snapshot) => {
        for (const docSnap of snapshot.docs) {
          const offerData = docSnap.data();
          await handleOffer(offerData, docSnap.id, activeChannel.communityId);
          await deleteDoc(docSnap.ref);
        }
      }
    );

    return () => unsubscribe();
  }, [activeChannel, isConnected, currentUser, handleOffer]);

  // Listen for WebRTC answers when connected
  useEffect(() => {
    if (!activeChannel || !isConnected || !currentUser) return;

    const unsubscribe = onSnapshot(
      query(collection(db, 'communities', activeChannel.communityId, 'voiceAnswers'),
      where('toUserId', '==', currentUser.uid)),
      async (snapshot) => {
        for (const docSnap of snapshot.docs) {
          const answerData = docSnap.data();
          await handleAnswer(answerData);
          await deleteDoc(docSnap.ref);
        }
      }
    );

    return () => unsubscribe();
  }, [activeChannel, isConnected, currentUser, handleAnswer]);

  // Listen for ICE candidates when connected
  useEffect(() => {
    if (!activeChannel || !isConnected || !currentUser) return;

    const unsubscribe = onSnapshot(
      query(collection(db, 'communities', activeChannel.communityId, 'voiceCandidates'),
      where('toUserId', '==', currentUser.uid)),
      async (snapshot) => {
        for (const docSnap of snapshot.docs) {
          const candidateData = docSnap.data();
          await handleIceCandidate(candidateData);
          await deleteDoc(docSnap.ref);
        }
      }
    );

    return () => unsubscribe();
  }, [activeChannel, isConnected, currentUser, handleIceCandidate]);

  // Cleanup when leaving voice channel
  useEffect(() => {
    if (!isConnected) {
      // Clear speaking detection
      if (speakingTimeoutRef.current) {
        clearTimeout(speakingTimeoutRef.current);
        speakingTimeoutRef.current = null;
      }

      // Close AudioContext when not connected
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(console.warn);
        audioContextRef.current = null;
        analyserRef.current = null;
      }
    }
  }, [isConnected]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      leaveVoiceChannel();
      if (speakingTimeoutRef.current) {
        clearTimeout(speakingTimeoutRef.current);
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(console.warn);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const value = {
    // State
    activeChannel,
    participants,
    isConnected,
    isMuted,
    speakingUsers,
    isWidgetExpanded,
    setIsWidgetExpanded,

    // Actions
    joinVoiceChannel,
    leaveVoiceChannel,
    toggleMute,
  };

  return (
    <VoiceContext.Provider value={value}>
      {children}
    </VoiceContext.Provider>
  );
};
