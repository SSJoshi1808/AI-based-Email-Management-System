import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { Loader, X, Languages, ArrowRightLeft, Maximize2, Minimize2, Download } from 'lucide-react';
import { supabase } from '../config/supabase';

const TranslateView = ({ email, onClose }) => {
  const [language, setLanguage] = useState('Hindi'); // default
  const [translatedText, setTranslatedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSwapped, setIsSwapped] = useState(false);
  const lastRequestKeyRef = useRef('');

  const languages = [
    { code: 'hi', name: 'Hindi' },
    { code: 'mr', name: 'Marathi' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'ja', name: 'Japanese' },
    { code: 'zh', name: 'Chinese' },
    { code: 'ru', name: 'Russian' }
  ];

  const getTextFromHtml = (html) => {
    if (!html) return '';
    const tempDiv = document.createElement("div");
    let cleanHtml = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    cleanHtml = cleanHtml.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    tempDiv.innerHTML = cleanHtml;
    const text = tempDiv.textContent || tempDiv.innerText || "";
    return text.replace(/\n\s*\n/g, '\n').trim();
  };

  const pureText = email.body ? getTextFromHtml(email.body) : (email.snippet || '');
  const emailContent = pureText.slice(0, 4000); // Limit to ~4000 characters to prevent token limits

  const handleTranslate = useCallback(async (targetLang) => {
    if (!emailContent) {
      setError('No email content to translate');
      return;
    }

    const requestKey = `${email.id || 'unknown'}::${targetLang}::${emailContent}`;
    if (lastRequestKeyRef.current === requestKey && translatedText) {
      return;
    }
    lastRequestKeyRef.current = requestKey;

    setIsLoading(true);
    setError('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || localStorage.getItem("supabase_access_token");
      const response = await axios.post('http://localhost:5000/api/translate_email/translate-email', {
        emailText: emailContent,
        language: targetLang
      }, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);

      if (response.data && response.data.translatedText) {
        const resultText = response.data.translatedText;
        setTranslatedText(resultText);
      } else {
        throw new Error('Invalid response structure');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to translate email. Please try again.');
      setTranslatedText('');
      lastRequestKeyRef.current = '';
    } finally {
      setIsLoading(false);
    }
  }, [email.id, emailContent, translatedText]);

  useEffect(() => {
    handleTranslate(language);
  }, [handleTranslate, language]);

  const handleLanguageChange = (e) => {
    const selected = e.target.value;
    setLanguage(selected);
  };

  const handleDownload = (type) => {
    const content = type === 'original' ? pureText : translatedText;
    if (!content) return;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}_translation_${email.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`flex flex-col bg-white overflow-hidden transition-all duration-300 ${isFullscreen ? 'fixed inset-4 z-50 rounded-2xl shadow-2xl border border-indigo-200' : 'h-full'}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-indigo-100 bg-indigo-50/50 shrink-0">
        <div className="flex items-center gap-2 text-indigo-900 font-bold">
          <Languages size={20} className="text-indigo-600" />
          <span>Email Translation</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-white rounded-lg transition"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-white rounded-lg transition"
            title="Close Translation Pane"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Main Translation Split View */}
      <div className={`flex-1 flex overflow-hidden relative bg-gray-50 ${isSwapped ? 'flex-col-reverse md:flex-row-reverse' : 'flex-col md:flex-row'}`}>

        {/* Left Side: Original */}
        <div className="flex-1 flex flex-col bg-white md:border-r border-indigo-100/50 m-2 rounded-xl shadow-sm overflow-hidden">
          <div className="p-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between shrink-0">
            <span className="font-semibold text-gray-700 text-sm">Original (Detected)</span>
            <button onClick={() => handleDownload('original')} title="Download Original Text" className="text-gray-400 hover:text-indigo-600 transition-colors"><Download size={16} /></button>
          </div>
          <div className="flex-1 overflow-auto p-5 text-gray-800 font-sans text-sm leading-relaxed overflow-x-auto">
            {email.body ? (
              <div
                className="prose prose-sm max-w-none break-words [&_img]:max-w-full [&_img]:h-auto"
                dangerouslySetInnerHTML={{ __html: email.body }}
              />
            ) : (
              <div className="whitespace-pre-wrap break-words">{email.snippet?.replace(/&#39;/g, "'").replace(/&quot;/g, '"')}</div>
            )}
          </div>
        </div>

        {/* Center Divider indicator (desktop only) */}
        <div className="hidden md:flex items-center justify-center -mx-4 z-10 text-indigo-300">
          <button onClick={() => setIsSwapped(!isSwapped)} className="bg-white p-2 text-indigo-500 hover:text-indigo-700 rounded-full shadow-sm border border-indigo-100 hover:scale-105 transition-transform cursor-pointer">
            <ArrowRightLeft size={16} />
          </button>
        </div>

        {/* Right Side: Translated */}
        <div className="flex-1 flex flex-col bg-white m-2 rounded-xl shadow-sm overflow-hidden relative">
          <div className="p-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between shrink-0 gap-2">
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={handleLanguageChange}
                className="px-3 py-1.5 bg-white border border-indigo-200 rounded-lg text-sm text-indigo-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                disabled={isLoading}
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.name}>
                    {lang.name}
                  </option>
                ))}
              </select>
              {isLoading && <Loader size={16} className="animate-spin text-indigo-500" />}
            </div>
            <button onClick={() => handleDownload('translated')} title="Download Translated Text" className="text-gray-400 hover:text-indigo-600 transition-colors"><Download size={16} /></button>
          </div>

          <div className="flex-1 overflow-auto p-5 relative font-sans text-sm leading-relaxed overflow-x-auto">
            {error ? (
              <div className="text-red-500 p-4 bg-red-50 rounded-lg border border-red-100">{error}</div>
            ) : translatedText ? (
              <div className="whitespace-pre-wrap text-gray-800 break-words">{translatedText}</div>
            ) : isLoading ? (
              <div className="flex flex-col items-center justify-center h-full text-indigo-300 gap-3">
                <Loader size={32} className="animate-spin" />
                <p>Translating to {language}...</p>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <p>Translation will appear here</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default TranslateView;
