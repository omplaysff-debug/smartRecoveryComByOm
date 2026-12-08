import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://mhvzaqjsojwgueleyovj.supabase.co';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_CxePmHSI0XF7NwmWIIOAUw_KYsbvhrI';

export const supabase = createClient(supabaseUrl, supabasePublishableKey);
