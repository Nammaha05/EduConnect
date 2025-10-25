import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { collection, addDoc, onSnapshot, query, where, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../firebase.jsx';
import { useAuth } from './AuthContext.jsx';
import VoiceNotification from '../components/VoiceNotification.jsx';

const VoiceContext = createContext();
export const useVoice = () => useContext(VoiceContext);

export const VoiceProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [activeChannel, setActiveChannel] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speakingUsers, setSpeakingUsers] = useState(new Set());
  const [localSpeakingUsers, setLocalSpeakingUsers] = useState(new Set());
  const [remoteSpeakingUsers, setRemoteSpeakingUsers] = useState(new Set());
  const [isWidgetExpanded, setIsWidgetExpanded] = useState(false);
  const [voiceNotifications, setVoiceNotifications] = useState([]);
  const [previousParticipants, setPreviousParticipants] = useState([]);

  const localStreamRef = useRef(null);
  const peerConnectionsRef = useRef(new Map());
  const remoteStreamsRef = useRef(new Map());
  const remoteAudioElementsRef = useRef(new Map());
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const rafIdRef = useRef(null);
  const speakingTimeoutRef = useRef(null);

  const getUserData = useCallback(async (userId) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      return userDoc.exists() ? userDoc.data() : null;
    } catch (error) {
      console.error('Error fetching user data:', error);
      return null;
    }
  }, []);

<<<<<<< Updated upstream
  // Initialize WebRTC peer connection
  const createPeerConnection = useCallback(async (targetUserId) => {
    if (!currentUser?.uid) return null;

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });
=======
  const createPeerConnection = useCallback(
    async (targetUserId) => {
      if (!currentUser?.uid) return null;
>>>>>>> Stashed changes

      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' },
          { urls: 'stun:stun4.l.google.com:19302' },
        ],
      });

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current));
      }

