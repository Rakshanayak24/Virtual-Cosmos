import React, { useState, useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";
import CosmosCanvas from "./components/CosmosCanvas";
import ChatPanel from "./components/ChatPanel";
import LandingScreen from "./components/LandingScreen";
import HUD from "./components/HUD";
import "./App.css";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3001";
const PROXIMITY_RADIUS = 150;

export default function App() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [joined, setJoined] = useState(false);
  const [selfUser, setSelfUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [proximityUsers, setProximityUsers] = useState(new Map()); // id -> user info
  const [chatMessages, setChatMessages] = useState(new Map()); // userId -> messages[]
  const [activeChatId, setActiveChatId] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // ── Connect socket ──────────────────────────────────────────────────────────
  useEffect(() => {
    socketRef.current = io(SERVER_URL, { transports: ["websocket", "polling"] });
    const socket = socketRef.current;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("user:self", (user) => {
      setSelfUser(user);
    });

    socket.on("users:update", (users) => {
      setAllUsers(users);
    });

    socket.on("proximity:connect", (data) => {
      setProximityUsers((prev) => {
        const next = new Map(prev);
        next.set(data.userId, data);
        return next;
      });
      addNotification(`🤝 ${data.username} is nearby — chat enabled!`, data.color);
      // Auto-select chat if first connection
      setActiveChatId((prev) => prev || data.userId);
    });

    socket.on("proximity:disconnect", (data) => {
      setProximityUsers((prev) => {
        const next = new Map(prev);
        next.delete(data.userId);
        return next;
      });
      setActiveChatId((prev) => (prev === data.userId ? null : prev));
      addNotification(`👋 Connection lost — move closer to reconnect`, "#888");
    });

    socket.on("chat:message", (msg) => {
      const peerId = msg.senderId === socketRef.current?.id ? msg.targetId : msg.senderId;
      setChatMessages((prev) => {
        const next = new Map(prev);
        const existing = next.get(peerId) || [];
        next.set(peerId, [...existing, msg]);
        return next;
      });
    });

    return () => socket.disconnect();
  }, []);

  const addNotification = (text, color = "#4ECDC4") => {
    const id = Date.now();
    setNotifications((prev) => [...prev, { id, text, color }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 3500);
  };

  // ── Join Cosmos ─────────────────────────────────────────────────────────────
  const handleJoin = (username) => {
    socketRef.current?.emit("user:join", { username });
    setJoined(true);
  };

  // ── Movement ─────────────────────────────────────────────────────────────────
  const handleMove = useCallback((position) => {
    socketRef.current?.emit("user:move", position);
  }, []);

  // ── Send message ─────────────────────────────────────────────────────────────
  const handleSendMessage = (text) => {
    if (!activeChatId || !text.trim()) return;
    socketRef.current?.emit("chat:message", { text, targetId: activeChatId });
  };

  if (!joined) {
    return <LandingScreen onJoin={handleJoin} connected={connected} />;
  }

  return (
    <div className="cosmos-app">
      {/* Main canvas */}
      <CosmosCanvas
        selfUser={selfUser}
        allUsers={allUsers}
        proximityRadius={PROXIMITY_RADIUS}
        onMove={handleMove}
        onUserClick={(userId) => {
          if (proximityUsers.has(userId)) setActiveChatId(userId);
        }}
      />

      {/* HUD overlay */}
      <HUD
        selfUser={selfUser}
        connected={connected}
        proximityCount={proximityUsers.size}
        totalUsers={allUsers.length}
      />

      {/* Proximity notifications */}
      <div className="notifications">
        {notifications.map((n) => (
          <div key={n.id} className="notification" style={{ borderLeft: `3px solid ${n.color}` }}>
            {n.text}
          </div>
        ))}
      </div>

      {/* Chat panel */}
      {proximityUsers.size > 0 && (
        <ChatPanel
          selfId={selfUser?.id}
          proximityUsers={Array.from(proximityUsers.values())}
          activeChatId={activeChatId}
          onSelectChat={setActiveChatId}
          messages={chatMessages.get(activeChatId) || []}
          onSendMessage={handleSendMessage}
        />
      )}

      {/* Controls hint */}
      <div className="controls-hint">
        <span>WASD / Arrow Keys to move</span>
        <span>•</span>
        <span>Move close to others to chat</span>
      </div>
    </div>
  );
}
