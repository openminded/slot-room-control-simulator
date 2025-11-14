"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Crown, Play } from "lucide-react";
import { toast } from "sonner";

interface Room {
    id: string;
    name: string;
    maxPlayers: number;
    status: 'active' | 'inactive' | 'closed';
    createdBy: string;
    createdAt: string;
    updatedAt: string;
    currentPlayers: number;
}

interface RoomListProps {
    onJoinRoom: (roomId: string) => void;
    onCreateRoom: () => void;
}

export function RoomList({ onJoinRoom, onCreateRoom }: RoomListProps) {
    const [rooms, setRooms] = useState<Room[]>([]);
    const [loading, setLoading] = useState(true);
    const [joiningRoomId, setJoiningRoomId] = useState<string | null>(null);

    const fetchRooms = async () => {
        try {
            const response = await fetch('/api/game/rooms');
            const result = await response.json();

            if (result.success) {
                setRooms(result.data);
            } else {
                toast.error("Failed to fetch rooms");
            }
        } catch (error) {
            console.error("Error fetching rooms:", error);
            toast.error("Failed to fetch rooms");
        } finally {
            setLoading(false);
        }
    };

    const handleJoinRoom = async (roomId: string) => {
        setJoiningRoomId(roomId);
        try {
            const response = await fetch(`/api/game/rooms/${roomId}/join`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    role: 'player',
                }),
            });

            const result = await response.json();

            if (result.success) {
                toast.success(result.message);
                onJoinRoom(roomId);
            } else {
                toast.error(result.error);
            }
        } catch (error) {
            console.error("Error joining room:", error);
            toast.error("Failed to join room");
        } finally {
            setJoiningRoomId(null);
        }
    };

    useEffect(() => {
        fetchRooms();
        // Poll for updates every 10 seconds
        const interval = setInterval(fetchRooms, 10000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-8">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                    <p className="text-muted-foreground">Loading rooms...</p>
                </div>
            </div>
        );
    }

    if (rooms.length === 0) {
        return (
            <div className="text-center py-8">
                <div className="text-muted-foreground mb-4">
                    <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No rooms available</p>
                </div>
                <Button onClick={onCreateRoom} className="w-full">
                    Create First Room
                </Button>
            </div>
        );
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => {
                const isFull = room.currentPlayers >= room.maxPlayers;
                const isInactive = room.status !== 'active';

                return (
                    <Card key={room.id} className="relative">
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-lg">{room.name}</CardTitle>
                                <Badge variant={room.status === 'active' ? 'default' : 'secondary'}>
                                    {room.status}
                                </Badge>
                            </div>
                            <CardDescription>
                                Room created {new Date(room.createdAt).toLocaleDateString()}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-2 mb-4">
                                <Users className="h-4 w-4" />
                                <span className="text-sm">
                                    {room.currentPlayers}/{room.maxPlayers} players
                                </span>
                                {room.currentPlayers > 0 && (
                                    <Badge variant="outline" className="ml-auto">
                                        Active
                                    </Badge>
                                )}
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Crown className="h-4 w-4" />
                                <span>Dealer controlled</span>
                            </div>
                        </CardContent>
                        <CardFooter>
                            <Button
                                className="w-full"
                                onClick={() => handleJoinRoom(room.id)}
                                disabled={isFull || isInactive || joiningRoomId === room.id}
                            >
                                {joiningRoomId === room.id ? (
                                    "Joining..."
                                ) : isFull ? (
                                    "Room Full"
                                ) : isInactive ? (
                                    "Room Inactive"
                                ) : (
                                    <>
                                        <Play className="h-4 w-4 mr-2" />
                                        Join Room
                                    </>
                                )}
                            </Button>
                        </CardFooter>
                    </Card>
                );
            })}
            <Card className="border-dashed">
                <CardContent className="flex items-center justify-center h-full min-h-[200px]">
                    <div className="text-center">
                        <Users className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-muted-foreground mb-4">Create a new room</p>
                        <Button onClick={onCreateRoom} variant="outline">
                            Create Room
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}