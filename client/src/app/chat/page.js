'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import io from 'socket.io-client';
import { 
  Mic, MicOff, Video, VideoOff, Send, Paperclip, 
  ArrowLeft, RefreshCw, AlertCircle, MessageSquare, Download 
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};

// Size of chunks for file transfer (16KB is safe for WebRTC Data Channels)
const CHUNK_SIZE = 16384; 

function getLocalCountry() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return { name: 'United States', code: 'US', flag: '🇺🇸' };
    
    const tzMap = {
      'Asia/Jakarta': { name: 'Indonesia', code: 'ID', flag: '🇮🇩' },
      'Asia/Surabaya': { name: 'Indonesia', code: 'ID', flag: '🇮🇩' },
      'Asia/Makassar': { name: 'Indonesia', code: 'ID', flag: '🇮🇩' },
      'Asia/Jayapura': { name: 'Indonesia', code: 'ID', flag: '🇮🇩' },
      'Asia/Kolkata': { name: 'India', code: 'IN', flag: '🇮🇳' },
      'Asia/Calcutta': { name: 'India', code: 'IN', flag: '🇮🇳' },
      'Asia/Karachi': { name: 'Pakistan', code: 'PK', flag: '🇵🇰' },
      'Asia/Dhaka': { name: 'Bangladesh', code: 'BD', flag: '🇧🇩' },
      'Asia/Manila': { name: 'Philippines', code: 'PH', flag: '🇵🇭' },
      'Asia/Singapore': { name: 'Singapore', code: 'SG', flag: '🇸🇬' },
      'Asia/Kuala_Lumpur': { name: 'Malaysia', code: 'MY', flag: '🇲🇾' },
      'Asia/Bangkok': { name: 'Thailand', code: 'TH', flag: '🇹🇭' },
      'Asia/Saigon': { name: 'Vietnam', code: 'VN', flag: '🇻🇳' },
      'Asia/Ho_Chi_Minh': { name: 'Vietnam', code: 'VN', flag: '🇻🇳' },
      'Asia/Seoul': { name: 'South Korea', code: 'KR', flag: '🇰🇷' },
      'Asia/Tokyo': { name: 'Japan', code: 'JP', flag: '🇯🇵' },
      'Asia/Shanghai': { name: 'China', code: 'CN', flag: '🇨🇳' },
      'Asia/Hong_Kong': { name: 'Hong Kong', code: 'HK', flag: '🇭🇰' },
      'Asia/Taipei': { name: 'Taiwan', code: 'TW', flag: '🇹🇼' },
      'Asia/Dubai': { name: 'United Arab Emirates', code: 'AE', flag: '🇦🇪' },
      'Asia/Riyadh': { name: 'Saudi Arabia', code: 'SA', flag: '🇸🇦' },
      
      'America/New_York': { name: 'United States', code: 'US', flag: '🇺🇸' },
      'America/Chicago': { name: 'United States', code: 'US', flag: '🇺🇸' },
      'America/Denver': { name: 'United States', code: 'US', flag: '🇺🇸' },
      'America/Los_Angeles': { name: 'United States', code: 'US', flag: '🇺🇸' },
      'America/Phoenix': { name: 'United States', code: 'US', flag: '🇺🇸' },
      'America/Anchorage': { name: 'United States', code: 'US', flag: '🇺🇸' },
      'America/Honolulu': { name: 'United States', code: 'US', flag: '🇺🇸' },
      'America/Toronto': { name: 'Canada', code: 'CA', flag: '🇨🇦' },
      'America/Vancouver': { name: 'Canada', code: 'CA', flag: '🇨🇦' },
      'America/Mexico_City': { name: 'Mexico', code: 'MX', flag: '🇲🇽' },
      'America/Sao_Paulo': { name: 'Brazil', code: 'BR', flag: '🇧🇷' },
      'America/Argentina/Buenos_Aires': { name: 'Argentina', code: 'AR', flag: '🇦🇷' },
      'America/Bogota': { name: 'Colombia', code: 'CO', flag: '🇨🇴' },
      
      'Europe/London': { name: 'United Kingdom', code: 'GB', flag: '🇬🇧' },
      'Europe/Paris': { name: 'France', code: 'FR', flag: '🇫🇷' },
      'Europe/Berlin': { name: 'Germany', code: 'DE', flag: '🇩🇪' },
      'Europe/Rome': { name: 'Italy', code: 'IT', flag: '🇮🇹' },
      'Europe/Madrid': { name: 'Spain', code: 'ES', flag: '🇪🇸' },
      'Europe/Moscow': { name: 'Russia', code: 'RU', flag: '🇷🇺' },
      'Europe/Istanbul': { name: 'Turkey', code: 'TR', flag: '🇹🇷' },
      'Europe/Kiev': { name: 'Ukraine', code: 'UA', flag: '🇺🇦' },
      'Europe/Amsterdam': { name: 'Netherlands', code: 'NL', flag: '🇳🇱' },
      
      'Australia/Sydney': { name: 'Australia', code: 'AU', flag: '🇦🇺' },
      'Australia/Melbourne': { name: 'Australia', code: 'AU', flag: '🇦🇺' },
      'Australia/Brisbane': { name: 'Australia', code: 'AU', flag: '🇦🇺' },
      'Australia/Perth': { name: 'Australia', code: 'AU', flag: '🇦🇺' },
      
      'Africa/Cairo': { name: 'Egypt', code: 'EG', flag: '🇪🇬' },
      'Africa/Johannesburg': { name: 'South Africa', code: 'ZA', flag: '🇿🇦' },
      'Africa/Lagos': { name: 'Nigeria', code: 'NG', flag: '🇳🇬' },
      'Africa/Nairobi': { name: 'Kenya', code: 'KE', flag: '🇰🇪' }
    };
    
    if (tzMap[tz]) return tzMap[tz];
    
    const parts = tz.split('/');
    if (parts.length > 1) {
      const city = parts[1].replace(/_/g, ' ');
      return { name: city, code: 'UN', flag: '🌐' };
    }
    
    return { name: 'United States', code: 'US', flag: '🇺🇸' };
  } catch (e) {
    return { name: 'United States', code: 'US', flag: '🇺🇸' };
  }
}

function ChatContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const modeParam = searchParams.get('mode') || 'text';
  const gender = searchParams.get('gender') || 'male';
  const ageGroup = searchParams.get('ageGroup') || '18-23';
  const tagsParam = searchParams.get('tags') || '';
  const tags = tagsParam ? tagsParam.split(',') : [];

  const [currentMode, setCurrentMode] = useState(modeParam); // 'text' | 'video'
  const [videoUpgradeState, setVideoUpgradeState] = useState('idle'); // 'idle' | 'sending' | 'incoming'
  const [status, setStatus] = useState('searching'); // 'searching', 'connected', 'disconnected', 'error'
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [sharedTags, setSharedTags] = useState([]);
  const [progressInfo, setProgressInfo] = useState(null); // { name, type, progress }
  const [mobileTab, setMobileTab] = useState('video'); // 'video' | 'chat'
  const [peerDetails, setPeerDetails] = useState(null); // { gender, ageGroup, country, countryFlag }


  // Refs for WebRTC & Socket
  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const dataChannelRef = useRef(null);
  
  // File receiving buffer
  const receiveBufferRef = useRef([]);
  const receivedSizeRef = useRef(0);
  const currentFileInfoRef = useRef(null); // { name, type, size }

  // Video stream refs
  const localStreamRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const [remoteStream, setRemoteStream] = useState(null);

  // Chat window scroll ref
  const messagesEndRef = useRef(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  // Connect and start matchmaking on page load
  useEffect(() => {
    document.body.classList.add('chat-page-active');
    initChat();
    return () => {
      document.body.classList.remove('chat-page-active');
      cleanUpEverything();
    };
  }, []);

  // Update video element source when stream changes
  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [status, videoEnabled]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream, status]);

  // Clean up WebRTC and sockets
  const cleanUpEverything = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (dataChannelRef.current) {
      dataChannelRef.current.close();
      dataChannelRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setRemoteStream(null);
  };

  // Initialize or reset chat state
  const initChat = async () => {
    cleanUpEverything();
    setStatus('searching');
    setPeerDetails(null);
    setMessages([{ id: 'sys-start', sender: 'system', text: 'Looking for a stranger...' }]);

    // 1. Get media devices if in video mode
    if (currentMode === 'video') {
      try {
        if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: 640, height: 480, facingMode: 'user' },
            audio: true
          });
          localStreamRef.current = stream;
          
          // Match existing controls state
          stream.getVideoTracks().forEach(t => t.enabled = videoEnabled);
          stream.getAudioTracks().forEach(t => t.enabled = audioEnabled);
          
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
        } else {
          console.warn('Camera/mic access is disabled in unsecure contexts.');
          setMessages(prev => [
            ...prev, 
            { id: 'sys-media-err', sender: 'system', text: 'Camera/mic access is disabled in unsecure contexts (requires HTTPS/localhost). Using text-only.' }
          ]);
        }
      } catch (err) {
        console.error('Error getting media devices:', err);
        setMessages(prev => [
          ...prev, 
          { id: 'sys-media-err', sender: 'system', text: 'Failed to access camera/mic. Using text-only.' }
        ]);
        // Fallback to text matching, but don't fail completely
      }
    }

    // 2. Initialize Socket connection
    const socketUrl = process.env.NEXT_PUBLIC_WS_URL || (typeof window !== 'undefined'
      ? `${window.location.protocol}//${window.location.hostname}:5000`
      : 'http://localhost:5000');
    socketRef.current = io(socketUrl, {
      transports: ['websocket'],
      autoConnect: true
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Connected to signaling server');
      const localCountry = getLocalCountry();
      socket.emit('find-match', { 
        mode: currentMode, 
        tags, 
        gender, 
        ageGroup, 
        country: localCountry.name, 
        countryFlag: localCountry.flag 
      });
    });

    socket.on('waiting', () => {
      setStatus('searching');
    });

    socket.on('match-found', async ({ peerId, roomId, isInitiator, sharedTags: matchedTags, peerDetails: matchedPeerDetails }) => {
      setSharedTags(matchedTags || []);
      setPeerDetails(matchedPeerDetails || null);
      setMessages(prev => [
        ...prev, 
        { id: `sys-match-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, sender: 'system', text: 'Stranger connected! Say hello.' }
      ]);
      setStatus('connected');

      // Create WebRTC Peer Connection
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;

      // Add local tracks to WebRTC
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      // Track ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('signal', { candidate: event.candidate });
        }
      };

      // Handle remote tracks
      pc.ontrack = (event) => {
        console.log('Received remote track', event.streams[0]);
        setRemoteStream(event.streams[0]);
      };

      // Set up data channel
      if (isInitiator) {
        // Initiator creates data channel
        const dc = pc.createDataChannel('chat');
        dataChannelRef.current = dc;
        setupDataChannel(dc);

        // Create SDP Offer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('signal', { sdp: pc.localDescription });
      } else {
        // Receiver waits for channel
        pc.ondatachannel = (event) => {
          const dc = event.channel;
          dataChannelRef.current = dc;
          setupDataChannel(dc);
        };
      }
    });

    socket.on('signal', async ({ sdp, candidate }) => {
      const pc = pcRef.current;
      if (!pc || pc.signalingState === 'closed') return;

      if (sdp) {
        // Only set remote description if signaling state allows it
        if (sdp.type === 'offer' || pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          if (sdp.type === 'offer') {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit('signal', { sdp: pc.localDescription });
          }
          // Process queued ICE candidates
          if (pc.iceCandidatesQueue) {
            for (const cand of pc.iceCandidatesQueue) {
              try {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              } catch (e) {
                console.error('Error adding queued ICE candidate', e);
              }
            }
            pc.iceCandidatesQueue = [];
          }
        }
      } else if (candidate) {
        try {
          if (pc.remoteDescription) {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } else {
            if (!pc.iceCandidatesQueue) pc.iceCandidatesQueue = [];
            pc.iceCandidatesQueue.push(candidate);
          }
        } catch (e) {
          console.error('Error adding ICE candidate', e);
        }
      }
    });

    socket.on('peer-left', () => {
      handlePeerDisconnect();
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });
  };

  // Configure WebRTC data channel events
  const setupDataChannel = (dc) => {
    dc.binaryType = 'arraybuffer';

    dc.onopen = () => {
      console.log('Data channel opened');
    };

    dc.onmessage = (event) => {
      if (typeof event.data === 'string') {
        // Handle JSON text messages or file control messages
        try {
          const msg = JSON.parse(event.data);
          
          if (msg.type === 'text') {
            setMessages(prev => [
              ...prev, 
              { id: msg.id, sender: 'stranger', text: msg.text, timestamp: msg.timestamp }
            ]);
          } else if (msg.type === 'video-upgrade-request') {
            setVideoUpgradeState('incoming');
          } else if (msg.type === 'video-upgrade-accept') {
            setVideoUpgradeState('idle');
            upgradeToVideoCall(true); // Initiator upgrades (starts offering tracks)
          } else if (msg.type === 'video-upgrade-decline') {
            setVideoUpgradeState('idle');
            setMessages(prev => [
              ...prev,
              { id: `sys-upgrade-dec-${Date.now()}`, sender: 'system', text: 'Stranger declined the video call request.' }
            ]);
          } else if (msg.type === 'video-upgrade-cancel') {
            setVideoUpgradeState('idle');
          } else if (msg.type === 'file-url') {
            setMessages(prev => [
              ...prev,
              {
                id: msg.id,
                sender: 'stranger',
                text: `Sent a file: ${msg.name}`,
                timestamp: msg.timestamp,
                file: {
                  name: msg.name,
                  type: msg.mimeType,
                  size: msg.size,
                  dataUrl: msg.url
                }
              }
            ]);
          } else if (msg.type === 'file-start') {
            // Initiate file receive buffer
            receiveBufferRef.current = [];
            receivedSizeRef.current = 0;
            currentFileInfoRef.current = {
              name: msg.name,
              type: msg.mimeType,
              size: msg.size
            };
            setProgressInfo({
              name: msg.name,
              type: 'receiving',
              progress: 0
            });
          } else if (msg.type === 'file-end') {
            // Combine buffers and build Object URL
            const fileInfo = currentFileInfoRef.current || { name: 'Attachment', type: 'application/octet-stream', size: 0 };
            const blob = new Blob(receiveBufferRef.current, { type: fileInfo.type });
            const dataUrl = URL.createObjectURL(blob);
            
            setMessages(prev => [
              ...prev,
              {
                id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                sender: 'stranger',
                text: `Sent a file: ${fileInfo.name}`,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                file: {
                  name: fileInfo.name,
                  type: fileInfo.type,
                  size: fileInfo.size,
                  dataUrl
                }
              }
            ]);

            // Reset receive ref
            receiveBufferRef.current = [];
            receivedSizeRef.current = 0;
            currentFileInfoRef.current = null;
            setProgressInfo(null);
          }
        } catch (e) {
          console.error('Error handling data channel string:', e);
        }
      } else {
        // Handle binary file chunks
        if (currentFileInfoRef.current) {
          receiveBufferRef.current.push(event.data);
          receivedSizeRef.current += event.data.byteLength;
          
          const progress = Math.round((receivedSizeRef.current / currentFileInfoRef.current.size) * 100);
          setProgressInfo({
            name: currentFileInfoRef.current.name,
            type: 'receiving',
            progress
          });
        }
      }
    };

    dc.onclose = () => {
      console.log('Data channel closed');
    };
  };

  // Handle peer disconnection clean up
  const handlePeerDisconnect = () => {
    setStatus('disconnected');
    setPeerDetails(null);
    setMessages(prev => [
      ...prev, 
      { id: `sys-left-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, sender: 'system', text: 'Stranger has disconnected.' }
    ]);
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    setRemoteStream(null);
  };

  // P2P Call signaling helpers
  const sendVideoUpgradeRequest = () => {
    const dc = dataChannelRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'video-upgrade-request' }));
      setVideoUpgradeState('sending');
    }
  };

  const acceptVideoUpgradeRequest = () => {
    const dc = dataChannelRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'video-upgrade-accept' }));
      setVideoUpgradeState('idle');
      upgradeToVideoCall(false); // Receiver upgrades
    }
  };

  const declineVideoUpgradeRequest = () => {
    const dc = dataChannelRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'video-upgrade-decline' }));
      setVideoUpgradeState('idle');
    }
  };

  const cancelVideoUpgradeRequest = () => {
    const dc = dataChannelRef.current;
    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify({ type: 'video-upgrade-cancel' }));
      setVideoUpgradeState('idle');
    }
  };

  const upgradeToVideoCall = async (isInitiator) => {
    // 1. Switch layout mode to video
    setCurrentMode('video');

    // 2. Access camera and mic
    let stream = null;
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' },
          audio: true
        });
        localStreamRef.current = stream;
        
        // Match existing controls state
        stream.getVideoTracks().forEach(t => t.enabled = videoEnabled);
        stream.getAudioTracks().forEach(t => t.enabled = audioEnabled);
        
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } else {
        alert('Camera/mic access is disabled in unsecure contexts (requires HTTPS/localhost).');
      }
    } catch (err) {
      console.error('Error getting media devices on upgrade:', err);
      alert('Failed to access camera/microphone.');
    }

    // 3. Add tracks to active RTCPeerConnection
    const pc = pcRef.current;
    if (pc && stream) {
      stream.getTracks().forEach(track => {
        pc.addTrack(track, stream);
      });
      
      // 4. Initiator triggers renegotiation
      if (isInitiator) {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          if (socketRef.current) {
            socketRef.current.emit('signal', { sdp: pc.localDescription });
          }
        } catch (e) {
          console.error('Error creating offer for video upgrade:', e);
        }
      }
    }
  };

  // Find a new stranger (Skip / Next)
  const handleNext = () => {
    if (socketRef.current) {
      socketRef.current.emit('skip');
    }
    initChat();
  };

  // Send text message
  const handleSendMessage = () => {
    if (!inputText.trim()) return;

    const dc = dataChannelRef.current;
    const msgId = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const payload = {
      type: 'text',
      id: msgId,
      text: inputText,
      timestamp
    };

    if (dc && dc.readyState === 'open') {
      dc.send(JSON.stringify(payload));
      setMessages(prev => [
        ...prev, 
        { id: msgId, sender: 'me', text: inputText, timestamp }
      ]);
      setInputText('');
    } else {
      console.error('Data channel is not open');
    }
  };

  // Send binary file (Image/Document)
  const handleSendFile = async (e) => {
    const file = e.target.files?.[0];
    const dc = dataChannelRef.current;
    if (!file || !dc || dc.readyState !== 'open') return;

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 1. If Supabase is configured, upload to Supabase storage
    if (supabase) {
      try {
        setProgressInfo({
          name: file.name,
          type: 'uploading',
          progress: 10
        });

        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        
        // Upload to bucket 'chat-uploads'
        setProgressInfo({ name: file.name, type: 'uploading', progress: 40 });
        const { data, error } = await supabase.storage
          .from('chat-uploads')
          .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (error) throw error;
        
        setProgressInfo({ name: file.name, type: 'uploading', progress: 80 });

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('chat-uploads')
          .getPublicUrl(fileName);

        setProgressInfo({ name: file.name, type: 'uploading', progress: 100 });

        const msgId = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const payload = {
          type: 'file-url',
          id: msgId,
          url: publicUrl,
          name: file.name,
          size: file.size,
          mimeType: file.type,
          timestamp
        };

        // Send metadata via Data Channel
        dc.send(JSON.stringify(payload));

        // Add file to local messages list
        setMessages(prev => [
          ...prev,
          {
            id: msgId,
            sender: 'me',
            text: `Sent a file: ${file.name}`,
            timestamp,
            file: {
              name: file.name,
              type: file.type,
              size: file.size,
              dataUrl: publicUrl
            }
          }
        ]);
        setProgressInfo(null);
      } catch (err) {
        console.error('Supabase upload error:', err);
        alert(`Failed to upload file to Supabase: ${err.message}. Falling back to Peer-to-Peer transfer...`);
        performP2PTransfer(file, dc, timestamp);
      }
    } else {
      // Fallback: WebRTC P2P chunked transfer
      performP2PTransfer(file, dc, timestamp);
    }
  };

  // Helper for WebRTC P2P chunk transfer
  const performP2PTransfer = (file, dc, timestamp) => {
    const fileReader = new FileReader();

    fileReader.onload = async (event) => {
      const buffer = event.target.result;
      
      // 1. Send file metadata start
      dc.send(JSON.stringify({
        type: 'file-start',
        name: file.name,
        size: file.size,
        mimeType: file.type
      }));

      // 2. Stream chunks
      let offset = 0;
      while (pcRef.current && offset < buffer.byteLength) {
        const chunk = buffer.slice(offset, offset + CHUNK_SIZE);
        dc.send(chunk);
        offset += CHUNK_SIZE;

        const progress = Math.round((offset / buffer.byteLength) * 100);
        setProgressInfo({
          name: file.name,
          type: 'sending',
          progress: Math.min(progress, 100)
        });

        // Delay to avoid buffer congestion
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      // 3. Send file metadata end
      if (pcRef.current) {
        dc.send(JSON.stringify({ type: 'file-end' }));
      }

      // Add file to local messages list
      const dataUrl = URL.createObjectURL(file);
      setMessages(prev => [
        ...prev,
        {
          id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          sender: 'me',
          text: `Sent a file: ${file.name}`,
          timestamp,
          file: {
            name: file.name,
            type: file.type,
            size: file.size,
            dataUrl
          }
        }
      ]);
      setProgressInfo(null);
    };

    fileReader.readAsArrayBuffer(file);
  };

  // Toggle Camera
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const track = localStreamRef.current.getVideoTracks()[0];
      if (track) {
        track.enabled = !track.enabled;
        setVideoEnabled(track.enabled);
      }
    }
  };

  // Toggle Microphone
  const toggleAudio = () => {
    if (localStreamRef.current) {
      const track = localStreamRef.current.getAudioTracks()[0];
      if (track) {
        track.enabled = !track.enabled;
        setAudioEnabled(track.enabled);
      }
    }
  };

  const handleBackToLanding = () => {
    cleanUpEverything();
    router.push('/');
  };

  // Format File Size helper
  const formatBytes = (bytes, decimals = 2) => {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  };

  // Centered Full-Width Layout for Text Mode
  if (currentMode === 'text') {
    return (
      <div className="chat-container text-mode-layout">
        <div className="text-chat-inner">
          {/* Header */}
          {status === 'connected' && peerDetails ? (
            <div className="stranger-details-card">
              <div className="stranger-main-row">
                <div className="stranger-profile-col">
                  <div className={`stranger-gender-avatar ${peerDetails.gender === 'female' ? 'female' : 'male'}`}>
                    {peerDetails.gender === 'female' ? '♀' : '♂'}
                  </div>
                  <div className="stranger-status-info">
                    <h4 className="stranger-name-text">Stranger</h4>
                    <div className="stranger-status-row">
                      <span className="status-dot-green"></span>
                      <span className="status-text-green">Connected</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button 
                    onClick={sendVideoUpgradeRequest} 
                    className="stranger-action-video-btn" 
                    title="Invite to video call"
                  >
                    <Video size={18} />
                  </button>
                  <button onClick={handleNext} className="skip-btn" style={{ padding: '0.5rem 0.9rem', borderRadius: '15px' }}>
                    <RefreshCw size={14} />
                    <span>Next</span>
                  </button>
                  <button onClick={handleBackToLanding} className="control-btn" style={{ width: '38px', height: '38px', borderRadius: '50%' }} title="Leave chat">
                    <ArrowLeft size={16} />
                  </button>
                </div>
              </div>
              <hr className="stranger-card-divider" />
              <div className="stranger-meta-row">
                <div className="stranger-meta-item">
                  <span className="stranger-flag-emoji">{peerDetails.countryFlag || '🌐'}</span>
                  <span>{peerDetails.country || 'Unknown'}</span>
                </div>
                <div className="stranger-meta-item">
                  <svg className="calendar-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '13px', height: '13px' }}>
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  <span>{peerDetails.ageGroup || '18-23'}</span>
                </div>
                {sharedTags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginLeft: 'auto' }}>
                    {sharedTags.map((t, i) => (
                      <span key={i} className="tag-pill" style={{ background: 'rgba(16, 185, 129, 0.15)', borderColor: 'rgba(16, 185, 129, 0.25)', color: '#a7f3d0', fontSize: '0.72rem', padding: '2px 8px' }}>
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="sidebar-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button onClick={handleBackToLanding} className="control-btn" style={{ width: '35px', height: '35px', marginRight: '8px' }} title="Leave chat">
                  <ArrowLeft size={16} />
                </button>
                <div className={`online-dot ${status === 'connected' ? '' : 'offline'}`} style={{ backgroundColor: status === 'connected' ? 'var(--color-accent)' : 'var(--color-danger)', boxShadow: status === 'connected' ? '0 0 8px var(--color-accent)' : 'none' }}></div>
                <h3 style={{ fontSize: '1.1rem' }}>FlameChat</h3>
              </div>
              {status === 'connected' && (
                <button onClick={handleNext} className="skip-btn" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                  <RefreshCw size={14} />
                  <span>Next</span>
                </button>
              )}
            </div>
          )}

          {/* Body */}
          {status === 'searching' && (
            <div className="status-overlay" style={{ flex: 1 }}>
              <div className="radar-loader">
                <span className="radar-ring"></span>
                <span className="radar-ring"></span>
                <span className="radar-ring"></span>
                <div className="radar-avatar">
                  <MessageSquare size={24} color="white" />
                </div>
              </div>
              <div>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Finding a partner...</h2>
                {tags.length > 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Matching tags: {tags.map(t => `#${t}`).join(', ')}
                  </p>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Looking for a random stranger globally</p>
                )}
              </div>
            </div>
          )}

          {status === 'disconnected' && (
            <div className="status-overlay" style={{ flex: 1 }}>
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
                <AlertCircle size={40} color="var(--color-danger)" />
              </div>
              <h2>Stranger Disconnected</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Want to chat with someone else?</p>
              <button className="gradient-btn" onClick={handleNext} style={{ padding: '0.85rem 2rem', borderRadius: '30px' }}>
                Find Next Stranger
              </button>
            </div>
          )}

          {status === 'connected' && (
            <>
              {/* Message Feed */}
              <div className="messages-list">
                {messages.map((msg, index) => (
                  <div key={msg.id || index} className={`chat-bubble ${msg.sender}`}>
                    {msg.text && <p>{msg.text}</p>}
                    
                    {msg.file && (
                      <div className="media-preview-container">
                        {msg.file.type.startsWith('image/') ? (
                          <img src={msg.file.dataUrl} alt={msg.file.name} />
                        ) : (
                          <div className="file-attachment">
                            <Paperclip size={18} />
                            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              <span style={{ fontSize: '0.85rem', fontWeight: 500, display: 'block' }}>{msg.file.name}</span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{formatBytes(msg.file.size)}</span>
                            </div>
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                          <a 
                            href={msg.file.dataUrl} 
                            download={msg.file.name} 
                            style={{ color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', textDecoration: 'none' }}
                          >
                            <Download size={14} />
                            <span>Download</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {msg.sender !== 'system' && (
                      <div className="bubble-meta">{msg.timestamp}</div>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Progress Indicator */}
              {progressInfo && (
                <div style={{ padding: '0.5rem 1.25rem', background: 'rgba(0,0,0,0.3)', borderTop: '1px solid var(--border-glass)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
                    <span>{progressInfo.type === 'uploading' ? 'Uploading' : progressInfo.type === 'sending' ? 'Sending' : 'Receiving'}: {progressInfo.name}</span>
                    <span>{progressInfo.progress}%</span>
                  </div>
                  <div className="transfer-progress-bar">
                    <div className="transfer-progress-fill" style={{ width: `${progressInfo.progress}%` }}></div>
                  </div>
                </div>
              )}

              {/* Input Area */}
              <div className="chat-input-area" style={{ padding: '0.75rem 1.25rem' }}>
                <div className="input-row">
                  <label 
                    className="control-btn" 
                    style={{ width: '42px', height: '42px', borderRadius: '12px', cursor: 'pointer', flexShrink: 0 }}
                    title="Share file/image anonymously"
                  >
                    <input 
                      type="file" 
                      style={{ display: 'none' }} 
                      onChange={handleSendFile} 
                    />
                    <Paperclip size={18} />
                  </label>
                  <input
                    type="text"
                    className="message-input"
                    placeholder="Type a message..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  />
                  <button 
                    className="control-btn" 
                    onClick={handleSendMessage} 
                    disabled={!inputText.trim()}
                    style={{ borderRadius: '12px', width: '42px', height: '42px', flexShrink: 0, backgroundColor: inputText.trim() ? 'var(--color-primary)' : 'rgba(255,255,255,0.03)' }}
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Split-Viewport Layout for Video Mode
  return (
    <div className={`chat-container ${mobileTab === 'video' ? 'mobile-show-video' : 'mobile-show-chat'}`}>
      {/* Mobile Tab Toggle (visible only on mobile) */}
      {status === 'connected' && (
        <div className="mobile-tab-toggle" style={{ zIndex: 40, position: 'absolute', top: 0, left: 0, right: 0 }}>
          <button 
            className={`tab-btn ${mobileTab === 'video' ? 'active' : ''}`}
            onClick={() => setMobileTab('video')}
          >
            Video
          </button>
          <button 
            className={`tab-btn ${mobileTab === 'chat' ? 'active' : ''}`}
            onClick={() => setMobileTab('chat')}
          >
            Chat
            {messages.filter(m => m.sender === 'stranger').length > 0 && (
              <span className="notification-dot"></span>
            )}
          </button>
        </div>
      )}
      {/* Left Area: Video Viewports OR Searching screen */}
      <main className="left-viewport">
        {/* Floating Header */}
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          zIndex: 30,
          display: 'flex',
          gap: '10px'
        }}>
          <button onClick={handleBackToLanding} className="control-btn" style={{ width: '40px', height: '40px' }} title="Leave chat">
            <ArrowLeft size={18} />
          </button>
        </div>

        {status === 'searching' && (
          <div className="status-overlay">
            <div className="radar-loader">
              <span className="radar-ring"></span>
              <span className="radar-ring"></span>
              <span className="radar-ring"></span>
              <div className="radar-avatar">
                <MessageSquare size={24} color="white" />
              </div>
            </div>
            <div>
              <h2 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Finding a partner...</h2>
              {tags.length > 0 ? (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  Matching tags: {tags.map(t => `#${t}`).join(', ')}
                </p>
              ) : (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Looking for a random stranger globally</p>
              )}
            </div>
          </div>
        )}

        {status === 'disconnected' && (
          <div className="status-overlay">
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
              <AlertCircle size={40} color="var(--color-danger)" />
            </div>
            <h2>Stranger Disconnected</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Want to chat with someone else?</p>
            <button className="gradient-btn" onClick={handleNext} style={{ padding: '0.85rem 2rem', borderRadius: '30px' }}>
              Find Next Stranger
            </button>
          </div>
        )}

        {(status === 'connected' || (mode === 'video' && status === 'disconnected')) && (
          <>
            {mode === 'video' ? (
              <div className="video-grid">
                {/* Remote Video (takes up full space) */}
                <div className="video-container">
                  {remoteStream ? (
                    <video ref={remoteVideoRef} autoPlay playsInline />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                      <Video size={48} />
                      <p style={{ marginTop: '0.5rem' }}>Waiting for stranger's video stream...</p>
                    </div>
                  )}
                  <div className="video-label">
                    <span>Stranger</span>
                  </div>
                </div>

                {/* Local Video Picture-in-Picture */}
                <div className="local-video-pip">
                  <video ref={localVideoRef} autoPlay playsInline muted />
                  <div className="video-label" style={{ bottom: '8px', left: '8px', padding: '2px 6px', fontSize: '0.7rem' }}>
                    <span>You</span>
                  </div>
                </div>

                {/* Video controls */}
                <div className="video-controls">
                  <button 
                    onClick={toggleAudio} 
                    className={`control-btn ${!audioEnabled ? 'active' : ''}`}
                    title={audioEnabled ? "Mute Mic" : "Unmute Mic"}
                  >
                    {audioEnabled ? <Mic size={20} /> : <MicOff size={20} />}
                  </button>
                  <button 
                    onClick={toggleVideo} 
                    className={`control-btn ${!videoEnabled ? 'active' : ''}`}
                    title={videoEnabled ? "Stop Camera" : "Start Camera"}
                  >
                    {videoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
                  </button>
                  <button 
                    onClick={handleNext} 
                    className="skip-btn"
                    title="Find someone new"
                  >
                    <RefreshCw size={18} />
                    <span>Skip</span>
                  </button>
                </div>
              </div>
            ) : (
              // Text mode viewport placeholder
              <div className="status-overlay">
                <div style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '1.5rem', borderRadius: '50%', marginBottom: '1rem' }}>
                  <MessageSquare size={50} className="gradient-text" />
                </div>
                <h2>Text Mode Active</h2>
                <p style={{ color: 'var(--text-secondary)', maxWidth: '300px' }}>
                  You are connected anonymously. Type your messages in the panel on the right.
                </p>
                {sharedTags.length > 0 && (
                  <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'center' }}>
                    {sharedTags.map((t, i) => (
                      <span key={i} className="tag-pill" style={{ background: 'rgba(16, 185, 129, 0.2)', borderColor: 'rgba(16, 185, 129, 0.3)', color: '#a7f3d0' }}>
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Right Area: Sidebar Message Box */}
      <aside className="right-sidebar">
        {status === 'connected' && peerDetails ? (
          <div className="stranger-details-card" style={{ borderRadius: '0px', borderTop: '0', borderLeft: '0', borderRight: '0', marginBottom: '0' }}>
            <div className="stranger-main-row">
              <div className="stranger-profile-col">
                <div className={`stranger-gender-avatar ${peerDetails.gender === 'female' ? 'female' : 'male'}`}>
                  {peerDetails.gender === 'female' ? '♀' : '♂'}
                </div>
                <div className="stranger-status-info">
                  <h4 className="stranger-name-text">Stranger</h4>
                  <div className="stranger-status-row">
                    <span className="status-dot-green"></span>
                    <span className="status-text-green">Connected</span>
                  </div>
                </div>
              </div>
              <button onClick={handleNext} className="skip-btn" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                <RefreshCw size={14} />
                <span>Next</span>
              </button>
            </div>
            <hr className="stranger-card-divider" />
            <div className="stranger-meta-row">
              <div className="stranger-meta-item">
                <span className="stranger-flag-emoji">{peerDetails.countryFlag || '🌐'}</span>
                <span>{peerDetails.country || 'Unknown'}</span>
              </div>
              <div className="stranger-meta-item">
                <svg className="calendar-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '13px', height: '13px' }}>
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <span>{peerDetails.ageGroup || '18-23'}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="sidebar-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div className={`online-dot ${status === 'connected' ? '' : 'offline'}`} style={{ backgroundColor: status === 'connected' ? 'var(--color-accent)' : 'var(--color-danger)', boxShadow: status === 'connected' ? '0 0 8px var(--color-accent)' : 'none' }}></div>
              <h3 style={{ fontSize: '1.1rem' }}>Chat Panel</h3>
            </div>
            {status === 'connected' && mode === 'text' && (
              <button onClick={handleNext} className="skip-btn" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                <RefreshCw size={14} />
                <span>Next</span>
              </button>
            )}
          </div>
        )}

        {/* Message Feed */}
        <div className="messages-list">
          {messages.map((msg, index) => (
            <div key={msg.id || index} className={`chat-bubble ${msg.sender}`}>
              {msg.text && <p>{msg.text}</p>}
              
              {/* Media File attachments */}
              {msg.file && (
                <div className="media-preview-container">
                  {msg.file.type.startsWith('image/') ? (
                    <img src={msg.file.dataUrl} alt={msg.file.name} />
                  ) : (
                    <div className="file-attachment">
                      <Paperclip size={18} />
                      <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: 500, display: 'block' }}>{msg.file.name}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{formatBytes(msg.file.size)}</span>
                      </div>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                    <a 
                      href={msg.file.dataUrl} 
                      download={msg.file.name} 
                      style={{ color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', textDecoration: 'none' }}
                    >
                      <Download size={14} />
                      <span>Download</span>
                    </a>
                  </div>
                </div>
              )}

              {msg.sender !== 'system' && (
                <div className="bubble-meta">{msg.timestamp}</div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* File Transfer Progress Indicator */}
        {progressInfo && (
          <div style={{ padding: '0.5rem 1.25rem', background: 'rgba(0,0,0,0.3)', borderTop: '1px solid var(--border-glass)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '4px' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px' }}>
                {progressInfo.type === 'sending' ? 'Sending' : 'Receiving'}: {progressInfo.name}
              </span>
              <span>{progressInfo.progress}%</span>
            </div>
            <div className="transfer-progress-bar">
              <div className="transfer-progress-fill" style={{ width: `${progressInfo.progress}%` }}></div>
            </div>
          </div>
        )}

        {/* Input Controls */}
        <div className="chat-input-area" style={{ padding: '0.75rem 1.25rem' }}>
          <div className="input-row">
            <label 
              className={`control-btn ${status !== 'connected' ? 'disabled' : ''}`} 
              style={{ width: '42px', height: '42px', borderRadius: '12px', cursor: status === 'connected' ? 'pointer' : 'default', opacity: status === 'connected' ? 1 : 0.4, flexShrink: 0 }}
              title="Share file/image anonymously"
            >
              <input 
                type="file" 
                style={{ display: 'none' }} 
                disabled={status !== 'connected'} 
                onChange={handleSendFile} 
              />
              <Paperclip size={18} />
            </label>
            <input
              type="text"
              className="message-input"
              placeholder={status === 'connected' ? "Type a message..." : "Waiting for match..."}
              disabled={status !== 'connected'}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            />
            <button 
              className="control-btn" 
              onClick={handleSendMessage} 
              disabled={status !== 'connected' || !inputText.trim()}
              style={{ borderRadius: '12px', width: '42px', height: '42px', flexShrink: 0, backgroundColor: inputText.trim() ? 'var(--color-primary)' : 'rgba(255,255,255,0.03)' }}
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </aside>
      {videoUpgradeState === 'incoming' && (
        <div className="call-overlay-modal" onClick={declineVideoUpgradeRequest}>
          <div className="call-card-container" onClick={(e) => e.stopPropagation()}>
            <div className="call-avatar-pulse-wrapper">
              <div className="call-avatar-pulse" style={{ fontSize: '2.2rem', fontWeight: 'bold' }}>
                {peerDetails?.gender === 'female' ? '♀' : '♂'}
              </div>
              <div className="call-pulse-ring"></div>
            </div>
            <h3 className="call-title">Incoming Video Call</h3>
            <p className="call-subtitle">Stranger is inviting you to switch to video chat...</p>
            <div className="call-action-row">
              <button className="call-btn-accept" onClick={acceptVideoUpgradeRequest}>
                Accept
              </button>
              <button className="call-btn-decline" onClick={declineVideoUpgradeRequest}>
                Decline
              </button>
            </div>
          </div>
        </div>
      )}

      {videoUpgradeState === 'sending' && (
        <div className="call-overlay-modal" onClick={cancelVideoUpgradeRequest}>
          <div className="call-card-container" onClick={(e) => e.stopPropagation()}>
            <div className="call-avatar-pulse-wrapper">
              <div className="call-avatar-pulse" style={{ fontSize: '2.2rem', fontWeight: 'bold' }}>
                {peerDetails?.gender === 'female' ? '♀' : '♂'}
              </div>
              <div className="call-pulse-ring"></div>
            </div>
            <h3 className="call-title">Calling Stranger...</h3>
            <p className="call-subtitle">Waiting for stranger to accept video invitation...</p>
            <button className="call-btn-cancel" onClick={cancelVideoUpgradeRequest}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0b0c10', color: 'white' }}>
        <p style={{ fontFamily: 'var(--font-sans)', color: '#9ca3af' }}>Loading Chat Session...</p>
      </div>
    }>
      <ChatContent />
    </Suspense>
  );
}

