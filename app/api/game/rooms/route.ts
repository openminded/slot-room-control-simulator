import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-middleware";
import { createRoom, getRooms } from "@/lib/db-utils";
import { z } from "zod";

const createRoomSchema = z.object({
    name: z.string().min(1).max(50),
    maxPlayers: z.number().min(2).max(10).optional(),
});

// GET /api/game/rooms - List available rooms
export async function GET(request: NextRequest) {
    try {
        const rooms = await getRooms();

        // Get member count for each room
        const roomsWithCounts = await Promise.all(
            rooms.map(async (room) => {
                const { db } = await import("@/db");
                const { roomMembers, count } = await import("@/db/schema");
                const { eq } = await import("drizzle-orm");

                const [memberCount] = await db
                    .select({ count: count() })
                    .from(roomMembers)
                    .where(eq(roomMembers.roomId, room.id));

                return {
                    ...room,
                    currentPlayers: memberCount.count,
                };
            })
        );

        return NextResponse.json({
            success: true,
            data: roomsWithCounts,
        });
    } catch (error) {
        console.error("Error fetching rooms:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch rooms" },
            { status: 500 }
        );
    }
}

// POST /api/game/rooms - Create a new room
export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request);

        const body = await request.json();
        const validatedData = createRoomSchema.parse(body);

        const room = await createRoom({
            name: validatedData.name,
            maxPlayers: validatedData.maxPlayers || 10,
            status: 'active',
            createdBy: user.id,
        });

        return NextResponse.json({
            success: true,
            data: room,
        });
    } catch (error) {
        console.error("Error creating room:", error);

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
            { success: false, error: "Failed to create room" },
            { status: 500 }
        );
    }
}