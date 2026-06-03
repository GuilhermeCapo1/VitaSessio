import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { obterProfissionalId } from "@/lib/auth-api";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { transcreverAudio, transcreverComDiarizacao } from "@/lib/assemblyai";

export async function POST(req: NextRequest) {
  try {
    const profissionalId = await obterProfissionalId(req);
    if (!profissionalId) {
      return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
    }

    const form = await req.formData();
    const arquivo = form.get("audio") as File | null;
    const sessaoId = form.get("sessaoId") as string | null;
    const comDiarizacao = form.get("comDiarizacao") as string | null;

    if (!arquivo || arquivo.size === 0) {
      return NextResponse.json({ erro: "Arquivo de áudio inválido" }, { status: 400 });
    }

    const TAMANHO_MAXIMO = 25 * 1024 * 1024;
    if (arquivo.size > TAMANHO_MAXIMO) {
      return NextResponse.json(
        { erro: "Arquivo muito grande. O limite é 25MB." },
        { status: 413 }
      );
    }

    const tiposPermitidos = ["audio/webm", "audio/mp4", "audio/mpeg", "audio/wav", "audio/ogg"];
    if (!tiposPermitidos.includes(arquivo.type)) {
      return NextResponse.json(
        { erro: "Formato de áudio não suportado." },
        { status: 415 }
      );
    }

    if (!sessaoId) {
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

    const buffer = Buffer.from(await arquivo.arrayBuffer());

    // Upload para Supabase Storage (falha silenciosa — não bloqueia transcrição)
    const caminho = `${profissionalId}/${sessaoId}/sessao-${Date.now()}.webm`;
    try {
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

    // Transcrição com AssemblyAI
    const transcricao =
      comDiarizacao === "true"
        ? await transcreverComDiarizacao(buffer, arquivo.name)
        : await transcreverAudio(buffer, arquivo.name);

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
    return NextResponse.json(
      { erro: "Erro interno ao transcrever áudio" },
      { status: 500 }
    );
  }
}
