-- CreateTable
CREATE TABLE "meta_individual_venda" (
    "id" TEXT NOT NULL,
    "meta_individual_id" TEXT NOT NULL,
    "data_venda" TIMESTAMP(3) NOT NULL,
    "valor" BIGINT NOT NULL,
    "descricao" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "meta_individual_venda_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "meta_individual_venda_meta_individual_id_data_venda_idx" ON "meta_individual_venda"("meta_individual_id", "data_venda");

-- AddForeignKey
ALTER TABLE "meta_individual_venda" ADD CONSTRAINT "meta_individual_venda_meta_individual_id_fkey" FOREIGN KEY ("meta_individual_id") REFERENCES "meta_individual"("id") ON DELETE CASCADE ON UPDATE CASCADE;
