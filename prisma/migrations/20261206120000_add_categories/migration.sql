-- AlterTable
ALTER TABLE "zines" ADD COLUMN     "categoryId" UUID;

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_position_idx" ON "categories"("position");

-- CreateIndex
CREATE INDEX "zines_visibility_categoryId_updatedAt_idx" ON "zines"("visibility", "categoryId", "updatedAt");

-- CreateIndex
CREATE INDEX "zines_categoryId_idx" ON "zines"("categoryId");

-- AddForeignKey
ALTER TABLE "zines" ADD CONSTRAINT "zines_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed das categorias iniciais. A migration roda uma vez, mas o ON CONFLICT
-- deixa a carga idempotente caso alguem aplique o SQL de novo.
-- Zines antigos ficam sem categoria e aparecem no filtro "Sem categoria".
INSERT INTO "categories" ("id", "slug", "name", "description", "position", "createdAt", "updatedAt") VALUES
    ('00000000-0000-4000-8000-000000000001', 'poesia', 'Poesia', 'Versos, poemas e experimentos com a palavra.', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000002', 'ficcao', 'Ficção', 'Contos, crônicas e histórias inventadas.', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000003', 'ensaio', 'Ensaio', 'Ideias, críticas e reflexões.', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000004', 'arte', 'Arte', 'Colagem, ilustração e experimentos visuais.', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000005', 'fotografia', 'Fotografia', 'Narrativas feitas de imagens.', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000006', 'quadrinhos', 'Quadrinhos', 'Histórias contadas em quadros.', 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('00000000-0000-4000-8000-000000000007', 'outros', 'Outros', 'O que não cabe nas outras categorias.', 6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;
