"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Crown, Settings, Users, AlertTriangle, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";
import { useSocket } from "@/hooks/use-socket";

interface Player {
    id: string;
    userId: string;
    role: 'player' | 'dealer';
    balance: string;
    totalWins: number;
    totalLosses: number;
    user: {
        id: string;
        name: string;
        email: string;
        image?: string | null;
    };
}

interface DealerControl {
    id: string;
    roomId: string;
    dealerId: string;
    targetUserId?: string;
    guaranteedWins: number;
    totalSpins: number;
    spinsRemaining: number;
    controlType: 'guaranteed_wins' | 'win_rate';
    winRate: string;
    isActive: boolean;
    createdAt: string;
    expiresAt?: string | null;
}

interface DealerPanelProps {
    roomId: string;
    players: Player[];
    onControlUpdated?: () => void;
}

export function DealerPanel({ roomId, players, onControlUpdated }: DealerPanelProps) {
    const [controls, setControls] = useState<DealerControl[]>([]);
    const [loading, setLoading] = useState(true);
    const [creatingControl, setCreatingControl] = useState(false);

    // Form state
    const [selectedPlayerId, setSelectedPlayerId] = useState<string>("");
    const [controlType, setControlType] = useState<'guaranteed_wins' | 'win_rate'>('guaranteed_wins');
    const [guaranteedWins, setGuaranteedWins] = useState([3]);
    const [totalSpins, setTotalSpins] = useState([10]);
    const [winRate, setWinRate] = useState([50]);
    const [controlEnabled, setControlEnabled] = useState(true);
    const [expiresInHours, setExpiresInHours] = useState([1]);

    const { updateDealerControl } = useSocket();

    const eligiblePlayers = players.filter(p => p.role === 'player');

    const fetchControls = async () => {
        try {
            const response = await fetch('/api/game/dealer/controls');
            const result = await response.json();

            if (result.success) {
                setControls(result.data);
            }
        } catch (error) {
            console.error("Error fetching dealer controls:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateControl = async () => {
        if (!selectedPlayerId) {
            toast.error("Please select a target player");
            return;
        }

        setCreatingControl(true);
        try {
            const controlData: any = {
                targetUserId: selectedPlayerId,
                controlType,
                controlEnabled,
            };

            if (controlType === 'guaranteed_wins') {
                controlData.guaranteedWins = guaranteedWins[0];
                controlData.totalSpins = totalSpins[0];
            } else {
                controlData.winRate = winRate[0];
            }

            if (expiresInHours[0] > 0) {
                const expiresAt = new Date();
                expiresAt.setHours(expiresAt.getHours() + expiresInHours[0]);
                controlData.expiresAt = expiresAt.toISOString();
            }

            const response = await fetch('/api/game/dealer/controls', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(controlData),
            });

            const result = await response.json();

            if (result.success) {
                toast.success("Dealer control created successfully!");

                // Update via socket if connected
                updateDealerControl(controlData);

                // Reset form
                setSelectedPlayerId("");
                setGuaranteedWins([3]);
                setTotalSpins([10]);
                setWinRate([50]);
                setExpiresInHours([1]);

                // Refresh controls
                fetchControls();

                if (onControlUpdated) {
                    onControlUpdated();
                }
            } else {
                toast.error(result.error || "Failed to create dealer control");
            }
        } catch (error) {
            console.error("Error creating dealer control:", error);
            toast.error("Failed to create dealer control");
        } finally {
            setCreatingControl(false);
        }
    };

    const handleRemoveControl = async (controlId: string) => {
        try {
            // This would require a DELETE endpoint, but for now we'll show a message
            toast.info("Control removal would require API endpoint implementation");
        } catch (error) {
            console.error("Error removing control:", error);
            toast.error("Failed to remove control");
        }
    };

    useEffect(() => {
        fetchControls();
        // Poll for updates every 5 seconds
        const interval = setInterval(fetchControls, 5000);
        return () => clearInterval(interval);
    }, [roomId]);

    const getControlDescription = (control: DealerControl) => {
        const targetPlayer = eligiblePlayers.find(p => p.userId === control.targetUserId);
        const playerName = targetPlayer?.user.name || "Unknown Player";

        if (control.controlType === 'guaranteed_wins') {
            return `${playerName} gets ${control.guaranteedWins} wins in ${control.totalSpins} spins (${control.spinsRemaining} remaining)`;
        } else {
            return `${playerName} has ${control.winRate}% win rate chance`;
        }
    };

    const getTimeRemaining = (control: DealerControl) => {
        if (!control.expiresAt) return "No expiry";

        const now = new Date();
        const expires = new Date(control.expiresAt);
        const diffMs = expires.getTime() - now.getTime();

        if (diffMs <= 0) return "Expired";

        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

        return `${diffHours}h ${diffMins}m`;
    };

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Crown className="h-5 w-5" />
                    Dealer Control Panel
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Active Controls */}
                <div>
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Settings className="h-4 w-4" />
                        Active Controls
                    </h3>
                    {controls.length === 0 ? (
                        <div className="text-center py-4 text-muted-foreground border-2 border-dashed rounded-lg">
                            <AlertTriangle className="h-6 w-6 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No active dealer controls</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {controls.map((control) => (
                                <div
                                    key={control.id}
                                    className={`p-3 rounded-lg border ${
                                        control.isActive ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Badge
                                                    variant={control.isActive ? 'default' : 'secondary'}
                                                    className="text-xs"
                                                >
                                                    {control.controlType === 'guaranteed_wins' ? 'Guaranteed Wins' : 'Win Rate'}
                                                </Badge>
                                                {control.isActive && (
                                                    <Badge variant="outline" className="text-xs text-green-600">
                                                        Active
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-sm font-medium">{getControlDescription(control)}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Created {new Date(control.createdAt).toLocaleString()} • {getTimeRemaining(control)}
                                            </p>
                                        </div>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleRemoveControl(control.id)}
                                            className="text-red-600 hover:text-red-700"
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <Separator />

                {/* Create New Control */}
                <div>
                    <h3 className="font-semibold mb-3 flex items-center gap-2">
                        <Plus className="h-4 w-4" />
                        Create New Control
                    </h3>

                    {eligiblePlayers.length === 0 ? (
                        <div className="text-center py-4 text-muted-foreground">
                            <Users className="h-6 w-6 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No players in room to control</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* Player Selection */}
                            <div>
                                <Label htmlFor="targetPlayer">Target Player</Label>
                                <Select value={selectedPlayerId} onValueChange={setSelectedPlayerId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a player to control" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {eligiblePlayers.map((player) => (
                                            <SelectItem key={player.userId} value={player.userId}>
                                                {player.user.name} ({parseFloat(player.balance).toFixed(0)} coins)
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Control Type */}
                            <div>
                                <Label htmlFor="controlType">Control Type</Label>
                                <Select value={controlType} onValueChange={(value: 'guaranteed_wins' | 'win_rate') => setControlType(value)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="guaranteed_wins">Guaranteed Wins</SelectItem>
                                        <SelectItem value="win_rate">Win Rate Manipulation</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Guaranteed Wins Configuration */}
                            {controlType === 'guaranteed_wins' && (
                                <>
                                    <div>
                                        <Label htmlFor="guaranteedWins">Guaranteed Wins: {guaranteedWins[0]}</Label>
                                        <Slider
                                            id="guaranteedWins"
                                            min={1}
                                            max={20}
                                            step={1}
                                            value={guaranteedWins}
                                            onValueChange={setGuaranteedWins}
                                            className="mt-2"
                                        />
                                        <div className="flex justify-between text-xs text-muted-foreground mt-1">
                                            <span>1</span>
                                            <span>20</span>
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="totalSpins">Total Spins: {totalSpins[0]}</Label>
                                        <Slider
                                            id="totalSpins"
                                            min={guaranteedWins[0]}
                                            max={100}
                                            step={1}
                                            value={totalSpins}
                                            onValueChange={setTotalSpins}
                                            className="mt-2"
                                        />
                                        <div className="flex justify-between text-xs text-muted-foreground mt-1">
                                            <span>{guaranteedWins[0]}</span>
                                            <span>100</span>
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Win Rate Configuration */}
                            {controlType === 'win_rate' && (
                                <div>
                                    <Label htmlFor="winRate">Win Rate: {winRate[0]}%</Label>
                                    <Slider
                                        id="winRate"
                                        min={0}
                                        max={100}
                                        step={1}
                                        value={winRate}
                                        onValueChange={setWinRate}
                                        className="mt-2"
                                    />
                                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                                        <span>0% (Always Lose)</span>
                                        <span>50% (Normal)</span>
                                        <span>100% (Always Win)</span>
                                    </div>
                                </div>
                            )}

                            {/* Expiration */}
                            <div>
                                <Label htmlFor="expiresIn">Expires In: {expiresInHours[0]} hours</Label>
                                <Slider
                                    id="expiresIn"
                                    min={0}
                                    max={24}
                                    step={1}
                                    value={expiresInHours}
                                    onValueChange={setExpiresInHours}
                                    className="mt-2"
                                />
                                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                                    <span>Never</span>
                                    <span>24 hours</span>
                                </div>
                            </div>

                            {/* Enable Control */}
                            <div className="flex items-center space-x-2">
                                <Switch
                                    id="enableControl"
                                    checked={controlEnabled}
                                    onCheckedChange={setControlEnabled}
                                />
                                <Label htmlFor="enableControl">Enable control immediately</Label>
                            </div>

                            {/* Create Button */}
                            <Button
                                onClick={handleCreateControl}
                                disabled={!selectedPlayerId || creatingControl}
                                className="w-full"
                            >
                                {creatingControl ? (
                                    "Creating Control..."
                                ) : (
                                    "Create Dealer Control"
                                )}
                            </Button>
                        </div>
                    )}
                </div>

                {/* Warning */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
                        <div className="text-xs text-yellow-800">
                            <p className="font-semibold mb-1">Dealer Control Notice</p>
                            <p>
                                Using dealer controls modifies game outcomes for selected players. All control actions are logged for transparency and audit purposes. Use responsibly and ensure fair gaming practices.
                            </p>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}