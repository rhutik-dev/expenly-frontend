import { useState, useRef, useEffect } from 'react';
import { sendChatMessage } from '../services/api';
import type { ChatMessage } from '../types';
import { Send, Bot, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

// Simple markdown parser for chat messages
function parseMarkdown(text: string): (string | React.ReactNode)[] | string {
  const elements: (string | React.ReactNode)[] = [];
  let lastIndex = 0;

  // Match bold text **text**, lists, and line breaks
  const regex = /\*\*([^*]+)\*\*|^(\d+)\.\s+|^-\s+|[\n]/gm;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Add text before match
    if (match.index > lastIndex) {
      elements.push(text.substring(lastIndex, match.index));
    }

    if (match[1]) {
      // Bold text
      elements.push(
        <strong key={`bold-${match.index}`} style={{ fontWeight: 700 }}>
          {match[1]}
        </strong>
      );
    } else if (match[0] === '\n') {
      // Line break
      elements.push(<br key={`br-${match.index}`} />);
    }

    lastIndex = regex.lastIndex;
  }

  // Add remaining text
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
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: ChatMessage = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map((m) => ({ role: m.role, content: m.content }));
      const res = await sendChatMessage(userMessage.content, history);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.data.message, timestamp: res.data.timestamp },
      ]);
    } catch (err: any) {
      toast.error(err.message || 'Failed to get response');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: "Sorry, I couldn't process that. Please try again." },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const suggestions = [
    "How much did I spend last month?",
    "What are my top spending categories?",
    "Give me tips to save money",
  ];

  return (
    <div className="chat-page">
      <div className="chat-header">
        <div className="chat-header-icon">
          <Sparkles size={20} />
        </div>
        <div>
          <h1>AI Assistant</h1>
          <p className="chat-status">Online • Powered by AI</p>
        </div>
      </div>

      <div className="chat-messages">
        {messages.map((msg, i) => (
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
        ))}

        {loading && (
          <div className="chat-message assistant">
            <div className="chat-avatar">
              <Bot size={18} />
            </div>
            <div className="chat-bubble">
              <Skeleton count={3} height={20} style={{ marginBottom: '8px' }} />
            </div>
          </div>
        )}

        {messages.length <= 1 && (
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
          disabled={loading}
          id="chat-input"
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={!input.trim() || loading}
          id="chat-send-btn"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}
