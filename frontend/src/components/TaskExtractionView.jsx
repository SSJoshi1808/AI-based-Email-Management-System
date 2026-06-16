import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Loader, X, CheckSquare, Maximize2, Minimize2, Download, Calendar, Smile } from 'lucide-react';
import { supabase } from '../config/supabase';

const TaskExtractionView = ({ email, onClose }) => {
  const [analysis, setAnalysis] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastRequestKeyRef = useRef('');

  const handleExtractTasks = useCallback(async () => {
    const emailText = email.body || email.snippet || "";
    const requestKey = `${email.id || 'unknown'}::${emailText}`;

    if (lastRequestKeyRef.current === requestKey && analysis) {
      return;
    }

    lastRequestKeyRef.current = requestKey;
    setIsLoading(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token || localStorage.getItem("supabase_access_token");
      if (!emailText) {
        setError("No email selected or email has no content");
        lastRequestKeyRef.current = '';
        setIsLoading(false);
        return;
      }

      const response = await fetch("http://localhost:5000/api/task_extract/analyze-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ emailText }),
      });

      const data = await response.json();

      if (data.analysis) {
        let parsedStr = typeof data.analysis === 'string' ? data.analysis : JSON.stringify(data.analysis);
        parsedStr = parsedStr.replace(/^```(json)?/, '').replace(/```$/, '').trim();

        const firstBrace = parsedStr.indexOf('{');
        const firstBracket = parsedStr.indexOf('[');
        const startIdx = (firstBrace !== -1 && firstBracket !== -1)
          ? Math.min(firstBrace, firstBracket)
          : Math.max(firstBrace, firstBracket);

        const lastBrace = parsedStr.lastIndexOf('}');
        const lastBracket = parsedStr.lastIndexOf(']');
        const endIdx = Math.max(lastBrace, lastBracket);

        if (startIdx !== -1 && endIdx !== -1 && startIdx < endIdx) {
          parsedStr = parsedStr.substring(startIdx, endIdx + 1);
        }

        const parsed = JSON.parse(parsedStr);
        setAnalysis(parsed);
      } else {
        setError("Failed to extract tasks. No analysis received from server.");
        lastRequestKeyRef.current = '';
      }
    } catch {
      setError("An error occurred during task extraction.");
      lastRequestKeyRef.current = '';
    } finally {
      setIsLoading(false);
    }
  }, [analysis, email.body, email.id, email.snippet]);

  useEffect(() => {
    handleExtractTasks();
  }, [handleExtractTasks]);

  const handleDownload = () => {
    if (!analysis) return;

    let content = `Extracted Tasks for Email: ${email.subject}\nDate: ${new Date().toLocaleString()}\n\n`;

    const taskList = Array.isArray(analysis) ? analysis : [analysis];

    if (taskList.length === 0 || (taskList.length === 1 && taskList[0].action_required === false)) {
      content += "No actionable tasks found in this email.\n";
    } else {
      taskList.forEach((task, index) => {
        content += `Task ${index + 1}: ${task.task_title || 'N/A'}\n`;
        content += `Description: ${task.task_description || 'N/A'}\n`;
        content += `Priority: ${task.priority || 'N/A'}\n`;
        content += `Deadline: ${task.deadline || 'N/A'}\n`;
        content += `Intent: ${task.sender_intent || 'N/A'}\n`;
        content += `--------------------------------------------------\n\n`;
      });
    }

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `extracted_tasks_${email.id}.txt`;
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
          <CheckSquare size={20} className="text-indigo-600" />
          <span>AI Task Extraction</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownload}
            className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded-lg transition border border-indigo-100 bg-white"
            title="Download Tasks"
          >
            <Download size={18} />
          </button>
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
            title="Close Task Extraction Pane"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4 md:p-8 bg-gray-50">
        <div className="max-w-4xl mx-auto">
          {error ? (
            <div className="text-red-500 p-4 bg-red-50 rounded-lg border border-red-100">{error}</div>
          ) : isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 text-indigo-400 gap-4 cursor-default">
              <Loader size={40} className="animate-spin" />
              <p className="font-medium text-lg">Analyzing email for tasks...</p>
            </div>
          ) : analysis ? (
            <div className="animate-in fade-in slide-in-from-top-4 duration-500">
              {(!Array.isArray(analysis) && analysis.action_required === false) || (Array.isArray(analysis) && analysis.length === 0) ? (
                <div className="flex flex-col items-center justify-center gap-3 text-emerald-600 bg-emerald-50 p-8 rounded-2xl border border-emerald-100 shadow-sm text-center">
                  <div className="bg-white p-4 rounded-full shadow-sm mb-2">
                    <CheckSquare size={32} className="text-emerald-500" />
                  </div>
                  <h3 className="font-bold text-xl text-emerald-800">No Action Items</h3>
                  <span className="font-medium text-emerald-600">No tasks were found in this email. You're all caught up!</span>
                </div>
              ) : (
                <div className="space-y-6">
                  {(Array.isArray(analysis) ? analysis : [analysis]).map((task, idx) => (
                    <div key={idx} className="bg-white p-6 rounded-2xl shadow-sm border border-indigo-50 hover:shadow-md hover:border-indigo-100 transition-all group relative overflow-hidden">
                      {/* Decorative left border */}
                      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${task.priority?.toLowerCase() === 'urgent' ? 'bg-red-500' :
                        task.priority?.toLowerCase() === 'high' ? 'bg-orange-500' :
                          task.priority?.toLowerCase() === 'medium' ? 'bg-yellow-400' :
                            'bg-emerald-400'
                        }`}></div>

                      <div className="flex flex-col gap-4 pl-3">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h4 className="font-bold text-indigo-950 text-[1.15rem] mb-2 leading-tight group-hover:text-indigo-700 transition-colors">{task.task_title || "Extracted Task"}</h4>
                            <p className="text-gray-600 text-[0.95rem] leading-relaxed">{task.task_description}</p>
                          </div>
                          {task.priority && (
                            <span className={`px-4 py-1.5 text-xs font-bold rounded-full uppercase tracking-wider shrink-0 shadow-sm
                              ${task.priority?.toLowerCase() === 'urgent' ? 'bg-red-50 text-red-700 border border-red-100' :
                                task.priority?.toLowerCase() === 'high' ? 'bg-orange-50 text-orange-700 border border-orange-100' :
                                  task.priority?.toLowerCase() === 'medium' ? 'bg-yellow-50 text-yellow-700 border border-yellow-100' :
                                    'bg-emerald-50 text-emerald-700 border border-emerald-100'}`}>
                              {task.priority}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-3 mt-2">
                          {task.deadline && (
                            <div className="flex items-center gap-2 bg-indigo-50/50 px-4 py-2.5 rounded-xl border border-indigo-50/80">
                              <Calendar size={16} className="text-indigo-500" />
                              <span className="text-[0.9rem] font-medium text-indigo-900">Deadline: <span className="font-bold">{task.deadline}</span></span>
                            </div>
                          )}
                          {task.sender_intent && (
                            <div className="flex items-center gap-2 bg-indigo-50/50 px-4 py-2.5 rounded-xl border border-indigo-50/80">
                              <Smile size={16} className="text-indigo-500" />
                              <span className="text-[0.9rem] font-medium text-indigo-900">Intent: <span className="font-bold capitalize">{task.sender_intent}</span></span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default TaskExtractionView;
