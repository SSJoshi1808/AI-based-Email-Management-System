// import { createClient } from "@supabase/supabase-js";

// const supabaseUrl = "https://wxjfmwvnpkawvkjqahje.supabase.co";
// const supabaseKey =
//   "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4amZtd3ZucGthd3ZranFhaGplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwOTM1MTYsImV4cCI6MjA4OTY2OTUxNn0.Ev3SGVlJACykI4u1l-Tqgnl5cNY3klnE_DruYMY3YNI";

// export const supabase = createClient(supabaseUrl, supabaseKey);
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://wxjfmwvnpkawvkjqahje.supabase.co";
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4amZtd3ZucGthd3ZranFhaGplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwOTM1MTYsImV4cCI6MjA4OTY2OTUxNn0.Ev3SGVlJACykI4u1l-Tqgnl5cNY3klnE_DruYMY3YNI";

export const supabase = createClient(supabaseUrl, supabaseKey);

