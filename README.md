# ✦ Virtual Cosmos

> A 2D proximity-based virtual space where users move around and chat only when they're close to each other — simulating real-world spatial interaction online.

![Virtual Cosmos Preview](https://cosmos.video/v/5dvm-syhq-p15w/office)

---

## 🚀 Features

- **2D Canvas World** — 1400×900 pixel scrollable world rendered with HTML5 Canvas
- **Real-time Multiplayer** — Live position sync via Socket.IO (~20 updates/second)
- **Proximity Detection** — 150px radius zone; chat connects/disconnects automatically
- **Visual Connections** — Animated dashed lines between nearby users
- **Proximity Chat** — Chat panel appears only when users are within range
- **Multi-user Chat** — Chat with multiple nearby users simultaneously
- **Persistent Sessions** — User sessions stored in MongoDB (optional)
- **Space Aesthetic** — Animated starfield, glowing avatars, dark space theme
- **Smooth Camera** — Camera follows your character with lerp interpolation

---

## 🛠 Tech Stack

| Layer | Technology | Why |
|-------|------------|-----|
| Frontend | React 18 + Vite | Fast dev, component-based UI |
| Canvas | HTML5 Canvas API | Reliable, no extra dependency issues |
| Styling | Pure CSS with CSS variables | No build-time Tailwind issues |
| Real-time | Socket.IO Client | Bidirectional event-based comms |
| Backend | Node.js + Express | Simple, performant server |
| Real-time server | Socket.IO | Industry standard for multiplayer |
| Database | MongoDB + Mongoose | Session persistence (optional) |

---

## 📦 Setup & Installation

### Prerequisites
- Node.js v18+
- npm v9+
- MongoDB (optional — runs in-memory if not available)

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/rakshanayak24/virtual-cosmos.git
cd virtual-cosmos

# 2. Install all dependencies
npm run install:all

# 3. Start the server (Terminal 1)
cd server
npm install
npm run dev      # development with nodemon
# OR
npm start        # production

# 4. Start the client (Terminal 2)
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in **two or more browser tabs** to test multiplayer.

---

## ⚙️ Environment Variables

### Server (`server/.env`)
```env
PORT=3001
MONGO_URI=mongodb://localhost:27017/virtual-cosmos
```

### Client (`client/.env`)
```env
VITE_SERVER_URL=http://localhost:3001
```

---

## 🎮 Controls

| Key | Action |
|-----|--------|
| `W` / `↑` | Move up |
| `S` / `↓` | Move down |
| `A` / `←` | Move left |
| `D` / `→` | Move right |

---

## 🏗 Architecture

```
virtual-cosmos/
├── server/
│   ├── index.js          # Express + Socket.IO server
│   └── package.json
├── client/
│   ├── src/
│   │   ├── App.jsx               # Root component, socket state
│   │   ├── App.css               # Global styles
│   │   ├── main.jsx              # React entry point
│   │   └── components/
│   │       ├── CosmosCanvas.jsx  # HTML5 Canvas world rendering
│   │       ├── ChatPanel.jsx     # Proximity chat UI
│   │       ├── HUD.jsx           # Status overlay
│   │       └── LandingScreen.jsx # Join screen
│   ├── index.html
│   └── vite.config.js
└── README.md
```

---

## 🔌 Socket.IO Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `user:join` | `{ username }` | Join the cosmos |
| `user:move` | `{ x, y }` | Update position |
| `chat:message` | `{ text, targetId }` | Send a message |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `user:self` | User object | Your initial user data |
| `users:update` | Array of users | Full user list refresh |
| `proximity:connect` | `{ userId, username, color }` | Someone entered your radius |
| `proximity:disconnect` | `{ userId }` | Someone left your radius |
| `chat:message` | Message object | Incoming chat message |

---

## 🧠 Proximity Detection Logic

```
Server-side on every user:move event:

1. Get new position
2. For each other user in the world:
   distance = sqrt((x1-x2)² + (y1-y2)²)
   
3. If distance < PROXIMITY_RADIUS (150px):
   → If NOT already connected: emit proximity:connect to both
   
4. If distance >= PROXIMITY_RADIUS:
   → If WAS connected: emit proximity:disconnect to both
   
5. Update connection lists for both users
6. Broadcast updated user list to all
```

---

## 🌟 Bonus Features

- **Smooth camera lerp** — Camera glides to follow your character
- **World boundaries** — Can't walk outside the cosmos
- **Auto-select chat** — Chat opens automatically with first nearby user
- **Animated proximity rings** — Pulsing visual radius indicator
- **Connection lines** — Dashed gradient lines between connected users
- **Notifications** — Toast notifications for connect/disconnect events
- **Multi-user chat** — Switch between multiple nearby conversations
- **Session persistence** — MongoDB stores join time, last position, connections

---

## 📹 Demo

[Link to demo video]

---

## 📬 Submission

Submitted to: https://forms.gle/GtkmYbjw4FVkrCzB8
