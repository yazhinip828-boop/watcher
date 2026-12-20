(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const W = canvas.width;
  const H = canvas.height;
  const WALL_THICKNESS = 18;

  // HUD & Overlays
  const hudLevel = document.getElementById("hud-level");
  const hudLevelName = document.getElementById("hud-level-name");
  const hudShards = document.getElementById("hud-shards");
  const hudTotalShards = document.getElementById("hud-total-shards");
  const hudTime = document.getElementById("hud-time");
  const statusIndicator = document.getElementById("status-indicator");

  const overlayStart = document.getElementById("overlay-start");
  const overlayLose = document.getElementById("overlay-lose");
  const overlayWin = document.getElementById("overlay-win");

  const loseTitle = document.getElementById("lose-title");
  const loseReason = document.getElementById("lose-reason");
  const loseLevel = document.getElementById("lose-level");
  const loseShards = document.getElementById("lose-shards");
  const loseTime = document.getElementById("lose-time");

  const winShards = document.getElementById("win-shards");
  const winTime = document.getElementById("win-time");

  const btnStart = document.getElementById("btn-start");
  const btnRestart = document.getElementById("btn-restart");
  const btnRetry = document.getElementById("btn-retry");
  const btnPlayAgain = document.getElementById("btn-play-again");

  // Web Audio API synthesizer for horror atmosphere
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) audioCtx = new AudioCtx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  function playTone(freq, duration, type = "sine", gainVal = 0.08, slideTo = null) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function sfxShard() {
    playTone(580, 0.14, "sine", 0.09, 880);
    setTimeout(() => playTone(880, 0.18, "triangle", 0.06, 1180), 60);
  }

  function sfxUnlock() {
    playTone(440, 0.18, "triangle", 0.08, 660);
    setTimeout(() => playTone(660, 0.25, "sine", 0.08, 880), 90);
  }

  function sfxLose() {
    playTone(140, 0.45, "sawtooth", 0.12, 42);
    setTimeout(() => playTone(95, 0.5, "square", 0.08, 32), 80);
  }

  function sfxWin() {
    [440, 554, 659, 880].forEach((f, idx) => {
      setTimeout(() => playTone(f, 0.35, "sine", 0.07), idx * 90);
    });
  }

  // Five handcrafted levels
  const LEVELS = [
    {
      name: "The First Watch",
      player: { x: 90, y: 290 },
      watcher: { x: 840, y: 290, speed: 225 },
      exit: { x: 860, y: 100, r: 22 },
      shards: [
        { x: 480, y: 130 },
        { x: 480, y: 450 }
      ],
      walls: [
        { x: 310, y: 130, w: 28, h: 170 },
        { x: 620, y: 280, w: 28, h: 170 }
      ],
      hazards: []
    },
    {
      name: "The Broken Crossing",
      player: { x: 75, y: 490 },
      watcher: { x: 870, y: 90, speed: 245 },
      exit: { x: 875, y: 490, r: 22 },
      shards: [
        { x: 250, y: 110 },
        { x: 480, y: 290 },
        { x: 720, y: 110 }
      ],
      walls: [
        { x: 210, y: 190, w: 24, h: 310 },
        { x: 420, y: 80, w: 24, h: 150 },
        { x: 420, y: 350, w: 24, h: 150 },
        { x: 650, y: 190, w: 24, h: 310 }
      ],
      hazards: [
        { x: 300, y: 270, w: 70, h: 28 },
        { x: 520, y: 270, w: 70, h: 28 },
        { x: 740, y: 330, w: 75, h: 24 }
      ]
    },
    {
      name: "The Watcher's Maze",
      player: { x: 75, y: 90 },
      watcher: { x: 870, y: 490, speed: 260 },
      exit: { x: 875, y: 95, r: 22 },
      shards: [
        { x: 165, y: 485 },
        { x: 375, y: 110 },
        { x: 585, y: 485 },
        { x: 775, y: 290 }
      ],
      walls: [
        { x: 180, y: 20, w: 24, h: 370 },
        { x: 300, y: 190, w: 24, h: 370 },
        { x: 440, y: 20, w: 24, h: 370 },
        { x: 580, y: 190, w: 24, h: 240 },
        { x: 710, y: 120, w: 24, h: 350 }
      ],
      hazards: [
        { x: 225, y: 250, w: 50, h: 26 },
        { x: 490, y: 140, w: 60, h: 24 },
        { x: 630, y: 380, w: 55, h: 24 }
      ]
    },
    {
      name: "The Narrowing",
      player: { x: 70, y: 290 },
      watcher: { x: 880, y: 290, speed: 275 },
      exit: { x: 885, y: 80, r: 22 },
      shards: [
        { x: 215, y: 95 },
        { x: 215, y: 490 },
        { x: 480, y: 290 },
        { x: 720, y: 95 },
        { x: 720, y: 490 }
      ],
      walls: [
        { x: 150, y: 150, w: 180, h: 22 },
        { x: 150, y: 410, w: 180, h: 22 },
        { x: 370, y: 20, w: 22, h: 200 },
        { x: 370, y: 360, w: 22, h: 200 },
        { x: 560, y: 140, w: 22, h: 300 },
        { x: 660, y: 150, w: 180, h: 22 },
        { x: 660, y: 410, w: 180, h: 22 }
      ],
      hazards: [
        { x: 240, y: 278, w: 60, h: 24 },
        { x: 455, y: 100, w: 50, h: 24 },
        { x: 455, y: 455, w: 50, h: 24 },
        { x: 740, y: 278, w: 60, h: 24 }
      ]
    },
    {
      name: "Last Light",
      player: { x: 70, y: 500 },
      watcher: { x: 885, y: 85, speed: 295 },
      exit: { x: 885, y: 500, r: 22 },
      shards: [
        { x: 150, y: 90 },
        { x: 330, y: 495 },
        { x: 480, y: 100 },
        { x: 480, y: 290 },
        { x: 660, y: 495 },
        { x: 790, y: 100 }
      ],
      walls: [
        { x: 190, y: 20, w: 22, h: 220 },
        { x: 190, y: 340, w: 22, h: 150 },
        { x: 310, y: 140, w: 22, h: 290 },
        { x: 430, y: 20, w: 22, h: 180 },
        { x: 430, y: 380, w: 22, h: 180 },
        { x: 560, y: 160, w: 22, h: 260 },
        { x: 700, y: 20, w: 22, h: 220 },
        { x: 700, y: 340, w: 22, h: 150 }
      ],
      hazards: [
        { x: 105, y: 275, w: 55, h: 24 },
        { x: 235, y: 275, w: 50, h: 24 },
        { x: 480, y: 195, w: 55, h: 22 },
        { x: 480, y: 365, w: 55, h: 22 },
        { x: 605, y: 275, w: 65, h: 24 },
        { x: 755, y: 275, w: 65, h: 24 }
      ]
    }
  ];

  // Game state
  let state = "start"; // start | playing | lost | won
  let levelIndex = 0;
  let totalShardsCollected = 0;
  let elapsedTime = 0;
  let lastTimestamp = 0;
  let watcherTickTimer = 0;

  const keys = new Set();

  let player = { x: 0, y: 0, r: 13, speed: 245, isMoving: false };
  let watcher = { x: 0, y: 0, r: 16, speed: 225, active: false, angle: 0 };
  let exitPortal = { x: 0, y: 0, r: 22, unlocked: false };
  let shards = [];
  let walls = [];
  let hazards = [];

  function buildOuterWalls() {
    return [
      { x: 0, y: 0, w: W, h: WALL_THICKNESS },
      { x: 0, y: H - WALL_THICKNESS, w: W, h: WALL_THICKNESS },
      { x: 0, y: 0, w: WALL_THICKNESS, h: H },
      { x: W - WALL_THICKNESS, y: 0, w: WALL_THICKNESS, h: H }
    ];
  }

  function loadLevel(idx) {
    const lvl = LEVELS[idx];
    levelIndex = idx;

    player.x = lvl.player.x;
    player.y = lvl.player.y;
    player.isMoving = false;

    watcher.x = lvl.watcher.x;
    watcher.y = lvl.watcher.y;
    watcher.speed = lvl.watcher.speed;
    watcher.active = false;

    exitPortal = { x: lvl.exit.x, y: lvl.exit.y, r: lvl.exit.r, unlocked: false };
    shards = lvl.shards.map((s) => ({ x: s.x, y: s.y, r: 9, collected: false }));
    walls = [...buildOuterWalls(), ...lvl.walls];
    hazards = lvl.hazards.map((h) => ({ ...h }));

    updateHUD();
  }

  function startRun() {
    ensureAudio();
    totalShardsCollected = 0;
    elapsedTime = 0;
    state = "playing";
    overlayStart.classList.remove("active");
    overlayLose.classList.remove("active");
    overlayWin.classList.remove("active");
    loadLevel(0);
  }

  function triggerLose(reasonTitle, reasonText) {
    if (state !== "playing") return;
    state = "lost";
    sfxLose();
    loseTitle.textContent = reasonTitle;
    loseReason.textContent = reasonText;
    loseLevel.textContent = `${levelIndex + 1} / ${LEVELS.length}`;
    loseShards.textContent = String(totalShardsCollected);
    loseTime.textContent = formatTime(elapsedTime);
    overlayLose.classList.add("active");
  }

  function triggerWin() {
    state = "won";
    sfxWin();
    winShards.textContent = String(totalShardsCollected);
    winTime.textContent = formatTime(elapsedTime);
    overlayWin.classList.add("active");
  }

  function formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    const whole = Math.floor(rem);
    const tenths = Math.floor((rem - whole) * 10);
    return `${String(mins).padStart(2, "0")}:${String(whole).padStart(2, "0")}.${tenths}`;
  }

  function updateHUD() {
    const lvl = LEVELS[levelIndex];
    const collectedInLevel = shards.filter((s) => s.collected).length;
    hudLevel.textContent = `${levelIndex + 1} / ${LEVELS.length}`;
    hudLevelName.textContent = lvl.name;
    hudShards.textContent = `${collectedInLevel} / ${shards.length}`;
    hudTotalShards.textContent = String(totalShardsCollected);
    hudTime.textContent = formatTime(elapsedTime);

    if (state === "playing" && watcher.active) {
      statusIndicator.textContent = "WATCHER: ADVANCING";
      statusIndicator.className = "status-danger";
    } else {
      statusIndicator.textContent = "WATCHER: FROZEN";
      statusIndicator.className = "status-safe";
    }
  }

  // Circle vs AABB collision resolution
  function resolveCircleRect(entity, rect) {
    const closestX = Math.max(rect.x, Math.min(entity.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(entity.y, rect.y + rect.h));
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < entity.r * entity.r) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const overlap = entity.r - dist;
      entity.x += (dx / dist) * overlap;
      entity.y += (dy / dist) * overlap;
      return true;
    }
    return false;
  }

  function circleIntersectsRect(cx, cy, cr, rect) {
    const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function update(dt) {
    if (state !== "playing") return;

    elapsedTime += dt;

    // Player input
    let ix = 0;
    let iy = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iy += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;

    const prevX = player.x;
    const prevY = player.y;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      player.x += (ix / len) * player.speed * dt;
      player.y += (iy / len) * player.speed * dt;
    }

    for (const w of walls) {
      resolveCircleRect(player, w);
    }

    const movedDist = Math.hypot(player.x - prevX, player.y - prevY);
    player.isMoving = movedDist > 0.25;

    // Watcher only moves when player stops
    watcher.active = !player.isMoving;
    const dx = player.x - watcher.x;
    const dy = player.y - watcher.y;
    watcher.angle = Math.atan2(dy, dx);

    if (watcher.active) {
      const dist = Math.hypot(dx, dy) || 1;
      watcher.x += (dx / dist) * watcher.speed * dt;
      watcher.y += (dy / dist) * watcher.speed * dt;

      for (const w of walls) {
        resolveCircleRect(watcher, w);
      }

      watcherTickTimer += dt;
      if (watcherTickTimer >= 0.28) {
        watcherTickTimer = 0;
        playTone(75, 0.08, "triangle", 0.05, 55);
      }
    } else {
      watcherTickTimer = 0.2;
    }

    // Check hazards
    for (const h of hazards) {
      if (circleIntersectsRect(player.x, player.y, player.r - 2, h)) {
        triggerLose("INCINERATED", "You touched a red hazard.");
        return;
      }
    }

    // Check Watcher catch
    const watcherDist = Math.hypot(player.x - watcher.x, player.y - watcher.y);
    if (watcherDist < player.r + watcher.r - 3) {
      triggerLose("CAUGHT", "You stopped. The Watcher reached you.");
      return;
    }

    // Check shards
    for (const s of shards) {
      if (!s.collected && Math.hypot(player.x - s.x, player.y - s.y) < player.r + s.r + 3) {
        s.collected = true;
        totalShardsCollected += 1;
        sfxShard();
        if (shards.every((sh) => sh.collected)) {
          exitPortal.unlocked = true;
          sfxUnlock();
        }
      }
    }

    // Check exit
    if (exitPortal.unlocked) {
      const exitDist = Math.hypot(player.x - exitPortal.x, player.y - exitPortal.y);
      if (exitDist < player.r + exitPortal.r - 4) {
        if (levelIndex < LEVELS.length - 1) {
          loadLevel(levelIndex + 1);
        } else {
          triggerWin();
        }
        return;
      }
    }

    updateHUD();
  }

  function draw(now) {
    const t = now * 0.001;

    // Dark floor
    ctx.fillStyle = "#080a0f";
    ctx.fillRect(0, 0, W, H);

    // Subtle grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.025)";
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Exit portal
    ctx.save();
    ctx.beginPath();
    ctx.arc(exitPortal.x, exitPortal.y, exitPortal.r, 0, Math.PI * 2);
    if (exitPortal.unlocked) {
      const pulse = 0.75 + Math.sin(t * 5) * 0.25;
      ctx.fillStyle = `rgba(255, 209, 102, ${0.22 * pulse})`;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffd166";
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(120, 130, 150, 0.08)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "#485063";
      ctx.stroke();
    }
    ctx.restore();

    // Hazards
    for (const h of hazards) {
      const glow = 0.7 + Math.sin(t * 6) * 0.3;
      ctx.fillStyle = `rgba(255, 46, 76, ${0.28 * glow})`;
      ctx.fillRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8);
      ctx.fillStyle = "#ff2e4c";
      ctx.fillRect(h.x, h.y, h.w, h.h);
    }

    // Walls
    ctx.fillStyle = "#1b202e";
    ctx.strokeStyle = "#2f384f";
    ctx.lineWidth = 1.5;
    for (const w of walls) {
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    // Shards
    for (const s of shards) {
      if (s.collected) continue;
      const pulse = 1 + Math.sin(t * 4.5 + s.x) * 0.15;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(t * 1.4);
      ctx.fillStyle = "rgba(94, 242, 214, 0.2)";
      ctx.beginPath();
      ctx.arc(0, 0, s.r * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#5ef2d6";
      ctx.beginPath();
      ctx.moveTo(0, -s.r);
      ctx.lineTo(s.r * 0.85, 0);
      ctx.lineTo(0, s.r);
      ctx.lineTo(-s.r * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Player
    ctx.save();
    const pGlow = ctx.createRadialGradient(player.x, player.y, 4, player.x, player.y, 90);
    pGlow.addColorStop(0, "rgba(220, 235, 255, 0.14)");
    pGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = pGlow;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 90, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e8eefc";
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = player.isMoving ? "#5ef2d6" : "#ff2e4c";
    ctx.stroke();
    ctx.restore();

    // Watcher
    ctx.save();
    ctx.translate(watcher.x, watcher.y);
    const auraRadius = watcher.active ? 44 : 26;
    ctx.fillStyle = watcher.active ? "rgba(255, 30, 60, 0.26)" : "rgba(255, 30, 60, 0.08)";
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#14060a";
    ctx.strokeStyle = watcher.active ? "#ff1e3c" : "#701726";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, watcher.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing eye tracking player
    const eyeX = Math.cos(watcher.angle) * 5;
    const eyeY = Math.sin(watcher.angle) * 5;
    ctx.fillStyle = watcher.active ? "#ff2e4c" : "#a82438";
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Horror vignette
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, W * 0.65);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(0, 0, 0, 0.62)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    update(dt);
    draw(timestamp);
    requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
    if (e.code === "KeyR" && state !== "start") {
      startRun();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  btnStart.addEventListener("click", startRun);
  btnRestart.addEventListener("click", startRun);
  btnRetry.addEventListener("click", startRun);
  btnPlayAgain.addEventListener("click", startRun);

  loadLevel(0);
  requestAnimationFrame(loop);
})();
