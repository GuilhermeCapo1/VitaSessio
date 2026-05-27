import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { enviarEmailConfirmacaoPagamento } from "@/lib/resend";

const esquemaWebhook = z.object({
  event: z.string(),
  payment: z
    .object({
      id: z.string(),
      status: z.string(),
    })
    .optional(),
});

const JANELA_REPLAY_MS = 5 * 60 * 1000; // 5 minutos
const idsProcessados = new Map<string, number>();

function limparIdsExpirados() {
  const agora = Date.now();
  for (const [id, ts] of idsProcessados) {
    if (agora - ts > JANELA_REPLAY_MS * 2) {
      idsProcessados.delete(id);
    }
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.headers.get("asaas-access-token");
    if (!token || token !== process.env.ASAAS_WEBHOOK_SECRET) {
      return new NextResponse(null, { status: 401 });
    }

    const corpo = await req.json();
    const parseado = esquemaWebhook.safeParse(corpo);
    if (!parseado.success) {
      return new NextResponse(null, { status: 400 });
    }

    const body = parseado.data;

    const eventosConfirmados = ["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"];
    if (!eventosConfirmados.includes(body.event) || !body.payment?.id) {
      return new NextResponse(null, { status: 200 });
    }

    const idCobranca = body.payment.id;

    limparIdsExpirados();
    if (idsProcessados.has(idCobranca)) {
      return new NextResponse(null, { status: 200 });
    }
    idsProcessados.set(idCobranca, Date.now());

    const cobranca = await prisma.cobranca.findFirst({
      where: { asaasCobrancaId: idCobranca },
      include: {
        profissional: { select: { email: true, nome: true } },
        paciente: { select: { nome: true } },
        sessao: { select: { dataHora: true, valor: true } },
      },
    });

    if (!cobranca || cobranca.status === "pago") {
      return new NextResponse(null, { status: 200 });
    }

    await prisma.cobranca.update({
      where: { id: cobranca.id },
      data: { status: "pago", paidAt: new Date() },
    });

    if (cobranca.sessao) {
      enviarEmailConfirmacaoPagamento({
        emailPsicologa: cobranca.profissional.email,
        nomePsicologa: cobranca.profissional.nome,
        nomePaciente: cobranca.paciente.nome,
        valor: parseFloat(cobranca.sessao.valor.toString()),
        dataHora: cobranca.sessao.dataHora,
      }).catch(() => {});
    }

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    console.error("[WEBHOOK_ASAAS] Erro:", error);
    return new NextResponse(null, { status: 500 });
  }
}
