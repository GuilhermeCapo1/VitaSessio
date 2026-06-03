import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  trocarCodigoPorTokens,
  registrarWebhookCalendario,
} from "@/lib/google-calendar";

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code");
  const profissionalId = searchParams.get("state");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  if (!code || !profissionalId) {
    return NextResponse.redirect(`${appUrl}/configuracoes?google=erro`);
  }

  try {
    const { accessToken, refreshToken, expiry } = await trocarCodigoPorTokens(code);

    await prisma.profissional.update({
      where: { id: profissionalId },
      data: {
        googleAccessToken: accessToken,
        googleRefreshToken: refreshToken,
        googleTokenExpiry: expiry,
        googleCalendarId: "primary",
        googleSyncAtivo: true,
      },
    });

    // Registrar webhook para notificações push do Google Calendar
    const channelId = crypto.randomUUID();
    const webhookUrl = `${appUrl}/api/webhook/google-calendar`;

    try {
      await registrarWebhookCalendario(accessToken, "primary", channelId, webhookUrl);
    } catch (erroWebhook) {
      // Falha no webhook não impede a conexão — calendário ainda funciona por polling
      console.error("[GOOGLE_CALENDAR] Falha ao registrar webhook:", erroWebhook);
    }

    return NextResponse.redirect(`${appUrl}/configuracoes?google=conectado`);
  } catch (erro) {
    console.error("[GOOGLE_CALLBACK] Erro:", erro);
    return NextResponse.redirect(`${appUrl}/configuracoes?google=erro`);
  }
}
