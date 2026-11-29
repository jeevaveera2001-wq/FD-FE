import { io, type Socket } from 'socket.io-client';
import { API_BASE } from '../api';

/** Socket.IO shares the API origin, so `/api/v1` is stripped from the REST base. */
export const SOCKET_URL = (
  (import.meta.env.VITE_SOCKET_URL as string | undefined) ?? API_BASE.replace(/\/api\/v1$/, '')
).replace(/\/$/, '');

export type LiveLocation = {
  orderId: string;
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  at: number;
  source: 'rider' | 'demo';
};

export type DemoTripEvent = {
  orderId: string;
  status: 'started' | 'stopped' | 'completed';
  origin?: { lat: number; lng: number };
  destination?: { lat: number; lng: number };
  distanceMeters?: number;
  durationSeconds?: number;
};

export type TrackingError = { orderId: string; message: string };

export const createTrackingSocket = (): Socket =>
  io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    timeout: 8000,
  });
