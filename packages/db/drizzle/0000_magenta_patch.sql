CREATE TABLE "runs" (
	"id" text PRIMARY KEY NOT NULL,
	"agent_name" text NOT NULL,
	"status" text NOT NULL,
	"started_at" timestamp DEFAULT now(),
	"ended_at" timestamp,
	"metadata" jsonb
);
--> statement-breakpoint
CREATE TABLE "traces" (
	"id" text PRIMARY KEY NOT NULL,
	"run_id" text,
	"type" text NOT NULL,
	"input" jsonb,
	"output" jsonb,
	"error" text,
	"latency_ms" integer,
	"timestamp" timestamp DEFAULT now(),
	"tokens" jsonb
);
--> statement-breakpoint
ALTER TABLE "traces" ADD CONSTRAINT "traces_run_id_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("id") ON DELETE no action ON UPDATE no action;