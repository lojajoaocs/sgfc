-- CreateEnum
CREATE TYPE "public"."regiao" AS ENUM ('Norte', 'Nordeste', 'Centro_Oeste', 'Sudeste', 'Sul');

-- CreateEnum
CREATE TYPE "public"."nivel_acesso" AS ENUM ('ADMIN', 'GERENTE', 'SUPERVISOR', 'LIDER', 'CONSULTOR_RESPONSAVEL', 'CONSULTOR_2', 'CONSULTOR_1', 'CONSULTOR');

-- CreateEnum
CREATE TYPE "public"."tipo_pagamento" AS ENUM ('CARTAO_CREDITO', 'CARTAO_CREDITO_PARCELADO', 'CARTAO_DEBITO', 'DINHEIRO', 'CHEQUE', 'BOLETO', 'CARTAO_ALIMENTACAO', 'PIX');

-- CreateTable
CREATE TABLE "public"."usuarios" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "fullName" TEXT,
    "password" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "profile_img" TEXT,
    "google_id" TEXT,
    "microsoft_id" TEXT,
    "display_name" TEXT,
    "registrado" BOOLEAN NOT NULL DEFAULT false,
    "config" JSONB,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "loja_padrao_id" TEXT,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."campanhas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "data_inicial" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_final" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campanhas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."capacidades" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tipo_capacidade_id" TEXT NOT NULL,

    CONSTRAINT "capacidades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."categorias_despesas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tipo_despesa_id" TEXT NOT NULL,

    CONSTRAINT "categorias_despesas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."categorias_pagamentos" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tipo_pagamento_id" TEXT NOT NULL,

    CONSTRAINT "categorias_pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."funcoes" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "codigo" TEXT,
    "nivel_acesso" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "funcoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."lojas" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT DEFAULT '',
    "endereco" TEXT DEFAULT '',
    "cidade" TEXT DEFAULT '',
    "estado" TEXT DEFAULT '',
    "regiao" "public"."regiao",
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lojas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."loja_campanhas" (
    "id" TEXT NOT NULL,
    "loja_id" TEXT NOT NULL,
    "campanha_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loja_campanhas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."LojaFuncionario" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "loja_id" TEXT NOT NULL,
    "funcao_id" TEXT NOT NULL,

    CONSTRAINT "LojaFuncionario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."metas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "descricao" TEXT,
    "valor" INTEGER NOT NULL DEFAULT 0,
    "data_inicial" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_final" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mes_inicial" INTEGER NOT NULL DEFAULT 0,
    "ano_inicial" INTEGER NOT NULL DEFAULT 0,
    "mes_final" INTEGER NOT NULL DEFAULT 0,
    "ano_final" INTEGER NOT NULL DEFAULT 0,
    "valor_realizado" INTEGER NOT NULL DEFAULT 0,
    "desafio_percentual" INTEGER NOT NULL DEFAULT 30,
    "super_meta_percentual" INTEGER NOT NULL DEFAULT 50,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "loja_campanha_id" TEXT NOT NULL,

    CONSTRAINT "metas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."metas_individuais" (
    "id" TEXT NOT NULL,
    "valor_meta" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "valor_realizado" INTEGER NOT NULL DEFAULT 0,
    "desafio_percentual" INTEGER NOT NULL DEFAULT 30,
    "super_meta_percentual" INTEGER NOT NULL DEFAULT 50,
    "data_inicial" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_final" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "meta_id" TEXT NOT NULL,
    "colaborador_id" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "metas_individuais_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."pontos_extras" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL DEFAULT '',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "loja_id" TEXT NOT NULL,

    CONSTRAINT "pontos_extras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PontoExtraFuncionario" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ponto_extra_id" TEXT NOT NULL,
    "funcao_id" TEXT NOT NULL,

    CONSTRAINT "PontoExtraFuncionario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."registros_caixas" (
    "id" TEXT NOT NULL,
    "valor" INTEGER NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT,
    "sistema" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "categoria_pagamento_id" TEXT NOT NULL,
    "tipo_pagamento_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "loja_id" TEXT NOT NULL,

    CONSTRAINT "registros_caixas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."registros_caixas_pontos_extras" (
    "id" TEXT NOT NULL,
    "valor" INTEGER NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT,
    "sistema" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "categoria_pagamento_id" TEXT NOT NULL,
    "tipo_pagamento_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "loja_id" TEXT NOT NULL,
    "ponto_extra_id" TEXT NOT NULL,

    CONSTRAINT "registros_caixas_pontos_extras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."registros_caixas_vendas_corporativas" (
    "id" TEXT NOT NULL,
    "valor" INTEGER NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT,
    "sistema" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "categoria_pagamento_id" TEXT NOT NULL,
    "tipo_pagamento_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "loja_id" TEXT NOT NULL,
    "venda_corporativa_id" TEXT NOT NULL,

    CONSTRAINT "registros_caixas_vendas_corporativas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."registros_despesas" (
    "id" TEXT NOT NULL,
    "valor" INTEGER NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT,
    "comprovante" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "lojaId" TEXT NOT NULL,
    "categoria_despesa_id" TEXT NOT NULL,
    "tipo_despesa_id" TEXT NOT NULL,

    CONSTRAINT "registros_despesas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."registros_despesas_pontos_extras" (
    "id" TEXT NOT NULL,
    "valor" INTEGER NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT,
    "comprovante" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "user_id" TEXT NOT NULL,
    "loja_id" TEXT NOT NULL,
    "categoria_despesa_id" TEXT NOT NULL,
    "tipo_despesa_id" TEXT NOT NULL,
    "ponto_extra_id" TEXT NOT NULL,

    CONSTRAINT "registros_despesas_pontos_extras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."registros_despesas_vendas_corporativas" (
    "id" TEXT NOT NULL,
    "valor" INTEGER NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT,
    "comprovante" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "user_id" TEXT NOT NULL,
    "loja_id" TEXT NOT NULL,
    "categoria_despesa_id" TEXT NOT NULL,
    "tipo_despesa_id" TEXT NOT NULL,
    "venda_corporativa_id" TEXT NOT NULL,

    CONSTRAINT "registros_despesas_vendas_corporativas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tipos_capacidades" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tipos_capacidades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tipos_despesas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tipos_despesas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."tipos_pagamentos" (
    "id" TEXT NOT NULL,
    "descricao" TEXT,
    "tipo" "public"."tipo_pagamento" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tipos_pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."vendas_diretas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL DEFAULT '',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "loja_id" TEXT NOT NULL,

    CONSTRAINT "vendas_diretas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."VendaCorporativaFuncionario" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "venda_corporativa_id" TEXT NOT NULL,
    "funcao_id" TEXT NOT NULL,

    CONSTRAINT "VendaCorporativaFuncionario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."_CampanhaToMeta_Individual" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CampanhaToMeta_Individual_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "public"."_CapacidadeToUser" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CapacidadeToUser_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_username_key" ON "public"."usuarios"("username");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "public"."usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "campanhas_nome_key" ON "public"."campanhas"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "capacidades_codigo_key" ON "public"."capacidades"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_despesas_nome_key" ON "public"."categorias_despesas"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_pagamentos_nome_key" ON "public"."categorias_pagamentos"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "funcoes_nome_key" ON "public"."funcoes"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "funcoes_codigo_key" ON "public"."funcoes"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "lojas_codigo_key" ON "public"."lojas"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "loja_campanhas_loja_id_campanha_id_key" ON "public"."loja_campanhas"("loja_id", "campanha_id");

-- CreateIndex
CREATE INDEX "loja_funcionario_user_idx" ON "public"."LojaFuncionario"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "LojaFuncionario_user_id_loja_id_key" ON "public"."LojaFuncionario"("user_id", "loja_id");

-- CreateIndex
CREATE UNIQUE INDEX "metas_nome_key" ON "public"."metas"("nome");

-- CreateIndex
CREATE INDEX "metas_period_idx" ON "public"."metas"("mes_inicial", "mes_final", "ano_inicial", "ano_final");

-- CreateIndex
CREATE INDEX "metas_individuais_colaborador_ativo_idx" ON "public"."metas_individuais"("colaborador_id", "ativo");

-- CreateIndex
CREATE UNIQUE INDEX "metas_individuais_meta_id_colaborador_id_key" ON "public"."metas_individuais"("meta_id", "colaborador_id");

-- CreateIndex
CREATE INDEX "registros_caixas_loja_data_idx" ON "public"."registros_caixas"("loja_id", "data" DESC);

-- CreateIndex
CREATE INDEX "registros_caixas_user_data_idx" ON "public"."registros_caixas"("user_id", "data" DESC);

-- CreateIndex
CREATE INDEX "registros_caixas_data_idx" ON "public"."registros_caixas"("data" DESC);

-- CreateIndex
CREATE INDEX "registros_caixas_loja_data_valor_idx" ON "public"."registros_caixas"("loja_id", "data" DESC, "valor");

-- CreateIndex
CREATE INDEX "registros_caixas_pontos_extras_loja_data_idx" ON "public"."registros_caixas_pontos_extras"("loja_id", "data" DESC);

-- CreateIndex
CREATE INDEX "registros_caixas_vendas_corporativas_loja_data_idx" ON "public"."registros_caixas_vendas_corporativas"("loja_id", "data" DESC);

-- CreateIndex
CREATE INDEX "registros_despesas_loja_data_idx" ON "public"."registros_despesas"("lojaId", "data" DESC);

-- CreateIndex
CREATE INDEX "registros_despesas_user_data_idx" ON "public"."registros_despesas"("userId", "data" DESC);

-- CreateIndex
CREATE INDEX "registros_despesas_data_idx" ON "public"."registros_despesas"("data" DESC);

-- CreateIndex
CREATE INDEX "registros_despesas_loja_data_valor_idx" ON "public"."registros_despesas"("lojaId", "data" DESC, "valor");

-- CreateIndex
CREATE INDEX "registros_despesas_pontos_extras_loja_data_idx" ON "public"."registros_despesas_pontos_extras"("loja_id", "data" DESC);

-- CreateIndex
CREATE INDEX "registros_despesas_vendas_corporativas_loja_data_idx" ON "public"."registros_despesas_vendas_corporativas"("loja_id", "data" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "tipos_capacidades_codigo_key" ON "public"."tipos_capacidades"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_despesas_nome_key" ON "public"."tipos_despesas"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "VendaCorporativaFuncionario_user_id_venda_corporativa_id_key" ON "public"."VendaCorporativaFuncionario"("user_id", "venda_corporativa_id");

-- CreateIndex
CREATE INDEX "_CampanhaToMeta_Individual_B_index" ON "public"."_CampanhaToMeta_Individual"("B");

-- CreateIndex
CREATE INDEX "_CapacidadeToUser_B_index" ON "public"."_CapacidadeToUser"("B");

-- AddForeignKey
ALTER TABLE "public"."capacidades" ADD CONSTRAINT "capacidades_tipo_capacidade_id_fkey" FOREIGN KEY ("tipo_capacidade_id") REFERENCES "public"."tipos_capacidades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."categorias_despesas" ADD CONSTRAINT "categorias_despesas_tipo_despesa_id_fkey" FOREIGN KEY ("tipo_despesa_id") REFERENCES "public"."tipos_despesas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."categorias_pagamentos" ADD CONSTRAINT "categorias_pagamentos_tipo_pagamento_id_fkey" FOREIGN KEY ("tipo_pagamento_id") REFERENCES "public"."tipos_pagamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."loja_campanhas" ADD CONSTRAINT "loja_campanhas_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."loja_campanhas" ADD CONSTRAINT "loja_campanhas_campanha_id_fkey" FOREIGN KEY ("campanha_id") REFERENCES "public"."campanhas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."LojaFuncionario" ADD CONSTRAINT "LojaFuncionario_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."LojaFuncionario" ADD CONSTRAINT "LojaFuncionario_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."LojaFuncionario" ADD CONSTRAINT "LojaFuncionario_funcao_id_fkey" FOREIGN KEY ("funcao_id") REFERENCES "public"."funcoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."metas" ADD CONSTRAINT "metas_loja_campanha_id_fkey" FOREIGN KEY ("loja_campanha_id") REFERENCES "public"."loja_campanhas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."metas_individuais" ADD CONSTRAINT "metas_individuais_colaborador_id_fkey" FOREIGN KEY ("colaborador_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."metas_individuais" ADD CONSTRAINT "metas_individuais_meta_id_fkey" FOREIGN KEY ("meta_id") REFERENCES "public"."metas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."pontos_extras" ADD CONSTRAINT "pontos_extras_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PontoExtraFuncionario" ADD CONSTRAINT "PontoExtraFuncionario_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PontoExtraFuncionario" ADD CONSTRAINT "PontoExtraFuncionario_ponto_extra_id_fkey" FOREIGN KEY ("ponto_extra_id") REFERENCES "public"."pontos_extras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PontoExtraFuncionario" ADD CONSTRAINT "PontoExtraFuncionario_funcao_id_fkey" FOREIGN KEY ("funcao_id") REFERENCES "public"."funcoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas" ADD CONSTRAINT "registros_caixas_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas" ADD CONSTRAINT "registros_caixas_categoria_pagamento_id_fkey" FOREIGN KEY ("categoria_pagamento_id") REFERENCES "public"."categorias_pagamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas" ADD CONSTRAINT "registros_caixas_tipo_pagamento_id_fkey" FOREIGN KEY ("tipo_pagamento_id") REFERENCES "public"."tipos_pagamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas" ADD CONSTRAINT "registros_caixas_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_pontos_extras" ADD CONSTRAINT "registros_caixas_pontos_extras_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_pontos_extras" ADD CONSTRAINT "registros_caixas_pontos_extras_categoria_pagamento_id_fkey" FOREIGN KEY ("categoria_pagamento_id") REFERENCES "public"."categorias_pagamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_pontos_extras" ADD CONSTRAINT "registros_caixas_pontos_extras_tipo_pagamento_id_fkey" FOREIGN KEY ("tipo_pagamento_id") REFERENCES "public"."tipos_pagamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_pontos_extras" ADD CONSTRAINT "registros_caixas_pontos_extras_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_pontos_extras" ADD CONSTRAINT "registros_caixas_pontos_extras_ponto_extra_id_fkey" FOREIGN KEY ("ponto_extra_id") REFERENCES "public"."pontos_extras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_vendas_corporativas" ADD CONSTRAINT "registros_caixas_vendas_corporativas_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_vendas_corporativas" ADD CONSTRAINT "registros_caixas_vendas_corporativas_categoria_pagamento_i_fkey" FOREIGN KEY ("categoria_pagamento_id") REFERENCES "public"."categorias_pagamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_vendas_corporativas" ADD CONSTRAINT "registros_caixas_vendas_corporativas_tipo_pagamento_id_fkey" FOREIGN KEY ("tipo_pagamento_id") REFERENCES "public"."tipos_pagamentos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_vendas_corporativas" ADD CONSTRAINT "registros_caixas_vendas_corporativas_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_caixas_vendas_corporativas" ADD CONSTRAINT "registros_caixas_vendas_corporativas_venda_corporativa_id_fkey" FOREIGN KEY ("venda_corporativa_id") REFERENCES "public"."vendas_diretas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas" ADD CONSTRAINT "registros_despesas_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas" ADD CONSTRAINT "registros_despesas_tipo_despesa_id_fkey" FOREIGN KEY ("tipo_despesa_id") REFERENCES "public"."tipos_despesas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas" ADD CONSTRAINT "registros_despesas_categoria_despesa_id_fkey" FOREIGN KEY ("categoria_despesa_id") REFERENCES "public"."categorias_despesas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas" ADD CONSTRAINT "registros_despesas_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_pontos_extras" ADD CONSTRAINT "registros_despesas_pontos_extras_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_pontos_extras" ADD CONSTRAINT "registros_despesas_pontos_extras_tipo_despesa_id_fkey" FOREIGN KEY ("tipo_despesa_id") REFERENCES "public"."tipos_despesas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_pontos_extras" ADD CONSTRAINT "registros_despesas_pontos_extras_categoria_despesa_id_fkey" FOREIGN KEY ("categoria_despesa_id") REFERENCES "public"."categorias_despesas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_pontos_extras" ADD CONSTRAINT "registros_despesas_pontos_extras_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_pontos_extras" ADD CONSTRAINT "registros_despesas_pontos_extras_ponto_extra_id_fkey" FOREIGN KEY ("ponto_extra_id") REFERENCES "public"."pontos_extras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_vendas_corporativas" ADD CONSTRAINT "registros_despesas_vendas_corporativas_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_vendas_corporativas" ADD CONSTRAINT "registros_despesas_vendas_corporativas_tipo_despesa_id_fkey" FOREIGN KEY ("tipo_despesa_id") REFERENCES "public"."tipos_despesas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_vendas_corporativas" ADD CONSTRAINT "registros_despesas_vendas_corporativas_categoria_despesa_i_fkey" FOREIGN KEY ("categoria_despesa_id") REFERENCES "public"."categorias_despesas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_vendas_corporativas" ADD CONSTRAINT "registros_despesas_vendas_corporativas_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."registros_despesas_vendas_corporativas" ADD CONSTRAINT "registros_despesas_vendas_corporativas_venda_corporativa_i_fkey" FOREIGN KEY ("venda_corporativa_id") REFERENCES "public"."vendas_diretas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."vendas_diretas" ADD CONSTRAINT "vendas_diretas_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "public"."lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."VendaCorporativaFuncionario" ADD CONSTRAINT "VendaCorporativaFuncionario_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."VendaCorporativaFuncionario" ADD CONSTRAINT "VendaCorporativaFuncionario_venda_corporativa_id_fkey" FOREIGN KEY ("venda_corporativa_id") REFERENCES "public"."vendas_diretas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."VendaCorporativaFuncionario" ADD CONSTRAINT "VendaCorporativaFuncionario_funcao_id_fkey" FOREIGN KEY ("funcao_id") REFERENCES "public"."funcoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_CampanhaToMeta_Individual" ADD CONSTRAINT "_CampanhaToMeta_Individual_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."campanhas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_CampanhaToMeta_Individual" ADD CONSTRAINT "_CampanhaToMeta_Individual_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."metas_individuais"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_CapacidadeToUser" ADD CONSTRAINT "_CapacidadeToUser_A_fkey" FOREIGN KEY ("A") REFERENCES "public"."capacidades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."_CapacidadeToUser" ADD CONSTRAINT "_CapacidadeToUser_B_fkey" FOREIGN KEY ("B") REFERENCES "public"."usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
