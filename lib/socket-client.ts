import { io, Socket } from "socket.io-client";

export type SocketEvent = {
    // Room events
    join_room: { roomId: string };
    leave_room: {};
    room_updated: {
        type: 'member_joined' | 'member_left' | 'member_disconnected';
        data: any;
    };

    // Game events
    spin_request: { betAmount: number };
    spin_notification: {
        type: 'spin_started';
        data: {
            userId: string;
            userName: string;
            betAmount: number;
            timestamp: string;
        };
    };
    spin_result: {
        type: 'spin_completed';
        data: {
            userId: string;
            userName: string;
            symbols: string[];
            result: 'win' | 'lose';
            payout: number;
            newBalance: string;
            timestamp: string;
        };
    };

    // Dealer control events
    dealer_control_update: {
        targetUserId?: string;
        controlType: 'guaranteed_wins' | 'win_rate';
        guaranteedWins?: number;
        totalSpins?: number;
        winRate?: number;
    };
    dealer_control_updated: {
        type: 'control_changed';
        data: {
            dealerId: string;
            dealerName: string;
            targetUserId?: string;
            controlType: 'guaranteed_wins' | 'win_rate';
            timestamp: string;
        };
    };

    // Balance events
    balance_update: {
        userId: string;
        newBalance: string;
        change: number;
        result: 'win' | 'lose';
    };
    balance_updated: {
        type: 'player_balance_changed';
        data: {
            userId: string;
            newBalance: string;
            change: number;
            result: 'win' | 'lose';
            timestamp: string;
        };
    };

    // Error events
    error: { message: string };
    connect_error: { message: string };
};

class SocketClient {
    private socket: Socket | null = null;
    private isConnecting = false;
    private reconnectAttempts = 0;
    private maxReconnectAttempts = 5;
    private reconnectDelay = 1000;

    connect(token: string): Promise<Socket> {
        return new Promise((resolve, reject) => {
            if (this.socket?.connected) {
                resolve(this.socket);
                return;
            }

            if (this.isConnecting) {
                reject(new Error("Already connecting"));
                return;
            }

            this.isConnecting = true;

            try {
                const socket = io(process.env.NEXT_PUBLIC_BETTER_AUTH_URL || "http://localhost:3000", {
                    auth: { token },
                    transports: ["websocket", "polling"],
                    upgrade: true,
                    rememberUpgrade: true,
                    timeout: 20000,
                    forceNew: true,
                });

                socket.on("connect", () => {
                    console.log("Connected to Socket.IO server");
                    this.isConnecting = false;
                    this.reconnectAttempts = 0;
                    resolve(socket);
                });

                socket.on("connect_error", (error) => {
                    console.error("Socket connection error:", error);
                    this.isConnecting = false;
                    reject(error);
                });

                socket.on("disconnect", (reason) => {
                    console.log("Disconnected from Socket.IO server:", reason);
                    this.isConnecting = false;
                    this.handleReconnect();
                });

                socket.on("error", (error) => {
                    console.error("Socket error:", error);
                });

                this.socket = socket;
            } catch (error) {
                this.isConnecting = false;
                reject(error);
            }
        });
    }

    private handleReconnect() {
        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.error("Max reconnection attempts reached");
            return;
        }

