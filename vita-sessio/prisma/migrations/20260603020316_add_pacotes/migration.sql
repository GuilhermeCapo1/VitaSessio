-- CreateTable
CREATE TABLE "Pacote" (
    "id" TEXT NOT NULL,
    "profissionalId" TEXT NOT NULL,
    "pacienteId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "totalSessoes" INTEGER NOT NULL,
    "sessoesUsadas" INTEGER NOT NULL DEFAULT 0,
    "valorTotal" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ativo',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pacote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Pacote_profissionalId_idx" ON "Pacote"("profissionalId");

-- CreateIndex
CREATE INDEX "Pacote_pacienteId_idx" ON "Pacote"("pacienteId");

-- AddForeignKey
ALTER TABLE "Pacote" ADD CONSTRAINT "Pacote_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pacote" ADD CONSTRAINT "Pacote_pacienteId_fkey" FOREIGN KEY ("pacienteId") REFERENCES "Paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
