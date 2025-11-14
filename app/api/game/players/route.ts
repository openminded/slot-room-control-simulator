import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-middleware";
import { getUserRoom, getRoomMembers, getPlayerBalance } from "@/lib/db-utils";

// GET /api/game/players - Get players in current room with their balances
export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request);

        // Get user's current room
        const userRoom = await getUserRoom(user.id);
        if (!userRoom) {
            return NextResponse.json(
                { success: false, error: "You must be in a room to view players" },
                { status: 400 }
            );
        }

        // Get all room members
        const members = await getRoomMembers(userRoom.roomId);

        // Get user details and balances for each member
        const { db } = await import("@/db");
        const { user: userTable } = await import("@/db/schema/auth");
        const { eq } = await import("drizzle-orm");

        const playersWithDetails = await Promise.all(
            members.map(async (member) => {
                const [userData] = await db
                    .select({
                        id: userTable.id,
                        name: userTable.name,
                        email: userTable.email,
                        image: userTable.image,
                    })
                    .from(userTable)
                    .where(eq(userTable.id, member.userId));

                const balance = await getPlayerBalance(userRoom.roomId, member.userId);

                return {
                    id: member.id,
                    userId: member.userId,
                    role: member.role,
                    joinedAt: member.joinedAt,
                    isActive: member.isActive,
                    user: userData || {
                        id: member.userId,
                        name: "Unknown User",
                        email: "",
                        image: null,
                    },
                    balance: balance?.balance.toString() || "0",
                    totalWins: balance?.totalWins || 0,
                    totalLosses: balance?.totalLosses || 0,
                    totalBet: balance?.totalBet.toString() || "0",
                    totalWon: balance?.totalWon.toString() || "0",
                };
            })
        );

        return NextResponse.json({
            success: true,
            data: playersWithDetails,
        });
    } catch (error) {
        console.error("Error fetching players:", error);

        if (error instanceof Error && error.message === "Authentication required") {
            return NextResponse.json(
                { success: false, error: "Authentication required" },
                { status: 401 }
            );
        }

        return NextResponse.json(
            { success: false, error: "Failed to fetch players" },
            { status: 500 }
        );
    }
}