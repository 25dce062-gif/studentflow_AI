import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Send, Bot, User, Trash2, Copy, Mic, MicOff, Download, Sparkles, Plus, Clock, Settings, Menu, X, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, getDocs, writeBatch, where, limit } from 'firebase/firestore';
import html2pdf from 'html2pdf.js';
import toast from 'react-hot-toast';

// --- Subcomponent: ChatMessage ---
// Optimized with React.memo to prevent re-renders when typing
const ChatMessage = React.memo(({ msg }) => {
  const isUser = msg.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  }, [msg.content]);

  // Formatted Time
  const timeString = useMemo(() => {
    if (!msg.timestamp) return 'Just now';
    const date = msg.timestamp?.toDate ? msg.timestamp.toDate() : new Date(msg.timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, [msg.timestamp]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} group mb-6`}
    >
      <div className={`max-w-[90%] md:max-w-[80%] flex gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className="flex-shrink-0 mt-1">
          {isUser ? (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center shadow-lg">
              <User size={16} className="text-white" />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-full bg-black/40 border border-primary/30 flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.2)]">
              <Bot size={16} className="text-primary" />
            </div>
          )}
        </div>
        
        {/* Bubble */}
        <div className="flex flex-col relative max-w-full overflow-hidden">
          <div className="flex items-center gap-2 mb-1 px-1">
            <span className="text-xs font-medium text-white/50">{isUser ? 'You' : 'StudyFlow AI'}</span>
            <span className="text-[10px] text-white/30">{timeString}</span>
          </div>

          <div className={`px-5 py-4 rounded-2xl relative overflow-hidden ${
            isUser 
              ? 'bg-primary text-white shadow-[0_5px_25px_rgba(59,130,246,0.25)] rounded-tr-sm' 
              : 'bg-white/5 backdrop-blur-xl border border-white/10 text-white rounded-tl-sm shadow-xl'
          }`}>
            <div className="prose prose-invert prose-sm md:prose-base max-w-none prose-p:leading-relaxed break-words">
              <ReactMarkdown
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    const codeString = String(children).replace(/\n$/, '');
                    
                    if (!inline && match) {
                      return (
                        <div className="relative group/code rounded-xl overflow-hidden my-4 border border-white/10 shadow-lg">
                          <div className="flex items-center justify-between px-4 py-2 bg-black/60 border-b border-white/10">
                            <span className="text-xs font-mono text-white/50">{match[1]}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(codeString);
                                toast.success("Code copied!");
                              }}
                              className="text-white/40 hover:text-white transition-colors"
                              title="Copy Code"
                            >
                              <Copy size={14} />
                            </button>
                          </div>
                          <SyntaxHighlighter
                            style={vscDarkPlus}
                            language={match[1]}
                            PreTag="div"
                            customStyle={{ margin: 0, padding: '1rem', background: 'rgba(0,0,0,0.4)' }}
                            {...props}
                          >
                            {codeString}
                          </SyntaxHighlighter>
                        </div>
                      );
                    }
                    return (
                      <code className="bg-black/30 text-accent px-1.5 py-0.5 rounded-md font-mono text-sm border border-white/10" {...props}>
                        {children}
                      </code>
                    );
                  }
                }}
              >
                {msg.content}
              </ReactMarkdown>
            </div>
          </div>

          {/* Quick Actions (Bot Only) */}
          {!isUser && (
            <div className="flex gap-2 mt-2 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button onClick={handleCopy} className="flex items-center gap-1 text-xs text-white/40 hover:text-white transition-colors bg-white/5 px-2 py-1 rounded-md border border-white/5">
                {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});

// --- Main Assistant Component ---
export default function Assistant() {
  const { currentUser } = useAuth();
  
  // State
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('online'); // online, thinking, error
  const [abortController, setAbortController] = useState(null);

  // Refs
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const recognitionRef = useRef(null);
  const streamingMessageRef = useRef('');

  // 1. Initialize Speech Recognition (with bug fixes)
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => (prev + " " + transcript).trim());
      };

      recognition.onerror = (event) => {
        console.error("Speech Recognition Error:", event.error);
        toast.error("Microphone error. Please try again.");
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };
      
      recognitionRef.current = recognition;
    }
  }, []);

  // 2. Fetch Chat History (Optimized with limit to save reads)
  useEffect(() => {
    if (!currentUser) return;
    
    // Only pull the last 50 messages to optimize Firestore reads
    const q = query(
      collection(db, "chats"), 
      where("userId", "==", currentUser.uid), 
      orderBy("timestamp", "desc"),
      limit(50)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedMessages = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .reverse(); // Reverse back to chronological order
      
      setMessages(loadedMessages);
      
      // Auto-scroll on initial load
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      }, 100);
    }, (error) => {
      console.error("Firestore Error:", error);
      toast.error("Failed to sync chat history");
    });
    
    return () => unsubscribe();
  }, [currentUser]);

  // 3. Auto-scroll Optimization (requestAnimationFrame)
  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  useEffect(() => {
    if (isLoading) scrollToBottom();
  }, [messages.length, isLoading, scrollToBottom]);

  const toggleListen = useCallback(() => {
    if (!recognitionRef.current) {
      toast.error("Speech recognition is not supported in this browser.");
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
        toast("Listening...", { icon: '🎙️' });
      } catch (e) {
        console.error(e);
        toast.error("Microphone is already in use.");
      }
    }
  }, [isListening]);

  // 4. Save Message Helper (Non-blocking)
  const saveMessage = async (role, content) => {
    if (!currentUser) return null;
    console.log(`[DEBUG] saveMessage called for ${role}`);
    
    // Create a promise that rejects after 2 seconds to prevent freezing
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Firestore timeout")), 2000);
    });

    try {
      // Race the actual Firestore write against the timeout
      const docRef = await Promise.race([
        addDoc(collection(db, "chats"), {
          userId: currentUser.uid,
          role,
          content,
          timestamp: serverTimestamp()
        }),
        timeoutPromise
      ]);
      console.log(`[DEBUG] saveMessage resolved for ${role}`);
      return docRef.id;
    } catch (e) {
      console.error(`[Chat] Firestore save timed out or failed for ${role}:`, e.message);
      // Return null instead of throwing so the AI chat can continue working offline
      return null;
    }
  };

  // 5. Advanced Streaming handleSend with Debugging
  const handleSend = useCallback(async (textToSubmit) => {
    const DEBUG = true; // Make debugging easy to toggle later
    if (DEBUG) console.log("handleSend called");
    
    const text = textToSubmit?.trim() || input.trim();
    if (!text || isLoading) return; 

    if (DEBUG) console.log("Loading started");
    
    // Cancel any existing request
    if (abortController) {
      abortController.abort();
    }

    const controller = new AbortController();
    setAbortController(controller);
    
    setInput("");
    setIsLoading(true);
    setConnectionStatus('thinking');
    
    // Optimistically add user message locally
    const tempUserId = Date.now().toString();
    const userMsg = { id: tempUserId, role: "user", content: text, timestamp: new Date() };
    
    let failedStep = "Initializing";

    try {
      // 1. Save User Message
      if (DEBUG) console.log("Saving user message...");
      failedStep = "Saving user message";
      try {
        console.log("[DEBUG] Before saveMessage (user)");
        await saveMessage("user", text);
        console.log("[DEBUG] After saveMessage (user)");
        if (DEBUG) console.log("User message saved");
      } catch (err) {
        console.error("[DEBUG] User message save failed:", err);
        if (DEBUG) console.log("User message save failed, continuing anyway...");
      }

      // 2. Load API Key
      if (DEBUG) console.log("Loading Groq API key...");
      failedStep = "Loading API key";
      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) throw new Error("Groq API key missing in .env");
      if (DEBUG) console.log("API key found");

      // 3. Prepare Context
      const apiMessages = [
        {
          role: "system",
          content: "You are StudyFlow AI, a premium world-class study assistant. Format your answers beautifully using Markdown. Use code blocks with language identifiers where appropriate. Provide clear, detailed explanations."
        },
        ...messages.slice(-10).map(m => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.content })),
        { role: "user", content: text }
      ];

      // 4. Set Timeout (15 seconds)
      const timeoutId = setTimeout(() => controller.abort("timeout"), 15000);

      // 5. Fetch Request
      console.log("[DEBUG] Before Groq request");
      if (DEBUG) console.log("Starting API request...");
      failedStep = "Executing fetch request";
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: apiMessages,
          temperature: 0.7,
          max_tokens: 2048,
          stream: true // Enable Streaming
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      console.log("[DEBUG] After Groq response (headers received)");

      if (DEBUG) console.log("Response received");
      if (DEBUG) console.log("Response status:", response.status);

      if (!response.ok) {
        failedStep = "Validating API response";
        let errData = {};
        try {
          errData = await response.json();
        } catch(e) { /* Ignore parse error if not JSON */ }
        throw new Error(errData.error?.message || `API Error: ${response.status}`);
      }

      // 6. Read Stream
      failedStep = "Parsing response stream";
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      
      let botContent = "";
      streamingMessageRef.current = "";

      const tempBotId = "temp-bot-msg";
      setMessages(prev => [...prev, { id: tempBotId, role: "bot", content: "", timestamp: new Date() }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const data = JSON.parse(line.slice(6));
              const token = data.choices[0]?.delta?.content || "";
              botContent += token;
              streamingMessageRef.current = botContent;
              
              setMessages(prev => prev.map(m => 
                m.id === tempBotId ? { ...m, content: botContent } : m
              ));
              scrollToBottom();
            } catch (e) {
              // Ignore partial JSON parse errors in stream chunks
            }
          }
        }
      }

      if (DEBUG) console.log("Response data:", botContent);

      // Fallback if data is empty or invalid
      if (!botContent.trim()) {
        botContent = "I'm sorry, I received an invalid or empty response from the server. Please try asking again.";
      }

      setConnectionStatus('online');

      // 7. Save Final Bot Message
      if (DEBUG) console.log("Saving AI response...");
      failedStep = "Saving AI response to Firestore";
      try {
        console.log("[DEBUG] Before save bot message");
        await saveMessage("bot", botContent);
        console.log("[DEBUG] After save bot message");
        if (DEBUG) console.log("AI response saved");
      } catch (err) {
        console.error("[DEBUG] Bot message save failed:", err);
        if (DEBUG) console.log("AI response save failed, but chat will continue.");
      }

    } catch (error) {
      if (DEBUG) console.log("Error occurred");
      console.error(`[Chat Debug] Failed during step: '${failedStep}'`);
      console.error(error); // Logs stack trace
      
      setConnectionStatus('error');
      
      let errorMsg = error.message;
      if (error === "timeout" || error.name === 'AbortError') {
        errorMsg = "Request timed out after 15 seconds. Please try again.";
      }
      
      toast.error(errorMsg);
      
      // Display error in chat UI
      setMessages(prev => [...prev.filter(m => m.id !== "temp-bot-msg"), { 
        id: Date.now().toString(), 
        role: "bot", 
        content: `**Error during: ${failedStep}**\n\n${errorMsg}`, 
        timestamp: new Date() 
      }]);
    } finally {
      if (DEBUG) console.log("Loading stopped");
      setIsLoading(false);
      setAbortController(null);
      setTimeout(() => setConnectionStatus('online'), 3000);
    }
  }, [input, messages, isLoading, currentUser, abortController, scrollToBottom]);

  // 6. Action Handlers
  const clearChat = async () => {
    if (!currentUser) return;
    if (!window.confirm("Are you sure you want to clear your chat history?")) return;
    
    try {
      const q = query(collection(db, "chats"), where("userId", "==", currentUser.uid));
      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
      toast.success("Chat history cleared");
    } catch (e) {
      toast.error("Failed to clear history");
    }
  };

  const exportPDF = () => {
    if (!chatContainerRef.current) return;
    toast("Generating PDF...", { icon: '📄' });
    const opt = {
      margin: 15,
      filename: 'StudyFlow_Notes.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(chatContainerRef.current).save().then(() => {
      toast.success("PDF Downloaded!");
    });
  };

  return (
    <div className="flex h-full w-full relative bg-background overflow-hidden">
      
      {/* Animated Gradient Background Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[120px] mix-blend-screen animate-blob pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-secondary/20 rounded-full blur-[120px] mix-blend-screen animate-blob pointer-events-none" style={{ animationDelay: '2s' }}></div>

      {/* --- Assistant Local Sidebar --- */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="absolute md:relative z-40 w-64 h-full glass-card border-l-0 border-t-0 border-b-0 rounded-none flex flex-col bg-background/95 backdrop-blur-2xl"
          >
            <div className="p-4 flex justify-between items-center border-b border-white/5">
              <h2 className="font-display font-bold text-white flex items-center gap-2">
                <Bot className="text-primary" size={18} /> Chat Menu
              </h2>
              <button onClick={() => setSidebarOpen(false)} className="md:hidden p-2 text-white/50 hover:text-white rounded-lg">
                <X size={18} />
              </button>
            </div>
            
            <div className="p-4 space-y-2 flex-1 overflow-y-auto">
              <button onClick={() => { setSidebarOpen(false); toast("Started new session", {icon:'✨'}); }} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-all shadow-[0_0_15px_rgba(59,130,246,0.3)]">
                <Plus size={18} /> New Chat
              </button>
              
              <div className="pt-4 pb-2">
                <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">History</p>
              </div>
              
              <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-white/70 hover:bg-white/5 hover:text-white transition-all text-sm text-left truncate border border-transparent hover:border-white/5">
                <Clock size={16} className="shrink-0" /> Previous sessions are auto-loaded.
              </button>
            </div>

            <div className="p-4 border-t border-white/5 space-y-2">
              <button onClick={exportPDF} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-white/70 hover:bg-white/5 hover:text-white transition-all text-sm">
                <Download size={16} /> Export as PDF
              </button>
              <button onClick={clearChat} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-400/70 hover:bg-red-400/10 hover:text-red-400 transition-all text-sm">
                <Trash2 size={16} /> Clear History
              </button>
              <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-white/70 hover:bg-white/5 hover:text-white transition-all text-sm">
                <Settings size={16} /> Settings
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- Main Chat Area --- */}
      <div className="flex-1 flex flex-col h-full relative max-w-5xl mx-auto w-full">
        
        {/* Header */}
        <div className="flex justify-between items-center z-10 glass-card px-4 md:px-6 py-4 mx-4 md:mx-8 mt-6 rounded-2xl border-t border-white/10 shadow-lg relative">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
            >
              <Menu size={20} />
            </button>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-black/40 flex items-center justify-center relative shadow-[0_0_15px_rgba(59,130,246,0.3)] border border-white/10">
                <Bot className="text-primary z-10" size={20} />
                {connectionStatus === 'thinking' && (
                  <div className="absolute inset-0 border-2 border-primary/80 rounded-full animate-ping opacity-30"></div>
                )}
              </div>
              <div>
                <h1 className="text-lg md:text-xl font-display font-bold text-white tracking-tight">StudyFlow AI</h1>
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${
                    connectionStatus === 'online' ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.8)]' : 
                    connectionStatus === 'thinking' ? 'bg-accent shadow-[0_0_8px_rgba(6,182,212,0.8)] animate-pulse' : 
                    'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]'
                  }`}></span>
                  <p className="text-[10px] md:text-xs text-white/50 font-medium uppercase tracking-wider">
                    {connectionStatus === 'online' ? 'Online & Ready' : 
                     connectionStatus === 'thinking' ? 'Generating...' : 
                     'Connection Error'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-4 md:px-8 py-6" ref={chatContainerRef}>
          {messages.length === 0 && !isLoading ? (
            /* Beautiful Empty State */
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto pb-20">
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.5 }} className="relative mb-8 group">
                <div className="w-28 h-28 bg-gradient-to-tr from-primary via-accent to-secondary rounded-full blur-2xl absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity duration-700"></div>
                <div className="w-28 h-28 glass-card rounded-full flex items-center justify-center relative z-10 border border-white/20 shadow-2xl">
                  <Sparkles className="text-white" size={48} strokeWidth={1.5} />
                </div>
              </motion.div>
              
              <motion.h2 initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="text-3xl md:text-4xl font-display font-bold text-white mb-4 tracking-tight">
                How can I help you <span className="gradient-text">excel</span>?
              </motion.h2>
              
              <motion.p initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }} className="text-sm md:text-base text-white/50 mb-10">
                I am your premium AI tutor. Ask me to explain complex topics, write code, or summarize your notes.
              </motion.p>
              
              <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {[
                  "Explain quantum entanglement simply", 
                  "Help me debug my React hook", 
                  "Create a 7-day study plan for calculus", 
                  "Write a Python script to sort arrays"
                ].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(prompt)}
                    className="glass-card p-4 text-left rounded-xl text-sm text-white/80 hover:text-white border border-white/5 hover:border-primary/50 hover:bg-white/5 transition-all group relative overflow-hidden shadow-md"
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      <Sparkles size={14} className="text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                      {prompt}
                    </span>
                  </button>
                ))}
              </motion.div>
            </div>
          ) : (
            <div className="pb-10">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} msg={msg} />
              ))}
              
              {/* Typing Indicator / Skeleton */}
              {isLoading && !messages.find(m => m.id === "temp-bot-msg")?.content && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start w-full mb-6">
                  <div className="flex gap-4 max-w-[80%]">
                    <div className="flex-shrink-0 mt-1">
                      <div className="w-9 h-9 rounded-full bg-black/40 border border-primary/30 flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                        <Bot size={16} className="text-primary" />
                      </div>
                    </div>
                    <div className="bg-white/5 backdrop-blur-xl border border-white/10 px-5 py-4 rounded-2xl rounded-tl-sm flex items-center gap-2 h-12 shadow-xl">
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce shadow-[0_0_5px_rgba(59,130,246,0.5)]" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce shadow-[0_0_5px_rgba(59,130,246,0.5)]" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce shadow-[0_0_5px_rgba(59,130,246,0.5)]" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} className="h-10" />
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 bg-gradient-to-t from-background via-background to-transparent relative z-20">
          <div className="glass-card max-w-4xl mx-auto p-2 rounded-2xl flex items-end gap-2 border border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.3)] focus-within:border-primary/50 focus-within:shadow-[0_0_30px_rgba(59,130,246,0.2)] transition-all duration-300">
            <button 
              onClick={toggleListen}
              className={`p-3 rounded-xl transition-all ${isListening ? 'bg-red-500/20 text-red-400 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
            >
              {isListening ? <MicOff size={22} /> : <Mic size={22} />}
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask StudyFlow AI anything..."
              className="flex-1 bg-transparent border-none outline-none resize-none max-h-40 p-3 text-white placeholder-white/30 font-sans text-sm md:text-base scrollbar-hide"
              rows={1}
            />
            <button 
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className={`p-3 m-1 rounded-xl transition-all shadow-lg flex items-center justify-center group ${
                input.trim() && !isLoading 
                  ? 'bg-primary text-white hover:bg-primary/90 shadow-[0_0_15px_rgba(59,130,246,0.4)]' 
                  : 'bg-white/10 text-white/30 cursor-not-allowed'
              }`}
            >
              <Send size={20} className={input.trim() && !isLoading ? "group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" : ""} />
            </button>
          </div>
          <p className="text-center text-[10px] text-white/30 mt-3 font-medium">
            StudyFlow AI can make mistakes. Check important info.
          </p>
        </div>
        
      </div>
    </div>
  );
}
