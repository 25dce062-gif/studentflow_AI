import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Send, Bot, User, Trash2, Copy, Edit2, Check, X, Search, Plus, MessageSquare, Menu, FileText, Sparkles } from 'lucide-react';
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
      <div className={`max-w-[90%] md:max-w-[85%] flex gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className="flex-shrink-0 mt-1">
          {isUser ? (
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center border border-blue-200 dark:border-blue-800">
              <User size={16} className="text-blue-600 dark:text-blue-400" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 flex items-center justify-center">
              <Bot size={16} className="text-gray-600 dark:text-slate-300" />
            </div>
          )}
        </div>

        <div className="flex flex-col relative max-w-full overflow-hidden">
          <div className={`flex items-center gap-2 mb-1 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <span className="text-[11px] font-semibold text-gray-500 dark:text-slate-400">{isUser ? 'You' : 'StudyFlow AI'}</span>
            <span className="text-[10px] text-gray-400 dark:text-slate-500">{timeString}</span>
          </div>

          <div className={`px-6 py-4 relative overflow-hidden ${isUser
              ? 'bg-blue-600 text-white shadow-md rounded-3xl rounded-tr-sm'
              : 'bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder text-gray-800 dark:text-slate-100 rounded-3xl rounded-tl-sm shadow-sm'
            }`}>
            <div className={`prose prose-sm md:prose-base max-w-none prose-p:leading-relaxed break-words ${isUser ? 'prose-invert' : 'dark:prose-invert'}`}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    const codeString = String(children).replace(/\n$/, '');

                    if (!inline && match) {
                      return (
                        <div className="relative group/code rounded-lg overflow-hidden my-4 border border-gray-200 dark:border-slate-700">
                          <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                            <span className="text-xs font-mono text-gray-500 dark:text-slate-400">{match[1]}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(codeString);
                                toast.success("Code copied!");
                              }}
                              className="text-gray-400 hover:text-gray-700 dark:hover:text-white transition-colors"
                              title="Copy Code"
                            >
                              <Copy size={14} />
                            </button>
                          </div>
                          <SyntaxHighlighter
                            style={tomorrow}
                            language={match[1]}
                            PreTag="div"
                            customStyle={{ margin: 0, padding: '1rem', background: '#0f172a', fontSize: '0.875rem' }}
                            {...props}
                          >
                            {codeString}
                          </SyntaxHighlighter>
                        </div>
                      );
                    }
                    return (
                      <code className={`px-1.5 py-0.5 rounded font-mono text-sm ${isUser ? 'bg-blue-700/50 text-white' : 'bg-gray-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400'}`} {...props}>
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
              <button onClick={handleCopy} className="flex items-center gap-1 text-xs text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors bg-gray-50 dark:bg-darkSurface px-2 py-1 rounded border border-gray-200 dark:border-darkBorder">
                {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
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
            // Setup a new chat context for this document
            handleNewChat();
            if (linkedDocId) setActiveDocument({ id: linkedDocId, name: location.state?.documentName || 'Linked Document' });
            toast.success(`Started new chat for ${location.state?.documentName || 'Document'}`);
          }
          // Clear state so reload doesn't trigger again
          navigate(location.pathname, { replace: true, state: {} });
        } else if (data.length > 0 && !activeConvId) {
          // Auto select latest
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

    // Set linked document ID if active convo has one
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

  // 7. Auto Title Generation (Background)
  const generateAutoTitle = async (convId, userText) => {
    try {
      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) return;

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "system", content: "You are a title generator. Generate a very short, concise title (max 4 words) for this user message. Output ONLY the title, no quotes, no extra text." }, { role: "user", content: userText }],
          temperature: 0.3, max_tokens: 10
        })
      });
      const data = await response.json();
      let title = data.choices[0]?.message?.content?.trim().replace(/["']/g, '');
      if (title) {
        await supabase.from('conversations').update({ title }).eq('id', convId);
        setConversations(prev => prev.map(c => c.id === convId ? { ...c, title } : c));
      }
    } catch (e) { console.error("Auto title failed", e); }
  };

  // 8. Advanced Streaming handleSend
  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isLoading) return;

    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setInput("");
    setIsLoading(true);

    // Optimistic UI for User
    const tempUserId = Date.now().toString();
    setMessages(prev => [...prev, { id: tempUserId, role: "user", content: text, created_at: new Date().toISOString() }]);

    try {
      let currentConvId = activeConvId;
      let isNewConv = false;

      // Create conversation if it doesn't exist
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
        // Bump updated_at (can just update local state to float it to top)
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

      // Save user message to DB
      await supabase.from('messages').insert({
        conversation_id: currentConvId,
        user_id: currentUser.id,
        role: 'user',
        content: text
      });

      // Prepare AI Context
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
          content: "You are StudyFlow AI, a premium world-class study assistant. Format your answers beautifully using Markdown. Use code blocks with language identifiers where appropriate. Provide clear, detailed explanations. ALWAYS prioritize the provided PDF context if it exists. Cite the page number when using the PDF context. IMPORTANT: NEVER wrap your entire response in a markdown code block (``` or ```markdown). Return plain Markdown directly. Only use code blocks for actual programming code (e.g., ```java, ```python, etc.)."
            + documentContext
            + (!activeDocumentId ? "\n\nCRITICAL RULE: If the user asks about a document, PDF, or context that is not provided, do not try to guess. Politely say: 'Please upload a document first.'" : "")
        },
        ...messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
        { role: "user", content: text }
      ];

      // Fetch from Groq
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

      // Save AI Response
      await supabase.from('messages').insert({
        conversation_id: currentConvId,
        user_id: currentUser.id,
        role: 'assistant',
        content: botContent
      });

      // Replace temp ID with actual fetched one later, or just refetch. 
      // For now, it's fine since it will persist on reload.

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

  // Filtering
  const filteredConversations = conversations.filter(c => c.title?.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="flex h-[calc(100vh-80px)] w-full relative bg-white dark:bg-darkBg overflow-hidden rounded-2xl border border-gray-200 dark:border-darkBorder shadow-sm transition-colors duration-200">

      {/* --- Sidebar --- */}
      <div className={`${sidebarOpen ? 'flex' : 'hidden'} md:flex flex-col absolute md:relative z-40 w-72 h-full bg-gray-50 dark:bg-darkSurface border-r border-gray-200 dark:border-darkBorder transition-all duration-300`}>

        <div className="p-4 flex gap-2">
          <button onClick={handleNewChat} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-white dark:bg-darkSurfaceHover border border-gray-200 dark:border-darkBorder hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-blue-600 dark:hover:text-blue-400 rounded-xl font-semibold text-gray-700 dark:text-slate-200 transition-all shadow-sm cursor-pointer">
            <Plus size={18} /> New Chat
          </button>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden p-3 text-gray-500 dark:text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-800 rounded-xl border border-gray-200 dark:border-darkBorder bg-white dark:bg-darkSurface">
            <X size={18} />
          </button>
        </div>

        <div className="px-4 pb-2 relative">
          <Search size={16} className="absolute left-7 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search history..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl py-2 pl-9 pr-3 text-sm text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 focus:border-blue-400 transition-all"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-hide mt-2">
          {filteredConversations.length === 0 ? (
            <p className="text-center text-gray-400 dark:text-slate-500 text-sm mt-10">No conversations found.</p>
          ) : (
            filteredConversations.map(conv => (
              <div
                key={conv.id}
                onClick={() => { setActiveConvId(conv.id); if (window.innerWidth < 768) setSidebarOpen(false); }}
                className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all ${activeConvId === conv.id ? 'bg-white dark:bg-darkSurfaceHover border border-gray-200 dark:border-darkBorder shadow-sm' : 'hover:bg-gray-100 dark:hover:bg-slate-800/60 border border-transparent'}`}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <MessageSquare size={16} className={activeConvId === conv.id ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400 dark:text-slate-500'} />

                  {editingConvId === conv.id ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={e => setEditTitle(e.target.value)}
                        className="text-sm font-medium bg-white dark:bg-darkBg border border-blue-300 dark:border-blue-600 rounded px-1 w-28 text-gray-900 dark:text-slate-100 focus:outline-none"
                        autoFocus
                      />
                      <button onClick={saveRename} className="text-green-600 hover:bg-green-50 dark:hover:bg-green-950/40 p-1 rounded"><Check size={14} /></button>
                      <button onClick={(e) => { e.stopPropagation(); setEditingConvId(null); }} className="text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-800 p-1 rounded"><X size={14} /></button>
                    </div>
                  ) : (
                    <div className="flex flex-col overflow-hidden">
                      <span className={`text-sm truncate font-medium ${activeConvId === conv.id ? 'text-gray-900 dark:text-slate-100' : 'text-gray-600 dark:text-slate-400'}`}>{conv.title}</span>
                      {conv.document_id && <span className="text-[10px] text-blue-500 dark:text-blue-400 font-semibold flex items-center gap-1 mt-0.5"><FileText size={10} /> PDF Linked</span>}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={(e) => startRename(conv.id, conv.title, e)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={(e) => deleteConversation(conv.id, e)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-darkBorder bg-gray-50 dark:bg-darkSurface">
          <button onClick={deleteAllConversations} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-gray-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 hover:border-red-200 border border-transparent transition-all text-sm font-semibold cursor-pointer">
            <Trash2 size={16} /> Delete All Chats
          </button>
        </div>
      </div>

      {/* --- Main Chat Area --- */}
      <div className="flex-1 flex flex-col h-full bg-white dark:bg-darkBg relative transition-colors">

        {/* Header */}
        <div className="flex flex-col border-b border-gray-100 dark:border-darkBorder bg-white/80 dark:bg-darkBg/80 backdrop-blur-md z-10 shrink-0">
          <div className="flex justify-between items-center px-6 py-4">
            <div className="flex items-center gap-4">
              {!sidebarOpen && (
                <button onClick={() => setSidebarOpen(true)} className="p-2 text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
                  <Menu size={20} />
                </button>
              )}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center border border-blue-100 dark:border-blue-900/60 text-blue-600 dark:text-blue-400">
                  <Bot size={20} />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900 dark:text-slate-100 leading-tight">StudyFlow AI</h1>
                  <p className="text-xs text-gray-500 dark:text-slate-400 font-medium">Your personal AI tutor (Groq Llama 3.3)</p>
                </div>
              </div>
            </div>
          </div>

          {/* Active Document Indicator */}
          <AnimatePresence>
            {activeDocument && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="px-6 py-2 bg-blue-50/50 dark:bg-blue-950/40 border-t border-blue-100 dark:border-blue-900/60 flex items-center justify-between overflow-hidden"
              >
                <div className="flex items-center gap-2 overflow-hidden">
                  <FileText size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="text-xs font-semibold text-gray-700 dark:text-slate-300 truncate">
                    <span className="text-blue-600 dark:text-blue-400 mr-1">📄 Current Document:</span>
                    {activeDocument.name}
                  </span>
                </div>
                <button
                  onClick={() => clearActiveDocument()}
                  className="text-xs font-bold text-gray-500 dark:text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 px-2 py-1 rounded-lg transition-colors flex items-center gap-1 shrink-0"
                >
                  <X size={12} /> Remove
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto scrollbar-hide px-4 md:px-8 py-6">
          {messages.length === 0 && !isLoading ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto pb-20">
              <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/60 rounded-3xl flex items-center justify-center border border-blue-100 dark:border-blue-900/60 mb-6 shadow-sm">
                <Sparkles className="text-blue-600 dark:text-blue-400" size={28} />
              </div>

              <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-3 tracking-tight">
                {activeDocumentId ? 'Ask questions about your document.' : 'How can I help you learn today?'}
              </h2>
              <p className="text-sm text-gray-500 dark:text-slate-400 mb-10 font-medium">
                I am your personal AI tutor. Ask me to explain complex topics, write code, or summarize your notes.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {[
                  activeDocumentId ? "Summarize this document" : "Explain quantum entanglement",
                  activeDocumentId ? "What are the key concepts?" : "Help me debug React",
                  activeDocumentId ? "Extract the important definitions" : "Create a calculus study plan",
                  activeDocumentId ? "Generate practice questions" : "Write a Python sort script"
                ].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(prompt)}
                    className="p-4 text-left rounded-2xl text-sm font-semibold text-gray-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder hover:border-blue-300 dark:hover:border-blue-700 transition-all shadow-sm"
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles size={16} className="text-blue-500" />
                      {prompt}
                    </span>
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
                  <div className="flex gap-4 max-w-[80%]">
                    <div className="flex-shrink-0 mt-1">
                      <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 flex items-center justify-center">
                        <Bot size={16} className="text-gray-500 dark:text-slate-400" />
                      </div>
                    </div>
                    <div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder px-6 py-4 rounded-3xl rounded-tl-sm flex items-center gap-1.5 h-[52px] shadow-sm">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 bg-white dark:bg-darkBg shrink-0 w-full max-w-[850px] mx-auto sticky bottom-0 transition-colors">
          <div className="bg-white dark:bg-darkSurface border border-gray-300 dark:border-darkBorder rounded-[24px] flex items-end gap-2 p-2 shadow-soft focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={activeDocumentId ? "Ask a question about this document..." : "Message StudyFlow AI..."}
              className="flex-1 bg-transparent border-none outline-none resize-none max-h-32 py-3 pl-4 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 font-sans text-[15px] font-medium scrollbar-hide"
              rows={1}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className={`p-3 m-1 rounded-2xl transition-all flex items-center justify-center shrink-0 cursor-pointer ${input.trim() && !isLoading
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md hover:shadow-lg'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-600 cursor-not-allowed'
                }`}
            >
              <Send size={20} />
            </button>
          </div>
          <p className="text-center text-xs text-gray-400 dark:text-slate-500 mt-3 font-medium">
            AI can make mistakes. Verify important information.
          </p>
        </div>

      </div>
    </div>
  );
}
