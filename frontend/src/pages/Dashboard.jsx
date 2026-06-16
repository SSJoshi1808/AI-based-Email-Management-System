import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Filter,
  Mail,
  Star,
  Inbox,
  Send,
  Trash2,
  Archive,
  Loader,
  MoreVertical,
  RefreshCw,
  Reply,
  LogOut,
  Languages,
  Wand2,
  Calendar,
  CheckSquare,
  Smile,
  Download,
  ChevronLeft,
  ChevronRight,
  Paperclip,
  X,
} from "lucide-react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "../config/supabase";
import TranslateView from "../components/TranslateView";
import TaskExtractionView from "../components/TaskExtractionView";
import ComposeScheduleView from "../components/ComposeScheduleView";
import { API_BASE_URL } from "../config/api";
import {
  GOOGLE_RECONNECT_ERROR,
  isGoogleReconnectMessage,
  startGoogleOAuth,
} from "../utils/googleAuth";
import SmartEmailGeneratorView from "../components/SmartEmailGeneratorView";

const Dashboard = () => {
  const [emails, setEmails] = useState([]);
  const [activeTab, setActiveTab] = useState("INBOX");
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [userProfile, setUserProfile] = useState(null);
  const [userMetadata, setUserMetadata] = useState(null);
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replySubject, setReplySubject] = useState("");
  const [replyCc, setReplyCc] = useState("");
  const [replyBcc, setReplyBcc] = useState("");
  const [replyAttachments, setReplyAttachments] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: '' });
  const [showTranslate, setShowTranslate] = useState(false);
  const [filterOption, setFilterOption] = useState("ALL");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [pageTokens, setPageTokens] = useState([""]);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalMessages, setTotalMessages] = useState(0);
  const [showTasks, setShowTasks] = useState(false);
  const [showComposeView, setShowComposeView] = useState(false);
  const [composeMode, setComposeMode] = useState("compose");
  const [composeInitialData, setComposeInitialData] = useState({
    to: "",
    cc: "",
    bcc: "",
    subject: "",
    body: "",
    attachments: [],
    defaultSendMode: "now",
    scheduledAt: "",
    threadId: "",
    messageId: "",
  });
  const [showGenerate, setShowGenerate] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: '' }), 4000);
  };

  const navigate = useNavigate();
  const requiresGoogleReconnect = error.includes("Reconnect your Gmail account");

  useEffect(() => {
    setShowTranslate(false);
    setShowTasks(false);
    setShowGenerate(false);
    setShowComposeView(false);
    setShowReply(false);
    setReplyText("");
    setReplyAttachments([]);
  }, [selectedEmail?.id]);

  const fetchEmails = useCallback(
    async (label = activeTab, pageIndex = 0, resetTokens = false) => {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("google_provider_token");
      if (!token) {
        setError(GOOGLE_RECONNECT_ERROR);
        setLoading(false);
        return;
      }

      try {
        const pageTokenToUse = resetTokens ? "" : pageTokens[pageIndex] || "";
        const res = await axios.get(
          `${API_BASE_URL}/email/inbox?label=${label}&pageToken=${pageTokenToUse}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const fetchedEmails = Array.isArray(res.data.data)
          ? res.data.data
          : Array.isArray(res.data)
            ? res.data
            : [];

        setEmails(fetchedEmails);

        if (res.data.totalMessages !== undefined) {
          setTotalMessages(res.data.totalMessages);
        }

        if (resetTokens) {
          setPageTokens(["", res.data.nextPageToken || ""]);
        } else if (res.data.nextPageToken) {
          setPageTokens((prev) => {
            const next = [...prev];
            next[pageIndex + 1] = res.data.nextPageToken;
            return next;
          });
        }

        setCurrentPage(pageIndex);
      } catch (err) {
        const serverError = err.response?.data?.error || "";

        if (err.response?.status === 401 || isGoogleReconnectMessage(serverError)) {
          localStorage.removeItem("google_provider_token");
          setError(GOOGLE_RECONNECT_ERROR);
        } else if (serverError) {
          setError(`Server Error: ${serverError}`);
        } else {
          setError("Failed to fetch emails. Please try again later.");
        }
      } finally {
        setLoading(false);
      }
    },
    [activeTab, pageTokens]
  );

  useEffect(() => {
    const initializeAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        navigate("/login");
        return;
      }

      if (session.access_token) {
        localStorage.setItem("supabase_access_token", session.access_token);
      }

      setUserMetadata(session.user?.user_metadata || null);

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();

      const role = profile?.role || "user";
      localStorage.setItem("user_role", role);

      if (role === "admin" || role === "super_admin") {
        navigate("/admin-dashboard");
        return;
      }

      if (profile) {
        setUserProfile(profile);
      }

      if (session.provider_token) {
        localStorage.setItem("google_provider_token", session.provider_token);
      } else {
        const hash = window.location.hash;
        if (hash && hash.includes("provider_token=")) {
          const params = new URLSearchParams(hash.replace("#", "?"));
          const providerToken = params.get("provider_token");
          if (providerToken) {
            localStorage.setItem("google_provider_token", providerToken);
            window.history.replaceState(null, "", window.location.pathname);
          }
        }
      }

      await fetchEmails("INBOX", 0, true);
    };

    void initializeAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);

  const filteredEmails = emails.filter((email) => {
    const matchesSearch =
      email.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.sender?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.snippet?.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterOption === "UNREAD") return matchesSearch && email.isUnread;
    return matchesSearch;
  });

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  const parseSender = (senderStr) => {
    if (!senderStr) return "Unknown Sender";
    const nameMatch = senderStr.match(/^"?([^"]+)"?\s*</);
    return nameMatch ? nameMatch[1].trim() : senderStr.replace(/[<>]/g, "");
  };

  const getSenderInitial = (senderStr) => {
    const name = parseSender(senderStr);
    return name ? name.charAt(0).toUpperCase() : "?";
  };

  const currentStorageGB = Math.min((emails.length * 25) / 1024, 15).toFixed(1);
  const storagePercentage = Math.min((currentStorageGB / 15) * 100, 100);

  const handleTabClick = (tabId) => {
    setActiveTab(tabId);
    setSelectedEmail(null);
    setCurrentPage(0);
    setTotalMessages(0);
    void fetchEmails(tabId, 0, true);
  };

  const getTabLabel = () => {
    switch (activeTab) {
      case "INBOX":
        return "Inbox";
      case "STARRED":
        return "Starred";
      case "SENT":
        return "Sent";
      case "ARCHIVED":
        return "Archived";
      case "TRASH":
        return "Trash";
      default:
        return "Inbox";
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      localStorage.removeItem("google_provider_token");
      localStorage.removeItem("supabase_access_token");
      localStorage.removeItem("user_role");
      navigate("/login");
    }
  };

  const handleConnectGmail = async () => {
    try {
      localStorage.removeItem("google_provider_token");
      const { error: oauthError } = await startGoogleOAuth();

      if (oauthError) {
        alert(`Google connect error: ${oauthError.message}`);
      }
    } catch {
      alert("Failed to initiate Google sign in");
    }
  };

  const handleEmailSelect = (email) => {
    setSelectedEmail(email);
  };

  const handleStar = async () => {
    if (!selectedEmail) return;
    const isCurrentlyStarred = selectedEmail.isStarred;

    setSelectedEmail({ ...selectedEmail, isStarred: !isCurrentlyStarred });
    setEmails((prev) =>
      prev.map((email) =>
        email.id === selectedEmail.id ? { ...email, isStarred: !isCurrentlyStarred } : email
      )
    );

    try {
      const token = localStorage.getItem("google_provider_token");
      await axios.post(
        `${API_BASE_URL}/email/${selectedEmail.id}/star`,
        { addStar: !isCurrentlyStarred },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      if (err.response?.status === 401 || isGoogleReconnectMessage(err.response?.data?.error)) {
        localStorage.removeItem("google_provider_token");
        setError(GOOGLE_RECONNECT_ERROR);
        return;
      }
      showToast(
        `Failed to star. Please Sign Out and re-login. Google Error: ${
          err.response?.data?.error || err.message
        }`,
        'error'
      );
      setSelectedEmail({ ...selectedEmail, isStarred: isCurrentlyStarred });
      setEmails((prev) =>
        prev.map((email) =>
          email.id === selectedEmail.id ? { ...email, isStarred: isCurrentlyStarred } : email
        )
      );
    }
  };

  const handleTrash = async () => {
    if (!selectedEmail) return;
    try {
      const token = localStorage.getItem("google_provider_token");
      await axios.post(
        `${API_BASE_URL}/email/${selectedEmail.id}/trash`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast("Email moved to trash successfully!");
      setSelectedEmail(null);
      await fetchEmails(activeTab, currentPage);
    } catch (err) {
      if (err.response?.status === 401 || isGoogleReconnectMessage(err.response?.data?.error)) {
        localStorage.removeItem("google_provider_token");
        setError(GOOGLE_RECONNECT_ERROR);
        return;
      }
     
      showToast(
        `Delete failed. Error: ${err.response?.data?.error || err.message}`,
        'error'
      );
    }
  };

  const handleMarkUnread = async () => {
    if (!selectedEmail) return;
    try {
      const token = localStorage.getItem("google_provider_token");
      await axios.post(
        `${API_BASE_URL}/email/${selectedEmail.id}/unread`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast("Marked as unread successfully!");
      setSelectedEmail(null);
      await fetchEmails(activeTab, currentPage);
    } catch (err) {
      if (err.response?.status === 401 || isGoogleReconnectMessage(err.response?.data?.error)) {
        localStorage.removeItem("google_provider_token");
        setError(GOOGLE_RECONNECT_ERROR);
        return;
      }
     
      showToast(`Mark unread failed. Error: ${err.response?.data?.error || err.message}`, 'error');
    }
  };

  const handleOpenReply = () => {
    if (!selectedEmail) return;
    const toEmailMatch = selectedEmail.sender.match(/<([^>]+)>/);
    const toEmail = toEmailMatch ? toEmailMatch[1] : selectedEmail.sender;

    setComposeMode("reply");
    setComposeInitialData({
      to: toEmail,
      cc: "",
      bcc: "",
      subject: selectedEmail.subject.startsWith("Re:")
        ? selectedEmail.subject
        : `Re: ${selectedEmail.subject}`,
      body: "",
      attachments: [],
      defaultSendMode: "now",
      scheduledAt: "",
      threadId: selectedEmail.threadId,
      messageId: selectedEmail.id,
    });
    setShowTranslate(false);
    setShowTasks(false);
    setShowComposeView(true);
    setReplyAttachments([]);
  };

  const openSmartGeneratedCompose = (subject, body) => {
    if (!selectedEmail) return;
    const toEmailMatch = selectedEmail.sender.match(/<([^>]+)>/);
    const toEmail = toEmailMatch ? toEmailMatch[1] : selectedEmail.sender;

    setComposeMode("reply");
    setComposeInitialData({
      to: toEmail,
      cc: "",
      bcc: "",
      subject:
        subject ||
        (selectedEmail.subject.startsWith("Re:")
          ? selectedEmail.subject
          : `Re: ${selectedEmail.subject}`),
      body: body || "",
      attachments: [],
      defaultSendMode: "now",
      scheduledAt: "",
      threadId: selectedEmail.threadId,
      messageId: selectedEmail.id,
    });
    setShowTranslate(false);
    setShowTasks(false);
    setShowGenerate(false);
    setShowReply(false);
    setReplyText("");
    setReplySubject("");
    setReplyAttachments([]);
    setShowComposeView(true);
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    files.forEach(file => {
      if (file.size > 20 * 1024 * 1024) {
        showToast(`File ${file.name} is too large. Max 20MB.`, 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        setReplyAttachments(prev => [...prev, {
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          data: event.target.result,
          size: file.size
        }]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = null;
  };

  const removeAttachment = (index) => {
    setReplyAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const openComposeModal = (defaultSendMode = "now") => {
    setComposeMode("compose");
    setComposeInitialData({
      to: "",
      cc: "",
      bcc: "",
      subject: "",
      body: "",
      attachments: [],
      defaultSendMode,
      scheduledAt: "",
      threadId: "",
      messageId: "",
    });
    setShowTranslate(false);
    setShowTasks(false);
    setShowComposeView(true);
  };

  const handleComposerSubmit = async (payload) => {
    setIsSending(true);
    try {
      const token = localStorage.getItem("google_provider_token");
      const endpoint =
        payload.sendMode === "schedule"
          ? `${API_BASE_URL}/compose-email/schedule`
          : `${API_BASE_URL}/compose-email/send`;

      await axios.post(
        endpoint,
        {
          to: payload.to,
          cc: payload.cc,
          bcc: payload.bcc,
          subject: payload.subject,
          body: payload.body,
          attachments: payload.attachments,
          scheduledAt: payload.scheduledAt,
          threadId: payload.threadId,
          messageId: payload.messageId,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchEmails(activeTab, currentPage);
      return { ok: true };
    } catch (err) {
      showToast(
        `Failed to send reply! Error: ${err.response?.data?.error || err.message}`,
        'error'
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleDownloadAttachment = async (attachmentId, filename, mimeType) => {
    try {
      showToast(`Downloading ${filename}...`, 'success');
      const token = localStorage.getItem("google_provider_token");
      const res = await axios.get(
        `http://localhost:5000/api/email/attachment/${selectedEmail.id}/${attachmentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const base64Data = res.data.data;
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: mimeType });
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(
        `Failed to download attachment! Error: ${err.response?.data?.error || err.message}`,
        'error'
      );
    }
  };

  const handleDownload = () => {
    if (!selectedEmail) return;
    const bodyText = selectedEmail.body
      ? selectedEmail.body.replace(/<[^>]*>?/gm, "")
      : selectedEmail.snippet;
    const content = `Subject: ${selectedEmail.subject}\nFrom: ${selectedEmail.sender}\nTo: ${
      selectedEmail.receiver || "me"
    }\nDate: ${new Date(
      selectedEmail.timestamp ? parseInt(selectedEmail.timestamp, 10) : selectedEmail.date
    ).toLocaleString()}\n\n${bodyText}`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `email_${selectedEmail.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const pageStart = currentPage * (emails.length || 50) + (emails.length > 0 ? 1 : 0);
  const pageEnd = currentPage * (emails.length || 50) + emails.length;

  return (
    <div className="h-screen w-screen m-0 flex overflow-hidden bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-0 font-sans">
      <div className="absolute top-0 left-0 h-full w-full overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-20 -left-20 h-[30rem] w-[30rem] animate-blob rounded-full bg-indigo-200 opacity-40 mix-blend-multiply blur-[100px] filter" />
        <div className="absolute top-1/3 -right-20 h-[30rem] w-[30rem] animate-blob rounded-full bg-pink-200 opacity-40 mix-blend-multiply blur-[100px] filter animation-delay-2000" />
        <div className="absolute -bottom-32 left-1/3 h-[30rem] w-[30rem] animate-blob rounded-full bg-purple-200 opacity-40 mix-blend-multiply blur-[100px] filter animation-delay-4000" />
      </div>

      <div className="relative z-10 flex h-full w-full overflow-hidden bg-white/70 backdrop-blur-2xl">
        <div className="flex w-20 flex-col border-r border-indigo-100/50 bg-white/40 pt-6 pb-6 md:w-64">
          <div className="mb-8 flex items-center justify-center gap-3 px-4 md:px-6 md:justify-start">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-200">
              <Mail size={22} />
            </div>
            <span className="hidden bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-xl font-bold text-transparent md:block">
              MailMind
            </span>
          </div>

          {/* Toast Notification */}
          {toast.show && (
            <div className={`fixed top-6 right-6 p-4 rounded-xl shadow-xl flex items-center gap-3 z-50 animate-in slide-in-from-right-4 transition-all border outline outline-4 outline-white/50 backdrop-blur-md ${toast.type === 'error' ? 'bg-red-500 text-white border-red-600' : 'bg-slate-900 text-white border-slate-700'}`}>
              <p className="font-semibold tracking-wide">{toast.message}</p>
            </div>
          )}

          {userProfile ? (
            <div className="mb-6 hidden px-4 md:block md:px-6">
              <Link
                to="/profile"
                className="group flex cursor-pointer items-center gap-3 rounded-xl border border-indigo-50 bg-white p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-indigo-50 bg-gradient-to-tr from-indigo-100 to-purple-100">
                  {userMetadata?.avatar_url || userMetadata?.picture ? (
                    <img
                      src={userMetadata?.avatar_url || userMetadata?.picture}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-bold text-indigo-700">
                      {getSenderInitial(userProfile.name || userMetadata?.full_name)}
                    </span>
                  )}
                </div>
                <div className="overflow-hidden">
                  <p className="truncate text-sm font-bold text-gray-800 transition-colors group-hover:text-indigo-700">
                    {userProfile.name || userMetadata?.full_name || "User"}
                  </p>
                  <p className="text-xs font-medium uppercase tracking-wider text-indigo-500">
                    {userProfile.role}
                  </p>
                </div>
              </Link>
            </div>
          ) : null}

          <nav className="flex-1 space-y-2 px-3">
            <NavItem icon={<Inbox size={20} />} label="Inbox" active={activeTab === "INBOX"} badge={activeTab === "INBOX" ? emails.length : undefined} onClick={() => handleTabClick("INBOX")} />
            <NavItem icon={<Star size={20} />} label="Starred" active={activeTab === "STARRED"} badge={activeTab === "STARRED" ? emails.length : undefined} onClick={() => handleTabClick("STARRED")} />
            <NavItem icon={<Send size={20} />} label="Sent" active={activeTab === "SENT"} badge={activeTab === "SENT" ? emails.length : undefined} onClick={() => handleTabClick("SENT")} />
            <NavItem icon={<Archive size={20} />} label="Archived" active={activeTab === "ARCHIVED"} badge={activeTab === "ARCHIVED" ? emails.length : undefined} onClick={() => handleTabClick("ARCHIVED")} />
            <NavItem icon={<Trash2 size={20} />} label="Trash" active={activeTab === "TRASH"} badge={activeTab === "TRASH" ? emails.length : undefined} onClick={() => handleTabClick("TRASH")} />

            <div className="mt-4 border-t border-indigo-100/50 pt-4">
              <NavItem icon={<LogOut size={20} />} label="Sign Out" onClick={handleLogout} />
            </div>
          </nav>

          <div className="mt-auto hidden px-5 md:block">
            <div className="rounded-2xl border border-indigo-100/50 bg-gradient-to-br from-indigo-50 to-purple-50 p-4">
              <h4 className="mb-1 text-sm font-semibold text-gray-800">Storage</h4>
              <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 shadow-inner">
                <div
                  className="h-1.5 rounded-full bg-indigo-500 transition-all duration-1000 ease-out"
                  style={{ width: `${storagePercentage}%` }}
                />
              </div>
              <p className="text-xs text-gray-500">{currentStorageGB} GB of 15 GB used</p>
            </div>
          </div>
        </div>

        <div className={`flex w-full flex-col border-r border-indigo-100/50 bg-white/50 md:w-[400px] ${selectedEmail ? "hidden md:flex" : "flex"}`}>
          <div className="border-b border-indigo-100/50 bg-white/40 p-5 backdrop-blur-md">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-800">{getTabLabel()}</h2>
              <div className="flex items-center gap-3">
                <div className="hidden items-center gap-2 rounded border border-indigo-50 bg-white px-2 py-1 text-xs font-medium text-gray-500 sm:flex">
                  <span>
                    {pageStart}-{pageEnd} of {totalMessages === "Many" ? "Many" : (totalMessages || 0).toLocaleString()}
                  </span>
                  <button
                    disabled={currentPage === 0}
                    onClick={() => void fetchEmails(activeTab, currentPage - 1)}
                    className="rounded p-1 transition-colors hover:bg-gray-100 disabled:opacity-50"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    disabled={!pageTokens[currentPage + 1]}
                    onClick={() => void fetchEmails(activeTab, currentPage + 1)}
                    className="rounded p-1 transition-colors hover:bg-gray-100 disabled:opacity-50"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
                <button
                  onClick={() => void fetchEmails(activeTab, currentPage)}
                  className="rounded-full bg-indigo-50 p-2 text-indigo-600 transition-colors hover:bg-indigo-100"
                  title="Refresh"
                >
                  <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                </button>
              </div>
            </div>

            <div className="group relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                <Search size={18} className="text-gray-400 transition-colors group-focus-within:text-indigo-500" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full rounded-xl border border-indigo-100 bg-white/80 py-2.5 pl-10 pr-10 text-sm text-gray-700 shadow-sm transition-all focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                placeholder="Search emails..."
              />
              <div className="absolute inset-y-0 right-0 flex items-center">
                <button
                  onClick={() => setShowFilterDropdown((prev) => !prev)}
                  className="flex items-center pr-3.5 text-gray-400 transition-colors hover:text-indigo-500"
                >
                  <Filter size={18} />
                </button>
                {showFilterDropdown ? (
                  <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-indigo-100 bg-white shadow-lg">
                    <div className="py-1">
                      <button
                        onClick={() => {
                          setFilterOption("ALL");
                          setShowFilterDropdown(false);
                        }}
                        className={`block w-full px-4 py-2 text-left text-sm ${
                          filterOption === "ALL"
                            ? "bg-indigo-50 text-indigo-700"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        All Emails
                      </button>
                      <button
                        onClick={() => {
                          setFilterOption("UNREAD");
                          setShowFilterDropdown(false);
                        }}
                        className={`block w-full px-4 py-2 text-left text-sm ${
                          filterOption === "UNREAD"
                            ? "bg-indigo-50 text-indigo-700"
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        Unread Only
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading && emails.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-indigo-400">
                <Loader className="mb-4 animate-spin" size={32} />
                <p className="text-sm font-medium text-gray-500">Syncing your inbox...</p>
              </div>
            ) : error ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                {requiresGoogleReconnect ? (
                  <>
                    <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-white bg-gradient-to-tr from-indigo-100 to-purple-100 shadow-inner">
                      <Mail size={32} className="text-indigo-600" />
                    </div>
                    <h3 className="mb-2 text-[1.35rem] font-bold text-gray-800">Reconnect Your Gmail</h3>
                    <p className="mx-auto mb-8 max-w-xs text-sm leading-relaxed text-gray-500">
                      Gmail access has expired or was not granted. Reconnect the same Google account and approve Gmail permissions to continue.
                    </p>
                    <button
                      onClick={handleConnectGmail}
                      className="flex items-center gap-3 rounded-xl border border-gray-200/80 bg-white px-6 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-gray-50 hover:shadow-md"
                    >
                      <span>Connect with Gmail</span>
                    </button>
                  </>
                ) : (
                  <>
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                      <Mail size={24} className="text-red-500" />
                    </div>
                    <p className="mb-2 font-medium text-gray-800">{error}</p>
                    {error.includes("sign in") ? (
                      <button
                        onClick={() => navigate("/login")}
                        className="mt-4 rounded-xl bg-indigo-600 px-6 py-2 text-sm font-medium text-white transition hover:bg-indigo-700"
                      >
                        Go to Login
                      </button>
                    ) : null}
                  </>
                )}
              </div>
            ) : filteredEmails.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                  <Inbox size={24} className="text-gray-400" />
                </div>
                <p className="mb-1 font-medium text-gray-600">Nothing here</p>
                <p className="text-sm text-gray-400">You&apos;re all caught up!</p>
              </div>
            ) : (
              <div className="divide-y divide-indigo-50/50">
                {filteredEmails.map((email) => (
                  <div
                    key={email.id}
                    onClick={() => handleEmailSelect(email)}
                    className={`cursor-pointer border-l-4 p-4 transition-all ${
                      selectedEmail?.id === email.id
                        ? "border-indigo-500 bg-indigo-50/80 shadow-sm"
                        : "border-transparent hover:bg-white/80"
                    }`}
                  >
                    <div className="mb-1.5 flex items-start justify-between">
                      <span className={`truncate pr-2 text-sm font-semibold ${
                        selectedEmail?.id === email.id ? "text-indigo-900" : "text-gray-800"
                      }`}>
                        {parseSender(email.sender)}
                      </span>
                      <span className="whitespace-nowrap text-xs text-gray-500">
                        {formatDate(email.date || email.timestamp)}
                      </span>
                    </div>
                    <h4 className={`mb-1 truncate text-sm ${
                      selectedEmail?.id === email.id
                        ? "font-medium text-indigo-800"
                        : "text-gray-700"
                    }`}>
                      {email.subject}
                    </h4>
                    <p className="line-clamp-2 text-xs leading-relaxed text-gray-500">
                      {email.snippet?.replace(/&#39;/g, "'").replace(/&quot;/g, '"')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={`min-w-0 flex-1 flex-col bg-white/70 ${!selectedEmail ? "hidden md:flex" : "flex"}`}>
          {selectedEmail ? (
            <div className="relative flex flex-1 flex-row items-start overflow-auto">
              <div className="relative flex min-w-0 flex-1 flex-col">
                <div className="sticky top-0 z-10 shrink-0 border-b border-indigo-100/50 bg-white/60 p-6 backdrop-blur-md">
                  <div className="mb-6 flex items-start justify-between">
                    <h2 className="pr-8 text-[1.5rem] font-bold leading-tight text-gray-900">
                      {selectedEmail.subject}
                    </h2>
                    <div className="flex gap-2">
                      <button onClick={handleStar} className={`rounded-full p-2 transition-colors ${selectedEmail.isStarred ? "bg-yellow-50 text-yellow-500" : "text-gray-400 hover:bg-yellow-50 hover:text-yellow-600"}`}>
                        <Star size={20} className={selectedEmail.isStarred ? "fill-current" : ""} />
                      </button>
                      <button onClick={handleTrash} className="rounded-full p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600">
                        <Trash2 size={20} />
                      </button>
                      <button onClick={handleDownload} title="Download Email" className="rounded-full p-2 text-gray-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600">
                        <Download size={20} />
                      </button>
                      <button onClick={handleMarkUnread} title="Mark Unread" className="rounded-full p-2 text-gray-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600">
                        <MoreVertical size={20} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-indigo-400 to-purple-500 text-xl font-bold text-white shadow-md">
                        {getSenderInitial(selectedEmail.sender)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900">{parseSender(selectedEmail.sender)}</span>
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                            &lt;{selectedEmail.sender.match(/<([^>]+)>/)?.[1] || selectedEmail.sender}&gt;
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                          <span>to</span>
                          <span className="font-medium text-gray-700">
                            {parseSender(selectedEmail.receiver) || "me"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(
                        selectedEmail.timestamp ? parseInt(selectedEmail.timestamp, 10) : selectedEmail.date
                      ).toLocaleString([], { dateStyle: "long", timeStyle: "short" })}
                    </div>
                  </div>
                </div>

                {showTranslate ? (
                  <div className="flex-1 overflow-hidden bg-gray-50/50">
                    <TranslateView email={selectedEmail} onClose={() => setShowTranslate(false)} />
                  </div>
                ) : showTasks ? (
                  <div className="flex-1 overflow-hidden bg-gray-50/50">
                    <TaskExtractionView email={selectedEmail} onClose={() => setShowTasks(false)} />
                  </div>
                ) : showComposeView ? (
                  <div className="flex-1 overflow-hidden bg-gray-50/50">
                    <ComposeScheduleView
                      email={selectedEmail}
                      mode={composeMode}
                      initialData={composeInitialData}
                      isSubmitting={isSending}
                      onClose={() => setShowComposeView(false)}
                      onSubmit={handleComposerSubmit}
                    />
                  </div>
                ) : showGenerate ? (
                  <div className="flex-1 overflow-hidden bg-gray-50/50">
                    <SmartEmailGeneratorView 
                      email={selectedEmail} 
                      onClose={() => setShowGenerate(false)}
                      onInsertDraft={(subject, body) => {
                        openSmartGeneratedCompose(subject, body);
                      }}
                    />
                  </div>
                ) : (
                  <div className="relative flex-1 overflow-y-auto p-4 md:p-8">
                    {selectedEmail.body ? (
                      <div className="w-full overflow-x-auto pb-4">
                        <div
                          className="prose prose-sm min-w-full max-w-none break-words whitespace-pre-wrap font-sans text-gray-700 prose-indigo [&_img]:h-auto [&_img]:max-w-full"
                          dangerouslySetInnerHTML={{ __html: selectedEmail.body }}
                        />
                      </div>
                    ) : (
                      <div className="w-full overflow-x-auto pb-4">
                        <p className="min-w-full break-words whitespace-pre-wrap text-[0.95rem] leading-relaxed text-gray-700">
                          {selectedEmail.snippet?.replace(/&#39;/g, "'").replace(/&quot;/g, '"')}
                        </p>
                      </div>
                    )}

                    {selectedEmail.attachments && selectedEmail.attachments.length > 0 && (
                      <div className="mt-8 border-t border-gray-100 pt-6">
                        <h4 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                          <Paperclip size={16} className="text-gray-500" />
                          {selectedEmail.attachments.length} Attachments
                        </h4>
                        <div className="flex flex-wrap gap-3">
                          {selectedEmail.attachments.map((att, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleDownloadAttachment(att.attachmentId, att.filename, att.mimeType)}
                              className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm transition-all hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 text-left"
                            >
                              <div className="p-1.5 bg-indigo-100 rounded text-indigo-600">
                                <Download size={14} />
                              </div>
                              <div className="flex flex-col">
                                <span className="truncate max-w-[150px]">{att.filename}</span>
                                <span className="text-[10px] text-gray-400">{Math.round(att.size / 1024)} KB</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-12 border-t border-gray-100 pt-6">
                      <button
                        onClick={handleOpenReply}
                        className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-all hover:border-indigo-300 hover:bg-gray-50 hover:text-indigo-600"
                      >
                        <Reply size={16} />
                        Reply
                      </button>
                      {!showReply ? (
                        <button
                          onClick={handleOpenReply}
                          className="flex items-center gap-2 rounded-full border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-all hover:border-indigo-300 hover:bg-gray-50 hover:text-indigo-600"
                        >
                          <Reply size={16} />
                          Reply
                        </button>
                      ) : (
                        <div className="flex flex-col gap-3">
                          <input
                            value={replySubject}
                            onChange={(e) => setReplySubject(e.target.value)}
                            placeholder="Subject"
                            className="w-full rounded-lg border border-gray-200 bg-white/50 px-4 py-2 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                          <div className="flex gap-3">
                            <input
                              value={replyCc}
                              onChange={(e) => setReplyCc(e.target.value)}
                              placeholder="Cc"
                              className="flex-1 rounded-lg border border-gray-200 bg-white/50 px-4 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            />
                            <input
                              value={replyBcc}
                              onChange={(e) => setReplyBcc(e.target.value)}
                              placeholder="Bcc"
                              className="flex-1 rounded-lg border border-gray-200 bg-white/50 px-4 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                            />
                          </div>
                          <textarea
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="Write your email reply here..."
                            className="min-h-[120px] w-full resize-none rounded-xl border border-gray-200 bg-white/50 p-4 font-sans text-gray-700 focus:border-transparent focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                          />
                          {replyAttachments.length > 0 && (
                            <div className="flex flex-wrap gap-2 px-2 pb-2">
                              {replyAttachments.map((att, idx) => (
                                <div key={idx} className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs px-2.5 py-1.5 rounded-md">
                                  <Paperclip size={12} />
                                  <span className="truncate max-w-[150px]">{att.name}</span>
                                  <button onClick={() => removeAttachment(idx)} className="text-indigo-400 hover:text-indigo-600 ml-1">
                                    <X size={14} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex justify-between items-center gap-2">
                            <div>
                               <input type="file" multiple id="file-upload" className="hidden" onChange={handleFileChange} />
                               <label htmlFor="file-upload" className="cursor-pointer flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors">
                                 <Paperclip size={16} /> Attach Files
                               </label>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => setShowReply(false)}
                                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={handleSendReply}
                                disabled={isSending}
                                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-50"
                              >
                                {isSending ? <Loader size={16} className="animate-spin" /> : <Send size={16} />}
                                Send Reply
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {!showTranslate && !showTasks && !showComposeView && !showGenerate ? (
                <div className="sticky top-0 right-0 z-20 flex h-max w-64 shrink-0 flex-col border-l border-b border-indigo-100/50 bg-indigo-50/30 shadow-sm">
                  <div className="border-b border-indigo-100/50 bg-white/40 p-6">
                    <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-indigo-900">
                      <Wand2 size={16} className="text-indigo-500" />
                      AI Actions
                    </h3>
                  </div>
                  <div className="flex flex-col gap-3 p-4">
                    <AIToolButton icon={<Send size={18} />} label="Compose Email" description="Write a fresh message" onClick={() => openComposeModal("now")} />
                    <AIToolButton icon={<Languages size={18} />} label="Translate Email" description="Convert to any language" onClick={() => { setShowTasks(false); setShowComposeView(false); setShowTranslate(true); }} />
                    <AIToolButton icon={<Wand2 size={18} />} label="Smart Generate" description="AI replies & drafts" onClick={() => setShowGenerate(true)} />
                    <AIToolButton icon={<Calendar size={18} />} label="Schedule Email" description="Compose and send later" onClick={() => openComposeModal("schedule")} />
                    <AIToolButton icon={<CheckSquare size={18} />} label="Extract Tasks" description="Find action items" onClick={() => { setShowTranslate(false); setShowComposeView(false); setShowTasks(true); }} />
                    <AIToolButton icon={<Smile size={18} />} label="Sentiment Analysis" description="Analyze tone & emotions" onClick={() => alert("Sentiment Analysis clicked")} />
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="hidden h-full flex-col items-center justify-center text-center md:flex">
              <div className="mb-6 flex h-32 w-32 items-center justify-center rounded-full border border-indigo-100/50 bg-indigo-50/50">
                <Mail size={48} className="text-indigo-300" />
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-800">No email selected</h3>
              <p className="max-w-sm text-gray-500">
                Select an email from the list to read its contents and manage your inbox.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const NavItem = ({ icon, label, active, badge, onClick }) => (
  <a
    href="#"
    onClick={(e) => {
      e.preventDefault();
      onClick?.();
    }}
    className={`group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all ${
      active
        ? "border-indigo-100 bg-indigo-50 font-medium text-indigo-700 shadow-sm"
        : "border-transparent text-gray-600 hover:bg-white/60 hover:text-indigo-600"
    }`}
  >
    <div className={`${active ? "text-indigo-600" : "text-gray-400 group-hover:text-indigo-500"} transition-colors`}>
      {icon}
    </div>
    <span className="hidden md:block">{label}</span>
    {badge !== undefined ? (
      <span className={`ml-auto hidden items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold md:flex ${
        active ? "bg-indigo-100 text-indigo-700" : "bg-gray-100 text-gray-500"
      }`}>
        {badge}
      </span>
    ) : null}
  </a>
);

const AIToolButton = ({ icon, label, description, onClick }) => (
  <button
    onClick={onClick}
    className="flex w-full flex-col rounded-xl border border-indigo-100 bg-white p-3 text-left transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
  >
    <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-indigo-700">
      {icon}
      <span>{label}</span>
    </div>
    <span className="text-xs text-gray-500">{description}</span>
  </button>
);

export default Dashboard;
