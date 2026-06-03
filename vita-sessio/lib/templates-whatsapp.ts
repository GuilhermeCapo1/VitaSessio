function formatarDataHora(dataHora: Date): string {
  const dia = dataHora.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const hora = dataHora.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
  return `${dia} às ${hora}`;
}

export function mensagemConfirmacaoAgendamento(dados: {
  nomePaciente: string;
  nomeProfissional: string;
  especialidade: string;
  dataHora: Date;
  duracaoMin: number;
  telefoneProfissional: string | null;
}): string {
  const especialidadeLabel: Record<string, string> = {
    psicologia: "psicólogo(a)",
    fisioterapia: "fisioterapeuta",
    nutricao: "nutricionista",
    fonoaudiologia: "fonoaudiólogo(a)",
    terapia_ocupacional: "terapeuta ocupacional",
    outro: "profissional de saúde",
  };
  const titulo = especialidadeLabel[dados.especialidade] ?? "profissional de saúde";
  const linhaContato = dados.telefoneProfissional
    ? `📞 Contato: ${dados.telefoneProfissional}`
    : `Qualquer dúvida, entre em contato diretamente com ${dados.nomeProfissional.split(" ")[0]}.`;

  return `Olá, ${dados.nomePaciente}! 👋

Sua consulta foi agendada com sucesso.

👤 Profissional: ${dados.nomeProfissional} (${titulo})
📅 Data e hora: ${formatarDataHora(dados.dataHora)}
⏱ Duração: ${dados.duracaoMin} minutos

${linhaContato}

Até lá! 😊`;
}

export function mensagemLembrete24h(dados: {
  nomePaciente: string;
  nomeProfissional: string;
  dataHora: Date;
  duracaoMin: number;
  telefoneProfissional: string | null;
}): string {
  const linhaContato = dados.telefoneProfissional
    ? `📞 Contato: ${dados.telefoneProfissional}`
    : "";

  return `Olá, ${dados.nomePaciente}! 🔔

Lembrete: você tem uma consulta amanhã com ${dados.nomeProfissional}.

📅 ${formatarDataHora(dados.dataHora)}
⏱ Duração: ${dados.duracaoMin} minutos${linhaContato ? `\n${linhaContato}` : ""}

Até amanhã! 😊`;
}

export function mensagemResumoDia(dados: {
  nomeProfissional: string;
  data: Date;
  sessoes: Array<{ hora: string; paciente: string; status: string }>;
}): string {
  const dataFormatada = dados.data.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Sao_Paulo",
  });

  const statusLabel: Record<string, string> = {
    agendada: "📅",
    realizada: "✅",
    cancelada: "❌",
    falta: "⚠️",
  };

  const linhasSessoes = dados.sessoes
    .map((s) => `${statusLabel[s.status] ?? "•"} ${s.hora} — ${s.paciente}`)
    .join("\n");

  return `Bom dia, ${dados.nomeProfissional.split(" ")[0]}! ☀️

Aqui está o resumo da sua agenda de hoje (${dataFormatada}):

${linhasSessoes}

Total: ${dados.sessoes.length} sessão(ões) agendada(s).

Tenha um ótimo dia! 💙`;
}

export function mensagemLembrete1h(dados: {
  nomePaciente: string;
  nomeProfissional: string;
  dataHora: Date;
  telefoneProfissional: string | null;
}): string {
  const linhaContato = dados.telefoneProfissional
    ? `📞 Contato: ${dados.telefoneProfissional}`
    : "";

  return `Olá, ${dados.nomePaciente}! ⏰

Sua consulta com ${dados.nomeProfissional} começa em aproximadamente 1 hora.

📅 ${formatarDataHora(dados.dataHora)}${linhaContato ? `\n${linhaContato}` : ""}

Até já! 😊`;
}
