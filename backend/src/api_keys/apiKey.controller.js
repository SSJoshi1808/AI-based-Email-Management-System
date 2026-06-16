import { requestApiKey } from "./apiKey.service.js";

export const createApiKeyRequest = async (req, res) => {
  const userId = req.user?.id;
  const requesterEmail = req.user?.email || "";
  const requesterName =
    req.user?.user_metadata?.name ||
    req.user?.user_metadata?.full_name ||
    req.user?.name ||
    "";

  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const result = await requestApiKey({
    userId,
    requesterEmail,
    requesterName,
  });
  if (result.error) return res.status(400).json(result);

  res.status(201).json(result);
};
