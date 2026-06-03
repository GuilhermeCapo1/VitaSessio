-- AlterTable
ALTER TABLE "Sessao" ADD COLUMN     "assemblyTranscriptId" TEXT,
ADD COLUMN     "sessaoEncerradaEm" TIMESTAMP(3),
ADD COLUMN     "sessaoIniciada" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sessaoIniciadaEm" TIMESTAMP(3),
ADD COLUMN     "tipoSessao" TEXT,
ADD COLUMN     "transcricaoStatus" TEXT;
