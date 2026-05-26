import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const armazenamentoCookie = {
  getItem(chave: string): string | null {
    if (typeof document === "undefined") return null;
    const par = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${chave}=`));
    return par ? decodeURIComponent(par.slice(chave.length + 1)) : null;
  },
  setItem(chave: string, valor: string): void {
    if (typeof document === "undefined") return;
    document.cookie = `${chave}=${encodeURIComponent(valor)}; path=/; max-age=604800; SameSite=Lax`;
  },
  removeItem(chave: string): void {
    if (typeof document === "undefined") return;
    document.cookie = `${chave}=; path=/; max-age=0`;
  },
};

export const supabaseCliente = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: armazenamentoCookie,
  },
});
