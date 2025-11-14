import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-middleware";
import {
    getUserRoom,
    createGameSession,
    updatePlayerBalance,
    getPlayerBalance,
    generateSlotSymbols,
    calculatePayout,
    getDealerControlsForPlayer,
    updateDealerControlSpins,
    logAuditAction
} from "@/lib/db-utils";
import { z } from "zod";

const spinSchema = z.object({
    betAmount: z.number().min(1).max(1000),
});

// POST /api/game/spin - Place a slot spin
export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const body = await request.json();
        const { betAmount } = spinSchema.parse(body);

        // Get user's current room
        const userRoom = await getUserRoom(user.id);
        if (!userRoom) {
            return NextResponse.json(
                { success: false, error: "You must be in a room to play" },
                { status: 400 }
            );
        }

        // Check if user is a dealer (dealers can't play)
        if (userRoom.role === 'dealer') {
            return NextResponse.json(
                { success: false, error: "Dealers cannot play the slot machine" },
                { status: 403 }
            );
        }

        // Get player's current balance
        const currentBalance = await getPlayerBalance(userRoom.roomId, user.id);
        if (!currentBalance) {
            return NextResponse.json(
                { success: false, error: "Player balance not found" },
                { status: 404 }
            );
        }

        // Check if player has enough balance
        if (Number(currentBalance.balance) < betAmount) {
            return NextResponse.json(
                { success: false, error: "Insufficient balance" },
                { status: 400 }
            );
        }

        // Get active dealer controls for this player
        const dealerControls = await getDealerControlsForPlayer(userRoom.roomId, user.id);
        const activeControl = dealerControls.length > 0 ? dealerControls[0] : undefined;

        // Generate slot symbols (considering dealer controls)
        const symbols = generateSlotSymbols(activeControl);
        const { result, payout } = calculatePayout(symbols, betAmount);

        // Calculate balance change
        const balanceChange = result === 'win' ? payout : -betAmount;

        // Update player balance
        await updatePlayerBalance(userRoom.roomId, user.id, balanceChange, result === 'win');

        // Create game session record
        await createGameSession({
            roomId: userRoom.roomId,
            userId: user.id,
            amountBet: betAmount.toString(),
            result,
            payout: payout.toString(),
            symbols: JSON.stringify(symbols),
            wasControlled: !!activeControl,
        });

        // Update dealer control spins if this was a controlled spin
        if (activeControl) {
            await updateDealerControlSpins(activeControl.id);
        }

        // Get updated balance
        const updatedBalance = await getPlayerBalance(userRoom.roomId, user.id);

        // Log audit action
        await logAuditAction(userRoom.roomId, user.id, 'SPIN', {
            betAmount,
            result,
            payout,
            symbols,
            wasControlled: !!activeControl,
            newBalance: updatedBalance?.balance.toString(),
        });

        return NextResponse.json({
            success: true,
            data: {
                symbols,
                result,
                payout,
                balanceChange,
                newBalance: updatedBalance?.balance.toString() || "0",
                wasControlled: !!activeControl,
            },
        });
    } catch (error) {
        console.error("Error processing spin:", error);

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { success: false, error: "Invalid input", details: error.errors },
                { status: 400 }
            );
        }

        if (error instanceof Error && error.message === "Authentication required") {
            return NextResponse.json(
                { success: false, error: "Authentication required" },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { success: false, error: "Failed to process spin" },
            { status: 500 }
        );
    }
}

// GET /api/game/spin - Get player's game history
export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '50');

        // Get user's current room
        const userRoom = await getUserRoom(user.id);
        if (!userRoom) {
            return NextResponse.json(
                { success: false, error: "You must be in a room to view game history" },
                { status: 400 }
            );
        }

        // Get player's game history
        const { getPlayerGameHistory } = await import("@/lib/db-utils");
        const history = await getPlayerGameHistory(userRoom.roomId, user.id, limit);

        return NextResponse.json({
            success: true,
            data: history,
        });
    } catch (error) {
        console.error("Error fetching game history:", error);

        if (error instanceof Error && error.message === "Authentication required") {
            return NextResponse.json(
                { success: false, error: "Authentication required" },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { success: false, error: "Failed to fetch game history" },
            { status: 500 }
        );
    }
}