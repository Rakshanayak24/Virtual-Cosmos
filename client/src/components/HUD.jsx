import React from "react";
import "./HUD.css";

export default function HUD({ selfUser, connected, proximityCount, totalUsers }) {
  return (
    <div className="hud">
      <div className="hud-left">
        <div className="hud-logo">✦ Virtual Cosmos</div>
        {selfUser && (
          <div className="hud-user">
            <span className="hud-avatar">{selfUser.avatar}</span>
            <span className="hud-name" style={{ color: selfUser.color }}>
              {selfUser.username}
            </span>
          </div>
        )}
      </div>

      <div className="hud-right">
        <div className={`hud-status ${connected ? "connected" : "disconnected"}`}>
          <span className="hud-dot" />
          <span>{connected ? "Online" : "Offline"}</span>
        </div>
        <div className="hud-stat">
          <span className="hud-stat-val">{totalUsers}</span>
          <span className="hud-stat-label">explorers</span>
        </div>
        {proximityCount > 0 && (
          <div className="hud-nearby">
            <span>🤝</span>
            <span>{proximityCount} nearby</span>
          </div>
        )}
      </div>
    </div>
  );
}
