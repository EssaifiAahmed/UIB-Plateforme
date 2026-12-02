import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_news_category" AS ENUM('Partenariat', 'Campus', 'Vie Étudiante', 'Événement');
  CREATE TYPE "payload"."enum_schools_type" AS ENUM('university', 'school', 'institute');
  CREATE TYPE "payload"."enum_schools_campus" AS ENUM('Mohammedia', 'Essaouira', 'Sidi Bennour', 'Rabat', 'Casablanca');
  CREATE TYPE "payload"."enum_formations_type" AS ENUM('LICENCE', 'MASTER', 'CYCLE_INGENIEUR', 'CLASSE_PREPA');
  CREATE TYPE "payload"."enum_formations_modalite" AS ENUM('initiale', 'continue');
  CREATE TYPE "payload"."enum_partners_category" AS ENUM('academic', 'industrial', 'institutional');
  CREATE TYPE "payload"."enum_notices_type" AS ENUM('Urgent', 'Information', 'Santé', 'Académie');
  CREATE TYPE "payload"."enum_gallery_category" AS ENUM('campus', 'evenements', 'etudiants', 'infrastructures');
  CREATE TYPE "payload"."enum_site_configs_footer_social_links_platform" AS ENUM('facebook', 'instagram', 'linkedin', 'twitter');
  CREATE TYPE "payload"."enum_publications_category" AS ENUM('Santé & IA', 'Environnement', 'Ingénierie', 'Informatique Médicale');
  CREATE TYPE "payload"."enum_life_content_type" AS ENUM('student-life', 'academic-life', 'campus', 'infrastructure');
  CREATE TABLE "payload"."users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "payload"."users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload"."media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "payload"."news" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"site_id" integer NOT NULL,
  	"slug" varchar NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"category" "payload"."enum_news_category" NOT NULL,
  	"image_id" integer NOT NULL,
  	"excerpt" varchar NOT NULL,
  	"content" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."schools" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar NOT NULL,
  	"type" "payload"."enum_schools_type" NOT NULL,
  	"parent_site_id" integer NOT NULL,
  	"campus" "payload"."enum_schools_campus" NOT NULL,
  	"logo_id" integer,
  	"description" varchar,
  	"external_url" varchar,
  	"accent_color" varchar DEFAULT 'text-[#00599C]',
  	"bg_color" varchar DEFAULT 'bg-blue-50',
  	"border_color" varchar DEFAULT 'border-blue-200',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."formations_prerequis" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "payload"."formations_debouches" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "payload"."formations_programme_modules" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nom" varchar
  );
  
  CREATE TABLE "payload"."formations_programme" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nom" varchar
  );
  
  CREATE TABLE "payload"."formations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nom" varchar NOT NULL,
  	"code" varchar NOT NULL,
  	"type" "payload"."enum_formations_type" NOT NULL,
  	"modalite" "payload"."enum_formations_modalite" DEFAULT 'initiale',
  	"duree" numeric,
  	"capacite" numeric,
  	"departement" varchar,
  	"description" varchar,
  	"objectifs" jsonb,
  	"frais_inscription" varchar,
  	"frais_scolarite" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."formations_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"schools_id" integer
  );
  
  CREATE TABLE "payload"."partners" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"logo_id" integer NOT NULL,
  	"website" varchar,
  	"category" "payload"."enum_partners_category",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."partners_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"schools_id" integer
  );
  
  CREATE TABLE "payload"."hero_slides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"site_id" integer NOT NULL,
  	"subtitle" varchar,
  	"background_image_id" integer NOT NULL,
  	"cta_text" varchar,
  	"cta_link" varchar,
  	"cta2_text" varchar,
  	"cta2_link" varchar,
  	"order" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."notices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"site_id" integer NOT NULL,
  	"slug" varchar NOT NULL,
  	"type" "payload"."enum_notices_type" NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"short_content" varchar NOT NULL,
  	"content" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."gallery" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"site_id" integer NOT NULL,
  	"image_id" integer NOT NULL,
  	"category" "payload"."enum_gallery_category",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."site_configs_footer_social_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"platform" "payload"."enum_site_configs_footer_social_links_platform",
  	"url" varchar
  );
  
  CREATE TABLE "payload"."site_configs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"site_id" integer NOT NULL,
  	"announcement_bar_text" varchar,
  	"announcement_bar_link_text" varchar,
  	"announcement_bar_link_url" varchar,
  	"footer_address" varchar,
  	"footer_phone" varchar,
  	"footer_email" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."campuses_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar
  );
  
  CREATE TABLE "payload"."campuses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"city" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"image_id" integer NOT NULL,
  	"map_link" varchar,
  	"location_coords_top" varchar,
  	"location_coords_left" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."publications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"authors" varchar NOT NULL,
  	"journal" varchar,
  	"date" varchar,
  	"category" "payload"."enum_publications_category" NOT NULL,
  	"excerpt" varchar,
  	"pdf_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."life_content_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"description" varchar
  );
  
  CREATE TABLE "payload"."life_content" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"site_id" integer NOT NULL,
  	"type" "payload"."enum_life_content_type" NOT NULL,
  	"image_id" integer,
  	"content" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."sites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"domain" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload"."payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"media_id" integer,
  	"news_id" integer,
  	"schools_id" integer,
  	"formations_id" integer,
  	"partners_id" integer,
  	"hero_slides_id" integer,
  	"notices_id" integer,
  	"gallery_id" integer,
  	"site_configs_id" integer,
  	"campuses_id" integer,
  	"publications_id" integer,
  	"life_content_id" integer,
  	"sites_id" integer
  );
  
  CREATE TABLE "payload"."payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload"."payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload"."users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."news" ADD CONSTRAINT "news_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."news" ADD CONSTRAINT "news_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."schools" ADD CONSTRAINT "schools_parent_site_id_sites_id_fk" FOREIGN KEY ("parent_site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."schools" ADD CONSTRAINT "schools_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."formations_prerequis" ADD CONSTRAINT "formations_prerequis_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."formations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."formations_debouches" ADD CONSTRAINT "formations_debouches_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."formations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."formations_programme_modules" ADD CONSTRAINT "formations_programme_modules_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."formations_programme"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."formations_programme" ADD CONSTRAINT "formations_programme_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."formations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."formations_rels" ADD CONSTRAINT "formations_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."formations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."formations_rels" ADD CONSTRAINT "formations_rels_schools_fk" FOREIGN KEY ("schools_id") REFERENCES "payload"."schools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."partners" ADD CONSTRAINT "partners_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."partners_rels" ADD CONSTRAINT "partners_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."partners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."partners_rels" ADD CONSTRAINT "partners_rels_schools_fk" FOREIGN KEY ("schools_id") REFERENCES "payload"."schools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."hero_slides" ADD CONSTRAINT "hero_slides_site_id_schools_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."hero_slides" ADD CONSTRAINT "hero_slides_background_image_id_media_id_fk" FOREIGN KEY ("background_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."notices" ADD CONSTRAINT "notices_site_id_schools_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."gallery" ADD CONSTRAINT "gallery_site_id_schools_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."gallery" ADD CONSTRAINT "gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."site_configs_footer_social_links" ADD CONSTRAINT "site_configs_footer_social_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."site_configs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."site_configs" ADD CONSTRAINT "site_configs_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."campuses_features" ADD CONSTRAINT "campuses_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."campuses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."campuses" ADD CONSTRAINT "campuses_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."publications" ADD CONSTRAINT "publications_pdf_id_media_id_fk" FOREIGN KEY ("pdf_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."life_content_features" ADD CONSTRAINT "life_content_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."life_content"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."life_content" ADD CONSTRAINT "life_content_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "payload"."sites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."life_content" ADD CONSTRAINT "life_content_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "payload"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "payload"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_news_fk" FOREIGN KEY ("news_id") REFERENCES "payload"."news"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_schools_fk" FOREIGN KEY ("schools_id") REFERENCES "payload"."schools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_formations_fk" FOREIGN KEY ("formations_id") REFERENCES "payload"."formations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_partners_fk" FOREIGN KEY ("partners_id") REFERENCES "payload"."partners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_hero_slides_fk" FOREIGN KEY ("hero_slides_id") REFERENCES "payload"."hero_slides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notices_fk" FOREIGN KEY ("notices_id") REFERENCES "payload"."notices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_gallery_fk" FOREIGN KEY ("gallery_id") REFERENCES "payload"."gallery"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_site_configs_fk" FOREIGN KEY ("site_configs_id") REFERENCES "payload"."site_configs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_campuses_fk" FOREIGN KEY ("campuses_id") REFERENCES "payload"."campuses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_publications_fk" FOREIGN KEY ("publications_id") REFERENCES "payload"."publications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_life_content_fk" FOREIGN KEY ("life_content_id") REFERENCES "payload"."life_content"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_sites_fk" FOREIGN KEY ("sites_id") REFERENCES "payload"."sites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "payload"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "payload"."users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "payload"."users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "payload"."users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "payload"."users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "payload"."users" USING btree ("email");
  CREATE INDEX "media_updated_at_idx" ON "payload"."media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "payload"."media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "payload"."media" USING btree ("filename");
  CREATE INDEX "news_site_idx" ON "payload"."news" USING btree ("site_id");
  CREATE UNIQUE INDEX "news_slug_idx" ON "payload"."news" USING btree ("slug");
  CREATE INDEX "news_image_idx" ON "payload"."news" USING btree ("image_id");
  CREATE INDEX "news_updated_at_idx" ON "payload"."news" USING btree ("updated_at");
  CREATE INDEX "news_created_at_idx" ON "payload"."news" USING btree ("created_at");
  CREATE INDEX "schools_parent_site_idx" ON "payload"."schools" USING btree ("parent_site_id");
  CREATE INDEX "schools_logo_idx" ON "payload"."schools" USING btree ("logo_id");
  CREATE INDEX "schools_updated_at_idx" ON "payload"."schools" USING btree ("updated_at");
  CREATE INDEX "schools_created_at_idx" ON "payload"."schools" USING btree ("created_at");
  CREATE INDEX "formations_prerequis_order_idx" ON "payload"."formations_prerequis" USING btree ("_order");
  CREATE INDEX "formations_prerequis_parent_id_idx" ON "payload"."formations_prerequis" USING btree ("_parent_id");
  CREATE INDEX "formations_debouches_order_idx" ON "payload"."formations_debouches" USING btree ("_order");
  CREATE INDEX "formations_debouches_parent_id_idx" ON "payload"."formations_debouches" USING btree ("_parent_id");
  CREATE INDEX "formations_programme_modules_order_idx" ON "payload"."formations_programme_modules" USING btree ("_order");
  CREATE INDEX "formations_programme_modules_parent_id_idx" ON "payload"."formations_programme_modules" USING btree ("_parent_id");
  CREATE INDEX "formations_programme_order_idx" ON "payload"."formations_programme" USING btree ("_order");
  CREATE INDEX "formations_programme_parent_id_idx" ON "payload"."formations_programme" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "formations_code_idx" ON "payload"."formations" USING btree ("code");
  CREATE INDEX "formations_updated_at_idx" ON "payload"."formations" USING btree ("updated_at");
  CREATE INDEX "formations_created_at_idx" ON "payload"."formations" USING btree ("created_at");
  CREATE INDEX "formations_rels_order_idx" ON "payload"."formations_rels" USING btree ("order");
  CREATE INDEX "formations_rels_parent_idx" ON "payload"."formations_rels" USING btree ("parent_id");
  CREATE INDEX "formations_rels_path_idx" ON "payload"."formations_rels" USING btree ("path");
  CREATE INDEX "formations_rels_schools_id_idx" ON "payload"."formations_rels" USING btree ("schools_id");
  CREATE INDEX "partners_logo_idx" ON "payload"."partners" USING btree ("logo_id");
  CREATE INDEX "partners_updated_at_idx" ON "payload"."partners" USING btree ("updated_at");
  CREATE INDEX "partners_created_at_idx" ON "payload"."partners" USING btree ("created_at");
  CREATE INDEX "partners_rels_order_idx" ON "payload"."partners_rels" USING btree ("order");
  CREATE INDEX "partners_rels_parent_idx" ON "payload"."partners_rels" USING btree ("parent_id");
  CREATE INDEX "partners_rels_path_idx" ON "payload"."partners_rels" USING btree ("path");
  CREATE INDEX "partners_rels_schools_id_idx" ON "payload"."partners_rels" USING btree ("schools_id");
  CREATE INDEX "hero_slides_site_idx" ON "payload"."hero_slides" USING btree ("site_id");
  CREATE INDEX "hero_slides_background_image_idx" ON "payload"."hero_slides" USING btree ("background_image_id");
  CREATE INDEX "hero_slides_updated_at_idx" ON "payload"."hero_slides" USING btree ("updated_at");
  CREATE INDEX "hero_slides_created_at_idx" ON "payload"."hero_slides" USING btree ("created_at");
  CREATE INDEX "notices_site_idx" ON "payload"."notices" USING btree ("site_id");
  CREATE UNIQUE INDEX "notices_slug_idx" ON "payload"."notices" USING btree ("slug");
  CREATE INDEX "notices_updated_at_idx" ON "payload"."notices" USING btree ("updated_at");
  CREATE INDEX "notices_created_at_idx" ON "payload"."notices" USING btree ("created_at");
  CREATE INDEX "gallery_site_idx" ON "payload"."gallery" USING btree ("site_id");
  CREATE INDEX "gallery_image_idx" ON "payload"."gallery" USING btree ("image_id");
  CREATE INDEX "gallery_updated_at_idx" ON "payload"."gallery" USING btree ("updated_at");
  CREATE INDEX "gallery_created_at_idx" ON "payload"."gallery" USING btree ("created_at");
  CREATE INDEX "site_configs_footer_social_links_order_idx" ON "payload"."site_configs_footer_social_links" USING btree ("_order");
  CREATE INDEX "site_configs_footer_social_links_parent_id_idx" ON "payload"."site_configs_footer_social_links" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "site_configs_site_idx" ON "payload"."site_configs" USING btree ("site_id");
  CREATE INDEX "site_configs_updated_at_idx" ON "payload"."site_configs" USING btree ("updated_at");
  CREATE INDEX "site_configs_created_at_idx" ON "payload"."site_configs" USING btree ("created_at");
  CREATE INDEX "campuses_features_order_idx" ON "payload"."campuses_features" USING btree ("_order");
  CREATE INDEX "campuses_features_parent_id_idx" ON "payload"."campuses_features" USING btree ("_parent_id");
  CREATE INDEX "campuses_image_idx" ON "payload"."campuses" USING btree ("image_id");
  CREATE INDEX "campuses_updated_at_idx" ON "payload"."campuses" USING btree ("updated_at");
  CREATE INDEX "campuses_created_at_idx" ON "payload"."campuses" USING btree ("created_at");
  CREATE INDEX "publications_pdf_idx" ON "payload"."publications" USING btree ("pdf_id");
  CREATE INDEX "publications_updated_at_idx" ON "payload"."publications" USING btree ("updated_at");
  CREATE INDEX "publications_created_at_idx" ON "payload"."publications" USING btree ("created_at");
  CREATE INDEX "life_content_features_order_idx" ON "payload"."life_content_features" USING btree ("_order");
  CREATE INDEX "life_content_features_parent_id_idx" ON "payload"."life_content_features" USING btree ("_parent_id");
  CREATE INDEX "life_content_site_idx" ON "payload"."life_content" USING btree ("site_id");
  CREATE INDEX "life_content_image_idx" ON "payload"."life_content" USING btree ("image_id");
  CREATE INDEX "life_content_updated_at_idx" ON "payload"."life_content" USING btree ("updated_at");
  CREATE INDEX "life_content_created_at_idx" ON "payload"."life_content" USING btree ("created_at");
  CREATE UNIQUE INDEX "sites_slug_idx" ON "payload"."sites" USING btree ("slug");
  CREATE UNIQUE INDEX "sites_domain_idx" ON "payload"."sites" USING btree ("domain");
  CREATE INDEX "sites_updated_at_idx" ON "payload"."sites" USING btree ("updated_at");
  CREATE INDEX "sites_created_at_idx" ON "payload"."sites" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload"."payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload"."payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload"."payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload"."payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload"."payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload"."payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload"."payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_news_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("news_id");
  CREATE INDEX "payload_locked_documents_rels_schools_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("schools_id");
  CREATE INDEX "payload_locked_documents_rels_formations_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("formations_id");
  CREATE INDEX "payload_locked_documents_rels_partners_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("partners_id");
  CREATE INDEX "payload_locked_documents_rels_hero_slides_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("hero_slides_id");
  CREATE INDEX "payload_locked_documents_rels_notices_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("notices_id");
  CREATE INDEX "payload_locked_documents_rels_gallery_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("gallery_id");
  CREATE INDEX "payload_locked_documents_rels_site_configs_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("site_configs_id");
  CREATE INDEX "payload_locked_documents_rels_campuses_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("campuses_id");
  CREATE INDEX "payload_locked_documents_rels_publications_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("publications_id");
  CREATE INDEX "payload_locked_documents_rels_life_content_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("life_content_id");
  CREATE INDEX "payload_locked_documents_rels_sites_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("sites_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload"."payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload"."payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload"."payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload"."payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload"."payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload"."payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload"."payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload"."payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload"."payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."users_sessions" CASCADE;
  DROP TABLE "payload"."users" CASCADE;
  DROP TABLE "payload"."media" CASCADE;
  DROP TABLE "payload"."news" CASCADE;
  DROP TABLE "payload"."schools" CASCADE;
  DROP TABLE "payload"."formations_prerequis" CASCADE;
  DROP TABLE "payload"."formations_debouches" CASCADE;
  DROP TABLE "payload"."formations_programme_modules" CASCADE;
  DROP TABLE "payload"."formations_programme" CASCADE;
  DROP TABLE "payload"."formations" CASCADE;
  DROP TABLE "payload"."formations_rels" CASCADE;
  DROP TABLE "payload"."partners" CASCADE;
  DROP TABLE "payload"."partners_rels" CASCADE;
  DROP TABLE "payload"."hero_slides" CASCADE;
  DROP TABLE "payload"."notices" CASCADE;
  DROP TABLE "payload"."gallery" CASCADE;
  DROP TABLE "payload"."site_configs_footer_social_links" CASCADE;
  DROP TABLE "payload"."site_configs" CASCADE;
  DROP TABLE "payload"."campuses_features" CASCADE;
  DROP TABLE "payload"."campuses" CASCADE;
  DROP TABLE "payload"."publications" CASCADE;
  DROP TABLE "payload"."life_content_features" CASCADE;
  DROP TABLE "payload"."life_content" CASCADE;
  DROP TABLE "payload"."sites" CASCADE;
  DROP TABLE "payload"."payload_kv" CASCADE;
  DROP TABLE "payload"."payload_locked_documents" CASCADE;
  DROP TABLE "payload"."payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload"."payload_preferences" CASCADE;
  DROP TABLE "payload"."payload_preferences_rels" CASCADE;
  DROP TABLE "payload"."payload_migrations" CASCADE;
  DROP TYPE "payload"."enum_news_category";
  DROP TYPE "payload"."enum_schools_type";
  DROP TYPE "payload"."enum_schools_campus";
  DROP TYPE "payload"."enum_formations_type";
  DROP TYPE "payload"."enum_formations_modalite";
  DROP TYPE "payload"."enum_partners_category";
  DROP TYPE "payload"."enum_notices_type";
  DROP TYPE "payload"."enum_gallery_category";
  DROP TYPE "payload"."enum_site_configs_footer_social_links_platform";
  DROP TYPE "payload"."enum_publications_category";
  DROP TYPE "payload"."enum_life_content_type";`)
}
