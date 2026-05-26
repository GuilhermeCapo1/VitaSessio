import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const listaCookies = await cookies();

    // Tentar obter o token de acesso dos cookies do Supabase
    const tokenCookie = listaCookies.getAll().find(
      (c) => c.name.includes("auth-token") || c.name === "sb-access-token"
    );

    if (!tokenCookie) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    let tokenAcesso: string;
    try {
      const tokenParseado: unknown = JSON.parse(tokenCookie.value);
      if (Array.isArray(tokenParseado)) {
        tokenAcesso = tokenParseado[0] as string;
      } else if (
        typeof tokenParseado === "object" &&
        tokenParseado !== null &&
        "access_token" in tokenParseado
      ) {
        tokenAcesso = (tokenParseado as { access_token: string }).access_token;
      } else {
        tokenAcesso = tokenCookie.value;
      }
    } catch {
      tokenAcesso = tokenCookie.value;
    }

    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(tokenAcesso);

    if (error || !user?.email) {
      return NextResponse.json({ erro: "Sessão inválida" }, { status: 401 });
    }

    const profissional = await prisma.profissional.findUnique({
      where: { email: user.email },
      select: {
        id: true,
        nome: true,
        crp: true,
        email: true,
        onboardingFeito: true,
        valorSessaoPadrao: true,
        duracaoPadraoMin: true,
      },
    });

    if (!profissional) {
      return NextResponse.json(
        { erro: "Profissional não encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(profissional);
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao buscar dados" },
      { status: 500 }
    );
  }
}
