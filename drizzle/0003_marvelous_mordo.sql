CREATE TABLE "daily_learning" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"entry_date" date NOT NULL,
	"category" text NOT NULL,
	"questions" jsonb NOT NULL,
	"score" integer,
	"answers" jsonb,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_motivation" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"entry_date" date NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_learning" ADD CONSTRAINT "daily_learning_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_motivation" ADD CONSTRAINT "daily_motivation_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "daily_learning_user_date_category_idx" ON "daily_learning" USING btree ("user_id","entry_date","category");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_motivation_user_date_idx" ON "daily_motivation" USING btree ("user_id","entry_date");