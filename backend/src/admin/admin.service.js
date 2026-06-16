import { supabase, supabaseAdmin } from "../config/supabase.js";
import { approveApiKeyRequest, rejectApiKeyRequest } from "../api_keys/apiKey.service.js";

const db = supabaseAdmin || supabase;
const APP_TIME_ZONE = "Asia/Kolkata";

const buildProfileMap = async (ids) => {
  const uniqueIds = [...new Set((ids || []).filter(Boolean))];
  if (uniqueIds.length === 0) return {};

  const { data, error } = await db
    .from("profiles")
    .select("id, name, role, status")
    .in("id", uniqueIds);

  if (error || !data) return {};

  return data.reduce((acc, profile) => {
    acc[profile.id] = profile;
    return acc;
  }, {});
};

const getDateKeyInTimeZone = (value) => {
  if (!value) return "";

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
};

export const getStats = async () => {
  try {
    const [
      { count: totalUsers, error: userError },
      { data: aiOutputs, error: aiError },
      { count: pendingApiRequests, error: apiError },
    ] = await Promise.all([
      db.from("profiles").select("*", { count: "exact", head: true }),
      db.from("ai_outputs").select("tokens_used"),
      db
        .from("api_key_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);

    if (userError) return { error: userError.message };
    if (aiError) return { error: aiError.message };
    if (apiError) return { error: apiError.message };

    return {
      totalUsers: totalUsers || 0,
      totalEmails: (aiOutputs || []).length,
      totalTokensUsed: (aiOutputs || []).reduce((sum, row) => sum + Number(row.tokens_used || 0), 0),
      pendingApiRequests: pendingApiRequests || 0,
    };
  } catch (error) {
    return { error: error.message };
  }
};

export const getAllUsers = async ({ search = "", role = "", status = "" } = {}) => {
  let query = db
    .from("profiles")
    .select("id, name, role, status, created_at")
    .order("created_at", { ascending: false });

  if (role) query = query.eq("role", role);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return { error: error.message };

  const normalizedSearch = search.trim().toLowerCase();
  const filteredUsers = normalizedSearch
    ? (data || []).filter((user) =>
        String(user.name || "").toLowerCase().includes(normalizedSearch) ||
        String(user.id || "").toLowerCase().includes(normalizedSearch)
      )
    : (data || []);

  const { data: apiKeys, error: keyError } = await db
    .from("api_keys")
    .select("user_id, token_limit, tokens_used, status");

  if (keyError) return { error: keyError.message };

  const apiKeyMap = (apiKeys || []).reduce((acc, row) => {
    acc[row.user_id] = row;
    return acc;
  }, {});

  return {
    data: filteredUsers.map((user) => ({
      ...user,
      api_key: apiKeyMap[user.id] || null,
    })),
  };
};

export const updateUserStatus = async (userId, status, actorId) => {
  const { data: existing, error: fetchError } = await db
    .from("profiles")
    .select("id, role")
    .eq("id", userId)
    .single();

  if (fetchError || !existing) {
    return { error: "User profile not found." };
  }

  if (existing.role === "super_admin") {
    return { error: "Super admin status cannot be changed here." };
  }

  if (status === "inactive" && actorId && actorId === userId) {
    return { error: "You cannot deactivate your own account." };
  }

  const { error } = await db
    .from("profiles")
    .update({ status })
    .eq("id", userId);

  if (error) return { error: error.message };

  return { message: `User ${status} successfully.` };
};

export const getApiKeyRequests = async ({ status = "", userId = "" } = {}) => {
  let query = db
    .from("api_key_requests")
    .select("id, user_id, status, reviewed_by, requested_at, reviewed_at")
    .order("requested_at", { ascending: false });

  if (status) query = query.eq("status", status);
  if (userId) query = query.eq("user_id", userId);

  const { data: requests, error } = await query;
  if (error) return { error: error.message };

  const profiles = await buildProfileMap([
    ...(requests || []).map((row) => row.user_id),
    ...(requests || []).map((row) => row.reviewed_by),
  ]);

  return {
    data: (requests || []).map((row) => ({
      ...row,
      requester: profiles[row.user_id] || null,
      reviewer: profiles[row.reviewed_by] || null,
    })),
  };
};

export const updateApiKeyRequest = async (requestId, status, reviewerId) => {
  if (status === "approved") {
    return approveApiKeyRequest(requestId, reviewerId);
  }

  return rejectApiKeyRequest(requestId, reviewerId);
};

export const getActivityLogs = async ({
  userId = "",
  featureType = "",
  dateFrom = "",
  dateTo = "",
  search = "",
} = {}) => {
  let query = db
    .from("ai_outputs")
    .select("id, user_id, prompt, response, model_name, tokens_used, feature_type, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (userId) query = query.eq("user_id", userId);
  if (featureType) query = query.eq("feature_type", featureType);

  const { data: logs, error } = await query;
  if (error) return { error: error.message };

  const profiles = await buildProfileMap((logs || []).map((row) => row.user_id));
  const normalizedSearch = search.trim().toLowerCase();

  return {
    data: (logs || [])
      .map((row) => ({
        ...row,
        user_name: profiles[row.user_id]?.name || "Unknown",
      }))
      .filter((row) => {
        const localDateKey = getDateKeyInTimeZone(row.created_at);
        if (dateFrom && localDateKey < dateFrom) return false;
        if (dateTo && localDateKey > dateTo) return false;

        if (!normalizedSearch) return true;

        return [
          row.user_name,
          row.prompt,
          row.response,
          row.feature_type,
          row.model_name,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedSearch));
      }),
  };
};

export const getFilterOptions = async () => {
  const [
    { data: profiles, error: profilesError },
    { data: aiOutputs, error: aiError },
    { data: apiKeyRequests, error: requestsError },
  ] = await Promise.all([
    db.from("profiles").select("id, name, role, status").order("name", { ascending: true }),
    db.from("ai_outputs").select("feature_type").order("feature_type", { ascending: true }),
    db.from("api_key_requests").select("status"),
  ]);

  if (profilesError) return { error: profilesError.message };
  if (aiError) return { error: aiError.message };
  if (requestsError) return { error: requestsError.message };

  return {
    users: (profiles || []).map((profile) => ({
      id: profile.id,
      name: profile.name || profile.id,
    })),
    userRoles: [...new Set((profiles || []).map((profile) => profile.role).filter(Boolean))],
    userStatuses: [...new Set((profiles || []).map((profile) => profile.status).filter(Boolean))],
    featureTypes: [...new Set((aiOutputs || []).map((row) => row.feature_type).filter(Boolean))],
    requestStatuses: [...new Set((apiKeyRequests || []).map((row) => row.status).filter(Boolean))],
  };
};
