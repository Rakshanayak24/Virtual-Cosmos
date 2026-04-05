const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

// ─── MongoDB Connection (optional – graceful fallback) ────────────────────────
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/virtual-cosmos";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(() => console.log("⚠️  MongoDB not connected – running in memory mode"));

// ─── Mongoose Schema ──────────────────────────────────────────────────────────
const sessionSchema = new mongoose.Schema({
  socketId: String,
  userId: String,
  username: String,
  avatar: String,
  color: String,
  position: { x: Number, y: Number },
  connectedTo: [String],
  joinedAt: { type: Date, default: Date.now },
  lastSeen: { type: Date, default: Date.now },
});

const Session = mongoose.model("Session", sessionSchema);

// ─── In-memory User Store ────────────────────────────────────────────────────
// Key: socketId, Value: user object
const users = new Map();

// ─── Config ──────────────────────────────────────────────────────────────────
const PROXIMITY_RADIUS = 150; // pixels
const WORLD_WIDTH = 1400;
const WORLD_HEIGHT = 900;

const AVATAR_COLORS = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7",
  "#DDA0DD", "#98D8C8", "#F7DC6F", "#BB8FCE", "#85C1E9",
];

const AVATAR_EMOJIS = ["🐱", "🦊", "🐼", "🦁", "🐸", "🦄", "🐶", "🐯", "🐨", "🦋"];

function getRandomSpawnPosition() {
  return {
    x: Math.floor(100 + Math.random() * (WORLD_WIDTH - 200)),
    y: Math.floor(100 + Math.random() * (WORLD_HEIGHT - 200)),
  };
}

function getDistance(pos1, pos2) {
  return Math.sqrt(Math.pow(pos1.x - pos2.x, 2) + Math.pow(pos1.y - pos2.y, 2));
}

function getUsersInProximity(userId) {
  const user = users.get(userId);
  if (!user) return [];
  const nearby = [];
  for (const [id, other] of users.entries()) {
    if (id === userId) continue;
    const dist = getDistance(user.position, other.position);
    if (dist < PROXIMITY_RADIUS) nearby.push({ id, distance: dist });
  }
  return nearby;
}

function broadcastUserList() {
  const userList = Array.from(users.values()).map((u) => ({
    id: u.id,
    username: u.username,
    avatar: u.avatar,
    color: u.color,
    position: u.position,
    connectedTo: u.connectedTo,
  }));
  io.emit("users:update", userList);
}

// ─── Socket.IO Logic ──────────────────────────────────────────────────────────
io.on("connection", (socket) => {
  console.log(`🔌 Socket connected: ${socket.id}`);

  // ── Join ────────────────────────────────────────────────────────────────────
  socket.on("user:join", async (data) => {
    const idx = users.size % AVATAR_COLORS.length;
    const user = {
      id: socket.id,
      username: data.username || `Explorer_${socket.id.slice(0, 4)}`,
      avatar: AVATAR_EMOJIS[idx % AVATAR_EMOJIS.length],
      color: AVATAR_COLORS[idx],
      position: getRandomSpawnPosition(),
      connectedTo: [],
    };

    users.set(socket.id, user);

    // Persist to MongoDB if connected
    try {
      await Session.create({
        socketId: socket.id,
        userId: socket.id,
        username: user.username,
        avatar: user.avatar,
        color: user.color,
        position: user.position,
      });
    } catch (_) {}

    socket.emit("user:self", user);
    broadcastUserList();
    console.log(`👤 ${user.username} joined at (${user.position.x}, ${user.position.y})`);
  });

  // ── Movement ─────────────────────────────────────────────────────────────────
  socket.on("user:move", async (position) => {
    const user = users.get(socket.id);
    if (!user) return;

    // Clamp to world bounds
    user.position = {
      x: Math.max(20, Math.min(WORLD_WIDTH - 20, position.x)),
      y: Math.max(20, Math.min(WORLD_HEIGHT - 20, position.y)),
    };

    // ── Proximity Detection ──────────────────────────────────────────────────
    const previousConnections = new Set(user.connectedTo);
    const nowNearby = new Set(getUsersInProximity(socket.id).map((u) => u.id));

    // Newly connected users
    for (const otherId of nowNearby) {
      if (!previousConnections.has(otherId)) {
        const other = users.get(otherId);
        if (!other) continue;

        // Add to each other's connection list
        user.connectedTo.push(otherId);
        if (!other.connectedTo.includes(socket.id)) {
          other.connectedTo.push(socket.id);
        }

        // Notify both parties
        socket.emit("proximity:connect", { userId: otherId, username: other.username, color: other.color });
        io.to(otherId).emit("proximity:connect", { userId: socket.id, username: user.username, color: user.color });

        console.log(`🤝 ${user.username} ↔ ${other.username} connected`);
      }
    }

    // Newly disconnected users
    for (const otherId of previousConnections) {
      if (!nowNearby.has(otherId)) {
        const other = users.get(otherId);

        // Remove from connection lists
        user.connectedTo = user.connectedTo.filter((id) => id !== otherId);
        if (other) {
          other.connectedTo = other.connectedTo.filter((id) => id !== socket.id);
          io.to(otherId).emit("proximity:disconnect", { userId: socket.id });
        }

        socket.emit("proximity:disconnect", { userId: otherId });
        console.log(`👋 ${user.username} ↔ ${other?.username || otherId} disconnected`);
      }
    }

    // Update MongoDB
    try {
      await Session.updateOne(
        { socketId: socket.id },
        { position: user.position, lastSeen: new Date(), connectedTo: user.connectedTo }
      );
    } catch (_) {}

    broadcastUserList();
  });

  // ── Chat ─────────────────────────────────────────────────────────────────────
  socket.on("chat:message", (data) => {
    const user = users.get(socket.id);
    if (!user) return;

    const message = {
      id: `${Date.now()}-${Math.random()}`,
      senderId: socket.id,
      senderName: user.username,
      senderColor: user.color,
      senderAvatar: user.avatar,
      text: data.text,
      timestamp: new Date().toISOString(),
      targetId: data.targetId,
    };

    // Send to target user and back to sender
    io.to(data.targetId).emit("chat:message", message);
    socket.emit("chat:message", message);
  });

  // ── Disconnect ────────────────────────────────────────────────────────────
  socket.on("disconnect", async () => {
    const user = users.get(socket.id);
    if (!user) return;

    // Notify all connected users
    for (const otherId of user.connectedTo) {
      const other = users.get(otherId);
      if (other) {
        other.connectedTo = other.connectedTo.filter((id) => id !== socket.id);
        io.to(otherId).emit("proximity:disconnect", { userId: socket.id });
      }
    }

    users.delete(socket.id);

    try {
      await Session.updateOne({ socketId: socket.id }, { lastSeen: new Date() });
    } catch (_) {}

    broadcastUserList();
    console.log(`❌ ${user.username} disconnected`);
  });
});

// ─── REST Endpoints ───────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    users: users.size,
    uptime: process.uptime(),
  });
});

app.get("/api/users", (req, res) => {
  const userList = Array.from(users.values());
  res.json(userList);
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 Virtual Cosmos Server running on port ${PORT}`);
  console.log(`🌍 World size: ${WORLD_WIDTH}x${WORLD_HEIGHT}`);
  console.log(`📡 Proximity radius: ${PROXIMITY_RADIUS}px`);
});
