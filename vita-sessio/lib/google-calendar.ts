import { prisma } from "@/lib/prisma";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_CALENDAR_BASE = "https://www.googleapis.com/calendar/v3";

export async function trocarCodigoPorTokens(code: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiry: Date;
}> {
  const resp = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: process.env.GOOGLE_REDIRECT_URI ?? "",
      grant_type: "authorization_code",
    }),
  });

  if (!resp.ok) {
    const erro = await resp.text();
    throw new Error(`Falha ao trocar código por tokens: ${erro}`);
  }

  const dados = await resp.json() as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };

  const expiry = new Date(Date.now() + dados.expires_in * 1000);

  return {
    accessToken: dados.access_token,
    refreshToken: dados.refresh_token,
    expiry,
  };
}

export async function renovarAccessToken(profissionalId: string): Promise<string> {
  const prof = await prisma.profissional.findUnique({
    where: { id: profissionalId },
    select: { googleRefreshToken: true },
  });

  if (!prof?.googleRefreshToken) {
    throw new Error("Profissional não possui refresh token do Google");
  }

  const resp = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: prof.googleRefreshToken,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      grant_type: "refresh_token",
    }),
  });

  if (!resp.ok) {
    const erro = await resp.text();
    throw new Error(`Falha ao renovar access token: ${erro}`);
  }

  const dados = await resp.json() as { access_token: string; expires_in: number };
  const expiry = new Date(Date.now() + dados.expires_in * 1000);

  await prisma.profissional.update({
    where: { id: profissionalId },
    data: {
      googleAccessToken: dados.access_token,
      googleTokenExpiry: expiry,
    },
  });

  return dados.access_token;
}

export async function criarEventoCalendario(
  accessToken: string,
  calendarId: string,
  sessao: {
    dataHora: Date;
    duracaoMin: number;
    pacienteNome: string;
    especialidade: string;
  }
): Promise<string> {
  const inicio = sessao.dataHora.toISOString();
  const fim = new Date(sessao.dataHora.getTime() + sessao.duracaoMin * 60_000).toISOString();

  const resp = await fetch(
    `${GOOGLE_CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        summary: `Sessão — ${sessao.pacienteNome}`,
        description: "",
        start: { dateTime: inicio },
        end: { dateTime: fim },
      }),
    }
  );

  if (!resp.ok) {
    const erro = await resp.text();
    throw new Error(`Falha ao criar evento no Google Calendar: ${erro}`);
  }

  const evento = await resp.json() as { id: string };
  return evento.id;
}

export async function atualizarEventoCalendario(
  accessToken: string,
  calendarId: string,
  eventId: string,
  sessao: {
    dataHora: Date;
    duracaoMin: number;
    pacienteNome: string;
  }
): Promise<void> {
  const inicio = sessao.dataHora.toISOString();
  const fim = new Date(sessao.dataHora.getTime() + sessao.duracaoMin * 60_000).toISOString();

  const resp = await fetch(
    `${GOOGLE_CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        summary: `Sessão — ${sessao.pacienteNome}`,
        start: { dateTime: inicio },
        end: { dateTime: fim },
      }),
    }
  );

  if (!resp.ok) {
    const erro = await resp.text();
    throw new Error(`Falha ao atualizar evento no Google Calendar: ${erro}`);
  }
}

export async function deletarEventoCalendario(
  accessToken: string,
  calendarId: string,
  eventId: string
): Promise<void> {
  const resp = await fetch(
    `${GOOGLE_CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!resp.ok && resp.status !== 404) {
    const erro = await resp.text();
    throw new Error(`Falha ao deletar evento no Google Calendar: ${erro}`);
  }
}

// TODO: O webhook do Google Calendar expira após ~7 dias. Criar um cron job para
// renovar o registro antes do vencimento (campo `expiration` retornado aqui).
export async function registrarWebhookCalendario(
  accessToken: string,
  calendarId: string,
  channelId: string,
  webhookUrl: string
): Promise<{ resourceId: string; expiration: number }> {
  const resp = await fetch(
    `${GOOGLE_CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events/watch`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: channelId,
        type: "web_hook",
        address: webhookUrl,
        token: process.env.GOOGLE_WEBHOOK_SECRET ?? "",
      }),
    }
  );

  if (!resp.ok) {
    const erro = await resp.text();
    throw new Error(`Falha ao registrar webhook do Google Calendar: ${erro}`);
  }

  const dados = await resp.json() as { resourceId: string; expiration: string };
  return {
    resourceId: dados.resourceId,
    expiration: parseInt(dados.expiration),
  };
}

export async function obterEventoCalendario(
  accessToken: string,
  calendarId: string,
  eventId: string
): Promise<{ dataHoraInicio: Date } | null> {
  const resp = await fetch(
    `${GOOGLE_CALENDAR_BASE}/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!resp.ok) return null;

  const evento = await resp.json() as {
    start?: { dateTime?: string; date?: string };
  };

  const dateTimeStr = evento.start?.dateTime ?? evento.start?.date;
  if (!dateTimeStr) return null;

  return { dataHoraInicio: new Date(dateTimeStr) };
}
