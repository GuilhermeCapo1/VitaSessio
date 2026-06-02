-- AlterTable
ALTER TABLE "Cobranca" ADD COLUMN     "lembretePagamentoEnviadoEm" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Paciente" ADD COLUMN     "contatoEmergenciaNome" TEXT,
ADD COLUMN     "contatoEmergenciaRelacao" TEXT,
ADD COLUMN     "contatoEmergenciaTelefone" TEXT,
ADD COLUMN     "planoSaude" TEXT;

-- AlterTable
ALTER TABLE "Profissional" ADD COLUMN     "especialidade" TEXT NOT NULL DEFAULT 'psicologia',
ADD COLUMN     "registroProfissional" TEXT;

-- AlterTable
ALTER TABLE "Sessao" ADD COLUMN     "lembretEnviado" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "recorrencia" TEXT,
ADD COLUMN     "recorrenciaGrupoId" TEXT;
