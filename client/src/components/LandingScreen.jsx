import React, { useState } from "react";
import "./LandingScreen.css";

export default function LandingScreen({ onJoin, connected }) {
  const [username, setUsername] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username.trim()) onJoin(username.trim());
  };

  return (
    <div className="landing">
      <div className="stars" />
      <div className="stars2" />
      <div className="stars3" />

      <div className="landing-card">
        <div className="landing-logo">✦</div>
        <h1 className="landing-title">Virtual Cosmos</h1>
        <p className="landing-sub">
          A proximity-based virtual space. Move close to others — conversations begin.
        </p>

        <form className="landing-form" onSubmit={handleSubmit}>
          <input
            className="landing-input"
            type="text"
            placeholder="Enter your name..."
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={20}
            autoFocus
          />
          <button
            className="landing-btn"
            type="submit"
            disabled={!username.trim() || !connected}
          >
            {connected ? "Enter Cosmos" : "Connecting..."}
          </button>
        </form>

        <div className="landing-features">
          <div className="feature">
            <span>🚀</span>
            <span>Move with WASD</span>
          </div>
          <div className="feature">
            <span>🤝</span>
            <span>Proximity chat</span>
          </div>
          <div className="feature">
            <span>⚡</span>
            <span>Real-time sync</span>
          </div>
        </div>
      </div>
    </div>
  );
}
