const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreValue = document.getElementById("scoreValue");
const bestValue = document.getElementById("bestValue");
const finalScore = document.getElementById("finalScore");
const startOverlay = document.getElementById("startOverlay");
const pauseOverlay = document.getElementById("pauseOverlay");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const resumeButton = document.getElementById("resumeButton");
const pauseButton = document.getElementById("pauseButton");

const keys = new Set();
const player = { x: 0, y: 0, radius: 16, speed: 270, trail: [] };
const hazards = [];
const particles = [];
let orbs = [];

let state = "start";
let score = 0;
let best = Number(localStorage.getItem("neonDriftBest") || 0);
let elapsed = 0;
let spawnTimer = 0;
let lastTime = performance.now();

bestValue.textContent = formatScore(best);

function formatScore(value) {
  return Math.floor(value).toString().padStart(4, "0");
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  if (!player.x) {
    player.x = rect.width / 2;
    player.y = rect.height / 2;
  }
  player.x = Math.min(player.x, rect.width - player.radius);
  player.y = Math.min(player.y, rect.height - player.radius);
}

function resetGame() {
  const rect = canvas.getBoundingClientRect();
  player.x = rect.width / 2;
  player.y = rect.height * 0.72;
  player.trail = [];
  hazards.length = 0;
  particles.length = 0;
  orbs = [];
  score = 0;
  elapsed = 0;
  spawnTimer = 0;
  scoreValue.textContent = "0000";
  spawnOrb();
}

function startGame() {
  resetGame();
  state = "playing";
  startOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  pauseOverlay.classList.add("hidden");
  pauseButton.textContent = "II";
  lastTime = performance.now();
}

function togglePause() {
  if (state === "playing") {
    state = "paused";
    pauseOverlay.classList.remove("hidden");
    pauseButton.textContent = ">";
  } else if (state === "paused") {
    state = "playing";
    pauseOverlay.classList.add("hidden");
    pauseButton.textContent = "II";
    lastTime = performance.now();
  }
}

function endGame() {
  state = "gameover";
  if (score > best) {
    best = Math.floor(score);
    localStorage.setItem("neonDriftBest", best);
  }
  bestValue.textContent = formatScore(best);
  finalScore.textContent = formatScore(score);
  gameOverOverlay.classList.remove("hidden");
}

function spawnOrb() {
  const rect = canvas.getBoundingClientRect();
  orbs = [{
    x: 40 + Math.random() * (rect.width - 80),
    y: 70 + Math.random() * (rect.height - 120),
    radius: 9,
    pulse: Math.random() * Math.PI * 2
  }];
}

function spawnHazard() {
  const rect = canvas.getBoundingClientRect();
  const side = Math.floor(Math.random() * 4);
  const radius = 14 + Math.random() * 16;
  let x, y;

  if (side === 0) { x = -radius; y = Math.random() * rect.height; }
  if (side === 1) { x = rect.width + radius; y = Math.random() * rect.height; }
  if (side === 2) { x = Math.random() * rect.width; y = -radius; }
  if (side === 3) { x = Math.random() * rect.width; y = rect.height + radius; }

  const angle = Math.atan2(player.y - y, player.x - x);
  const speed = 75 + elapsed * 2.2 + Math.random() * 40;
  hazards.push({
    x, y, radius,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    rotation: Math.random() * Math.PI
  });
}

function burst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 150;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.5 + Math.random() * 0.35,
      maxLife: 0.85,
      color
    });
  }
}

