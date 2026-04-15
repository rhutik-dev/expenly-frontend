/**
 * WebSocket client for the streaming chat endpoint.
 *
 * Protocol mirrors backend/src/modules/chatbot/chatbot.websocket.js:
 *   → { type: "message", id, message, conversationHistory }
 *   ← { type: "chunk",   id, delta }   (repeated)
 *   ← { type: "done",    id, timestamp }
 *   ← { type: "error",   id, message }
 */

type ChunkHandler = (delta: string) => void;
type DoneHandler = (timestamp: string) => void;
type ErrorHandler = (message: string) => void;

interface PendingRequest {
  onChunk: ChunkHandler;
  onDone: DoneHandler;
  onError: ErrorHandler;
}

interface ServerMessage {
  type: 'chunk' | 'done' | 'error';
  id?: string;
  delta?: string;
  timestamp?: string;
  message?: string;
}

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';

function getWsUrl(token: string): string {
  // API_BASE looks like "http://localhost:5000/api" — strip the /api suffix,
  // swap http(s) → ws(s), and append /ws/chat.
  const base = new URL(API_BASE, window.location.origin);
  const wsProtocol = base.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProtocol}//${base.host}/ws/chat?token=${encodeURIComponent(token)}`;
}

export class ChatSocket {
  private ws: WebSocket | null = null;
  private pending = new Map<string, PendingRequest>();
  private readyPromise: Promise<void> | null = null;

  connect(token: string): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.readyPromise) return this.readyPromise;

    this.readyPromise = new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(getWsUrl(token));
      } catch (err) {
        this.readyPromise = null;
        reject(err);
        return;
      }

      this.ws.addEventListener('open', () => resolve());

      this.ws.addEventListener('error', () => {
        // `error` fires before `close` and has no useful detail in browsers.
        // We reject here only if the socket never opened; otherwise close handler takes over.
        if (this.ws?.readyState !== WebSocket.OPEN) {
          this.readyPromise = null;
          reject(new Error('WebSocket connection failed'));
        }
      });

      this.ws.addEventListener('close', () => {
        // Fail any in-flight requests so the UI can recover.
        this.pending.forEach((req) => req.onError('Connection closed'));
        this.pending.clear();
        this.ws = null;
        this.readyPromise = null;
      });

      this.ws.addEventListener('message', (event) => {
        let data: ServerMessage;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }

        const req = data.id ? this.pending.get(data.id) : undefined;
        if (!req) return;

        if (data.type === 'chunk' && typeof data.delta === 'string') {
          req.onChunk(data.delta);
        } else if (data.type === 'done') {
          this.pending.delete(data.id!);
          req.onDone(data.timestamp || new Date().toISOString());
        } else if (data.type === 'error') {
          this.pending.delete(data.id!);
          req.onError(data.message || 'Unknown error');
        }
      });
    });

    return this.readyPromise;
  }

  isOpen(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  sendMessage(
    payload: {
      message: string;
      conversationHistory: { role: string; content: string }[];
    },
    handlers: PendingRequest
  ): string {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      handlers.onError('Not connected');
      return '';
    }

    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    this.pending.set(id, handlers);

    this.ws.send(
      JSON.stringify({
        type: 'message',
        id,
        message: payload.message,
        conversationHistory: payload.conversationHistory,
      })
    );

    return id;
  }

  close() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.readyPromise = null;
    this.pending.clear();
  }
}
