import React, { useState } from 'react';
import { 
  FileText, Search, Trash2, BookOpen, HelpCircle, ArrowLeft, 
  RefreshCw, MessageSquare, Download, AlertCircle, Sparkles
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import api from '../services/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ParticleField3D from '../components/ParticleField3D';

export const Documents = () => {
  const { documents, deleteDoc, uploadDoc } = useApp();
  
  // Local States
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [summary, setSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [queryAnswer, setQueryAnswer] = useState('');
  const [querying, setQuerying] = useState(false);
  
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  // File size format helper
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const selectedDoc = documents.find((d) => d.document_id === selectedDocId);

  // Fetch document summary
  const handleSummarize = async () => {
    if (!selectedDocId) return;
    setSummarizing(true);
    setSummary('');
    try {
      const res = await api.summarizeDocument(selectedDocId);
      setSummary(res.summary);
    } catch (err) {
      setSummary('Failed to generate summary. Ensure the server is connected.');
    } finally {
      setSummarizing(false);
    }
  };

  // Perform localized Document Q&A
  const handleAsk = async (e) => {
    e?.preventDefault();
    if (!selectedDocId || !queryText.trim()) return;
    setQuerying(true);
    setQueryAnswer('');
    try {
      const res = await api.askDocument(selectedDocId, queryText);
      setQueryAnswer(res.answer);
    } catch (err) {
      setQueryAnswer('Query failed. Ensure the server is online.');
    } finally {
      setQuerying(false);
    }
  };

  const handleQuickAsk = (prompt) => {
    setQueryText(prompt);
    // Let state update, then submit
    setTimeout(() => {
        handleAsk();
    }, 0);
  };


  // Upload handler inside documents vault
  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    try {
      await uploadDoc(file);
    } catch (err) {
      setUploadError('Failed to upload file. Check backend connection.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    if (window.confirm('Are you sure you want to delete this document? This will remove all its vector index chunks.')) {
      try {
        await deleteDoc(docId);
        if (selectedDocId === docId) {
          setSelectedDocId(null);
          setSummary('');
          setQueryAnswer('');
        }
      } catch (err) {
        alert('Failed to delete document.');
      }
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-full w-full bg-dark-bg text-gray-100 overflow-hidden relative">
      <ParticleField3D />
      
      {/* LEFT COLUMN: Documents Index List */}
      <div className={`flex-1 flex flex-col p-4 md:p-6 overflow-y-auto space-y-6 ${selectedDocId ? 'hidden' : 'flex'} relative z-10`}>
        
        {/* Header Toolbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-dark-border pb-4 gap-4">
          <div>
            <h1 className="font-heading font-extrabold text-2xl text-white">
              Document Intelligence Vault
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              Upload notes, resumes, or books. They are indexed as vector embeddings for semantic search.
            </p>
          </div>
          <div className="w-full sm:w-auto">
            <label className="flex sm:inline-flex justify-center w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow cursor-pointer active:scale-95 transition-all whitespace-nowrap">
              {uploading ? 'Processing File...' : 'Upload Document'}
              <input
                type="file"
                onChange={handleUpload}
                disabled={uploading}
                className="hidden"
                accept=".pdf,.docx,.txt,.png,.jpg,.jpeg,.webp"
              />
            </label>
          </div>
        </div>

        {uploadError && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-xs text-red-400 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Documents Table List */}
        <div className="bg-dark-panel border border-dark-border rounded-xl overflow-hidden shadow-lg">
          {documents.length === 0 ? (
            <div className="text-center py-20 text-gray-500 space-y-3">
              <FileText className="w-12 h-12 text-gray-700 mx-auto" />
              <div>No documents uploaded in your vault.</div>
              <p className="text-xs text-gray-600 max-w-xs mx-auto">
                PDFs, DOCX, TXT, or images up to 10MB will show up here once uploaded.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-dark-border bg-gray-950/20 text-xs font-semibold text-gray-400">
                  <th className="p-4">Filename</th>
                  <th className="p-4">Size</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Index Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border text-xs">
                {documents.map((doc) => (
                  <tr
                    key={doc.document_id}
                    onClick={() => {
                      setSelectedDocId(doc.document_id);
                      setSummary('');
                      setQueryAnswer('');
                      setQueryText('');
                    }}
                    className={`hover:bg-gray-800/20 cursor-pointer transition-colors ${
                      selectedDocId === doc.document_id ? 'bg-indigo-600/5' : ''
                    }`}
                  >
                    <td className="p-4 flex items-center gap-3 font-medium text-gray-200">
                      <FileText className="w-4.5 h-4.5 text-indigo-400 flex-shrink-0" />
                      <span className="truncate max-w-[240px]">{doc.filename}</span>
                    </td>
                    <td className="p-4 text-gray-400">{formatBytes(doc.size)}</td>
                    <td className="p-4 text-gray-400">{doc.file_type.split('/').pop().toUpperCase()}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          doc.status === 'completed'
                            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
                            : doc.status === 'failed'
                            ? 'bg-red-500/10 border-red-500/25 text-red-400'
                            : 'bg-amber-500/10 border-amber-500/25 text-amber-400 animate-pulse'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleDelete(doc.document_id)}
                        className="p-1.5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 rounded-lg transition-colors"
                        title="Delete Document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Document Detail / RAG Inspector */}
      {selectedDoc && (
        <div className="flex-1 w-full bg-dark-bg flex flex-col shrink-0 absolute md:relative inset-0 z-20 md:z-auto">
          {/* Detail Header */}
          <div className="p-4 md:p-6 border-b border-dark-border flex items-center justify-between">
            <div className="min-w-0 pr-4">
              <h2 className="font-heading font-bold text-lg text-white truncate">
                {selectedDoc.filename}
              </h2>
              <span className="text-[10px] text-gray-400 font-mono tracking-wider block mt-1">
                ID: {selectedDoc.document_id.substring(0, 18)}...
              </span>
            </div>
            <button
              onClick={() => setSelectedDocId(null)}
              className="px-3 py-1.5 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white flex items-center gap-2 transition-colors border border-transparent hover:border-dark-border"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden md:block text-xs font-semibold">Back to Vault</span>
            </button>
          </div>

          {/* Details Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
            
            {/* Quick Summary overview */}
            {selectedDoc.summary && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  Document Overview
                </h3>
                <p className="text-xs text-gray-300 leading-relaxed bg-gray-950/20 p-3 rounded-lg border border-dark-border italic">
                  "{selectedDoc.summary}"
                </p>
              </div>
            )}

            {/* Summarize button trigger */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  Comprehensive Summary
                </h3>
                <button
                  onClick={handleSummarize}
                  disabled={summarizing || selectedDoc.status !== 'completed'}
                  className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-[11px] font-semibold rounded transition-all flex items-center gap-1 shadow shadow-indigo-600/10 cursor-pointer"
                >
                  {summarizing ? <RefreshCw className="w-3 h-3 animate-spin" /> : <BookOpen className="w-3 h-3" />}
                  Generate Summary
                </button>
              </div>
              
              {summary && (
                <div className="p-4 rounded-xl bg-gray-950/40 border border-dark-border text-xs leading-relaxed text-gray-200 markdown-prose">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
                </div>
              )}
            </div>

            {/* Document Specific Q&A */}
            <div className="space-y-3 border-t border-dark-border/40 pt-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4" />
                Ask SupportGenie About This File
              </h3>
              
              <form onSubmit={handleAsk} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ask a question about this file..."
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  className="flex-1 px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-xs focus:outline-none focus:border-indigo-500/50 text-gray-200"
                />
                <button
                  type="submit"
                  disabled={querying || !queryText.trim()}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {querying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Ask'}
                </button>
              </form>

              <div className="flex gap-2 pt-1">
                <button 
                  onClick={() => handleQuickAsk('Extract all skills, technologies, and core competencies mentioned in this document.')}
                  disabled={querying}
                  className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-[11px] border border-dark-border transition-colors cursor-pointer"
                >
                  [Extract Skills]
                </button>
                <button 
                  onClick={() => handleQuickAsk('Analyze this document and provide the main arguments, weaknesses, and key takeaways.')}
                  disabled={querying}
                  className="px-2.5 py-1 rounded bg-gray-800/80 hover:bg-gray-700/80 text-gray-400 hover:text-indigo-400 text-[11px] border border-dark-border transition-colors cursor-pointer"
                >
                  [Analyze]
                </button>
              </div>

              {queryAnswer && (
                <div className="p-4 rounded-xl bg-indigo-900/10 border border-indigo-500/10 text-xs leading-relaxed text-gray-200 space-y-2">
                  <div className="font-bold text-indigo-400 flex items-center gap-1 text-[10px] uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" /> Grounded Answer
                  </div>
                  <div className="markdown-prose italic">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{queryAnswer}</ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
          </div>

          </div>
        </div>
      )}
    </div>
  );
};
export default Documents;
