import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Link as LinkIcon,
  Loader,
  Maximize2,
  Minimize2,
  Paperclip,
  Send,
  Upload,
  X,
} from "lucide-react";

const allowedAttachmentExtensions = [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".csv"];
const maxSingleAttachmentBytes = 10 * 1024 * 1024;
const maxTotalAttachmentBytes = 18 * 1024 * 1024;
const linkStyle = "color:#2563eb;text-decoration:underline;font-weight:500;";

const getNextAllowedScheduleDate = () => {
  const next = new Date();
  if (next.getSeconds() > 0 || next.getMilliseconds() > 0) {
    next.setMinutes(next.getMinutes() + 1);
  }
  next.setSeconds(0, 0);
  return next;
};

const formatDateTimeLocal = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const extensionFromName = (name = "") => {
  const lastDot = name.lastIndexOf(".");
  return lastDot >= 0 ? name.slice(lastDot).toLowerCase() : "";
};

const toBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });

const ComposeScheduleView = ({
  email,
  mode = "compose",
  initialData,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const viewRef = useRef(null);
  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [subject, setSubject] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [sendMode, setSendMode] = useState("now");
  const [scheduledAt, setScheduledAt] = useState("");
  const [formError, setFormError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [minScheduleValue, setMinScheduleValue] = useState(
    formatDateTimeLocal(getNextAllowedScheduleDate())
  );
  const [linkPanelOpen, setLinkPanelOpen] = useState(false);
  const [linkText, setLinkText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [savedRange, setSavedRange] = useState(null);
  const [activeLink, setActiveLink] = useState(null);
  const [editingLinkEl, setEditingLinkEl] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    const updateMinValue = () =>
      setMinScheduleValue(formatDateTimeLocal(getNextAllowedScheduleDate()));
    updateMinValue();
    const timer = window.setInterval(updateMinValue, 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setTo(initialData?.to || "");
    setCc(initialData?.cc || "");
    setBcc(initialData?.bcc || "");
    setSubject(initialData?.subject || "");
    setAttachments(initialData?.attachments || []);
    setSendMode(initialData?.defaultSendMode || "now");
    setScheduledAt(initialData?.scheduledAt || "");
    setFormError("");
    setSuccessMessage("");
    setLinkPanelOpen(false);
    setActiveLink(null);
    setEditingLinkEl(null);

    if (editorRef.current) {
      editorRef.current.innerHTML = initialData?.body || "";
    }
  }, [initialData, mode]);

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (!viewRef.current?.contains(event.target)) {
        setActiveLink(null);
      }
    };

    document.addEventListener("mousedown", handleDocumentClick);
    return () => document.removeEventListener("mousedown", handleDocumentClick);
  }, []);

  const title = useMemo(() => {
    if (mode === "reply") return "Compose Reply";
    return sendMode === "schedule" ? "AI Scheduled Email" : "AI Compose Email";
  }, [mode, sendMode]);

  const getSelectionRange = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    return selection.getRangeAt(0).cloneRange();
  };

  const restoreSelectionRange = (range) => {
    if (!range) return;
    const selection = window.getSelection();
    if (!selection) return;
    selection.removeAllRanges();
    selection.addRange(range);
  };

  const applyCommand = (command) => {
    editorRef.current?.focus();
    document.execCommand(command, false);
  };

  const openLinkPanel = () => {
    const selectionRange = getSelectionRange();
    setSavedRange(selectionRange);
    setLinkText("");
    setLinkUrl("");
    setEditingLinkEl(null);
    setLinkPanelOpen(true);
    setFormError("");
  };

  const applyLink = () => {
    if (!linkText.trim() || !linkUrl.trim()) {
      setFormError("Link text and link URL are both required.");
      return;
    }

    try {
      const parsed = new URL(linkUrl);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Only http and https links are allowed.");
      }
    } catch {
      setFormError("Please enter a valid link.");
      return;
    }

    if (editingLinkEl) {
      editingLinkEl.textContent = linkText.trim();
      editingLinkEl.href = linkUrl.trim();
      editingLinkEl.style.cssText = linkStyle;
      setActiveLink(null);
      setEditingLinkEl(null);
    } else {
      editorRef.current?.focus();
      restoreSelectionRange(savedRange);
      document.execCommand(
        "insertHTML",
        false,
        `<a href="${linkUrl.trim()}" style="${linkStyle}" target="_blank" rel="noreferrer">${linkText.trim()}</a>`
      );
    }

    setLinkPanelOpen(false);
    setLinkText("");
    setLinkUrl("");
    setFormError("");
  };

  const showLinkActions = (anchor, triggerEvent) => {
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const containerRect = viewRef.current?.getBoundingClientRect();
    setActiveLink({
      element: anchor,
      text: anchor.textContent || "",
      href: anchor.getAttribute("href") || "",
      top: rect.bottom - (containerRect?.top || 0) + 8,
      left: rect.left - (containerRect?.left || 0),
    });

    if (triggerEvent) {
      triggerEvent.preventDefault();
      triggerEvent.stopPropagation();
    }
  };

  const handleEditorClick = (event) => {
    const anchor = event.target.closest("a");
    if (anchor) {
      showLinkActions(anchor, event);
      return;
    }
    setActiveLink(null);
  };

  const handleEditorMouseOver = (event) => {
    const anchor = event.target.closest("a");
    if (anchor) {
      showLinkActions(anchor);
    }
  };

  const handleEditActiveLink = () => {
    if (!activeLink?.element) return;
    setEditingLinkEl(activeLink.element);
    setLinkText(activeLink.text);
    setLinkUrl(activeLink.href);
    setLinkPanelOpen(true);
  };

  const handleRemoveActiveLink = () => {
    if (!activeLink?.element) return;
    const textNode = document.createTextNode(activeLink.element.textContent || "");
    activeLink.element.replaceWith(textNode);
    setActiveLink(null);
  };

  const handleRedirectActiveLink = () => {
    if (!activeLink?.href) return;
    window.open(activeLink.href, "_blank", "noopener,noreferrer");
  };

  const handleAttachmentPick = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    try {
      const incomingTotalBytes = files.reduce((sum, file) => sum + Number(file.size || 0), 0);
      const existingTotalBytes = attachments.reduce(
        (sum, attachment) => sum + Number(attachment.size || 0),
        0
      );

      const oversizeFile = files.find((file) => Number(file.size || 0) > maxSingleAttachmentBytes);
      if (oversizeFile) {
        throw new Error(`"${oversizeFile.name}" is too large. Keep each document under 10 MB.`);
      }

      if (existingTotalBytes + incomingTotalBytes > maxTotalAttachmentBytes) {
        throw new Error("Total attachments are too large. Keep all selected documents under 18 MB.");
      }

      const converted = await Promise.all(
        files.map(async (file) => {
          const extension = extensionFromName(file.name);
          if (!allowedAttachmentExtensions.includes(extension)) {
            throw new Error(`Unsupported attachment type for ${file.name}.`);
          }

          return {
            filename: file.name,
            mimeType: file.type || "application/octet-stream",
            size: Number(file.size || 0),
            data: await toBase64(file),
          };
        })
      );

      setAttachments((current) => [...current, ...converted]);
      setFormError("");
    } catch (error) {
      setFormError(error.message || "Failed to attach document.");
    } finally {
      if (event.target) event.target.value = "";
    }
  };

  const handleRemoveAttachment = (attachmentToRemove) => {
    setAttachments((current) =>
      current.filter(
        (attachment) =>
          !(
            attachment.filename === attachmentToRemove.filename &&
            attachment.data === attachmentToRemove.data
          )
      )
    );
  };

  const handleSubmit = async () => {
    const body = editorRef.current?.innerHTML?.trim() || "";

    if (!to.trim()) {
      setFormError("Recipient is required.");
      return;
    }

    if (!subject.trim()) {
      setFormError("Subject is required.");
      return;
    }

    if (!body.replace(/<[^>]+>/g, "").trim() && attachments.length === 0) {
      setFormError("Please add email content or attach at least one document.");
      return;
    }

    if (sendMode === "schedule") {
      if (!scheduledAt) {
        setFormError("Please choose a scheduled date and time.");
        return;
      }

      if (new Date(scheduledAt).getTime() < Date.now()) {
        setFormError("Past dates and past times are not allowed.");
        return;
      }
    }

    setFormError("");
    setSuccessMessage("");

    const result = await onSubmit?.({
      to,
      cc,
      bcc,
      subject,
      body,
      attachments,
      scheduledAt: sendMode === "schedule" ? scheduledAt : "",
      sendMode,
      threadId: initialData?.threadId || "",
      messageId: initialData?.messageId || "",
    });

    if (result?.ok) {
      setSuccessMessage(
        sendMode === "schedule"
          ? "Email scheduled successfully."
          : mode === "reply"
            ? "Reply sent successfully."
            : "Email sent successfully."
      );
      if (mode !== "reply") {
        setAttachments([]);
        setSubject("");
        setTo("");
        setCc("");
        setBcc("");
        if (editorRef.current) editorRef.current.innerHTML = "";
      }
    } else if (result?.error) {
      setFormError(result.error);
    }
  };

  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50 flex w-[340px] items-center justify-between rounded-2xl border border-indigo-200 bg-white px-4 py-3 shadow-xl">
        <div>
          <div className="font-semibold text-indigo-900">{title}</div>
          <div className="text-xs text-gray-500">
            {sendMode === "schedule" ? "Draft minimized for scheduled send" : "Draft minimized for sending"}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMinimized(false)}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Maximize2 size={16} />
          </button>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={viewRef}
      className={`flex flex-col bg-white overflow-hidden transition-all duration-300 ${
        isFullscreen ? "fixed inset-4 z-50 rounded-2xl shadow-2xl border border-indigo-200" : "h-full"
      }`}
    >
      <div className="flex items-center justify-between p-4 border-b border-indigo-100 bg-indigo-50/50 shrink-0">
        <div className="flex items-center gap-2 text-indigo-900 font-bold">
          {sendMode === "schedule" ? <CalendarClock size={20} className="text-indigo-600" /> : <Send size={20} className="text-indigo-600" />}
          <span>{title}</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMinimized(true)}
            className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-white rounded-lg transition"
            title="Minimize"
          >
            <Minimize2 size={18} />
          </button>
          <button
            onClick={() => setIsFullscreen((current) => !current)}
            className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-white rounded-lg transition"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            <Maximize2 size={18} />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-white rounded-lg transition"
            title="Close Compose Pane"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden bg-gray-50">
        <div className="flex-1 flex flex-col bg-white md:border-r border-indigo-100/50 m-2 rounded-xl shadow-sm overflow-hidden relative">
          <div className="p-4 border-b border-gray-100 bg-gray-50 space-y-3 shrink-0">
            <div className="grid gap-3 md:grid-cols-2">
              <input
                value={to}
                onChange={(event) => setTo(event.target.value)}
                placeholder="To"
                className="rounded-xl border border-indigo-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="Subject"
                className="rounded-xl border border-indigo-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <input
                value={cc}
                onChange={(event) => setCc(event.target.value)}
                placeholder="Cc"
                className="rounded-xl border border-indigo-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                value={bcc}
                onChange={(event) => setBcc(event.target.value)}
                placeholder="Bcc"
                className="rounded-xl border border-indigo-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <ToolbarButton label="Bold" onClick={() => applyCommand("bold")} />
              <ToolbarButton label="Italic" onClick={() => applyCommand("italic")} />
              <ToolbarButton label="Underline" onClick={() => applyCommand("underline")} />
              <ToolbarButton label="Bullets" onClick={() => applyCommand("insertUnorderedList")} />
              <ToolbarButton label="Numbers" onClick={() => applyCommand("insertOrderedList")} />
              <ToolbarButton label="Insert Link" icon={<LinkIcon size={14} />} onClick={openLinkPanel} />
            </div>
            {linkPanelOpen ? (
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-4 shadow-lg">
                <div className="space-y-3">
                  <input
                    value={linkText}
                    onChange={(event) => setLinkText(event.target.value)}
                    placeholder="Text"
                    className="w-full rounded-xl border border-indigo-400 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="flex items-center gap-3">
                    <div className="flex flex-1 items-center gap-2 rounded-xl border border-gray-300 px-3 py-2.5">
                      <LinkIcon size={16} className="text-gray-500" />
                      <input
                        value={linkUrl}
                        onChange={(event) => setLinkUrl(event.target.value)}
                        placeholder="Type or paste a link"
                        className="w-full bg-transparent text-sm text-gray-700 focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={applyLink}
                      className="text-sm font-semibold text-gray-500 transition hover:text-indigo-700"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex-1 overflow-hidden p-4">
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onClick={handleEditorClick}
              onMouseOver={handleEditorMouseOver}
              className="h-full overflow-auto rounded-2xl border border-indigo-100 bg-white p-5 text-sm leading-relaxed text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {activeLink ? (
            <div
              className="absolute z-30 rounded-xl border border-indigo-100 bg-white px-3 py-2 shadow-lg"
              style={{ top: activeLink.top, left: activeLink.left }}
            >
              <div className="flex items-center gap-3 text-xs font-semibold text-indigo-700">
                <button type="button" onClick={handleEditActiveLink} className="hover:text-indigo-900">Edit</button>
                <button type="button" onClick={handleRemoveActiveLink} className="hover:text-red-600">Remove</button>
                <button type="button" onClick={handleRedirectActiveLink} className="hover:text-emerald-600">Redirect</button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="w-full md:w-[320px] flex flex-col bg-white m-2 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 bg-gray-50 shrink-0">
            <div className="text-sm font-bold uppercase tracking-wider text-indigo-900">Send Controls</div>
          </div>

          <div className="flex-1 overflow-auto p-4 space-y-5">
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setSendMode("now")}
                className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                  sendMode === "now" ? "border-indigo-300 bg-indigo-50 text-indigo-900" : "border-gray-200 hover:border-indigo-200"
                }`}
              >
                <div className="font-semibold">Send now</div>
                <div className="mt-1 text-xs text-gray-500">Deliver immediately from the connected Gmail account.</div>
              </button>
              <button
                type="button"
                onClick={() => setSendMode("schedule")}
                className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                  sendMode === "schedule" ? "border-indigo-300 bg-indigo-50 text-indigo-900" : "border-gray-200 hover:border-indigo-200"
                }`}
              >
                <div className="font-semibold">Schedule later</div>
                <div className="mt-1 text-xs text-gray-500">Only current or future date/time is allowed.</div>
              </button>
            </div>

            {sendMode === "schedule" ? (
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Scheduled Date and Time
                </label>
                <input
                  type="datetime-local"
                  min={minScheduleValue}
                  value={scheduledAt}
                  onChange={(event) => setScheduledAt(event.target.value)}
                  className="w-full rounded-xl border border-indigo-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            ) : null}

            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500">Upload Documents</div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
                onChange={handleAttachmentPick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/30 px-4 py-4 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-50"
              >
                <Upload size={16} />
                Choose documents from folder
              </button>
              <p className="text-xs text-gray-500">Supported: {allowedAttachmentExtensions.join(", ")}</p>
              <div className="space-y-2">
                {attachments.length ? (
                  attachments.map((attachment) => (
                    <div
                      key={`${attachment.filename}-${attachment.data?.slice(0, 16)}`}
                      className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700"
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <Paperclip size={12} className="text-indigo-600" />
                        <span className="truncate">{attachment.filename}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(attachment)}
                        className="text-gray-400 transition hover:text-red-600"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-3 py-4 text-center text-xs text-gray-400">
                    No document attached yet
                  </div>
                )}
              </div>
            </div>

            {formError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {formError}
              </div>
            ) : null}

            {successMessage ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 flex items-center gap-2">
                <CheckCircle2 size={16} />
                <span>{successMessage}</span>
              </div>
            ) : null}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {isSubmitting ? <Loader size={16} className="animate-spin" /> : sendMode === "schedule" ? <CalendarClock size={16} /> : <Send size={16} />}
              {isSubmitting ? (sendMode === "schedule" ? "Scheduling..." : "Sending...") : sendMode === "schedule" ? "Schedule Email" : mode === "reply" ? "Send Reply" : "Send Email"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ToolbarButton = ({ label, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
  >
    {icon}
    <span>{label}</span>
  </button>
);

export default ComposeScheduleView;
