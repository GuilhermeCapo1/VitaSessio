import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquema = z.object({
  pacienteId: z.string().uuid("ID do paciente inválido"),
  motivo: z.enum(["alta", "transferencia", "interrupcao", "outro"]).optional(),
  resumoProcesso: z.string().optional(),
  evolucaoGeral: z.string().optional(),
  encaminhamentos: z.string().optional(),
  dataEncerramento: z.string().optional(),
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

    const encerramento = await prisma.encerramentoCaso.findFirst({
      where: { pacienteId, profissionalId },
    });

    if (!encerramento) {
      return NextResponse.json({ erro: "Encerramento de caso não encontrado" }, { status: 404 });
    }

    return NextResponse.json(encerramento);
  } catch (error) {
    console.error("[ENCERRAMENTO_CASO_GET] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao buscar encerramento de caso" }, { status: 500 });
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

    const { pacienteId, motivo, resumoProcesso, evolucaoGeral, encaminhamentos, dataEncerramento } = resultado.data;

    const paciente = await prisma.paciente.findFirst({
      where: { id: pacienteId, profissionalId, arquivado: false },
      select: { id: true },
    });
    if (!paciente) {
      return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
    }

    const encerramento = await prisma.encerramentoCaso.upsert({
      where: { pacienteId },
      create: {
        pacienteId,
        profissionalId,
        motivo: motivo ?? null,
        resumoProcesso: resumoProcesso ?? null,
        evolucaoGeral: evolucaoGeral ?? null,
        encaminhamentos: encaminhamentos ?? null,
        dataEncerramento: dataEncerramento ? new Date(dataEncerramento) : null,
      },
      update: {
        motivo: motivo ?? null,
        resumoProcesso: resumoProcesso ?? null,
        evolucaoGeral: evolucaoGeral ?? null,
        encaminhamentos: encaminhamentos ?? null,
        dataEncerramento: dataEncerramento ? new Date(dataEncerramento) : null,
      },
    });

    return NextResponse.json(encerramento, { status: 200 });
  } catch (error) {
    console.error("[ENCERRAMENTO_CASO_POST] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao salvar encerramento de caso" }, { status: 500 });
  }
}
