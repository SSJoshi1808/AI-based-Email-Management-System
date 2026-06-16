import { supabase, supabaseAdmin } from "../config/supabase.js";

const db = supabaseAdmin || supabase;

const mapProfilesById = async (ids) => {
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

const groupRowsByDate = (rows, valueSelector) => {
  const grouped = new Map();

  for (const row of rows || []) {
    const rawDate = row.created_at ? new Date(row.created_at) : null;
    if (!rawDate || Number.isNaN(rawDate.getTime())) continue;

    const day = rawDate.toISOString().slice(0, 10);
    const current = grouped.get(day) || 0;
    grouped.set(day, current + Number(valueSelector(row) || 0));
  }

  return [...grouped.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, value }));
};

export const updateUserRole = async (userId, role) => {
  const { data: existing, error: fetchError } = await db
    .from("profiles")
    .select("id, role")
    .eq("id", userId)
    .single();

  if (fetchError || !existing) {
    return { error: "User profile not found." };
  }

  if (existing.role === "super_admin") {
    return { error: "Super admin role cannot be changed from this dashboard." };
  }

  const { error } = await db
    .from("profiles")
    .update({ role })
    .eq("id", userId);

  if (error) return { error: error.message };

  return { message: `User role updated to ${role}.` };
};

export const updateTokenLimit = async (userId, tokenLimit) => {
  const { data: existingRows, error: fetchError } = await db
    .from("api_keys")
    .select("id")
    .eq("user_id", userId);

  if (fetchError) return { error: fetchError.message };

  if ((existingRows || []).length > 0) {
    const { error } = await db
      .from("api_keys")
      .update({ token_limit: tokenLimit })
      .eq("user_id", userId);

    if (error) return { error: error.message };
  } else {
    const { error } = await db
      .from("api_keys")
      .insert({
        user_id: userId,
        token_limit: tokenLimit,
        tokens_used: 0,
        status: "expired",
      });

    if (error) return { error: error.message };
  }

  return { message: "Token limit updated successfully." };
};

export const saveUserApiKey = async (userId, apiKey, reviewerId) => {
  const trimmedKey = String(apiKey || "").trim();
  if (!trimmedKey) {
    return { error: "API key is required." };
  }

  const { data: pendingRequests, error: requestError } = await db
    .from("api_key_requests")
    .select("id, user_id, status")
    .eq("user_id", userId)
    .eq("status", "pending")
    .order("requested_at", { ascending: false });

  if (requestError) return { error: requestError.message };

  const { data: existingRows, error: fetchError } = await db
    .from("api_keys")
    .select("id")
    .eq("user_id", userId);

  if (fetchError) return { error: fetchError.message };

  const mutation = (existingRows || []).length > 0
    ? db
        .from("api_keys")
        .update({ encrypted_key: trimmedKey, status: "active" })
        .eq("user_id", userId)
    : db
        .from("api_keys")
        .insert({
          user_id: userId,
          encrypted_key: trimmedKey,
          status: "active",
          token_limit: 0,
          tokens_used: 0,
        });

  const { error } = await mutation;
  if (error) return { error: error.message };

  const hasPendingRequest = Boolean((pendingRequests || []).length);

  if (hasPendingRequest) {
    const { error: approveError } = await db
      .from("api_key_requests")
      .update({
        status: "approved",
        reviewed_by: reviewerId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("user_id", userId)
      .eq("status", "pending");

    if (approveError) return { error: approveError.message };
  }

  return {
    message: hasPendingRequest
      ? "API key saved, activated, and pending request approved successfully."
      : "API key saved and activated successfully.",
  };
};

export const getApiKeys = async () => {
  const { data, error } = await db
    .from("api_keys")
    .select("user_id, encrypted_key, token_limit, tokens_used, status")
    .order("user_id", { ascending: true });

  if (error) return { error: error.message };

  const { data: pendingRequests, error: pendingError } = await db
    .from("api_key_requests")
    .select("id, user_id, status, requested_at")
    .eq("status", "pending")
    .order("requested_at", { ascending: false });

  if (pendingError) return { error: pendingError.message };

  const allUserIds = [
    ...(data || []).map((row) => row.user_id),
    ...(pendingRequests || []).map((row) => row.user_id),
  ];
  const profilesById = await mapProfilesById(allUserIds);
  const apiKeyMap = (data || []).reduce((acc, row) => {
    acc[row.user_id] = row;
    return acc;
  }, {});
  const pendingMap = (pendingRequests || []).reduce((acc, row) => {
    acc[row.user_id] = row;
    return acc;
  }, {});
  const combinedUserIds = [...new Set(allUserIds)];

  return {
    data: combinedUserIds.map((userId) => {
      const row = apiKeyMap[userId] || null;
      const pendingRequest = pendingMap[userId] || null;

      return {
        user_id: userId,
        encrypted_key: row?.encrypted_key || null,
        token_limit: row?.token_limit ?? 0,
        tokens_used: row?.tokens_used ?? 0,
        status: row?.status || (pendingRequest ? "pending_request" : "expired"),
        user_name: profilesById[userId]?.name || "Unknown",
        user_role: profilesById[userId]?.role || "user",
        key_preview: row?.encrypted_key ? `${String(row.encrypted_key).slice(0, 10)}...` : "",
        has_pending_request: Boolean(pendingRequest),
        pending_request_id: pendingRequest?.id || null,
      };
    }),
  };
};

export const getAnalytics = async () => {
  const [{ count: totalUsers, error: userError }, { data: aiRows, error: aiError }, apiKeysResult] =
    await Promise.all([
      db.from("profiles").select("*", { count: "exact", head: true }),
      db
        .from("ai_outputs")
        .select("created_at, tokens_used")
        .order("created_at", { ascending: true }),
      db
        .from("api_keys")
        .select("status, tokens_used, token_limit, user_id"),
    ]);

  if (userError) return { error: userError.message };
  if (aiError) return { error: aiError.message };
  if (apiKeysResult.error) return { error: apiKeysResult.error.message };

  const aiOutputs = aiRows || [];
  const apiKeys = apiKeysResult.data || [];

  return {
    stats: {
      totalUsers: totalUsers || 0,
      totalEmails: aiOutputs.length,
      totalTokensUsed: aiOutputs.reduce((sum, row) => sum + Number(row.tokens_used || 0), 0),
      activeApiKeys: apiKeys.filter((row) => row.status === "active").length,
    },
    emailsPerDay: groupRowsByDate(aiOutputs, () => 1),
    tokenUsageTrends: groupRowsByDate(aiOutputs, (row) => Number(row.tokens_used || 0)),
    apiKeyStatusBreakdown: ["active", "expired"].map((status) => ({
      status,
      count: apiKeys.filter((row) => row.status === status).length,
    })),
  };
};
