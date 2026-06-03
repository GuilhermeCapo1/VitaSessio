import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { iniciarTranscricaoDiarizada } from "@/lib/assemblyai";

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
      select: { id: true, sessaoIniciada: true },
    });
    if (!sessao) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }
    if (!sessao.sessaoIniciada) {
      return NextResponse.json({ erro: "Sessão ainda não foi iniciada" }, { status: 400 });
    }

    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        { erro: "Falha ao processar o arquivo de áudio" },
        { status: 400 }
      );
    }

    const audioFile = formData.get("audio") as File | null;
    if (!audioFile) {
      return NextResponse.json(
        { erro: "Arquivo de áudio não encontrado na requisição" },
        { status: 400 }
      );
    }

    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const transcriptId = await iniciarTranscricaoDiarizada(buffer, audioFile.name);

    await prisma.sessao.update({
      where: { id },
      data: {
        sessaoEncerradaEm: new Date(),
        assemblyTranscriptId: transcriptId,
        transcricaoStatus: "processando",
      },
    });

    return NextResponse.json({
      transcriptId,
      mensagem:
        "Transcrição em andamento. Você será notificada quando estiver pronta.",
    });
  } catch (error) {
    console.error("[SESSAO_ENCERRAR] Erro:", error);
    return NextResponse.json(
      { erro: "Erro interno ao encerrar sessão" },
      { status: 500 }
    );
  }
}
