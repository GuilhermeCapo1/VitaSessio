import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterEventoCalendario, renovarAccessToken } from "@/lib/google-calendar";

// Tolerância em milissegundos para considerar que o horário mudou (5 minutos)
const TOLERANCIA_MS = 5 * 60 * 1000;

export async function POST(req: NextRequest) {
  // Responder imediatamente — Google exige resposta rápida
  const channelToken = req.headers.get("X-Goog-Channel-Token");
  const segredoEsperado = process.env.GOOGLE_WEBHOOK_SECRET;

  if (!segredoEsperado || channelToken !== segredoEsperado) {
    return new NextResponse(null, { status: 200 });
  }

  // Processar em background sem bloquear a resposta
  processarNotificacaoCalendario().catch((e) =>
    console.error("[GOOGLE_WEBHOOK] Erro ao processar notificação:", e)
  );

  return new NextResponse(null, { status: 200 });
}

async function processarNotificacaoCalendario(): Promise<void> {
  // Buscar todos os profissionais com sync ativo
  const profissionais = await prisma.profissional.findMany({
    where: {
      googleSyncAtivo: true,
      googleAccessToken: { not: null },
      googleCalendarId: { not: null },
    },
    select: {
      id: true,
      googleAccessToken: true,
      googleRefreshToken: true,
      googleTokenExpiry: true,
      googleCalendarId: true,
    },
  });

  for (const prof of profissionais) {
    if (!prof.googleAccessToken || !prof.googleCalendarId) continue;

    try {
      let token = prof.googleAccessToken;
      if (!prof.googleTokenExpiry || prof.googleTokenExpiry <= new Date()) {
        token = await renovarAccessToken(prof.id);
      }

      const sessoes = await prisma.sessao.findMany({
        where: {
          profissionalId: prof.id,
          googleSyncPendente: false,
          googleEventId: { not: null },
          arquivado: false,
          status: "agendada",
        },
        select: { id: true, dataHora: true, googleEventId: true },
      });

      for (const sessao of sessoes) {
        if (!sessao.googleEventId) continue;

        const evento = await obterEventoCalendario(
          token,
          prof.googleCalendarId!,
          sessao.googleEventId
        );

        if (!evento) continue;

        const diferencaMs = Math.abs(
          evento.dataHoraInicio.getTime() - sessao.dataHora.getTime()
        );

        if (diferencaMs > TOLERANCIA_MS) {
          await prisma.sessao.update({
            where: { id: sessao.id },
            data: { googleSyncPendente: true },
          });
        }
      }
    } catch (erro) {
      console.error(`[GOOGLE_WEBHOOK] Erro ao processar profissional ${prof.id}:`, erro);
    }
  }
}
