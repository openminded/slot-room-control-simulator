import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-middleware";
import { getRoomWithMembers } from "@/lib/db-utils";

// GET /api/game/rooms/[roomId] - Get room details and members
export async function GET(
    request: NextRequest,
    { params }: { params: { roomId: string } }
) {
    try {
        const user = await requireAuth(request);
        const { roomId } = params;

        const room = await getRoomWithMembers(roomId);

        // Get user details for each member
        const { db } = await import("@/db");
        const { user: userTable } = await import("@/db/schema/auth");
        const { eq } = await import("drizzle-orm");

        const membersWithUsers = await Promise.all(
            room.members.map(async (member) => {
                const [userData] = await db
                    .select()
                    .from(userTable)
                    .where(eq(userTable.id, member.userId));

                return {
                    ...member,
                    user: userData ? {
                        id: userData.id,
                        name: userData.name,
                        email: userData.email,
                        image: userData.image,
                    } : null,
                };
            })
        );

        return NextResponse.json({
            success: true,
            data: {
                ...room,
                members: membersWithUsers,
            },
        });
    } catch (error) {
        console.error("Error fetching room:", error);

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

        return NextResponse.json(
            { success: false, error: "Failed to fetch room" },
            { status: 500 }
        );
    }
}