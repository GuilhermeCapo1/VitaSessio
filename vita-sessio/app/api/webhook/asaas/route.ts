import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { enviarEmailConfirmacaoPagamento } from "@/lib/resend";

export async function POST(req: NextRequest) {
  try {
    // Verificar token do webhook
    const token = req.headers.get("asaas-access-token");
    if (!token || token !== process.env.ASAAS_WEBHOOK_SECRET) {
      return new NextResponse(null, { status: 401 });
    }

    const body = await req.json() as {
      event: string;
      payment?: { id: string; status: string };
    };

    const eventosConfirmados = ["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"];
    if (!eventosConfirmados.includes(body.event) || !body.payment?.id) {
      return new NextResponse(null, { status: 200 });
    }

    const cobranca = await prisma.cobranca.findFirst({
      where: { asaasCobrancaId: body.payment.id },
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
  } catch {
    return new NextResponse(null, { status: 500 });
  }
}
