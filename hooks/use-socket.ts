"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { socketClient } from "@/lib/socket-client";

export interface SocketState {
    isConnected: boolean;
    isConnecting: boolean;
    error: string | null;
}

export interface UseSocketOptions {
    autoConnect?: boolean;
    token?: string;
}

export function useSocket(options: UseSocketOptions = {}) {
    const { autoConnect = true, token } = options;

    const [state, setState] = useState<SocketState>({
        isConnected: false,
        isConnecting: false,
        error: null,
    });

    const eventCallbacksRef = useRef(new Map());
    const socketRef = useRef(socketClient);

    const connect = useCallback(async (authToken?: string) => {
        const connectToken = authToken || token;
        if (!connectToken) {
            setState(prev => ({ ...prev, error: "Authentication token required" }));
            return;
        }

        setState(prev => ({ ...prev, isConnecting: true, error: null }));

        try {
            await socketClient.connect(connectToken);
            setState(prev => ({ ...prev, isConnected: true, isConnecting: false, error: null }));
        } catch (error) {
            setState(prev => ({
                ...prev,
                isConnected: false,
                isConnecting: false,
                error: error instanceof Error ? error.message : "Connection failed",
            }));
        }
    }, [token]);

    const disconnect = useCallback(() => {
        socketClient.disconnect();
        setState({
            isConnected: false,
            isConnecting: false,
            error: null,
        });
    }, []);

    // Room management
    const joinRoom = useCallback(async (roomId: string) => {
        try {
            await socketClient.joinRoom(roomId);
            return true;
        } catch (error) {
            setState(prev => ({
                ...prev,
                error: error instanceof Error ? error.message : "Failed to join room",
            }));
            return false;
        }
    }, []);

    const leaveRoom = useCallback(async () => {
        try {
            await socketClient.leaveRoom();
            return true;
        } catch (error) {
            setState(prev => ({
                ...prev,
                error: error instanceof Error ? error.message : "Failed to leave room",
            }));
            return false;
        }
    }, []);

    // Game events
    const notifySpin = useCallback((betAmount: number) => {
        socketClient.notifySpin(betAmount);
    }, []);

    const broadcastSpinResult = useCallback((data: {
        userId: string;
        userName: string;
        symbols: string[];
        result: 'win' | 'lose';
        payout: number;
        newBalance: string;
    }) => {
        socketClient.broadcastSpinResult(data);
    }, []);

    // Dealer controls
    const updateDealerControl = useCallback(async (data: {
        targetUserId?: string;
        controlType: 'guaranteed_wins' | 'win_rate';
        guaranteedWins?: number;
        totalSpins?: number;
        winRate?: number;
    }) => {
        try {
            await socketClient.updateDealerControl(data);
            return true;
        } catch (error) {
            setState(prev => ({
                ...prev,
                error: error instanceof Error ? error.message : "Failed to update dealer control",
            }));
            return false;
        }
    }, []);

    // Balance updates
    const updateBalance = useCallback((data: {
        userId: string;
        newBalance: string;
        change: number;
        result: 'win' | 'lose';
    }) => {
        socketClient.updateBalance(data);
    }, []);

    // Event listeners
    const onRoomUpdate = useCallback((callback: (data: { type: string; data: any }) => void) => {
        socketClient.onRoomUpdate(callback);
        const callbacks = eventCallbacksRef.current.get('room_update') || [];
        eventCallbacksRef.current.set('room_update', [...callbacks, callback]);
    }, []);

    const onSpinNotification = useCallback((callback: (data: { type: string; data: any }) => void) => {
        socketClient.onSpinNotification(callback);
        const callbacks = eventCallbacksRef.current.get('spin_notification') || [];
        eventCallbacksRef.current.set('spin_notification', [...callbacks, callback]);
    }, []);

    const onSpinResult = useCallback((callback: (data: { type: string; data: any }) => void) => {
        socketClient.onSpinResult(callback);
        const callbacks = eventCallbacksRef.current.get('spin_result') || [];
        eventCallbacksRef.current.set('spin_result', [...callbacks, callback]);
    }, []);

    const onDealerControlUpdated = useCallback((callback: (data: { type: string; data: any }) => void) => {
        socketClient.onDealerControlUpdated(callback);
        const callbacks = eventCallbacksRef.current.get('dealer_control_updated') || [];
        eventCallbacksRef.current.set('dealer_control_updated', [...callbacks, callback]);
    }, []);

    const onBalanceUpdated = useCallback((callback: (data: { type: string; data: any }) => void) => {
        socketClient.onBalanceUpdated(callback);
        const callbacks = eventCallbacksRef.current.get('balance_updated') || [];
        eventCallbacksRef.current.set('balance_updated', [...callbacks, callback]);
    }, []);

    const onError = useCallback((callback: (error: { message: string }) => void) => {
        socketClient.onError(callback);
        const callbacks = eventCallbacksRef.current.get('error') || [];
        eventCallbacksRef.current.set('error', [...callbacks, callback]);
    }, []);

    // Cleanup event listeners
    const cleanupEventListeners = useCallback(() => {
        eventCallbacksRef.current.forEach((callbacks, eventType) => {
            callbacks.forEach((callback: any) => {
                switch (eventType) {
                    case 'room_update':
                        socketClient.offRoomUpdate(callback);
                        break;
                    case 'spin_notification':
                        socketClient.offSpinNotification(callback);
                        break;
                    case 'spin_result':
                        socketClient.offSpinResult(callback);
                        break;
                    case 'dealer_control_updated':
                        socketClient.offDealerControlUpdated(callback);
                        break;
                    case 'balance_updated':
                        socketClient.offBalanceUpdated(callback);
                        break;
                    case 'error':
                        socketClient.offError(callback);
                        break;
                }
            });
        });
        eventCallbacksRef.current.clear();
    }, []);

    // Auto-connect on mount
    useEffect(() => {
        if (autoConnect && token) {
            connect();
        }

        return () => {
            cleanupEventListeners();
            disconnect();
        };
    }, [autoConnect, token, connect, disconnect, cleanupEventListeners]);

    // Update connection state based on socket client
    useEffect(() => {
        const checkConnection = () => {
            const isConnected = socketClient.isConnected();
            setState(prev => ({
                ...prev,
                isConnected,
                isConnecting: false,
            }));
        };

        const interval = setInterval(checkConnection, 1000);
        return () => clearInterval(interval);
    }, []);

    return {
        // State
        state,
        isConnected: state.isConnected,
        isConnecting: state.isConnecting,
        error: state.error,

        // Methods
        connect,
        disconnect,
        joinRoom,
        leaveRoom,
        notifySpin,
        broadcastSpinResult,
        updateDealerControl,
        updateBalance,

        // Event listeners
        onRoomUpdate,
        onSpinNotification,
        onSpinResult,
        onDealerControlUpdated,
        onBalanceUpdated,
        onError,

        // Cleanup
        cleanup: cleanupEventListeners,
    };
}