import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, Search, Pin, Trash2, Send, Mic, MicOff, Volume2, VolumeX, Paperclip, 
  ChevronRight, ChevronLeft, Sparkles, BookOpen, Clock, FileText, Brain, 
  HelpCircle, Eye, RefreshCw, X, CheckCircle, AlertTriangle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import api from '../services/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';


export const Workspace = () => {
  const location = useLocation();
  const {
    conversations,
    currentConversationId,
    currentConversation,
    messages,
    documents,
    memories,
    loading,
    setCurrentConversationId,
    createNewConversation,
    updateConversationMeta,
    deleteConversation,
    uploadDoc,
    refreshMessages,
    loadConversations,
    appendLocalMessage,
  } = useApp();

  // Local UI States
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(null); // stores messageId of text being read
  
  // Attachments & Uploads
  const [attachments, setAttachments] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Streaming States
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState(null);
  const [activeTools, setActiveTools] = useState([]); // tracks running tools: [{ name, query, status }]

  // Refs for auto-scroll and input focus
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  // Pre-fill prompt from Landing page CTA
  useEffect(() => {
    if (location.state && location.state.prefilledPrompt) {
      setInputText(location.state.prefilledPrompt);
      // Clear location state so it doesn't trigger on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  // Set up Web Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInputText((prev) => (prev ? prev + ' ' + transcript : transcript));
        setIsListening(false);
      };

      rec.onerror = () => {
        setIsListening(false);
        setErrorMsg('Voice input failed. Please check microphone permissions.');
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Auto Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage, activeTools]);

  // Trigger browser Speech Synthesis (TTS)
  const toggleSpeech = (msgId, text) => {
    if (isSpeaking === msgId) {
      synthRef.current.cancel();
      setIsSpeaking(null);
    } else {
      synthRef.current.cancel();
      const cleanText = text.replace(/[*#`_\-]/g, ''); // strip markdown syntax
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.onend = () => {
        setIsSpeaking(null);
      };
      utterance.onerror = () => {
        setIsSpeaking(null);
      };
      setIsSpeaking(msgId);
      synthRef.current.speak(utterance);
    }
  };

  // Toggle Microphone
  const toggleListening = () => {
    if (!recognitionRef.current) {
      setErrorMsg('Web Speech API is not supported in this browser.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  // Safe file upload handler
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const allowed = ['pdf', 'docx', 'txt', 'png', 'jpg', 'jpeg', 'webp'];
    const ext = file.name.split('.').pop().toLowerCase();
    if (!allowed.includes(ext)) {
      setErrorMsg(`Unsupported file type. Allowed: ${allowed.join(', ')}`);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('File exceeds 10MB size limit.');
      return;
    }

    setUploadingFile(true);
    setErrorMsg(null);
    try {
      const isImage = file.type.startsWith('image/');
      const preview_url = isImage ? URL.createObjectURL(file) : null;
      
      const doc = await uploadDoc(file);
      setAttachments((prev) => [
        ...prev,
        {
          document_id: doc.document_id,
          filename: doc.filename,
          file_type: doc.file_type,
          preview_url: preview_url,
        },
      ]);
    } catch (err) {
      setErrorMsg('File upload failed. Ensure the server is online.');
    } finally {
      setUploadingFile(false);
    }
  };

  // Intercept paste events for images/screenshots
  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          handleFileUpload({ target: { files: [file] } });
          break; // Only handle the first file pasted
        }
      }
    }
  };

  const removeAttachment = (docId) => {
    setAttachments((prev) => prev.filter((a) => a.document_id !== docId));
  };

  // Quick Action triggers
  const handleQuickAction = (actionType) => {
    if (actionType === 'upload') {
      fileInputRef.current?.click();
      return;
    }
    const prompts = {
      explain: 'Explain this topic in simple terms with examples: ',
      research: 'Research this topic online and summarize the latest updates with citations: ',
      plan: 'Build a detailed, structured 7-day study roadmap for: ',
      write: 'Write a professional email/letter regarding: ',
      analyze: 'Scan and extract the main points, skills, and takeaways from my documents about: ',
      study: 'Quiz me on: ',
      career: 'Give me resume feedback and typical interview questions for a career as a: ',
    };
    setInputText(prompts[actionType] || '');
  };

  // Main Chat Send Handler
  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputText.trim() && attachments.length === 0) return;
    if (isStreaming) return;

    let convId = currentConversationId;
    // Create conversation on the fly if none is selected
    if (!convId) {
      const newConv = await createNewConversation(inputText.substring(0, 25));
      convId = newConv.conversation_id;
    }

    const currentText = inputText;
    const currentAttachments = [...attachments];

    // Reset inputs
    setInputText('');
    setAttachments([]);
    setErrorMsg(null);

    // Instantly append user's message locally in the UI thread
    appendLocalMessage({ role: 'user', content: currentText, attachments: currentAttachments });

    // Initialize streaming structures
    setIsStreaming(true);
    setStreamingMessage({
      message_id: 'temp-streaming',
      role: 'assistant',
      content: '',
      tool_calls: [],
      created_at: new Date(),
    });
    setActiveTools([]);



    try {
      const response = await fetch(api.getStreamUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${api.getToken()}`,
          'Bypass-Tunnel-Reminder': 'true'
        },
        body: JSON.stringify({
          conversation_id: convId,
          content: currentText,
          attachments: currentAttachments,
        }),
      });

      if (!response.ok) {
        throw new Error(`API returned status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // save incomplete line

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.substring(6).trim();
            if (!dataStr) continue;

            const event = JSON.parse(dataStr);
            if (event.type === 'tool_start') {
              setActiveTools((prev) => [
                ...prev,
                { name: event.tool_name, query: event.query, status: 'running' },
              ]);
            } else if (event.type === 'tool_end') {
              setActiveTools((prev) =>
                prev.map((t) =>
                  t.name === event.tool_name
                    ? { ...t, status: 'completed', result: event.result }
                    : t
                )
              );
            } else if (event.type === 'text') {
              setStreamingMessage((prev) => ({
                ...prev,
                content: prev.content + event.chunk,
              }));
            } else if (event.type === 'done') {
              // Complete message is parsed, refresh messages list
              setStreamingMessage(null);
              setIsStreaming(false);
              setActiveTools([]);
              await refreshMessages(convId);
              await loadConversations();
            } else if (event.type === 'error') {
              setErrorMsg(event.error);
              setIsStreaming(false);
              setActiveTools([]);
            }
          }
        }
      }
    } catch (err) {
      console.error('Streaming error:', err);
      setErrorMsg('Failed to process stream response. Please ensure backend is active.');
      setIsStreaming(false);
      setStreamingMessage(null);
      setActiveTools([]);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Filter conversations based on query search
  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex h-full w-full relative overflow-hidden">
      {/* 1. LEFT PANEL: Conversations Sidebar */}
      <AnimatePresence initial={false}>
        {isSidebarOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 25 }}
            className="absolute md:relative z-20 h-full bg-dark-panel/60 border-r border-dark-border flex flex-col justify-between shrink-0 shadow-2xl md:shadow-none glass-panel"
          >
            {/* Header + Search */}
            <div className="p-4 border-b border-dark-border space-y-3 relative overflow-hidden">
              <div className="mb-2" />              <button
                onClick={() => createNewConversation()}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-lg shadow-indigo-600/10 active:scale-[0.98] transition-all text-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                New Chat
              </button>

              <div className="relative">
                <Search className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search chats..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-dark-bg border border-dark-border rounded-lg text-xs text-gray-300 focus:outline-none focus:border-indigo-500/50 transition-colors"
                />
              </div>
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredConversations.length === 0 ? (
                <div className="text-center text-xs text-gray-500 mt-8">No chats found</div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = conv.conversation_id === currentConversationId;
                  return (
                    <div
                      key={conv.conversation_id}
                      className={`group relative flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all border border-transparent ${
                        isSelected
                          ? 'bg-indigo-600/10 border-indigo-500/10 text-white'
                          : 'hover:bg-gray-800/40 text-gray-400 hover:text-gray-200'
                      }`}
                      onClick={() => setCurrentConversationId(conv.conversation_id)}
                    >
                      <div className="flex items-center gap-2 min-w-0 pr-10">
                        <Sparkles className={`w-4 h-4 flex-shrink-0 ${isSelected ? 'text-indigo-400' : 'text-gray-500'}`} />
                        <span className="text-xs font-medium truncate">{conv.title}</span>
                      </div>
                      
                      {/* Pinned & Delete Actions */}
                      <div className="absolute right-2 top-2.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            updateConversationMeta(conv.conversation_id, { pinned: !conv.pinned });
                          }}
                          className={`p-1 hover:bg-gray-700/60 rounded text-gray-500 hover:text-gray-300 ${conv.pinned ? 'text-indigo-400' : ''}`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteConversation(conv.conversation_id);
                          }}
                          className="p-1 hover:bg-red-500/15 rounded text-gray-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle Left Sidebar Trigger */}
      <button
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="absolute left-0 top-1/2 transform -translate-y-1/2 z-20 w-5 h-12 rounded-r-lg border-y border-r border-dark-border bg-dark-panel hover:bg-gray-800 flex items-center justify-center text-gray-400 hover:text-white"
      >
        {isSidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>

      {/* 2. CENTER PANEL: Main Conversation Workspace */}
      <div className="flex-1 flex flex-col relative bg-dark-bg">
        {/* Workspace Toolbar Header */}
        <header className="h-16 border-b border-dark-border flex items-center justify-between px-6 shrink-0 bg-dark-panel/40">
          <div className="flex items-center gap-3">
            <h2 className="font-heading font-bold text-base text-white">
              {currentConversation ? currentConversation.title : 'Assistant Workspace'}
            </h2>
            {currentConversation?.pinned && (
              <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] uppercase font-bold tracking-wider">
                Pinned
              </span>
            )}
          </div>
        </header>

        {/* Message Logs Area */}
        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6">
          {messages.length === 0 && !streamingMessage ? (
            /* Elegant Empty State Dashboard mockup */
            <div className="max-w-2xl mx-auto flex flex-col items-center justify-center h-full text-center space-y-8 mt-12">
              <div>
                <h3 className="text-2xl font-extrabold font-heading text-white">
                  Hi, I'm SupportGenie!
                </h3>
                <p className="text-gray-400 text-sm max-w-sm mx-auto mt-2">
                  What are we working on today? I can plan your studies, search real-time news, analyze PDFs, or solve formulas.
                </p>
              </div>

              {/* Grid of helper buttons */}
              <div className="grid grid-cols-2 gap-3 w-full max-w-lg text-left">
                <button
                  onClick={() => handleQuickAction('explain')}
                  className="p-4 rounded-xl border border-dark-border bg-dark-panel/50 hover:bg-indigo-600/5 hover:border-indigo-500/25 transition-all text-xs font-medium text-gray-300 text-left group cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-indigo-400 mb-2 group-hover:scale-110 transition-transform" />
                  Explain a concept simply
                </button>
                <button
                  onClick={() => handleQuickAction('research')}
                  className="p-4 rounded-xl border border-dark-border bg-dark-panel/50 hover:bg-indigo-600/5 hover:border-indigo-500/25 transition-all text-xs font-medium text-gray-300 text-left group cursor-pointer"
                >
                  <Search className="w-4 h-4 text-indigo-400 mb-2 group-hover:scale-110 transition-transform" />
                  Search real-time facts
                </button>
                <button
                  onClick={() => handleQuickAction('plan')}
                  className="p-4 rounded-xl border border-dark-border bg-dark-panel/50 hover:bg-indigo-600/5 hover:border-indigo-500/25 transition-all text-xs font-medium text-gray-300 text-left group cursor-pointer"
                >
                  <Clock className="w-4 h-4 text-indigo-400 mb-2 group-hover:scale-110 transition-transform" />
                  Make a study roadmap
                </button>
                <button
                  onClick={() => handleQuickAction('career')}
                  className="p-4 rounded-xl border border-dark-border bg-dark-panel/50 hover:bg-indigo-600/5 hover:border-indigo-500/25 transition-all text-xs font-medium text-gray-300 text-left group cursor-pointer"
                >
                  <Brain className="w-4 h-4 text-indigo-400 mb-2 group-hover:scale-110 transition-transform" />
                  Interview preparation support
                </button>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {/* Message loop */}
              {messages.map((msg) => (
                <div
                  key={msg.message_id}
                  className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {/* Assistant Avatar */}
                  {msg.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-dark-panel/50 border border-dark-border overflow-hidden p-1">
                      <img src="/logo.png" alt="SupportGenie" className="w-full h-full object-contain rounded-full" />
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div
                    className={`max-w-2xl px-5 py-3.5 rounded-2xl text-sm leading-relaxed border ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-dark-panel/80 border-dark-border text-gray-200 shadow-md'
                    }`}
                  >
                    {/* Render message attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {msg.attachments.map((att, idx) => (
                          att.preview_url ? (
                             <img key={idx} src={att.preview_url} alt={att.filename} className="w-32 h-32 object-cover rounded-lg border border-dark-border" />
                          ) : (
                            <div
                              key={idx}
                              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-900/60 border border-dark-border text-xs text-indigo-300"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>{att.filename}</span>
                            </div>
                          )
                        ))}
                      </div>
                    )}

                    {/* Tool execution logs removed from permanent message history for a cleaner UI */}

                    {/* Render Text Content */}
                    <div className="markdown-prose font-sans">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                    </div>

                    {/* Speech / Tool options inside Bubble */}
                    {msg.role === 'assistant' && (
                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-dark-border/40 text-xs text-gray-500">
                        <button
                          onClick={() => toggleSpeech(msg.message_id, msg.content)}
                          className="flex items-center gap-1.5 hover:text-indigo-400 transition-colors"
                        >
                          {isSpeaking === msg.message_id ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5" /> Stop Voice
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" /> Read Aloud
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {/* Streaming Content Message */}
              {streamingMessage && (
                <div className="flex gap-4 justify-start">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-dark-panel/50 border border-dark-border overflow-hidden p-1">
                    <img src="/logo.png" alt="SupportGenie" className="w-full h-full object-contain rounded-full" />
                  </div>
                  
                  <div className="max-w-2xl px-5 py-3.5 rounded-2xl text-sm leading-relaxed border bg-dark-panel/80 border-dark-border text-gray-200 shadow-md w-full">
                    {/* Active running tools indicators */}
                    {activeTools.length > 0 && (
                      <div className="space-y-1.5 mb-4 p-3 rounded bg-gray-950/40 border border-indigo-500/10">
                        {activeTools.map((tool, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-xs">
                            <RefreshCw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                            <span className="text-gray-300">
                              Agent Action: <strong className="text-indigo-400">{tool.name}</strong>
                            </span>
                            <span className="text-gray-500 text-[10px] font-mono">
                              ({tool.status === 'running' ? 'executing...' : 'completed'})
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Core Text stream content */}
                    {streamingMessage.content ? (
                      <div className="markdown-prose font-sans">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{streamingMessage.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <span className="text-gray-500 italic flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce delay-100" />
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce delay-200" />
                        SupportGenie is thinking...
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Global Error Banner */}
        {errorMsg && (
          <div className="mx-6 my-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="ml-auto p-0.5 hover:bg-red-500/20 rounded text-red-400">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Workspace Bottom Controls Box */}
        <footer className="p-6 border-t border-dark-border bg-dark-panel/20 shrink-0">
          <div className="max-w-3xl mx-auto space-y-4">
            
            {/* Quick Actions Shortcuts Launcher */}
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => handleQuickAction('explain')}
                className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-xs border border-dark-border transition-colors cursor-pointer"
              >
                + Explain
              </button>
              <button
                onClick={() => handleQuickAction('research')}
                className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-xs border border-dark-border transition-colors cursor-pointer"
              >
                + Research
              </button>
              <button
                onClick={() => handleQuickAction('plan')}
                className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-xs border border-dark-border transition-colors cursor-pointer"
              >
                + Plan
              </button>
              <button
                onClick={() => handleQuickAction('write')}
                className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-xs border border-dark-border transition-colors cursor-pointer"
              >
                + Write
              </button>
              <button
                onClick={() => handleQuickAction('analyze')}
                className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-xs border border-dark-border transition-colors cursor-pointer"
              >
                + Analyze
              </button>
              <button
                onClick={() => handleQuickAction('study')}
                className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-xs border border-dark-border transition-colors cursor-pointer"
              >
                + Quiz Me
              </button>
              <button
                onClick={() => handleQuickAction('upload')}
                className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-xs border border-dark-border transition-colors cursor-pointer flex items-center gap-1"
              >
                <Paperclip className="w-3 h-3" /> Upload
              </button>
            </div>

            {/* Input Bar Area */}
            <div className="relative border border-dark-border rounded-2xl bg-dark-panel flex flex-col p-2.5 focus-within:border-indigo-500/50 transition-colors">
              {/* Display current attached files */}
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {attachments.map((att) => (
                    att.preview_url ? (
                      <div
                        key={att.document_id}
                        className="relative group w-14 h-14 rounded-lg overflow-hidden border border-dark-border shadow-sm flex-shrink-0"
                      >
                        <img src={att.preview_url} alt={att.filename} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button
                            onClick={() => removeAttachment(att.document_id)}
                            className="p-1 bg-gray-800 rounded-full text-white hover:text-red-400 hover:bg-gray-700 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        key={att.document_id}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-gray-900 text-xs border border-dark-border text-indigo-400 font-medium"
                      >
                        <FileText className="w-3 h-3" />
                        <span>{att.filename}</span>
                        <button
                          onClick={() => removeAttachment(att.document_id)}
                          className="ml-1 p-0.5 hover:bg-gray-800 rounded text-gray-400 hover:text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )
                  ))}
                </div>
              )}

              {/* Text Input area */}
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder="Ask SupportGenie anything... (Shift+Enter for new line)"
                className="w-full bg-transparent border-0 focus:ring-0 text-sm text-gray-200 placeholder-gray-500 resize-none min-h-[50px] max-h-[200px] outline-none px-2 py-1 leading-relaxed"
              />

              {/* Action Buttons Row */}
              <div className="flex items-center justify-between border-t border-dark-border/40 pt-2.5 mt-2.5 px-1.5">
                <div className="flex items-center gap-1.5">
                  {/* File Upload Attachment clicker */}
                  <button
                    onClick={() => fileInputRef.current.click()}
                    disabled={uploadingFile}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors border border-transparent hover:border-dark-border cursor-pointer disabled:opacity-40"
                    title="Attach File"
                  >
                    {uploadingFile ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Paperclip className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                    accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp"
                  />

                  {/* Voice mic Input toggler */}
                  <button
                    onClick={toggleListening}
                    className={`p-2 rounded-lg transition-all border border-transparent cursor-pointer hover:border-dark-border ${
                      isListening
                        ? 'bg-red-500/10 text-red-400 border-red-500/20 animate-pulse'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800'
                    }`}
                    title="Voice Input"
                  >
                    {isListening ? <Mic className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Stop / Cancel Stream button */}
                  {isStreaming && (
                    <button
                      onClick={() => setIsStreaming(false)}
                      className="px-3 py-1.5 rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 font-semibold text-xs hover:bg-red-500/20 transition-all cursor-pointer"
                    >
                      Stop Generating
                    </button>
                  )}

                  {/* Send Action */}
                  <button
                    onClick={handleSend}
                    disabled={(!inputText.trim() && attachments.length === 0) || isStreaming}
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg transition-all shadow-md shadow-indigo-600/10 hover:scale-[1.02] cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>

    </div>
  );
};
export default Workspace;
