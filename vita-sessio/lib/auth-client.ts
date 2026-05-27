import { supabaseCliente } from "./supabase-cliente";

export async function obterHeadersAuth(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabaseCliente.auth.getSession();
  const token = session?.access_token;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}
