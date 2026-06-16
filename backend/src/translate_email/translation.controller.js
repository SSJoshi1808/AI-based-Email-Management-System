import { translateEmail } from "./translation.service.js";

export const translateEmailController = async (req, res) => {
    try {
        const { emailText, language } = req.body;
        const userId = req.user?.id;

        if (!emailText || !language) {
            return res.status(400).json({
                error: "Email text and language required"
            });
        }

        const translatedText = await translateEmail(emailText, language, userId);

        res.json({
            success: true,
            translatedText
        });

    } catch (error) {
        res.status(500).json({ error: "Server error" });
    }
};