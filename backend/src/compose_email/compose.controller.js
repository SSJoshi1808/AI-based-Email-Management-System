import * as composeService from "./compose.service.js";

export const sendEmail = async (req, res) => {
  const accessToken = req.headers.authorization?.split(" ")[1];
  const result = await composeService.sendEmailNow(accessToken, req.body);
  if (result.error) return res.status(result.status || 400).json(result);
  res.json(result);
};

export const scheduleEmail = async (req, res) => {
  const accessToken = req.headers.authorization?.split(" ")[1];
  const result = await composeService.scheduleEmail(accessToken, req.body);
  if (result.error) return res.status(result.status || 400).json(result);
  res.status(201).json(result);
};
