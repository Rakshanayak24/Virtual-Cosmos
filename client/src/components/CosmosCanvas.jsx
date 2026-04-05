import React, { useEffect, useRef, useCallback } from "react";

const WORLD_WIDTH = 1400;
const WORLD_HEIGHT = 900;
const MOVE_SPEED = 4;
const PLAYER_RADIUS = 22;
const GRID_SIZE = 60;

// Keyboard state (outside component to avoid re-renders)
const keys = {};

export default function CosmosCanvas({
  selfUser,
  allUsers,
  proximityRadius,
  onMove,
  onUserClick,
}) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const posRef = useRef({ x: 0, y: 0 });
  const cameraRef = useRef({ x: 0, y: 0 });
  const lastMoveRef = useRef(0);

  // ── Key listeners ────────────────────────────────────────────────────────────
  useEffect(() => {
    const onDown = (e) => {
      keys[e.key] = true;
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))
        e.preventDefault();
    };
    const onUp = (e) => { keys[e.key] = false; };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  // ── Sync position when selfUser arrives ─────────────────────────────────────
  useEffect(() => {
    if (selfUser?.position) {
      posRef.current = { ...selfUser.position };
    }
  }, [selfUser?.id]);

  // ── Click handler ────────────────────────────────────────────────────────────
  const handleClick = useCallback((e) => {
    if (!canvasRef.current || !onUserClick) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left + cameraRef.current.x;
    const my = e.clientY - rect.top + cameraRef.current.y;
    for (const user of allUsers) {
      if (user.id === selfUser?.id) continue;
      const dx = user.position.x - mx;
      const dy = user.position.y - my;
      if (Math.sqrt(dx * dx + dy * dy) < PLAYER_RADIUS + 10) {
        onUserClick(user.id);
        return;
      }
    }
  }, [allUsers, selfUser, onUserClick]);

  // ── Main render loop ─────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    // Resize canvas to window
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Build star field once
    const stars = Array.from({ length: 80 }, () => ({
      x: Math.random() * WORLD_WIDTH,
      y: Math.random() * WORLD_HEIGHT,
      r: Math.random() * 1.5 + 0.3,
      a: Math.random() * 0.6 + 0.2,
    }));

    const loop = (ts) => {
      // ── Movement ──────────────────────────────────────────────────────────
      let moved = false;
      if (keys["ArrowLeft"] || keys["a"] || keys["A"]) { posRef.current.x -= MOVE_SPEED; moved = true; }
      if (keys["ArrowRight"] || keys["d"] || keys["D"]) { posRef.current.x += MOVE_SPEED; moved = true; }
      if (keys["ArrowUp"] || keys["w"] || keys["W"]) { posRef.current.y -= MOVE_SPEED; moved = true; }
      if (keys["ArrowDown"] || keys["s"] || keys["S"]) { posRef.current.y += MOVE_SPEED; moved = true; }

      // Clamp
      posRef.current.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_WIDTH - PLAYER_RADIUS, posRef.current.x));
      posRef.current.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_HEIGHT - PLAYER_RADIUS, posRef.current.y));

      // Throttle socket emissions to ~20/s
      if (moved && ts - lastMoveRef.current > 50) {
        onMove({ ...posRef.current });
        lastMoveRef.current = ts;
      }

      // ── Camera (center on self) ────────────────────────────────────────────
      const targetCamX = posRef.current.x - canvas.width / 2;
      const targetCamY = posRef.current.y - canvas.height / 2;
      cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.08;
      cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.08;
      cameraRef.current.x = Math.max(0, Math.min(WORLD_WIDTH - canvas.width, cameraRef.current.x));
      cameraRef.current.y = Math.max(0, Math.min(WORLD_HEIGHT - canvas.height, cameraRef.current.y));

      const cx = cameraRef.current.x;
      const cy = cameraRef.current.y;

      // ── Clear ──────────────────────────────────────────────────────────────
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // ── Background ────────────────────────────────────────────────────────
      const bgGrad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 0,
        canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height)
      );
      bgGrad.addColorStop(0, "#0f0f1e");
      bgGrad.addColorStop(1, "#050508");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(-cx, -cy);

      // ── World border ──────────────────────────────────────────────────────
      ctx.strokeStyle = "rgba(124,58,237,0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.strokeRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      ctx.setLineDash([]);

      // ── Grid ──────────────────────────────────────────────────────────────
      ctx.strokeStyle = "rgba(255,255,255,0.025)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= WORLD_WIDTH; x += GRID_SIZE) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_HEIGHT); ctx.stroke();
      }
      for (let y = 0; y <= WORLD_HEIGHT; y += GRID_SIZE) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_WIDTH, y); ctx.stroke();
      }

      // ── Stars ─────────────────────────────────────────────────────────────
      for (const s of stars) {
        ctx.globalAlpha = s.a;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // ── Proximity rings + connections ─────────────────────────────────────
      const selfPos = posRef.current;
      for (const user of allUsers) {
        if (user.id === selfUser?.id) continue;
        const dx = user.position.x - selfPos.x;
        const dy = user.position.y - selfPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < proximityRadius) {
          // Connection line
          const grad = ctx.createLinearGradient(selfPos.x, selfPos.y, user.position.x, user.position.y);
          grad.addColorStop(0, "rgba(124,58,237,0.4)");
          grad.addColorStop(1, `${user.color}55`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(selfPos.x, selfPos.y);
          ctx.lineTo(user.position.x, user.position.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Self proximity ring
      ctx.strokeStyle = "rgba(124,58,237,0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(selfPos.x, selfPos.y, proximityRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Pulsing inner ring
      const pulseScale = 0.85 + Math.sin(ts / 800) * 0.1;
      ctx.strokeStyle = "rgba(124,58,237,0.06)";
      ctx.beginPath();
      ctx.arc(selfPos.x, selfPos.y, proximityRadius * pulseScale, 0, Math.PI * 2);
      ctx.stroke();

      // ── Draw other users ──────────────────────────────────────────────────
      for (const user of allUsers) {
        if (user.id === selfUser?.id) continue;
        drawAvatar(ctx, user.position.x, user.position.y, user.color, user.avatar, user.username, false);
      }

      // ── Draw self ─────────────────────────────────────────────────────────
      if (selfUser) {
        drawAvatar(ctx, selfPos.x, selfPos.y, selfUser.color, selfUser.avatar, selfUser.username + " (you)", true);
      }

      ctx.restore();

      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [selfUser, allUsers, proximityRadius, onMove]);

  return (
    <canvas
      ref={canvasRef}
      style={{ display: "block", cursor: "crosshair" }}
      onClick={handleClick}
    />
  );
}

function drawAvatar(ctx, x, y, color, emoji, username, isSelf) {
  // Glow
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = isSelf ? 20 : 12;

  // Outer ring
  ctx.beginPath();
  ctx.arc(x, y, PLAYER_RADIUS + 4, 0, Math.PI * 2);
  ctx.strokeStyle = isSelf ? color : color + "88";
  ctx.lineWidth = isSelf ? 2.5 : 1.5;
  ctx.stroke();

  // Fill circle
  const grad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, PLAYER_RADIUS);
  grad.addColorStop(0, color + "cc");
  grad.addColorStop(1, color + "44");
  ctx.beginPath();
  ctx.arc(x, y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.restore();

  // Emoji avatar
  ctx.font = "18px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, x, y);

  // Username label
  ctx.font = isSelf ? "bold 11px 'Space Mono', monospace" : "11px 'Space Mono', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = isSelf ? "#fff" : "#cbd5e1";
  ctx.fillText(username, x, y + PLAYER_RADIUS + 6);
}
