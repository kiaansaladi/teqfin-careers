import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// null when the keys are not set, so the site can fall back to sample data
export const supabase = url && key ? createClient(url, key) : null;
