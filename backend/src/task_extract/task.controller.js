import { analyzeEmail } from "../task_extract/task.service.js";

export const processEmail = async (req, res) => {
    try {
        const { emailText } = req.body;
        const userId = req.user?.id;

        if (!emailText) {
            return res.status(400).json({ error: "Email text required" });
        }

        const result = await analyzeEmail(emailText, userId);

        res.json({
            success: true,
            analysis: result
        });

    } catch (error) {
        res.status(500).json({ error: "Server error" });
    }
};