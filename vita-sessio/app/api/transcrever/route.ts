import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { supabaseAdmin } from "@/lib/supabase-admin";
import openai from "@/lib/openai";

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const form = await req.formData();
    const arquivo = form.get("audio") as File | null;
    const sessaoId = form.get("sessaoId") as string | null;

    if (!arquivo || !sessaoId) {
      return NextResponse.json(
        { erro: "Arquivo de áudio e sessaoId são obrigatórios" },
        { status: 400 }
      );
    }

    const sessao = await prisma.sessao.findFirst({
      where: { id: sessaoId, profissionalId, arquivado: false },
      select: { id: true, pacienteId: true },
    });
    if (!sessao) {
      return NextResponse.json({ erro: "Sessão não encontrada" }, { status: 404 });
    }

    // Upload para Supabase Storage (falha silenciosa — não bloqueia transcrição)
    const caminho = `${profissionalId}/${sessaoId}/sessao-${Date.now()}.webm`;
    try {
      const buffer = Buffer.from(await arquivo.arrayBuffer());
      const { error } = await supabaseAdmin.storage
        .from("audios")
        .upload(caminho, buffer, { contentType: arquivo.type || "audio/webm", upsert: true });

      if (!error) {
        await prisma.sessao.update({
          where: { id: sessaoId },
          data: { audioUrl: caminho },
        });
      }
    } catch {
      // Upload opcional — não interrompe o fluxo
    }

    // Transcrição com Whisper
    const resultado = await openai.audio.transcriptions.create({
      file: arquivo,
      model: "whisper-1",
      language: "pt",
    });
    const transcricao = resultado.text;

    // Salva transcrição no prontuário (cria se ainda não existir)
    const prontuario = await prisma.prontuario.upsert({
      where: { sessaoId },
      update: { transcricao },
      create: {
        sessaoId,
        profissionalId,
        pacienteId: sessao.pacienteId,
        transcricao,
      },
    });

    return NextResponse.json({ transcricao, prontuarioId: prontuario.id });
  } catch (error) {
    console.error("Erro ao transcrever:", error);

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "insufficient_quota"
    ) {
      return NextResponse.json(
        { erro: "Quota da OpenAI excedida. Adicione créditos em platform.openai.com/account/billing." },
        { status: 402 }
      );
    }

    return NextResponse.json(
      { erro: "Erro interno ao transcrever áudio" },
      { status: 500 }
    );
  }
}
