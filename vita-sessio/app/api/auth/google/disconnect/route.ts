import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    await prisma.profissional.update({
      where: { id: profissionalId },
      data: {
        googleSyncAtivo: false,
        googleAccessToken: null,
        googleRefreshToken: null,
        googleTokenExpiry: null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[GOOGLE_DISCONNECT] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao desconectar Google Calendar" },
      { status: 500 }
    );
  }
}
