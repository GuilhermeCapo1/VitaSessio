import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { supabaseAdmin } from "./supabase-admin";
import { prisma } from "./prisma";

async function extrairToken(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get("authorization");
  const tokenHeader = authHeader?.replace("Bearer ", "");
  if (tokenHeader) return tokenHeader;

  const listaCookies = await cookies();
  const tokenCookie = listaCookies
    .getAll()
    .find((c) => c.name.includes("auth-token") || c.name === "sb-access-token");
  if (!tokenCookie) return null;

  try {
    const parseado: unknown = JSON.parse(tokenCookie.value);
    if (Array.isArray(parseado)) return parseado[0] as string;
    if (
      typeof parseado === "object" &&
      parseado !== null &&
      "access_token" in parseado
    ) {
      return (parseado as { access_token: string }).access_token;
    }
  } catch {
    // token está como string pura
  }
  return tokenCookie.value;
}

export async function obterProfissionalId(req: NextRequest): Promise<string | null> {
  const token = await extrairToken(req);
  if (!token) return null;

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user?.email) return null;

  const profissional = await prisma.profissional.findUnique({
    where: { email: user.email },
    select: { id: true },
  });

  return profissional?.id ?? null;
}
