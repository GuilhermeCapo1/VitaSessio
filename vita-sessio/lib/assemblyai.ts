import { AssemblyAI } from "assemblyai";

const cliente = new AssemblyAI({ apiKey: process.env.ASSEMBLYAI_API_KEY ?? "" });

const INTERVALO_POLLING_MS = 3000;
const MAX_ITERACOES = 200; // 200 * 3s = 10 min

async function aguardarTranscricao(transcriptId: string) {
  for (let i = 0; i < MAX_ITERACOES; i++) {
    await new Promise((r) => setTimeout(r, INTERVALO_POLLING_MS));
    const transcript = await cliente.transcripts.get(transcriptId);
    if (transcript.status === "completed") return transcript;
    if (transcript.status === "error") {
      throw new Error(`AssemblyAI erro: ${transcript.error ?? "desconhecido"}`);
    }
  }
  throw new Error("Timeout: transcrição excedeu 10 minutos");
}

export async function transcreverAudio(
  audioBuffer: Buffer,
  nomeArquivo: string
): Promise<string> {
  void nomeArquivo;
  const uploadedUrl = await cliente.files.upload(audioBuffer);
  const submetido = await cliente.transcripts.submit({
    audio_url: uploadedUrl,
    speaker_labels: false,
    language_code: "pt",
  });
  const transcript = await aguardarTranscricao(submetido.id);
  return transcript.text ?? "";
}

export async function transcreverComDiarizacao(
  audioBuffer: Buffer,
  nomeArquivo: string
): Promise<string> {
  void nomeArquivo;
  const uploadedUrl = await cliente.files.upload(audioBuffer);
  const submetido = await cliente.transcripts.submit({
    audio_url: uploadedUrl,
    speaker_labels: true,
    language_code: "pt",
  });
  const transcript = await aguardarTranscricao(submetido.id);
  const utterances = transcript.utterances ?? [];
  if (utterances.length === 0) return transcript.text ?? "";
  return utterances
    .map((u) => `Speaker ${u.speaker}: ${u.text}`)
    .join("\n");
}
