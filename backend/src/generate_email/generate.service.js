import { logAiOutput } from "../utils/aiOutputs.js";
import { getGroqClientForUser } from "../api_keys/apiKey.service.js";

export const generateInitialDrafts = async (userId, data) => {
  try {
    const { purpose, recipientName, tone, keyPoints, originalEmail, language } = data;
    
    const groq = await getGroqClientForUser(userId);
    
    const systemPrompt = `
You are an expert email copywriter. Your task is to generate 3 variations (Formal, Friendly, Concise) of an email based on the user's input.
Return ONLY valid JSON. No markdown formatting outside the JSON block, no explanations.
${language && language !== 'English' ? `\nCRITICAL INSTRUCTION: The email content (subjects and bodies) MUST be written entirely in ${language}. However, you MUST keep the exact JSON keys in English ("formal", "friendly", "concise", "subject", "body", "subjectSuggestions"). DO NOT translate the JSON keys.\n` : ""}

The user provides:
- Purpose: ${purpose || "Not provided"}
- Recipient Name: ${recipientName || "Not provided"}
- Preferred Tone: ${tone || "Not provided"}
- Key Points: ${keyPoints || "Not provided"}
${originalEmail ? `- Original Email to reply to:\n${originalEmail}` : ""}

Output JSON format exactly like this:
{
  "formal": { "subject": "...", "body": "..." },
  "friendly": { "subject": "...", "body": "..." },
  "concise": { "subject": "...", "body": "..." },
  "subjectSuggestions": ["...", "...", "..."]
}
`;

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: "Generate the email drafts based on the provided parameters." }
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const result = response.choices[0].message.content;
    const tokensUsed = response?.usage?.total_tokens ?? null;

    let parsedResult;
    try {
      // Sometimes LLMs wrap JSON in markdown backticks
      const cleanJson = result.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedResult = JSON.parse(cleanJson);
    } catch (e) {
      console.error("Failed to parse Groq response as JSON:", result);
      throw new Error("Invalid response format from AI");
    }

    await logAiOutput({
      userId,
      prompt: `Generate Emails:\nPurpose: ${purpose}\nKey Points: ${keyPoints}`,
      response: JSON.stringify(parsedResult),
      modelName: "llama-3.1-8b-instant",
      tokensUsed,
      featureType: "smart_generate", // Make sure this matches the feature enum/types in the DB
    });

    return parsedResult;
  } catch (error) {
    console.error("Groq Error (Generate):", error.message);
    throw error;
  }
};

export const improveDraft = async (userId, data) => {
  try {
    const { draftBody, draftSubject, improvementType } = data; // improvementType: "shorter", "formal", "polite"
    
    const groq = await getGroqClientForUser(userId);
    
    let instruction = "";
    if (improvementType === "shorter") instruction = "Make this email shorter and more concise while keeping the main point.";
    else if (improvementType === "formal") instruction = "Make this email more formal, professional, and business-appropriate.";
    else if (improvementType === "polite") instruction = "Make this email more polite, gentle, and courteous.";

    const systemPrompt = `
You are an expert email editor. Your task is to improve the provided email draft according to this instruction: "${instruction}"
Return ONLY valid JSON. No explanations.

Input:
Subject: ${draftSubject}
Body: ${draftBody}

Output format:
{
  "subject": "...",
  "body": "..."
}
`;

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "system", content: systemPrompt }],
      temperature: 0.5,
      max_tokens: 800,
    });

    const result = response.choices[0].message.content;
    const tokensUsed = response?.usage?.total_tokens ?? null;

    let parsedResult;
    try {
      const cleanJson = result.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedResult = JSON.parse(cleanJson);
    } catch (e) {
      throw new Error("Invalid response format from AI");
    }

    await logAiOutput({
      userId,
      prompt: `Improve Email (${improvementType}): ${draftBody}`,
      response: JSON.stringify(parsedResult),
      modelName: "llama-3.1-8b-instant",
      tokensUsed,
      featureType: "smart_generate",
    });

    return parsedResult;
  } catch (error) {
    console.error("Groq Error (Improve):", error.message);
    throw error;
  }
};

export const analyzeDraft = async (userId, data) => {
  try {
    const { draftBody } = data;
    
    const groq = await getGroqClientForUser(userId);
    
    const systemPrompt = `
Analyze the following email draft and provide quality metrics.
Return ONLY valid JSON. No explanations.

Email Body:
${draftBody}

Output format:
{
  "clarityScore": 85, // out of 100
  "tone": "Professional yet friendly",
  "grammar": "Excellent",
  "professionalism": "High",
  "suggestions": ["suggestion 1", "suggestion 2"]
}
`;

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "system", content: systemPrompt }],
      temperature: 0.3,
      max_tokens: 500,
    });

    const result = response.choices[0].message.content;
    const tokensUsed = response?.usage?.total_tokens ?? null;

    let parsedResult;
    try {
      const cleanJson = result.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedResult = JSON.parse(cleanJson);
    } catch (e) {
      throw new Error("Invalid response format from AI");
    }

    await logAiOutput({
      userId,
      prompt: `Analyze Email: ${draftBody}`,
      response: JSON.stringify(parsedResult),
      modelName: "llama-3.1-8b-instant",
      tokensUsed,
      featureType: "smart_generate",
    });

    return parsedResult;
  } catch (error) {
    console.error("Groq Error (Analyze):", error.message);
    throw error;
  }
};
