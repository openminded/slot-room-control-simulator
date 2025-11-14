"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RoomList } from "@/components/room-list";
import { CreateRoomModal } from "@/components/create-room-modal";
import { Button } from "@/components/ui/button";
import { Users, Plus, Gamepad2 } from "lucide-react";

export default function Page() {
  const router = useRouter();
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const handleJoinRoom = (roomId: string) => {
    router.push(`/game/${roomId}`);
  };

  const handleRoomCreated = (roomId: string) => {
    // Auto-join as dealer when creating a room
    router.push(`/game/${roomId}`);
  };

  return (
    <div className="@container/main flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 py-4 md:py-6 px-4 lg:px-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Game Lobby</h1>
            <p className="text-muted-foreground">
                Join a room or create your own to start playing the multiplayer slot simulator
            </p>
          </div>
          <CreateRoomModal
            open={createModalOpen}
            onOpenChange={setCreateModalOpen}
            onRoomCreated={handleRoomCreated}
          >
            <Button size="lg">
                <Plus className="h-4 w-4 mr-2" />
                Create Room
            </Button>
          </CreateRoomModal>
        </div>
      </div>

      {/* Welcome Card */}
      <div className="px-4 lg:px-6">
        <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-200">
          <CardContent className="py-6">
            <div className="flex items-center gap-4">
                <div className="p-3 rounded-lg bg-primary/10">
                    <Gamepad2 className="h-8 w-8 text-primary" />
                </div>
                <div className="flex-1">
                    <h2 className="text-xl font-semibold">Welcome to Multiplayer Slot Simulator</h2>
                    <p className="text-muted-foreground mt-1">
                        Experience a unique slot machine game with dealer controls. Join existing rooms or create your own room where you can control the game outcomes as a dealer.
                    </p>
                </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Room List */}
      <div className="flex-1 px-4 lg:px-6">
        <div className="mb-4">
            <h2 className="text-2xl font-semibold flex items-center gap-2">
                <Users className="h-6 w-6" />
                Available Rooms
            </h2>
            <p className="text-muted-foreground">
                Join an active room to start playing or create your own room
            </p>
        </div>
        <RoomList
            onJoinRoom={handleJoinRoom}
            onCreateRoom={() => setCreateModalOpen(true)}
        />
      </div>

      {/* How to Play */}
      <div className="px-4 lg:px-6 pb-6">
        <Card>
          <CardHeader>
            <CardTitle>How to Play</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
                <div>
                    <h3 className="font-semibold mb-2">For Players:</h3>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                        <li>• Join any available room from the lobby</li>
                        <li>• Start with 1000 coins in your balance</li>
                        <li>• Place bets and spin the slot machine</li>
                        <li>• Win coins based on symbol combinations</li>
                        <li>• Watch for dealer influences on game outcomes</li>
                    </ul>
                </div>
                <div>
                    <h3 className="font-semibold mb-2">For Dealers:</h3>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                        <li>• Create a new room to become the dealer</li>
                        <li>• Set guaranteed wins or win rates for specific players</li>
                        <li>• Control game outcomes within your rooms</li>
                        <li>• Monitor all player activity and balances</li>
                        <li>• Manage fair play and room dynamics</li>
                    </ul>
                </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}