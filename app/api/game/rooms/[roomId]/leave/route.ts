import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-middleware";
import { leaveRoom } from "@/lib/db-utils";

// DELETE /api/game/rooms/[roomId]/leave - Leave a room
export async function DELETE(
    request: NextRequest,
    { params }: { params: { roomId: string } }
) {
    try {
        const user = await requireAuth(request);
        const { roomId } = params;

        await leaveRoom(roomId, user.id);

        return NextResponse.json({
            success: true,
            message: "Successfully left the room",
        });
    } catch (error) {
        console.error("Error leaving room:", error);

        if (error instanceof Error && error.message === "Authentication required") {
            return NextResponse.json(
                { success: false, error: "Authentication required" },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { success: false, error: "Failed to leave room" },
            { status: 500 }
        );
    }
}