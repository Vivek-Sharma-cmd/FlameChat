'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import io from 'socket.io-client';
import { MessageSquare, Video, Flame, X } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState('text'); // 'text' | 'video'
  const [gender, setGender] = useState('male'); // 'male' | 'female'
  const [ageGroup, setAgeGroup] = useState('18-23'); // '18-23' | '23+'
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);
  const [stats, setStats] = useState({ totalOnline: 0, inQueue: 0, inChat: 0 });
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Connect to socket just to get real-time stats
  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_WS_URL || (typeof window !== 'undefined'
      ? `${window.location.protocol}//${window.location.hostname}:5000`
      : 'http://localhost:5000');
    const socket = io(socketUrl, {
      transports: ['websocket'],
      autoConnect: true
    });

    socket.on('stats-update', (data) => {
      setStats(data);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleAddTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const cleanTag = tagInput.trim().replace(/,/g, '');
      if (cleanTag && !tags.includes(cleanTag) && tags.length < 3) {
        setTags([...tags, cleanTag]);
        setTagInput('');
      }
    }
  };

  const handleRemoveTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };

  const handleStart = () => {
    const tagsParam = tags.length > 0 ? `&tags=${encodeURIComponent(tags.join(','))}` : '';
    router.push(`/chat?mode=${mode}&gender=${gender}&ageGroup=${ageGroup}${tagsParam}`);
  };

  return (
    <div className="landing-content" style={{ minHeight: '100vh', justifyContent: 'center', padding: '1rem', position: 'relative' }}>
      
      {/* Brand Header top row */}
      <header className="brand-top-header">
        <button className="menu-hamburger-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" y1="12" x2="20" y2="12"></line>
            <line x1="4" y1="6" x2="20" y2="6"></line>
            <line x1="4" y1="18" x2="20" y2="18"></line>
          </svg>
        </button>
        <div className="brand-header-center">
          <h1 className="brand-title-text">Flame Chat</h1>
          <span className="brand-subtitle-link">www.flamechat.online</span>
        </div>
        <div className="language-selector-wrapper">
          <span className="flag-emoji-btn">🇬🇧</span>
          <span className="lang-text-btn">Find</span>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </div>
      </header>

      {/* Glowing Speech Bubble Logo */}
      <div className="logo-glow-wrapper">
        <div className="logo-glow-circle">
          <MessageSquare size={38} color="white" fill="white" style={{ opacity: 0.95 }} />
        </div>
      </div>

      {/* Main Brand Title & Subtitle */}
      <h2 className="landing-brand-title">Flamechat</h2>
      <span className="landing-brand-subtitle">FREE & ANONYMOUS</span>

      {/* Online Badge Pill */}
      <div className="online-badge-pill">
        <span className="online-badge-dot"></span>
        <span>{stats.totalOnline.toLocaleString()}+ online now</span>
      </div>

      {/* Capsule toggle tabs for Text/Video selection */}
      <div className="landing-capsule-toggle">
        <button 
          className={`capsule-toggle-btn ${mode === 'text' ? 'active' : ''}`}
          onClick={() => setMode('text')}
        >
          <MessageSquare size={16} />
          <span>Text</span>
        </button>
        <button 
          className={`capsule-toggle-btn ${mode === 'video' ? 'active' : ''}`}
          onClick={() => setMode('video')}
        >
          <Video size={16} />
          <span>Video</span>
        </button>
      </div>

      {/* Main Action Start Button */}
      <button className="landing-main-start-btn" onClick={() => setIsModalOpen(true)}>
        Start Chatting
      </button>

      {/* MODAL POPUP FOR DETAILS */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div className="modal-card-wrapper" onClick={(e) => e.stopPropagation()}>
            
            {/* Close modal X button */}
            <button className="modal-close-btn" onClick={() => setIsModalOpen(false)}>
              <X size={16} />
            </button>

            {/* Modal card container */}
            <div className="glass-panel main-welcome-card" style={{ boxShadow: 'none' }}>
              
              {/* Modal Card Header */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '1rem 0 1.5rem 0', textAlign: 'center' }}>
                <div className="welcome-avatar-icon" style={{ background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.25)' }}>
                  {mode === 'text' ? (
                    <MessageSquare size={24} color="var(--color-primary)" />
                  ) : (
                    <Video size={24} color="var(--color-secondary)" />
                  )}
                </div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: '1rem', display: 'flex', gap: '6px' }}>
                  Welcome to <span className="gradient-text">{mode === 'text' ? 'Text Chat' : 'Video Call'}</span>
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                  Start chatting anonymously instantly
                </p>
              </div>

              {/* Modal Form fields */}
              <div className="welcome-card-form">
                
                {/* Gender identification */}
                <div className="form-group">
                  <span className="form-group-label">I IDENTIFY AS</span>
                  <div className="gender-grid">
                    <div 
                      className={`gender-card ${gender === 'male' ? 'active' : ''}`}
                      onClick={() => setGender('male')}
                    >
                      <span className="gender-symbol male">♂</span>
                      <span className="gender-label-text">MALE</span>
                    </div>
                    <div 
                      className={`gender-card ${gender === 'female' ? 'active' : ''}`}
                      onClick={() => setGender('female')}
                    >
                      <span className="gender-symbol female">♀</span>
                      <span className="gender-label-text">FEMALE</span>
                    </div>
                  </div>
                </div>

                {/* Age selection */}
                <div className="form-group">
                  <span className="form-group-label">MY AGE GROUP</span>
                  <div className="age-grid">
                    <div 
                      className={`age-card ${ageGroup === '18-23' ? 'active' : ''}`}
                      onClick={() => setAgeGroup('18-23')}
                    >
                      18 ~ 23
                    </div>
                    <div 
                      className={`age-card ${ageGroup === '23+' ? 'active' : ''}`}
                      onClick={() => setAgeGroup('23+')}
                    >
                      23+
                    </div>
                  </div>
                </div>

                {/* Optional tag search fields */}
                <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                  <span className="form-group-label">MY INTERESTS (OPTIONAL - MAX 3)</span>
                  <div className="tags-input-wrapper" style={{ padding: '0.6rem 0.85rem' }}>
                    {tags.map((tag, index) => (
                      <span key={index} className="tag-pill" style={{ fontSize: '0.8rem' }}>
                        {tag}
                        <button className="tag-remove" onClick={() => handleRemoveTag(index)}>
                          &times;
                        </button>
                      </span>
                    ))}
                    {tags.length < 3 && (
                      <input
                        type="text"
                        className="tags-input"
                        placeholder={tags.length === 0 ? "e.g. music, gaming, movies" : "Add..."}
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleAddTag}
                        style={{ fontSize: '0.85rem' }}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Start matchmaking trigger */}
              <button 
                className="start-chatting-btn" 
                onClick={handleStart}
              >
                {mode === 'text' ? 'START CHATTING' : 'START CALLING'}
              </button>

              <p className="welcome-card-footer">
                By continuing, you agree to our Terms of Service & Privacy Policy
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
