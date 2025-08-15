-- Add indexes to optimize dashboard queries

-- Indexes for Registro_Caixa (most common queries)
CREATE INDEX IF NOT EXISTS "registros_caixas_loja_data_idx" ON "registros_caixas" ("loja_id", "data" DESC);
CREATE INDEX IF NOT EXISTS "registros_caixas_user_data_idx" ON "registros_caixas" ("user_id", "data" DESC);
CREATE INDEX IF NOT EXISTS "registros_caixas_data_idx" ON "registros_caixas" ("data" DESC);

-- Indexes for Registro_Despesa
CREATE INDEX IF NOT EXISTS "registros_despesas_loja_data_idx" ON "registros_despesas" ("lojaId", "data" DESC);
CREATE INDEX IF NOT EXISTS "registros_despesas_user_data_idx" ON "registros_despesas" ("userId", "data" DESC);
CREATE INDEX IF NOT EXISTS "registros_despesas_data_idx" ON "registros_despesas" ("data" DESC);

-- Indexes for Ponto Extra tables
CREATE INDEX IF NOT EXISTS "registros_caixas_pontos_extras_loja_data_idx" ON "registros_caixas_pontos_extras" ("loja_id", "data" DESC);
CREATE INDEX IF NOT EXISTS "registros_despesas_pontos_extras_loja_data_idx" ON "registros_despesas_pontos_extras" ("loja_id", "data" DESC);

-- Indexes for Venda Corporativa tables
CREATE INDEX IF NOT EXISTS "registros_caixas_vendas_corporativas_loja_data_idx" ON "registros_caixas_vendas_corporativas" ("loja_id", "data" DESC);
CREATE INDEX IF NOT EXISTS "registros_despesas_vendas_corporativas_loja_data_idx" ON "registros_despesas_vendas_corporativas" ("loja_id", "data" DESC);

-- Indexes for Meta queries
CREATE INDEX IF NOT EXISTS "metas_period_idx" ON "metas" ("mes_inicial", "mes_final", "ano_inicial", "ano_final");
CREATE INDEX IF NOT EXISTS "metas_individuais_colaborador_ativo_idx" ON "metas_individuais" ("colaborador_id", "ativo");

-- Composite indexes for common dashboard queries
CREATE INDEX IF NOT EXISTS "registros_caixas_loja_data_valor_idx" ON "registros_caixas" ("loja_id", "data" DESC, "valor");
CREATE INDEX IF NOT EXISTS "registros_despesas_loja_data_valor_idx" ON "registros_despesas" ("lojaId", "data" DESC, "valor");

-- Indexes for user permissions
CREATE INDEX IF NOT EXISTS "loja_funcionarios_user_idx" ON "loja_funcionarios" ("user_id");
CREATE INDEX IF NOT EXISTS "user_capacidades_user_idx" ON "user_capacidades" ("user_id");
