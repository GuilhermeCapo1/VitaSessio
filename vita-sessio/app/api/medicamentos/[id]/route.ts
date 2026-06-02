import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquemaEdicao = z.object({
  nome: z.string().min(1).optional(),
  dosagem: z.string().optional(),
  frequencia: z.string().optional(),
  observacoes: z.string().optional(),
  ativo: z.boolean().optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const existente = await prisma.medicamento.findFirst({
      where: { id, profissionalId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Medicamento não encontrado" }, { status: 404 });
    }

    const corpo = await req.json();
    const resultado = esquemaEdicao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const d = resultado.data;
    const medicamento = await prisma.medicamento.update({
      where: { id },
      data: {
        ...(d.nome !== undefined && { nome: d.nome }),
        ...(d.dosagem !== undefined && { dosagem: d.dosagem || null }),
        ...(d.frequencia !== undefined && { frequencia: d.frequencia || null }),
        ...(d.observacoes !== undefined && { observacoes: d.observacoes || null }),
        ...(d.ativo !== undefined && { ativo: d.ativo }),
      },
    });

    return NextResponse.json(medicamento);
  } catch (error) {
    console.error("[MEDICAMENTOS_ID_PATCH] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao atualizar medicamento" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const existente = await prisma.medicamento.findFirst({
      where: { id, profissionalId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Medicamento não encontrado" }, { status: 404 });
    }

    const medicamento = await prisma.medicamento.update({
      where: { id },
      data: { ativo: false },
    });

    return NextResponse.json(medicamento);
  } catch (error) {
    console.error("[MEDICAMENTOS_ID_DELETE] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao inativar medicamento" }, { status: 500 });
  }
}
