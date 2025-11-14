import { db } from "@/db";
import {
    rooms,
    roomMembers,
    playerBalances,
    gameSessions,
    dealerControls,
    auditLog,
    type Room,
    type NewRoom,
    type RoomMember,
    type NewRoomMember,
    type PlayerBalance,
    type NewPlayerBalance,
    type GameSession,
    type NewGameSession,
    type DealerControl,
    type NewDealerControl,
    type AuditLogEntry,
    type NewAuditLogEntry
} from "@/db/schema";
import { v4 as uuidv4 } from "uuid";
import { desc, eq, and, or, count, lte } from "drizzle-orm";

// Room operations
export async function createRoom(roomData: Omit<NewRoom, 'id' | 'createdAt' | 'updatedAt'>): Promise<Room> {
    const newRoom: NewRoom = {
        ...roomData,
        id: uuidv4(),
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const [room] = await db.insert(rooms).values(newRoom).returning();
    return room;
}

export async function getRooms(): Promise<Room[]> {
    return await db.select().from(rooms).where(eq(rooms.status, 'active'));
}

export async function getRoomById(roomId: string): Promise<Room | null> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, roomId));
    return room || null;
}

export async function getRoomWithMembers(roomId: string): Promise<Room & { members: RoomMember[] }> {
    const [room] = await db.select().from(rooms).where(eq(rooms.id, roomId));
    if (!room) {
        throw new Error("Room not found");
    }

    const members = await db.select().from(roomMembers).where(eq(roomMembers.roomId, roomId));
    return { ...room, members };
}

export async function updateRoomStatus(roomId: string, status: 'active' | 'inactive' | 'closed'): Promise<void> {
    await db.update(rooms).set({ status, updatedAt: new Date() }).where(eq(rooms.id, roomId));
}

// Room member operations
export async function joinRoom(roomId: string, userId: string, role: 'player' | 'dealer' = 'player'): Promise<RoomMember> {
    // Check if user is already in the room
    const [existingMember] = await db
        .select()
        .from(roomMembers)
        .where(and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, userId)));

    if (existingMember) {
        throw new Error("User is already in this room");
    }

    // Check room capacity
    const memberCount = await db
        .select({ count: count() })
        .from(roomMembers)
        .where(eq(roomMembers.roomId, roomId));

    const room = await getRoomById(roomId);
    if (!room) {
        throw new Error("Room not found");
    }

    if (memberCount[0].count >= room.maxPlayers) {
        throw new Error("Room is full");
    }

    const newMember: NewRoomMember = {
        id: uuidv4(),
        roomId,
        userId,
        role,
        joinedAt: new Date(),
        isActive: true,
    };

    const [member] = await db.insert(roomMembers).values(newMember).returning();

    // Create player balance
    await createPlayerBalance(roomId, userId);

    // Log audit action
    await logAuditAction(roomId, userId, 'JOIN_ROOM', { role });

    return member;
}

export async function leaveRoom(roomId: string, userId: string): Promise<void> {
    await db.delete(roomMembers).where(
        and(eq(roomMembers.roomId, roomId), eq(roomMembers.userId, userId))
    );

    // Log audit action
    await logAuditAction(roomId, userId, 'LEAVE_ROOM', {});

    // Check if room is empty and delete if so
    const remainingMembers = await db
        .select({ count: count() })
        .from(roomMembers)
        .where(eq(roomMembers.roomId, roomId));

    if (remainingMembers[0].count === 0) {
        await updateRoomStatus(roomId, 'closed');
    }
}

export async function getRoomMembers(roomId: string): Promise<RoomMember[]> {
    return await db.select().from(roomMembers).where(eq(roomMembers.roomId, roomId));
}

