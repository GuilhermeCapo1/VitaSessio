import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquemaCriacao = z.object({
  pacienteId: z.string().uuid("ID do paciente inválido"),
  perfil: z.enum(["adulto", "adolescente", "crianca"]).default("adulto"),
  queixaPrincipal: z.string().optional(),
  historicoDoenca: z.string().optional(),
  historicoClinico: z.string().optional(),
  historicoFamiliar: z.string().optional(),
  habitosVida: z.string().optional(),
  dadosComplementares: z.record(z.string(), z.unknown()).optional(),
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

    const anamnese = await prisma.anamnese.findFirst({
      where: { pacienteId, profissionalId },
    });

    if (!anamnese) {
      return NextResponse.json({ erro: "Anamnese não encontrada" }, { status: 404 });
    }

    return NextResponse.json(anamnese);
  } catch (error) {
    console.error("[ANAMNESE_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao buscar anamnese" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const corpo = await req.json();
    const resultado = esquemaCriacao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const {
      pacienteId,
      perfil,
      queixaPrincipal,
      historicoDoenca,
      historicoClinico,
      historicoFamiliar,
      habitosVida,
      dadosComplementares,
    } = resultado.data;

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: { id: true },
    });
    if (!paciente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    const anamnese = await prisma.anamnese.create({
      data: {
        pacienteId,
        profissionalId,
        perfil,
        queixaPrincipal: queixaPrincipal || null,
        historicoDoenca: historicoDoenca || null,
        historicoClinico: historicoClinico || null,
        historicoFamiliar: historicoFamiliar || null,
        habitosVida: habitosVida || null,
        dadosComplementares: (dadosComplementares as Prisma.InputJsonValue) ?? null,
      },
    });

    return NextResponse.json(anamnese, { status: 201 });
  } catch (error) {
    console.error("[ANAMNESE_POST] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao criar anamnese" }, { status: 500 });
  }
}
