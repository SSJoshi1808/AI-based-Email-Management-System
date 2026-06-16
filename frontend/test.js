import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

// Try to use the same process.env vars as the frontend
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "fallback"; // I will read it from actual file later