<<<<<<< Updated upstream
    // Handle ICE candidates
    pc.onicecandidate = async (event) => {
      if (event.candidate && activeChannel && currentUser?.uid) {
        try {
=======
      pc.ontrack = (event) => {
        const remoteStream = event.streams[0];
        remoteStreamsRef.current.set(targetUserId, remoteStream);

        // Create or reuse audio element per peer
        // Try to reuse an existing element for this userId
        let audioElement = remoteAudioElementsRef.current.get(targetUserId);
        if (!audioElement) {
          audioElement = document.createElement('audio');
          audioElement.autoplay = true;
          audioElement.playsInline = true;
          audioElement.volume = 1.0;
          // keep track for cleanup
          remoteAudioElementsRef.current.set(targetUserId, audioElement);
          // append to a lightweight container
          document.body.appendChild(audioElement);
        }
        audioElement.srcObject = remoteStream;

        // Attempt to play (may be blocked until user gesture)
        audioElement.play().catch((err) => {
          console.warn('Autoplay blocked for remote audio:', err);
        });
      };

      pc.onicecandidate = async (event) => {
        if (event.candidate && activeChannel) {
>>>>>>> Stashed changes
          await addDoc(collection(db, 'communities', activeChannel.communityId, 'voiceCandidates'), {
            candidate: event.candidate.toJSON(),
            fromUserId: currentUser.uid,
            toUserId: targetUserId,
            timestamp: new Date(),
          });
        }
<<<<<<< Updated upstream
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

=======
      };

      // Clean up when connection state changes
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'closed' || pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          // remove any associated audio element
          const el = remoteAudioElementsRef.current.get(targetUserId);
          if (el) {
            try { el.pause(); } catch (e) {}
            try { el.srcObject = null; } catch (e) {}
            if (el.parentNode) el.parentNode.removeChild(el);
            remoteAudioElementsRef.current.delete(targetUserId);
          }
          remoteStreamsRef.current.delete(targetUserId);
        }
      };

      return pc;
    },
    [activeChannel, currentUser?.uid]
  );

  const broadcastSpeakingState = useCallback(async (isSpeaking) => {
    if (!activeChannel || !currentUser) return;

    try {
      const speakingRef = doc(db, 'communities', activeChannel.communityId, 'voiceSpeakingStates', currentUser.uid);
      if (isSpeaking) {
        await setDoc(speakingRef, {
          isSpeaking: true,
          timestamp: new Date(),
          userId: currentUser.uid
        });
      } else {
        await deleteDoc(speakingRef);
      }
    } catch (error) {
      console.error('Error broadcasting speaking state:', error);
    }
  }, [activeChannel, currentUser]);

  const initializeSpeakingDetection = useCallback(async () => {
    if (!localStreamRef.current) return;
>>>>>>> Stashed changes
    try {
      if (!audioContextRef.current)
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();

      if (audioContextRef.current.state === 'suspended')
        await audioContextRef.current.resume();

      const mic = audioContextRef.current.createMediaStreamSource(localStreamRef.current);
      const analyser = audioContextRef.current.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      mic.connect(analyser);
      analyserRef.current = analyser;

      let isCurrentlySpeaking = false;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const checkSpeaking = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        const speakingThreshold = 15;

        if (avg > speakingThreshold && !isCurrentlySpeaking) {
          // Started speaking
          isCurrentlySpeaking = true;
          setLocalSpeakingUsers(new Set([currentUser.uid]));
          broadcastSpeakingState(true);
        } else if (avg <= speakingThreshold && isCurrentlySpeaking) {
          // Stopped speaking
          isCurrentlySpeaking = false;
          setLocalSpeakingUsers(new Set());
          broadcastSpeakingState(false);
        }

        rafIdRef.current = requestAnimationFrame(checkSpeaking);
      };
      checkSpeaking();
    } catch (error) {
      console.error('Speaking detection error:', error);
    }
  }, [broadcastSpeakingState]);

  const createOffer = useCallback(
    async (targetUserId, communityId) => {
      const pc = await createPeerConnection(targetUserId);
<<<<<<< Updated upstream
      if (!pc) return; // If createPeerConnection returned null

=======
      if (!pc) return;
>>>>>>> Stashed changes
      peerConnectionsRef.current.set(targetUserId, pc);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      await addDoc(collection(db, 'communities', communityId, 'voiceOffers'), {
        offer,
        fromUserId: currentUser.uid,
        toUserId: targetUserId,
        timestamp: new Date(),
      });
<<<<<<< Updated upstream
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
=======
    },
    [createPeerConnection, currentUser?.uid]
  );
>>>>>>> Stashed changes

  const connectToExistingParticipants = useCallback(
    async (communityId) => {
      const snapshot = await getDocs(collection(db, 'communities', communityId, 'voiceParticipants'));
      const others = snapshot.docs.map((d) => d.data()).filter((p) => p.userId !== currentUser.uid);
      for (const p of others) await createOffer(p.userId, communityId);
    },
    [currentUser?.uid, createOffer]
  );

  const joinVoiceChannel = useCallback(
    async (communityId, communityName, options = {}) => {
      if (!currentUser) return;
      try {
        const audioConstraints = {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        };
        if (options.deviceId) {
          audioConstraints.deviceId = { exact: options.deviceId };
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
        localStreamRef.current = stream;

        await addDoc(collection(db, 'communities', communityId, 'voiceParticipants'), {
          userId: currentUser.uid,
          joinedAt: new Date(),
        });

        setActiveChannel({ communityId, communityName });
        setIsConnected(true);
        await initializeSpeakingDetection();
        await connectToExistingParticipants(communityId);
      } catch (error) {
        console.error('Error joining voice channel:', error);
      }
    },
    [currentUser, initializeSpeakingDetection, connectToExistingParticipants]
  );

  const leaveVoiceChannel = useCallback(async () => {
    // Close peer connections and remove their audio elements
    peerConnectionsRef.current.forEach((pc, userId) => {
      try { pc.close(); } catch (e) {}
      const el = remoteAudioElementsRef.current.get(userId);
      if (el) {
        try { el.pause(); } catch (e) {}
        try { el.srcObject = null; } catch (e) {}
        if (el.parentNode) el.parentNode.removeChild(el);
        remoteAudioElementsRef.current.delete(userId);
      }
    });
    peerConnectionsRef.current.clear();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }

<<<<<<< Updated upstream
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
=======
    if (activeChannel && currentUser) {
      const snaps = await getDocs(
        query(collection(db, 'communities', activeChannel.communityId, 'voiceParticipants'), where('userId', '==', currentUser.uid))
      );
      snaps.forEach(async (docSnap) => await deleteDoc(docSnap.ref));

      // Clean up speaking state
      const speakingRef = doc(db, 'communities', activeChannel.communityId, 'voiceSpeakingStates', currentUser.uid);
      await deleteDoc(speakingRef);
    }

    // Cancel speaking detection loop and analyser
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (analyserRef.current) {
      try { analyserRef.current.disconnect(); } catch (e) {}
      analyserRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try { await audioContextRef.current.close(); } catch (e) {}
      audioContextRef.current = null;
>>>>>>> Stashed changes
    }

    setActiveChannel(null);
    setIsConnected(false);
    setIsMuted(false);
    setSpeakingUsers(new Set());
<<<<<<< Updated upstream
  }, [activeChannel, currentUser?.uid]);
