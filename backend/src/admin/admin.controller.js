import * as adminService from "./admin.service.js";

export const getStats = async (req, res) => {
  const result = await adminService.getStats();
  if (result.error) return res.status(500).json(result);

  res.json(result);
};

export const getAllUsers = async (req, res) => {
  const result = await adminService.getAllUsers(req.query);
  if (result.error) return res.status(500).json(result);

  res.json(result);
};

export const updateUserStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["active", "inactive"].includes(status)) {
    return res.status(400).json({ error: "Status must be active or inactive." });
  }

  const result = await adminService.updateUserStatus(id, status, req.user?.id);
  if (result.error) {
    if (result.error === "User profile not found.") {
      return res.status(404).json(result);
    }

    if (result.error === "You cannot deactivate your own account.") {
      return res.status(403).json(result);
    }

    return res.status(400).json(result);
  }

  res.json(result);
};

export const getApiKeyRequests = async (req, res) => {
  const result = await adminService.getApiKeyRequests(req.query);
  if (result.error) return res.status(500).json(result);

  res.json(result);
};

export const updateApiKeyRequest = async (req, res) => {
  if (req.user?.role !== "super_admin") {
    return res.status(403).json({ error: "Only super admin can approve or reject API key requests." });
  }

  const { id } = req.params;
  const { status } = req.body;

  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ error: "Invalid status." });
  }

  const reviewerId = req.user.id;
  const result = await adminService.updateApiKeyRequest(id, status, reviewerId);
  if (result.error) return res.status(500).json(result);

  res.json(result);
};

export const getActivityLogs = async (req, res) => {
  const result = await adminService.getActivityLogs(req.query);
  if (result.error) return res.status(500).json(result);

  res.json(result);
};

export const getFilterOptions = async (req, res) => {
  const result = await adminService.getFilterOptions();
  if (result.error) return res.status(500).json(result);

  res.json(result);
};
