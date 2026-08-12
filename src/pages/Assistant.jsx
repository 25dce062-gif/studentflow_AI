import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Send, Bot, User, Trash2, Copy, Edit2, Check, X, Search, Plus, MessageSquare, Menu, FileText, Sparkles, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabaseClient';
import { semanticSearch } from '../services/documentService';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useDocumentStore } from '../store/documentStore';

// --- Helper: cleanMarkdown ---
const cleanMarkdown = (text) => {
  if (!text) return "";
  let str = text.trim();
  const wrapperRegex = /^```(?:markdown)?(?:\n|$)/i;
  if (wrapperRegex.test(str)) {
    const firstNewline = str.indexOf('\n');
    let content = firstNewline !== -1 ? str.slice(firstNewline + 1) : "";
    if (content.endsWith('```')) {
      content = content.slice(0, -3);
    }
    return content.trim();
  }
  return text;
};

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

  const timeString = useMemo(() => {
    if (!msg.created_at) return 'Just now';
    const date = new Date(msg.created_at);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, [msg.created_at]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} group mb-8`}
    >
      <div className={`max-w-[92%] md:max-w-[85%] flex gap-3.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className="flex-shrink-0 mt-1">
          {isUser ? (
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-[0_0_12px_rgba(139,92,246,0.3)]">
              <User size={15} className="text-white" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-purple-500/15 border border-purple-500/30 flex items-center justify-center shadow-[0_0_12px_rgba(139,92,246,0.2)]">
              <Bot size={16} className="text-purple-400" />
            </div>
          )}
        </div>

        <div className="flex flex-col relative max-w-full overflow-hidden">
          <div className={`flex items-center gap-2 mb-1 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <span className="text-[11px] font-semibold text-slate-400">{isUser ? 'You' : 'Student AI'}</span>
            <span className="text-[10px] text-slate-500">{timeString}</span>
          </div>

          <div className={`px-5 py-4 relative overflow-hidden ${isUser
              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_25px_rgba(139,92,246,0.25)] rounded-2xl rounded-tr-sm'
              : 'glass-card border-white/[0.08] text-slate-100 rounded-2xl rounded-tl-sm shadow-sm'
            }`}>
            <div className={`prose prose-sm md:prose-base max-w-none prose-p:leading-relaxed break-words prose-invert`}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    const codeString = String(children).replace(/\n$/, '');

                    if (!inline && match) {
                      return (
                        <div className="relative group/code rounded-xl overflow-hidden my-4 border border-white/[0.08] bg-[#0c0c16]">
                          <div className="flex items-center justify-between px-4 py-2 bg-white/[0.03] border-b border-white/[0.08]">
                            <span className="text-xs font-mono text-purple-400">{match[1]}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(codeString);
                                toast.success("Code copied!");
                              }}
                              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                              title="Copy Code"
                            >
                              <Copy size={13} />
                            </button>
                          </div>
                          <SyntaxHighlighter
                            style={tomorrow}
                            language={match[1]}
                            PreTag="div"
                            customStyle={{ margin: 0, padding: '1rem', background: '#0a0a14', fontSize: '0.875rem' }}
                            {...props}
                          >
                            {codeString}
                          </SyntaxHighlighter>
                        </div>
                      );
                    }
                    return (
                      <code className={`px-1.5 py-0.5 rounded font-mono text-xs ${isUser ? 'bg-purple-700/50 text-white' : 'bg-purple-500/15 text-purple-300 border border-purple-500/20'}`} {...props}>
                        {children}
                      </code>
                    );
                  }
                }}
              >
                {cleanMarkdown(msg.content)}
              </ReactMarkdown>
            </div>
          </div>

          {!isUser && (
            <div className="flex gap-2 mt-2 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={handleCopy} 
                className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-purple-300 transition-colors bg-white/[0.03] hover:bg-white/[0.08] px-2.5 py-1 rounded-lg border border-white/[0.08] cursor-pointer"
              >
                {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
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
  const location = useLocation();
  const navigate = useNavigate();

  // State
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Global Document State
  const { activeDocument, setActiveDocument, clearActiveDocument } = useDocumentStore();
  const activeDocumentId = activeDocument?.id;

  // Editing Title State
  const [editingConvId, setEditingConvId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  // Refs
  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);

  // 1. Fetch Conversations on Mount
  useEffect(() => {
    if (!currentUser) return;
    const fetchConversations = async () => {
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .eq('user_id', currentUser.id)
        .order('updated_at', { ascending: false });

      if (!error && data) {
        setConversations(data);

        // Handle Routing with Document ID
        const linkedDocId = location.state?.documentId;
        if (linkedDocId) {
          const existing = data.find(c => c.document_id === linkedDocId);
          if (existing) {
            setActiveConvId(existing.id);
          } else {
            handleNewChat();
            if (linkedDocId) setActiveDocument({ id: linkedDocId, name: location.state?.documentName || 'Linked Document' });
            toast.success(`Started new chat for ${location.state?.documentName || 'Document'}`);
          }
          navigate(location.pathname, { replace: true, state: {} });
        } else if (data.length > 0 && !activeConvId) {
          setActiveConvId(data[0].id);
        }
      }
    };
    fetchConversations();
  }, [currentUser, location.state, navigate]);

  // 2. Fetch Messages when Active Conversation changes
  useEffect(() => {
    if (!currentUser || !activeConvId) {
      setMessages([]);
      return;
    }

    const activeConv = conversations.find(c => c.id === activeConvId);
    if (activeConv?.document_id) {
      if (activeDocumentId !== activeConv.document_id) {
        setActiveDocument({ id: activeConv.document_id, name: 'Linked Document' });
      }
    } else {
      clearActiveDocument();
    }

    const fetchMessages = async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', activeConvId)
        .order('created_at', { ascending: true });

      if (!error && data) {
        setMessages(data);
        scrollToBottom();
      }
    };
    fetchMessages();
  }, [activeConvId, currentUser, conversations]);

  // 3. Auto-scroll
  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
  }, []);

  useEffect(() => {
    if (isLoading) scrollToBottom();
  }, [messages.length, isLoading, scrollToBottom]);

  // 4. Handle New Chat
  const handleNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    clearActiveDocument();
    setInput('');
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  // 5. Delete Conversation
  const deleteConversation = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this conversation?")) return;
    try {
      await supabase.from('conversations').delete().eq('id', id);
      setConversations(prev => prev.filter(c => c.id !== id));
      if (activeConvId === id) handleNewChat();
      toast.success("Conversation deleted");
    } catch (err) {
      toast.error("Failed to delete");
    }
  };

  const deleteAllConversations = async () => {
    if (!window.confirm("Are you sure you want to delete ALL conversations? This cannot be undone.")) return;
    try {
      await supabase.from('conversations').delete().eq('user_id', currentUser.id);
      setConversations([]);
      handleNewChat();
      toast.success("All conversations cleared");
    } catch (err) {
      toast.error("Failed to delete history");
    }
  };

  // 6. Rename Conversation
  const startRename = (id, title, e) => {
    e.stopPropagation();
    setEditingConvId(id);
    setEditTitle(title);
  };

  const saveRename = async (e) => {
    e.stopPropagation();
    if (!editTitle.trim()) { setEditingConvId(null); return; }
    try {
      await supabase.from('conversations').update({ title: editTitle }).eq('id', editingConvId);
      setConversations(prev => prev.map(c => c.id === editingConvId ? { ...c, title: editTitle } : c));
      setEditingConvId(null);
    } catch (err) {
      toast.error("Failed to rename");
    }
  };

  // 7. Auto Title Generation
  const generateAutoTitle = async (convId, userText) => {
    try {
      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) return;

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: "You are a title generator. Generate a very short, concise title (max 4 words) for this user message. Output ONLY the title, no quotes, no extra text." },
            { role: "user", content: userText }
          ],
          temperature: 0.3,
          max_tokens: 10
        })
      });
      const data = await response.json();
      let title = data.choices[0]?.message?.content?.trim().replace(/["']/g, '');
      if (title) {
        await supabase.from('conversations').update({ title }).eq('id', convId);
        setConversations(prev => prev.map(c => c.id === convId ? { ...c, title } : c));
      }
    } catch (e) { 
      console.error("Auto title failed", e); 
    }
  };

  // 8. Streaming handleSend
  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setInput("");
    setIsLoading(true);

    const tempUserId = Date.now().toString();
    setMessages(prev => [...prev, { id: tempUserId, role: "user", content: text, created_at: new Date().toISOString() }]);

    try {
      let currentConvId = activeConvId;
      let isNewConv = false;

      if (!currentConvId) {
        isNewConv = true;
        const { data: conv, error: convErr } = await supabase
          .from('conversations')
          .insert({
            user_id: currentUser.id,
            title: text.slice(0, 30) + (text.length > 30 ? '...' : ''),
            document_id: activeDocumentId
          })
          .select().maybeSingle();

        if (convErr) throw convErr;
        currentConvId = conv.id;
        setActiveConvId(currentConvId);
        setConversations(prev => [conv, ...prev]);
      } else {
        setConversations(prev => {
          const arr = [...prev];
          const idx = arr.findIndex(c => c.id === currentConvId);
          if (idx > -1) {
            const [item] = arr.splice(idx, 1);
            item.updated_at = new Date().toISOString();
            arr.unshift(item);
          }
          return arr;
        });
      }

      await supabase.from('messages').insert({
        conversation_id: currentConvId,
        user_id: currentUser.id,
        role: 'user',
        content: text
      });

      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) throw new Error("Groq API key missing in .env");

      let documentContext = "";
      if (activeDocumentId) {
        try {
          const query = [...messages.slice(-2), { role: "user", content: text }].map(m => m.content).join(" ");
          const searchResults = await semanticSearch(query, currentUser.id, 6, activeDocumentId);
          if (searchResults && searchResults.length > 0) {
            documentContext = "\n\nCRITICAL CONTEXT FROM LINKED PDF DOCUMENT:\n" +
              searchResults.map(r => `--- [Page ${r.page_number || 'Unknown'}] ---\n${r.content}`).join("\n\n");
          } else if (activeDocument?.summary) {
            documentContext = "\n\nCRITICAL CONTEXT (Document Summary):\n" + activeDocument.summary;
          } else {
            documentContext = "\n\nCRITICAL CONTEXT: The user is asking about the linked document. Answer using the conversation history.";
          }
        } catch (e) {
          console.error("Context retrieval failed:", e);
          documentContext = "\n\nCRITICAL CONTEXT: Answer using the conversation history.";
        }
      }

      const apiMessages = [
        {
          role: "system",
          content: "You are Student AI, a world-class study companion. Format your answers beautifully using Markdown. Use code blocks with language identifiers where appropriate. Provide clear, step-by-step explanations. ALWAYS prioritize the provided PDF context if it exists. Cite the page number when using the PDF context. IMPORTANT: NEVER wrap your entire response in a markdown code block (``` or ```markdown). Return plain Markdown directly."
            + documentContext
            + (!activeDocumentId ? "\n\nCRITICAL RULE: If the user asks about a document, PDF, or context that is not provided, do not try to guess. Politely say: 'Please upload or select a document first.'" : "")
        },
        ...messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
        { role: "user", content: text }
      ];

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages: apiMessages, temperature: 0.7, max_tokens: 2048, stream: true }),
        signal: controller.signal
      });

      if (!response.ok) throw new Error(`API Error: ${response.status}`);

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");

      let botContent = "";
      const tempBotId = "temp-bot-msg";
      setMessages(prev => [...prev, { id: tempBotId, role: "assistant", content: "", created_at: new Date().toISOString() }]);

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
              setMessages(prev => prev.map(m => m.id === tempBotId ? { ...m, content: botContent } : m));
              scrollToBottom();
            } catch (e) { }
          }
        }
      }

      await supabase.from('messages').insert({
        conversation_id: currentConvId,
        user_id: currentUser.id,
        role: 'assistant',
        content: botContent
      });

      if (isNewConv) {
        generateAutoTitle(currentConvId, text);
      }

    } catch (error) {
      if (error.name !== 'AbortError') {
        toast.error(`Error: ${error.message}`);
        setMessages(prev => [...prev, { id: Date.now().toString(), role: "assistant", content: `**Error:**\n\n${error.message}`, created_at: new Date().toISOString() }]);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [input, messages, activeConvId, activeDocumentId, currentUser, scrollToBottom]);

  const filteredConversations = conversations.filter(c => c.title?.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="flex h-full w-full relative bg-[#09090f] overflow-hidden">

      {/* --- Chat History Sidebar --- */}
      <div className={`${sidebarOpen ? 'flex' : 'hidden'} md:flex flex-col absolute md:relative z-40 w-72 h-full bg-[#0d0c18]/95 backdrop-blur-2xl border-r border-white/[0.08] transition-all duration-300 shrink-0`}>

        <div className="p-4 flex gap-2">
          <button 
            onClick={handleNewChat} 
            className="flex-1 btn-primary py-2.5 px-3 text-xs font-semibold"
          >
            <Plus size={16} /> 
            <span>New Chat</span>
          </button>
          <button 
            onClick={() => setSidebarOpen(false)} 
            className="md:hidden p-2.5 text-slate-400 hover:text-white bg-white/[0.04] rounded-xl border border-white/[0.08]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-4 pb-2 relative">
          <Search size={14} className="absolute left-7 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search threads..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="input-field py-2 pl-9 pr-3 text-xs"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-hide mt-1">
          {filteredConversations.length === 0 ? (
            <p className="text-center text-slate-500 text-xs mt-10">No chat history found.</p>
          ) : (
            filteredConversations.map(conv => (
              <div
                key={conv.id}
                onClick={() => { setActiveConvId(conv.id); if (window.innerWidth < 768) setSidebarOpen(false); }}
                className={`group flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                  activeConvId === conv.id 
                    ? 'bg-purple-600/15 border border-purple-500/30 text-purple-200 shadow-[0_0_15px_rgba(139,92,246,0.15)]' 
                    : 'hover:bg-white/[0.04] text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <MessageSquare size={15} className={activeConvId === conv.id ? 'text-purple-400' : 'text-slate-500'} />

                  {editingConvId === conv.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={e => setEditTitle(e.target.value)}
                        className="text-xs bg-black/40 border border-purple-500/40 rounded px-1.5 py-0.5 text-white focus:outline-none"
                        autoFocus
                      />
                      <button onClick={saveRename} className="text-emerald-400 hover:bg-emerald-500/20 p-1 rounded"><Check size={12} /></button>
                      <button onClick={(e) => { e.stopPropagation(); setEditingConvId(null); }} className="text-slate-400 hover:bg-white/10 p-1 rounded"><X size={12} /></button>
                    </div>
                  ) : (
                    <div className="flex flex-col overflow-hidden text-left">
                      <span className={`text-xs truncate font-medium ${activeConvId === conv.id ? 'text-slate-100 font-semibold' : 'text-slate-300'}`}>{conv.title}</span>
                      {conv.document_id && <span className="text-[9px] text-purple-400 font-semibold flex items-center gap-1 mt-0.5"><FileText size={9} /> PDF Linked</span>}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={(e) => startRename(conv.id, conv.title, e)} className="p-1 text-slate-400 hover:text-purple-300 hover:bg-white/[0.06] rounded-lg">
                    <Edit2 size={12} />
                  </button>
                  <button onClick={(e) => deleteConversation(conv.id, e)} className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-3 border-t border-white/[0.06] bg-[#09090f]/80">
          <button 
            onClick={deleteAllConversations} 
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all text-xs font-semibold cursor-pointer"
          >
            <Trash2 size={13} /> 
            <span>Clear All History</span>
          </button>
        </div>
      </div>

      {/* --- Main Chat Stage --- */}
      <div className="flex-1 flex flex-col h-full bg-[#09090f] relative overflow-hidden">

        {/* Top Chat Header */}
        <div className="flex flex-col border-b border-white/[0.08] bg-[#09090f]/80 backdrop-blur-xl z-10 shrink-0">
          <div className="flex justify-between items-center px-6 py-3.5">
            <div className="flex items-center gap-3.5">
              {!sidebarOpen && (
                <button 
                  onClick={() => setSidebarOpen(true)} 
                  className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.05] rounded-xl transition-colors"
                >
                  <Menu size={18} />
                </button>
              )}
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shadow-[0_0_15px_rgba(139,92,246,0.25)]">
                  <Bot size={18} />
                </div>
                <div>
                  <h1 className="text-sm font-bold text-white leading-tight flex items-center gap-2">
                    Student AI Tutor
                    <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      Llama 3.3 70B
                    </span>
                  </h1>
                  <p className="text-[11px] text-slate-400 font-medium">Conversational Study & Deep Logic Engine</p>
                </div>
              </div>
            </div>
          </div>

          {/* Active Document Indicator Banner */}
          <AnimatePresence>
            {activeDocument && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="px-6 py-2 bg-purple-500/10 border-t border-purple-500/20 flex items-center justify-between overflow-hidden"
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <FileText size={14} className="text-purple-400 shrink-0" />
                  <span className="text-xs font-semibold text-purple-200 truncate">
                    <span className="text-purple-400 mr-1">📄 Active Context:</span>
                    {activeDocument.name}
                  </span>
                </div>
                <button
                  onClick={() => clearActiveDocument()}
                  className="text-xs font-bold text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 px-2 py-1 rounded-lg transition-colors flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <X size={12} /> Remove
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-4 md:px-8 py-6">
          {messages.length === 0 && !isLoading ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto pb-12">
              <div className="w-16 h-16 bg-purple-500/15 border border-purple-500/30 rounded-3xl flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(139,92,246,0.3)]">
                <Sparkles className="text-purple-400" size={28} />
              </div>

              <h2 className="text-2xl font-bold text-white mb-2 tracking-tight font-display">
                {activeDocumentId ? 'Ask anything about your document' : 'What would you like to master today?'}
              </h2>
              <p className="text-sm text-slate-400 mb-8 max-w-md font-normal leading-relaxed">
                Your AI tutor can break down complex textbook concepts, solve problems step-by-step, generate revision tests, or summarize notes.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {[
                  activeDocumentId ? "Summarize key concepts in this PDF" : "Explain quantum computing simply",
                  activeDocumentId ? "Extract all formulas & definitions" : "Debug my JavaScript function",
                  activeDocumentId ? "Generate 5 practice exam questions" : "Create a 3-day study schedule",
                  activeDocumentId ? "Explain the conclusion in plain English" : "Compare Mitosis vs Meiosis"
                ].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(prompt)}
                    className="glass-card-hover p-3.5 text-left rounded-2xl text-xs font-semibold text-slate-300 hover:text-purple-200 border-white/[0.08] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Sparkles size={14} className="text-purple-400 shrink-0" />
                    <span className="truncate">{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="pb-4 w-full max-w-[850px] mx-auto">
              {messages.map((msg) => (
                <ChatMessage key={msg.id} msg={msg} />
              ))}

              {/* Typing Indicator */}
              {isLoading && !messages.find(m => m.id === "temp-bot-msg")?.content && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex justify-start w-full mb-8">
                  <div className="flex gap-3.5 max-w-[80%]">
                    <div className="flex-shrink-0 mt-1">
                      <div className="w-8 h-8 rounded-full bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
                        <Bot size={15} className="text-purple-400" />
                      </div>
                    </div>
                    <div className="glass-card px-5 py-3.5 rounded-2xl rounded-tl-sm flex items-center gap-1.5 h-[48px]">
                      <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Floating Input Dock */}
        <div className="p-4 md:p-6 bg-gradient-to-t from-[#09090f] via-[#09090f]/90 to-transparent shrink-0 w-full max-w-[850px] mx-auto sticky bottom-0">
          <div className="glass-card border-white/[0.1] focus-within:border-purple-500/50 focus-within:shadow-[0_0_30px_rgba(139,92,246,0.2)] rounded-2xl flex items-end gap-2 p-2 transition-all">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={activeDocumentId ? "Ask anything about this document..." : "Ask Student AI anything..."}
              className="flex-1 bg-transparent border-none outline-none resize-none max-h-32 py-2.5 pl-4 text-white placeholder-slate-500 font-sans text-sm font-normal scrollbar-hide"
              rows={1}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className={`p-2.5 rounded-xl transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                input.trim() && !isLoading
                  ? 'btn-primary shadow-[0_0_20px_rgba(139,92,246,0.4)]'
                  : 'bg-white/[0.04] text-slate-600 cursor-not-allowed border border-white/[0.04]'
              }`}
            >
              <Send size={16} />
            </button>
          </div>
          <p className="text-center text-[11px] text-slate-500 mt-2 font-medium">
            Student AI processes live queries with Groq Llama 3.3 70B.
          </p>
        </div>

      </div>
    </div>
  );
}
