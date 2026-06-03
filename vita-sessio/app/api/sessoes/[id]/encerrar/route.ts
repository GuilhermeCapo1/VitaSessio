import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { transcreverComDiarizacao } from "@/lib/assemblyai";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;

  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const sessao = await prisma.sessao.findFirst({
      where: { id, profissionalId, arquivado: false },
      select: { id: true, pacienteId: true, sessaoIniciada: true },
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

    const buffer = Buffer.from(await audioFile.arrayBuffer());

    await prisma.sessao.update({
      where: { id },
      data: {
        sessaoEncerradaEm: new Date(),
        transcricaoStatus: "processando",
      },
    });

    const transcricao = await transcreverComDiarizacao(buffer, audioFile.name);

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

    return NextResponse.json({ transcricao, mensagem: "Sessão encerrada e transcrição concluída." });
  } catch (error) {
    console.error("[SESSAO_ENCERRAR] Erro:", error);
    await prisma.sessao
      .update({ where: { id }, data: { transcricaoStatus: "erro" } })
      .catch(() => null);
    return NextResponse.json(
      { erro: "Erro interno ao encerrar sessão" },
      { status: 500 }
    );
  }
}
