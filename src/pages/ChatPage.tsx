import { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../types';
import { Send, Bot, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';
import { streamChatMessage } from '../services/api';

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
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        "Hi! 👋 I'm your AI financial assistant. How can I help you manage your finances today?",
    },
  ]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Stop any in-flight reply when leaving the page.
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const updateLastReply = (update: (reply: ChatMessage) => ChatMessage) => {
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      return last?.role === 'assistant' ? [...prev.slice(0, -1), update(last)] : prev;
    });
  };

  const handleSend = async () => {
    if (!input.trim() || streaming) return;

    const userText = input.trim();
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    const controller = new AbortController();
    abortRef.current = controller;

    // Append user message + an empty assistant placeholder to stream into
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userText },
      { role: 'assistant', content: '' },
    ]);
    setInput('');
    setStreaming(true);

    try {
      const timestamp = await streamChatMessage(
        userText,
        history,
        (delta) => updateLastReply((reply) => ({ ...reply, content: reply.content + delta })),
        controller.signal
      );
      updateLastReply((reply) => ({ ...reply, timestamp }));
      setTimeout(() => inputRef.current?.focus(), 50);
    } catch (err) {
      if (controller.signal.aborted) return;
      toast.error(err instanceof Error ? err.message : 'Failed to get response');
      updateLastReply((reply) =>
        reply.content === ''
          ? { ...reply, content: "Sorry, I couldn't process that. Please try again." }
          : reply
      );
    } finally {
      setStreaming(false);
    }
  };

  const suggestions = [
    "How much did I spend last month?",
    "What are my top spending categories?",
    "Give me tips to save money",
  ];

  const lastMessage = messages[messages.length - 1];
  const isStreamingIntoLast =
    streaming && lastMessage?.role === 'assistant' && lastMessage.content === '';

  const statusText = streaming ? 'Typing…' : 'Online';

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
          placeholder="Ask about your expenses..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          disabled={streaming}
          id="chat-input"
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={!input.trim() || streaming}
          id="chat-send-btn"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}
