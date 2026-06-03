import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquemaNovoPacote = z.object({
  pacienteId: z.string().uuid("ID do paciente inválido"),
  nome: z.string().min(1, "Informe o nome do pacote"),
  totalSessoes: z.number().int().min(1, "Mínimo 1 sessão"),
  valorTotal: z.number().min(0, "Valor inválido"),
});

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const pacienteId = req.nextUrl.searchParams.get("pacienteId");

    const pacotes = await prisma.pacote.findMany({
      where: {
        profissionalId,
        ...(pacienteId ? { pacienteId } : {}),
        status: { not: "cancelado" },
      },
      orderBy: { criadoEm: "desc" },
    });

    return NextResponse.json(pacotes);
  } catch (error) {
    console.error("[PACOTES_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro ao listar pacotes" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await req.json();
    const resultado = esquemaNovoPacote.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { pacienteId, nome, totalSessoes, valorTotal } = resultado.data;

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: { id: true },
    });
    if (!paciente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    const pacote = await prisma.pacote.create({
      data: {
        profissionalId,
        pacienteId,
        nome,
        totalSessoes,
        valorTotal,
      },
    });

    return NextResponse.json(pacote, { status: 201 });
  } catch (error) {
    console.error("[PACOTES_POST] Erro:", error);
    return NextResponse.json({ erro: "Erro ao criar pacote" }, { status: 500 });
  }
}
