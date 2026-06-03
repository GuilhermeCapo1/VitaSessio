-- AlterTable
ALTER TABLE "Paciente" ADD COLUMN     "consentimentoGravacao" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "consentimentoGravacaoDataEm" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Sessao" ADD COLUMN     "gravacaoComDiarizacao" BOOLEAN NOT NULL DEFAULT false;
