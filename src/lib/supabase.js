import { createClient } from '@supabase/supabase-js';

// THAY THẾ BẰNG THÔNG TIN PROJECT CỦA BẠN
const SUPABASE_URL = 'https://ucvbbmxmqlptxqmswhjx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjdmJibXhtcWxwdHhxbXN3aGp4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwMDQ2MDIsImV4cCI6MjA3NzU4MDYwMn0.zmUK-nismy-rPD7Dq0bCCLH6D-5GdsUL6uPv0UNt09k';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);