=======
    setRemoteSpeakingUsers(new Set());
    setLocalSpeakingUsers(new Set());
  }, [activeChannel, currentUser]);
>>>>>>> Stashed changes

  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  }, [isMuted]);

<<<<<<< Updated upstream
  // Handle incoming offer
  const handleOffer = useCallback(async (offerData, offerId, communityId) => {
    if (!currentUser?.uid) return;

    try {
      const pc = await createPeerConnection(offerData.fromUserId);
      if (!pc) return;

      peerConnectionsRef.current.set(offerData.fromUserId, pc);
=======
  const showVoiceNotification = useCallback((user, action) => {
    const id = Date.now() + Math.random();
    setVoiceNotifications(prev => [...prev, { id, user, action }]);
  }, []);
>>>>>>> Stashed changes

  const dismissVoiceNotification = useCallback((id) => {
    setVoiceNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);

  const handleOffer = useCallback(
    async (data, id, communityId) => {
      const pc = await createPeerConnection(data.fromUserId);
      if (!pc) return;
      peerConnectionsRef.current.set(data.fromUserId, pc);

      // Check connection state before setting remote description
      if (pc.signalingState !== 'stable') {
        console.warn('Skipping offer handling - connection not in stable state:', pc.signalingState);
        return;
      }

      await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await addDoc(collection(db, 'communities', communityId, 'voiceAnswers'), {
        answer,
        fromUserId: currentUser.uid,
        toUserId: data.fromUserId,
        timestamp: new Date(),
      });
<<<<<<< Updated upstream
    } catch (error) {
      console.error('Error handling offer:', error);
    }
  }, [createPeerConnection, currentUser?.uid]);
=======
    },
    [createPeerConnection, currentUser?.uid]
  );
>>>>>>> Stashed changes

  const handleAnswer = useCallback(async (data) => {
    const pc = peerConnectionsRef.current.get(data.fromUserId);
    if (pc && pc.signalingState === 'have-local-offer') {
      await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
    } else {
      console.warn('Skipping answer handling - connection not in have-local-offer state:', pc?.signalingState);
    }
  }, []);

  const handleIceCandidate = useCallback(async (data) => {
    const pc = peerConnectionsRef.current.get(data.fromUserId);
    if (pc) await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
  }, []);

  // Listeners
  useEffect(() => {
    if (!activeChannel || !isConnected) return;
    const unsub = onSnapshot(collection(db, 'communities', activeChannel.communityId, 'voiceParticipants'), async (snap) => {
      const users = [];
      for (const doc of snap.docs) {
        const data = doc.data();
        const info = await getUserData(data.userId);
        users.push({ ...data, username: info?.username || 'Anonymous', profilePictureUrl: info?.profilePictureUrl });
      }
      setParticipants(users);
    });
    return () => unsub();
  }, [activeChannel, isConnected, getUserData]);

  useEffect(() => {
    if (!activeChannel || !isConnected || !currentUser) return;

    const unsubOffers = onSnapshot(
      query(collection(db, 'communities', activeChannel.communityId, 'voiceOffers'), where('toUserId', '==', currentUser.uid)),
      async (snap) => {
        for (const d of snap.docs) {
          await handleOffer(d.data(), d.id, activeChannel.communityId);
          await deleteDoc(d.ref);
        }
      }
    );

    const unsubAnswers = onSnapshot(
      query(collection(db, 'communities', activeChannel.communityId, 'voiceAnswers'), where('toUserId', '==', currentUser.uid)),
      async (snap) => {
        for (const d of snap.docs) {
          await handleAnswer(d.data());
          await deleteDoc(d.ref);
        }
      }
    );

    const unsubCandidates = onSnapshot(
      query(collection(db, 'communities', activeChannel.communityId, 'voiceCandidates'), where('toUserId', '==', currentUser.uid)),
      async (snap) => {
        for (const d of snap.docs) {
          await handleIceCandidate(d.data());
          await deleteDoc(d.ref);
        }
      }
    );

    // Listen for remote speaking states
    const unsubSpeaking = onSnapshot(collection(db, 'communities', activeChannel.communityId, 'voiceSpeakingStates'), (snap) => {
      const remoteSpeakers = new Set();
      snap.docs.forEach(doc => {
        const data = doc.data();
        if (data.userId !== currentUser.uid && data.isSpeaking) {
          remoteSpeakers.add(data.userId);
        }
      });
      setRemoteSpeakingUsers(remoteSpeakers);
    });

    return () => {
      unsubOffers();
      unsubAnswers();
      unsubCandidates();
      unsubSpeaking();
    };
<<<<<<< Updated upstream
  }, [activeChannel, isConnected, getUserData, currentUser?.uid]);
=======
  }, [activeChannel, isConnected, currentUser, handleOffer, handleAnswer, handleIceCandidate]);
