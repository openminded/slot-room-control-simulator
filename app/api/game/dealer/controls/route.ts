import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-middleware";
import {
    getUserRoom,
    setDealerControl,
    getActiveDealerControls,
    logAuditAction
} from "@/lib/db-utils";
import { z } from "zod";

const setControlSchema = z.object({
    targetUserId: z.string().optional(),
    guaranteedWins: z.number().min(0).max(100).optional(),
    totalSpins: z.number().min(1).max(1000).optional(),
    controlType: z.enum(['guaranteed_wins', 'win_rate']),
    winRate: z.number().min(0).max(100).optional(),
    expiresAt: z.string().datetime().optional(),
});

// POST /api/game/dealer/controls - Set dealer controls
export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const body = await request.json();
        const validatedData = setControlSchema.parse(body);

        // Get user's current room
        const userRoom = await getUserRoom(user.id);
        if (!userRoom) {
            return NextResponse.json(
                { success: false, error: "You must be in a room to set controls" },
                { status: 400 }
            );
        }

        // Check if user is a dealer
        if (userRoom.role !== 'dealer') {
            return NextResponse.json(
                { success: false, error: "Only dealers can set controls" },
                { status: 403 }
            );
        }

        // Validate control data based on type
        if (validatedData.controlType === 'guaranteed_wins') {
            if (!validatedData.targetUserId) {
                return NextResponse.json(
                    { success: false, error: "Target user ID is required for guaranteed wins" },
                    { status: 400 }
                );
            }
            if (!validatedData.guaranteedWins || !validatedData.totalSpins) {
                return NextResponse.json(
                    { success: false, error: "Guaranteed wins and total spins are required" },
                    { status: 400 }
                );
            }
        } else if (validatedData.controlType === 'win_rate') {
            if (!validatedData.targetUserId) {
                return NextResponse.json(
                    { success: false, error: "Target user ID is required for win rate control" },
                    { status: 400 }
                );
            }
            if (!validatedData.winRate) {
                return NextResponse.json(
                    { success: false, error: "Win rate is required for win rate control" },
                    { status: 400 }
                );
            }
        }

        // Set dealer control
        const control = await setDealerControl({
            roomId: userRoom.roomId,
            dealerId: user.id,
            targetUserId: validatedData.targetUserId,
            guaranteedWins: validatedData.guaranteedWins || 0,
            totalSpins: validatedData.totalSpins || 0,
            spinsRemaining: validatedData.totalSpins || 0,
            controlType: validatedData.controlType,
            winRate: validatedData.winRate?.toString() || "0.00",
            isActive: true,
            expiresAt: validatedData.expiresAt ? new Date(validatedData.expiresAt) : null,
        });

        return NextResponse.json({
            success: true,
            data: control,
            message: "Dealer control set successfully",
        });
    } catch (error) {
        console.error("Error setting dealer control:", error);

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
            { success: false, error: "Failed to set dealer control" },
            { status: 500 }
        );
    }
}

// GET /api/game/dealer/controls - Get active dealer controls for current room
export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request);

        // Get user's current room
        const userRoom = await getUserRoom(user.id);
        if (!userRoom) {
            return NextResponse.json(
                { success: false, error: "You must be in a room to view controls" },
                { status: 400 }
            );
        }

        // Only dealers can view all controls, players can only view controls that affect them
        const controls = await getActiveDealerControls(userRoom.roomId);

        // Filter controls based on user role
        let filteredControls = controls;
        if (userRoom.role !== 'dealer') {
            // Players can only see controls that target them
            filteredControls = controls.filter(control => control.targetUserId === user.id);
            // Remove sensitive information for players
            filteredControls = filteredControls.map(control => ({
                ...control,
                isActive: control.isActive && control.spinsRemaining > 0,
                // Hide exact numbers from players
                guaranteedWins: undefined,
                totalSpins: undefined,
                spinsRemaining: undefined,
                winRate: undefined,
            }));
        }

        return NextResponse.json({
            success: true,
            data: filteredControls,
        });
    } catch (error) {
        console.error("Error fetching dealer controls:", error);

        if (error instanceof Error && error.message === "Authentication required") {
            return NextResponse.json(
                { success: false, error: "Authentication required" },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { success: false, error: "Failed to fetch dealer controls" },
            { status: 500 }
        );
    }
}