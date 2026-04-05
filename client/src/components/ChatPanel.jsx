import React, { useState, useEffect, useRef } from "react";
import "./ChatPanel.css";

export default function ChatPanel({
  selfId,
  proximityUsers,
  activeChatId,
  onSelectChat,
  messages,
  onSendMessage,
}) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSendMessage(input.trim());
    setInput("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const activeUser = proximityUsers.find((u) => u.userId === activeChatId);

  return (
    <div className="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-info">
          <div className="chat-title">Nearby</div>
          <div className="chat-subtitle">{proximityUsers.length} in range</div>
        </div>
        <div className="chat-pulse" />
      </div>

      {/* Contacts */}
      {proximityUsers.length > 1 && (
        <div className="chat-contacts">
          {proximityUsers.map((u) => (
            <button
              key={u.userId}
              className={`contact-btn ${activeChatId === u.userId ? "active" : ""}`}
              onClick={() => onSelectChat(u.userId)}
              style={{ "--accent": u.color }}
            >
              <span className="contact-dot" style={{ background: u.color }} />
              <span className="contact-name">{u.username}</span>
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">💬</div>
            <p>Say hello to {activeUser?.username || "nearby users"}!</p>
            <p className="chat-empty-sub">Messages disappear when you move apart</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.senderId === selfId;
            return (
              <div key={msg.id} className={`message ${isSelf ? "message-self" : "message-other"}`}>
                {!isSelf && (
                  <div className="message-avatar" style={{ background: msg.senderColor + "33", border: `1px solid ${msg.senderColor}` }}>
                    {msg.senderAvatar}
                  </div>
                )}
                <div className="message-content">
                  {!isSelf && (
                    <div className="message-name" style={{ color: msg.senderColor }}>
                      {msg.senderName}
                    </div>
                  )}
                  <div
                    className="message-bubble"
                    style={isSelf ? {} : { borderLeft: `2px solid ${msg.senderColor}` }}
                  >
                    {msg.text}
                  </div>
                  <div className="message-time">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <input
          ref={inputRef}
          className="chat-input"
          type="text"
          placeholder={`Message ${activeUser?.username || "nearby"}...`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={300}
        />
        <button className="chat-send" onClick={handleSend} disabled={!input.trim()}>
          ➤
        </button>
      </div>
    </div>
  );
}