        const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts);
        this.reconnectAttempts++;

        console.log(`Attempting to reconnect in ${delay}ms... (attempt ${this.reconnectAttempts})`);

        setTimeout(() => {
            if (this.socket && !this.socket.connected) {
                this.socket.connect();
            }
        }, delay);
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.isConnecting = false;
        this.reconnectAttempts = 0;
    }

    isConnected(): boolean {
        return this.socket?.connected || false;
    }

    // Room management
    async joinRoom(roomId: string): Promise<boolean> {
        if (!this.socket?.connected) {
            throw new Error("Not connected to server");
        }

        return new Promise((resolve, reject) => {
            this.socket!.emit("join_room", { roomId }, (response: { success: boolean; error?: string }) => {
                if (response.success) {
                    resolve(true);
                } else {
                    reject(new Error(response.error || "Failed to join room"));
                }
            });
        });
    }

    async leaveRoom(): Promise<boolean> {
        if (!this.socket?.connected) {
            throw new Error("Not connected to server");
        }

        return new Promise((resolve, reject) => {
            this.socket!.emit("leave_room", {}, (response: { success: boolean; error?: string }) => {
                if (response.success) {
                    resolve(true);
                } else {
                    reject(new Error(response.error || "Failed to leave room"));
                }
            });
        });
    }

    // Game events
    notifySpin(betAmount: number): void {
        if (this.socket?.connected) {
            this.socket.emit("spin_request", { betAmount });
        }
    }

    broadcastSpinResult(data: {
        userId: string;
        userName: string;
        symbols: string[];
        result: 'win' | 'lose';
        payout: number;
        newBalance: string;
    }): void {
        if (this.socket?.connected) {
            this.socket.emit("spin_result", {
                type: 'spin_completed',
                data: {
                    ...data,
                    timestamp: new Date().toISOString(),
                },
            });
        }
    }

    // Dealer controls
    updateDealerControl(data: {
        targetUserId?: string;
        controlType: 'guaranteed_wins' | 'win_rate';
        guaranteedWins?: number;
        totalSpins?: number;
        winRate?: number;
    }): Promise<boolean> {
        return new Promise((resolve, reject) => {
            if (!this.socket?.connected) {
                reject(new Error("Not connected to server"));
                return;
            }

            this.socket.emit("dealer_control_update", data, (response: { success: boolean; error?: string }) => {
                if (response.success) {
                    resolve(true);
                } else {
                    reject(new Error(response.error || "Failed to update dealer control"));
                }
            });
        });
    }

    // Balance updates
    updateBalance(data: {
        userId: string;
        newBalance: string;
        change: number;
        result: 'win' | 'lose';
    }): void {
        if (this.socket?.connected) {
            this.socket.emit("balance_update", data);
        }
    }

    // Event listeners
    onRoomUpdate(callback: (data: { type: string; data: any }) => void): void {
        this.socket?.on("room_updated", callback);
    }

    onSpinNotification(callback: (data: { type: string; data: any }) => void): void {
        this.socket?.on("spin_notification", callback);
    }

    onSpinResult(callback: (data: { type: string; data: any }) => void): void {
        this.socket?.on("spin_result", callback);
    }

    onDealerControlUpdated(callback: (data: { type: string; data: any }) => void): void {
        this.socket?.on("dealer_control_updated", callback);
    }

    onBalanceUpdated(callback: (data: { type: string; data: any }) => void): void {
        this.socket?.on("balance_updated", callback);
    }

    onError(callback: (error: { message: string }) => void): void {
        this.socket?.on("error", callback);
        this.socket?.on("connect_error", callback);
    }

    // Remove event listeners
    offRoomUpdate(callback?: (data: { type: string; data: any }) => void): void {
        if (callback) {
            this.socket?.off("room_updated", callback);
        } else {
            this.socket?.off("room_updated");
        }
    }

    offSpinNotification(callback?: (data: { type: string; data: any }) => void): void {
        if (callback) {
            this.socket?.off("spin_notification", callback);
        } else {
            this.socket?.off("spin_notification");
        }
    }

    offSpinResult(callback?: (data: { type: string; data: any }) => void): void {
        if (callback) {
            this.socket?.off("spin_result", callback);
        } else {
            this.socket?.off("spin_result");
        }
    }

    offDealerControlUpdated(callback?: (data: { type: string; data: any }) => void): void {
        if (callback) {
            this.socket?.off("dealer_control_updated", callback);
        } else {
            this.socket?.off("dealer_control_updated");
        }
    }

    offBalanceUpdated(callback?: (data: { type: string; data: any }) => void): void {
        if (callback) {
            this.socket?.off("balance_updated", callback);
        } else {
            this.socket?.off("balance_updated");
        }
    }

    offError(callback?: (error: { message: string }) => void): void {
        if (callback) {
            this.socket?.off("error", callback);
            this.socket?.off("connect_error", callback);
        } else {
            this.socket?.off("error");
            this.socket?.off("connect_error");
        }
    }
}

export const socketClient = new SocketClient();