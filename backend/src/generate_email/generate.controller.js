import { generateInitialDrafts, improveDraft } from "./generate.service.js";

export const generateEmail = async (req, res) => {
  try {
    const userId = req.user.id;
    const { purpose, recipientName, tone, keyPoints, originalEmail, language } = req.body;

    if (!purpose && !keyPoints) {
      return res.status(400).json({ error: "Please provide a purpose or key points." });
    }

    const drafts = await generateInitialDrafts(userId, { purpose, recipientName, tone, keyPoints, originalEmail, language });
    res.status(200).json(drafts);
  } catch (error) {
    console.error("Generate Email Controller Error:", error);
    res.status(500).json({ error: "Failed to generate email." });
  }
};

export const improveEmail = async (req, res) => {
  try {
    const userId = req.user.id;
    const { draftBody, draftSubject, improvementType } = req.body;

    if (!draftBody || !improvementType) {
      return res.status(400).json({ error: "Draft body and improvement type are required." });
    }

    const improved = await improveDraft(userId, { draftBody, draftSubject, improvementType });
    res.status(200).json(improved);
  } catch (error) {
    console.error("Improve Email Controller Error:", error);
    res.status(500).json({ error: "Failed to improve email." });
  }
};

