import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState({
    user: true,
    conversations: false,
    messages: false,
    documents: false,
    memories: false,
  });

  // 1. Initialize user profile on mount if token exists
  const initUser = useCallback(async () => {
    setLoading((prev) => ({ ...prev, user: true }));
    try {
      const token = api.getToken();
      if (token) {
        const data = await api.getCurrentUser();
        setUser(data);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
      api.clearToken();
      setUser(null);
    } finally {
      setLoading((prev) => ({ ...prev, user: false }));
    }
  }, []);

  const loginUser = async (email, password) => {
    const data = await api.loginUser(email, password);
    api.setToken(data.token);
    setUser(data);
  };

  const registerUser = async (name, email, password) => {
    const data = await api.registerUser(name, email, password);
    api.setToken(data.token);
    setUser(data);
  };

  const logoutUser = () => {
    api.clearToken();
    setUser(null);
    setCurrentConversationId(null);
    setCurrentConversation(null);
    setMessages([]);
  };

  // Update preferences
  const updatePreferences = async (newPrefs) => {
    try {
      const data = await api.updatePreferences(newPrefs);
      setUser(data);
      return data;
    } catch (error) {
      console.error('Failed to update preferences:', error);
      throw error;
    }
  };

  // 2. Load conversations
  const loadConversations = useCallback(async (search = '') => {
    setLoading((prev) => ({ ...prev, conversations: true }));
    try {
      const data = await api.getConversations(search);
      setConversations(data);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading((prev) => ({ ...prev, conversations: false }));
    }
  }, []);

  // Load conversation detail messages
  const loadConversationDetails = useCallback(async (id) => {
    if (!id) return;
    setLoading((prev) => ({ ...prev, messages: true }));
    try {
      const data = await api.getConversationDetails(id);
      setCurrentConversation(data.conversation);
      setMessages(data.messages);
    } catch (error) {
      console.error('Failed to load conversation details:', error);
    } finally {
      setLoading((prev) => ({ ...prev, messages: false }));
    }
  }, []);

  // Create new conversation
  const createNewConversation = async (title = 'New Conversation') => {
    try {
      const newConv = await api.createConversation(title);
      setConversations((prev) => [newConv, ...prev]);
      setCurrentConversationId(newConv.conversation_id);
      setCurrentConversation(newConv);
      setMessages([]);
      return newConv;
    } catch (error) {
      console.error('Failed to create conversation:', error);
      throw error;
    }
  };

  // Update title or pin state
  const updateConversationMeta = async (id, fields) => {
    try {
      const updated = await api.updateConversation(id, fields);
      setConversations((prev) =>
        prev.map((c) => (c.conversation_id === id ? updated : c))
      );
      if (currentConversationId === id) {
        setCurrentConversation(updated);
      }
    } catch (error) {
      console.error('Failed to update conversation:', error);
    }
  };

  // Delete conversation
  const deleteConversation = async (id) => {
    try {
      await api.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.conversation_id !== id));
      if (currentConversationId === id) {
        setCurrentConversationId(null);
        setCurrentConversation(null);
        setMessages([]);
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  // 3. Load documents
  const loadDocuments = useCallback(async () => {
    setLoading((prev) => ({ ...prev, documents: true }));
    try {
      const data = await api.getDocuments();
      setDocuments(data);
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setLoading((prev) => ({ ...prev, documents: false }));
    }
  }, []);

  // Upload document
  const uploadDoc = async (file) => {
    try {
      const newDoc = await api.uploadDocument(file);
      setDocuments((prev) => [newDoc, ...prev]);
      return newDoc;
    } catch (error) {
      console.error('Failed to upload document:', error);
      throw error;
    }
  };

  // Delete document
  const deleteDoc = async (id) => {
    try {
      await api.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.document_id !== id));
    } catch (error) {
      console.error('Failed to delete document:', error);
      throw error;
    }
  };

  // 4. Load memories
  const loadMemories = useCallback(async () => {
    setLoading((prev) => ({ ...prev, memories: true }));
    try {
      const data = await api.getMemories();
      setMemories(data);
    } catch (error) {
      console.error('Failed to load memories:', error);
    } finally {
      setLoading((prev) => ({ ...prev, memories: false }));
    }
  }, []);

  // Add memory manually
  const addMemory = async (text, category) => {
    try {
      const newMem = await api.addMemory(text, category);
      setMemories((prev) => [newMem, ...prev]);
      return newMem;
    } catch (error) {
      console.error('Failed to add memory:', error);
      throw error;
    }
  };

  // Delete memory
  const deleteMemory = async (id) => {
    try {
      await api.deleteMemory(id);
      setMemories((prev) => prev.filter((m) => m.memory_id !== id));
    } catch (error) {
      console.error('Failed to delete memory:', error);
    }
  };

  // Clear all memories
  const clearMemories = async () => {
    try {
      await api.clearAllMemories();
      setMemories([]);
    } catch (error) {
      console.error('Failed to clear memories:', error);
    }
  };

  // Sync conversation detail changes
  useEffect(() => {
    if (currentConversationId) {
      loadConversationDetails(currentConversationId);
    } else {
      setCurrentConversation(null);
      setMessages([]);
    }
  }, [currentConversationId, loadConversationDetails]);

  // Load initial user state
  useEffect(() => {
    initUser();
  }, [initUser]);

  // Load data only when a user is authenticated
  useEffect(() => {
    if (user) {
      loadConversations();
      loadDocuments();
      loadMemories();
    } else {
      setConversations([]);
      setDocuments([]);
      setMemories([]);
    }
  }, [user, loadConversations, loadDocuments, loadMemories]);

  return (
    <AppContext.Provider
      value={{
        user,
        conversations,
        currentConversationId,
        currentConversation,
        messages,
        documents,
        memories,
        loading,
        setCurrentConversationId,
        updatePreferences,
        loginUser,
        registerUser,
        logoutUser,
        loadConversations,
        createNewConversation,
        updateConversationMeta,
        deleteConversation,
        loadDocuments,
        uploadDoc,
        deleteDoc,
        loadMemories,
        addMemory,
        deleteMemory,
        clearMemories,
        refreshMessages: (id) => loadConversationDetails(id || currentConversationId),
        appendLocalMessage: (msg) => setMessages((prev) => [
          ...prev, 
          { 
            message_id: msg.message_id || `temp-msg-${Date.now()}`, 
            created_at: new Date(), 
            ...msg 
          }
        ]),
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
