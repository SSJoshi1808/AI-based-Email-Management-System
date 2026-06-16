// import crypto from "crypto";
// import { redisClient } from "../config/redis.js";
import { logAiOutput } from "../utils/aiOutputs.js";
import { getGroqClientForUser } from "../api_keys/apiKey.service.js";

export const analyzeEmail = async (emailText, userId) => {
  try {
    //const hash = crypto.createHash("sha256").update(emailText).digest("hex");
    // const cacheKey = `email:${hash}`;

    // // 🔍 1. Check cache
    // const cachedData = await redisClient.get(cacheKey);

    // if (cachedData) {
    //   console.log("✅ Cache HIT");
    //   return cachedData;
    // }

    // console.log("❌ Cache MISS → Calling Groq");

    const groq = await getGroqClientForUser(userId);
    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `
You are an AI assistant that extracts ALL actionable tasks from emails or messages.

Return ONLY valid JSON. No explanation. No extra text.

If multiple tasks are found, return them as a JSON array.

Format:
[
  {
    "task_title": "",
    "task_description": "",
    "priority": "Low | Medium | High | Urgent",
    "deadline": null,
    "sender_intent": "",
    "action_required": true
  }
]

Rules:
- Extract EVERY task mentioned (do NOT miss any).
- Split multiple tasks into separate objects.
- task_title → short, clear summary (1 line).
- task_description → include full relevant details from email.
- priority:
    - "Urgent" → words like urgent, immediately, today, ASAP
    - "High" → important, priority
    - "Medium" → normal requests
    - "Low" → optional or minor tasks
- deadline:
    - Extract exact date/time if mentioned
    - If vague (e.g., "today evening"), convert to readable text
    - If not mentioned → null
- sender_intent → short phrase (e.g., "request", "reminder", "instruction", "follow-up")
- action_required:
    - true → if any task exists
    - false → if no actionable task

Strict Rules:
- If NO tasks found → return:
  {"action_required": false}
- Do NOT include explanations or comments.
- Do NOT miss hidden or indirect tasks.
- Do NOT merge multiple tasks into one.
- Output must be valid JSON only.
`,
        },
        {
          role: "user",
          content: emailText.slice(0, 500),
        },
      ],
      max_tokens: 200,
    });

    const result = response.choices[0].message.content;
    const tokensUsed = response?.usage?.total_tokens ?? response?.usage?.completion_tokens ?? null;

    await logAiOutput({
      userId,
      prompt: emailText,
      response: result,
      modelName: "llama-3.1-8b-instant",
      tokensUsed: typeof tokensUsed === "number" ? tokensUsed : null,
      featureType: "task_extract",
    });

    // // 💾 3. Store in cache (TTL = 1 hour)
    // await redisClient.set(cacheKey, result, {
    //   EX: 3600,
    // });

    return result;
  } catch (error) {
    console.error("Groq Error:", error.message);
    return "Error processing email";
  }
};
