"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Users, Crown, Coins, TrendingUp, TrendingDown } from "lucide-react";

interface Player {
    id: string;
    userId: string;
    role: 'player' | 'dealer';
    joinedAt: string;
    isActive: boolean;
    user: {
        id: string;
        name: string;
        email: string;
        image?: string | null;
    };
    balance: string;
    totalWins: number;
    totalLosses: number;
    totalBet: string;
    totalWon: string;
}

interface PlayerListProps {
    roomId?: string;
    realTimeUpdates?: boolean;
}

export function PlayerList({ roomId, realTimeUpdates = false }: PlayerListProps) {
    const [players, setPlayers] = useState<Player[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchPlayers = async () => {
        if (!roomId) return;

        try {
            const response = await fetch('/api/game/players');
            const result = await response.json();

            if (result.success) {
                setPlayers(result.data);
            }
        } catch (error) {
            console.error("Error fetching players:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!roomId) return;

        fetchPlayers();

        // Poll for updates if real-time updates are enabled
        if (realTimeUpdates) {
            const interval = setInterval(fetchPlayers, 5000);
            return () => clearInterval(interval);
        }
    }, [roomId, realTimeUpdates]);

    const getWinRate = (wins: number, losses: number) => {
        const total = wins + losses;
        if (total === 0) return 0;
        return Math.round((wins / total) * 100);
    };

    const getProfitLoss = (totalBet: string, totalWon: string) => {
        return parseFloat(totalWon) - parseFloat(totalBet);
    };

    const formatCurrency = (amount: string | number) => {
        return parseFloat(amount.toString()).toFixed(2);
    };

    if (!roomId) {
        return (
            <Card>
                <CardContent className="flex items-center justify-center py-8">
                    <div className="text-center text-muted-foreground">
                        <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p>Join a room to see players</p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (loading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Players
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-lg border animate-pulse">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 rounded-full bg-muted"></div>
                                    <div className="space-y-1">
                                        <div className="h-4 w-24 bg-muted rounded"></div>
                                        <div className="h-3 w-16 bg-muted rounded"></div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="h-4 w-16 bg-muted rounded"></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }

    const dealers = players.filter(p => p.role === 'dealer');
    const activePlayers = players.filter(p => p.role === 'player' && p.isActive);

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Players ({activePlayers.length + dealers.length})
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {/* Dealers */}
                    {dealers.length > 0 && (
                        <div>
                            <h4 className="text-sm font-semibold text-muted-foreground mb-2">Dealers</h4>
                            <div className="space-y-2">
                                {dealers.map((player) => (
                                    <div key={player.id} className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-purple-50 to-blue-50 border">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-10 w-10">
                                                <AvatarImage src={player.user.image || ""} />
                                                <AvatarFallback>
                                                    <Crown className="h-5 w-5 text-purple-600" />
                                                </AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-medium">{player.user.name}</span>
                                                    <Badge variant="outline" className="text-purple-600 border-purple-600">
                                                        <Crown className="h-3 w-3 mr-1" />
                                                        Dealer
                                                    </Badge>
                                                </div>
                                                <p className="text-sm text-muted-foreground">{player.user.email}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-sm text-muted-foreground">Room Control</div>
                                            <div className="text-xs text-muted-foreground">
                                                Joined {new Date(player.joinedAt).toLocaleTimeString()}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Players */}
                    <div>
                        <h4 className="text-sm font-semibold text-muted-foreground mb-2">Players</h4>
                        {activePlayers.length === 0 ? (
                            <div className="text-center py-4 text-muted-foreground">
                                <Users className="h-6 w-6 mx-auto mb-1 opacity-50" />
                                <p className="text-sm">No players in room</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {activePlayers.map((player) => {
                                    const winRate = getWinRate(player.totalWins, player.totalLosses);
                                    const profitLoss = getProfitLoss(player.totalBet, player.totalWon);
                                    const totalGames = player.totalWins + player.totalLosses;

                                    return (
                                        <div key={player.id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-10 w-10">
                                                    <AvatarImage src={player.user.image || ""} />
                                                    <AvatarFallback>
                                                        {player.user.name.slice(0, 2).toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-medium">{player.user.name}</span>
                                                        <Badge variant="outline">Player</Badge>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground">{player.user.email}</p>
                                                </div>
                                            </div>
                                            <div className="text-right space-y-1">
                                                <div className="flex items-center gap-1">
                                                    <Coins className="h-3 w-3 text-yellow-600" />
                                                    <span className="font-semibold">{formatCurrency(player.balance)}</span>
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {totalGames > 0 ? (
                                                        <span>{winRate}% WR ({player.totalWins}W/{player.totalLosses}L)</span>
                                                    ) : (
                                                        <span>No games yet</span>
                                                    )}
                                                </div>
                                                {totalGames > 0 && (
                                                    <div className={`text-xs font-medium flex items-center gap-1 ${
                                                        profitLoss >= 0 ? 'text-green-600' : 'text-red-600'
                                                    }`}>
                                                        {profitLoss >= 0 ? (
                                                            <TrendingUp className="h-3 w-3" />
                                                        ) : (
                                                            <TrendingDown className="h-3 w-3" />
                                                        )}
                                                        {profitLoss >= 0 ? '+' : ''}{formatCurrency(profitLoss)}
                                                    </div>
                                                )}
                                                <div className="w-full">
                                                    <Progress
                                                        value={winRate}
                                                        className="h-1"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}