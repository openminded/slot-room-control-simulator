CREATE TABLE IF NOT EXISTS "rooms" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"max_players" integer DEFAULT 10 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "room_members" (
	"id" text PRIMARY KEY NOT NULL,
	"room_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'player' NOT NULL,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "player_balances" (
	"id" text PRIMARY KEY NOT NULL,
	"room_id" text NOT NULL,
	"user_id" text NOT NULL,
	"balance" decimal(15,2) DEFAULT 1000.00 NOT NULL,
	"total_wins" integer DEFAULT 0 NOT NULL,
	"total_losses" integer DEFAULT 0 NOT NULL,
	"total_bet" decimal(15,2) DEFAULT 0.00 NOT NULL,
	"total_won" decimal(15,2) DEFAULT 0.00 NOT NULL,
	"last_updated" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "game_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"room_id" text NOT NULL,
	"user_id" text NOT NULL,
	"amount_bet" decimal(10,2) NOT NULL,
	"result" text NOT NULL,
	"payout" decimal(12,2) DEFAULT 0.00 NOT NULL,
	"symbols" text NOT NULL,
	"was_controlled" boolean DEFAULT false NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "dealer_controls" (
	"id" text PRIMARY KEY NOT NULL,
	"room_id" text NOT NULL,
	"dealer_id" text NOT NULL,
	"target_user_id" text,
	"guaranteed_wins" integer DEFAULT 0 NOT NULL,
	"total_spins" integer DEFAULT 0 NOT NULL,
	"spins_remaining" integer DEFAULT 0 NOT NULL,
	"control_type" text DEFAULT 'guaranteed_wins' NOT NULL,
	"win_rate" decimal(5,2) DEFAULT 0.00 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "audit_log" (
	"id" text PRIMARY KEY NOT NULL,
	"room_id" text NOT NULL,
	"user_id" text NOT NULL,
	"action" text NOT NULL,
	"details" text,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "room_members_unique" ON "room_members" ("room_id", "user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "rooms_name_idx" ON "rooms" ("name");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "rooms_status_idx" ON "rooms" ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "room_members_room_idx" ON "room_members" ("room_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "room_members_user_idx" ON "room_members" ("user_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "player_balances_unique" ON "player_balances" ("room_id", "user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "player_balances_room_idx" ON "player_balances" ("room_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "player_balances_user_idx" ON "player_balances" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "game_sessions_room_idx" ON "game_sessions" ("room_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "game_sessions_user_idx" ON "game_sessions" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "game_sessions_timestamp_idx" ON "game_sessions" ("timestamp");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dealer_controls_room_idx" ON "dealer_controls" ("room_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dealer_controls_dealer_idx" ON "dealer_controls" ("dealer_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dealer_controls_target_idx" ON "dealer_controls" ("target_user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "dealer_controls_active_idx" ON "dealer_controls" ("is_active");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_room_idx" ON "audit_log" ("room_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_user_idx" ON "audit_log" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_action_idx" ON "audit_log" ("action");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "audit_log_timestamp_idx" ON "audit_log" ("timestamp");
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "room_members" ADD CONSTRAINT "room_members_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "room_members" ADD CONSTRAINT "room_members_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "player_balances" ADD CONSTRAINT "player_balances_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "player_balances" ADD CONSTRAINT "player_balances_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "dealer_controls" ADD CONSTRAINT "dealer_controls_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "dealer_controls" ADD CONSTRAINT "dealer_controls_dealer_id_user_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "dealer_controls" ADD CONSTRAINT "dealer_controls_target_user_id_user_id_fk" FOREIGN KEY ("target_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "rooms" ADD CONSTRAINT "rooms_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;