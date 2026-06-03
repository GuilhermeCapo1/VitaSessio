import { AssemblyAI } from "assemblyai";

const cliente = new AssemblyAI({ apiKey: process.env.ASSEMBLYAI_API_KEY ?? "" });

export async function iniciarTranscricaoDiarizada(
  audioBuffer: Buffer,
  _nomeArquivo: string
): Promise<string> {
  const uploadedUrl = await cliente.files.upload(audioBuffer);
  const transcript = await cliente.transcripts.submit({
    audio_url: uploadedUrl,
    speaker_labels: true,
    language_code: "pt",
    speakers_expected: 2,
  });
  return transcript.id;
}

type ResultadoTranscricao =
  | { status: "processando" }
  | { status: "erro" }
  | { status: "concluido"; utterances: Array<{ speaker: string; text: string }> };

export async function verificarStatusTranscricao(
  transcriptId: string
): Promise<ResultadoTranscricao> {
  const transcript = await cliente.transcripts.get(transcriptId);

  if (transcript.status === "error") {
    return { status: "erro" };
  }

  if (transcript.status === "completed") {
    const utterances = (transcript.utterances ?? []).map((u) => ({
      speaker: u.speaker,
      text: u.text,
    }));
    return { status: "concluido", utterances };
  }

  return { status: "processando" };
}

export function formatarTranscricaoDiarizada(
  utterances: Array<{ speaker: string; text: string }>
): string {
  if (utterances.length === 0) return "";

  const primeiroParlante = utterances[0].speaker;

  return utterances
    .map((u) => {
      const papel = u.speaker === primeiroParlante ? "Psicóloga" : "Paciente";
      return `${papel}: ${u.text}`;
    })
    .join("\n");
}
