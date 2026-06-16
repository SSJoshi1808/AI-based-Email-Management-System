import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://wxjfmwvnpkawvkjqahje.supabase.co";
const supabaseKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind4amZtd3ZucGthd3ZranFhaGplIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQwOTM1MTYsImV4cCI6MjA4OTY2OTUxNn0.Ev3SGVlJACykI4u1l-Tqgnl5cNY3klnE_DruYMY3YNI";

const db = createClient(supabaseUrl, supabaseKey);

async function run() {
  const tempUserId = "73c9417d-61bb-43c4-b970-49cae22bc212";

  const getISTString = () => {
     const d = new Date();
     const istDate = new Date(d.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
     const year = istDate.getFullYear();
     const month = String(istDate.getMonth() + 1).padStart(2, '0');
     const day = String(istDate.getDate()).padStart(2, '0');
     const hours = String(istDate.getHours()).padStart(2, '0');
     const minutes = String(istDate.getMinutes()).padStart(2, '0');
     const seconds = String(istDate.getSeconds()).padStart(2, '0');
     return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`; 
  };

  const istStr = getISTString();

  const { data, error } = await db.from('ai_outputs').insert({
    user_id: tempUserId,
    prompt: "time test",
    response: "time test",
    model_name: "time test",
    tokens_used: 10,
    feature_type: "other",
    created_at: istStr
  }).select();

  console.log("Insert result:", error ? error.message : "Success!");
  if (data) {
     console.log("Returned row:", data[0]);
  }
}
run();
