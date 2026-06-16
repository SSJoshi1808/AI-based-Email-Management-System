import * as superAdminService from "./superadmin.service.js";
import { approveApiKeyRequest, rejectApiKeyRequest } from "../api_keys/apiKey.service.js";

export const updateUserRole = async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!["admin", "user"].includes(role)) {
    return res.status(400).json({ error: "Role must be either admin or user." });
  }

  const result = await superAdminService.updateUserRole(id, role);
  if (result.error) return res.status(400).json(result);

  res.json(result);
};

export const updateTokenLimit = async (req, res) => {
  const { userId } = req.params;
  const { tokenLimit } = req.body;

  if (!Number.isFinite(Number(tokenLimit)) || Number(tokenLimit) < 0) {
    return res.status(400).json({ error: "tokenLimit must be a non-negative number." });
  }

  const result = await superAdminService.updateTokenLimit(userId, Number(tokenLimit));
  if (result.error) return res.status(400).json(result);

  res.json(result);
};

export const saveUserApiKey = async (req, res) => {
  const { userId } = req.params;
  const { apiKey } = req.body;

  if (!apiKey || !String(apiKey).trim()) {
    return res.status(400).json({ error: "apiKey is required." });
  }

  const result = await superAdminService.saveUserApiKey(userId, apiKey, req.user.id);
  if (result.error) return res.status(400).json(result);

  res.json(result);
};

export const getAnalytics = async (req, res) => {
  const result = await superAdminService.getAnalytics();
  if (result.error) return res.status(500).json(result);

  res.json(result);
};

export const getApiKeys = async (req, res) => {
  const result = await superAdminService.getApiKeys();
  if (result.error) return res.status(500).json(result);

  res.json(result);
};

export const reviewApiKeyRequest = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Status must be approved or rejected." });
  }

  const reviewerId = req.user.id;
  const result =
    status === "approved"
      ? await approveApiKeyRequest(id, reviewerId)
      : await rejectApiKeyRequest(id, reviewerId);

  if (result.error) return res.status(400).json(result);

  res.json(result);
};
