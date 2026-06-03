"use client";

import { useEffect, useRef, useState } from "react";
import { X, Mic, Monitor, Building2, Laptop, StopCircle, CheckCircle, AlertCircle } from "lucide-react";
import { obterHeadersAuth } from "@/lib/auth-client";

type SessaoAoVivo = {
  id: string;
  dataHora: string;
  duracaoMin: number;
  paciente: { id: string; nome: string };
};

type Props = {
  sessao: SessaoAoVivo;
  onFechar: () => void;
  onSessaoEncerrada: (sessaoId: string) => void;
};

type Passo =
  | "tipo"
  | "opcao-online"
  | "gravando"
  | "confirmando"
  | "enviando"
  | "concluido";

const ALTURAS_BARRA = [16, 28, 36, 20, 32, 40, 24, 36, 20, 28, 16, 32];

function Ondas({ ativo }: { ativo: boolean }) {
  return (
    <div className="flex items-center gap-1 justify-center h-12">
      {ALTURAS_BARRA.map((h, i) => (
        <div
          key={i}
          className={`w-1.5 rounded-full transition-all ${ativo ? "bg-[#C9847A]" : "bg-[#D4C5C0]"}`}
          style={{
            height: `${h}px`,
            animation: ativo ? `bounce 1s ease-in-out ${i * 0.08}s infinite alternate` : "none",
          }}
        />
      ))}
    </div>
  );
}

function formatarTempo(segundos: number): string {
  const h = Math.floor(segundos / 3600).toString().padStart(2, "0");
  const m = Math.floor((segundos % 3600) / 60).toString().padStart(2, "0");
  const s = (segundos % 60).toString().padStart(2, "0");
  return `${h}:${m}:${s}`;
}

