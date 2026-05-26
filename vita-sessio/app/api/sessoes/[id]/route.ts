import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";

const esquemaEdicao = z.object({
  status: z.enum(["agendada", "realizada", "cancelada", "falta"]).optional(),
  pacienteId: z.string().uuid("ID do paciente inválido").optional(),
  dataHora: z.string().datetime("Data/hora inválida").optional(),
  duracaoMin: z.number().int().min(10).max(240).optional(),
  valor: z.number().min(0).optional(),
});

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }
    const { id } = await params;
    const sessao = await prisma.sessao.findFirst({
      where: { id, profissionalId, arquivado: false },
      include: { paciente: { select: { id: true, nome: true } } },
    });
    if (!sessao) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }
    return NextResponse.json(sessao);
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

    const existente = await prisma.sessao.findFirst({
      where: { id, profissionalId, arquivado: false },
      select: { id: true, dataHora: true, duracaoMin: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }

    const corpo = await req.json();
    const resultado = esquemaEdicao.safeParse(corpo);
    if (!resultado.success) {
      return NextResponse.json(
        { erro: "Dados inválidos", detalhes: resultado.error.flatten() },
        { status: 400 }
      );
    }

    const { status, pacienteId, dataHora, duracaoMin, valor } = resultado.data;

    if (pacienteId) {
      const paciente = await prisma.paciente.findFirst({
        where: { id: pacienteId, profissionalId, arquivado: false },
        select: { id: true },
      });
      if (!paciente) {
        return NextResponse.json({ erro: "Paciente não encontrado" }, { status: 404 });
      }
    }

    // Verificar conflito se horário ou duração foi alterado
    if (dataHora !== undefined || duracaoMin !== undefined) {
      const novaDataHora = dataHora ? new Date(dataHora) : existente.dataHora;
      const novaDuracao = duracaoMin ?? existente.duracaoMin;
      const novoFim = new Date(novaDataHora.getTime() + novaDuracao * 60_000);
      const limiteInferior = new Date(novaDataHora.getTime() - 240 * 60_000);

      const candidatos = await prisma.sessao.findMany({
        where: {
          profissionalId,
          arquivado: false,
          status: { notIn: ["cancelada", "falta"] },
          dataHora: { gte: limiteInferior, lt: novoFim },
          id: { not: id },
        },
        select: { dataHora: true, duracaoMin: true },
      });

      const temConflito = candidatos.some((s) => {
        const fim = new Date(s.dataHora.getTime() + s.duracaoMin * 60_000);
        return fim > novaDataHora;
      });

      if (temConflito) {
        return NextResponse.json(
          { erro: "Já existe uma sessão agendada nesse horário." },
          { status: 409 }
        );
      }
    }

    const sessao = await prisma.sessao.update({
      where: { id },
      data: {
        ...(status !== undefined && { status }),
        ...(pacienteId !== undefined && { pacienteId }),
        ...(dataHora !== undefined && { dataHora: new Date(dataHora) }),
        ...(duracaoMin !== undefined && { duracaoMin }),
        ...(valor !== undefined && { valor }),
      },
      include: {
        paciente: { select: { id: true, nome: true } },
      },
    });

    return NextResponse.json(sessao);
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao atualizar sessão" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const { id } = await params;

    const existente = await prisma.sessao.findFirst({
      where: { id, profissionalId, arquivado: false },
      select: { id: true },
    });
    if (!existente) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }

    // Bloquear exclusão se houver prontuário com conteúdo clínico registrado
    const prontuario = await prisma.prontuario.findUnique({
      where: { sessaoId: id },
      select: { dados: true, avaliacao: true, plano: true },
    });

    const temConteudoClinico =
      prontuario &&
      [prontuario.dados, prontuario.avaliacao, prontuario.plano].some(
        (campo) => campo?.trim()
      );

    if (temConteudoClinico) {
      return NextResponse.json(
        {
          erro: "Esta sessão possui um prontuário com registros clínicos e não pode ser excluída (Resolução CFP nº 001/2009). Para remover da agenda, altere o status para 'Cancelada'.",
        },
        { status: 403 }
      );
    }

    // Prontuário vazio ou inexistente — pode excluir em cascata
    await prisma.$transaction([
      prisma.prontuario.deleteMany({ where: { sessaoId: id } }),
      prisma.sessao.update({ where: { id }, data: { arquivado: true } }),
    ]);

    return new NextResponse(null, { status: 204 });
  } catch {
    return NextResponse.json(
      { erro: "Erro interno ao remover sessão" },
      { status: 500 }
    );
  }
}
