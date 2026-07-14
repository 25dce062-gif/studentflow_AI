import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Sparkles } from 'lucide-react';

export default function Splash() {
  const navigate = useNavigate();

  useEffect(() => {
    // Navigate to login after 2.5 seconds
    const timer = setTimeout(() => {
      navigate('/login');
    }, 2500);
    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="splash-screen flex-row-center content-area" style={{ justifyContent: 'center', height: '100vh', padding: 0 }}>
      <div className="splash-content animate-slide-up" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div className="logo-container" style={{ position: 'relative', marginBottom: '24px' }}>
          <div style={{ background: 'var(--gradient-primary)', padding: '24px', borderRadius: '30px', boxShadow: 'var(--shadow-glow)' }}>
            <GraduationCap size={64} color="white" />
          </div>
          <Sparkles size={24} color="var(--accent)" style={{ position: 'absolute', top: '-10px', right: '-10px', animation: 'pulse 2s infinite' }} />
        </div>
        <h1 className="text-gradient" style={{ fontSize: '2.5rem', marginBottom: '8px' }}>StudyFlow AI</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', fontWeight: 500 }}>Your intelligent learning companion</p>
      </div>
    </div>
  );
}
