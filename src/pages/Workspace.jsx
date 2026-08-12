import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useDocumentStore } from '../store/documentStore';
import { semanticSearch } from '../services/documentService';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism';

import { 
  FileText, MessageSquare, Bot, User, Send, ChevronLeft, Loader2,
  Copy, Check, Highlighter, Bookmark, Edit3, PenTool, Sparkles, ArrowRight
} from 'lucide-react';

// ==========================================
// CHAT MESSAGE COMPONENT
// ==========================================
const ChatMessage = React.memo(({ msg }) => {
  const isUser = msg.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  }, [msg.content]);

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} group mb-6`}>
      <div className={`max-w-[92%] md:max-w-[88%] flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className="flex-shrink-0 mt-1">
          {isUser ? (
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-[0_0_10px_rgba(139,92,246,0.3)]">
              <User size={13} className="text-white" />
            </div>
          ) : (
            <div className="w-7 h-7 rounded-full bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
              <Bot size={14} className="text-purple-400" />
            </div>
          )}
        </div>
        
        <div className="flex flex-col relative max-w-full overflow-hidden">
          <div className={`flex items-center gap-2 mb-1 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{isUser ? 'You' : 'Student AI'}</span>
          </div>

          <div className={`px-4 py-3 relative overflow-hidden ${
            isUser 
              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-[0_0_20px_rgba(139,92,246,0.2)] rounded-2xl rounded-tr-sm' 
              : 'glass-card border-white/[0.08] text-slate-100 rounded-2xl rounded-tl-sm shadow-sm'
          }`}>
            <div className={`prose prose-sm max-w-none prose-p:leading-relaxed break-words prose-invert`}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeKatex]}
                components={{
                  code({ node, inline, className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    const codeString = String(children).replace(/\n$/, '');
                    if (!inline && match) {
                      return (
                        <div className="relative group/code rounded-xl overflow-hidden my-3 border border-white/[0.08] bg-[#0c0c16]">
                          <div className="flex items-center justify-between px-3 py-1.5 bg-white/[0.04] text-slate-300 text-xs font-mono border-b border-white/[0.08]">
                            <span>{match[1]}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(codeString);
                                toast.success("Code copied!");
                              }}
                              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                            >
                              <Copy size={12} />
                            </button>
                          </div>
                          <SyntaxHighlighter
                            style={tomorrow}
                            language={match[1]}
                            PreTag="div"
                            className="!m-0 !rounded-none !bg-[#080811] text-xs"
                            {...props}
                          >
                            {codeString}
                          </SyntaxHighlighter>
                        </div>
                      );
                    }
                    return (
                      <code className={`${className} bg-purple-500/15 text-purple-300 border border-purple-500/20 px-1.5 py-0.5 rounded text-xs font-mono`} {...props}>
                        {children}
                      </code>
                    );
                  }
                }}
              >
                {msg.content}
              </ReactMarkdown>
            </div>

            {!isUser && (
              <div className="flex justify-end mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-purple-300 bg-white/[0.03] px-2 py-0.5 rounded border border-white/[0.08] cursor-pointer"
                  title="Copy response"
                >
                  {copied ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

// ==========================================
// ERROR BOUNDARY FOR PDF VIEWER
// ==========================================
class PDFErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("PDF Viewer error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-[#09090f] text-slate-400">
          <FileText size={40} className="text-purple-400 mb-3 opacity-60" />
          <p className="font-semibold text-slate-200">Unable to load document viewer</p>
          <p className="text-xs text-slate-500 mt-1">Please try refreshing or opening from the library.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

// ==========================================
// MAIN WORKSPACE COMPONENT
// ==========================================
export default function Workspace() {
  const { documentId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const setActiveDocument = useDocumentStore(state => state.setActiveDocument);
  
  const [activeTab, setActiveTab] = useState('chat');
  const [documentData, setDocumentData] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [isLoadingDoc, setIsLoadingDoc] = useState(true);

  // Chat State
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatConvId, setChatConvId] = useState(null);
  const messagesEndRef = useRef(null);
  const chatAbortControllerRef = useRef(null);

  const tabs = [
    { id: 'chat', label: 'AI Document Tutor', icon: MessageSquare },
    { id: 'notes', label: 'Document Notes', icon: Edit3 },
    { id: 'highlights', label: 'Highlights', icon: Highlighter },
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  ];

  // Auto-scroll chat
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, scrollToBottom]);

  // Load Document and Messages
  useEffect(() => {
    if (!currentUser || !documentId) return;

    let isMounted = true;

    const fetchDocumentAndSession = async () => {
      setIsLoadingDoc(true);
      try {
        const { data: doc, error: docError } = await supabase
          .from('documents')
          .select('*')
          .eq('id', documentId)
          .single();

        if (docError) throw docError;
        if (isMounted) {
          setDocumentData(doc);
          setActiveDocument(doc);
        }

        if (doc.file_url) {
          if (isMounted) setPdfUrl(doc.file_url);
        } else if (doc.file_path) {
          const { data: urlData } = supabase
            .storage
            .from('documents')
            .getPublicUrl(doc.file_path);
          
          if (isMounted) setPdfUrl(urlData.publicUrl);
        }

        const { data: convs, error: convError } = await supabase
          .from('conversations')
          .select('id')
          .eq('document_id', documentId)
          .order('created_at', { ascending: false })
          .limit(1);

        let activeConvId = null;
        if (!convError && convs && convs.length > 0) {
          activeConvId = convs[0].id;
        } else {
          const { data: newConv } = await supabase
            .from('conversations')
            .insert({
              user_id: currentUser.id,
              document_id: documentId,
              title: `Workspace: ${doc.name}`,
              type: 'document'
            })
            .select()
            .single();
          
          if (newConv) activeConvId = newConv.id;
        }

        if (isMounted && activeConvId) {
          setChatConvId(activeConvId);

          const { data: msgs } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', activeConvId)
            .order('created_at', { ascending: true });

          if (isMounted && msgs) setChatMessages(msgs);
        }

      } catch (err) {
        console.error("Error loading workspace document:", err);
        toast.error("Failed to load document workspace");
      } finally {
        if (isMounted) setIsLoadingDoc(false);
      }
    };

    fetchDocumentAndSession();

    return () => {
      isMounted = false;
      if (chatAbortControllerRef.current) {
        chatAbortControllerRef.current.abort();
      }
    };
  }, [documentId, currentUser, setActiveDocument]);

  const handleSendChat = async () => {
    if (!chatInput.trim() || isChatLoading || !chatConvId) return;

    const userQuery = chatInput.trim();
    setChatInput('');
    setIsChatLoading(true);

    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: userQuery,
      created_at: new Date().toISOString()
    };

    setChatMessages(prev => [...prev, userMsg]);

    try {
      await supabase.from('messages').insert({
        conversation_id: chatConvId,
        user_id: currentUser.id,
        role: 'user',
        content: userQuery
      });

      const contextResults = await semanticSearch(userQuery, currentUser.id, 5, documentId);
      let contextString = "";
      if (contextResults && contextResults.length > 0) {
        contextString = contextResults.map(r => `[Page ${r.page_number || '?'}]\n${r.content}`).join("\n\n");
      }

      const controller = new AbortController();
      chatAbortControllerRef.current = controller;

      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) {
        throw new Error("GROQ API Key is missing. Please set VITE_GROQ_API_KEY.");
      }

      const systemPrompt = `You are Student AI's expert Study Companion. The user is actively reading: "${documentData?.name || 'Document'}".
Answer clearly and accurately using the provided PDF context when available. Use markdown for math formulas and code snippets.
Context from document:
${contextString || 'No specific excerpts found. Use general knowledge.'}`;

      const history = chatMessages.slice(-6).map(m => ({ role: m.role, content: m.content }));
      const apiMessages = [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: userQuery }
      ];

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages: apiMessages, temperature: 0.7, stream: false }),
        signal: controller.signal
      });

      const tempBotId = "temp-bot-msg-" + Date.now();
      setChatMessages(prev => [...prev, { id: tempBotId, role: "assistant", content: "Analyzing PDF...", created_at: new Date().toISOString() }]);

      const responseData = await response.json();
      let botContent = "";
      
      if (!response.ok) {
         botContent = `API Error: ${responseData.error?.message || JSON.stringify(responseData)}`;
      } else {
         if (responseData.choices && responseData.choices.length > 0) {
             botContent = responseData.choices[0].message?.content || "";
         } else if (responseData.content) {
             botContent = responseData.content;
         } else if (responseData.text) {
             botContent = responseData.text;
         } else if (responseData.candidates && responseData.candidates.length > 0) {
             botContent = responseData.candidates[0].content?.parts[0]?.text || "";
         }
      }

      if (!botContent || !botContent.trim()) {
         botContent = "I could not find a clear answer in the text. Could you rephrase your question?";
      }

      setChatMessages(prev => prev.map(m => m.id === tempBotId ? { ...m, content: botContent } : m));

      await supabase.from('messages').insert({ 
        conversation_id: chatConvId, 
        user_id: currentUser.id, 
        role: 'assistant', 
        content: botContent 
      });
    } catch (error) {
      if (error.name !== 'AbortError') toast.error("Chat failed");
    } finally {
      setIsChatLoading(false);
    }
  };

  if (isLoadingDoc) {
    return (
      <div className="flex h-full items-center justify-center bg-[#09090f]">
        <Loader2 className="animate-spin text-purple-400" size={44} />
      </div>
    );
  }

  return (
    <div className="flex h-full w-full bg-[#09090f] font-sans text-slate-100 overflow-hidden">
      
      {/* --- WORKSPACE SIDEBAR --- */}
      <div className="w-64 bg-[#0d0c18]/95 backdrop-blur-2xl border-r border-white/[0.08] flex flex-col shrink-0">
        <div className="p-4 border-b border-white/[0.08]">
          <button 
            onClick={() => navigate('/library')} 
            className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-purple-300 transition-colors mb-3 cursor-pointer"
          >
            <ChevronLeft size={15}/> Back to Library
          </button>
          
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/25 text-purple-400 flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div className="overflow-hidden">
              <h2 className="font-bold text-white text-xs truncate leading-tight">{documentData?.name}</h2>
              <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 uppercase mt-1 inline-block">
                RAG Indexed
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === tab.id 
                  ? 'bg-purple-600/15 text-purple-200 border border-purple-500/30 shadow-[0_0_15px_rgba(139,92,246,0.15)]' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <tab.icon size={16} /> 
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* --- MAIN CONTENT AREA (SPLIT SCREEN) --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT PANE: PDF VIEWER */}
        <div className="hidden md:flex w-1/2 lg:w-[58%] border-r border-white/[0.08] bg-[#0c0c16] flex-col h-full relative z-10">
          <PDFErrorBoundary>
            {pdfUrl ? (
              <iframe 
                src={`${pdfUrl}#toolbar=0`} 
                className="w-full h-full border-none bg-[#0c0c16]" 
                title="PDF Viewer" 
              />
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500 text-xs font-medium flex-col gap-2">
                <Loader2 className="animate-spin text-purple-400" size={28} />
                <span>Loading PDF Viewer...</span>
              </div>
            )}
          </PDFErrorBoundary>
        </div>

        {/* RIGHT PANE: INTERACTIVE TOOLS */}
        <div className="w-full md:w-1/2 lg:w-[42%] bg-[#09090f] relative overflow-hidden flex flex-col">
          <AnimatePresence mode="wait">
            
            {/* AI CHAT TAB */}
            {activeTab === 'chat' && (
              <motion.div key="chat" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col h-full w-full">
                <div className="flex-1 overflow-y-auto p-4 md:p-6 scrollbar-hide">
                  <div className="w-full pb-6">
                    {chatMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center mt-16 text-center px-4">
                        <div className="w-14 h-14 bg-purple-500/15 border border-purple-500/30 rounded-2xl flex items-center justify-center text-purple-400 mb-4 shadow-[0_0_20px_rgba(139,92,246,0.2)]">
                          <MessageSquare size={26}/>
                        </div>
                        <h2 className="text-lg font-bold text-white mb-1">Chat with this Document</h2>
                        <p className="text-xs text-slate-400 max-w-xs font-normal leading-relaxed">
                          Ask any question, extract key takeaways, or request step-by-step solutions based strictly on this PDF.
                        </p>
                      </div>
                    ) : (
                      chatMessages.map(msg => <ChatMessage key={msg.id} msg={msg} />)
                    )}
                    
                    {isChatLoading && !chatMessages.find(m => m.content === "Analyzing PDF...") && (
                      <div className="flex justify-start mb-6">
                        <div className="glass-card px-4 py-3 rounded-2xl h-10 flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce"/>
                          <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce delay-150"/>
                          <div className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce delay-300"/>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} className="h-4" />
                  </div>
                </div>

                <div className="p-3 bg-[#09090f]/90 backdrop-blur-md border-t border-white/[0.08] shrink-0">
                  <div className="w-full flex gap-2">
                    <input 
                      type="text" 
                      value={chatInput} 
                      onChange={e => setChatInput(e.target.value)} 
                      onKeyDown={e => { if (e.key === 'Enter') handleSendChat(); }} 
                      placeholder="Ask about this document..." 
                      className="input-field py-2 px-3 text-xs flex-1" 
                    />
                    <button 
                      onClick={handleSendChat} 
                      disabled={!chatInput.trim() || isChatLoading} 
                      className="btn-primary py-2 px-4 text-xs disabled:opacity-40"
                    >
                      <Send size={15}/>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* NOTES TAB */}
            {activeTab === 'notes' && (
              <motion.div key="notes" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col h-full w-full p-6">
                <div className="flex items-center justify-between mb-5">
                   <h2 className="text-base font-bold flex items-center gap-2 text-white font-display">
                     <Edit3 className="text-purple-400" size={18}/> Document Notes
                   </h2>
                </div>
                <div className="flex-1 glass-card border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center p-6 text-slate-500">
                  <Edit3 size={28} className="mb-2 text-purple-400 opacity-60" />
                  <p className="font-semibold text-xs text-slate-300">Live Study Scratchpad</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Jot down quick thoughts while reading.</p>
                </div>
              </motion.div>
            )}

            {/* HIGHLIGHTS TAB */}
            {activeTab === 'highlights' && (
              <motion.div key="highlights" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col h-full w-full p-6">
                <h2 className="text-base font-bold flex items-center gap-2 mb-5 text-white font-display">
                  <Highlighter className="text-purple-400" size={18}/> Highlights
                </h2>
                <div className="flex-1 glass-card border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center p-6 text-slate-500">
                  <Highlighter size={28} className="mb-2 text-purple-400 opacity-60" />
                  <p className="font-semibold text-xs text-slate-300">No highlights yet</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Select and bookmark passages directly from the viewer.</p>
                </div>
              </motion.div>
            )}

            {/* BOOKMARKS TAB */}
            {activeTab === 'bookmarks' && (
              <motion.div key="bookmarks" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col h-full w-full p-6">
                <h2 className="text-base font-bold flex items-center gap-2 mb-5 text-white font-display">
                  <Bookmark className="text-purple-400" size={18}/> Bookmarks
                </h2>
                <div className="flex-1 glass-card border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center text-center p-6 text-slate-500">
                  <Bookmark size={28} className="mb-2 text-purple-400 opacity-60" />
                  <p className="font-semibold text-xs text-slate-300">No bookmarks</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Bookmark key pages for rapid revision.</p>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
