import crypto from "crypto";
import Groq from "groq-sdk";
import { supabase, supabaseAdmin } from "../config/supabase.js";
import { sendApiKeyRequestNotification } from "./apiKeyNotification.service.js";

const db = supabaseAdmin || supabase;

export const generateApiKeyValue = () => {
  return `groq_${crypto.randomBytes(24).toString("hex")}`;
};

export const requestApiKey = async ({ userId, requesterEmail = "", requesterName = "" } = {}) => {
  if (!userId) {
    return { error: "userId is required." };
  }

  const { data: existingPendingRows, error: fetchError } = await db
    .from("api_key_requests")
    .select("id, status")
    .eq("user_id", userId)
    .eq("status", "pending")
    .limit(1);

  if (fetchError) return { error: fetchError.message };
  if ((existingPendingRows || []).length > 0) {
    return { error: "An API key request is already pending review." };
  }

  const { data, error } = await db
    .from("api_key_requests")
    .insert({
      user_id: userId,
      status: "pending",
    })
    .select("id, user_id, status")
    .single();

  if (error) return { error: error.message };

  let notification = null;

  try {
    notification = await sendApiKeyRequestNotification({
      requestId: data.id,
      requesterId: userId,
      requesterEmail,
      requesterName,
    });
  } catch (notificationError) {
    console.warn(
      `[API KEY REQUEST] Notification failed for request ${data.id}: ${notificationError.message}`
    );
    notification = {
      skipped: true,
      reason: notificationError.message,
    };
  }

  return {
    message: "API key request submitted successfully.",
    data,
    notification,
  };
};

export const approveApiKeyRequest = async (requestId, reviewerId) => {
  if (!requestId || !reviewerId) {
    return { error: "requestId and reviewerId are required." };
  }

  const { data: request, error: fetchError } = await db
    .from("api_key_requests")
    .select("*")
    .eq("id", requestId)
    .single();

  if (fetchError || !request) {
    return { error: fetchError?.message || "Request not found." };
  }

  if (request.status === "approved") {
    return { error: "This request has already been approved." };
  }

  if (request.status === "rejected") {
    return { error: "Rejected requests cannot be approved. Create a new request instead." };
  }

  return {
    error: "Approval requires a pasted API key from super admin.",
  };
};

export const rejectApiKeyRequest = async (requestId, reviewerId) => {
  if (!requestId || !reviewerId) {
    return { error: "requestId and reviewerId are required." };
  }

  const { data: request, error: fetchError } = await db
    .from("api_key_requests")
    .select("*")
    .eq("id", requestId)
    .single();

  if (fetchError || !request) {
    return { error: fetchError?.message || "Request not found." };
  }

  if (request.status === "approved") {
    return { error: "Approved requests cannot be rejected. Expire the API key instead." };
  }

  if (request.status === "rejected") {
    return { error: "This request has already been rejected." };
  }

  const { error: requestError } = await db
    .from("api_key_requests")
    .update({
      status: "rejected",
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", requestId);

  if (requestError) return { error: requestError.message };

  const { error: keyError } = await db
    .from("api_keys")
    .update({ status: "expired" })
    .eq("user_id", request.user_id);

  if (keyError) return { error: keyError.message };

  return { message: "API key request rejected successfully." };
};

export const getApiKey = async (userId) => {
  if (!userId) {
    return process.env.GROQ_API_KEY || null;
  }

  const { data, error } = await db
    .from("api_keys")
    .select("encrypted_key")
    .eq("user_id", userId)
    .eq("status", "active")
    .limit(1);

  if (error) {
    throw new Error(`API key lookup failed: ${error.message}`);
  }

  return data?.[0]?.encrypted_key || null;
};

export const getGroqClientForUser = async (userId) => {
  const apiKey = await getApiKey(userId);
  if (!apiKey) {
    throw new Error("No active API key found for this user.");
  }

  return new Groq({ apiKey });
};
