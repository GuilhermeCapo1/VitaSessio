import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquemaEdicao = z.object({
  perfil: z.enum(["adulto", "adolescente", "crianca"]).optional(),
  queixaPrincipal: z.string().optional(),
  historicoDoenca: z.string().optional(),
  historicoClinico: z.string().optional(),
  historicoFamiliar: z.string().optional(),
  habitosVida: z.string().optional(),
  dadosComplementares: z.record(z.string(), z.unknown()).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const existente = await prisma.anamnese.findFirst({
      where: { id, profissionalId },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Anamnese não encontrada" }, { status: 404 });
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
    const anamnese = await prisma.anamnese.update({
      where: { id },
      data: {
        ...(d.perfil !== undefined && { perfil: d.perfil }),
        ...(d.queixaPrincipal !== undefined && { queixaPrincipal: d.queixaPrincipal || null }),
        ...(d.historicoDoenca !== undefined && { historicoDoenca: d.historicoDoenca || null }),
        ...(d.historicoClinico !== undefined && { historicoClinico: d.historicoClinico || null }),
        ...(d.historicoFamiliar !== undefined && { historicoFamiliar: d.historicoFamiliar || null }),
        ...(d.habitosVida !== undefined && { habitosVida: d.habitosVida || null }),
        ...(d.dadosComplementares !== undefined && { dadosComplementares: d.dadosComplementares as Prisma.InputJsonValue }),
      },
    });

    return NextResponse.json(anamnese);
  } catch (error) {
    console.error("[ANAMNESE_ID_PATCH] Erro:", error);
    return NextResponse.json({ erro: "Erro interno ao atualizar anamnese" }, { status: 500 });
  }
}
