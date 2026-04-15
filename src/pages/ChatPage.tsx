import { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../types';
import { Send, Bot, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { ChatSocket } from '../services/chatSocket';
import { useAuth } from '../context/AuthContext';

// Simple markdown parser for chat messages
function parseMarkdown(text: string): (string | React.ReactNode)[] | string {
  const elements: (string | React.ReactNode)[] = [];
  let lastIndex = 0;

  const regex = /\*\*([^*]+)\*\*|^(\d+)\.\s+|^-\s+|[\n]/gm;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      elements.push(text.substring(lastIndex, match.index));
    }

    if (match[1]) {
      elements.push(
        <strong key={`bold-${match.index}`} style={{ fontWeight: 700 }}>
          {match[1]}
        </strong>
      );
    } else if (match[0] === '\n') {
      elements.push(<br key={`br-${match.index}`} />);
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    elements.push(text.substring(lastIndex));
  }

  return elements.length > 0 ? elements : text;
}

export default function ChatPage() {
  const { token } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        "Hi! 👋 I'm your AI financial assistant. How can I help you manage your finances today?",
    },
  ]);
  const [input, setInput] = useState('');
  const [connecting, setConnecting] = useState(true);
  const [streaming, setStreaming] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const socketRef = useRef<ChatSocket | null>(null);

  // Establish WebSocket connection on mount.
  // A cancelled flag prevents the StrictMode double-invoke dev cycle from
  // surfacing a spurious "connection failed" toast: when React unmounts the
  // first effect instance immediately after mount, we close that aborted
  // socket and ignore its rejection.
  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    const socket = new ChatSocket();
    socketRef.current = socket;

    setConnecting(true);
    socket
      .connect(token)
      .then(() => {
        if (cancelled) return;
        setSocketReady(true);
        setConnecting(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setConnecting(false);
        setSocketReady(false);
        toast.error(err.message || 'Failed to connect to chat');
      });

    return () => {
      cancelled = true;
      socket.close();
      socketRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || streaming) return;
    const socket = socketRef.current;
    if (!socket || !socket.isOpen()) {
      toast.error('Not connected to chat server');
      return;
    }

    const userText = input.trim();
    const history = messages.map((m) => ({ role: m.role, content: m.content }));

    // Append user message + an empty assistant placeholder to stream into
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userText },
      { role: 'assistant', content: '' },
    ]);
    setInput('');
    setStreaming(true);

    socket.sendMessage(
      { message: userText, conversationHistory: history },
      {
        onChunk: (delta) => {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === 'assistant') {
              next[next.length - 1] = { ...last, content: last.content + delta };
            }
            return next;
          });
        },
        onDone: (timestamp) => {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === 'assistant') {
              next[next.length - 1] = { ...last, timestamp };
            }
            return next;
          });
          setStreaming(false);
          setTimeout(() => inputRef.current?.focus(), 50);
        },
        onError: (message) => {
          toast.error(message || 'Failed to get response');
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === 'assistant' && last.content === '') {
              next[next.length - 1] = {
                ...last,
                content: "Sorry, I couldn't process that. Please try again.",
              };
            }
            return next;
          });
          setStreaming(false);
        },
      }
    );
  };

  const suggestions = [
    "How much did I spend last month?",
    "What are my top spending categories?",
    "Give me tips to save money",
  ];

  const lastMessage = messages[messages.length - 1];
  const isStreamingIntoLast =
    streaming && lastMessage?.role === 'assistant' && lastMessage.content === '';

  const statusText = connecting
    ? 'Connecting…'
    : socketReady
    ? 'Online • Streaming via WebSocket'
    : 'Disconnected';

  return (
    <div className="chat-page">
      <div className="chat-header">
        <div className="chat-header-icon">
          <Sparkles size={20} />
        </div>
        <div>
          <h1>AI Assistant</h1>
          <p className="chat-status">{statusText}</p>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((msg, i) => {
          const isLast = i === messages.length - 1;
          const showEmptyPlaceholder =
            isLast && msg.role === 'assistant' && msg.content === '' && streaming;
          if (showEmptyPlaceholder) {
            return (
              <div key={i} className="chat-message assistant">
                <div className="chat-avatar">
                  <Bot size={18} />
                </div>
                <div className="chat-bubble">
                  <Skeleton count={3} height={20} style={{ marginBottom: '8px' }} />
                </div>
              </div>
            );
          }
          return (
            <div key={i} className={`chat-message ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="chat-avatar">
                  <Bot size={18} />
                </div>
              )}
              <div className="chat-bubble">
                <p>{parseMarkdown(msg.content)}</p>
              </div>
            </div>
          );
        })}

        {messages.length <= 1 && !isStreamingIntoLast && (
          <div className="chat-suggestions">
            {suggestions.map((s, i) => (
              <button
                key={i}
                className="suggestion-chip"
                onClick={() => {
                  setInput(s);
                  setTimeout(() => inputRef.current?.focus(), 100);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-bar">
        <input
          ref={inputRef}
          type="text"
          placeholder={
            connecting
              ? 'Connecting…'
              : socketReady
              ? 'Ask about your expenses...'
              : 'Disconnected'
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          disabled={connecting || !socketReady || streaming}
          id="chat-input"
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={!input.trim() || !socketReady || streaming}
          id="chat-send-btn"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}
