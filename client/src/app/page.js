'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import io from 'socket.io-client';
import { MessageSquare, Video, Tag, X, Users, Globe, Flame } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState('text'); // 'text' | 'video'
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);
  const [stats, setStats] = useState({ totalOnline: 0, inQueue: 0, inChat: 0 });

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
      if (cleanTag && !tags.includes(cleanTag) && tags.length < 5) {
        setTags([...tags, cleanTag]);
        setTagInput('');
      }
    }
  };

  const handleRemoveTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };

  const handleStart = () => {
    // Navigate to /chat with query params
    const tagsParam = tags.length > 0 ? `&tags=${encodeURIComponent(tags.join(','))}` : '';
    router.push(`/chat?mode=${mode}${tagsParam}`);
  };

  return (
    <div className="landing-content">
      {/* Brand Header */}
      <header style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
        <Flame size={32} color="#ec4899" fill="#ec4899" />
        <span style={{ fontFamily: 'var(--font-heading)', fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
          Flame<span className="gradient-text">Chat</span>
        </span>
      </header>

      {/* Hero Header */}
      <h1 className="hero-title">
        Meet Strangers <br />
        <span className="gradient-text">Anonymously & Instantly</span>
      </h1>
      <p className="hero-subtitle">
        Talk to random people around the world via text or video. 
        No signup required. Completely private peer-to-peer media sharing.
      </p>

      {/* Online Stats Banner */}
      <div className="glass-panel" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        width: '100%',
        maxWidth: '500px',
        padding: '0.85rem 1.5rem',
        marginBottom: '2.5rem',
        fontSize: '0.9rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Users size={18} className="gradient-text" />
          <span><strong>{stats.totalOnline}</strong> online</span>
        </div>
        <div style={{ width: '1px', height: '20px', background: 'var(--border-glass)' }}></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Flame size={18} color="#ec4899" />
          <span><strong>{stats.inChat}</strong> chatting</span>
        </div>
        <div style={{ width: '1px', height: '20px', background: 'var(--border-glass)' }}></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Globe size={18} color="#10b981" />
          <span><strong>{stats.inQueue}</strong> in queue</span>
        </div>
      </div>

      {/* Mode Grid */}
      <div className="mode-grid">
        <div 
          className={`glass-panel mode-card ${mode === 'text' ? 'active' : ''}`}
          onClick={() => setMode('text')}
        >
          <div className="icon-wrapper">
            <MessageSquare size={32} color={mode === 'text' ? 'var(--color-primary)' : '#9ca3af'} />
          </div>
          <h3 className="mode-title">Text Chat</h3>
          <p className="mode-desc">Connect with someone instantly for text messaging and media sharing.</p>
        </div>

        <div 
          className={`glass-panel mode-card ${mode === 'video' ? 'active' : ''}`}
          onClick={() => setMode('video')}
        >
          <div className="icon-wrapper">
            <Video size={32} color={mode === 'video' ? 'var(--color-secondary)' : '#9ca3af'} />
          </div>
          <h3 className="mode-title">Video Call</h3>
          <p className="mode-desc">Start a face-to-face video call with high definition and low latency WebRTC.</p>
        </div>
      </div>

      {/* Interest Tags */}
      <div className="tags-container">
        <div className="tags-label">
          <Tag size={16} />
          <span>Add Interest Tags (Optional - Max 5)</span>
        </div>
        <div className="tags-input-wrapper">
          {tags.map((tag, index) => (
            <span key={index} className="tag-pill">
              {tag}
              <button className="tag-remove" onClick={() => handleRemoveTag(index)}>
                <X size={12} />
              </button>
            </span>
          ))}
          {tags.length < 5 && (
            <input
              type="text"
              className="tags-input"
              placeholder={tags.length === 0 ? "e.g. coding, music, gaming" : "Add more..."}
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
            />
          )}
        </div>
      </div>

      {/* Launch CTA */}
      <button 
        className="gradient-btn" 
        onClick={handleStart}
        style={{
          padding: '1rem 3rem',
          fontSize: '1.15rem',
          borderRadius: '50px',
          letterSpacing: '0.02em',
          width: '100%',
          maxWidth: '300px'
        }}
      >
        Find Match
      </button>

      {/* Disclaimer */}
      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2rem', maxWidth: '400px', lineHeight: '1.4' }}>
        By clicking Find Match, you agree to show respect to others. 
        Sharing inappropriate content is strictly prohibited and will result in a ban.
      </p>
    </div>
  );
}