export function ModalSessaoAoVivo({ sessao, onFechar, onSessaoEncerrada }: Props) {
  const [passo, setPasso] = useState<Passo>("tipo");
  const [tipoSessao, setTipoSessao] = useState<"presencial" | "online" | null>(null);
  const [tempoDecorrido, setTempoDecorrido] = useState(0);
  const [erroMidia, setErroMidia] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const blobFinalRef = useRef<Blob | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (passo === "gravando") {
      intervalRef.current = setInterval(() => {
        setTempoDecorrido((t) => t + 1);
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [passo]);

  // Libera a mídia ao fechar o modal
  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  function iniciarMediaRecorder(stream: MediaStream) {
    streamRef.current = stream;
    chunksRef.current = [];

    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    mediaRecorder.start(1000);
    setPasso("gravando");
  }

  async function iniciarPresencial() {
    setErroMidia(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      iniciarMediaRecorder(stream);
    } catch {
      setErroMidia(
        "Permissão para microfone negada. Verifique as configurações do seu navegador."
      );
    }
  }

  async function iniciarOnlineComTela() {
    setErroMidia(null);
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        audio: true,
        video: false,
      });
      iniciarMediaRecorder(stream);
    } catch {
      setErroMidia(
        "Compartilhamento de tela cancelado ou permissão negada. Tente usar apenas o microfone."
      );
    }
  }

  async function iniciarOnlineComMicrofone() {
    setErroMidia(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      iniciarMediaRecorder(stream);
    } catch {
      setErroMidia(
        "Permissão para microfone negada. Verifique as configurações do seu navegador."
      );
    }
  }

  async function selecionarTipo(tipo: "presencial" | "online") {
    setTipoSessao(tipo);

    const headers = await obterHeadersAuth();
    await fetch(`/api/sessoes/${sessao.id}/iniciar`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ tipoSessao: tipo }),
    });

    if (tipo === "presencial") {
      await iniciarPresencial();
    } else {
      setPasso("opcao-online");
    }
  }

  function solicitarEncerramento() {
    if (!mediaRecorderRef.current || passo !== "gravando") return;

    if (intervalRef.current) clearInterval(intervalRef.current);

    const recorder = mediaRecorderRef.current;

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "audio/webm" });
      blobFinalRef.current = blob;
      setPasso("confirmando");
    };

    recorder.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }

  async function confirmarEncerramento() {
    if (!blobFinalRef.current) return;
    setPasso("enviando");
    setErroEnvio(null);

    try {
      const headers = await obterHeadersAuth();

      const formData = new FormData();
      formData.append("audio", blobFinalRef.current, "sessao.webm");

      const respEncerrar = await fetch(`/api/sessoes/${sessao.id}/encerrar`, {
        method: "POST",
        headers,
        body: formData,
      });

      if (!respEncerrar.ok) {
        const json = await respEncerrar.json().catch(() => ({}));
        throw new Error(json.erro ?? "Erro ao enviar áudio");
      }

      await fetch(`/api/sessoes/${sessao.id}`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ status: "realizada" }),
      });

      setPasso("concluido");
    } catch (e) {
      setErroEnvio(e instanceof Error ? e.message : "Erro ao enviar áudio para transcrição");
      setPasso("confirmando");
    }
  }

  function fecharAposConcluir() {
    onSessaoEncerrada(sessao.id);
    onFechar();
  }

  const horaSessao = new Date(sessao.dataHora).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dataSessao = new Date(sessao.dataHora).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={passo === "gravando" ? undefined : onFechar} />
      <div className="relative bg-[#F7F4F2] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#D4C5C0]/60">
          <div>
            <h2 className="font-display text-xl text-[#1E2A3A]">
              Sessão com {sessao.paciente.nome.split(" ")[0]}
            </h2>
            <p className="text-xs text-[#1E2A3A]/50 mt-0.5">
              {dataSessao} às {horaSessao} · {sessao.duracaoMin} min
            </p>
          </div>
          {passo !== "gravando" && (
            <button
              onClick={onFechar}
              className="text-[#1E2A3A]/40 hover:text-[#1E2A3A] transition-colors"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <div className="px-6 py-8">
          {/* Passo 1: Seleção do tipo */}
          {passo === "tipo" && (
            <div className="space-y-6">
              <p className="text-sm font-medium text-[#1E2A3A] text-center">
                Como é esta sessão?
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => selecionarTipo("presencial")}
                  className="flex flex-col items-center gap-3 py-8 border-2 border-[#D4C5C0] hover:border-[#C9847A] hover:bg-[#FDF5F4] rounded-xl transition-all group"
                >
                  <Building2 size={32} className="text-[#1E2A3A]/50 group-hover:text-[#C9847A] transition-colors" />
                  <span className="text-sm font-medium text-[#1E2A3A]">Presencial</span>
                </button>
                <button
                  onClick={() => selecionarTipo("online")}
                  className="flex flex-col items-center gap-3 py-8 border-2 border-[#D4C5C0] hover:border-[#C9847A] hover:bg-[#FDF5F4] rounded-xl transition-all group"
                >
                  <Laptop size={32} className="text-[#1E2A3A]/50 group-hover:text-[#C9847A] transition-colors" />
                  <span className="text-sm font-medium text-[#1E2A3A]">Online</span>
                </button>
              </div>
              {erroMidia && (
                <p className="text-sm text-red-500 flex items-center gap-1.5">
                  <AlertCircle size={14} />
                  {erroMidia}
                </p>
              )}
              <button
                onClick={onFechar}
                className="w-full py-2 text-sm text-[#1E2A3A]/50 hover:text-[#1E2A3A] transition-colors"
              >
                Cancelar
              </button>
            </div>
          )}

          {/* Passo 1b: Opções para sessão online */}
          {passo === "opcao-online" && (
            <div className="space-y-5">
              <p className="text-sm text-[#1E2A3A]/70 text-center leading-relaxed">
                Para capturar o áudio da sessão online, compartilhe a aba com
                áudio ativado.
              </p>
              <button
                onClick={iniciarOnlineComTela}
                className="w-full flex items-center justify-center gap-2.5 py-3 border-2 border-[#D4C5C0] hover:border-[#C9847A] hover:bg-[#FDF5F4] rounded-xl text-sm font-medium text-[#1E2A3A] transition-all"
              >
                <Monitor size={18} className="text-[#C9847A]" />
                Compartilhar aba com áudio
              </button>
              <div className="flex items-center gap-3">
                <div className="flex-1 border-t border-[#D4C5C0]" />
                <span className="text-xs text-[#1E2A3A]/40">ou</span>
                <div className="flex-1 border-t border-[#D4C5C0]" />
              </div>
              <button
                onClick={iniciarOnlineComMicrofone}
                className="w-full flex items-center justify-center gap-2.5 py-3 border-2 border-[#D4C5C0] hover:border-[#C9847A] hover:bg-[#FDF5F4] rounded-xl text-sm font-medium text-[#1E2A3A] transition-all"
              >
                <Mic size={18} className="text-[#C9847A]" />
                Usar apenas meu microfone
              </button>
              {erroMidia && (
                <p className="text-sm text-red-500 flex items-center gap-1.5">
                  <AlertCircle size={14} />
                  {erroMidia}
                </p>
              )}
              <button
                onClick={() => setPasso("tipo")}
                className="w-full py-2 text-sm text-[#1E2A3A]/50 hover:text-[#1E2A3A] transition-colors"
              >
                Voltar
              </button>
            </div>
          )}

          {/* Passo 2: Gravando */}
          {passo === "gravando" && (
            <div className="space-y-8 text-center">
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-sm font-medium text-[#1E2A3A]/70">
                    {tipoSessao === "presencial" ? "Gravando..." : "Capturando áudio..."}
                  </span>
                </div>
                <p className="font-mono text-4xl font-semibold text-[#1E2A3A] tracking-widest">
                  {formatarTempo(tempoDecorrido)}
                </p>
              </div>

              <Ondas ativo />

              <p className="text-xs text-[#1E2A3A]/40">
                {tipoSessao === "presencial"
                  ? "Microfone ativo — fale próximo ao dispositivo"
                  : "Áudio sendo capturado"}
              </p>

              <button
                onClick={solicitarEncerramento}
                className="flex items-center justify-center gap-2 mx-auto px-6 py-3 bg-[#1E2A3A] hover:bg-[#1E2A3A]/85 text-white rounded-xl text-sm font-medium transition-colors"
              >
                <StopCircle size={16} />
                Encerrar sessão
              </button>
            </div>
          )}

          {/* Passo 3: Confirmação */}
          {passo === "confirmando" && (
            <div className="space-y-6 text-center">
              <div className="space-y-2">
                <p className="text-base font-medium text-[#1E2A3A]">
                  Encerrar a sessão e enviar áudio para transcrição?
                </p>
                <p className="text-sm text-[#1E2A3A]/50">
                  Duração gravada: {formatarTempo(tempoDecorrido)}
                </p>
              </div>
              {erroEnvio && (
                <p className="text-sm text-red-500 flex items-center justify-center gap-1.5">
                  <AlertCircle size={14} />
                  {erroEnvio}
                </p>
              )}
              <div className="flex gap-3">
                <button
                  onClick={confirmarEncerramento}
                  className="flex-1 py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Sim, encerrar e transcrever
                </button>
                <button
                  onClick={() => {
                    blobFinalRef.current = null;
                    setPasso("tipo");
                  }}
                  className="px-4 py-2.5 border border-[#D4C5C0] text-sm text-[#1E2A3A]/60 hover:text-[#1E2A3A] rounded-lg transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {/* Passo 4: Enviando */}
          {passo === "enviando" && (
            <div className="space-y-4 text-center py-4">
              <div className="w-10 h-10 border-2 border-[#C9847A] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-[#1E2A3A]/70">Enviando áudio para transcrição...</p>
            </div>
          )}

          {/* Passo 5: Concluído */}
          {passo === "concluido" && (
            <div className="space-y-6 text-center">
              <div className="space-y-3">
                <CheckCircle size={40} className="text-[#2E7D5E] mx-auto" />
                <p className="text-base font-medium text-[#1E2A3A]">
                  Áudio enviado com sucesso!
                </p>
                <p className="text-sm text-[#1E2A3A]/55 leading-relaxed">
                  A transcrição estará disponível em alguns minutos. Você verá um indicador
                  na sessão quando estiver pronta.
                </p>
              </div>
              <button
                onClick={fecharAposConcluir}
                className="w-full py-2.5 bg-[#C9847A] hover:bg-[#B5706A] text-white rounded-lg text-sm font-medium transition-colors"
              >
                Fechar
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0% { transform: scaleY(0.4); }
          100% { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
}