export async function getUserRoom(userId: string): Promise<RoomMember & { room: Room } | null> {
    const [result] = await db
        .select({
            id: roomMembers.id,
            roomId: roomMembers.roomId,
            userId: roomMembers.userId,
            role: roomMembers.role,
            joinedAt: roomMembers.joinedAt,
            isActive: roomMembers.isActive,
            room: rooms
        })
        .from(roomMembers)
        .innerJoin(rooms, eq(roomMembers.roomId, rooms.id))
        .where(and(eq(roomMembers.userId, userId), eq(roomMembers.isActive, true)));

    if (!result) return null;

    return {
        id: result.id,
        roomId: result.roomId,
        userId: result.userId,
        role: result.role,
        joinedAt: result.joinedAt,
        isActive: result.isActive,
        room: result.room
    };
}

// Player balance operations
export async function createPlayerBalance(roomId: string, userId: string): Promise<PlayerBalance> {
    const [existingBalance] = await db
        .select()
        .from(playerBalances)
        .where(and(eq(playerBalances.roomId, roomId), eq(playerBalances.userId, userId)));

    if (existingBalance) {
        return existingBalance;
    }

    const newBalance: NewPlayerBalance = {
        id: uuidv4(),
        roomId,
        userId,
        balance: "1000.00", // Starting balance
        totalWins: 0,
        totalLosses: 0,
        totalBet: "0.00",
        totalWon: "0.00",
        lastUpdated: new Date(),
    };

    const [balance] = await db.insert(playerBalances).values(newBalance).returning();
    return balance;
}

export async function updatePlayerBalance(
    roomId: string,
    userId: string,
    amountChange: number,
    isWin: boolean
): Promise<PlayerBalance> {
    const [currentBalance] = await db
        .select()
        .from(playerBalances)
        .where(and(eq(playerBalances.roomId, roomId), eq(playerBalances.userId, userId)));

    if (!currentBalance) {
        throw new Error("Player balance not found");
    }

    const newBalance = Number(currentBalance.balance) + amountChange;
    const newTotalWins = isWin ? currentBalance.totalWins + 1 : currentBalance.totalWins;
    const newTotalLosses = !isWin ? currentBalance.totalLosses + 1 : currentBalance.totalLosses;

    const [updatedBalance] = await db
        .update(playerBalances)
        .set({
            balance: newBalance.toString(),
            totalWins: newTotalWins,
            totalLosses: newTotalLosses,
            totalBet: isWin ? currentBalance.totalBet : new Number(currentBalance.totalBet) + Math.abs(amountChange),
            totalWon: isWin ? new Number(currentBalance.totalWon) + amountChange : currentBalance.totalWon,
            lastUpdated: new Date(),
        })
        .where(and(eq(playerBalances.roomId, roomId), eq(playerBalances.userId, userId)))
        .returning();

    return updatedBalance;
}

export async function getPlayerBalance(roomId: string, userId: string): Promise<PlayerBalance | null> {
    const [balance] = await db
        .select()
        .from(playerBalances)
        .where(and(eq(playerBalances.roomId, roomId), eq(playerBalances.userId, userId)));

    return balance || null;
}

// Game session operations
export async function createGameSession(sessionData: NewGameSession): Promise<GameSession> {
    const [session] = await db.insert(gameSessions).values(sessionData).returning();
    return session;
}

export async function getPlayerGameHistory(roomId: string, userId: string, limit = 50): Promise<GameSession[]> {
    return await db
        .select()
        .from(gameSessions)
        .where(and(eq(gameSessions.roomId, roomId), eq(gameSessions.userId, userId)))
        .orderBy(desc(gameSessions.timestamp))
        .limit(limit);
}

// Dealer control operations
export async function setDealerControl(controlData: Omit<NewDealerControl, 'id' | 'createdAt'>): Promise<DealerControl> {
    const newControl: NewDealerControl = {
        ...controlData,
        id: uuidv4(),
        createdAt: new Date(),
    };

    const [control] = await db.insert(dealerControls).values(newControl).returning();

    // Log audit action
    await logAuditAction(controlData.roomId, controlData.dealerId, 'SET_DEALER_CONTROL', {
        targetUserId: controlData.targetUserId,
        guaranteedWins: controlData.guaranteedWins,
        totalSpins: controlData.totalSpins,
        controlType: controlData.controlType,
        winRate: controlData.winRate.toString(),
    });

    return control;
}

