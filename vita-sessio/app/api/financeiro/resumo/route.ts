import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    // Todas as sessões realizadas onde cobrança é nula OU não está paga
    const sessoesPendentes = await prisma.sessao.findMany({
      where: {
        profissionalId,
        status: "realizada",
        arquivado: false,
        OR: [
          { cobranca: null },
          { cobranca: { status: { not: "pago" } } },
        ],
      },
      select: { valor: true },
    });

    const totalPendente = sessoesPendentes.reduce(
      (acc, s) => acc + parseFloat(s.valor.toString()),
      0
    );

    return NextResponse.json({ totalPendente });
  } catch {
    return NextResponse.json({ erro: "Erro interno" }, { status: 500 });
  }
}
