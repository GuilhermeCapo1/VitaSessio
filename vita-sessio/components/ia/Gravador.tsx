"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Pause, Play, Square, Upload } from "lucide-react";
import { supabaseCliente } from "@/lib/supabase-cliente";

type Estado = "idle" | "gravando" | "pausado" | "concluido" | "enviando";

interface GravadorProps {
  sessaoId: string;
  prontuarioId: string | null;
  comDiarizacao: boolean;
  onTranscricao: (transcricao: string, prontuarioId: string) => void;
}

function formatarTempo(segundos: number): string {
  const m = Math.floor(segundos / 60).toString().padStart(2, "0");
  const s = (segundos % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export function Gravador({ sessaoId, comDiarizacao, onTranscricao }: GravadorProps) {
  const [estado, setEstado] = useState<Estado>("idle");
  const [segundos, setSegundos] = useState(0);
  const [urlAudio, setUrlAudio] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const gravadorRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const blobRef = useRef<Blob | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (urlAudio) URL.revokeObjectURL(urlAudio);
    };
  }, [urlAudio]);

  function iniciarTimer() {
    timerRef.current = setInterval(() => setSegundos((s) => s + 1), 1000);
  }

  function pararTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function iniciarGravacao() {
    setErro(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const gravador = new MediaRecorder(stream, { mimeType });
      gravadorRef.current = gravador;
      chunksRef.current = [];

      gravador.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      gravador.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        blobRef.current = blob;
        const url = URL.createObjectURL(blob);
        setUrlAudio(url);
        setEstado("concluido");
        stream.getTracks().forEach((t) => t.stop());
      };

      gravador.start(1000);
      setEstado("gravando");
      setSegundos(0);
      iniciarTimer();
    } catch {
      setErro("Não foi possível acessar o microfone. Verifique as permissões do navegador.");
    }
  }

  function pausarGravacao() {
    gravadorRef.current?.pause();
    pararTimer();
    setEstado("pausado");
  }

  function continuarGravacao() {
    gravadorRef.current?.resume();
    iniciarTimer();
    setEstado("gravando");
  }

  function pararGravacao() {
    pararTimer();
    gravadorRef.current?.stop();
  }

  function regravar() {
    blobRef.current = null;
    if (urlAudio) {
      URL.revokeObjectURL(urlAudio);
      setUrlAudio(null);
    }
    setEstado("idle");
    setSegundos(0);
    setErro(null);
  }

  async function transcrever() {
    if (!blobRef.current) return;
    setEstado("enviando");
    setErro(null);

    try {
      const {
        data: { session },
      } = await supabaseCliente.auth.getSession();
      const token = session?.access_token;
      const headers: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const formData = new FormData();
      formData.append("audio", blobRef.current, "sessao.webm");
      formData.append("sessaoId", sessaoId);
      formData.append("comDiarizacao", comDiarizacao ? "true" : "false");

      const resp = await fetch("/api/transcrever", {
        method: "POST",
        headers,
        body: formData,
      });

      if (!resp.ok) {
        const json = await resp.json();
        throw new Error(json.erro ?? "Erro ao transcrever");
      }

      const { transcricao, prontuarioId } = await resp.json();
      onTranscricao(transcricao, prontuarioId ?? "");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao enviar áudio para transcrição");
      setEstado("concluido");
    }
  }

  return (
    <div className="bg-[#F7F4F2] border border-[#D4C5C0]/60 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Mic size={14} className="text-[#C9847A]" />
        <span className="text-xs font-semibold tracking-widest uppercase text-[#1E2A3A]/50">
          Gravação da sessão
        </span>
      </div>

      {estado === "idle" && (
        <button
          onClick={iniciarGravacao}
          className="flex items-center gap-2 px-4 py-2 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-colors"
        >
          <Mic size={14} />
          Iniciar gravação
        </button>
      )}

      {(estado === "gravando" || estado === "pausado") && (
        <div className="flex items-center gap-3 flex-wrap">
          <span className="flex items-center gap-2 text-sm font-mono tabular-nums text-[#1E2A3A]">
            {estado === "gravando" && (
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            )}
            {formatarTempo(segundos)}
          </span>

          {estado === "gravando" ? (
            <button
              onClick={pausarGravacao}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-[#D4C5C0] bg-white rounded-md text-xs text-[#1E2A3A]/70 hover:border-[#C9847A] transition-colors"
            >
              <Pause size={12} />
              Pausar
            </button>
          ) : (
            <button
              onClick={continuarGravacao}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-[#D4C5C0] bg-white rounded-md text-xs text-[#1E2A3A]/70 hover:border-[#C9847A] transition-colors"
            >
              <Play size={12} />
              Continuar
            </button>
          )}

          <button
            onClick={pararGravacao}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1E2A3A] text-white rounded-md text-xs hover:bg-[#1E2A3A]/80 transition-colors"
          >
            <Square size={12} />
            Parar
          </button>
        </div>
      )}

      {estado === "concluido" && urlAudio && (
        <div className="space-y-3">
          <audio src={urlAudio} controls className="w-full h-9" />
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={transcrever}
              className="flex items-center gap-2 px-4 py-2 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-md text-sm font-medium transition-colors"
            >
              <Upload size={14} />
              {comDiarizacao ? "Transcrever sessão com IA" : "Transcrever anotação com IA"}
            </button>
            <button
              onClick={regravar}
              className="px-3 py-2 text-xs text-[#1E2A3A]/50 hover:text-[#1E2A3A] transition-colors"
            >
              Regravar
            </button>
          </div>
        </div>
      )}

      {estado === "enviando" && (
        <div className="flex items-center gap-2 text-sm text-[#1E2A3A]/60">
          <Loader2 size={15} className="animate-spin" />
          {comDiarizacao ? "Transcrevendo sessão..." : "Transcrevendo..."}
        </div>
      )}

      {erro && <p className="mt-2 text-xs text-red-500">{erro}</p>}
    </div>
  );
}
