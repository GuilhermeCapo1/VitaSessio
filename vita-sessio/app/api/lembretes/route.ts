import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enviarLembreteConsulta } from "@/lib/resend";
import { enviarMensagemWhatsApp } from "@/lib/zapi";
import { mensagemLembrete24h, mensagemLembrete1h } from "@/lib/templates-whatsapp";

export async function GET(req: NextRequest) {
  const segredo = req.headers.get("x-cron-secret");
  if (!segredo || segredo !== process.env.CRON_SECRET) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const agora = new Date();

    // --- Email (janela 23h–25h) ---
    const janela23h = new Date(agora.getTime() + 23 * 60 * 60 * 1000);
    const janela25h = new Date(agora.getTime() + 25 * 60 * 60 * 1000);

    const sessoesEmail = await prisma.sessao.findMany({
      where: {
        status: "agendada",
        lembretEnviado: false,
        dataHora: { gte: janela23h, lte: janela25h },
      },
      include: {
        paciente: { select: { nome: true, email: true } },
        profissional: { select: { nome: true, telefone: true } },
      },
    });

    let emailEnviados = 0;

    for (const sessao of sessoesEmail) {
      if (sessao.paciente.email) {
        try {
          await enviarLembreteConsulta({
            emailPaciente: sessao.paciente.email,
            nomePaciente: sessao.paciente.nome,
            nomeProfissional: sessao.profissional.nome,
            dataHora: sessao.dataHora,
            duracaoMin: sessao.duracaoMin,
          });
          emailEnviados++;
        } catch (erroEmail) {
          console.error(`[LEMBRETES] Falha no email sessão ${sessao.id}:`, erroEmail);
        }
      }

      await prisma.sessao.update({
        where: { id: sessao.id },
        data: { lembretEnviado: true },
      });
    }

    // --- WhatsApp 24h (janela 23h–25h) ---
    const sessoesWhats24h = await prisma.sessao.findMany({
      where: {
        status: "agendada",
        lembreteWhats24hEnviado: false,
        dataHora: { gte: janela23h, lte: janela25h },
      },
      include: {
        paciente: { select: { nome: true, telefone: true } },
        profissional: { select: { nome: true, telefone: true } },
      },
    });

    let whats24hEnviados = 0;

    for (const sessao of sessoesWhats24h) {
      if (sessao.paciente.telefone) {
        await enviarMensagemWhatsApp(
          sessao.paciente.telefone,
          mensagemLembrete24h({
            nomePaciente: sessao.paciente.nome,
            nomeProfissional: sessao.profissional.nome,
            dataHora: sessao.dataHora,
            duracaoMin: sessao.duracaoMin,
            telefoneProfissional: sessao.profissional.telefone ?? null,
          })
        );
        whats24hEnviados++;
      }

      await prisma.sessao.update({
        where: { id: sessao.id },
        data: { lembreteWhats24hEnviado: true },
      });
    }

    // --- WhatsApp 1h (janela 50min–70min) ---
    const janela50min = new Date(agora.getTime() + 50 * 60 * 1000);
    const janela70min = new Date(agora.getTime() + 70 * 60 * 1000);

    const sessoesWhats1h = await prisma.sessao.findMany({
      where: {
        status: "agendada",
        lembreteWhats1hEnviado: false,
        dataHora: { gte: janela50min, lte: janela70min },
      },
      include: {
        paciente: { select: { nome: true, telefone: true } },
        profissional: { select: { nome: true, telefone: true } },
      },
    });

    let whats1hEnviados = 0;

    for (const sessao of sessoesWhats1h) {
      if (sessao.paciente.telefone) {
        await enviarMensagemWhatsApp(
          sessao.paciente.telefone,
          mensagemLembrete1h({
            nomePaciente: sessao.paciente.nome,
            nomeProfissional: sessao.profissional.nome,
            dataHora: sessao.dataHora,
            telefoneProfissional: sessao.profissional.telefone ?? null,
          })
        );
        whats1hEnviados++;
      }

      await prisma.sessao.update({
        where: { id: sessao.id },
        data: { lembreteWhats1hEnviado: true },
      });
    }

    return NextResponse.json({ emailEnviados, whats24hEnviados, whats1hEnviados });
  } catch (error) {
    console.error("[LEMBRETES_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao processar lembretes" },
      { status: 500 }
    );
  }
}
