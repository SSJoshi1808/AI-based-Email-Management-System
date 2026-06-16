import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error("SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing in env!");
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function promote() {
  const targetEmail = "greenculturepro@gmail.com";
  console.log(`Searching for user with email: ${targetEmail}...`);

  const { data: { users }, error: listError } = await supabaseAdmin.auth.admin.listUsers();
  if (listError) {
    console.error("Error listing users:", listError.message);
    process.exit(1);
  }

  const targetUser = (users || []).find(u => String(u.email).toLowerCase() === targetEmail.toLowerCase());
  if (!targetUser) {
    console.error(`User with email ${targetEmail} not found in Supabase Auth!`);
    process.exit(1);
  }

  console.log(`Found user: ${targetUser.id}. Promoting to super_admin in profiles table...`);

  // Check if profile exists
  const { data: existingProfile } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("id", targetUser.id)
    .maybeSingle();

  let result;
  if (!existingProfile) {
    console.log("Profile record not found. Creating a new one...");
    const { data: newProfile, error: insertError } = await supabaseAdmin
      .from("profiles")
      .insert([
        {
          id: targetUser.id,
          name: targetUser.user_metadata?.full_name || "Super Admin",
          role: "super_admin",
          status: "active",
        },
      ])
      .select();
    if (insertError) {
      console.error("Error creating profile:", insertError.message);
      process.exit(1);
    }
    result = newProfile;
  } else {
    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ role: "super_admin" })
      .eq("id", targetUser.id)
      .select();
    if (updateError) {
      console.error("Error updating profile role:", updateError.message);
      process.exit(1);
    }
    result = updatedProfile;
  }

  console.log("Success! Super Admin profile configuration complete:", result);
}

promote();
