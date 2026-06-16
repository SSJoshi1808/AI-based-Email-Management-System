import express from "express";
import * as authController from "./auth.controller.js";

const router = express.Router();

//subroutes of folder 
router.post("/signup", authController.signup);
router.post("/login", authController.login);
router.post("/verify", authController.verifyOtp);
router.get("/google", authController.googleSignIn);

export default router;