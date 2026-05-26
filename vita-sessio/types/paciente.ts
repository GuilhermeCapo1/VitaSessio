export type Paciente = {
  id: string;
  profissionalId: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  dataNascimento: Date | null;
  observacoes: string | null;
  arquivado: boolean;
  criadoEm: Date;
  atualizadoEm: Date;
};

// Usado em listagens — sem dados completos
export type PacienteResumo = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  arquivado: boolean;
};

export type CriarPacienteInput = {
  nome: string;
  telefone?: string;
  email?: string;
  dataNascimento?: string;
  observacoes?: string;
};

export type AtualizarPacienteInput = Partial<CriarPacienteInput>;
