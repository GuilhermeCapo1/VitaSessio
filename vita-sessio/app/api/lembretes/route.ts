import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enviarLembreteConsulta } from "@/lib/resend";

export async function GET(req: NextRequest) {
  const segredo = req.headers.get("x-cron-secret");
  if (!segredo || segredo !== process.env.CRON_SECRET) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const agora = new Date();
    const janela23h = new Date(agora.getTime() + 23 * 60 * 60 * 1000);
    const janela25h = new Date(agora.getTime() + 25 * 60 * 60 * 1000);

    const sessoes = await prisma.sessao.findMany({
      where: {
        status: "agendada",
        lembretEnviado: false,
        dataHora: { gte: janela23h, lte: janela25h },
      },
      include: {
        paciente: { select: { nome: true, email: true } },
        profissional: { select: { nome: true } },
      },
    });

    let enviados = 0;
    let ignorados = 0;

    for (const sessao of sessoes) {
      if (!sessao.paciente.email) {
        ignorados++;
        await prisma.sessao.update({
          where: { id: sessao.id },
          data: { lembretEnviado: true },
        });
        continue;
      }

      try {
        await enviarLembreteConsulta({
          emailPaciente: sessao.paciente.email,
          nomePaciente: sessao.paciente.nome,
          nomeProfissional: sessao.profissional.nome,
          dataHora: sessao.dataHora,
          duracaoMin: sessao.duracaoMin,
        });
        enviados++;
      } catch (erroEmail) {
        console.error(`[LEMBRETES] Falha ao enviar para sessão ${sessao.id}:`, erroEmail);
        ignorados++;
      }

      await prisma.sessao.update({
        where: { id: sessao.id },
        data: { lembretEnviado: true },
      });
    }

    return NextResponse.json({ enviados, ignorados });
  } catch (error) {
    console.error("[LEMBRETES_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao processar lembretes" },
      { status: 500 }
    );
  }
}
