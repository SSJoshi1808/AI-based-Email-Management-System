import React, { useState, useRef } from "react";
import axios from "axios";
import {
  Wand2, X, Mic, Loader, Send, ChevronRight,
  Sparkles, CheckCircle2, AlertCircle, FileText,
  RefreshCw, TrendingUp
} from "lucide-react";
import { supabase } from "../config/supabase";

const SmartEmailGeneratorView = ({ email, onClose, onInsertDraft }) => {
  // Input State
  const [purpose, setPurpose] = useState("Reply to inquiry");
  const [recipientName, setRecipientName] = useState("");
  const [tone, setTone] = useState("Professional yet approachable");
  const [language, setLanguage] = useState("English");
  const [keyPoints, setKeyPoints] = useState("");
  const [isRecording, setIsRecording] = useState(false);

  // Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  // Output State
  const [drafts, setDrafts] = useState(null); // { formal: {subject, body}, friendly: ..., concise: ..., subjectSuggestions: [] }
  const [activeTab, setActiveTab] = useState("formal"); // formal, friendly, concise
  const [isDraftRecording, setIsDraftRecording] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  const recognitionRef = useRef(null);
  const draftRecognitionRef = useRef(null);

  const getTextFromHtml = (html) => {
    if (!html) return "";
    const tempDiv = document.createElement("div");
    let cleanHtml = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");
    cleanHtml = cleanHtml.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "");
    tempDiv.innerHTML = cleanHtml;
    const text = tempDiv.textContent || tempDiv.innerText || "";
    return text.replace(/\n\s*\n/g, "\n").trim();
  };

  const startVoiceInput = () => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      alert("Your browser does not support Voice Input. Please use Google Chrome.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = false;

    recognitionRef.current.onstart = () => {
      setIsRecording(true);
    };

    recognitionRef.current.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setKeyPoints((prev) => prev ? prev + " " + transcript : transcript);
    };

    recognitionRef.current.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      setIsRecording(false);
    };

    recognitionRef.current.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current.start();
  };

  const stopVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const startDraftVoiceInput = () => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      alert("Your browser does not support Voice Input. Please use Google Chrome.");
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    draftRecognitionRef.current = new SpeechRecognition();
    draftRecognitionRef.current.continuous = false;
    draftRecognitionRef.current.interimResults = false;

    draftRecognitionRef.current.onstart = () => {
      setIsDraftRecording(true);
    };

    draftRecognitionRef.current.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setDrafts(prev => ({
        ...prev,
        [activeTab]: {
          ...prev[activeTab],
          body: prev[activeTab].body ? prev[activeTab].body + " " + transcript : transcript
        }
      }));
    };

    draftRecognitionRef.current.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      setIsDraftRecording(false);
    };

    draftRecognitionRef.current.onend = () => {
      setIsDraftRecording(false);
    };

    draftRecognitionRef.current.start();
  };

  const stopDraftVoiceInput = () => {
    if (draftRecognitionRef.current) {
      draftRecognitionRef.current.stop();
    }
  };

  const handleGenerate = async () => {
    if (!purpose.trim() && !keyPoints.trim()) {
      setError("Please provide either a purpose or key points.");
      return;
    }

    setIsGenerating(true);
    setError("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || localStorage.getItem("supabase_access_token");

      const originalEmail = email ? (getTextFromHtml(email.body) || email.snippet) : "";

      const response = await axios.post(
        "http://localhost:5000/api/generate_email/generate",
        { purpose, recipientName, tone, keyPoints, originalEmail: originalEmail.substring(0, 1500) },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );

      setDrafts(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to generate drafts. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLanguageChange = async (e) => {
    const newLang = e.target.value;
    setLanguage(newLang);
    if (!drafts || !drafts[activeTab]) return;
    if (newLang === "English") return;

    setIsTranslating(true);
    setError("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || localStorage.getItem("supabase_access_token");

      const bodyRes = await axios.post(
        "http://localhost:5000/api/translate_email/translate-email",
        { emailText: drafts[activeTab].body, language: newLang },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );

      const subjectRes = await axios.post(
        "http://localhost:5000/api/translate_email/translate-email",
        { emailText: drafts[activeTab].subject, language: newLang },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );

      setDrafts(prev => ({
        ...prev,
        [activeTab]: {
          ...prev[activeTab],
          body: bodyRes.data.translatedText,
          subject: subjectRes.data.translatedText
        }
      }));
    } catch (err) {
      setError("Failed to translate email. Please try again.");
    } finally {
      setIsTranslating(false);
    }
  };

  const handleDraftChange = (field, value) => {
    setDrafts(prev => ({
      ...prev,
      [activeTab]: {
        ...prev[activeTab],
        [field]: value
      }
    }));
  };

  const handleInsert = () => {
    if (drafts && drafts[activeTab]) {
      onInsertDraft(drafts[activeTab].subject, drafts[activeTab].body);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white overflow-hidden shadow-xl border-l border-indigo-100">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-indigo-100 bg-gradient-to-r from-indigo-50 to-purple-50 shrink-0">
        <div className="flex items-center gap-2 text-indigo-900 font-bold">
          <Wand2 size={20} className="text-indigo-600" />
          <span>Smart Email Generator</span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-white rounded-lg transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 font-sans">
        {/* Input Form Section */}
        {!drafts ? (
          <div className="max-w-xl mx-auto space-y-6">
            <div className="text-center mb-8">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 mb-4">
                <Sparkles size={32} />
              </div>
              <h2 className="text-xl font-bold text-gray-800">What should this email be about?</h2>
              <p className="text-sm text-gray-500 mt-2">Let AI craft the perfect response or outreach.</p>
            </div>

            <div className="space-y-4 bg-gray-50/50 p-6 rounded-2xl border border-gray-100">
              <div>
                <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">Purpose</label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="e.g. Follow up on meeting, Requesting an update"
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">Recipient Name</label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">Target Tone</label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                  >
                    <option value="Professional yet approachable">Professional</option>
                    <option value="Friendly and casual">Friendly</option>
                    <option value="Concise and direct">Direct</option>
                    <option value="Persuasive and confident">Persuasive</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wider">Key Points / Bullet Points</label>
                  <button
                    onClick={isRecording ? stopVoiceInput : startVoiceInput}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${isRecording ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                      }`}
                  >
                    <Mic size={14} />
                    {isRecording ? "Recording..." : "Voice Input"}
                  </button>
                </div>
                <textarea
                  value={keyPoints}
                  onChange={(e) => setKeyPoints(e.target.value)}
                  placeholder="- Mention the attachment&#10;- Ask for a call next week&#10;- Thank them for their time"
                  className="w-full h-32 resize-none rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100 flex items-start gap-2">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:from-indigo-700 hover:to-purple-700 transition-all disabled:opacity-70"
              >
                {isGenerating ? (
                  <Loader size={18} className="animate-spin" />
                ) : (
                  <Wand2 size={18} />
                )}
                {isGenerating ? "Generating Magic..." : "Generate Drafts"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-full">
            {/* Tabs */}
            <div className="flex p-1 bg-gray-100 rounded-xl mb-6">
              {['formal', 'friendly', 'concise'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg capitalize transition-all ${activeTab === tab
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Editor Area */}
            <div className="flex-1 flex flex-col space-y-4">
              <input
                value={drafts[activeTab]?.subject || ""}
                onChange={(e) => handleDraftChange("subject", e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-gray-800 shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                placeholder="Subject line"
              />

              <div className="relative flex-1 min-h-[250px] flex flex-col">
                <div className="absolute top-3 right-3 z-20">
                  <button
                    onClick={isDraftRecording ? stopDraftVoiceInput : startDraftVoiceInput}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors shadow-sm ${isDraftRecording ? 'bg-red-100 text-red-600 animate-pulse border border-red-200' : 'bg-white text-indigo-600 border border-gray-200 hover:bg-indigo-50'
                      }`}
                  >
                    <Mic size={14} />
                    {isDraftRecording ? "Recording..." : "Dictate"}
                  </button>
                </div>
                <textarea
                  value={drafts[activeTab]?.body || ""}
                  onChange={(e) => handleDraftChange("body", e.target.value)}
                  className="absolute inset-0 w-full h-full resize-none rounded-xl border border-gray-200 bg-white pt-12 pb-5 px-5 text-[0.95rem] leading-relaxed text-gray-700 shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                />
                {(isGenerating || isTranslating) && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[1px] rounded-xl z-30">
                    <Loader size={32} className="text-indigo-600 animate-spin" />
                  </div>
                )}
              </div>
            </div>

            {/* Toolbar */}
            <div className="mt-4 flex flex-wrap gap-4 items-center justify-between">
              <div className="flex gap-2">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || isTranslating}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <RefreshCw size={14} />
                  Regenerate All
                </button>
              </div>
              <div className="flex items-center gap-2">
                 <label className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Translate To:</label>
                 <select
                    value={language}
                    onChange={handleLanguageChange}
                    disabled={isTranslating}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all outline-none disabled:opacity-50 cursor-pointer"
                  >
                    <option value="English">English</option>
                    <option value="Spanish">Spanish</option>
                    <option value="French">French</option>
                    <option value="German">German</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Japanese">Japanese</option>
                    <option value="Chinese">Chinese</option>
                  </select>
              </div>
            </div>

            {/* Subjects */}
            <div className="mt-8">
              {/* Subject Suggestions */}
              {drafts.subjectSuggestions && drafts.subjectSuggestions.length > 0 && (
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-purple-800 mb-3 flex items-center gap-1.5">
                    <FileText size={14} /> Subject Ideas
                  </h4>
                  <ul className="space-y-2">
                    {drafts.subjectSuggestions.map((subj, idx) => (
                      <li
                        key={idx}
                        className="text-sm text-gray-700 bg-white/60 px-3 py-2 rounded-lg border border-purple-100/50 cursor-pointer hover:bg-white hover:shadow-sm transition-all"
                        onClick={() => handleDraftChange("subject", subj)}
                      >
                        {subj}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Main Action */}
            <div className="mt-8 pt-6 border-t border-gray-100">
              <button
                onClick={handleInsert}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-0.5 transition-all"
              >
                <Send size={18} />
                Insert into Compose
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SmartEmailGeneratorView;
