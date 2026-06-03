-- AlterTable
ALTER TABLE "Profissional" ADD COLUMN     "googleAccessToken" TEXT,
ADD COLUMN     "googleCalendarId" TEXT DEFAULT 'primary',
ADD COLUMN     "googleRefreshToken" TEXT,
ADD COLUMN     "googleSyncAtivo" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "googleTokenExpiry" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Sessao" ADD COLUMN     "googleEventId" TEXT,
ADD COLUMN     "googleSyncPendente" BOOLEAN NOT NULL DEFAULT false;
