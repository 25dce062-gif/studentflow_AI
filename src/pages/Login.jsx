import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Command, BrainCircuit, PenTool, LayoutTemplate } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Login() {
  const { loginWithGoogle, login, signup } = useAuth();
  const navigate = useNavigate();
  
  const [isLoading, setIsLoading] = useState(false);
  const [isLoginMode, setIsLoginMode] = useState(true);
  
  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      await loginWithGoogle();
      // AuthContext handles the redirect
    } catch (error) {
      console.error(error);
      toast.error('Failed to log in with Google.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Please fill in all fields");
      return;
    }
    
    if (!isLoginMode && !name) {
      toast.error("Please enter your name");
      return;
    }

    try {
      setIsLoading(true);
      if (isLoginMode) {
        await login(email, password);
        toast.success("Welcome back!");
        navigate('/dashboard');
      } else {
        await signup(email, password, name);
        toast.success("Account created successfully!");
        navigate('/dashboard');
      }
    } catch (error) {
      console.error(error);
      toast.error(error.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-[#FAFAFA] font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* Left Column: Branding / Minimal Illustration */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12 bg-white border-r border-gray-100">
        <div>
          <div className="flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
              <BookOpen size={18} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900">StudyFlow AI</span>
          </div>
          
          <h1 className="text-5xl font-bold text-gray-900 tracking-tight leading-[1.1] mb-6">
            The intelligent workspace<br />
            for <span className="text-blue-600">modern students.</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-md leading-relaxed">
            Upload your documents. Generate insights. Learn faster with a premium AI study companion that adapts to your curriculum.
          </p>
        </div>

        {/* Minimal Grid Illustration */}
        <div className="grid grid-cols-2 gap-4 max-w-sm mt-12">
           <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col gap-2">
             <BrainCircuit className="text-blue-600" size={20} />
             <span className="text-sm font-medium text-gray-700">AI Context</span>
           </div>
           <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col gap-2">
             <PenTool className="text-purple-600" size={20} />
             <span className="text-sm font-medium text-gray-700">Smart MCQs</span>
           </div>
           <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col gap-2">
             <LayoutTemplate className="text-green-600" size={20} />
             <span className="text-sm font-medium text-gray-700">Flashcards</span>
           </div>
           <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col gap-2">
             <Command className="text-orange-500" size={20} />
             <span className="text-sm font-medium text-gray-700">Semantic Search</span>
           </div>
        </div>

        <div className="text-xs text-gray-400 font-medium">
          © {new Date().getFullYear()} StudyFlow AI. Premium Learning.
        </div>
      </div>

      {/* Right Column: Login Card */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative">
        {/* Subtle background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-50/50 rounded-full blur-3xl pointer-events-none"></div>

        <div className="w-full max-w-[400px] relative z-10 bg-white p-8 md:p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100/50">
          
          {/* Mobile Header (Hidden on Desktop) */}
          <div className="flex lg:hidden items-center gap-2 mb-8 justify-center">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
              <BookOpen size={18} className="text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900">StudyFlow AI</span>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2 tracking-tight">
              {isLoginMode ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-sm text-gray-500">
              {isLoginMode ? 'Sign in to your intelligent workspace.' : 'Start learning faster today.'}
            </p>
          </div>

          <button
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full py-3.5 px-4 bg-white border border-gray-200 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-50 hover:border-gray-300 transition-all text-sm font-semibold text-gray-700 shadow-sm disabled:opacity-50 group mb-8"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
            ) : (
              <>
                <svg className="w-5 h-5 transition-transform group-hover:scale-110" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </>
            )}
          </button>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100"></div>
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2 text-gray-400">or continue with email</span>
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleEmailAuth}>
            {!isLoginMode && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5 ml-1">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all text-sm"
                  disabled={isLoading}
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5 ml-1">Email address</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all text-sm"
                disabled={isLoading}
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1.5 ml-1 mr-1">
                <label className="block text-xs font-semibold text-gray-700">Password</label>
                {isLoginMode && (
                  <button type="button" onClick={() => toast("Please contact support to reset your password.")} className="text-[10px] text-blue-600 hover:underline">
                    Forgot password?
                  </button>
                )}
              </div>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 transition-all text-sm"
                disabled={isLoading}
              />
            </div>
            
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full py-3.5 bg-gray-900 text-white rounded-xl text-sm font-semibold hover:bg-gray-800 transition-colors shadow-sm shadow-gray-900/10 flex items-center justify-center disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-gray-400 border-t-white rounded-full animate-spin"></div>
              ) : (
                isLoginMode ? 'Sign In' : 'Create Account'
              )}
            </button>
          </form>
          
          <div className="mt-8 text-center text-sm">
            <span className="text-gray-500">
              {isLoginMode ? "Don't have an account? " : "Already have an account? "}
            </span>
            <button 
              type="button" 
              onClick={() => setIsLoginMode(!isLoginMode)} 
              className="text-blue-600 font-semibold hover:underline"
            >
              {isLoginMode ? 'Sign up' : 'Sign in'}
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-gray-400">
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
}
