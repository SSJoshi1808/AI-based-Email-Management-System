import { logAiOutput } from "../utils/aiOutputs.js";
import { getGroqClientForUser } from "../api_keys/apiKey.service.js";

export const translateEmail = async (emailText, targetLanguage, userId) => {
    try {
        const groq = await getGroqClientForUser(userId);
        const response = await groq.chat.completions.create({
            model: "llama-3.1-8b-instant",
            messages: [
                {
                    role: "system",
                    content: `
You are a translation engine.

Translate the given email into the target language.

Rules:
- Only return translated text
- No explanation
- Preserve meaning and tone
`
                },
                {
                    role: "user",
                    content: `Translate this email into ${targetLanguage}:\n\n${emailText}`
                }
            ],
        });

        const result = response.choices[0].message.content;
        const tokensUsed = response?.usage?.total_tokens ?? response?.usage?.completion_tokens ?? null;

        await logAiOutput({
            userId,
            prompt: `Translate to ${targetLanguage}:\n${emailText}`,
            response: result,
            modelName: "llama-3.1-8b-instant",
            tokensUsed: typeof tokensUsed === "number" ? tokensUsed : null,
            featureType: "translate_email",
        });

        return result;

    } catch (error) {
        console.error("Translation Error:", error.message);
        return `Error translating email: ${error.message}`;
    }
};
