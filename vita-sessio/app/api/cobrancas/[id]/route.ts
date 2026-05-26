import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquemaAtualizacao = z.object({
  status: z.enum(["pago", "cancelado"]),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }
    const { id } = await params;
    const cobranca = await prisma.cobranca.findFirst({
      where: { id, profissionalId },
      include: {
        paciente: { select: { id: true, nome: true } },
        sessao: { select: { dataHora: true, duracaoMin: true, status: true } },
      },
    });
    if (!cobranca) {
      return NextResponse.json({ erro: "Cobrança não encontrada" }, { status: 404 });
    }
    return NextResponse.json(cobranca);
  } catch {
    return NextResponse.json({ erro: "Erro interno" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }
    const { id } = await params;

    const existente = await prisma.cobranca.findFirst({
      where: { id, profissionalId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Cobrança não encontrada" }, { status: 404 });
    }

    const corpo = await req.json();
    const resultado = esquemaAtualizacao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { status } = resultado.data;

    const cobranca = await prisma.cobranca.update({
      where: { id },
      data: {
        status,
        ...(status === "pago" ? { paidAt: new Date() } : {}),
      },
    });

    return NextResponse.json(cobranca);
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao atualizar cobrança" },
      { status: 500 }
    );
  }
}
