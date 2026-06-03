import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import {
  verificarStatusTranscricao,
  formatarTranscricaoDiarizada,
} from "@/lib/assemblyai";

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
      select: {
        id: true,
        pacienteId: true,
        assemblyTranscriptId: true,
        transcricaoStatus: true,
      },
    });
    if (!sessao) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }

    if (!sessao.assemblyTranscriptId) {
      return NextResponse.json({ status: "processando" });
    }

    // Retorna do cache quando já concluído ou com erro
    if (sessao.transcricaoStatus === "concluido") {
      const prontuario = await prisma.prontuario.findUnique({
        where: { sessaoId: id },
        select: { transcricao: true },
      });
      return NextResponse.json({
        status: "concluido",
        transcricao: prontuario?.transcricao ?? "",
      });
    }
    if (sessao.transcricaoStatus === "erro") {
      return NextResponse.json({ status: "erro" });
    }

    const resultado = await verificarStatusTranscricao(sessao.assemblyTranscriptId);

    if (resultado.status === "concluido") {
      const transcricao = formatarTranscricaoDiarizada(resultado.utterances);

      await prisma.$transaction([
        prisma.prontuario.upsert({
          where: { sessaoId: id },
          create: {
            sessaoId: id,
            profissionalId,
            pacienteId: sessao.pacienteId,
            transcricao,
          },
          update: { transcricao },
        }),
        prisma.sessao.update({
          where: { id },
          data: { transcricaoStatus: "concluido" },
        }),
      ]);

      return NextResponse.json({ status: "concluido", transcricao });
    }

    if (resultado.status === "erro") {
      await prisma.sessao.update({
        where: { id },
        data: { transcricaoStatus: "erro" },
      });
      return NextResponse.json({ status: "erro" });
    }

    return NextResponse.json({ status: "processando" });
  } catch (error) {
    console.error("[TRANSCRICAO_STATUS] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao verificar status da transcrição" },
      { status: 500 }
    );
  }
}