>>>>>>> Stashed changes

  // Merge local and remote speaking users
  useEffect(() => {
    const mergedSpeakingUsers = new Set([...localSpeakingUsers, ...remoteSpeakingUsers]);
    // Only update if there's actually a change to avoid unnecessary re-renders
    setSpeakingUsers(current => {
      if (current.size !== mergedSpeakingUsers.size ||
          [...current].some(id => !mergedSpeakingUsers.has(id)) ||
          [...mergedSpeakingUsers].some(id => !current.has(id))) {
        return mergedSpeakingUsers;
      }
      return current;
    });
  }, [localSpeakingUsers, remoteSpeakingUsers]);

  // Voice activity notifications (use previousParticipants to compute diffs)
  useEffect(() => {
    if (!isConnected || !currentUser) return;

    const currentIds = participants.map(p => p.userId);
    const prevIds = previousParticipants.map(p => p.userId);

    const joined = participants.filter(p => !prevIds.includes(p.userId));
    const left = previousParticipants.filter(p => !currentIds.includes(p.userId));

    joined.forEach(user => {
      if (user.userId !== currentUser.uid) showVoiceNotification(user, 'joined');
    });
    left.forEach(user => {
      if (user.userId !== currentUser.uid) showVoiceNotification(user, 'left');
    });

<<<<<<< Updated upstream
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
=======
    setPreviousParticipants(participants);
  }, [participants, isConnected, currentUser, showVoiceNotification, previousParticipants]);
>>>>>>> Stashed changes

  const value = {
    activeChannel,
    participants,
    isConnected,
    isMuted,
    speakingUsers,
    isWidgetExpanded,
    setIsWidgetExpanded,
    joinVoiceChannel,
    leaveVoiceChannel,
    toggleMute,
  };

  return (
    <VoiceContext.Provider value={value}>
      {children}
      {/* Voice Notifications */}
      {voiceNotifications.map((notification) => (
        <VoiceNotification
          key={notification.id}
          user={notification.user}
          action={notification.action}
          onDismiss={() => dismissVoiceNotification(notification.id)}
        />
      ))}
    </VoiceContext.Provider>
  );
};
