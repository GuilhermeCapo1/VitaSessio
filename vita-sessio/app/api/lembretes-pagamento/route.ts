import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enviarLembretePagamento } from "@/lib/resend";

export async function GET(req: NextRequest) {
  const segredo = req.headers.get("x-cron-secret");
  if (!segredo || segredo !== process.env.CRON_SECRET) {
    return NextResponse.json({ erro: "Não autorizado" }, { status: 401 });
  }

  try {
    const agora = new Date();
    const tresDiasAtras = new Date(agora.getTime() - 3 * 24 * 60 * 60 * 1000);

    const cobrancas = await prisma.cobranca.findMany({
      where: {
        status: "pendente",
        lembretePagamentoEnviadoEm: null,
        criadoEm: { lt: tresDiasAtras },
      },
      include: {
        profissional: { select: { email: true, nome: true } },
        paciente: { select: { nome: true } },
        sessao: { select: { dataHora: true, valor: true } },
      },
    });

    let enviados = 0;

    for (const cobranca of cobrancas) {
      try {
        await enviarLembretePagamento({
          emailProfissional: cobranca.profissional.email,
          nomeProfissional: cobranca.profissional.nome,
          nomePaciente: cobranca.paciente.nome,
          dataHoraSessao: cobranca.sessao?.dataHora ?? cobranca.criadoEm,
          valor: parseFloat(cobranca.valor.toString()),
        });
        enviados++;
      } catch (erroEmail) {
        console.error(`[LEMBRETES_PAG] Falha ao enviar para cobrança ${cobranca.id}:`, erroEmail);
      }

      await prisma.cobranca.update({
        where: { id: cobranca.id },
        data: { lembretePagamentoEnviadoEm: new Date() },
      });
    }

    return NextResponse.json({ enviados });
  } catch (error) {
    console.error("[LEMBRETES_PAG_GET] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao processar lembretes de pagamento" },
      { status: 500 }
    );
  }
}