export async function getActiveDealerControls(roomId: string): Promise<DealerControl[]> {
    return await db
        .select()
        .from(dealerControls)
        .where(and(eq(dealerControls.roomId, roomId), eq(dealerControls.isActive, true)));
}

export async function getDealerControlsForPlayer(roomId: string, targetUserId: string): Promise<DealerControl[]> {
    return await db
        .select()
        .from(dealerControls)
        .where(and(
            eq(dealerControls.roomId, roomId),
            eq(dealerControls.targetUserId, targetUserId),
            eq(dealerControls.isActive, true),
            or(
                eq(dealerControls.expiresAt, null),
                lte(dealerControls.expiresAt, new Date())
            )
        ));
}

export async function updateDealerControlSpins(controlId: string): Promise<void> {
    const [control] = await db
        .select()
        .from(dealerControls)
        .where(eq(dealerControls.id, controlId));

    if (!control) return;

    const newSpinsRemaining = control.spinsRemaining - 1;
    const shouldDeactivate = newSpinsRemaining <= 0;

    await db
        .update(dealerControls)
        .set({
            spinsRemaining: newSpinsRemaining,
            isActive: !shouldDeactivate,
        })
        .where(eq(dealerControls.id, controlId));
}

// Audit log operations
export async function logAuditAction(
    roomId: string,
    userId: string,
    action: string,
    details: Record<string, any>
): Promise<void> {
    const auditEntry: NewAuditLogEntry = {
        id: uuidv4(),
        roomId,
        userId,
        action,
        details: JSON.stringify(details),
        timestamp: new Date(),
    };

    await db.insert(auditLog).values(auditEntry);
}

export async function getAuditLog(roomId: string, limit = 100): Promise<AuditLogEntry[]> {
    return await db
        .select()
        .from(auditLog)
        .where(eq(auditLog.roomId, roomId))
        .orderBy(desc(auditLog.timestamp))
        .limit(limit);
}

// Slot machine logic
export const SLOT_SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '💎', '7️⃣', '🔔', 'BAR'];
export const SYMBOL_PAYOUTS: Record<string, number> = {
    '🍒': 2,
    '🍋': 3,
    '🍊': 4,
    '🍇': 5,
    '💎': 10,
    '7️⃣': 20,
    '🔔': 15,
    'BAR': 8,
};

export function generateSlotSymbols(dealerControl?: DealerControl): string[] {
    // If dealer control is active and guarantees wins, manipulate the result
    if (dealerControl && dealerControl.controlType === 'guaranteed_wins' && dealerControl.spinsRemaining > 0) {
        // Generate a winning combination
        const winningSymbol = Object.keys(SYMBOL_PAYOUTS)[Math.floor(Math.random() * Object.keys(SYMBOL_PAYOUTS).length)];
        return [winningSymbol, winningSymbol, winningSymbol];
    }

    // If dealer control sets win rate, use that logic
    if (dealerControl && dealerControl.controlType === 'win_rate') {
        const winRate = Number(dealerControl.winRate) / 100;
        if (Math.random() < winRate) {
            const winningSymbol = Object.keys(SYMBOL_PAYOUTS)[Math.floor(Math.random() * Object.keys(SYMBOL_PAYOUTS).length)];
            return [winningSymbol, winningSymbol, winningSymbol];
        }
    }

    // Normal random spin
    return Array.from({ length: 3 }, () => SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]);
}

export function calculatePayout(symbols: string[], betAmount: number): { result: 'win' | 'lose', payout: number } {
    // Check if all symbols are the same
    if (symbols[0] === symbols[1] && symbols[1] === symbols[2]) {
        const symbol = symbols[0];
        const multiplier = SYMBOL_PAYOUTS[symbol] || 2;
        return {
            result: 'win',
            payout: betAmount * multiplier
        };
    }

    return {
        result: 'lose',
        payout: 0
    };
}