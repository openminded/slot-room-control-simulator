"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SlotMachine } from "@/components/slot-machine";
import { PlayerList } from "@/components/player-list";
import { DealerPanel } from "@/components/dealer-panel";
import { ArrowLeft, Users, Coins, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useSocket } from "@/hooks/use-socket";

interface Room {
    id: string;
    name: string;
    maxPlayers: number;
    status: 'active' | 'inactive' | 'closed';
    createdBy: string;
    createdAt: string;
    updatedAt: string;
    members: Array<{
        id: string;
        userId: string;
        role: 'player' | 'dealer';
        user: {
            id: string;
            name: string;
            email: string;
            image?: string | null;
        };
    }>;
}

interface Player {
    id: string;
    userId: string;
    role: 'player' | 'dealer';
    balance: string;
    totalWins: number;
    totalLosses: number;
    totalBet: string;
    totalWon: string;
    user: {
        id: string;
        name: string;
        email: string;
        image?: string | null;
    };
}

export default function GameRoomPage() {
    const params = useParams();
    const router = useRouter();
    const roomId = params.roomId as string;

    const [room, setRoom] = useState<Room | null>(null);
    const [userBalance, setUserBalance] = useState<string>("1000.00");
    const [userRole, setUserRole] = useState<'player' | 'dealer' | null>(null);
    const [players, setPlayers] = useState<Player[]>([]);
    const [loading, setLoading] = useState(true);
    const [leaving, setLeaving] = useState(false);

    // Socket connection for real-time updates
    const { isConnected, connect, disconnect, joinRoom, leaveRoom, onBalanceUpdated, onRoomUpdate } = useSocket({
        autoConnect: false,
    });

    const fetchRoomData = async () => {
        try {
            const response = await fetch(`/api/game/rooms/${roomId}`);
            const result = await response.json();

            if (result.success) {
                setRoom(result.data);

                // Find current user's role and balance
                const authResponse = await fetch('/api/auth/session');
                const authResult = await authResponse.json();

                if (authResult.user) {
                    const currentUser = result.data.members.find(
                        (member: any) => member.userId === authResult.user.id
                    );

                    if (currentUser) {
                        setUserRole(currentUser.role);
                    }
                }
            } else {
                toast.error(result.error || "Failed to load room");
                router.push('/dashboard');
            }
        } catch (error) {
            console.error("Error fetching room data:", error);
            toast.error("Failed to load room");
            router.push('/dashboard');
        }
    };

    const fetchPlayers = async () => {
        try {
            const response = await fetch('/api/game/players');
            const result = await response.json();

            if (result.success) {
                setPlayers(result.data);

                // Find current user's balance
                const authResponse = await fetch('/api/auth/session');
                const authResult = await authResponse.json();

                if (authResult.user) {
                    const currentPlayer = result.data.find(
                        (player: any) => player.userId === authResult.user.id
                    );
                    if (currentPlayer) {
                        setUserBalance(currentPlayer.balance);
                    }
                }
            }
        } catch (error) {
            console.error("Error fetching players:", error);
        }
    };

    const handleLeaveRoom = async () => {
        setLeaving(true);
        try {
            await fetch(`/api/game/rooms/${roomId}/leave`, {
                method: 'DELETE',
            });

            if (isConnected) {
                await leaveRoom();
            }

            toast.success("Left the room successfully");
            router.push('/dashboard');
        } catch (error) {
            console.error("Error leaving room:", error);
            toast.error("Failed to leave room");
        } finally {
            setLeaving(false);
        }
    };

    const handleBalanceUpdate = (newBalance: string, result: 'win' | 'lose', payout: number) => {
        setUserBalance(newBalance);

        // Broadcast balance update via socket if connected
        if (isConnected) {
            // Get current user info
            fetch('/api/auth/session').then(res => res.json()).then(authResult => {
                if (authResult.user) {
                    // Find current user ID
                    if (room) {
                        const currentUser = room.members.find(
                            member => member.userId === authResult.user.id
                        );
                        if (currentUser) {
                            // This would typically be handled by the server
                            // but we can emit the event for demo purposes
                        }
                    }
                }
            });
        }
    };

    // Initialize room data and socket connection
    useEffect(() => {
        fetchRoomData();
        fetchPlayers();

        // Set up socket connection and join room
        const setupSocket = async () => {
            try {
                // Get current session token
                const authResponse = await fetch('/api/auth/session');
                const authResult = await authResponse.json();

                if (authResult.session?.token) {
                    await connect(authResult.session.token);
                    await joinRoom(roomId);
                }
            } catch (error) {
                console.error("Error setting up socket:", error);
            }
        };

        setupSocket();

        // Set up polling for player updates
        const playerInterval = setInterval(fetchPlayers, 5000);

        return () => {
            if (isConnected) {
                leaveRoom();
            }
            disconnect();
            clearInterval(playerInterval);
        };
    }, [roomId, connect, disconnect, joinRoom, leaveRoom]);

    // Set up real-time event listeners
    useEffect(() => {
        if (!isConnected) return;

        // Listen for balance updates
        onBalanceUpdated((data) => {
            const authResponse = fetch('/api/auth/session');
            authResponse.then(res => res.json()).then(authResult => {
                if (authResult.user && data.data.userId === authResult.user.id) {
                    setUserBalance(data.data.newBalance);
                }
            });
        });

        // Listen for room updates
        onRoomUpdate(() => {
            fetchRoomData();
            fetchPlayers();
        });
    }, [isConnected, onBalanceUpdated, onRoomUpdate]);

    if (loading) {
        return (
            <div className="container mx-auto py-6">
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                        <p className="text-muted-foreground">Loading room...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!room) {
        return (
            <div className="container mx-auto py-6">
                <div className="text-center">
                    <h2 className="text-2xl font-bold mb-4">Room Not Found</h2>
                    <Button onClick={() => router.push('/dashboard')}>
                        Back to Dashboard
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 space-y-6">
            {/* Room Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push('/dashboard')}
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Lobby
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">{room.name}</h1>
                        <p className="text-muted-foreground">
                            {room.members.length} / {room.maxPlayers} players
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Badge variant={isConnected ? 'default' : 'secondary'}>
                            {isConnected ? 'Connected' : 'Offline'}
                        </Badge>
                    </div>
                    <Button
                        variant="outline"
                        onClick={handleLeaveRoom}
                        disabled={leaving}
                    >
                        <LogOut className="h-4 w-4 mr-2" />
                        {leaving ? "Leaving..." : "Leave Room"}
                    </Button>
                </div>
            </div>

            {/* User Info Bar */}
            <Card>
                <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Badge variant="outline" className="capitalize">
                                {userRole === 'dealer' ? (
                                    <>
                                        <Users className="h-3 w-3 mr-1" />
                                        Dealer
                                    </>
                                ) : (
                                    <>
                                        <Coins className="h-3 w-3 mr-1" />
                                        Player
                                    </>
                                )}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                                Joined {new Date(room.createdAt).toLocaleDateString()}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Coins className="h-5 w-5 text-yellow-600" />
                            <span className="text-lg font-semibold">{parseFloat(userBalance).toFixed(2)} coins</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Main Game Area */}
            <div className="grid gap-6">
                {userRole === 'player' ? (
                    <div className="grid lg:grid-cols-3 gap-6">
                        {/* Slot Machine */}
                        <div className="lg:col-span-2">
                            <SlotMachine
                                balance={userBalance}
                                onBalanceUpdate={handleBalanceUpdate}
                            />
                        </div>

                        {/* Player List */}
                        <div className="lg:col-span-1">
                            <PlayerList roomId={roomId} realTimeUpdates={isConnected} />
                        </div>
                    </div>
                ) : (
                    <div className="grid lg:grid-cols-2 gap-6">
                        {/* Dealer Panel */}
                        <div>
                            <DealerPanel
                                roomId={roomId}
                                players={players}
                                onControlUpdated={() => {
                                    fetchPlayers();
                                    fetchRoomData();
                                }}
                            />
                        </div>

                        {/* Player List */}
                        <div>
                            <PlayerList roomId={roomId} realTimeUpdates={isConnected} />
                        </div>
                    </div>
                )}
            </div>

            {/* Room Info */}
            <Card>
                <CardHeader>
                    <CardTitle>Room Information</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center">
                            <div className="text-2xl font-bold">{room.name}</div>
                            <div className="text-sm text-muted-foreground">Room Name</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold">{room.members.length}</div>
                            <div className="text-sm text-muted-foreground">Current Players</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold">{room.maxPlayers}</div>
                            <div className="text-sm text-muted-foreground">Max Players</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold capitalize">{room.status}</div>
                            <div className="text-sm text-muted-foreground">Status</div>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}