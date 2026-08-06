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
  Copy, Check, Highlighter, Bookmark, Edit3, PenTool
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
    setTimeout(() => setCopied(false), 2000);
  }, [msg.content]);

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} group mb-6`}>
      <div className={`max-w-[90%] md:max-w-[85%] flex gap-4 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        <div className="flex-shrink-0 mt-1">
          {isUser ? (
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center border border-blue-200 dark:border-blue-800">
              <User size={16} className="text-blue-600 dark:text-blue-400" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800 flex items-center justify-center">
              <Bot size={16} className="text-indigo-600 dark:text-indigo-400" />
            </div>
          )}
        </div>
        
        <div className="flex flex-col relative max-w-full overflow-hidden">
          <div className={`flex items-center gap-2 mb-1 px-1 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <span className="text-[11px] font-bold text-gray-500 dark:text-slate-400 uppercase tracking-wider">{isUser ? 'You' : 'AI Tutor'}</span>
          </div>

          <div className={`px-5 py-4 relative overflow-hidden ${
            isUser 
              ? 'bg-blue-600 text-white shadow-sm rounded-2xl rounded-tr-sm' 
              : 'bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder text-gray-800 dark:text-slate-100 rounded-2xl rounded-tl-sm shadow-sm'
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
                        <div className="relative group/code rounded-lg overflow-hidden my-4 border border-gray-200 dark:border-darkBorder">
                          <div className="flex items-center justify-between px-3 py-1.5 bg-gray-800 text-gray-300 text-xs font-mono">
                            <span>{match[1]}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(codeString);
                                toast.success("Code copied!");
                              }}
                              className="text-gray-400 hover:text-white transition-colors cursor-pointer"
                            >
                              <Copy size={13} />
                            </button>
                          </div>
                          <SyntaxHighlighter
                            style={tomorrow}
                            language={match[1]}
                            PreTag="div"
                            className="!m-0 !rounded-none !bg-gray-900 text-xs"
                            {...props}
                          >
                            {codeString}
                          </SyntaxHighlighter>
                        </div>
                      );
                    }
                    return (
                      <code className={`${className} bg-gray-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded text-xs font-mono`} {...props}>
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
              <div className="absolute right-2 bottom-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-white/90 dark:bg-darkSurface/90 p-1 rounded-lg border border-gray-200 dark:border-darkBorder shadow-sm">
                <button
                  onClick={handleCopy}
                  className="p-1 text-gray-400 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors rounded cursor-pointer"
                  title="Copy response"
                >
                  {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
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
        <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-gray-50 dark:bg-darkBg">
          <FileText size={48} className="text-gray-300 dark:text-slate-600 mb-3" />
          <p className="font-bold text-gray-700 dark:text-slate-300">Unable to load document viewer</p>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">Please try refreshing the page or downloading the document.</p>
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
    { id: 'chat', label: 'AI Tutor', icon: MessageSquare },
    { id: 'notes', label: 'Notes', icon: Edit3 },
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
        // Fetch Document details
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

        // Fetch PDF Public URL
        if (doc.file_url) {
          if (isMounted) setPdfUrl(doc.file_url);
        } else if (doc.file_path) {
          const { data: urlData } = supabase
            .storage
            .from('documents')
            .getPublicUrl(doc.file_path);
          
          if (isMounted) setPdfUrl(urlData.publicUrl);
        }

        // Fetch or Create Conversation Session for this Document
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
          // Create new conversation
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

          // Fetch messages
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
      // Save User Message
      await supabase.from('messages').insert({
        conversation_id: chatConvId,
        user_id: currentUser.id,
        role: 'user',
        content: userQuery
      });

      // Semantic Search for Relevant Context
      const contextResults = await semanticSearch(userQuery, currentUser.id, 5, documentId);
      let contextString = "";
      if (contextResults && contextResults.length > 0) {
        contextString = contextResults.map(r => `[Page ${r.page_number || '?'}]\n${r.content}`).join("\n\n");
      }

      const controller = new AbortController();
      chatAbortControllerRef.current = controller;

      // Use AI Service (Groq API)
      const apiKey = import.meta.env.VITE_GROQ_API_KEY;
      if (!apiKey) {
        throw new Error("GROQ API Key is missing. Please set VITE_GROQ_API_KEY.");
      }

      const systemPrompt = `You are StudyFlow's expert AI Tutor. The user is actively studying a specific document: "${documentData?.name || 'Document'}".
Answer the user's questions clearly, accurately, and concisely using the provided context when available. Use markdown for formulas and code blocks.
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
      setChatMessages(prev => [...prev, { id: tempBotId, role: "assistant", content: "Thinking...", created_at: new Date().toISOString() }]);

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
         botContent = "I received an empty response. Please try asking your question differently, or check if the document is too large.";
      }

      setChatMessages(prev => prev.map(m => m.id === tempBotId ? { ...m, content: botContent } : m));

      await supabase.from('messages').insert({ conversation_id: chatConvId, user_id: currentUser.id, role: 'assistant', content: botContent });
    } catch (error) {
      if (error.name !== 'AbortError') toast.error("Chat failed");
    } finally {
      setIsChatLoading(false);
    }
  };

  if (isLoadingDoc) {
    return (
      <div className="flex h-[calc(100vh-80px)] items-center justify-center bg-white dark:bg-darkBg">
        <Loader2 className="animate-spin text-blue-500" size={48} />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-80px)] w-full bg-white dark:bg-darkBg font-sans text-gray-900 dark:text-slate-100 overflow-hidden transition-colors duration-200">
      
      {/* --- WORKSPACE SIDEBAR --- */}
      <div className="w-64 bg-gray-50 dark:bg-darkSurface border-r border-gray-200 dark:border-darkBorder flex flex-col shrink-0 transition-all">
        <div className="p-4 border-b border-gray-200 dark:border-darkBorder">
          <button 
            onClick={() => navigate('/library')} 
            className="flex items-center gap-1 text-sm font-bold text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white transition-colors mb-4 cursor-pointer"
          >
            <ChevronLeft size={16}/> Back to Library
          </button>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <FileText size={20} />
            </div>
            <div className="overflow-hidden">
              <h2 className="font-bold text-gray-900 dark:text-slate-100 truncate leading-tight">{documentData?.name}</h2>
              <span className="text-[10px] font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/40 px-2 py-0.5 rounded border border-green-100 dark:border-green-900/60 uppercase mt-1 inline-block">Workspace Ready</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                activeTab === tab.id 
                  ? 'bg-white dark:bg-darkSurfaceHover text-blue-600 dark:text-blue-400 border border-gray-200 dark:border-darkBorder shadow-sm' 
                  : 'text-gray-600 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800 border border-transparent'
              }`}
            >
              <tab.icon size={18} /> {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* --- MAIN CONTENT AREA (SPLIT SCREEN) --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT PANE: PDF VIEWER */}
        <div className="hidden md:flex w-1/2 lg:w-[60%] border-r border-gray-200 dark:border-darkBorder bg-gray-100 dark:bg-slate-900 flex-col h-full relative z-10">
          <PDFErrorBoundary>
            {pdfUrl ? (
              <iframe src={`${pdfUrl}#toolbar=0`} className="w-full h-full border-none shadow-inner bg-gray-100 dark:bg-slate-900" title="PDF Viewer" />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400 dark:text-slate-500 font-medium flex-col gap-2">
                <Loader2 className="animate-spin text-gray-300 dark:text-slate-600" size={32} />
                Loading PDF Viewer...
              </div>
            )}
          </PDFErrorBoundary>
        </div>

        {/* RIGHT PANE: INTERACTIVE TOOLS */}
        <div className="w-full md:w-1/2 lg:w-[40%] bg-white dark:bg-darkSurface relative overflow-hidden flex flex-col">
          <AnimatePresence mode="wait">
            
            {/* AI CHAT TAB */}
            {activeTab === 'chat' && (
              <motion.div key="chat" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col h-full w-full">
                <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-gray-50/50 dark:bg-darkBg/50">
                  <div className="w-full pb-10">
                    {chatMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center mt-20 text-center px-4">
                        <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/60 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4"><MessageSquare size={32}/></div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100 mb-2">Chat with this Document</h2>
                        <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">The AI has read the entire document. Ask any question, and it will answer using exact context from the PDF.</p>
                      </div>
                    ) : (
                      chatMessages.map(msg => <ChatMessage key={msg.id} msg={msg} />)
                    )}
                    {isChatLoading && !chatMessages.find(m => m.content === "Thinking...") && (
                      <div className="flex justify-start mb-6"><div className="bg-white dark:bg-darkSurface border border-gray-200 dark:border-darkBorder px-5 py-4 rounded-2xl h-12 flex items-center gap-1.5"><div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"/><div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-150"/><div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-300"/></div></div>
                    )}
                    <div ref={messagesEndRef} className="h-4" />
                  </div>
                </div>
                <div className="p-4 bg-white dark:bg-darkSurface border-t border-gray-100 dark:border-darkBorder shrink-0 shadow-[0_-10px_20px_rgba(0,0,0,0.02)]">
                  <div className="w-full flex gap-2">
                    <input 
                      type="text" 
                      value={chatInput} 
                      onChange={e => setChatInput(e.target.value)} 
                      onKeyDown={e => { if (e.key === 'Enter') handleSendChat(); }} 
                      placeholder="Ask a question about this document..." 
                      className="flex-1 bg-gray-50 dark:bg-darkBg border border-gray-200 dark:border-darkBorder rounded-xl px-4 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 focus:bg-white dark:focus:bg-darkBg focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/40 outline-none transition-all font-medium text-sm" 
                    />
                    <button 
                      onClick={handleSendChat} 
                      disabled={!chatInput.trim() || isChatLoading} 
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl disabled:opacity-50 transition-colors flex items-center justify-center cursor-pointer"
                    >
                      <Send size={18}/>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* NOTES TAB */}
            {activeTab === 'notes' && (
              <motion.div key="notes" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col h-full w-full">
                <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-darkSurface">
                  <div className="flex items-center justify-between mb-6">
                     <h2 className="text-xl font-bold flex items-center gap-2 text-gray-900 dark:text-slate-100"><Edit3 className="text-blue-600 dark:text-blue-400"/> Document Notes</h2>
                     <button className="text-sm font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 bg-blue-50 dark:bg-blue-950/60 px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"><PenTool size={14}/> Edit</button>
                  </div>
                  <div className="w-full h-[calc(100%-80px)] border-2 border-dashed border-gray-200 dark:border-darkBorder rounded-2xl flex flex-col items-center justify-center text-center p-6 text-gray-400 dark:text-slate-500">
                    <Edit3 size={32} className="mb-3 opacity-50" />
                    <p className="font-semibold text-gray-600 dark:text-slate-300 mb-1">Your scratchpad</p>
                    <p className="text-sm">Jot down quick thoughts while reading.</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* HIGHLIGHTS TAB */}
            {activeTab === 'highlights' && (
              <motion.div key="highlights" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col h-full w-full">
                <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-darkSurface">
                  <h2 className="text-xl font-bold flex items-center gap-2 mb-6 text-gray-900 dark:text-slate-100"><Highlighter className="text-yellow-500"/> Highlights</h2>
                  <div className="w-full border border-gray-100 dark:border-darkBorder rounded-2xl bg-gray-50 dark:bg-darkBg flex flex-col items-center justify-center text-center p-10 text-gray-400 dark:text-slate-500">
                    <Highlighter size={32} className="mb-3 opacity-50 text-yellow-600 dark:text-yellow-400" />
                    <p className="font-semibold text-gray-600 dark:text-slate-300 mb-1">No highlights yet</p>
                    <p className="text-sm">Select text in the PDF to highlight and save it here.</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* BOOKMARKS TAB */}
            {activeTab === 'bookmarks' && (
              <motion.div key="bookmarks" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="flex flex-col h-full w-full">
                <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-darkSurface">
                  <h2 className="text-xl font-bold flex items-center gap-2 mb-6 text-gray-900 dark:text-slate-100"><Bookmark className="text-red-500"/> Bookmarks</h2>
                  <div className="w-full border border-gray-100 dark:border-darkBorder rounded-2xl bg-gray-50 dark:bg-darkBg flex flex-col items-center justify-center text-center p-10 text-gray-400 dark:text-slate-500">
                    <Bookmark size={32} className="mb-3 opacity-50 text-red-500" />
                    <p className="font-semibold text-gray-600 dark:text-slate-300 mb-1">No bookmarks</p>
                    <p className="text-sm">Bookmark important pages for quick reference.</p>
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
