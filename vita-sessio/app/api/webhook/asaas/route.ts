import { timingSafeEqual } from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { enviarEmailConfirmacaoPagamento } from "@/lib/resend"

// Validação da estrutura do body do webhook
const esquemaWebhook = z.object({
  event: z.string(),
  payment: z
    .object({
      id: z.string(),
      status: z.string(),
    })
    .optional(),
})

// Eventos que confirmam pagamento recebido
const EVENTOS_CONFIRMADOS = ["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"]

export async function POST(req: NextRequest) {
  try {
    // Verificação do token de acesso do Asaas (comparação em tempo constante)
    const token = req.headers.get("asaas-access-token")
    const segredo = process.env.ASAAS_WEBHOOK_SECRET ?? ""
    const bufToken = Buffer.from(token ?? "")
    const bufSegredo = Buffer.from(segredo)
    const tokenInvalido =
      bufToken.length === 0 ||
      bufToken.length !== bufSegredo.length ||
      !timingSafeEqual(bufToken, bufSegredo)
    if (tokenInvalido) {
      return new NextResponse(null, { status: 401 })
    }

    // Validação da estrutura do body com Zod
    const corpo = await req.json()
    const parseado = esquemaWebhook.safeParse(corpo)
    if (!parseado.success) {
      return new NextResponse(null, { status: 400 })
    }

    const { event, payment } = parseado.data

    // Ignora eventos que não são de confirmação de pagamento
    if (!EVENTOS_CONFIRMADOS.includes(event) || !payment?.id) {
      return new NextResponse(null, { status: 200 })
    }

    const idCobranca = payment.id

    // Atualização atômica e idempotente via Prisma
    // updateMany com WHERE status != 'pago' garante que:
    // - Se duas instâncias receberem o mesmo webhook simultaneamente,
    //   apenas uma conseguirá atualizar (count === 1)
    // - A segunda verá count === 0 e retornará sem reprocessar
    // - O banco é a fonte da verdade, não um Map em memória
    const resultado = await prisma.cobranca.updateMany({
      where: {
        asaasCobrancaId: idCobranca,
        status: { not: "pago" }, // condição de idempotência
      },
      data: {
        status: "pago",
        paidAt: new Date(),
      },
    })

    // count === 0 significa que já foi processado antes — retorna 200 sem fazer nada
    if (resultado.count === 0) {
      return new NextResponse(null, { status: 200 })
    }

    // Busca os dados completos da cobrança para enviar o e-mail
    // Só executa se o updateMany realmente atualizou (count === 1)
    const cobranca = await prisma.cobranca.findFirst({
      where: { asaasCobrancaId: idCobranca },
      include: {
        profissional: { select: { email: true, nome: true } },
        paciente: { select: { nome: true } },
        sessao: { select: { dataHora: true, valor: true } },
      },
    })

    // Dispara e-mail de confirmação de forma assíncrona (falha silenciosa)
    if (cobranca?.sessao) {
      enviarEmailConfirmacaoPagamento({
        emailPsicologa: cobranca.profissional.email,
        nomePsicologa: cobranca.profissional.nome,
        nomePaciente: cobranca.paciente.nome,
        valor: parseFloat(cobranca.sessao.valor.toString()),
        dataHora: cobranca.sessao.dataHora,
      }).catch((erro) => {
        // Falha no e-mail não deve reverter o pagamento
        console.error("[WEBHOOK_ASAAS] Erro ao enviar e-mail:", erro)
      })
    }

    return new NextResponse(null, { status: 200 })
  } catch (erro) {
    console.error("[WEBHOOK_ASAAS] Erro:", erro)
    return new NextResponse(null, { status: 500 })
  }
}
