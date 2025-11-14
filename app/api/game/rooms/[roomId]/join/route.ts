import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-middleware";
import { joinRoom } from "@/lib/db-utils";
import { z } from "zod";

const joinRoomSchema = z.object({
    role: z.enum(['player', 'dealer']).optional().default('player'),
});

// POST /api/game/rooms/[roomId]/join - Join a room
export async function POST(
    request: NextRequest,
    { params }: { params: { roomId: string } }
) {
    try {
        const user = await requireAuth(request);
        const { roomId } = params;

        const body = await request.json();
        const validatedData = joinRoomSchema.parse(body);

        const member = await joinRoom(roomId, user.id, validatedData.role);

        return NextResponse.json({
            success: true,
            data: member,
            message: `Successfully joined the room as ${validatedData.role}`,
        });
    } catch (error) {
        console.error("Error joining room:", error);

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

        if (error instanceof Error && error.message === "Room not found") {
            return NextResponse.json(
                { success: false, error: "Room not found" },
                { status: 404 }
            );
        }

        if (error instanceof Error && error.message === "Room is full") {
            return NextResponse.json(
                { success: false, error: "Room is full" },
                { status: 409 }
            );
        }

        if (error instanceof Error && error.message === "User is already in this room") {
            return NextResponse.json(
                { success: false, error: "You are already in this room" },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { success: false, error: "Failed to join room" },
            { status: 500 }
        );
    }
}