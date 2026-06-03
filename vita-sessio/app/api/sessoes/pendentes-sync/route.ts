import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { obterEventoCalendario, renovarAccessToken } from "@/lib/google-calendar";

export type SessaoPendenteSync = {
  id: string;
  dataHoraVitaSessio: string;
  dataHoraGoogle: string | null;
  googleEventId: string;
  paciente: { nome: string };
};

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const sessoes = await prisma.sessao.findMany({
      where: {
        profissionalId,
        googleSyncPendente: true,
        googleEventId: { not: null },
        arquivado: false,
      },
      select: {
        id: true,
        dataHora: true,
        googleEventId: true,
        paciente: { select: { nome: true } },
      },
    });

    if (sessoes.length === 0) {
      return NextResponse.json([]);
    }

    const profissional = await prisma.profissional.findUnique({
      where: { id: profissionalId },
      select: {
        googleAccessToken: true,
        googleTokenExpiry: true,
        googleCalendarId: true,
      },
    });

    if (!profissional?.googleAccessToken || !profissional.googleCalendarId) {
      return NextResponse.json([]);
    }

    let token = profissional.googleAccessToken;
    if (!profissional.googleTokenExpiry || profissional.googleTokenExpiry <= new Date()) {
      token = await renovarAccessToken(profissionalId);
    }

    const resultado: SessaoPendenteSync[] = await Promise.all(
      sessoes.map(async (sessao) => {
        let dataHoraGoogle: string | null = null;

        try {
          const evento = await obterEventoCalendario(
            token,
            profissional.googleCalendarId!,
            sessao.googleEventId!
          );
          dataHoraGoogle = evento?.dataHoraInicio.toISOString() ?? null;
        } catch {
          // Evento pode ter sido deletado manualmente
        }

        return {
          id: sessao.id,
          dataHoraVitaSessio: sessao.dataHora.toISOString(),
          dataHoraGoogle,
          googleEventId: sessao.googleEventId!,
          paciente: { nome: sessao.paciente.nome },
        };
      })
    );

    return NextResponse.json(resultado);
  } catch (error) {
    console.error("[SESSOES_PENDENTES_SYNC_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao buscar sessões pendentes" },
      { status: 500 }
    );
  }
}

const esquemaAcao = {
  aplicar: "aplicar",
  ignorar: "ignorar",
} as const;

export async function PATCH(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await req.json() as { sessaoId?: string; acao?: string; novaDataHora?: string };

    if (!corpo.sessaoId || !corpo.acao || !Object.values(esquemaAcao).includes(corpo.acao as "aplicar" | "ignorar")) {
      return NextResponse.json({ erro: "Dados inválidos" }, { status: 400 });
    }

    const sessao = await prisma.sessao.findFirst({
      where: { id: corpo.sessaoId, profissionalId, googleSyncPendente: true, arquivado: false },
      select: { id: true },
    });

    if (!sessao) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }

    if (corpo.acao === "aplicar" && corpo.novaDataHora) {
      await prisma.sessao.update({
        where: { id: corpo.sessaoId },
        data: {
          dataHora: new Date(corpo.novaDataHora),
          googleSyncPendente: false,
        },
      });
    } else {
      await prisma.sessao.update({
        where: { id: corpo.sessaoId },
        data: { googleSyncPendente: false },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[SESSOES_PENDENTES_SYNC_PATCH] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao processar alteração" },
      { status: 500 }
    );
  }
}
