"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Coins, TrendingUp, TrendingDown, Play } from "lucide-react";
import { toast } from "sonner";

const SLOT_SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '💎', '7️⃣', '🔔', 'BAR'];

interface SpinResult {
    symbols: string[];
    result: 'win' | 'lose';
    payout: number;
    balanceChange: number;
    newBalance: string;
    wasControlled: boolean;
}

interface SlotMachineProps {
    balance: string;
    onBalanceUpdate?: (newBalance: string, result: 'win' | 'lose', payout: number) => void;
    minBet?: number;
    maxBet?: number;
}

export function SlotMachine({
    balance,
    onBalanceUpdate,
    minBet = 1,
    maxBet = 1000
}: SlotMachineProps) {
    const [betAmount, setBetAmount] = useState([10]);
    const [isSpinning, setIsSpinning] = useState(false);
    const [currentSymbols, setCurrentSymbols] = useState(['🍒', '🍋', '🍊']);
    const [spinResult, setSpinResult] = useState<SpinResult | null>(null);
    const [spinningReels, setSpinningReels] = useState([false, false, false]);

    const balanceNum = parseFloat(balance) || 0;

    const handleSpin = async () => {
        if (isSpinning) return;
        if (balanceNum < betAmount[0]) {
            toast.error("Insufficient balance!");
            return;
        }

        setIsSpinning(true);
        setSpinResult(null);
        setSpinningReels([true, true, true]);

        // Animate reels spinning
        const spinDuration = 2000; // 2 seconds
        const intervalTime = 100;
        let elapsed = 0;

        const spinInterval = setInterval(() => {
            setCurrentSymbols([
                SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
                SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
                SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)],
            ]);
            elapsed += intervalTime;

            if (elapsed >= spinDuration) {
                clearInterval(spinInterval);
                // Make reels stop one by one
                setTimeout(() => setSpinningReels([false, false, false]), 300);
            }
        }, intervalTime);

        try {
            const response = await fetch('/api/game/spin', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    betAmount: betAmount[0],
                }),
            });

            const result = await response.json();

            if (result.success) {
                setTimeout(() => {
                    setSpinResult(result.data);
                    setCurrentSymbols(JSON.parse(result.data.symbols));

                    if (onBalanceUpdate) {
                        onBalanceUpdate(
                            result.data.newBalance,
                            result.data.result,
                            result.data.payout
                        );
                    }

                    if (result.data.result === 'win') {
                        toast.success(`You won ${result.data.payout} coins!`);
                    } else {
                        toast.error(`You lost ${betAmount[0]} coins`);
                    }

                    if (result.data.wasControlled) {
                        toast.info("This spin was influenced by the dealer!");
                    }
                }, spinDuration + 500);
            } else {
                toast.error(result.error || "Failed to spin");
            }
        } catch (error) {
            console.error("Error spinning:", error);
            toast.error("Failed to spin");
        } finally {
            setTimeout(() => {
                setIsSpinning(false);
                setSpinningReels([false, false, false]);
            }, spinDuration + 1000);
        }
    };

    const getSymbolClass = (index: number) => {
        if (spinningReels[index]) {
            return "animate-pulse scale-110";
        }
        if (spinResult && spinResult.result === 'win') {
            return "scale-125 ring-2 ring-green-500 ring-offset-2";
        }
        return "hover:scale-105";
    };

    return (
        <Card className="w-full max-w-md mx-auto">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Coins className="h-6 w-6" />
                    Slot Machine
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Reels Display */}
                <div className="bg-gradient-to-b from-purple-900 to-blue-900 rounded-lg p-6 border-4 border-yellow-400">
                    <div className="flex justify-center gap-4">
                        {currentSymbols.map((symbol, index) => (
                            <div
                                key={index}
                                className={`text-6xl bg-white rounded-lg p-4 shadow-lg transition-all duration-300 ${getSymbolClass(index)}`}
                            >
                                {symbol}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Result Display */}
                {spinResult && (
                    <div className="text-center">
                        <Badge
                            variant={spinResult.result === 'win' ? 'default' : 'destructive'}
                            className="text-lg px-4 py-2"
                        >
                            {spinResult.result === 'win' ? (
                                <>
                                    <TrendingUp className="h-4 w-4 mr-1" />
                                    WIN!
                                </>
                            ) : (
                                <>
                                    <TrendingDown className="h-4 w-4 mr-1" />
                                    LOSE
                                </>
                            )}
                        </Badge>
                        {spinResult.result === 'win' && (
                            <p className="text-green-600 font-semibold mt-2">
                                +{spinResult.payout} coins
                            </p>
                        )}
                        {spinResult.wasControlled && (
                            <p className="text-orange-600 text-sm mt-1">
                                Dealer influenced spin
                            </p>
                        )}
                    </div>
                )}

                {/* Balance Display */}
                <div className="bg-muted rounded-lg p-4">
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Current Balance:</span>
                        <span className="text-xl font-bold text-primary">
                            {balanceNum.toFixed(2)} coins
                        </span>
                    </div>
                </div>

                {/* Betting Controls */}
                <div className="space-y-4">
                    <div>
                        <Label htmlFor="betAmount">Bet Amount: {betAmount[0]} coins</Label>
                        <Slider
                            id="betAmount"
                            min={minBet}
                            max={Math.min(maxBet, balanceNum)}
                            step={1}
                            value={betAmount}
                            onValueChange={setBetAmount}
                            className="w-full mt-2"
                            disabled={isSpinning}
                        />
                        <div className="flex justify-between text-xs text-muted-foreground mt-1">
                            <span>{minBet}</span>
                            <span>{Math.min(maxBet, balanceNum)}</span>
                        </div>
                    </div>
                </div>

                {/* Spin Button */}
                <Button
                    className="w-full"
                    size="lg"
                    onClick={handleSpin}
                    disabled={isSpinning || balanceNum < betAmount[0]}
                >
                    {isSpinning ? (
                        <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Spinning...
                        </div>
                    ) : balanceNum < betAmount[0] ? (
                        "Insufficient Balance"
                    ) : (
                        <>
                            <Play className="h-4 w-4 mr-2" />
                            Spin ({betAmount[0]} coins)
                        </>
                    )}
                </Button>

                {/* Quick Bet Buttons */}
                <div className="grid grid-cols-4 gap-2">
                    {[10, 25, 50, 100].map((amount) => (
                        <Button
                            key={amount}
                            variant="outline"
                            size="sm"
                            onClick={() => setBetAmount([amount])}
                            disabled={isSpinning || balanceNum < amount}
                            className="text-xs"
                        >
                            {amount}
                        </Button>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}