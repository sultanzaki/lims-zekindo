-- CreateTable
CREATE TABLE "SdsDocument" (
    "id" TEXT NOT NULL,
    "product" TEXT NOT NULL,
    "series" TEXT,
    "language" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "revisionDate" TIMESTAMP(3),
    "supplier" TEXT,
    "fileName" TEXT,
    "driveUrl" TEXT,
    "storageKey" TEXT,
    "md5" TEXT,
    "fileSize" INTEGER,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "signalWord" TEXT,
    "pictograms" TEXT[],
    "hCodes" TEXT[],
    "pCodes" TEXT[],
    "hStatements" TEXT,
    "unNumber" TEXT,
    "shippingName" TEXT,
    "transportClass" TEXT,
    "packingGroup" TEXT,
    "flashPoint" TEXT,
    "physicalState" TEXT,
    "properties" JSONB,
    "updatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SdsDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SdsIngredient" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "asWritten" TEXT,
    "cas" TEXT,
    "family" TEXT NOT NULL DEFAULT 'Other',
    "text" TEXT,
    "min" DOUBLE PRECISION,
    "max" DOUBLE PRECISION,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SdsIngredient_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SdsDocument_product_idx" ON "SdsDocument"("product");

-- CreateIndex
CREATE INDEX "SdsDocument_md5_idx" ON "SdsDocument"("md5");

-- CreateIndex
CREATE INDEX "SdsIngredient_documentId_idx" ON "SdsIngredient"("documentId");

-- CreateIndex
CREATE INDEX "SdsIngredient_cas_idx" ON "SdsIngredient"("cas");

-- CreateIndex
CREATE INDEX "SdsIngredient_name_idx" ON "SdsIngredient"("name");

-- AddForeignKey
ALTER TABLE "SdsIngredient" ADD CONSTRAINT "SdsIngredient_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "SdsDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Not reachable through Supabase's REST API; the app connects as the owner.
ALTER TABLE "SdsDocument" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SdsIngredient" ENABLE ROW LEVEL SECURITY;
