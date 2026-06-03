import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquemaAtualizarPacote = z.object({
  nome: z.string().min(1).optional(),
  totalSessoes: z.number().int().min(1).optional(),
  sessoesUsadas: z.number().int().min(0).optional(),
  valorTotal: z.number().min(0).optional(),
  status: z.enum(["ativo", "cancelado", "concluido"]).optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const pacote = await prisma.pacote.findFirst({
      where: { id, profissionalId },
    });

    if (!pacote) {
      return NextResponse.json({ erro: "Pacote não encontrado" }, { status: 404 });
    }

    return NextResponse.json(pacote);
  } catch (error) {
    console.error("[PACOTE_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro ao buscar pacote" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const pacoteAtual = await prisma.pacote.findFirst({
      where: { id, profissionalId },
      select: { id: true, totalSessoes: true, sessoesUsadas: true },
    });
    if (!pacoteAtual) {
      return NextResponse.json({ erro: "Pacote não encontrado" }, { status: 404 });
    }

    const corpo = await req.json();
    const resultado = esquemaAtualizarPacote.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const dados = { ...resultado.data };

    const novoUsadas = dados.sessoesUsadas ?? pacoteAtual.sessoesUsadas;
    const novoTotal = dados.totalSessoes ?? pacoteAtual.totalSessoes;
    if (novoUsadas >= novoTotal && !dados.status) {
      dados.status = "concluido";
    }

    const pacote = await prisma.pacote.update({
      where: { id },
      data: dados,
    });

    return NextResponse.json(pacote);
  } catch (error) {
    console.error("[PACOTE_PATCH] Erro:", error);
    return NextResponse.json({ erro: "Erro ao atualizar pacote" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const pacote = await prisma.pacote.findFirst({
      where: { id, profissionalId },
      select: { id: true },
    });
    if (!pacote) {
      return NextResponse.json({ erro: "Pacote não encontrado" }, { status: 404 });
    }

    await prisma.pacote.update({
      where: { id },
      data: { status: "cancelado" },
    });

    return NextResponse.json({ sucesso: true });
  } catch (error) {
    console.error("[PACOTE_DELETE] Erro:", error);
    return NextResponse.json({ erro: "Erro ao cancelar pacote" }, { status: 500 });
  }
}
