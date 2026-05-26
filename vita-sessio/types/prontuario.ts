export type Prontuario = {
  id: string;
  sessaoId: string;
  profissionalId: string;
  pacienteId: string;
  dados: string | null;
  avaliacao: string | null;
  plano: string | null;
  transcricao: string | null;
  geradoPorIA: boolean;
  criadoEm: Date;
  atualizadoEm: Date;
};

export type CriarProntuarioInput = {
  sessaoId: string;
  dados?: string;
  avaliacao?: string;
  plano?: string;
  transcricao?: string;
  geradoPorIA?: boolean;
};

export type AtualizarProntuarioInput = {
  dados?: string;
  avaliacao?: string;
  plano?: string;
};
