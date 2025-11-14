import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { auth } from "@/lib/auth";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

// Create the Next.js app
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Create HTTP server
const server = createServer(async (req, res) => {
    try {
        const parsedUrl = parse(req.url!, true);
        await handle(req, res, parsedUrl);
    } catch (err) {
        console.error("Error occurred handling", req.url, err);
        res.statusCode = 500;
        res.end("internal server error");
    }
});

// Create Socket.IO server
const io = new SocketIOServer(server, {
    cors: {
        origin: dev ? "http://localhost:3000" : process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
        methods: ["GET", "POST"],
        credentials: true,
    },
    transports: ["websocket", "polling"],
});

// Socket.IO authentication middleware
io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return next(new Error("Authentication token missing"));
        }

        // Verify the token using Better Auth
        const session = await auth.api.getSession({
            headers: new Headers({
                'authorization': `Bearer ${token}`
            })
        });

        if (!session?.user) {
            return next(new Error("Invalid authentication token"));
        }

        socket.data.user = session.user;
        next();
    } catch (error) {
        console.error("Socket authentication error:", error);
        next(new Error("Authentication failed"));
    }
});

// Socket.IO connection handling
io.on("connection", (socket) => {
    const user = socket.data.user;
    console.log(`User ${user.name} (${user.id}) connected via WebSocket`);

    // Store user's current room
    socket.data.currentRoom = null;

    // Join a room
    socket.on("join_room", async (data: { roomId: string }, callback) => {
        try {
            const { roomId } = data;

            // Validate that user is actually in this room
            const { getUserRoom } = await import("@/lib/db-utils");
            const userRoom = await getUserRoom(user.id);

            if (!userRoom || userRoom.roomId !== roomId) {
                callback?.({ success: false, error: "You are not in this room" });
                return;
            }

            // Leave previous room if any
            if (socket.data.currentRoom) {
                socket.leave(socket.data.currentRoom);
            }

            // Join new room
            socket.join(roomId);
            socket.data.currentRoom = roomId;

            // Get room members to broadcast
            const { getRoomMembers, getRoomWithMembers } = await import("@/lib/db-utils");
            const room = await getRoomWithMembers(roomId);

            // Broadcast updated member list to room
            io.to(roomId).emit("room_updated", {
                type: "member_joined",
                data: {
                    room,
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                    },
                },
            });

            callback?.({ success: true, message: "Joined room successfully" });
        } catch (error) {
            console.error("Error joining room:", error);
            callback?.({ success: false, error: "Failed to join room" });
        }
    });

    // Leave a room
    socket.on("leave_room", async (callback) => {
        try {
            const roomId = socket.data.currentRoom;
            if (!roomId) {
                callback?.({ success: false, error: "Not in any room" });
                return;
            }

            socket.leave(roomId);
            socket.data.currentRoom = null;

            // Broadcast member left
            io.to(roomId).emit("room_updated", {
                type: "member_left",
                data: {
                    user: {
                        id: user.id,
                        name: user.name,
                    },
                },
            });

            callback?.({ success: true, message: "Left room successfully" });
        } catch (error) {
            console.error("Error leaving room:", error);
            callback?.({ success: false, error: "Failed to leave room" });
        }
    });

    // Handle spin request (real-time updates)
    socket.on("spin_request", async (data: { betAmount: number }, callback) => {
        try {
            const roomId = socket.data.currentRoom;
            if (!roomId) {
                callback?.({ success: false, error: "Not in any room" });
                return;
            }

            // This would typically be handled by the API
            // But we can use this for real-time notifications
            io.to(roomId).emit("spin_notification", {
                type: "spin_started",
                data: {
                    userId: user.id,
                    userName: user.name,
                    betAmount: data.betAmount,
                    timestamp: new Date().toISOString(),
                },
            });

            callback?.({ success: true, message: "Spin notification sent" });
        } catch (error) {
            console.error("Error handling spin request:", error);
            callback?.({ success: false, error: "Failed to process spin request" });
        }
    });

    // Handle dealer control updates
    socket.on("dealer_control_update", async (data: {
        targetUserId?: string;
        controlType: 'guaranteed_wins' | 'win_rate';
        guaranteedWins?: number;
        totalSpins?: number;
        winRate?: number;
    }, callback) => {
        try {
            const roomId = socket.data.currentRoom;
            if (!roomId) {
                callback?.({ success: false, error: "Not in any room" });
                return;
            }

            // Validate dealer role
            const { getUserRoom } = await import("@/lib/db-utils");
            const userRoom = await getUserRoom(user.id);

            if (!userRoom || userRoom.role !== 'dealer') {
                callback?.({ success: false, error: "Only dealers can update controls" });
                return;
            }

            // Broadcast dealer control update (without sensitive details)
            io.to(roomId).emit("dealer_control_updated", {
                type: "control_changed",
                data: {
                    dealerId: user.id,
                    dealerName: user.name,
                    targetUserId: data.targetUserId,
                    controlType: data.controlType,
                    timestamp: new Date().toISOString(),
                },
            });

            callback?.({ success: true, message: "Dealer control update broadcasted" });
        } catch (error) {
            console.error("Error updating dealer control:", error);
            callback?.({ success: false, error: "Failed to update dealer control" });
        }
    });

    // Handle balance updates
    socket.on("balance_update", (data: {
        userId: string;
        newBalance: string;
        change: number;
        result: 'win' | 'lose';
    }) => {
        try {
            const roomId = socket.data.currentRoom;
            if (!roomId) return;

            // Broadcast balance update to room
            io.to(roomId).emit("balance_updated", {
                type: "player_balance_changed",
                data: {
                    userId: data.userId,
                    newBalance: data.newBalance,
                    change: data.change,
                    result: data.result,
                    timestamp: new Date().toISOString(),
                },
            });
        } catch (error) {
            console.error("Error broadcasting balance update:", error);
        }
    });

    // Handle disconnection
    socket.on("disconnect", (reason) => {
        console.log(`User ${user.name} (${user.id}) disconnected: ${reason}`);

        const roomId = socket.data.currentRoom;
        if (roomId) {
            // Broadcast that user left
            io.to(roomId).emit("room_updated", {
                type: "member_disconnected",
                data: {
                    user: {
                        id: user.id,
                        name: user.name,
                    },
                    reason,
                },
            });
        }
    });

    // Error handling
    socket.on("error", (error) => {
        console.error(`Socket error for user ${user.name}:`, error);
    });
});

// Start the server
app.prepare().then(() => {
    server.listen(port, hostname, () => {
        console.log(`> Ready on http://${hostname}:${port}`);
        console.log(`> Socket.IO server running on port ${port}`);
    });
});

// Graceful shutdown
process.on("SIGTERM", () => {
    console.log("SIGTERM received, shutting down gracefully");
    server.close(() => {
        console.log("Process terminated");
    });
});

process.on("SIGINT", () => {
    console.log("SIGINT received, shutting down gracefully");
    server.close(() => {
        console.log("Process terminated");
    });
});