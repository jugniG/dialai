CREATE SCHEMA "dialsite";
--> statement-breakpoint
CREATE TABLE "dialsite"."deployments" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dialsite"."orders" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"items_json" text NOT NULL,
	"amount" integer NOT NULL,
	"customer_name" text,
	"dodo_session_id" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_dodo_session_id_unique" UNIQUE("dodo_session_id")
);
--> statement-breakpoint
CREATE TABLE "dialsite"."payments" (
	"id" text PRIMARY KEY NOT NULL,
	"site_id" text NOT NULL,
	"dodo_session_id" text NOT NULL,
	"amount" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_dodo_session_id_unique" UNIQUE("dodo_session_id")
);
--> statement-breakpoint
CREATE TABLE "dialsite"."sites" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"owner_phone" text NOT NULL,
	"kind" text,
	"status" text DEFAULT 'new' NOT NULL,
	"upload_token" text NOT NULL,
	"owner_token" text NOT NULL,
	"caller_summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sites_slug_unique" UNIQUE("slug"),
	CONSTRAINT "sites_owner_phone_unique" UNIQUE("owner_phone"),
	CONSTRAINT "sites_upload_token_unique" UNIQUE("upload_token"),
	CONSTRAINT "sites_owner_token_unique" UNIQUE("owner_token")
);
--> statement-breakpoint
ALTER TABLE "dialsite"."deployments" ADD CONSTRAINT "deployments_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "dialsite"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dialsite"."orders" ADD CONSTRAINT "orders_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "dialsite"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dialsite"."payments" ADD CONSTRAINT "payments_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "dialsite"."sites"("id") ON DELETE cascade ON UPDATE no action;