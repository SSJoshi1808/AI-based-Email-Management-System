import React, { useState } from "react";
import { Activity, ArrowLeft, Download, Maximize2, Minimize2, User, X } from "lucide-react";
import { formatLogContent, formatLogDate } from "../utils/adminLogFormat";

const AdminLogDetailView = ({ log, onClose }) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleDownload = () => {
    if (!log) return;

    const content = [
      `User: ${log.user_name || "Unknown"} (${log.user_id || "N/A"})`,
      `Feature: ${log.feature_type || "N/A"}`,
      `Model: ${log.model_name || "N/A"}`,
      `Tokens Used: ${log.tokens_used || 0}`,
      `Created At: ${formatLogDate(log.created_at)}`,
      "",
      "PROMPT",
      "------",
      formatLogContent(log.prompt),
      "",
      "RESPONSE",
      "--------",
      formatLogContent(log.response),
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `ai_log_${log.id}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`flex flex-col overflow-hidden bg-white transition-all duration-300 ${
        isFullscreen ? "fixed inset-4 z-50 rounded-2xl border border-indigo-200 shadow-2xl" : "h-full"
      }`}
    >
      <div className="flex items-center justify-between border-b border-indigo-100 bg-indigo-50/60 p-4 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-100 bg-white px-3 py-1.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
            title="Back to Admin Dashboard"
          >
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2 font-bold text-indigo-900">
            <Activity size={20} className="text-indigo-600" />
            <span>AI Log Details</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleDownload}
            className="rounded-lg border border-indigo-100 bg-white p-1.5 text-indigo-600 transition hover:bg-indigo-100"
            title="Download Log"
          >
            <Download size={18} />
          </button>
          <button
            onClick={() => setIsFullscreen((current) => !current)}
            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white hover:text-indigo-600"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white hover:text-red-600"
            title="Close Log"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-gray-50 p-4 md:p-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="sticky top-0 z-20 -mt-2 pt-2">
            <button
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
            >
              <ArrowLeft size={16} />
              <span>Back to Admin Dashboard</span>
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetaCard
              icon={<User size={16} className="text-indigo-500" />}
              label="User"
              value={`${log.user_name || "Unknown"}${log.user_id ? ` (${log.user_id})` : ""}`}
            />
            <MetaCard
              icon={<Activity size={16} className="text-indigo-500" />}
              label="Feature"
              value={log.feature_type || "N/A"}
            />
            <MetaCard
              icon={<Activity size={16} className="text-indigo-500" />}
              label="Model"
              value={log.model_name || "N/A"}
            />
            <MetaCard
              icon={<Activity size={16} className="text-indigo-500" />}
              label="Tokens"
              value={String(log.tokens_used || 0)}
            />
          </div>

          <MetaCard
            icon={<Activity size={16} className="text-indigo-500" />}
            label="Created At"
            value={formatLogDate(log.created_at)}
          />

          <div className="grid gap-6 xl:grid-cols-2">
            <ContentPanel title="Prompt" content={formatLogContent(log.prompt)} />
            <ContentPanel title="Response" content={formatLogContent(log.response)} />
          </div>
        </div>
      </div>
    </div>
  );
};

const MetaCard = ({ icon, label, value }) => (
  <div className="rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm">
    <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gray-500">
      {icon}
      <span>{label}</span>
    </div>
    <div className="break-words text-sm font-medium text-gray-800">{value}</div>
  </div>
);

const ContentPanel = ({ title, content }) => (
  <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-sm">
    <div className="border-b border-gray-100 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-800">
      {title}
    </div>
    <div className="max-h-[32rem] overflow-auto p-4">
      <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-gray-700">
        {content || "No content available."}
      </pre>
    </div>
  </div>
);

export default AdminLogDetailView;
