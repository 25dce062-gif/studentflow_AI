import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Send, Bot, User, Trash2, Copy, Mic, MicOff, Download, Sparkles, Plus, Clock, Settings, Menu, X, Check, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { semanticSearch } from '../services/documentService';
import html2pdf from 'html2pdf.js';
import toast from 'react-hot-toast';

// --- Subcomponent: ChatMessage ---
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
    if (!msg.timestamp && !msg.created_at) return 'Just now';
    const date = new Date(msg.created_at || msg.timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, [msg.timestamp, msg.created_at]);

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} group mb-6`}>
      <div className={`max-w-[90%] md:max-w-[80%] flex gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar */}
        <div className="flex-shrink-0 mt-1">
          {isUser ? (
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center border border-blue-200">
              <User size={16} className="text-primary" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-gray-100 border border-border flex items-center justify-center">
              <Bot size={16} className="text-textSecondary" />
            </div>
          )}
        </div>
        
        {/* Bubble */}
        <div className="flex flex-col relative max-w-full overflow-hidden">
          <div className={`flex items-center gap-2 mb-1 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <span className="text-[11px] font-medium text-textSecondary">{isUser ? 'You' : 'StudyFlow AI'}</span>
            <span className="text-[10px] text-gray-400">{timeString}</span>
          </div>

          <div className={`px-5 py-4 relative overflow-hidden ${
            isUser 
              ? 'bg-primary text-white shadow-soft rounded-2xl rounded-tr-sm' 
              : 'bg-white border border-border text-textPrimary rounded-2xl rounded-tl-sm shadow-soft'
          }`}>
            <div className={`prose prose-sm md:prose-base max-w-none prose-p:leading-relaxed break-words ${isUser ? 'prose-invert' : ''}`}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    const codeString = String(children).replace(/\n$/, '');
                    
                    if (!inline && match) {
                      return (
                        <div className="relative group/code rounded-lg overflow-hidden my-4 border border-border">
                          <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-border">
                            <span className="text-xs font-mono text-textSecondary">{match[1]}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(codeString);
                                toast.success("Code copied!");
                              }}
                              className="text-textSecondary hover:text-textPrimary transition-colors"
                              title="Copy Code"
                            >
                              <Copy size={14} />
                            </button>
                          </div>
                          <SyntaxHighlighter
                            style={tomorrow}
                            language={match[1]}
                            PreTag="div"
                            customStyle={{ margin: 0, padding: '1rem', background: '#ffffff', fontSize: '0.875rem' }}
                            {...props}
                          >
                            {codeString}
                          </SyntaxHighlighter>
                        </div>
                      );
                    }
                    return (
                      <code className={`px-1.5 py-0.5 rounded font-mono text-sm ${isUser ? 'bg-blue-700/50' : 'bg-gray-100 text-red-500'}`} {...props}>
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
              <button onClick={handleCopy} className="flex items-center gap-1 text-xs text-textSecondary hover:text-primary transition-colors bg-gray-50 px-2 py-1 rounded border border-border">
                {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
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
  const [connectionStatus, setConnectionStatus] = useState('online'); 
  const [abortController, setAbortController] = useState(null);

  // Refs
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const recognitionRef = useRef(null);

  // 1. Initialize Speech Recognition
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

  // 2. Fetch Chat History from Supabase
  useEffect(() => {
    if (!currentUser) return;
    
    const fetchChats = async () => {
      const { data, error } = await supabase
        .from('chat_history')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false })
        .limit(50);
        
      if (error) {
        console.error("Supabase Error:", error);
        toast.error(`Database Error: ${error.message}`);
        return;
      }
      
      const loadedMessages = data.reverse().map(doc => ({
        id: doc.id,
        role: doc.role === 'assistant' ? 'bot' : 'user',
        content: doc.content,
        created_at: doc.created_at
      }));
      
      setMessages(loadedMessages);
      
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      }, 100);
    };

    fetchChats();

    const subscription = supabase.channel('chat_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_history', filter: `user_id=eq.${currentUser.id}` }, fetchChats)
      .subscribe();
      
    return () => {
      subscription.unsubscribe();
    };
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
    
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Supabase timeout")), 2000);
    });

    try {
      const dbRole = role === 'bot' ? 'assistant' : 'user';
      
      const insertPromise = supabase
        .from('chat_history')
        .insert({
          user_id: currentUser.id,
          role: dbRole,
          content
        })
        .select()
        .single();

      const { data, error } = await Promise.race([
        insertPromise,
        timeoutPromise
      ]);
      
      if (error) throw error;
      return data?.id;
    } catch (e) {
      console.error(`[Chat] Supabase save timed out or failed for ${role}:`, e.message);
      return null;
    }
  };

  // 5. Advanced Streaming handleSend
  const handleSend = useCallback(async (textToSubmit) => {
    const text = textToSubmit?.trim() || input.trim();
    if (!text || isLoading) return; 

    if (abortController) {
      abortController.abort();
    }

    const controller = new AbortController();
    setAbortController(controller);
    
    setInput("");
    setIsLoading(true);
    setConnectionStatus('thinking');
    
    const tempUserId = Date.now().toString();
    setMessages(prev => [...prev, { id: tempUserId, role: "user", content: text, created_at: new Date().toISOString() }]);
    
    let failedStep = "Initializing";

    try {
      failedStep = "Saving user message";
      try {
        await saveMessage("user", text);
      } catch (err) {}

      failedStep = "Loading API key";
      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) throw new Error("Groq API key missing in .env");

      failedStep = "Searching documents for AI context";
      setConnectionStatus('thinking');
      let documentContext = "";
      try {
         const searchResults = await semanticSearch(text, currentUser.id, 5);
         if (searchResults && searchResults.length > 0) {
            documentContext = "\n\nCRITICAL KNOWLEDGE FROM USER UPLOADS:\n" + 
               searchResults.map(r => `--- [Page ${r.page_number || 'Unknown'}] ---\n${r.content}`).join("\n\n");
         }
      } catch (err) {
         console.warn("Semantic search skipped:", err);
      }

      const apiMessages = [
        {
          role: "system",
          content: "You are StudyFlow AI, a premium world-class study assistant. Format your answers beautifully using Markdown. Use code blocks with language identifiers where appropriate. Provide clear, detailed explanations. EVERY REQUEST MUST USE THE UPLOADED DOCUMENT AS THE PRIMARY SOURCE OF KNOWLEDGE FIRST. Always mention when an answer comes from the uploaded document (cite the page number). If information is missing in the document, then use general knowledge." + documentContext
        },
        ...messages.slice(-10).map(m => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.content })),
        { role: "user", content: text }
      ];

      const timeoutId = setTimeout(() => controller.abort("timeout"), 15000);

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
          stream: true
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        failedStep = "Validating API response";
        let errData = {};
        try {
          errData = await response.json();
        } catch(e) { }
        throw new Error(errData.error?.message || `API Error: ${response.status}`);
      }

      failedStep = "Parsing response stream";
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      
      let botContent = "";

      const tempBotId = "temp-bot-msg";
      setMessages(prev => [...prev, { id: tempBotId, role: "bot", content: "", created_at: new Date().toISOString() }]);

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
              
              setMessages(prev => prev.map(m => 
                m.id === tempBotId ? { ...m, content: botContent } : m
              ));
              scrollToBottom();
            } catch (e) {
            }
          }
        }
      }

      if (!botContent.trim()) {
        botContent = "I'm sorry, I received an invalid or empty response from the server. Please try asking again.";
      }

      setConnectionStatus('online');

      failedStep = "Saving AI response to Supabase";
      try {
        await saveMessage("bot", botContent);
      } catch (err) {
      }

    } catch (error) {
      setConnectionStatus('error');
      
      let errorMsg = error.message;
      if (error === "timeout" || error.name === 'AbortError') {
        errorMsg = "Request timed out after 15 seconds. Please try again.";
      }
      
      toast.error(`Error during ${failedStep}: ${errorMsg}`);
      
      setMessages(prev => [...prev.filter(m => m.id !== "temp-bot-msg"), { 
        id: Date.now().toString(), 
        role: "bot", 
        content: `**Error during: ${failedStep}**\n\n${errorMsg}`, 
        created_at: new Date().toISOString() 
      }]);
    } finally {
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
      const { error } = await supabase
        .from('chat_history')
        .delete()
        .eq('user_id', currentUser.id);
        
      if (error) throw error;
      toast.success("Chat history cleared");
    } catch (e) {
      toast.error(`Failed to clear history: ${e.message}`);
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
      
      {/* --- Assistant Local Sidebar --- */}
      {sidebarOpen && (
        <div className="absolute md:relative z-40 w-64 h-full bg-surface border-r border-border flex flex-col shadow-soft-lg">
          <div className="p-4 flex justify-between items-center border-b border-border">
            <h2 className="font-semibold text-textPrimary flex items-center gap-2">
              <Bot className="text-textSecondary" size={18} /> Chat Menu
            </h2>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden p-1.5 text-textSecondary hover:text-textPrimary hover:bg-gray-100 rounded-md">
              <X size={18} />
            </button>
          </div>
          
          <div className="p-4 space-y-2 flex-1 overflow-y-auto">
            <button onClick={() => { setSidebarOpen(false); toast("Started new session", {icon:'✨'}); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-blue-700 transition-colors">
              <Plus size={16} /> New Chat
            </button>
            
            <div className="pt-4 pb-2">
              <p className="text-[10px] font-semibold text-textSecondary uppercase tracking-wider">History</p>
            </div>
            
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-textSecondary hover:bg-gray-100 hover:text-textPrimary transition-colors text-sm text-left">
              <Clock size={14} className="shrink-0" /> <span className="truncate">Auto-loaded</span>
            </button>
          </div>

          <div className="p-4 border-t border-border space-y-1">
            <button onClick={exportPDF} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-textSecondary hover:bg-gray-100 hover:text-textPrimary transition-colors text-sm">
              <Download size={14} /> Export PDF
            </button>
            <button onClick={clearChat} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors text-sm">
              <Trash2 size={14} /> Clear History
            </button>
            <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-textSecondary hover:bg-gray-100 hover:text-textPrimary transition-colors text-sm">
              <Settings size={14} /> Settings
            </button>
          </div>
        </div>
      )}

      {/* --- Main Chat Area --- */}
      <div className="flex-1 flex flex-col h-full relative max-w-4xl mx-auto w-full bg-surface shadow-soft-lg md:my-4 md:rounded-2xl border-x md:border border-border">
        
        {/* Header */}
        <div className="flex justify-between items-center z-10 px-6 py-4 border-b border-border bg-surface md:rounded-t-2xl shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 text-textSecondary hover:text-textPrimary hover:bg-gray-100 rounded-md transition-colors"
            >
              <Menu size={20} />
            </button>
            
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded bg-blue-50 flex items-center justify-center border border-blue-100">
                <Bot className="text-primary" size={18} />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-textPrimary leading-none mb-1">StudyFlow AI</h1>
                <div className="flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    connectionStatus === 'online' ? 'bg-green-500' : 
                    connectionStatus === 'thinking' ? 'bg-primary animate-pulse' : 
                    'bg-red-500'
                  }`}></span>
                  <p className="text-[10px] text-textSecondary font-medium uppercase tracking-wider">
                    {connectionStatus === 'online' ? 'Online' : 
                     connectionStatus === 'thinking' ? 'Generating...' : 
                     'Connection Error'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-4 md:px-6 py-6 bg-background" ref={chatContainerRef}>
          {messages.length === 0 && !isLoading ? (
            /* Beautiful Empty State */
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto pb-20">
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center border border-blue-100 mb-6">
                <Sparkles className="text-primary" size={28} />
              </div>
              
              <h2 className="text-2xl font-bold text-textPrimary mb-3 tracking-tight">
                How can I help you learn today?
              </h2>
              
              <p className="text-sm text-textSecondary mb-8">
                I am your personal AI tutor. Ask me to explain complex topics, write code, or summarize your notes.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {[
                  "Explain quantum entanglement", 
                  "Help me debug React", 
                  "Create a calculus study plan", 
                  "Write a Python sort script"
                ].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSend(prompt)}
                    className="p-3 text-left rounded-xl text-sm text-textSecondary hover:text-primary bg-white border border-border hover:border-primary/30 transition-all shadow-sm"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <Sparkles size={14} className="text-primary" />
                      {prompt}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="pb-4">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} msg={msg} />
              ))}
              
              {/* Typing Indicator / Skeleton */}
              {isLoading && !messages.find(m => m.id === "temp-bot-msg")?.content && (
                <div className="flex justify-start w-full mb-6">
                  <div className="flex gap-4 max-w-[80%]">
                    <div className="flex-shrink-0 mt-1">
                      <div className="w-8 h-8 rounded-full bg-gray-100 border border-border flex items-center justify-center">
                        <Bot size={16} className="text-textSecondary" />
                      </div>
                    </div>
                    <div className="bg-white border border-border px-5 py-4 rounded-2xl rounded-tl-sm flex items-center gap-1.5 h-12 shadow-soft">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-surface border-t border-border md:rounded-b-2xl shrink-0">
          <div className="max-w-3xl mx-auto bg-white border border-border rounded-xl flex items-end gap-2 p-1.5 shadow-sm focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 transition-all">
            <button 
              onClick={toggleListen}
              className={`p-2.5 rounded-lg transition-colors ${isListening ? 'bg-red-50 text-red-500' : 'text-textSecondary hover:bg-gray-50 hover:text-textPrimary'}`}
            >
              {isListening ? <MicOff size={20} /> : <Mic size={20} />}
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
              placeholder="Message StudyFlow AI..."
              className="flex-1 bg-transparent border-none outline-none resize-none max-h-32 py-2.5 text-textPrimary placeholder-textSecondary font-sans text-sm scrollbar-hide"
              rows={1}
            />
            <button 
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className={`p-2.5 m-0.5 rounded-lg transition-all flex items-center justify-center ${
                input.trim() && !isLoading 
                  ? 'bg-primary text-white hover:bg-blue-700 shadow-sm' 
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              <Send size={18} />
            </button>
          </div>
          <p className="text-center text-[10px] text-textSecondary mt-2 font-medium">
            AI can make mistakes. Verify important information.
          </p>
        </div>
        
      </div>
    </div>
  );
}
