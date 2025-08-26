# Sistema GFC - Gestão Financeira e Comercial 🏪💰

![License](https://img.shields.io/badge/license-ISC-blue.svg)
![Node Version](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen)
![React](https://img.shields.io/badge/react-18.x-blue.svg)
![PostgreSQL](https://img.shields.io/badge/postgresql-14+-blue.svg)

Sistema completo de gestão integrado para controle financeiro e comercial, com **dashboard analítico avançado**, gestão de múltiplas lojas, controle de pontos extras, vendas corporativas e sistema de metas com gamificação.

## ✨ Principais Funcionalidades

- 📊 **Dashboard Analytics Avançado** - Métricas em tempo real com filtros dinâmicos e gráficos comparativos
- 🏪 **Gestão Multi-Lojas** - Controle de performance por unidade com suporte a funcionários multi-loja
- 📍 **Pontos Extras & Vendas Corporativas** - Gestão de canais alternativos
- 🎯 **Sistema de Metas Avançado** - Acompanhamento, gamificação e análise por campanha
- 💰 **Controle Financeiro** - Receitas, despesas e fluxo de caixa
- 👥 **Gestão de Usuários** - Permissões por capacidade, visualização de campanhas ativas
- 📱 **Interface Responsiva** - Otimizada para todos os dispositivos
- ⚡ **Performance Otimizada** - Índices de banco e queries simplificadas
- 🔍 **Rastreamento Preciso** - Vendas órfãs incluídas automaticamente nos cálculos

## 📋 Índice
- [Funcionalidades Detalhadas](#funcionalidades-detalhadas)
- [Tecnologias](#tecnologias)
- [Configuração](#configuração)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Dashboard Analytics](#dashboard-analytics)
- [Banco de Dados](#banco-de-dados)
- [API Endpoints](#api-endpoints)
- [Frontend](#frontend)
- [Autenticação](#autenticação)
- [Performance & Otimização](#performance--otimização)

## 🎯 Funcionalidades Detalhadas

### 📊 Dashboard Analytics
- **Métricas Consolidadas**: Receita, despesas, lucro e margem por período
- **Filtros Dinâmicos**: Por mês, ano, loja específica ou período personalizado
- **Visualizações Interativas**: Gráficos de linha, barras e pizza com Chart.js
- **Análise Comparativa**: Tendências vs. período anterior com múltiplos anos
- **Gráficos de Vendas por Loja**: Comparação anual incluindo vendas órfãs
- **Análise por Campanha**: Status detalhado de metas individuais vs campanhas
- **Valores por Dia**: Gráfico temporal de vendas diárias por colaborador
- **Top Performers**: Ranking de vendedores por período

### 🏪 Gestão de Lojas
- **Performance Individual**: Métricas detalhadas por unidade
- **Comparativo Multi-Lojas**: Ranking e análise comparativa
- **Expansão Detalhada**: Cards expansíveis com breakdown por categoria
- **Geolocalização**: Controle por cidade/estado

### 📍 Pontos Extras & Vendas Corporativas
- **Gestão Descentralizada**: Controle de pontos extras por loja
- **Métricas Específicas**: Receitas e despesas por canal alternativo
- **Visualização Agrupada**: Cards por loja com expansão individual
- **Funcionários Dedicados**: Associação de colaboradores específicos

### 🎯 Sistema de Metas Avançado
- **Metas Individuais**: Acompanhamento por colaborador com status dinâmico
- **Histórico de Vendas**: Rastreamento diário de vendas por meta individual com `loja_id`
- **Controle de Integridade**: Validação automática vs receita real da loja
- **Vendas Órfãs**: Vendas sem meta vinculada incluídas automaticamente nos cálculos
- **Multi-Loja Support**: Funcionários podem trabalhar em múltiplas lojas
- **Metas de Loja**: Objetivos por unidade
- **Campanhas**: Agrupamento de metas por período/evento com análise detalhada
- **Gamificação**: Progresso visual com 5 níveis (Em Progresso, Próxima, Meta Atingida, Super Meta, Desafio)
- **Sistema Hierárquico**: Meta (100%) → Super Meta (+30%) → Desafio (+30% sobre Super)
- **Análise por Campanha**: Status individual de cada colaborador com vendas vinculadas vs órfãs

### 💰 Controle Financeiro
- **Registros de Caixa**: Entradas categorizadas por tipo de pagamento
- **Controle de Despesas**: Saídas categorizadas com comprovantes
- **Fluxo de Caixa**: Análise temporal de entradas vs saídas
- **Categorização Inteligente**: Agrupamento automático por tipo/categoria

### 👥 Sistema de Usuários
- **Capacidades Granulares**: 110+ permissões específicas por funcionalidade
- **Controle de Vendas**: Permissões para inserir/visualizar histórico por loja/usuário
- **Funções Hierárquicas**: Níveis de acesso (Admin, Gerente, Operador)
- **Multi-Loja**: Usuários podem ter acesso a múltiplas unidades
- **Campanhas Ativas**: Visualização das campanhas do usuário no card expansivo
- **Controle de Status**: Verificação de integridade entre metas e campanhas
- **Autenticação Segura**: JWT + OAuth (Google/Microsoft) com redirecionamento inteligente

## 📈 Sistema de Vendas Individuais

### 🎯 Histórico de Vendas Diárias
- **Rastreamento Individual**: Cada venda registrada com data, valor, descrição e **loja_id**
- **Validação de Integridade**: Soma das vendas não pode exceder receita real da loja
- **Interface Hierárquica**: Agrupamento por loja → colaborador → vendas
- **Edição Granular**: Adicionar, editar ou remover vendas específicas
- **Multi-Loja**: Funcionários podem registrar vendas em diferentes lojas
- **Vendas Órfãs**: Vendas sem meta vinculada incluídas nos totais por loja
- **Controle Preciso**: Campo `loja_id` obrigatório para rastreamento exato

### 🔒 Controle de Permissões de Vendas
- **`INSERIR_ALL_HISTORICO_VENDAS`**: Inserir vendas para qualquer usuário
- **`INSERIR_ALL_HISTORICO_VENDAS_LOJAS`**: Inserir vendas em qualquer loja
- **`VIEW_ALL_USERS_HISTORICO_VENDA_INDIVIDUAL`**: Ver vendas de todos os usuários da loja
- **`VIEW_ALL_USERS_LOJAS_HISTORICO_VENDA_INDIVIDUAL`**: Ver vendas de todas as lojas

### 🎮 Sistema de Níveis de Meta
```
📊 Estrutura Hierárquica Atualizada:
┌─────────────────────────────────────┐
│ 🎯 DESAFIO                          │ ← Super Meta + 30%
├─────────────────────────────────────┤
│ 🏆 SUPER META                       │ ← Meta + 30%  
├─────────────────────────────────────┤
│ ✅ META ATINGIDA (100%)             │ ← Objetivo base
├─────────────────────────────────────┤
│ 🟡 PRÓXIMA (≥80%)                   │ ← Quase atingindo
├─────────────────────────────────────┤
│ 🔴 EM PROGRESSO (<80%)              │ ← Em desenvolvimento
└─────────────────────────────────────┘
```

### 🛡️ Anti-Fraude
- **Validação vs Receita Real**: Vendas individuais limitadas ao faturamento da loja
- **Auditoria Completa**: Histórico de todas as alterações
- **Controle Temporal**: Validação por período da meta
- **Alertas Automáticos**: Toast warnings para tentativas de fraude

## 🛠️ Tecnologias

### Backend
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web minimalista
- **Prisma ORM** - ORM type-safe com Accelerate
- **Passport.js** - Middleware de autenticação
- **JWT** - Tokens de autenticação
- **Multer** - Upload de arquivos
- **ExcelJS** - Geração de relatórios Excel
- **PDFKit** - Geração de relatórios PDF

### Frontend
- **React 18.x** - Biblioteca UI com hooks
- **Vite** - Build tool ultra-rápida
- **React Router** - Roteamento SPA
- **TailwindCSS + DaisyUI** - Framework CSS utilitário
- **Chart.js** - Visualizações e gráficos interativos
- **React Icons** - Biblioteca de ícones
- **TanStack Query** - Cache e sincronização de dados
- **Axios** - Cliente HTTP

### Database & Cloud
- **PostgreSQL** - Banco de dados relacional
- **Prisma Accelerate** - Cache e otimização de queries
- **Cloudinary** - Armazenamento de imagens
- **Supabase** - Backend-as-a-Service (opcional)

## ⚙️ Configuração

### Pré-requisitos
- Node.js >= 16.0.0
- PostgreSQL >= 14
- npm ou yarn

### 🚀 Deploy em Produção

**Para ambientes em produção, SEMPRE use o seeder seguro:**
```bash
npm run seed:production  # ✅ SEGURO - preserva dados existentes
```

**❌ NUNCA use em produção:**
```bash
npm run seed  # ⚠️ PERIGOSO - deleta todos os dados existentes
```

### Instalação

```bash
# Clone o repositório
git clone https://github.com/CarlosBCIII/SistemaGFC.git
cd SistemaGFC

# Instale as dependências do backend
npm install

# Instale as dependências do frontend
cd frontend
npm install
```

### Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/gfc_db"
JWT_SECRET="your-jwt-secret"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
```

### Executando o Projeto

```bash
# Backend (na pasta raiz)
npm run dev

# Frontend (na pasta frontend)
cd frontend
npm run dev
```

## 📊 Dashboard Analytics

### Painel Administrativo
O dashboard administrativo oferece uma visão completa do negócio com:

#### 📈 Métricas Principais
- **Cards de Resumo**: Receita total, despesas totais e metas atingidas
- **Tendências**: Comparação com período anterior
- **KPIs Visuais**: Indicadores de performance coloridos

#### 📊 Visualizações Interativas
- **Receita vs Despesas**: Gráfico de linha temporal
- **Despesas por Categoria**: Gráfico de pizza com breakdown
- **Metas Atingidas**: Gráfico de barras horizontais

#### 🔍 Filtros Avançados
```javascript
// Exemplo de filtros disponíveis
{
  time_range: 'month' | 'year' | 'custom',
  year: 2024,
  month: 12,
  loja_id: 'loja-specific-id',
  start_date: '2024-01-01',
  end_date: '2024-12-31'
}
```

#### 🏪 Seções Especializadas
- **Desempenho das Lojas**: Cards expansíveis com métricas detalhadas
- **Progresso das Metas**: Acompanhamento visual de objetivos
- **Pontos Extras**: Performance de canais alternativos agrupados por loja
- **Atividade Recente**: Timeline de operações com toggle

## 📁 Estrutura do Projeto

```
SistemaGFC/
├── backend/
│   ├── prisma/
│   │   ├── schema/              # Schema modular do Prisma
│   │   ├── migrations/          # Migrações e índices de performance
│   │   └── seeders/            # Scripts de seed
│   ├── routes/                 # Definição de rotas
│   ├── controller/             # Controllers modulares
│   ├── services/               # Lógica de negócio organizada
│   │   ├── dashboard.*.service.js  # Serviços do dashboard
│   │   └── moneytocents.service.js # Utilitários monetários
│   ├── middleware/             # Autenticação e validação
│   ├── db/                     # Configuração do banco
│   ├── scripts/                # Scripts utilitários
│   └── server.js              # Servidor principal
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/      # Componentes específicos do dashboard
│   │   │   ├── modal/         # Modais reutilizáveis
│   │   │   └── Loading.jsx    # Componentes base
│   │   ├── pages/
│   │   │   ├── homePage/      # Dashboard do usuário
│   │   │   └── homePageAdmin/ # Dashboard administrativo
│   │   ├── hooks/             # Custom hooks para data fetching
│   │   ├── services/          # Configuração do Axios
│   │   ├── utils/             # Utilitários (formatação, etc.)
│   │   └── context/           # Contextos React
│   └── vite.config.js
├── temp/                      # Arquivos temporários
└── package.json
```

## 🗄️ Banco de Dados

### Principais Entidades

#### 🏪 **Core Business**
- `lojas`: Cadastro de lojas com geolocalização
- `pontos_extras`: Pontos de venda extras por loja
- `vendas_diretas`: Canais de venda corporativa

#### 💰 **Registros Financeiros**
- `registros_caixas`: Operações de entrada (receitas)
- `registros_despesas`: Operações de saída (despesas)
- `registros_caixas_pontos_extras`: Receitas dos pontos extras
- `registros_despesas_pontos_extras`: Despesas dos pontos extras
- `registros_caixas_vendas_corporativas`: Receitas corporativas
- `registros_despesas_vendas_corporativas`: Despesas corporativas

#### 🎯 **Sistema de Metas**
- `metas`: Metas organizacionais
- `metas_individuais`: Metas por colaborador
- `meta_individual_venda`: **ATUALIZADO** - Histórico diário de vendas com `loja_id` obrigatório
- `campanhas`: Agrupamento de metas por evento
- `loja_campanha`: Relação entre lojas e campanhas

#### 👥 **Gestão de Usuários**
- `usuarios`: Cadastro de usuários
- `LojaFuncionario`: Relação usuário-loja-função
- `capacidades`: Permissões específicas
- `_CapacidadeToUser`: Relação many-to-many usuário-capacidades

#### 📂 **Classificações**
- `categorias_pagamentos` / `tipos_pagamentos`: Classificação de receitas
- `categorias_despesas` / `tipos_despesas`: Classificação de despesas
- `funcoes`: Funções organizacionais

### Schema Consolidado
O sistema utiliza **schema Prisma consolidado** para máxima compatibilidade:

> **Nota**: Migrado de schema modular para arquivo único devido a mudanças no Prisma v6.14.0

```bash
backend/prisma/schema/
├── schema.prisma              # Schema principal
├── user.prisma               # Usuários e autenticação
├── loja.prisma               # Lojas e relacionamentos
├── ponto_extra.prisma        # Pontos extras
├── venda_direta.prisma       # Vendas corporativas
├── registro_caixa.prisma     # Registros de receitas
├── registro_despesa.prisma   # Registros de despesas
├── meta.prisma               # Sistema de metas
└── campanha.prisma           # Campanhas e eventos
```

### Migrations & Performance

```bash
# Schema setup (estrutura modular)
npx prisma generate --schema ./backend/prisma/schema/schema.prisma

# Aplicar mudanças ao banco
npx prisma db push --schema ./backend/prisma/schema/schema.prisma

# Adicionar índices de performance
npm run add-indexes
```

### Índices de Performance
O sistema inclui **16 índices otimizados** para queries do dashboard:
- Índices compostos para `(loja_id, data, valor)`
- Índices temporais para filtros de período  
- Índices de relacionamento para joins eficientes

## 🔌 API Endpoints

### 🔐 Autenticação
- `POST /api/auth/login` - Login com email/senha
- `POST /api/auth/google` - OAuth Google
- `POST /api/auth/microsoft` - OAuth Microsoft
- `POST /api/auth/logout` - Logout e invalidação de token

### 📊 Dashboard Analytics (Admin)
- `POST /api/dashboard/admin/comprehensive` - Dashboard completo
- `POST /api/dashboard/admin/summary` - Resumo financeiro
- `POST /api/dashboard/admin/detailed-store-performance` - Performance detalhada
- `POST /api/dashboard/admin/expense-analysis` - Análise de despesas
- `POST /api/dashboard/admin/revenue-analysis` - Análise de receitas
- `POST /api/dashboard/admin/meta-achievement` - Progresso de metas
- `POST /api/dashboard/admin/ponto-extra-performance` - Performance pontos extras
- `POST /api/dashboard/admin/extra-point-details/:id` - Detalhes do ponto extra

### 📈 Dashboard User
- `GET /api/dashboard/recent-activity` - Atividade recente do usuário
- `GET /api/dashboard/financial-summary` - Resumo financeiro pessoal
- `GET /api/dashboard/store-performance` - Performance das lojas do usuário
- `GET /api/dashboard/user-meta-progress` - Progresso de metas individuais

### 💰 Registros Financeiros
- `GET /api/caixa` - Listar registros de caixa
- `POST /api/caixa` - Criar registro de caixa
- `PUT /api/caixa/:id` - Atualizar registro
- `DELETE /api/caixa/:id` - Deletar registro

### 💸 Despesas
- `GET /api/despesas` - Listar despesas
- `POST /api/despesas` - Criar despesa
- `PUT /api/despesas/:id` - Atualizar despesa
- `DELETE /api/despesas/:id` - Deletar despesa

### 🏪 Gestão de Lojas
- `GET /api/lojas` - Listar lojas
- `POST /api/lojas` - Criar loja
- `PUT /api/lojas/:id` - Atualizar loja
- `GET /api/lojas/:id/funcionarios` - Funcionários da loja

### 🎯 Sistema de Metas
- `GET /api/metas` - Listar metas organizacionais
- `POST /api/metas` - Criar meta organizacional
- `PUT /api/metas/:id` - Atualizar meta
- `GET /api/metas/:id/progresso` - Progresso da meta

### 📈 Metas & Vendas Individuais
- `GET /api/meta-individual/all` - Listar metas individuais com relações completas
- `POST /api/meta-individual/create` - Criar meta individual  
- `PUT /api/meta-individual/update/id` - Atualizar meta individual
- `GET /api/meta-individual/available-revenue` - Receita disponível para distribuição
- `GET /api/meta-individual/:metaIndividualId/vendas` - Histórico de vendas
- `POST /api/meta-individual/:metaIndividualId/vendas` - Adicionar venda com `loja_id`
- `PUT /api/meta-individual/vendas/:vendaId` - Editar venda com `loja_id`
- `DELETE /api/meta-individual/vendas/:vendaId` - Remover venda
- `GET /api/meta-individual-venda/all` - **ATUALIZADO** - Todas as vendas com relação `loja`

## 🖥️ Frontend

### 📱 Arquitetura Componentes

#### 🏠 **Pages (Páginas Principais)**
- `HomePageAdmin.jsx` - Dashboard administrativo completo
- `HomePage.jsx` - Dashboard do usuário
- `MetaIndividualPage.jsx` - Gestão de metas individuais (otimizada)
- `HistoricoVendasIndividualPage.jsx` - **NOVO** - Histórico de vendas com hierarquia
- Páginas de gestão (Lojas, Metas, Usuários, etc.)

#### 🧩 **Components Dashboard**
- `DashboardCard.jsx` - Cards de métricas reutilizáveis
- `DashboardFilterPanel.jsx` - Painel de filtros avançado
- `StorePerformanceCard.jsx` - Card de performance de loja
- `MetaProgressCard.jsx` - Card de progresso de metas
- `ExtraPointPerformanceCard.jsx` - Card de pontos extras

#### 🔗 **Custom Hooks**
- `useAdminDashboard.js` - Dados do dashboard administrativo
- `useDashboard.js` - Dados do dashboard do usuário
- `useExtraPointsPerformance.js` - Performance de pontos extras
- `useMetaIndividualVendas.js` - **ATUALIZADO** - Gestão de vendas diárias com multi-loja
- `useHistoricoVendasIndividuais.js` - **NOVO** - Hook para histórico completo de vendas
- `useMetaIndividualValidation.js` - Validação de integridade
- `useLojas.js` - Gestão de lojas

#### 🎭 **Modais**
- `MetaIndividualModal.jsx` - Gestão de metas (valor realizado read-only)
- `HistoricoVendasIndividualModal.jsx` - **ATUALIZADO** - Inserção de vendas com `loja_id` obrigatório
- `HistoricoVendasMultiplaModal.jsx` - **ATUALIZADO** - Entrada múltipla com controle de loja
- `MetaModal.jsx` - Gestão de metas organizacionais
- Outros modais de CRUD

#### 🎨 **Design System**
- **TailwindCSS**: Framework CSS utilitário
- **DaisyUI**: Componentes pré-construídos
- **React Icons**: Biblioteca de ícones consistente
- **Responsive Design**: Mobile-first approach

#### 📊 **Visualizações**
- **Chart.js**: Gráficos interativos
- **Loading States**: Estados de carregamento consistentes
- **Error Boundaries**: Tratamento de erros gracioso
- **Toggle Components**: Expansão/colapso de seções

## 🔐 Autenticação

### Métodos Suportados
- Login com email/senha
- OAuth (Google)
- OAuth (Microsoft)

## 📊 Relatórios
- Relatórios diários de caixa
- Consolidado mensal
- Acompanhamento de metas
- Análise de despesas

## 🔒 Segurança
- **Autenticação JWT**: Tokens seguros com validação automática
- **Sistema Anti-Fraude**: Vendas individuais validadas vs receita real da loja  
- **Permissões Granulares**: 110+ capacidades específicas por funcionalidade
- **Validação de Integridade**: Soma de metas ≤ receita total da loja no período
- **Auditoria Completa**: Histórico de todas as alterações de vendas
- **Sanitização de inputs**: Proteção contra XSS e injection
- **CORS configurado**: Proteção de origem cruzada
- **Rate limiting**: Proteção contra ataques de força bruta

## 🚀 Deploy & Produção

### 🛡️ Seeding Seguro
Para atualizar banco de dados em produção sem perder dados:

```bash
# 1. Faça backup do banco antes de qualquer alteração
pg_dump database_name > backup.sql

# 2. Execute o seeder seguro
npm run seed:production

# 3. Verifique a integridade
node check-tables.js
```

### 📋 Checklist de Deploy
- [ ] Backup do banco de dados realizado
- [ ] Variáveis de ambiente configuradas
- [ ] `npm run seed:production` executado com sucesso
- [ ] Aplicação testada após seed
- [ ] Logs verificados para confirmar preservação de dados

## 📱 Responsividade
- **Desktop**: Layout completo com sidebars e multi-colunas
- **Tablets**: Layout adaptativo com navegação otimizada
- **Smartphones**: Interface mobile-first com menu hamburger

## ⚡ Performance & Otimização

### 🚀 Backend Performance
- **Arquitetura Modular**: Controllers organizados em serviços especializados
- **Queries Otimizadas**: Uso de includes específicos e relacionamentos eficientes
- **Índices de Banco**: 15 índices estratégicos para queries do dashboard
- **Prisma Accelerate**: Cache automático e otimização de queries (configuração condicional)
- **Schema Consolidado**: Migrado para arquivo único para máxima compatibilidade
- **Paginação**: Limitação de resultados para evitar sobrecarga

### ⚡ Frontend Performance  
- **Code Splitting**: Carregamento lazy de componentes
- **Memoização**: useMemo para cálculos pesados
- **Debounce**: Filtros com delay para evitar requests excessivos
- **Estado Local**: Gerenciamento eficiente com custom hooks
- **Loading States**: UX otimizada durante carregamentos

### 📊 Dashboard Específico
- **Carregamento Paralelo**: Múltiplas queries simultâneas
- **Cache Inteligente**: TanStack Query para cache automático
- **Filtros Responsivos**: Atualizações em tempo real
- **Componentes Reutilizáveis**: DRY principle aplicado

### 🔧 Métricas de Performance
```javascript
// Exemplo de tempos típicos
Dashboard completo: ~200-500ms
Filtros dinâmicos: ~100-300ms  
Expansão de cards: ~50-150ms
Carregamento de charts: ~150-400ms
```

## 🛠️ Comandos de Desenvolvimento

### 🚀 **Scripts Principais**
```bash
# Desenvolvimento
npm run dev              # Inicia backend com nodemon
cd frontend && npm run dev    # Inicia frontend com Vite

# Produção
npm start               # Backend em produção
cd frontend && npm run build  # Build do frontend

# Banco de Dados
cd backend && npx prisma generate        # Gerar Prisma Client
cd backend && npx prisma db push         # Sincronizar schema
npm run seed:production                  # Seed SEGURO para produção (recomendado)
npm run seed                             # Seed completo (DESENVOLVIMENTO - reseta dados)
npm run seed:tipos-capacidades          # Seed tipos e capacidades específico
node check-tables.js                    # Verificar tabelas e índices

# Utilitários
cd backend && npx prisma studio          # Interface visual do banco
```

### 📋 **Scripts Personalizados**

#### 🌱 **Database Seeding**
```bash
# Desenvolvimento (reseta todos os dados)
npm run seed                      # Popular banco com dados iniciais (DESENVOLVIMENTO)

# Produção (preserva dados existentes)
npm run seed:production           # Seed SEGURO para produção - preserva todos os dados

# Seeders específicos (preservam relações)
npm run seed:tipos-capacidades   # Seed completo do sistema de permissões
npm run seed:capacidades         # Seed apenas capacidades (preserva usuários)
npm run seed:categorias-pagamento # Seed apenas categorias de pagamento
```

**🛡️ Seeder de Produção Seguro (`seed:production`):**
- ✅ **Preserva TODOS os dados existentes** (usuários, registros, relações)
- ✅ **Verificação inteligente** - só adiciona dados faltantes
- ✅ **Idempotente** - pode ser executado múltiplas vezes com segurança
- ✅ **Logs detalhados** - mostra exatamente o que foi verificado/criado
- ✅ **Zero risco** de perda de dados em ambiente produtivo

**⚠️ Seeder de Desenvolvimento (`seed`):**
- ❌ **RESETA TODOS OS DADOS** - apenas para desenvolvimento
- ❌ **Deleta usuários, registros e relações existentes**
- ❌ **NÃO usar em produção** - causa perda de dados

**Sistema de Capacidades Moderno**: Estrutura organizada por categorias funcionais:

**🔐 Tipos de Capacidade (13 categorias):**
- **ADMIN** - Administração Total
- **GERENCIAMENTO_USUARIOS** - Gestão de Usuários  
- **VISUALIZACAO_MENU** - Controle de Acesso a Menus
- **REGISTROS_CAIXA** - Operações de Caixa
- **REGISTROS_DESPESAS** - Controle de Despesas
- **VENDAS_CORPORATIVAS** - Vendas B2B
- **CADASTROS_FUNCOES/LOJAS/METAS** - Cadastros Base
- **PONTOS_EXTRAS** - Canais Alternativos
- **DASHBOARD_VISUALIZACOES** - Analytics e Relatórios
- **AUTORIZACOES** - Gestão de Permissões

**⚙️ Capacidades Específicas (105 capacidades):** Organizadas por categoria conforme [capacidades.md](capacidades.md)

**👥 Dados Base de Funcionamento:**
- 7 Funções organizacionais (Administrador, Consultor, etc.)
- 3 Users de exemplo (admin@admin.com, consultor@admin.com, user@admin.com - senha: 123456)
- 3 Lojas de exemplo (Principal, Filial Norte, Filial Sudeste)
- 8 Tipos de Pagamento (incluindo CARTAO_CREDITO_PARCELADO)
- 13 Categorias de Pagamento (Cielo, Mastercard, Amex, Dinners, Elo)
- 7 Tipos de Despesa (Operacionais, Administrativas, etc.)
- 13 Categorias de Despesa (Energia, Material de Escritório, etc.)

#### 🔍 **Database Verification**
```bash
node check-tables.js       # Verificar estrutura do banco
```
**O que faz**: Verifica a saúde do banco de dados:
- Lista todas as 26 tabelas criadas
- Confirma que os modelos Prisma estão funcionando
- Mostra contagem de registros em tabelas principais
- Lista os 15 índices de performance criados
- Valida conexão com o banco de dados

#### 🔧 **Development**
- `npm run dev` - Desenvolvimento com auto-reload  
- `npm run start:dev` - Alternativa para desenvolvimento

## 🆕 Melhorias Recentes

### 🏪 **Sistema Multi-Loja Avançado** 
- **Campo `loja_id` Obrigatório**: Cada venda individual agora tem loja específica
- **Funcionários Multi-Loja**: Suporte completo a colaboradores em múltiplas unidades
- **Vendas Órfãs Incluídas**: Cálculos automáticos incluem vendas sem meta vinculada
- **Dashboard Otimizado**: Gráficos usam `loja_id` direto em vez de navegação complexa
- **Rastreamento Preciso**: Identificação exata de onde cada venda foi realizada

### 📊 **Dashboard de Vendas Aprimorado**
- **Análise por Campanha**: Status detalhado de cada colaborador com meta individual
- **Sistema de Status Avançado**: 🎯 Desafio, 🏆 Super Meta, ✅ Meta Atingida, 🟡 Próxima, 🔴 Em Progresso
- **Gráficos Simplificados**: Lógica otimizada usando `v.loja_id` diretamente
- **Vendas Vinculadas vs Órfãs**: Separação clara em "Análise por Campanha"
- **Interface Compacta**: Cards menores e informações mais organizadas

### 👥 **UsersList com Campanhas**
- **Card Campanhas Ativas**: Mostra campanhas válidas do usuário
- **Controle de Integridade**: Aviso quando meta individual > campanha vencida
- **Botões de Ação Removidos**: Interface mais limpa focada na visualização
- **Status Visual**: Badges coloridos para status das campanhas

### 🔐 **Sistema de Capacidades Modernizado**
- **Estrutura Reorganizada**: 105 capacidades organizadas em 13 tipos funcionais
- **Ordenação Inteligente**: ADMIN sempre aparece primeiro nos modais
- **Seeder Protegido**: Preserva relações usuário-capacidades durante atualizações
- **Tipos Legacy Removidos**: Limpeza de tipos órfãos sem capacidades associadas
- **Modal de Imagem Corrigido**: Reseta estados entre usuários diferentes

### 📱 **Interface Mobile & UX**
- **Sidebar Responsivo**: Submenus abrem lateralmente em dispositivos móveis
- **Backdrop Mobile**: Fechamento automático ao clicar fora do menu
- **Layout Adaptativo**: Sidebar se fecha automaticamente em telas pequenas
- **Tooltips Melhorados**: Labels aparecem em modo icon-only
- **Ícones Específicos**: Cada submenu tem ícone único e apropriado

### 🗄️ **Banco de Dados**
- **Schema Consolidado**: Migração de múltiplos arquivos para schema único
- **Prisma v6.14.0**: Atualização para versão mais recente
- **Campo `loja_id` Obrigatório**: Adicionado à tabela `meta_individual_venda`
- **Relações Aprimoradas**: `meta_individual_venda` → `loja` com índice otimizado
- **Includes Completos**: Backend retorna `loja_campanha.campanha` nas metas individuais
- **Seeders Seguros**: `seed:production` preserva 100% dos dados existentes
- **Novos Tipos de Pagamento**: `VALE_PRESENTE` e `CARTAO_CREDITO_PARCELADO` adicionados
- **Categorias Expandidas**: Dinheiro, Boleto, Vale Presente, bandeiras de cartão
- **Seeders Inteligentes**: Detectam dados existentes para evitar perda de relações

### ⚡ **Performance & Backend**
- **Controllers Modularizados**: Dashboard dividido em serviços especializados
- **Índices Automáticos**: 16 índices otimizados integrados ao schema
- **Dashboard Otimizado**: Queries mais eficientes com índices estratégicos
- **Prisma Accelerate**: Configuração condicional baseada no tipo de conexão
- **Ordenação Backend**: Tipos de capacidade ordenados automaticamente

### 🔧 **Ferramentas de Desenvolvimento**
- **Seeder de Produção**: `seed:production` - 100% seguro para ambientes em uso
- **Scripts Expandidos**: `seed:tipos-capacidades` e `seed:capacidades`
- **check-tables.js**: Utilitário para verificar estrutura do banco
- **VS Code Debug**: Configurações prontas para debug em `.vscode/launch.json`
- **Compatibilidade**: Suporte completo ao Prisma v6.14.0
- **Documentação**: Arquivo `capacidades.md` com estrutura completa

## 🤝 Contribuição
1. Faça o fork do projeto
2. Crie sua feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença
Este projeto está sob a licença ISC. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👥 Autores
- **Carlos BCIII** - *Trabalho inicial* - [CarlosBCIII](https://github.com/CarlosBCIII)

## 📞 Suporte
- Email: suporte@sistemagfc.com
- Issues: https://github.com/CarlosBCIII/SistemaGFC/issues
