import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import ParticleText from '../components/ParticleText';

export default function Login() {
  const { googleSignIn, currentUser } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      navigate('/dashboard', { replace: true });
    }
  }, [currentUser, navigate]);

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      await googleSignIn();
    } catch (error) {
      console.error(error);
      toast.error('Failed to sign in with Google.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 font-sans selection:bg-purple-500/30 selection:text-purple-200 overflow-hidden"
      style={{ background: '#08070d' }}
    >

      {/* Full-viewport animated premium background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* Subtle radial gradient for depth */}
        <div 
          className="absolute inset-0 opacity-50 z-0"
          style={{
            background: 'radial-gradient(circle at 50% 50%, #120b24 0%, #08070d 100%)'
          }}
        />
        
        {/* Ambient glow behind particles */}
        <div 
          className="absolute inset-0 opacity-30 z-0 blur-[120px]"
          style={{
            background: 'radial-gradient(circle at 50% 50%, #7c3aed 0%, transparent 70%)'
          }}
        />

        {/* Particle Animation */}
        <div className="absolute inset-0 z-[1] w-full h-[100vh]">
          <ParticleText
            text="Student AI"
            particleSize={3}
            density={6}
            color="#a855f7"
            highlightColor="#c084fc"
            scatter={250}
            gatherDuration={2500}
            stagger={500}
            pointerRepel={60}
            repelRadius={150}
            idleDrift={1.5}
            trigger="mount"
            fontSize="clamp(4rem, 15vw, 10rem)"
            fontWeight={900}
            fontFamily="inherit"
            glow={true}
          />
        </div>
      </div>

      {/* Centered Login Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[420px]"
      >
        <div
          className="relative rounded-3xl overflow-hidden p-8 sm:p-10"
          style={{
            background: 'rgba(13, 12, 24, 0.15)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 0 0 1px rgba(139,92,246,0.1), 0 25px 60px rgba(0,0,0,0.5), 0 0 40px rgba(139,92,246,0.1)',
          }}
        >
          {/* Top glowing accent line */}
          <div
            className="absolute top-0 left-0 right-0 h-[1.5px]"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(139,92,246,0.9), rgba(167,139,250,0.6), transparent)',
              boxShadow: '0 0 20px rgba(139,92,246,0.7)',
            }}
          />

          {/* Badge */}
          <div className="flex justify-center mb-5">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold text-purple-300"
              style={{
                background: 'rgba(139,92,246,0.12)',
                border: '1px solid rgba(139,92,246,0.25)',
              }}
            >
              <Sparkles size={12} className="text-purple-400" />
              <span>Intelligent Study Workspace</span>
            </div>
          </div>

          {/* Title & Subtitle */}
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-white mb-2.5 tracking-tight leading-tight">
              Welcome to Student AI
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Sign in to your intelligent study workspace.
            </p>
          </div>

          {/* Google Sign In Button */}
          <div className="flex flex-col items-center">
            <button
              onClick={handleGoogleLogin}
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-2xl flex items-center justify-center gap-3 text-sm font-semibold text-white transition-all duration-300 cursor-pointer disabled:opacity-50 group"
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.10)',
                boxShadow: '0 2px 12px rgba(0,0,0,0.3)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.10)';
                e.currentTarget.style.borderColor = 'rgba(139,92,246,0.45)';
                e.currentTarget.style.boxShadow = '0 0 25px rgba(139,92,246,0.25), 0 2px 12px rgba(0,0,0,0.3)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.10)';
                e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.3)';
              }}
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-slate-500 border-t-purple-400 rounded-full animate-spin" />
              ) : (
                <>
                  <svg
                    className="w-5 h-5 shrink-0 transition-transform duration-300 group-hover:scale-110"
                    viewBox="0 0 24 24"
                  >
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {/* Secure login note */}
            <div className="flex items-center gap-2 mt-4 text-[11px] text-slate-500">
              <ShieldCheck size={13} className="text-purple-400 shrink-0" />
              <span>Instant, secure authentication via Google OAuth.</span>
            </div>
          </div>

          {/* Terms & Privacy */}
          <div className="mt-8 pt-5 border-t text-center" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              By proceeding, you agree to our{' '}
              <span className="text-slate-400 hover:text-purple-300 transition-colors cursor-pointer">
                Terms of Service
              </span>{' '}
              &{' '}
              <span className="text-slate-400 hover:text-purple-300 transition-colors cursor-pointer">
                Privacy Policy
              </span>.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