function update(dt) {
  const rect = canvas.getBoundingClientRect();
  elapsed += dt;
  score += dt * 10;
  scoreValue.textContent = formatScore(score);

  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("a")) dx--;
  if (keys.has("ArrowRight") || keys.has("d")) dx++;
  if (keys.has("ArrowUp") || keys.has("w")) dy--;
  if (keys.has("ArrowDown") || keys.has("s")) dy++;

  if (dx && dy) {
    dx *= 0.707;
    dy *= 0.707;
  }

  player.x += dx * player.speed * dt;
  player.y += dy * player.speed * dt;
  player.x = Math.max(player.radius, Math.min(rect.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(rect.height - player.radius, player.y));

  player.trail.unshift({ x: player.x, y: player.y });
  if (player.trail.length > 12) player.trail.pop();

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnHazard();
    spawnTimer = Math.max(0.32, 1.12 - elapsed * 0.012);
  }

  for (let i = hazards.length - 1; i >= 0; i--) {
    const hazard = hazards[i];
    hazard.x += hazard.vx * dt;
    hazard.y += hazard.vy * dt;
    hazard.rotation += dt * 1.8;

    const distance = Math.hypot(hazard.x - player.x, hazard.y - player.y);
    if (distance < hazard.radius + player.radius - 4) {
      burst(player.x, player.y, "#ff6b45", 28);
      endGame();
      return;
    }

    if (hazard.x < -100 || hazard.x > rect.width + 100 ||
        hazard.y < -100 || hazard.y > rect.height + 100) {
      hazards.splice(i, 1);
    }
  }

  for (const orb of orbs) {
    orb.pulse += dt * 4;
    if (Math.hypot(orb.x - player.x, orb.y - player.y) < orb.radius + player.radius) {
      score += 250;
      burst(orb.x, orb.y, "#baff39", 18);
      spawnOrb();
      break;
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const particle = particles[i];
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.98;
    particle.vy *= 0.98;
    particle.life -= dt;
    if (particle.life <= 0) particles.splice(i, 1);
  }
}

function drawBackground(rect) {
  ctx.fillStyle = "#0b1512";
  ctx.fillRect(0, 0, rect.width, rect.height);

  ctx.strokeStyle = "rgba(186, 255, 57, 0.055)";
  ctx.lineWidth = 1;
  const grid = 42;
  const offset = (elapsed * 12) % grid;
  for (let x = -grid + offset; x < rect.width + grid; x += grid) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, rect.height);
    ctx.stroke();
  }
  for (let y = -grid + offset; y < rect.height + grid; y += grid) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(rect.width, y);
    ctx.stroke();
  }

  const glow = ctx.createRadialGradient(rect.width * 0.5, rect.height * 0.45, 20,
    rect.width * 0.5, rect.height * 0.45, rect.width * 0.55);
  glow.addColorStop(0, "rgba(102, 240, 209, 0.045)");
  glow.addColorStop(1, "rgba(102, 240, 209, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, rect.width, rect.height);
}

function draw() {
  const rect = canvas.getBoundingClientRect();
  drawBackground(rect);

  for (let i = player.trail.length - 1; i >= 0; i--) {
    const point = player.trail[i];
    const alpha = (player.trail.length - i) / player.trail.length * 0.16;
    ctx.beginPath();
    ctx.fillStyle = `rgba(102, 240, 209, ${alpha})`;
    ctx.arc(point.x, point.y, player.radius * (1 - i / 18), 0, Math.PI * 2);
    ctx.fill();
  }

  for (const orb of orbs) {
    const pulse = 1 + Math.sin(orb.pulse) * 0.18;
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.shadowColor = "#baff39";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#baff39";
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(186, 255, 57, 0.38)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const hazard of hazards) {
    ctx.save();
    ctx.translate(hazard.x, hazard.y);
    ctx.rotate(hazard.rotation);
    ctx.shadowColor = "#ff6b45";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#ff6b45";
    ctx.beginPath();
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const angle = i / sides * Math.PI * 2;
      const x = Math.cos(angle) * hazard.radius;
      const y = Math.sin(angle) * hazard.radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.shadowColor = "#66f0d1";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#66f0d1";
  ctx.beginPath();
  ctx.moveTo(player.radius + 4, 0);
  ctx.lineTo(-player.radius, -player.radius * 0.75);
  ctx.lineTo(-player.radius * 0.55, 0);
  ctx.lineTo(-player.radius, player.radius * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;
  if (state === "playing") update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d", " "].includes(key)) {
    event.preventEventDefault?.();
  }
  if (key === " ") {
    if (state === "playing" || state === "paused") togglePause();
  } else {
    keys.add(key);
  }
});

window.addEventListener("keyup", (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys.delete(key);
});

document.querySelectorAll("[data-key]").forEach((button) => {
  const key = button.dataset.key;
  const press = (event) => {
    event.preventDefault();
    keys.add(key);
  };
  const release = (event) => {
    event.preventDefault();
    keys.delete(key);
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointerleave", release);
  button.addEventListener("pointercancel", release);
});

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
resumeButton.addEventListener("click", togglePause);
pauseButton.addEventListener("click", togglePause);
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
resetGame();
requestAnimationFrame(loop);
