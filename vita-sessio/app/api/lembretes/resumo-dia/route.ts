import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enviarMensagemWhatsApp } from "@/lib/zapi";
import { mensagemResumoDia } from "@/lib/templates-whatsapp";

export async function GET(req: NextRequest) {
  const segredo = req.headers.get("x-cron-secret");
  if (!segredo || segredo !== process.env.CRON_SECRET) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const agora = new Date();
    const inicioDia = new Date(agora);
    inicioDia.setHours(0, 0, 0, 0);
    const fimDia = new Date(agora);
    fimDia.setHours(23, 59, 59, 999);

    const profissionais = await prisma.profissional.findMany({
      where: { telefone: { not: null } },
      select: {
        id: true,
        nome: true,
        telefone: true,
        sessoes: {
          where: {
            dataHora: { gte: inicioDia, lte: fimDia },
            arquivado: false,
            status: { notIn: ["cancelada"] },
          },
          orderBy: { dataHora: "asc" },
          select: {
            dataHora: true,
            status: true,
            paciente: { select: { nome: true } },
          },
        },
      },
    });

    let enviados = 0;

    for (const profissional of profissionais) {
      if (!profissional.telefone || profissional.sessoes.length === 0) continue;

      const sessoesFormatadas = profissional.sessoes.map((s) => ({
        hora: s.dataHora.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "America/Sao_Paulo",
        }),
        paciente: s.paciente.nome,
        status: s.status,
      }));

      const mensagem = mensagemResumoDia({
        nomeProfissional: profissional.nome,
        data: agora,
        sessoes: sessoesFormatadas,
      });

      const sucesso = await enviarMensagemWhatsApp(profissional.telefone, mensagem);
      if (sucesso) enviados++;
    }

    return NextResponse.json({ enviados });
  } catch (error) {
    console.error("[RESUMO_DIA_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao enviar resumo do dia" },
      { status: 500 }
    );
  }
}
