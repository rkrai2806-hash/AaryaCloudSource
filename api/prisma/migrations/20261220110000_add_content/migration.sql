CREATE TYPE "ContentKind" AS ENUM ('BLOG', 'FAQ');
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PUBLISHED');

CREATE TABLE "content_entries" (
    "id" UUID NOT NULL,
    "kind" "ContentKind" NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "body" TEXT NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMP(3),
    "author_name" VARCHAR(160),
    "author_bio" VARCHAR(1000),
    "category" VARCHAR(100),
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "featured_image_url" VARCHAR(1000),
    "seo_title" VARCHAR(200),
    "seo_description" VARCHAR(320),
    "service_slug" VARCHAR(160),
    "ai_approved" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "content_entries_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "content_entries_kind_slug_key" ON "content_entries"("kind", "slug");
CREATE INDEX "content_entries_kind_status_published_at_idx" ON "content_entries"("kind", "status", "published_at");

CREATE TABLE "admin_audit" (
    "id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "action" VARCHAR(80) NOT NULL,
    "entity_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "admin_audit_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "admin_audit_created_at_idx" ON "admin_audit"("created_at");
