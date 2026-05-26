export type StatusSessao = "agendada" | "realizada" | "cancelada" | "falta";

export type Sessao = {
  id: string;
  profissionalId: string;
  pacienteId: string;
  dataHora: Date;
  duracaoMin: number;
  valor: number;
  status: StatusSessao;
  audioUrl: string | null;
  criadoEm: Date;
  atualizadoEm: Date;
};

export type SessaoComPaciente = Sessao & {
  paciente: {
    id: string;
    nome: string;
  };
};

export type CriarSessaoInput = {
  pacienteId: string;
  dataHora: string;
  duracaoMin?: number;
  valor: number;
};

export type AtualizarStatusSessaoInput = {
  status: StatusSessao;
};
