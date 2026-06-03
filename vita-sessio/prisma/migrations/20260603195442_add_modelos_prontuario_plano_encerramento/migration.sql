-- AlterTable
ALTER TABLE "Paciente" ADD COLUMN     "modeloProntuario" TEXT NOT NULL DEFAULT 'DAP';

-- AlterTable
ALTER TABLE "Prontuario" ADD COLUMN     "comportamento" TEXT,
ADD COLUMN     "evolucaoLivre" TEXT,
ADD COLUMN     "intervencao" TEXT,
ADD COLUMN     "modeloUsado" TEXT NOT NULL DEFAULT 'DAP',
ADD COLUMN     "objetivo" TEXT,
ADD COLUMN     "resposta" TEXT,
ADD COLUMN     "subjetivo" TEXT;

-- CreateTable
CREATE TABLE "PlanoTerapeutico" (
    "id" TEXT NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "profissionalId" TEXT NOT NULL,
    "hipoteses" TEXT,
    "objetivos" TEXT,
    "abordagem" TEXT,
    "frequencia" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanoTerapeutico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EncerramentoCaso" (
    "id" TEXT NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "profissionalId" TEXT NOT NULL,
    "motivo" TEXT,
    "resumoProcesso" TEXT,
    "evolucaoGeral" TEXT,
    "encaminhamentos" TEXT,
    "dataEncerramento" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EncerramentoCaso_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlanoTerapeutico_pacienteId_key" ON "PlanoTerapeutico"("pacienteId");

-- CreateIndex
CREATE INDEX "PlanoTerapeutico_profissionalId_idx" ON "PlanoTerapeutico"("profissionalId");

-- CreateIndex
CREATE INDEX "PlanoTerapeutico_pacienteId_idx" ON "PlanoTerapeutico"("pacienteId");

-- CreateIndex
CREATE UNIQUE INDEX "EncerramentoCaso_pacienteId_key" ON "EncerramentoCaso"("pacienteId");

-- CreateIndex
CREATE INDEX "EncerramentoCaso_profissionalId_idx" ON "EncerramentoCaso"("profissionalId");

-- CreateIndex
CREATE INDEX "EncerramentoCaso_pacienteId_idx" ON "EncerramentoCaso"("pacienteId");

-- AddForeignKey
ALTER TABLE "PlanoTerapeutico" ADD CONSTRAINT "PlanoTerapeutico_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanoTerapeutico" ADD CONSTRAINT "PlanoTerapeutico_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EncerramentoCaso" ADD CONSTRAINT "EncerramentoCaso_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EncerramentoCaso" ADD CONSTRAINT "EncerramentoCaso_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
