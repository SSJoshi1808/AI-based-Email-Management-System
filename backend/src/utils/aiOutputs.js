import { supabase, supabaseAdmin } from "../config/supabase.js";

const db = supabaseAdmin || supabase;
const DUPLICATE_WINDOW_MS = 15000;

export async function logAiOutput({
  userId,
  prompt,
  response,
  modelName,
  tokensUsed,
  featureType,
}) {
  try {
    if (!userId || !featureType) return;

    const safePrompt =
      typeof prompt === "string" ? prompt.slice(0, 4000) : JSON.stringify(prompt).slice(0, 4000);
    const safeResponse =
      typeof response === "string"
        ? response.slice(0, 10000)
        : JSON.stringify(response).slice(0, 10000);

    const { data: existingLog } = await db
      .from("ai_outputs")
      .select("id, created_at")
      .eq("user_id", userId)
      .eq("feature_type", featureType)
      .eq("prompt", safePrompt)
      .eq("response", safeResponse)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingLog?.created_at) {
      const lastCreatedAt = new Date(existingLog.created_at).getTime();
      if (!Number.isNaN(lastCreatedAt) && Date.now() - lastCreatedAt < DUPLICATE_WINDOW_MS) {
        return;
      }
    }

    await db.from("ai_outputs").insert({
      user_id: userId,
      prompt: safePrompt,
      response: safeResponse,
      model_name: modelName || null,
      tokens_used: Number.isFinite(tokensUsed) ? tokensUsed : null,
      feature_type: featureType,
    });
  } catch {
    // logging must never break main flow
  }
}

