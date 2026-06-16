import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  KeyRound,
  Loader,
  LogOut,
  Menu,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import AdminLogDetailView from "../components/AdminLogDetailView";
import { formatLogDate, getLogPreview } from "../utils/adminLogFormat";
import { supabase } from "../config/supabase";

const API_BASE = "http://localhost:5000/api";

const defaultLogFilters = {
  search: "",
  userId: "",
  featureType: "",
  dateFrom: "",
  dateTo: "",
};

const defaultUserFilters = {
  search: "",
  role: "",
  status: "",
};

const defaultRequestFilters = {
  status: "",
  userId: "",
};

const AdminDashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [userRole, setUserRole] = useState("admin");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEmails: 0,
    totalTokensUsed: 0,
    pendingApiRequests: 0,
  });
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [apiRequests, setApiRequests] = useState([]);
  const [analytics, setAnalytics] = useState({
    stats: { totalUsers: 0, totalEmails: 0, totalTokensUsed: 0, activeApiKeys: 0 },
    emailsPerDay: [],
    tokenUsageTrends: [],
    apiKeyStatusBreakdown: [],
  });
  const [apiKeys, setApiKeys] = useState([]);
  const [userFilters, setUserFilters] = useState(defaultUserFilters);
  const [draftUserFilters, setDraftUserFilters] = useState(defaultUserFilters);
  const [logFilters, setLogFilters] = useState(defaultLogFilters);
  const [draftLogFilters, setDraftLogFilters] = useState(defaultLogFilters);
  const [requestFilters, setRequestFilters] = useState(defaultRequestFilters);
  const [draftRequestFilters, setDraftRequestFilters] = useState(defaultRequestFilters);
  const [filterOptions, setFilterOptions] = useState({
    users: [],
    userRoles: [],
    userStatuses: [],
    featureTypes: [],
    requestStatuses: [],
  });
  const [tokenLimitDrafts, setTokenLimitDrafts] = useState({});
  const [apiKeyDrafts, setApiKeyDrafts] = useState({});
  const [pageError, setPageError] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  const navigate = useNavigate();
  const token = localStorage.getItem("supabase_access_token");

  const apiConfig = useMemo(
    () => ({
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),
    [token]
  );

  const currentUserId = useMemo(() => {
    if (!token) return "";

    try {
      const encodedPayload = token.split(".")[1];
      if (!encodedPayload) return "";

      const normalizedPayload = encodedPayload
        .replace(/-/g, "+")
        .replace(/_/g, "/")
        .padEnd(Math.ceil(encodedPayload.length / 4) * 4, "=");
      const payload = JSON.parse(atob(normalizedPayload));
      return payload?.sub || "";
    } catch {
      return "";
    }
  }, [token]);

  const roleTabs = useMemo(() => {
    const baseTabs = [
      { id: "dashboard", label: "Dashboard", icon: Activity },
      { id: "users", label: "Users", icon: Users },
      { id: "logs", label: "AI Logs", icon: Activity },
      { id: "requests", label: "API Requests", icon: KeyRound },
    ];

    if (userRole === "super_admin") {
      baseTabs.push(
        { id: "analytics", label: "Analytics", icon: BarChart3 },
        { id: "api-keys", label: "API Keys", icon: ShieldAlert }
      );
    }

    return baseTabs;
  }, [userRole]);

  const loadStats = useCallback(async () => {
    const response = await axios.get(`${API_BASE}/admin/stats`, apiConfig);
    setStats(response.data);
  }, [apiConfig]);

  const loadFilterOptions = useCallback(async () => {
    const response = await axios.get(`${API_BASE}/admin/filter-options`, apiConfig);
    setFilterOptions({
      users: response.data.users || [],
      userRoles: response.data.userRoles || [],
      userStatuses: response.data.userStatuses || [],
      featureTypes: response.data.featureTypes || [],
      requestStatuses: response.data.requestStatuses || [],
    });
  }, [apiConfig]);

  const loadUsers = useCallback(async () => {
    const response = await axios.get(`${API_BASE}/admin/users`, {
      ...apiConfig,
      params: {
        search: userFilters.search || undefined,
        role: userFilters.role || undefined,
        status: userFilters.status || undefined,
      },
    });

    const rows = response.data.data || [];
    setUsers(rows);
    setTokenLimitDrafts((current) => {
      const next = { ...current };
      rows.forEach((user) => {
        next[user.id] = user.api_key?.token_limit ?? next[user.id] ?? 0;
      });
      return next;
    });
  }, [apiConfig, userFilters]);

  const loadLogs = useCallback(async () => {
    const response = await axios.get(`${API_BASE}/admin/ai-logs`, {
      ...apiConfig,
      params: {
        search: logFilters.search || undefined,
        userId: logFilters.userId || undefined,
        featureType: logFilters.featureType || undefined,
        dateFrom: logFilters.dateFrom || undefined,
        dateTo: logFilters.dateTo || undefined,
      },
    });

    setLogs(response.data.data || []);
  }, [apiConfig, logFilters]);

  const loadApiRequests = useCallback(async () => {
    const response = await axios.get(`${API_BASE}/admin/api-key-requests`, {
      ...apiConfig,
      params: {
        status: requestFilters.status || undefined,
        userId: requestFilters.userId || undefined,
      },
    });

    setApiRequests(response.data.data || []);
  }, [apiConfig, requestFilters]);

  const loadAnalytics = useCallback(async () => {
    if (userRole !== "super_admin") return;

    const response = await axios.get(`${API_BASE}/superadmin/analytics`, apiConfig);
    setAnalytics(response.data);
  }, [apiConfig, userRole]);

  const loadApiKeys = useCallback(async () => {
    if (userRole !== "super_admin") return;

    const response = await axios.get(`${API_BASE}/superadmin/api-keys`, apiConfig);
    const rows = response.data.data || [];
    setApiKeys(rows);
    setApiKeyDrafts((current) => {
      const next = { ...current };
      rows.forEach((row) => {
        next[row.user_id] = next[row.user_id] ?? "";
      });
      return next;
    });
  }, [apiConfig, userRole]);

  const refreshCurrentTab = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      await Promise.all([loadStats(), loadFilterOptions()]);

      if (activeTab === "users") await loadUsers();
      if (activeTab === "logs") await loadLogs();
      if (activeTab === "requests") await loadApiRequests();
      if (activeTab === "analytics") await loadAnalytics();
      if (activeTab === "api-keys") await loadApiKeys();
    } catch (error) {
      setPageError(error.response?.data?.error || "Failed to load admin data.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, loadApiKeys, loadApiRequests, loadAnalytics, loadFilterOptions, loadLogs, loadStats, loadUsers]);

  useEffect(() => {
    const role = localStorage.getItem("user_role");
    setUserRole(role || "admin");

    if (!token) {
      navigate("/login");
      return;
    }

    if (role !== "admin" && role !== "super_admin") {
      navigate("/dashboard");
      return;
    }

    void refreshCurrentTab();
  }, [navigate, refreshCurrentTab, token]);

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

  const handleStatusChange = async (userId, status) => {
    try {
      await axios.patch(`${API_BASE}/admin/users/${userId}/status`, { status }, apiConfig);
      await Promise.all([loadUsers(), loadStats(), loadFilterOptions()]);
    } catch (error) {
      alert(error.response?.data?.error || "Failed to update user status.");
    }
  };

  const handleRoleChange = async (userId, role) => {
    try {
      await axios.put(`${API_BASE}/superadmin/roles/${userId}`, { role }, apiConfig);
      await Promise.all([loadUsers(), loadStats(), loadFilterOptions()]);
    } catch (error) {
      alert(error.response?.data?.error || "Failed to update user role.");
    }
  };

  const handleTokenLimitSave = async (userId) => {
    try {
      await axios.put(
        `${API_BASE}/superadmin/token-limit/${userId}`,
        { tokenLimit: Number(tokenLimitDrafts[userId] || 0) },
        apiConfig
      );
      await Promise.all([loadUsers(), loadApiKeys(), loadAnalytics()]);
    } catch (error) {
      alert(error.response?.data?.error || "Failed to update token limit.");
    }
  };

  const handleApiKeySave = async (userId) => {
    if (!String(apiKeyDrafts[userId] || "").trim()) {
      alert("Please enter an API key before saving.");
      return;
    }

    try {
      await axios.put(
        `${API_BASE}/superadmin/api-keys/${userId}`,
        { apiKey: apiKeyDrafts[userId] || "" },
        apiConfig
      );
      setApiKeyDrafts((current) => ({ ...current, [userId]: "" }));
      await Promise.all([loadApiKeys(), loadUsers(), loadStats(), loadAnalytics()]);
    } catch (error) {
      alert(error.response?.data?.error || "Failed to save API key.");
    }
  };

  const handleRequestDecision = async (requestId, status) => {
    try {
      await axios.patch(`${API_BASE}/admin/api-key-requests/${requestId}`, { status }, apiConfig);
      await Promise.all([loadApiRequests(), loadStats(), loadApiKeys(), loadAnalytics(), loadUsers()]);
    } catch (error) {
      alert(error.response?.data?.error || "Failed to update API request.");
    }
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      <SummaryCards stats={stats} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Role Access">
          <p className="text-sm text-gray-600">
            Admin users can review accounts, logs, and API requests. Super admins can also change roles,
            manage token limits, inspect API keys, and review analytics trends.
          </p>
        </Panel>
        <Panel title="Queue Health">
          <div className="space-y-3">
            <StatRow label="Pending API requests" value={stats.pendingApiRequests} />
            <StatRow label="Total registered users" value={stats.totalUsers} />
            <StatRow label="Tokens consumed" value={stats.totalTokensUsed} />
          </div>
        </Panel>
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className="space-y-5">
      <Panel title="User Filters">
        <div className="grid gap-3 md:grid-cols-4">
          <FilterInput
            value={draftUserFilters.search}
            placeholder="Search by name or id"
            onChange={(value) => setDraftUserFilters((current) => ({ ...current, search: value }))}
          />
          <FilterSelect
            value={draftUserFilters.role}
            onChange={(value) => setDraftUserFilters((current) => ({ ...current, role: value }))}
            options={[
              { value: "", label: "All roles" },
              ...filterOptions.userRoles.map((role) => ({
                value: role,
                label: role,
              })),
            ]}
          />
          <FilterSelect
            value={draftUserFilters.status}
            onChange={(value) => setDraftUserFilters((current) => ({ ...current, status: value }))}
            options={[
              { value: "", label: "All statuses" },
              ...filterOptions.userStatuses.map((status) => ({
                value: status,
                label: status,
              })),
            ]}
          />
          <button
            onClick={() => setUserFilters({ ...draftUserFilters })}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Apply Filters
          </button>
        </div>
      </Panel>

      <DataTable
        columns={[
          "User",
          "Role",
          "Status",
          //"Token Limit",
          userRole === "super_admin" ? "Actions" : "Admin Actions",
        ]}
      >
        {users.map((user) => (
          <tr key={user.id} className="border-t border-gray-100">
            <td className="px-4 py-3">
              <div className="font-semibold text-gray-900">{user.name || "Unnamed User"}</div>
              <div className="text-xs text-gray-500">{user.id}</div>
            </td>
            <td className="px-4 py-3">
              {userRole === "super_admin" && user.role !== "super_admin" ? (
                <select
                  value={user.role}
                  onChange={(event) => void handleRoleChange(user.id, event.target.value)}
                  className="rounded-lg border border-gray-200 px-3 py-2 text-sm"
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              ) : (
                <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold uppercase text-gray-700">
                  {user.role}
                </span>
              )}
            </td>
            <td className="px-4 py-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                  user.status === "active"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {user.status}
              </span>
            </td>
            {/* <td className="px-4 py-3">
              {userRole === "super_admin" ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={tokenLimitDrafts[user.id] ?? 0}
                    onChange={(event) =>
                      setTokenLimitDrafts((current) => ({
                        ...current,
                        [user.id]: event.target.value,
                      }))
                    }
                    className="w-28 rounded-lg border border-gray-200 px-3 py-2 text-sm"
                  />
                  <button
                    onClick={() => void handleTokenLimitSave(user.id)}
                    className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <span className="text-sm text-gray-600">{user.api_key?.token_limit ?? "Not set"}</span>
              )}
            </td> */}
            <td className="px-4 py-3">
              {user.role === "super_admin" ? (
                <span className="text-sm text-gray-400">Protected</span>
              ) : user.id === currentUserId && user.status === "active" ? (
                <span className="text-sm text-gray-400">You cannot deactivate yourself</span>
              ) : (
                <button
                  onClick={() =>
                    void handleStatusChange(user.id, user.status === "active" ? "inactive" : "active")
                  }
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                    user.status === "active"
                      ? "bg-red-100 text-red-700"
                      : "bg-emerald-100 text-emerald-700"
                  }`}
                >
                  {user.status === "active" ? "Deactivate" : "Activate"}
                </button>
              )}
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );

  const renderLogs = () => (
    <div className="space-y-5">
      <Panel title="Log Filters">
        <div className="grid gap-3 md:grid-cols-5">
          <FilterInput
            value={draftLogFilters.search}
            placeholder="Prompt, response, model"
            onChange={(value) => setDraftLogFilters((current) => ({ ...current, search: value }))}
          />
          <FilterSelect
            value={draftLogFilters.userId}
            onChange={(value) => setDraftLogFilters((current) => ({ ...current, userId: value }))}
            options={[
              { value: "", label: "All users" },
              ...filterOptions.users.map((user) => ({ value: user.id, label: user.name || user.id })),
            ]}
          />
          <FilterSelect
            value={draftLogFilters.featureType}
            onChange={(value) => setDraftLogFilters((current) => ({ ...current, featureType: value }))}
            options={[
              { value: "", label: "All features" },
              ...filterOptions.featureTypes.map((type) => ({ value: type, label: type })),
            ]}
          />
          <input
            type="date"
            value={draftLogFilters.dateFrom}
            onChange={(event) => setDraftLogFilters((current) => ({ ...current, dateFrom: event.target.value }))}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
          />
          <input
            type="date"
            value={draftLogFilters.dateTo}
            onChange={(event) => setDraftLogFilters((current) => ({ ...current, dateTo: event.target.value }))}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
          />
        </div>
        <div className="mt-3 flex gap-3">
          <button
            onClick={() => setLogFilters({ ...draftLogFilters })}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Apply Filters
          </button>
          <button
            onClick={() => {
              setDraftLogFilters(defaultLogFilters);
              setLogFilters(defaultLogFilters);
            }}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700"
          >
            Reset
          </button>
        </div>
      </Panel>

      <DataTable columns={["User", "Feature", "Tokens", "Prompt", "Response", "Date", "Action"]}>
        {logs.map((log) => (
          <tr key={log.id} className="border-t border-gray-100 align-top">
            <td className="px-4 py-3">
              <div className="font-semibold text-gray-900">{log.user_name}</div>
              <div className="text-xs text-gray-500">{log.user_id}</div>
            </td>
            <td className="px-4 py-3 text-sm text-gray-700">{log.feature_type}</td>
            <td className="px-4 py-3 text-sm text-gray-700">{log.tokens_used || 0}</td>
            <td className="max-w-xs px-4 py-3 text-sm text-gray-600">
              <div className="max-w-xs whitespace-pre-wrap break-words">
                {getLogPreview(log.prompt)}
              </div>
            </td>
            <td className="max-w-xs px-4 py-3 text-sm text-gray-600">
              <div className="max-w-xs whitespace-pre-wrap break-words">
                {getLogPreview(log.response)}
              </div>
            </td>
            <td className="px-4 py-3 text-sm text-gray-500">
              {formatLogDate(log.created_at)}
            </td>
            <td className="px-4 py-3">
              <button
                onClick={() => setSelectedLog(log)}
                className="rounded-lg bg-indigo-100 px-3 py-2 text-xs font-semibold text-indigo-700"
              >
                View Full Log
              </button>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );

  const renderRequests = () => (
    <div className="space-y-5">
      <Panel title="Request Filters">
        <div className="grid gap-3 md:grid-cols-3">
          <FilterSelect
            value={draftRequestFilters.status}
            onChange={(value) => setDraftRequestFilters((current) => ({ ...current, status: value }))}
            options={[
              { value: "", label: "All statuses" },
              ...filterOptions.requestStatuses.map((status) => ({
                value: status,
                label: status,
              })),
            ]}
          />
          <FilterSelect
            value={draftRequestFilters.userId}
            onChange={(value) => setDraftRequestFilters((current) => ({ ...current, userId: value }))}
            options={[
              { value: "", label: "All users" },
              ...filterOptions.users.map((user) => ({ value: user.id, label: user.name || user.id })),
            ]}
          />
          <button
            onClick={() => setRequestFilters({ ...draftRequestFilters })}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Apply Filters
          </button>
        </div>
      </Panel>

      <DataTable columns={["Requester", "Status", "Requested", "Reviewed By", "Actions"]}>
        {apiRequests.map((request) => (
          <tr key={request.id} className="border-t border-gray-100">
            <td className="px-4 py-3">
              <div className="font-semibold text-gray-900">{request.requester?.name || "Unknown"}</div>
              <div className="text-xs text-gray-500">{request.user_id}</div>
            </td>
            <td className="px-4 py-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                  request.status === "approved"
                    ? "bg-emerald-100 text-emerald-700"
                    : request.status === "rejected"
                      ? "bg-red-100 text-red-700"
                      : "bg-amber-100 text-amber-700"
                }`}
              >
                {request.status}
              </span>
            </td>
            <td className="px-4 py-3 text-sm text-gray-500">
              {formatLogDate(request.requested_at)}
            </td>
            <td className="px-4 py-3 text-sm text-gray-600">
              {request.reviewer?.name || "Not reviewed"}
            </td>
            <td className="px-4 py-3">
              {request.status === "pending" && userRole === "super_admin" ? (
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab("api-keys")}
                    className="rounded-lg bg-indigo-100 px-3 py-2 text-xs font-semibold text-indigo-700"
                  >
                    Paste Key
                  </button>
                  <button
                    onClick={() => void handleRequestDecision(request.id, "rejected")}
                    className="rounded-lg bg-red-100 px-3 py-2 text-xs font-semibold text-red-700"
                  >
                    Reject
                  </button>
                </div>
              ) : request.status === "pending" ? (
                <span className="text-sm text-gray-400">View only</span>
              ) : (
                <span className="text-sm text-gray-400">Completed</span>
              )}
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );

  const renderAnalytics = () => (
    <div className="space-y-6">
      <SummaryCards stats={analytics.stats} analyticsMode />
      <div className="grid gap-6 lg:grid-cols-2">
        <TrendPanel title="Emails Per Day" rows={analytics.emailsPerDay} />
        <TrendPanel title="Token Usage Trends" rows={analytics.tokenUsageTrends} />
      </div>
      <Panel title="API Key Status Breakdown">
        <div className="grid gap-3 md:grid-cols-3">
          {analytics.apiKeyStatusBreakdown.map((item) => (
            <div key={item.status} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
              <div className="text-xs font-semibold uppercase text-gray-500">{item.status}</div>
              <div className="mt-2 text-2xl font-bold text-gray-900">{item.count}</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );

  const renderApiKeys = () => (
    <div className="space-y-5">
      <Panel title="Manual API Key Assignment">
        <p className="text-sm text-gray-600">
          Super admin can paste or replace a real Groq API key for listed users. If the user has a pending API key request, saving the key will approve it automatically.
        </p>
      </Panel>

      {/* <DataTable columns={["User", "Role", "Status", "Token Limit", "Tokens Used", "Stored Key", "Paste / Replace Key"]}> */}
      <DataTable columns={["User", "Role", "Status",  "Stored Key", "Paste new  Key"]}>
        {apiKeys.map((item) => (
          <tr key={item.user_id} className="border-t border-gray-100 align-top">
            <td className="px-4 py-3">
              <div className="font-semibold text-gray-900">{item.user_name}</div>
              <div className="text-xs text-gray-500">{item.user_id}</div>
            </td>
            <td className="px-4 py-3 text-sm text-gray-700">{item.user_role}</td>
            <td className="px-4 py-3 text-sm text-gray-700">{item.status}</td>
            {/* <td className="px-4 py-3 text-sm text-gray-700">{item.token_limit ?? 0}</td>
            <td className="px-4 py-3 text-sm text-gray-700">{item.tokens_used ?? 0}</td> */}
            <td className="px-4 py-3 text-sm text-gray-500">{item.key_preview || "No key saved"}</td>
            <td className="px-4 py-3">
              <div className="flex min-w-[280px] items-start gap-2">
                <input
                  type="password"
                  value={apiKeyDrafts[item.user_id] ?? ""}
                  onChange={(event) =>
                    setApiKeyDrafts((current) => ({
                      ...current,
                      [item.user_id]: event.target.value,
                    }))
                  }
                  placeholder="Paste Groq API key"
                  className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm"
                />
                <button
                  onClick={() => void handleApiKeySave(item.user_id)}
                  className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"
                >
                  Save Key
                </button>
              </div>
              <div className="mt-2 text-xs text-gray-500">
                {item.has_pending_request ? "Pending request found. Saving key will approve it." : "No pending request. Saving will activate or replace the key directly."}
              </div>
            </td>
          </tr>
        ))}
      </DataTable>
    </div>
  );

  const renderContent = () => {
    if (activeTab === "dashboard") return renderDashboard();
    if (activeTab === "users") return renderUsers();
    if (activeTab === "logs") return renderLogs();
    if (activeTab === "requests") return renderRequests();
    if (activeTab === "analytics") return userRole === "super_admin" ? renderAnalytics() : renderDashboard();
    if (activeTab === "api-keys") return userRole === "super_admin" ? renderApiKeys() : renderDashboard();
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {selectedLog ? (
        <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm p-4">
          <AdminLogDetailView log={selectedLog} onClose={() => setSelectedLog(null)} />
        </div>
      ) : null}

      {sidebarOpen && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="flex min-h-screen">
        <aside
          className={`fixed inset-y-0 left-0 z-30 w-72 border-r border-slate-200 bg-white shadow-xl transition-transform md:static md:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
            <div>
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-slate-900 p-2 text-white">
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <div className="font-bold text-slate-900">Control Center</div>
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-500">{userRole}</div>
                </div>
              </div>
            </div>
            <button className="rounded-lg p-2 md:hidden" onClick={() => setSidebarOpen(false)}>
              <X size={20} />
            </button>
          </div>

          <nav className="space-y-2 px-4 py-6">
            {roleTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                  activeTab === tab.id
                    ? "bg-slate-900 text-white shadow-lg"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <tab.icon size={18} />
                <span className="font-medium">{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-auto border-t border-slate-100 px-4 py-4">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-slate-600 transition hover:bg-red-50 hover:text-red-700"
            >
              <LogOut size={18} />
              <span className="font-medium">Logout</span>
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
            <div className="flex items-center justify-between px-6 py-4">
              <div className="flex items-center gap-4">
                <button className="rounded-xl border border-slate-200 p-2 md:hidden" onClick={() => setSidebarOpen(true)}>
                  <Menu size={20} />
                </button>
                <div>
                  <h1 className="text-2xl font-bold text-slate-900">
                    {roleTabs.find((tab) => tab.id === activeTab)?.label || "Dashboard"}
                  </h1>
                  <p className="text-sm text-slate-500">Role-separated admin operations backed by your PostgreSQL schema.</p>
                </div>
              </div>
              <button
                onClick={() => void refreshCurrentTab()}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Refresh
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-7xl px-6 py-6">
            {pageError ? (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {pageError}
              </div>
            ) : null}

            {loading ? (
              <div className="flex h-64 items-center justify-center">
                <Loader size={28} className="animate-spin text-slate-500" />
              </div>
            ) : (
              renderContent()
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

const SummaryCards = ({ stats, analyticsMode = false }) => {
  const cards = analyticsMode
    ? [
        { label: "Total Users", value: stats.totalUsers || 0 },
        { label: "Emails Performed", value: stats.totalEmails || 0 },
        { label: "Tokens Used", value: stats.totalTokensUsed || 0 },
        { label: "Active API Keys", value: stats.activeApiKeys || 0 },
      ]
    : [
        { label: "Total Users", value: stats.totalUsers || 0 },
        { label: "Total Emails", value: stats.totalEmails || 0 },
        { label: "Total Tokens Used", value: stats.totalTokensUsed || 0 },
        { label: "Pending API Requests", value: stats.pendingApiRequests || 0 },
      ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{card.label}</div>
          <div className="mt-3 text-3xl font-bold text-slate-900">{Number(card.value).toLocaleString()}</div>
        </div>
      ))}
    </div>
  );
};

const Panel = ({ title, children }) => (
  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
    <h2 className="mb-4 text-lg font-bold text-slate-900">{title}</h2>
    {children}
  </section>
);

const DataTable = ({ columns, children }) => (
  <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
    <div className="overflow-x-auto">
      <table className="min-w-full">
        <thead className="bg-slate-50">
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.16em] text-slate-500"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  </div>
);

const TrendPanel = ({ title, rows }) => (
  <Panel title={title}>
    <div className="space-y-3">
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">No records available.</p>
      ) : (
        rows.map((row) => (
          <div key={row.date} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
            <span className="text-sm font-medium text-slate-600">{row.date}</span>
            <span className="text-sm font-bold text-slate-900">{Number(row.value).toLocaleString()}</span>
          </div>
        ))
      )}
    </div>
  </Panel>
);

const StatRow = ({ label, value }) => (
  <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
    <span className="text-sm text-slate-600">{label}</span>
    <span className="text-sm font-bold text-slate-900">{Number(value).toLocaleString()}</span>
  </div>
);

const FilterInput = ({ value, placeholder, onChange }) => (
  <label className="relative block">
    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm"
    />
  </label>
);

const FilterSelect = ({ value, onChange, options }) => (
  <select
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
  >
    {options.map((option) => (
      <option key={`${option.value}-${option.label}`} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

export default AdminDashboard;
