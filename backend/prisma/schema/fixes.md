# Prisma Model Issues Found and Fixes

## Issues Identified:

### 1. Field Name Inconsistencies
**Problem**: Different field names for the same relationship
- `Registro_Caixa` uses `loja_id`
- `Registro_Despesa` uses `lojaId` 

**Fix**: Standardize to use `loja_id` consistently

### 2. Missing Import Statement
**Problem**: The main schema.prisma file doesn't import the model files

**Fix**: Add imports in schema.prisma:

```prisma
// Import all model files
model User {
  @@import("user.prisma")
}
// ... other imports
```

### 3. Field Type Inconsistencies
**Problem**: Some BigInt fields should be Int for better JavaScript compatibility

**Recommended Fix**: Update Registro_Despesa model:

```prisma
model Registro_Despesa {
    id          String   @id @default(uuid())
    valor       Int      @default(0)  // Changed from BigInt to Int
    data        DateTime @default(now())
    descricao   String?
    comprovante String?

    created_at DateTime @default(now())
    updated_at DateTime @updatedAt

    userId      String
    loja_id     String  // FIXED: Changed from lojaId to loja_id for consistency
    categoria_despesa_id String
    tipo_despesa_id      String

    usuario          User              @relation(fields: [userId], references: [id], onUpdate: Cascade, onDelete: Cascade)
    tipoDespesa      Tipo_Despesa      @relation(fields: [tipo_despesa_id], references: [id], onUpdate: Cascade, onDelete: Cascade)
    categoriaDespesa Categoria_Despesa @relation(fields: [categoria_despesa_id], references: [id], onUpdate: Cascade, onDelete: Cascade)
    loja             Loja              @relation(fields: [loja_id], references: [id], onUpdate: Cascade, onDelete: Cascade)

    @@map("registros_despesas")
}
```

### 4. Missing Indexes
**Problem**: No database indexes for common query patterns

**Fix**: Run the migration file created above to add performance indexes

### 5. Relationship Naming
**Problem**: Some relationships have inconsistent naming

**Fix**: Standardize relationship names in Loja model:

```prisma
model Loja {
    // ... existing fields

    // Standardized relationship names
    colaboradores                 LojaFuncionario[]
    pontosExtras                  Ponto_Extra[]
    vendasCorporativas            Venda_Corporativa[]
    
    // Consistent naming for registro relationships
    registrosCaixa                Registro_Caixa[]
    registrosDespesa              Registro_Despesa[]
    registrosCaixaPontoExtra      Registro_Caixa_Ponto_Extra[]
    registrosCaixaVendaCorp       Registro_Caixa_Venda_Corporativa[]
    registrosDespesaPontoExtra    Registro_Despesa_Ponto_Extra[]
    registrosDespesaVendaCorp     Registro_Despesa_Venda_Corporativa[]

    @@map(name: "lojas")
}
```

## Performance Improvements Applied:

1. **Database Indexes**: Added for common query patterns
2. **Query Optimization**: Used aggregation instead of individual queries
3. **Parallel Queries**: Used Promise.all for concurrent database calls
4. **Reduced N+1 Queries**: Batch related data fetching
5. **Raw SQL**: For complex queries with better performance
