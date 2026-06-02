import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquemaNovo = z.object({
  pacienteId: z.string().uuid("ID do paciente inválido"),
  nome: z.string().min(1, "Nome do medicamento é obrigatório"),
  dosagem: z.string().optional(),
  frequencia: z.string().optional(),
  observacoes: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const pacienteId = searchParams.get("pacienteId");
    if (!pacienteId) {
      return NextResponse.json({ erro: "pacienteId é obrigatório" }, { status: 400 });
    }

    const incluirInativos = searchParams.get("incluirInativos") === "true";

    const medicamentos = await prisma.medicamento.findMany({
      where: {
        pacienteId,
        profissionalId,
        ...(incluirInativos ? {} : { ativo: true }),
      },
      orderBy: { criadoEm: "asc" },
    });

    return NextResponse.json(medicamentos);
  } catch (error) {
    console.error("[MEDICAMENTOS_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao listar medicamentos" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await req.json();
    const resultado = esquemaNovo.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { pacienteId, nome, dosagem, frequencia, observacoes } = resultado.data;

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: { id: true },
    });
    if (!paciente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    const medicamento = await prisma.medicamento.create({
      data: {
        pacienteId,
        profissionalId,
        nome,
        dosagem: dosagem || null,
        frequencia: frequencia || null,
        observacoes: observacoes || null,
      },
    });

    return NextResponse.json(medicamento, { status: 201 });
  } catch (error) {
    console.error("[MEDICAMENTOS_POST] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao cadastrar medicamento" }, { status: 500 });
  }
}
