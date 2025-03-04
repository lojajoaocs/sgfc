-- CreateEnum
CREATE TYPE "modoPagamento" AS ENUM ('CARTAO_CREDITO', 'CARTAO_DEBITO', 'DINHEIRO', 'CHEQUE', 'BOLETO', 'CARTAO_ALIMENTACAO', 'PIX');

-- CreateEnum
CREATE TYPE "Regiao" AS ENUM ('Norte', 'Nordeste', 'Centro_Oeste', 'Sudeste', 'Sul');

-- CreateTable
CREATE TABLE "campanhas" (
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
CREATE TABLE "capacidades" (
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
CREATE TABLE "categorias_despesas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_despesas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_pagamentos" (
    "id" TEXT NOT NULL,
    "descricao" "modoPagamento" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "funcoes" (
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
CREATE TABLE "lojas" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "nome" TEXT DEFAULT '',
    "endereco" TEXT DEFAULT '',
    "cidade" TEXT DEFAULT '',
    "estado" TEXT DEFAULT '',
    "regiao" "Regiao",
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lojas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "descricao" TEXT,
    "valor" DOUBLE PRECISION NOT NULL,
    "mes" INTEGER NOT NULL DEFAULT EXTRACT(MONTH FROM CURRENT_DATE),
    "ano" INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE),
    "loja_id" TEXT NOT NULL,
    "data_inicial" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_final" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "metas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metas_individuais" (
    "id" TEXT NOT NULL,
    "metaId" TEXT NOT NULL,
    "colaborador_id" TEXT NOT NULL,
    "valor_meta" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "valor_realizado" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "data_inicial" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_final" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "metas_individuais_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pontos_extras" (
    "id" TEXT NOT NULL,
    "nome" TEXT DEFAULT '',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pontos_extras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_caixas" (
    "id" TEXT NOT NULL,
    "loja_id" TEXT NOT NULL,
    "categoria_pagamento_id" TEXT NOT NULL,
    "tipo_pagamento_id" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT,
    "user_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registros_caixas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_despesas" (
    "id" TEXT NOT NULL,
    "lojaId" TEXT NOT NULL,
    "categoria_despesa_id" TEXT NOT NULL,
    "tipo_despesa_id" TEXT NOT NULL,
    "valor" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT,
    "userId" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "tipo_pagamento_id" TEXT NOT NULL,

    CONSTRAINT "registros_despesas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_capacidades" (
    "id" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tipos_capacidades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_despesas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria_id" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tipos_despesas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipos_pagamentos" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria_pagamento_id" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tipos_pagamentos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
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

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendas_diretas" (
    "id" TEXT NOT NULL,
    "nome" TEXT DEFAULT '',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendas_diretas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_CapacidadeToUser" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CapacidadeToUser_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_FuncaoToUser" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_FuncaoToUser_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_LojaToPonto_Extra" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_LojaToPonto_Extra_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_LojaToVenda_Direta" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_LojaToVenda_Direta_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_LojaToUser" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_LojaToUser_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_Ponto_ExtraToUser" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_Ponto_ExtraToUser_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_UserToVenda_Direta" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_UserToVenda_Direta_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "campanhas_nome_key" ON "campanhas"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "capacidades_codigo_key" ON "capacidades"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "capacidades_tipo_capacidade_id_key" ON "capacidades"("tipo_capacidade_id");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_despesas_nome_key" ON "categorias_despesas"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "funcoes_nome_key" ON "funcoes"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "funcoes_codigo_key" ON "funcoes"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "lojas_codigo_key" ON "lojas"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "metas_nome_key" ON "metas"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "metas_loja_id_key" ON "metas"("loja_id");

-- CreateIndex
CREATE UNIQUE INDEX "metas_individuais_metaId_key" ON "metas_individuais"("metaId");

-- CreateIndex
CREATE UNIQUE INDEX "metas_individuais_colaborador_id_key" ON "metas_individuais"("colaborador_id");

-- CreateIndex
CREATE UNIQUE INDEX "registros_caixas_loja_id_key" ON "registros_caixas"("loja_id");

-- CreateIndex
CREATE UNIQUE INDEX "registros_caixas_user_id_key" ON "registros_caixas"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "registros_despesas_lojaId_key" ON "registros_despesas"("lojaId");

-- CreateIndex
CREATE UNIQUE INDEX "registros_despesas_categoria_despesa_id_key" ON "registros_despesas"("categoria_despesa_id");

-- CreateIndex
CREATE UNIQUE INDEX "registros_despesas_userId_key" ON "registros_despesas"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_capacidades_codigo_key" ON "tipos_capacidades"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_despesas_nome_key" ON "tipos_despesas"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_despesas_categoria_id_key" ON "tipos_despesas"("categoria_id");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_pagamentos_nome_key" ON "tipos_pagamentos"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "tipos_pagamentos_categoria_pagamento_id_key" ON "tipos_pagamentos"("categoria_pagamento_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_username_key" ON "usuarios"("username");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "_CapacidadeToUser_B_index" ON "_CapacidadeToUser"("B");

-- CreateIndex
CREATE INDEX "_FuncaoToUser_B_index" ON "_FuncaoToUser"("B");

-- CreateIndex
CREATE INDEX "_LojaToPonto_Extra_B_index" ON "_LojaToPonto_Extra"("B");

-- CreateIndex
CREATE INDEX "_LojaToVenda_Direta_B_index" ON "_LojaToVenda_Direta"("B");

-- CreateIndex
CREATE INDEX "_LojaToUser_B_index" ON "_LojaToUser"("B");

-- CreateIndex
CREATE INDEX "_Ponto_ExtraToUser_B_index" ON "_Ponto_ExtraToUser"("B");

-- CreateIndex
CREATE INDEX "_UserToVenda_Direta_B_index" ON "_UserToVenda_Direta"("B");

-- AddForeignKey
ALTER TABLE "capacidades" ADD CONSTRAINT "capacidades_tipo_capacidade_id_fkey" FOREIGN KEY ("tipo_capacidade_id") REFERENCES "tipos_capacidades"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metas" ADD CONSTRAINT "metas_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metas_individuais" ADD CONSTRAINT "metas_individuais_metaId_fkey" FOREIGN KEY ("metaId") REFERENCES "metas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metas_individuais" ADD CONSTRAINT "metas_individuais_colaborador_id_fkey" FOREIGN KEY ("colaborador_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_caixas" ADD CONSTRAINT "registros_caixas_loja_id_fkey" FOREIGN KEY ("loja_id") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_caixas" ADD CONSTRAINT "registros_caixas_categoria_pagamento_id_fkey" FOREIGN KEY ("categoria_pagamento_id") REFERENCES "categorias_pagamentos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_caixas" ADD CONSTRAINT "registros_caixas_tipo_pagamento_id_fkey" FOREIGN KEY ("tipo_pagamento_id") REFERENCES "tipos_pagamentos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_caixas" ADD CONSTRAINT "registros_caixas_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_despesas" ADD CONSTRAINT "registros_despesas_lojaId_fkey" FOREIGN KEY ("lojaId") REFERENCES "lojas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_despesas" ADD CONSTRAINT "registros_despesas_categoria_despesa_id_fkey" FOREIGN KEY ("categoria_despesa_id") REFERENCES "categorias_despesas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_despesas" ADD CONSTRAINT "registros_despesas_tipo_despesa_id_fkey" FOREIGN KEY ("tipo_despesa_id") REFERENCES "tipos_despesas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_despesas" ADD CONSTRAINT "registros_despesas_userId_fkey" FOREIGN KEY ("userId") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_despesas" ADD CONSTRAINT "registros_despesas_tipo_pagamento_id_fkey" FOREIGN KEY ("tipo_pagamento_id") REFERENCES "tipos_pagamentos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_despesas" ADD CONSTRAINT "tipos_despesas_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias_despesas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tipos_pagamentos" ADD CONSTRAINT "tipos_pagamentos_categoria_pagamento_id_fkey" FOREIGN KEY ("categoria_pagamento_id") REFERENCES "categorias_pagamentos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CapacidadeToUser" ADD CONSTRAINT "_CapacidadeToUser_A_fkey" FOREIGN KEY ("A") REFERENCES "capacidades"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CapacidadeToUser" ADD CONSTRAINT "_CapacidadeToUser_B_fkey" FOREIGN KEY ("B") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FuncaoToUser" ADD CONSTRAINT "_FuncaoToUser_A_fkey" FOREIGN KEY ("A") REFERENCES "funcoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FuncaoToUser" ADD CONSTRAINT "_FuncaoToUser_B_fkey" FOREIGN KEY ("B") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LojaToPonto_Extra" ADD CONSTRAINT "_LojaToPonto_Extra_A_fkey" FOREIGN KEY ("A") REFERENCES "lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LojaToPonto_Extra" ADD CONSTRAINT "_LojaToPonto_Extra_B_fkey" FOREIGN KEY ("B") REFERENCES "pontos_extras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LojaToVenda_Direta" ADD CONSTRAINT "_LojaToVenda_Direta_A_fkey" FOREIGN KEY ("A") REFERENCES "lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LojaToVenda_Direta" ADD CONSTRAINT "_LojaToVenda_Direta_B_fkey" FOREIGN KEY ("B") REFERENCES "vendas_diretas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LojaToUser" ADD CONSTRAINT "_LojaToUser_A_fkey" FOREIGN KEY ("A") REFERENCES "lojas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_LojaToUser" ADD CONSTRAINT "_LojaToUser_B_fkey" FOREIGN KEY ("B") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_Ponto_ExtraToUser" ADD CONSTRAINT "_Ponto_ExtraToUser_A_fkey" FOREIGN KEY ("A") REFERENCES "pontos_extras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_Ponto_ExtraToUser" ADD CONSTRAINT "_Ponto_ExtraToUser_B_fkey" FOREIGN KEY ("B") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UserToVenda_Direta" ADD CONSTRAINT "_UserToVenda_Direta_A_fkey" FOREIGN KEY ("A") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_UserToVenda_Direta" ADD CONSTRAINT "_UserToVenda_Direta_B_fkey" FOREIGN KEY ("B") REFERENCES "vendas_diretas"("id") ON DELETE CASCADE ON UPDATE CASCADE;
