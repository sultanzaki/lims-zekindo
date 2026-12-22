-- AlterTable
ALTER TABLE "Sample" ADD COLUMN     "conclusion" TEXT;

-- AlterTable
ALTER TABLE "Test" ADD COLUMN     "judgement" TEXT NOT NULL DEFAULT 'AUTO',
ADD COLUMN     "manualVerdict" TEXT;

-- AlterTable
ALTER TABLE "TestCatalog" ADD COLUMN     "judgement" TEXT NOT NULL DEFAULT 'AUTO';

-- CreateTable
CREATE TABLE "TestWorksheet" (
    "id" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedBy" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TestWorksheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestRequest" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "businessUnit" TEXT,
    "sampleName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "testsWanted" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'Routine',
    "status" TEXT NOT NULL DEFAULT 'New',
    "reviewNote" TEXT,
    "reply" TEXT,
    "sampleId" TEXT,
    "handledBy" TEXT,
    "handledAt" TIMESTAMP(3),
    "ipHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TestWorksheet_testId_key" ON "TestWorksheet"("testId");

-- CreateIndex
CREATE UNIQUE INDEX "TestRequest_code_key" ON "TestRequest"("code");

-- CreateIndex
CREATE UNIQUE INDEX "TestRequest_token_key" ON "TestRequest"("token");

-- CreateIndex
CREATE UNIQUE INDEX "TestRequest_sampleId_key" ON "TestRequest"("sampleId");

-- CreateIndex
CREATE INDEX "TestRequest_status_createdAt_idx" ON "TestRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "TestRequest_email_createdAt_idx" ON "TestRequest"("email", "createdAt");

-- CreateIndex
CREATE INDEX "TestRequest_ipHash_createdAt_idx" ON "TestRequest"("ipHash", "createdAt");

-- CreateIndex
CREATE INDEX "TestRequest_createdAt_idx" ON "TestRequest"("createdAt");

-- AddForeignKey
ALTER TABLE "TestWorksheet" ADD CONSTRAINT "TestWorksheet_testId_fkey" FOREIGN KEY ("testId") REFERENCES "Test"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestRequest" ADD CONSTRAINT "TestRequest_sampleId_fkey" FOREIGN KEY ("sampleId") REFERENCES "Sample"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Supabase exposes the public schema through its REST API; the app itself
-- connects as the table owner, which bypasses row level security.
ALTER TABLE "TestWorksheet" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TestRequest" ENABLE ROW LEVEL SECURITY;

-- A ready-made sample type for free-form research data.
INSERT INTO "SampleTypeCatalog" ("id", "name", "targetTatHours", "retentionDays", "active")
VALUES ('st_research', 'Research', 168, 90, true)
ON CONFLICT DO NOTHING;

INSERT INTO "TestCatalog" ("id", "sampleTypeId", "name", "unit", "spec", "resultType", "judgement", "order")
SELECT 'tc_research_data', 'st_research', 'Study Data', '', 'Reviewed manually', 'TEXT', 'MANUAL', 0
WHERE EXISTS (SELECT 1 FROM "SampleTypeCatalog" WHERE "id" = 'st_research')
ON CONFLICT DO NOTHING;
