-- Migration to make meta_individual_id nullable in meta_individual_venda table
-- This allows for orphan sales that haven't been linked to a meta yet

-- First, alter the table to make meta_individual_id nullable
ALTER TABLE "meta_individual_venda" ALTER COLUMN "meta_individual_id" DROP NOT NULL;

-- Add index for orphan sales queries (where meta_individual_id is null)
CREATE INDEX "meta_individual_venda_orphan_sales_idx" ON "meta_individual_venda"("data_venda", "valor") WHERE "meta_individual_id" IS NULL;

-- Add index for orphan sales by date range for performance
CREATE INDEX "meta_individual_venda_orphan_by_date_idx" ON "meta_individual_venda"("data_venda") WHERE "meta_individual_id" IS NULL;
