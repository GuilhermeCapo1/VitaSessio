import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquema = z.object({
  tipoSessao: z.enum(["presencial", "online"]),
});

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const sessao = await prisma.sessao.findFirst({
      where: { id, profissionalId, arquivado: false },
      select: { id: true, status: true, sessaoIniciada: true },
    });
    if (!sessao) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }
    if (sessao.sessaoIniciada) {
      return NextResponse.json({ erro: "Sessão já iniciada" }, { status: 409 });
    }

    const corpo = await req.json();
    const resultado = esquema.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const sessaoAtualizada = await prisma.sessao.update({
      where: { id },
      data: {
        sessaoIniciada: true,
        sessaoIniciadaEm: new Date(),
        tipoSessao: resultado.data.tipoSessao,
      },
      include: { paciente: { select: { id: true, nome: true } } },
    });

    return NextResponse.json(sessaoAtualizada);
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao iniciar sessão" },
      { status: 500 }
    );
  }
}
