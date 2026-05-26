import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Cliente para uso no frontend — utiliza a chave anônima com RLS ativo
export const supabaseCliente = createClient(supabaseUrl, supabaseAnonKey);

// Cliente administrativo — APENAS para uso em API routes e server-side
// Nunca importe este cliente em componentes client-side
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
