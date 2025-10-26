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

  const createPeerConnection = useCallback(
    async (targetUserId) => {
      if (!currentUser?.uid) return null;

      const pc = new RTCPeerConnection({
        iceServers: [
          {
            urls: "stun:stun.relay.metered.ca:80",
          },
          {
            urls: "turn:global.relay.metered.ca:80",
            username: "09a1d68df78ec1ae5801cbfe",
            credential: "bPwtdRzeS5avVDsj",
          },
          {
            urls: "turn:global.relay.metered.ca:80?transport=tcp",
            username: "09a1d68df78ec1ae5801cbfe",
            credential: "bPwtdRzeS5avVDsj",
          },
          {
            urls: "turn:global.relay.metered.ca:443",
            username: "09a1d68df78ec1ae5801cbfe",
            credential: "bPwtdRzeS5avVDsj",
          },
          {
            urls: "turns:global.relay.metered.ca:443?transport=tcp",
            username: "09a1d68df78ec1ae5801cbfe",
            credential: "bPwtdRzeS5avVDsj",
          },
        ],
      });

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current));
      }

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
          await addDoc(collection(db, 'communities', activeChannel.communityId, 'voiceCandidates'), {
            candidate: event.candidate.toJSON(),
            fromUserId: currentUser.uid,
            toUserId: targetUserId,
            timestamp: new Date(),
          });
        }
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
      if (!pc) return;
      peerConnectionsRef.current.set(targetUserId, pc);

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      await addDoc(collection(db, 'communities', communityId, 'voiceOffers'), {
        offer,
        fromUserId: currentUser.uid,
        toUserId: targetUserId,
        timestamp: new Date(),
      });
    },
    [createPeerConnection, currentUser?.uid]
  );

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
        // Load saved voice settings from localStorage
        const savedSettings = localStorage.getItem('voiceSettings');
        let selectedMic = '';
        if (savedSettings) {
          try {
            const settings = JSON.parse(savedSettings);
            selectedMic = settings.selectedMic || '';
          } catch (error) {
            console.error('Error loading voice settings:', error);
          }
        }

        const audioConstraints = {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        };

        // Use deviceId from options (for dynamic switching) or saved settings
        const deviceId = options.deviceId || selectedMic;
        if (deviceId) {
          audioConstraints.deviceId = { exact: deviceId };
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
    }

    setActiveChannel(null);
    setIsConnected(false);
    setIsMuted(false);
    setSpeakingUsers(new Set());
    setRemoteSpeakingUsers(new Set());
    setLocalSpeakingUsers(new Set());
  }, [activeChannel, currentUser]);

  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted;
        setIsMuted(!isMuted);
      }
    }
  }, [isMuted]);

  const showVoiceNotification = useCallback((user, action) => {
    const id = Date.now() + Math.random();
    setVoiceNotifications(prev => [...prev, { id, user, action }]);
  }, []);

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
    },
    [createPeerConnection, currentUser?.uid]
  );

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
  }, [activeChannel, isConnected, currentUser, handleOffer, handleAnswer, handleIceCandidate]);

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

    setPreviousParticipants(participants);
  }, [participants, isConnected, currentUser, showVoiceNotification, previousParticipants]);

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
