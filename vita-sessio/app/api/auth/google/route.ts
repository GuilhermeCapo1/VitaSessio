import { NextRequest, NextResponse } from "next/server";
import { obterProfissionalId } from "@/lib/auth-api";

export async function GET(req: NextRequest) {
  const profissionalId = await obterProfissionalId(req);
  if (!profissionalId) {
    return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return NextResponse.json(
      { erro: "Google OAuth não configurado" },
      { status: 500 }
    );
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/calendar.events",
    access_type: "offline",
    prompt: "consent",
    state: profissionalId,
  });

  const urlGoogle = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  return NextResponse.redirect(urlGoogle);
}
