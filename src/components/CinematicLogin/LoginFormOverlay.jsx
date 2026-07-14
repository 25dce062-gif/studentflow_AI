import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, LogIn, UserPlus, Sparkles, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSequence } from './SequenceManager';
import { useNavigate } from 'react-router-dom';


export const LoginFormOverlay = () => {
  const { phase, skip, setSkip } = useSequence();
  const { login, signup, googleSignIn } = useAuth();
  const navigate = useNavigate();
  
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isVisible = phase === 'ui_assemble' || phase === 'idle';
  const isAssembling = phase === 'ui_assemble';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) await login(email, password);
      else await signup(email, password, name);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to authenticate');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setError('');
      setLoading(true);
      await googleSignIn();
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  // Cinematic staggered assembly
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2, 
        delayChildren: 0.8    
      }
    }
  };

  // Smooth blur and Y-axis lift
  const itemVariants = {
    hidden: { 
      opacity: 0, 
      y: 30,
      filter: 'blur(20px)',
    },
    show: { 
      opacity: 1, 
      y: 0,
      filter: 'blur(0px)',
      transition: { 
        duration: 2.5, 
        ease: [0.16, 1, 0.3, 1] 
      }
    }
  };

  return (
    <>
      <AnimatePresence>
        {isVisible && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.5 }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-start pt-6 md:pt-12"
            style={{ perspective: 1200 }}
          >
            <motion.div 
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="relative w-full max-w-[420px] px-6 scale-90 origin-top"
            >
              {/* Floating Header Header */}
              <motion.div variants={itemVariants} className="mb-12 pl-4 relative z-30" style={{ transform: 'translateZ(60px)' }}>
                <div className="flex items-center gap-6 mb-4">
                  <div className="relative group">
                    <motion.div 
                      className="w-12 h-12 border border-cyan-400/30 rounded-full flex items-center justify-center relative z-10 bg-[#020617]/50 backdrop-blur-md"
                    >
                      <Sparkles className="text-cyan-300 relative z-10" size={18} strokeWidth={1.5} />
                    </motion.div>
                    {/* Ring animation */}
                    <div className="absolute inset-0 border border-cyan-500/10 rounded-full animate-[spin_4s_linear_infinite]"></div>
                    <div className="absolute -inset-2 border border-cyan-500/5 rounded-full animate-[spin_6s_linear_infinite_reverse]"></div>
                  </div>
                  
                  <div>
                    <h1 className="text-2xl font-display font-light text-white tracking-[0.3em] drop-shadow-[0_0_15px_rgba(6,182,212,0.5)]">
                      {isLogin ? 'SYSTEM.LOGIN' : 'INIT.PROFILE'}
                    </h1>
                    <p className="text-cyan-400/60 text-[9px] uppercase tracking-[0.4em] font-medium mt-2">
                      {isLogin ? 'Secure Neural Node' : 'New Identity Construct'}
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Holographic Projection Form - Deep 3D Space */}
              <motion.div
                animate={{ rotateX: [1.5, -1.5, 1.5], rotateY: [-2, 2, -2], y: [-8, 8, -8] }} 
                transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
                style={{ transformStyle: 'preserve-3d' }}
              >
                <motion.form 
                  variants={itemVariants}
                  onSubmit={handleSubmit} 
                  className="p-10 relative group/card transition-all duration-1000"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Layer 1: Base Glass Panel */}
                  <div className="absolute inset-0 bg-gradient-to-br from-[#020617]/40 via-[#010204]/60 to-[#020617]/20 backdrop-blur-3xl border border-cyan-400/20 rounded-[2rem] pointer-events-none shadow-[0_0_100px_-20px_rgba(6,182,212,0.2)] overflow-hidden">
                    {/* Intense Glassmorphism reflection */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent pointer-events-none"></div>
                    
                    {/* Holographic Scanlines */}
                    <div className="absolute inset-0 opacity-[0.05] pointer-events-none mix-blend-overlay" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 1px, #22d3ee 1px, #22d3ee 2px)', backgroundSize: '100% 4px' }}></div>
                  </div>

                  {/* Layer 2: Grid and Internal Reflections */}
                  <div className="absolute inset-4 border border-cyan-500/10 rounded-[1.5rem] pointer-events-none" style={{ transform: 'translateZ(10px)' }}>
                     <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+PGcgc3Ryb2tlPSJyZ2JhKDYsIDE4MiwgMjEyLCAwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIj48bGluZSB4MT0iMCIgeTE9IjAiIHgyPSI0MCIgeTI9IjAiLz48bGluZSB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iNDAiLz48L2c+PC9zdmc+')] opacity-30"></div>
                  </div>

                  {/* Layer 3: Scanning Line Array */}
                  <motion.div 
                    initial={{ height: 0 }}
                    animate={{ height: '100%' }}
                    transition={{ duration: 3.5, ease: "easeInOut" }}
                    className="absolute inset-0 overflow-hidden pointer-events-none rounded-[2rem] z-10"
                    style={{ transform: 'translateZ(20px)' }}
                  >
                     {/* Laser bar */}
                     <div className="w-full h-[1px] bg-cyan-300/40 shadow-[0_0_20px_rgba(6,182,212,0.8)]"></div>
                     {/* Scanline mesh */}
                     <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjEiIGZpbGw9InJnYmEoNiwxODIsMjEyLDAuMDgpIi8+PC9zdmc+')] mix-blend-screen opacity-40"></div>
                  </motion.div>

                  {error && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-cyan-300/80 p-4 text-[10px] tracking-[0.2em] text-center mb-6 uppercase border border-red-500/20 bg-red-500/5 rounded-lg" style={{ transform: 'translateZ(30px)' }}>
                      [ SYS_ERR: {error} ]
                    </motion.div>
                  )}
                  
                  {/* Layer 4: Interactive Inputs */}
                  <div className="space-y-8 relative z-30" style={{ transform: 'translateZ(40px)' }}>
                    {!isLogin && (
                      <motion.div variants={itemVariants} className="relative group/input">
                        <UserPlus size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-cyan-500/40 group-focus-within/input:text-cyan-300 transition-colors" />
                        <input 
                          type="text" 
                          className="w-full bg-transparent border-b border-cyan-500/20 py-3 pl-10 pr-4 text-cyan-50 placeholder-cyan-500/30 focus:outline-none focus:border-cyan-300/80 transition-all text-xs font-light tracking-[0.1em]"
                          placeholder="DESIGNATION" 
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required={!isLogin}
                        />
                        {/* HUD corner accents */}
                        <div className="absolute left-0 bottom-0 w-1 h-1 border-b border-l border-cyan-400/50"></div>
                        <div className="absolute right-0 bottom-0 w-1 h-1 border-b border-r border-cyan-400/50"></div>
                      </motion.div>
                    )}

                    <motion.div variants={itemVariants} className="relative group/input">
                      <Mail size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-cyan-500/40 group-focus-within/input:text-cyan-300 transition-colors" />
                      <input 
                        type="email" 
                        className="w-full bg-transparent border-b border-cyan-500/20 py-3 pl-10 pr-4 text-cyan-50 placeholder-cyan-500/30 focus:outline-none focus:border-cyan-300/80 transition-all text-xs font-light tracking-[0.1em]"
                        placeholder="UPLINK ID" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                      <div className="absolute left-0 bottom-0 w-1 h-1 border-b border-l border-cyan-400/50"></div>
                      <div className="absolute right-0 bottom-0 w-1 h-1 border-b border-r border-cyan-400/50"></div>
                    </motion.div>
                    
                    <motion.div variants={itemVariants} className="relative group/input">
                      <Lock size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-cyan-500/40 group-focus-within/input:text-cyan-300 transition-colors" />
                      <input 
                        type="password" 
                        className="w-full bg-transparent border-b border-cyan-500/20 py-3 pl-10 pr-4 text-cyan-50 placeholder-cyan-500/30 focus:outline-none focus:border-cyan-300/80 transition-all text-xs font-light tracking-[0.1em]"
                        placeholder="ENCRYPTION KEY" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <div className="absolute left-0 bottom-0 w-1 h-1 border-b border-l border-cyan-400/50"></div>
                      <div className="absolute right-0 bottom-0 w-1 h-1 border-b border-r border-cyan-400/50"></div>
                    </motion.div>
                  </div>

                  {/* Layer 5: Controls */}
                  <div className="relative z-40" style={{ transform: 'translateZ(50px)' }}>
                    {isLogin && (
                      <motion.div variants={itemVariants} className="flex justify-between items-center text-[9px] mt-10 tracking-[0.2em] px-2">
                        <label className="flex items-center gap-3 text-cyan-500/50 cursor-pointer hover:text-cyan-400 transition-colors uppercase">
                          <div className="w-3 h-3 border border-cyan-500/40 flex items-center justify-center bg-cyan-950/30">
                             <input type="checkbox" className="opacity-0 absolute w-0 h-0" />
                          </div>
                          Maintain Uplink
                        </label>
                        <span className="text-cyan-500/50 hover:text-cyan-400 cursor-pointer transition-colors uppercase">Override Key?</span>
                      </motion.div>
                    )}

                    <motion.button 
                      variants={itemVariants}
                      type="submit" 
                      disabled={loading} 
                      className="w-full mt-12 bg-cyan-500/5 text-cyan-300/90 border border-cyan-400/30 hover:bg-cyan-400/20 hover:border-cyan-300 py-4 font-light text-[10px] tracking-[0.4em] uppercase transition-all flex justify-center items-center gap-3 relative group/btn overflow-hidden"
                    >
                      {/* Sweeping button reflection */}
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-100/20 to-transparent -translate-x-[200%] group-hover/btn:animate-[shimmer_2s_infinite]"></div>
                      <span className="relative z-10 flex items-center gap-3">
                        {isLogin ? <LogIn size={14} /> : <UserPlus size={14} />}
                        {loading ? 'PROCESSING...' : (isLogin ? 'ESTABLISH LINK' : 'INITIALIZE SEQUENCE')}
                      </span>
                      {/* Button HUD brackets */}
                      <div className="absolute left-0 top-0 w-2 h-2 border-t border-l border-cyan-400/50"></div>
                      <div className="absolute right-0 bottom-0 w-2 h-2 border-b border-r border-cyan-400/50"></div>
                    </motion.button>

                    <motion.div variants={itemVariants} className="flex items-center gap-4 my-10 opacity-40">
                      <div className="h-[1px] bg-gradient-to-r from-transparent to-cyan-500/50 flex-1"></div>
                      <span className="text-cyan-500/80 text-[8px] font-bold tracking-[0.4em] uppercase">EXTERNAL PROTOCOLS</span>
                      <div className="h-[1px] bg-gradient-to-l from-transparent to-cyan-500/50 flex-1"></div>
                    </motion.div>

                    <motion.button 
                      variants={itemVariants}
                      type="button" 
                      disabled={loading}
                      className="w-full bg-transparent border border-cyan-500/20 hover:bg-cyan-500/10 text-cyan-500/70 hover:text-cyan-300 py-4 font-light text-[10px] tracking-[0.3em] transition-all flex items-center justify-center gap-3 uppercase relative" 
                      onClick={handleGoogleSignIn}
                    >
                      <svg className="w-4 h-4 opacity-80" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      <span>G-Protocol Uplink</span>
                    </motion.button>
                  </div>
                </motion.form>
              </motion.div>

              {/* Layer 6: Footer */}
              <motion.div 
                variants={itemVariants}
                className="text-center mt-12 relative z-50"
                style={{ transform: 'translateZ(60px)' }}
              >
                <p className="text-cyan-500/40 text-[9px] tracking-[0.3em] uppercase font-light">
                  {isLogin ? "UNRECOGNIZED SIGNATURE?" : "SIGNATURE VERIFIED?"}{' '}
                  <span 
                    onClick={() => setIsLogin(!isLogin)} 
                    className="text-cyan-400/80 hover:text-cyan-300 font-medium cursor-pointer transition-colors ml-2 border-b border-cyan-500/30 pb-1"
                  >
                    {isLogin ? 'GENERATE NEW' : 'AUTHENTICATE'}
                  </span>
                </p>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
