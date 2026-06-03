import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquema = z.object({
  pacienteId: z.string().uuid("ID do paciente inválido"),
  hipoteses: z.string().optional(),
  objetivos: z.string().optional(),
  abordagem: z.string().optional(),
  frequencia: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const pacienteId = req.nextUrl.searchParams.get("pacienteId");
    if (!pacienteId) {
      return NextResponse.json({ erro: "pacienteId é obrigatório" }, { status: 400 });
    }

    const plano = await prisma.planoTerapeutico.findFirst({
      where: { pacienteId, profissionalId },
    });

    if (!plano) {
      return NextResponse.json({ erro: "Plano terapêutico não encontrado" }, { status: 404 });
    }

    return NextResponse.json(plano);
  } catch (error) {
    console.error("[PLANO_TERAPEUTICO_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao buscar plano terapêutico" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await req.json();
    const resultado = esquema.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { pacienteId, hipoteses, objetivos, abordagem, frequencia } = resultado.data;

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: { id: true },
    });
    if (!paciente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    const plano = await prisma.planoTerapeutico.upsert({
      where: { pacienteId },
      create: {
        pacienteId,
        profissionalId,
        hipoteses: hipoteses ?? null,
        objetivos: objetivos ?? null,
        abordagem: abordagem ?? null,
        frequencia: frequencia ?? null,
      },
      update: {
        hipoteses: hipoteses ?? null,
        objetivos: objetivos ?? null,
        abordagem: abordagem ?? null,
        frequencia: frequencia ?? null,
      },
    });

    return NextResponse.json(plano, { status: 200 });
  } catch (error) {
    console.error("[PLANO_TERAPEUTICO_POST] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao salvar plano terapêutico" }, { status: 500 });
  }
}
