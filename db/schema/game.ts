import {
    pgTable,
    text,
    integer,
    timestamp,
    boolean,
    decimal,
    uniqueIndex,
    primaryKey,
    index
} from "drizzle-orm/pg-core";
import { user } from "./auth";

// Rooms table - stores game room information
export const rooms = pgTable("rooms", {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    maxPlayers: integer("max_players").notNull().default(10),
    status: text("status").notNull().default("active"), // active, inactive, closed
    createdBy: text("created_by").notNull().references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
    nameIdx: index("rooms_name_idx").on(table.name),
    statusIdx: index("rooms_status_idx").on(table.status),
}));

// Room members table - links users to rooms with roles
export const roomMembers = pgTable("room_members", {
    id: text("id").primaryKey(),
    roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("player"), // player, dealer
    joinedAt: timestamp("joined_at").notNull().defaultNow(),
    isActive: boolean("is_active").notNull().default(true),
}, (table) => ({
    uniqueMembership: uniqueIndex("room_members_unique").on(table.roomId, table.userId),
    roomIdx: index("room_members_room_idx").on(table.roomId),
    userIdx: index("room_members_user_idx").on(table.userId),
}));

// Player balances table - tracks player balances in each room
export const playerBalances = pgTable("player_balances", {
    id: text("id").primaryKey(),
    roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    balance: decimal("balance", { precision: 15, scale: 2 }).notNull().default("1000.00"),
    totalWins: integer("total_wins").notNull().default(0),
    totalLosses: integer("total_losses").notNull().default(0),
    totalBet: decimal("total_bet", { precision: 15, scale: 2 }).notNull().default("0.00"),
    totalWon: decimal("total_won", { precision: 15, scale: 2 }).notNull().default("0.00"),
    lastUpdated: timestamp("last_updated").notNull().defaultNow(),
}, (table) => ({
    uniqueBalance: uniqueIndex("player_balances_unique").on(table.roomId, table.userId),
    roomIdx: index("player_balances_room_idx").on(table.roomId),
    userIdx: index("player_balances_user_idx").on(table.userId),
}));

// Game sessions table - tracks individual spins and outcomes
export const gameSessions = pgTable("game_sessions", {
    id: text("id").primaryKey(),
    roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    amountBet: decimal("amount_bet", { precision: 10, scale: 2 }).notNull(),
    result: text("result").notNull(), // win, lose
    payout: decimal("payout", { precision: 12, scale: 2 }).notNull().default("0.00"),
    symbols: text("symbols").notNull(), // JSON string of symbols that appeared
    wasControlled: boolean("was_controlled").notNull().default(false), // if outcome was influenced by dealer
    timestamp: timestamp("timestamp").notNull().defaultNow(),
}, (table) => ({
    roomIdx: index("game_sessions_room_idx").on(table.roomId),
    userIdx: index("game_sessions_user_idx").on(table.userId),
    timestampIdx: index("game_sessions_timestamp_idx").on(table.timestamp),
}));

// Dealer controls table - stores dealer control settings
export const dealerControls = pgTable("dealer_controls", {
    id: text("id").primaryKey(),
    roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
    dealerId: text("dealer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    targetUserId: text("target_user_id").references(() => user.id, { onDelete: "cascade" }),
    guaranteedWins: integer("guaranteed_wins").notNull().default(0),
    totalSpins: integer("total_spins").notNull().default(0),
    spinsRemaining: integer("spins_remaining").notNull().default(0),
    controlType: text("control_type").notNull().default("guaranteed_wins"), // guaranteed_wins, win_rate
    winRate: decimal("win_rate", { precision: 5, scale: 2 }).notNull().default("0.00"), // percentage (0-100)
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    expiresAt: timestamp("expires_at"), // when control expires
}, (table) => ({
    roomIdx: index("dealer_controls_room_idx").on(table.roomId),
    dealerIdx: index("dealer_controls_dealer_idx").on(table.dealerId),
    targetIdx: index("dealer_controls_target_idx").on(table.targetUserId),
    activeIdx: index("dealer_controls_active_idx").on(table.isActive),
}));

// Audit log table - tracks dealer actions for transparency
export const auditLog = pgTable("audit_log", {
    id: text("id").primaryKey(),
    roomId: text("room_id").notNull().references(() => rooms.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    action: text("action").notNull(), // CREATE_ROOM, JOIN_ROOM, LEAVE_ROOM, SET_CONTROL, SPIN, etc.
    details: text("details"), // JSON string with additional details
    timestamp: timestamp("timestamp").notNull().defaultNow(),
}, (table) => ({
    roomIdx: index("audit_log_room_idx").on(table.roomId),
    userIdx: index("audit_log_user_idx").on(table.userId),
    actionIdx: index("audit_log_action_idx").on(table.action),
    timestampIdx: index("audit_log_timestamp_idx").on(table.timestamp),
}));

// Type definitions for better TypeScript support
export type Room = typeof rooms.$inferSelect;
export type NewRoom = typeof rooms.$inferInsert;
export type RoomMember = typeof roomMembers.$inferSelect;
export type NewRoomMember = typeof roomMembers.$inferInsert;
export type PlayerBalance = typeof playerBalances.$inferSelect;
export type NewPlayerBalance = typeof playerBalances.$inferInsert;
export type GameSession = typeof gameSessions.$inferSelect;
export type NewGameSession = typeof gameSessions.$inferInsert;
export type DealerControl = typeof dealerControls.$inferSelect;
export type NewDealerControl = typeof dealerControls.$inferInsert;
export type AuditLogEntry = typeof auditLog.$inferSelect;
export type NewAuditLogEntry = typeof auditLog.$inferInsert;