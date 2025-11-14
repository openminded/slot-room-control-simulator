"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Plus } from "lucide-react";
import { toast } from "sonner";

interface CreateRoomModalProps {
    children?: React.ReactNode;
    onRoomCreated?: (roomId: string) => void;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

export function CreateRoomModal({
    children,
    onRoomCreated,
    open,
    onOpenChange
}: CreateRoomModalProps) {
    const [roomName, setRoomName] = useState("");
    const [maxPlayers, setMaxPlayers] = useState([10]);
    const [isCreating, setIsCreating] = useState(false);
    const [internalOpen, setInternalOpen] = useState(false);

    const isOpen = open !== undefined ? open : internalOpen;
    const setIsOpen = onOpenChange || setInternalOpen;

    const handleCreateRoom = async () => {
        if (!roomName.trim()) {
            toast.error("Please enter a room name");
            return;
        }

        setIsCreating(true);
        try {
            const response = await fetch('/api/game/rooms', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: roomName.trim(),
                    maxPlayers: maxPlayers[0],
                }),
            });

            const result = await response.json();

            if (result.success) {
                toast.success("Room created successfully!");
                setRoomName("");
                setMaxPlayers([10]);
                setIsOpen(false);

                if (onRoomCreated) {
                    onRoomCreated(result.data.id);
                }
            } else {
                toast.error(result.error || "Failed to create room");
            }
        } catch (error) {
            console.error("Error creating room:", error);
            toast.error("Failed to create room");
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            {children && (
                <DialogTrigger asChild>
                    {children}
                </DialogTrigger>
            )}
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create New Room</DialogTitle>
                    <DialogDescription>
                        Create a new game room where players can join and play the slot machine.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="roomName">Room Name</Label>
                        <Input
                            id="roomName"
                            placeholder="Enter room name..."
                            value={roomName}
                            onChange={(e) => setRoomName(e.target.value)}
                            maxLength={50}
                        />
                        <p className="text-xs text-muted-foreground">
                            {roomName.length}/50 characters
                        </p>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="maxPlayers">Maximum Players: {maxPlayers[0]}</Label>
                        <Slider
                            id="maxPlayers"
                            min={2}
                            max={10}
                            step={1}
                            value={maxPlayers}
                            onValueChange={setMaxPlayers}
                            className="w-full"
                        />
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>2</span>
                            <span>10</span>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => setIsOpen(false)}
                        disabled={isCreating}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleCreateRoom}
                        disabled={!roomName.trim() || isCreating}
                    >
                        {isCreating ? (
                            "Creating..."
                        ) : (
                            <>
                                <Plus className="h-4 w-4 mr-2" />
                                Create Room
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// For use with custom trigger button
export function CreateRoomButton({ onRoomCreated }: { onRoomCreated?: (roomId: string) => void }) {
    return (
        <CreateRoomModal onRoomCreated={onRoomCreated}>
            <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Room
            </Button>
        </CreateRoomModal>
    );
}