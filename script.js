const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const gameCard = canvas.closest(".game-card");
gameCard.classList.add("start-screen");

const scoreValue = document.getElementById("scoreValue");
const bestValue = document.getElementById("bestValue");
const finalScore = document.getElementById("finalScore");
const gameOverTitle = document.getElementById("gameOverTitle");
const startOverlay = document.getElementById("startOverlay");
const pauseOverlay = document.getElementById("pauseOverlay");
const gameOverOverlay = document.getElementById("gameOverOverlay");
const gameOverEyebrow = gameOverOverlay.querySelector(".eyebrow");
const startButton = document.getElementById("startButton");
const startEyebrow = startOverlay.querySelector(".eyebrow");
const startTitle = startOverlay.querySelector("h1");
const restartButton = document.getElementById("restartButton");
const resumeButton = document.getElementById("resumeButton");
const pauseButton = document.getElementById("pauseButton");
const soundButton = document.getElementById("soundButton");
const instantRestartButton = document.createElement("button");
instantRestartButton.className = "icon-button instant-restart-button";
instantRestartButton.type = "button";
instantRestartButton.textContent = "↻";
instantRestartButton.title = "Restart current level (R)";
instantRestartButton.setAttribute("aria-label", "Restart current level");
instantRestartButton.hidden = true;
pauseButton.parentElement.insertBefore(instantRestartButton, pauseButton);
const weightSlider = document.getElementById("weightSlider");
const weightReadout = document.getElementById("weightReadout");
const tempoPanel = document.getElementById("tempoPanel");
const targetTempoValue = document.getElementById("targetTempo");
const currentTempoValue = document.getElementById("currentTempo");
const tempoFeedback = document.getElementById("tempoFeedback");
const tempoBeat = document.getElementById("tempoBeat");
const tempoStageLabel = document.getElementById("tempoStageLabel");
const stageMetricLabel = document.getElementById("stageMetricLabel");
const stageBanner = document.getElementById("stageBanner");
const stageBannerTitle = document.getElementById("stageBannerTitle");
const stageBannerMessage = document.getElementById("stageBannerMessage");
const levelPicker = document.createElement("label");
levelPicker.className = "level-picker";
const levelPickerCaption = document.createElement("span");
levelPickerCaption.textContent = "SELECT A LEVEL";
const levelPickerSelect = document.createElement("select");
levelPickerSelect.setAttribute("aria-label", "Select an unlocked level");
const levelPickerStatus = document.createElement("small");
levelPicker.append(levelPickerCaption, levelPickerSelect, levelPickerStatus);
startOverlay.querySelector(".overlay-panel").insertBefore(levelPicker, startButton);
const levelSelectButton = document.createElement("button");
levelSelectButton.className = "secondary-button";
levelSelectButton.type = "button";
levelSelectButton.textContent = "LEVEL SELECT";
restartButton.parentElement.appendChild(levelSelectButton);
const survivalProgress = document.createElement("div");
survivalProgress.className = "survival-progress";
const survivalProgressHeading = document.createElement("div");
survivalProgressHeading.className = "survival-progress-heading";
const survivalProgressLabel = document.createElement("span");
survivalProgressLabel.textContent = "LEVEL SURVIVAL";
const survivalProgressValue = document.createElement("strong");
const survivalProgressBar = document.createElement("div");
survivalProgressBar.className = "survival-progress-bar";
survivalProgressBar.setAttribute("role", "progressbar");
survivalProgressBar.setAttribute("aria-label", "Current level survival progress");
survivalProgressBar.setAttribute("aria-valuemin", "0");
survivalProgressBar.setAttribute("aria-valuemax", "100");
const survivalProgressFill = document.createElement("span");
survivalProgressFill.className = "survival-progress-fill";
survivalProgressBar.appendChild(survivalProgressFill);
survivalProgressHeading.append(survivalProgressLabel, survivalProgressValue);
survivalProgress.append(survivalProgressHeading, survivalProgressBar);
tempoPanel.appendChild(survivalProgress);

const keys = new Set();
const playerHistory = [];
const shadowTrackDelay = 3;
const player = {
  x: 0,
  y: 0,
  radius: 14,
  speed: 270,
  facing: -Math.PI / 2,
  z: 0,
  verticalVelocity: 0,
  grounded: true,
  standingPlatformId: null,
  moving: false,
  stepPhase: 0,
  trail: []
};
const hazards = [];
const particles = [];
const platforms = [];
let orbs = [];

let state = "start";
let soundEnabled = true;
let audioContext = null;
let pendingUnlockedLevel = 0;
let score = 0;
let best = Number(localStorage.getItem("neonDriftBest") || 0);
let elapsed = 0;
let pendulumWeight = Number(weightSlider.value);
let targetTempo = 78;
let tempoBonusEarned = false;
let stage = 1;
let stageBannerTime = 0;
let stage3Elapsed = 0;
let stage4Elapsed = 0;
let stage5Elapsed = 0;
let stage6Elapsed = 0;
let stage7Elapsed = 0;
let stage8Elapsed = 0;
let stage9Elapsed = 0;
let stage10Elapsed = 0;
let tempoShiftTimer = 0;
let stageTempoIndex = 0;
let electricCycle = -1;
const risingStageTempos = [68, 94, 76, 88, 62, 82];
const brokenStageTempos = [64, 92, 72, 96, 78, 58];
const electricStageTempos = [90, 64, 82, 72, 96, 58];
const tunnelStageTempos = [80, 66, 92, 72, 86, 60];
const shadowStageTempos = [84, 66, 94, 72, 88, 60];
const torqueStormTempos = [96, 60, 88, 68, 92, 74];
const mechanicalChaosTempos = [96, 60, 88, 66, 94, 72, 82];
const finalStageTempos = [96, 58, 86, 64, 92, 72, 52, 84];
const stageSurvivalDurations = [30, 30, 90, 45, 40, 35, 40, 40, 45, 60];
const stageStartTimes = [0, 30, 60, 150, 195, 235, 270, 310, 350, 395];
const levelNames = [
  { first: "CALM", second: "INTAKE", name: "Calm Intake" },
  { first: "MULTI-NODE", second: "ARRAY", name: "Multi-node Array" },
  { first: "RISING", second: "WATER", name: "Rising Water" },
  { first: "BROKEN", second: "FLYWHEEL", name: "Broken Flywheel" },
  { first: "ELECTRIC", second: "SURGE", name: "Electric Surge" },
  { first: "FLOODED", second: "TUNNELS", name: "Flooded Tunnels" },
  { first: "SHADOW", second: "CHASE", name: "Shadow Chase" },
  { first: "TORQUE", second: "STORM", name: "Torque Storm" },
  { first: "MECHANICAL", second: "CHAOS", name: "Mechanical Chaos" },
  { first: "FINAL", second: "TURBINE", name: "Final Turbine" }
];
const storedUnlockedStage = Number(localStorage.getItem("neonDriftUnlockedStage"));
let highestUnlockedStage = Number.isInteger(storedUnlockedStage)
  ? Math.max(1, Math.min(levelNames.length, storedUnlockedStage))
  : 1;
let selectedLevel = 1;
let spawnTimer = 0;
let lastTime = performance.now();

bestValue.textContent = formatScore(best);
targetTempoValue.textContent = targetTempo;
refreshLevelPicker();
updateSurvivalProgress();
updateSoundButton();

function updateSoundButton() {
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
  soundButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
  soundButton.title = soundEnabled ? "Sound on" : "Sound off";
}

function ensureAudioContext() {
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextType) {
    soundEnabled = false;
    updateSoundButton();
    return false;
  }
  if (!audioContext) audioContext = new AudioContextType();
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.warn("Could not resume game audio.", error);
    });
  }
  return true;
}

function playSound(kind) {
  if (!soundEnabled || !ensureAudioContext()) return;

  const sounds = {
    jump: [440, 660],
    land: [220],
    collect: [660, 880, 1100],
    stage: [392, 523, 784],
    shift: [523, 392],
    warning: [260, 390],
    loss: [220, 165, 110],
    victory: [523, 659, 784, 1047]
  };
  const notes = sounds[kind];
  if (!notes) return;
  const start = audioContext.currentTime;
  const duration = kind === "victory" ? 0.12 : 0.085;

  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const noteStart = start + index * duration;
    oscillator.type = kind === "warning" || kind === "loss" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    gain.gain.setValueAtTime(0.0001, noteStart);
    gain.gain.exponentialRampToValueAtTime(kind === "loss" ? 0.045 : 0.035, noteStart + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + duration * 1.8);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + duration * 1.9);
  });
}

function formatScore(value) {
  return Math.floor(value).toString().padStart(4, "0");
}

function getLiveTempo() {
  const weightRatio = (pendulumWeight - Number(weightSlider.min)) /
    (Number(weightSlider.max) - Number(weightSlider.min));
  return Math.round(96 - weightRatio * 48);
}

function updateTempoFeedback() {
  const tempo = getLiveTempo();
  const difference = tempo - targetTempo;
  currentTempoValue.textContent = tempo;
  tempoBeat.style.setProperty("--beat-duration", `${60 / tempo}s`);
  tempoPanel.classList.remove("matched", "slow", "fast");

  if (Math.abs(difference) <= 4) {
    tempoPanel.classList.add("matched");
    if (state === "playing" && !tempoBonusEarned) {
      score += 100;
      tempoBonusEarned = true;
      scoreValue.textContent = formatScore(score);
      tempoFeedback.textContent = "IN SYNC · +100 CHARGE";
    } else {
      tempoFeedback.textContent = "IN SYNC · HOLD WITHIN ±4 BPM";
    }
  } else if (difference < 0) {
    tempoPanel.classList.add("slow");
    tempoFeedback.textContent = `SLOW BY ${Math.abs(difference)} BPM · WEIGHT IN`;
  } else {
    tempoPanel.classList.add("fast");
    tempoFeedback.textContent = `FAST BY ${difference} BPM · WEIGHT OUT`;
  }
}

function refreshLevelPicker(rebuildOptions = true) {
  selectedLevel = Math.min(selectedLevel, highestUnlockedStage);
  if (rebuildOptions) {
    levelPickerSelect.replaceChildren();
    for (let level = 1; level <= levelNames.length; level++) {
      const option = document.createElement("option");
      const number = String(level).padStart(2, "0");
      option.value = String(level);
      option.disabled = level > highestUnlockedStage;
      option.textContent = `LEVEL ${number} · ${levelNames[level - 1].name}` +
        (option.disabled ? " · LOCKED" : "");
      levelPickerSelect.appendChild(option);
    }
  }
  levelPickerSelect.value = String(selectedLevel);
  levelPickerStatus.textContent = `${highestUnlockedStage} OF ${levelNames.length} LEVELS UNLOCKED`;
  startEyebrow.textContent = selectedLevel === 1
    ? "BEGINNER STAGE · 01"
    : `UNLOCKED STAGE · ${String(selectedLevel).padStart(2, "0")}`;
  const [firstLine, secondLine] = levelNames[selectedLevel - 1]
    ? [levelNames[selectedLevel - 1].first, levelNames[selectedLevel - 1].second]
    : [levelNames[0].first, levelNames[0].second];
  const emphasis = document.createElement("em");
  emphasis.textContent = secondLine;
  startTitle.replaceChildren(document.createTextNode(firstLine), document.createElement("br"), emphasis);
  startTitle.classList.add("level-title");
  startButton.textContent = selectedLevel === 1
    ? "START CALM STAGE"
    : `START LEVEL ${String(selectedLevel).padStart(2, "0")}`;
}

function updateSurvivalProgress() {
  let stageElapsed = 0;
  switch (stage) {
    case 1: stageElapsed = elapsed; break;
    case 2: stageElapsed = elapsed - 30; break;
    case 3: stageElapsed = stage3Elapsed; break;
    case 4: stageElapsed = stage4Elapsed; break;
    case 5: stageElapsed = stage5Elapsed; break;
    case 6: stageElapsed = stage6Elapsed; break;
    case 7: stageElapsed = stage7Elapsed; break;
    case 8: stageElapsed = stage8Elapsed; break;
    case 9: stageElapsed = stage9Elapsed; break;
    case 10: stageElapsed = stage10Elapsed; break;
  }

  const duration = stageSurvivalDurations[stage - 1] || stageSurvivalDurations[0];
  const survived = Math.max(0, Math.min(stageElapsed, duration));
  const percent = Math.round(survived / duration * 100);
  survivalProgressLabel.textContent =
    `LEVEL ${String(stage).padStart(2, "0")} · UNLOCKED ${highestUnlockedStage}/${levelNames.length}`;
  survivalProgressValue.textContent = `${Math.floor(survived)}s / ${duration}s`;
  survivalProgressFill.style.width = `${percent}%`;
  survivalProgressBar.setAttribute("aria-valuenow", String(percent));
  survivalProgressBar.setAttribute("aria-valuetext",
    `Level ${stage}: ${percent}% survival progress, ${highestUnlockedStage} of ${levelNames.length} levels unlocked`);
}

function getWaterline(height) {
  if (stage === 10) {
    return height * (0.34 - Math.min(stage10Elapsed / 60, 1) * 0.07);
  }
  if (stage >= 6) return height * 0.34;
  if (stage < 3) return height * 0.72;
  const riseProgress = Math.min(stage3Elapsed / 70, 1);
  return height * (0.84 - riseProgress * 0.43);
}

function getElectricState() {
  const cycleDuration = 10;
  const electricElapsed = stage === 10 ? stage10Elapsed : stage5Elapsed;
  const phase = electricElapsed % cycleDuration;
  const cycle = Math.floor(electricElapsed / cycleDuration);
  return {
    cycle,
    phase,
    warning: phase < 7,
    active: phase >= 7 && phase < 9,
    platformIndex: ((cycle % 3) + 3) % 3,
    countdown: phase < 7 ? 7 - phase : phase < 9 ? 9 - phase : cycleDuration - phase
  };
}

function enterMultiNodeStage() {
  stage = 2;
  targetTempo = 84;
  tempoBonusEarned = false;
  spawnTimer = 2.2;
  tempoStageLabel.textContent = "STAGE 02 · MULTI NODE";
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "MULTI-NODE ARRAY ONLINE";
  stageBannerMessage.textContent = "Shadow zones charge before striking. Jump or move clear of torque spikes.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 5;
  updateTempoFeedback();
}

function enterRisingWaterStage() {
  stage = 3;
  stage3Elapsed = 0;
  tempoShiftTimer = 12;
  stageTempoIndex = -1;
  targetTempo = 88;
  tempoBonusEarned = false;
  spawnTimer = 2;
  tempoStageLabel.textContent = "STAGE 03 · RISING WATER";
  stageMetricLabel.textContent = "FLOOD 16%";
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "RISING WATER · GET TO THE LIFTS";
  stageBannerMessage.textContent = "Water is climbing. Reach a moving plate and track the changing tempo.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 6;
  updateTempoFeedback();
}

function enterBrokenFlywheelStage() {
  stage = 4;
  stage4Elapsed = 0;
  tempoShiftTimer = 8;
  stageTempoIndex = -1;
  targetTempo = 92;
  tempoBonusEarned = false;
  spawnTimer = 1.8;
  tempoStageLabel.textContent = "STAGE 04 · BROKEN FLYWHEEL";
  stageMetricLabel.textContent = "UNSTABLE LIFTS";
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "BROKEN FLYWHEEL · HOLD ON";
  stageBannerMessage.textContent = "Lift plates shudder in surges. Follow the shifting tempo and jump through the wobble.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 6;
  updateTempoFeedback();
}

function enterElectricSurgeStage() {
  stage = 5;
  stage5Elapsed = 0;
  electricCycle = -1;
  targetTempo = electricStageTempos[0];
  tempoBonusEarned = false;
  spawnTimer = 1.5;
  tempoStageLabel.textContent = "STAGE 05 · ELECTRIC SURGE";
  stageMetricLabel.textContent = "SAFE LIFT READY";
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "ELECTRIC SURGE · FIND SAFE LIFT";
  stageBannerMessage.textContent = "Ride the marked moving plate before each chamber-wide surge.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 6;
  updateTempoFeedback();
}

function enterFloodedTunnelStage() {
  const rect = canvas.getBoundingClientRect();
  const standingId = player.standingPlatformId;
  stage = 6;
  stage6Elapsed = 0;
  tempoShiftTimer = 9;
  stageTempoIndex = 0;
  targetTempo = tunnelStageTempos[0];
  tempoBonusEarned = false;
  spawnTimer = 1.4;
  tempoStageLabel.textContent = "STAGE 06 · FLOODED TUNNELS";
  stageMetricLabel.textContent = "NARROW ROUTES";
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "FLOODED TURBINE TUNNELS";
  stageBannerMessage.textContent = "Stay on narrow catwalks. Moving lifts bridge the gaps above the flood.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 6;
  setupPlatforms(rect);
  if (standingId !== null) {
    const platform = platforms.find((item) => item.id === standingId);
    if (platform) {
      player.x = platform.x;
      player.y = platform.y;
      player.z = platform.elevation;
      player.grounded = true;
      player.standingPlatformId = platform.id;
    }
  }
  updateTempoFeedback();
}

function getShadowChaseSpeed() {
  return Math.min(225, 105 + stage7Elapsed * 1.35);
}

function enterShadowChaseStage() {
  stage = 7;
  stage7Elapsed = 0;
  tempoShiftTimer = 7;
  stageTempoIndex = 0;
  targetTempo = shadowStageTempos[0];
  tempoBonusEarned = false;
  spawnTimer = 1.6;
  tempoStageLabel.textContent = "STAGE 07 · SHADOW CHASE";
  stageMetricLabel.textContent = `SHADOW ${Math.round(getShadowChaseSpeed())}PX/S`;
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "SHADOWS ON THE MOVE";
  stageBannerMessage.textContent = "Shadows warn before chasing. Keep moving, jump, and match the shifting tempo.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 6;
  updateTempoFeedback();
}

function getBackspinSpeed() {
  return Math.min(255, 155 + stage8Elapsed * 1.35);
}

function enterTorqueStormStage() {
  stage = 8;
  stage8Elapsed = 0;
  tempoShiftTimer = 6;
  stageTempoIndex = 0;
  targetTempo = torqueStormTempos[0];
  tempoBonusEarned = false;
  spawnTimer = 1.15;
  tempoStageLabel.textContent = "STAGE 08 · TORQUE STORM";
  stageMetricLabel.textContent = "BACKSPIN SPIKES";
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "TORQUE STORM · BACKSPIN";
  stageBannerMessage.textContent = "Spike wheels warn, charge, and reverse direction. Keep moving and jump clear.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 6;
  updateTempoFeedback();
}

function getChaosChaseSpeed() {
  return Math.min(245, 125 + stage9Elapsed * 1.7);
}

function getFinalChaseSpeed() {
  return Math.min(270, 150 + stage10Elapsed * 1.6);
}

function getFinalBackspinSpeed() {
  return Math.min(290, 190 + stage10Elapsed * 1.35);
}

function getDelayedPlayerPosition() {
  if (playerHistory.length === 0) return { x: player.x, y: player.y };
  const targetTime = elapsed - shadowTrackDelay;
  if (targetTime <= playerHistory[0].time) {
    return { x: playerHistory[0].x, y: playerHistory[0].y };
  }

  for (let index = 1; index < playerHistory.length; index++) {
    const next = playerHistory[index];
    if (next.time >= targetTime) {
      const previous = playerHistory[index - 1];
      const duration = next.time - previous.time;
      const progress = duration > 0 ? (targetTime - previous.time) / duration : 0;
      return {
        x: previous.x + (next.x - previous.x) * progress,
        y: previous.y + (next.y - previous.y) * progress
      };
    }
  }

  const latest = playerHistory[playerHistory.length - 1];
  return { x: latest.x, y: latest.y };
}

function recordPlayerPosition() {
  playerHistory.push({ x: player.x, y: player.y, time: elapsed });
  const oldestNeededTime = elapsed - shadowTrackDelay;
  while (playerHistory.length > 2 && playerHistory[1].time < oldestNeededTime) {
    playerHistory.shift();
  }
}

function enterMechanicalChaosStage() {
  stage = 9;
  stage9Elapsed = 0;
  tempoShiftTimer = 4.5;
  stageTempoIndex = 0;
  targetTempo = mechanicalChaosTempos[0];
  tempoBonusEarned = false;
  spawnTimer = 1.1;
  tempoStageLabel.textContent = "STAGE 09 · MECHANICAL CHAOS";
  stageMetricLabel.textContent = "HAZARD MIX";
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "MECHANICAL CHAOS";
  stageBannerMessage.textContent = "Shadows, chasers, torque, and backspin overlap. Match the shifting beat and keep moving.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 6;
  updateTempoFeedback();
}

function enterFinalTurbineStage() {
  stage = 10;
  stage10Elapsed = 0;
  tempoShiftTimer = 5.5;
  stageTempoIndex = 0;
  targetTempo = finalStageTempos[0];
  tempoBonusEarned = false;
  electricCycle = 0;
  spawnTimer = 1.5;
  hazards.length = 0;
  tempoStageLabel.textContent = "STAGE 10 · FINAL TURBINE";
  stageMetricLabel.textContent = "SURVIVE 60s · SAFE 01";
  targetTempoValue.textContent = targetTempo;
  stageBannerTitle.textContent = "FINAL TURBINE · SURVIVE";
  stageBannerMessage.textContent = "Hold the core for 60 seconds. Ride the safe lift, climb above the flood, and survive every hazard.";
  stageBanner.classList.remove("hidden");
  stageBannerTime = 7;
  updateTempoFeedback();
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
  setupPlatforms(rect);
}

function setupPlatforms(rect) {
  const width = rect.width;
  const height = rect.height;
  const settings = [
    { id: 0, x: 0.24, y: 0.56, span: 0.15, width: 0.19, tunnelWidth: 0.115, elevation: 25, cadence: 0.34, phase: 0.2, riseRate: 0.0042 },
    { id: 1, x: 0.72, y: 0.63, span: 0.16, width: 0.18, tunnelWidth: 0.105, elevation: 34, cadence: 0.48, phase: 2.1, riseRate: 0.0042 },
    { id: 2, x: 0.45, y: 0.69, span: 0.19, width: 0.2, tunnelWidth: 0.11, elevation: 42, cadence: 0.64, phase: 4.3, riseRate: 0.0042 }
  ];

  platforms.length = 0;
  for (const setting of settings) {
    const platform = {
      ...setting,
      x: width * setting.x,
      y: height * setting.y,
      baseY: height * setting.y,
      width: width * (stage >= 6 ? setting.tunnelWidth : setting.width),
      depth: Math.max(20, height * 0.045),
      baseX: width * setting.x,
      previousX: width * setting.x,
      previousY: height * setting.y,
      motionPhase: elapsed * setting.cadence + setting.phase
    };
    const halfWidth = platform.width / 2;
    const maxAmplitude = Math.max(0, Math.min(
      platform.baseX - halfWidth - 6,
      width - platform.baseX - halfWidth - 6
    ));
    platform.amplitude = Math.min(width * setting.span * (stage >= 6 ? 0.82 : 1), maxAmplitude);
    platform.motionPhase = elapsed * platform.cadence + platform.phase;
    platform.x = platform.baseX + Math.sin(platform.motionPhase) * platform.amplitude;
    platform.y = platform.baseY - Math.min(stage3Elapsed, 70) * height * platform.riseRate;
    platform.previousX = platform.x;
    platform.previousY = platform.y;
    platforms.push(platform);
  }

  if (stage >= 6) {
    const tunnelSegments = [
      { x: 0.16, y: 0.29, width: 0.16, elevation: 32 },
      { x: 0.5, y: 0.27, width: 0.15, elevation: 32 },
      { x: 0.84, y: 0.29, width: 0.16, elevation: 32 }
    ];
    for (let index = 0; index < tunnelSegments.length; index++) {
      const segment = tunnelSegments[index];
      const x = width * segment.x;
      const segmentWidth = width * segment.width;
      platforms.push({
        id: 3 + index,
        tunnel: true,
        x,
        y: height * segment.y,
        baseX: x,
        baseY: height * segment.y,
        width: segmentWidth,
        depth: Math.max(17, height * 0.033),
        elevation: segment.elevation,
        cadence: 0,
        phase: 0,
        amplitude: 0,
        motionPhase: 0,
        previousX: x,
        previousY: height * segment.y,
        riseRate: 0,
        surge: false
      });
    }
  }
}

function resetGame() {
  const rect = canvas.getBoundingClientRect();
  player.x = rect.width / 2;
  player.y = rect.height * 0.72;
  player.z = 0;
  player.verticalVelocity = 0;
  player.grounded = true;
  player.standingPlatformId = null;
  player.moving = false;
  player.stepPhase = 0;
  player.trail = [];
  playerHistory.length = 0;
  hazards.length = 0;
  particles.length = 0;
  orbs = [];
  score = 0;
  pendingUnlockedLevel = 0;
  tempoBonusEarned = false;
  stage = 1;
  targetTempo = 78;
  stage3Elapsed = 0;
  stage4Elapsed = 0;
  stage5Elapsed = 0;
  stage6Elapsed = 0;
  stage7Elapsed = 0;
  stage8Elapsed = 0;
  stage9Elapsed = 0;
  stage10Elapsed = 0;
  tempoShiftTimer = 0;
  stageTempoIndex = 0;
  electricCycle = -1;
  tempoStageLabel.textContent = "STAGE 01 · CALM TURBINE";
  stageMetricLabel.textContent = "WINDOW ±4 BPM";
  targetTempoValue.textContent = targetTempo;
  stageBanner.classList.add("hidden");
  stageBanner.classList.remove("level-unlock");
  stageBannerTime = 0;
  elapsed = 0;
  playerHistory.push({ x: player.x, y: player.y, time: elapsed });
  setupPlatforms(rect);
  spawnTimer = 8;
  scoreValue.textContent = "0000";
  updateTempoFeedback();
  spawnOrb();
}

function startSelectedLevel(levelNumber) {
  const stageEntrances = [
    enterMultiNodeStage,
    enterRisingWaterStage,
    enterBrokenFlywheelStage,
    enterElectricSurgeStage,
    enterFloodedTunnelStage,
    enterShadowChaseStage,
    enterTorqueStormStage,
    enterMechanicalChaosStage,
    enterFinalTurbineStage
  ];

  for (let level = 2; level <= levelNumber; level++) {
    stageEntrances[level - 2]();
  }

  elapsed = stageStartTimes[levelNumber - 1];
  stage3Elapsed = levelNumber >= 4 ? 90 : 0;
  stage4Elapsed = levelNumber >= 5 ? 45 : 0;
  stage5Elapsed = levelNumber >= 6 ? 40 : 0;
  stage6Elapsed = levelNumber >= 7 ? 35 : 0;
  stage7Elapsed = levelNumber >= 8 ? 40 : 0;
  stage8Elapsed = levelNumber >= 9 ? 40 : 0;
  stage9Elapsed = levelNumber >= 10 ? 45 : 0;
  playerHistory.length = 0;
  setupPlatforms(canvas.getBoundingClientRect());
  if (levelNumber >= 4) {
    const startingPlatform = platforms.find((platform) => platform.id === 0);
    if (startingPlatform) {
      player.x = startingPlatform.x;
      player.y = startingPlatform.y;
      player.z = startingPlatform.elevation;
      player.verticalVelocity = 0;
      player.grounded = true;
      player.standingPlatformId = startingPlatform.id;
    }
  }
  playerHistory.push({ x: player.x, y: player.y, time: elapsed });
  updateSurvivalProgress();
}

function startGame() {
  const levelToStart = selectedLevel;
  resetGame();
  if (levelToStart > 1) startSelectedLevel(levelToStart);
  state = "playing";
  gameCard.classList.remove("start-screen");
  startOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  gameOverOverlay.classList.remove("victory");
  pauseOverlay.classList.add("hidden");
  instantRestartButton.hidden = false;
  pauseButton.textContent = "II";
  lastTime = performance.now();
  updateTempoFeedback();
}

function restartCurrentLevel() {
  if (state === "start") return;
  selectedLevel = stage;
  startGame();
}

function unlockNextLevel(nextLevel) {
  if (nextLevel > levelNames.length || nextLevel <= highestUnlockedStage) return false;
  highestUnlockedStage = nextLevel;
  localStorage.setItem("neonDriftUnlockedStage", String(highestUnlockedStage));
  refreshLevelPicker();
  return true;
}

function transitionToNextLevel(enterNextLevel) {
  const completedLevel = stage;
  const nextLevel = completedLevel + 1;
  const newlyUnlocked = unlockNextLevel(nextLevel);
  enterNextLevel();
  playSound("stage");
  selectedLevel = nextLevel;
  refreshLevelPicker();

  if (newlyUnlocked) {
    pendingUnlockedLevel = nextLevel;
  }
}

function togglePause() {
  if (state === "playing") {
    state = "paused";
    pauseOverlay.classList.remove("hidden");
    pauseButton.textContent = ">";
  } else if (state === "paused") {
    ensureAudioContext();
    state = "playing";
    pauseOverlay.classList.add("hidden");
    pauseButton.textContent = "II";
    lastTime = performance.now();
  }
}

function jump() {
  if (state !== "playing" || !player.grounded) return;
  player.grounded = false;
  player.standingPlatformId = null;
  player.verticalVelocity = 410;
  burst(player.x, player.y, "#66dbe2", 7);
  playSound("jump");
}

function endGame(reason = "System overload", completed = false) {
  state = "gameover";
  playSound(completed ? "victory" : "loss");
  gameOverTitle.textContent = reason;
  selectedLevel = stage;
  refreshLevelPicker();
  gameOverOverlay.classList.toggle("victory", completed);
  gameOverEyebrow.textContent = completed
    ? "ALL LEVELS COMPLETE"
    : `GAME OVER · LEVEL ${String(stage).padStart(2, "0")}`;
  restartButton.textContent = completed
    ? "REPLAY FINAL LEVEL"
    : `RETRY LEVEL ${String(stage).padStart(2, "0")}`;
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

function randomHazardY(height) {
  if (stage < 3) return Math.random() * height;
  const top = height * 0.13;
  const dryLimit = Math.max(top, getWaterline(height) - height * 0.09);
  return top + Math.random() * (dryLimit - top);
}

function spawnHazard() {
  const rect = canvas.getBoundingClientRect();
  if (stage >= 2) {
    const roll = Math.random();
    if ((stage === 8 && roll < 0.72) ||
        (stage === 9 && roll < 0.22) ||
        (stage === 10 && roll < 0.18)) {
      const side = Math.floor(Math.random() * 3);
      const radius = 22;
      let x, y;
      if (side === 0) { x = radius; y = randomHazardY(rect.height); }
      if (side === 1) { x = rect.width - radius; y = randomHazardY(rect.height); }
      if (side === 2) { x = Math.random() * rect.width; y = radius; }
      const angle = Math.atan2(player.y - y, player.x - x);
      const speed = stage === 10
        ? getFinalBackspinSpeed()
        : stage === 9 ? Math.min(280, 180 + stage9Elapsed * 1.1) : getBackspinSpeed();
      hazards.push({
        type: "backspin",
        phase: "warning",
        x, y, radius,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        warning: 0.6,
        reverseTimer: 0.65 + Math.random() * 0.35,
        spinRate: -(7 + Math.random() * 4),
        rotation: Math.random() * Math.PI
      });
      return;
    }

    if ((stage === 7 && roll < 0.56) ||
        (stage === 9 && roll >= 0.22 && roll < 0.43) ||
        (stage === 10 && roll >= 0.18 && roll < 0.36)) {
      const side = Math.floor(Math.random() * 3);
      const radius = 18;
      let x, y;
      if (side === 0) { x = radius; y = randomHazardY(rect.height); }
      if (side === 1) { x = rect.width - radius; y = randomHazardY(rect.height); }
      if (side === 2) { x = Math.random() * rect.width; y = radius; }
      const trackTarget = getDelayedPlayerPosition();
      const angle = Math.atan2(trackTarget.y - y, trackTarget.x - x);
      const speed = stage === 10
        ? getFinalChaseSpeed()
        : stage === 9 ? getChaosChaseSpeed() : getShadowChaseSpeed();
      hazards.push({
        type: "chaser",
        phase: "warning",
        x, y, radius,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        warning: 0.9,
        rotation: Math.random() * Math.PI
      });
      return;
    }

    if ((stage === 9 && roll >= 0.43 && roll < 0.65) ||
        (stage === 10 && roll >= 0.36 && roll < 0.54) ||
        (stage !== 9 && stage !== 10 && roll < 0.3)) {
      hazards.push({
        type: "shadow",
        phase: "warning",
        x: rect.width * (0.18 + Math.random() * 0.64),
        y: stage >= 3
          ? randomHazardY(rect.height)
          : rect.height * (0.3 + Math.random() * 0.36),
        radius: 34 + Math.random() * 18,
        warning: 1.15,
        life: 2.25,
        rotation: 0
      });
      return;
    }

    if ((stage === 9 && roll >= 0.65 && roll < 0.88) ||
        (stage === 10 && roll >= 0.54 && roll < 0.76) ||
        (stage !== 9 && stage !== 10 && roll < 0.58)) {
      const side = Math.floor(Math.random() * (stage >= 3 ? 3 : 4));
      const radius = 20;
      let x, y;
      if (side === 0) { x = -radius; y = randomHazardY(rect.height); }
      if (side === 1) { x = rect.width + radius; y = randomHazardY(rect.height); }
      if (side === 2) { x = Math.random() * rect.width; y = -radius; }
      if (side === 3) { x = Math.random() * rect.width; y = rect.height + radius; }
      const angle = Math.atan2(player.y - y, player.x - x);
      const speed = stage === 10
        ? Math.min(250, 170 + Math.random() * 38 + stage10Elapsed * 0.4)
        : stage === 9
          ? Math.min(230, 145 + Math.random() * 38 + stage9Elapsed * 0.35)
          : 145 + Math.random() * 38;
      hazards.push({
        type: "torque",
        phase: "warning",
        x, y, radius,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        warning: 0.7,
        rotation: Math.random() * Math.PI
      });
      return;
    }
  }

  const side = Math.floor(Math.random() * (stage >= 3 ? 3 : 4));
  const radius = 14 + Math.random() * 16;
  let x, y;

  if (side === 0) { x = -radius; y = randomHazardY(rect.height); }
  if (side === 1) { x = rect.width + radius; y = randomHazardY(rect.height); }
  if (side === 2) { x = Math.random() * rect.width; y = -radius; }
  if (side === 3) { x = Math.random() * rect.width; y = rect.height + radius; }

  const angle = Math.atan2(player.y - y, player.x - x);
  const speed = stage === 1
    ? Math.min(82, 38 + elapsed * 0.22 + Math.random() * 16)
    : stage === 10
      ? Math.min(155, 90 + stage10Elapsed * 0.8 + Math.random() * 20)
      : Math.min(112, 62 + elapsed * 0.18 + Math.random() * 20);
  hazards.push({
    type: "debris",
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
  if (stage === 1 && elapsed >= 30) transitionToNextLevel(enterMultiNodeStage);
  else if (stage === 2 && elapsed >= 60) transitionToNextLevel(enterRisingWaterStage);
  else if (stage === 3 && stage3Elapsed >= 90) transitionToNextLevel(enterBrokenFlywheelStage);
  else if (stage === 4 && stage4Elapsed >= 45) transitionToNextLevel(enterElectricSurgeStage);
  else if (stage === 5 && stage5Elapsed >= 40) transitionToNextLevel(enterFloodedTunnelStage);
  else if (stage === 6 && stage6Elapsed >= 35) transitionToNextLevel(enterShadowChaseStage);
  else if (stage === 7 && stage7Elapsed >= 40) transitionToNextLevel(enterTorqueStormStage);
  else if (stage === 8 && stage8Elapsed >= 40) transitionToNextLevel(enterMechanicalChaosStage);
  else if (stage === 9 && stage9Elapsed >= 45) transitionToNextLevel(enterFinalTurbineStage);
  if (stage === 3) {
    stage3Elapsed += dt;
    tempoShiftTimer -= dt;
    if (tempoShiftTimer <= 0) {
      stageTempoIndex = (stageTempoIndex + 1) % risingStageTempos.length;
      targetTempo = risingStageTempos[stageTempoIndex];
      targetTempoValue.textContent = targetTempo;
      stageBannerTitle.textContent = "TEMPO SHIFT";
      stageBannerMessage.textContent = `New target: ${targetTempo} BPM. Match the live pendulum.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
      tempoShiftTimer = 12;
      updateTempoFeedback();
    }
    const floodPercent = Math.round((1 - getWaterline(rect.height) / rect.height) * 100);
    stageMetricLabel.textContent = `FLOOD ${floodPercent}%`;
  } else if (stage === 4) {
    stage4Elapsed += dt;
    tempoShiftTimer -= dt;
    if (tempoShiftTimer <= 0) {
      stageTempoIndex = (stageTempoIndex + 1) % brokenStageTempos.length;
      targetTempo = brokenStageTempos[stageTempoIndex];
      targetTempoValue.textContent = targetTempo;
      stageBannerTitle.textContent = "FLYWHEEL TEMPO SURGE";
      stageBannerMessage.textContent = `Target ${targetTempo} BPM. Tune the pendulum to steady the lifts.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
      tempoShiftTimer = 8;
      updateTempoFeedback();
    }
  } else if (stage === 5) {
    stage5Elapsed += dt;
    const electric = getElectricState();
    if (electric.cycle !== electricCycle) {
      electricCycle = electric.cycle;
      playSound("warning");
      targetTempo = electricStageTempos[electric.cycle % electricStageTempos.length];
      targetTempoValue.textContent = targetTempo;
      const safeLift = electric.platformIndex + 1;
      stageBannerTitle.textContent = "ELECTRIC SURGE CHARGING";
      stageBannerMessage.textContent = `Ride SAFE LIFT 0${safeLift}. Target tempo ${targetTempo} BPM.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
      updateTempoFeedback();
    }

    if (electric.active) {
      stageMetricLabel.textContent = `SURGE ${Math.ceil(electric.countdown)}s`;
    } else if (electric.warning) {
      stageMetricLabel.textContent = `CHARGE ${Math.ceil(electric.countdown)}s`;
    } else {
      stageMetricLabel.textContent = "SAFE LIFT SWAP";
    }
  } else if (stage === 6) {
    stage6Elapsed += dt;
    tempoShiftTimer -= dt;
    if (tempoShiftTimer <= 0) {
      stageTempoIndex = (stageTempoIndex + 1) % tunnelStageTempos.length;
      targetTempo = tunnelStageTempos[stageTempoIndex];
      targetTempoValue.textContent = targetTempo;
      stageBannerTitle.textContent = "TUNNEL TEMPO SHIFT";
      stageBannerMessage.textContent = `New target ${targetTempo} BPM. Keep to the narrow route.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
      tempoShiftTimer = 9;
      updateTempoFeedback();
    }
    stageMetricLabel.textContent = `SHIFT IN ${Math.ceil(tempoShiftTimer)}s`;
  } else if (stage === 7) {
    stage7Elapsed += dt;
    tempoShiftTimer -= dt;
    if (tempoShiftTimer <= 0) {
      stageTempoIndex = (stageTempoIndex + 1) % shadowStageTempos.length;
      targetTempo = shadowStageTempos[stageTempoIndex];
      targetTempoValue.textContent = targetTempo;
      stageBannerTitle.textContent = "CHASE TEMPO SHIFT";
      stageBannerMessage.textContent = `Target ${targetTempo} BPM. Keep moving to stay ahead.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
      tempoShiftTimer = 7;
      updateTempoFeedback();
    }
    stageMetricLabel.textContent = `SHADOW ${Math.round(getShadowChaseSpeed())}PX/S`;
  } else if (stage === 8) {
    stage8Elapsed += dt;
    tempoShiftTimer -= dt;
    if (tempoShiftTimer <= 0) {
      stageTempoIndex = (stageTempoIndex + 1) % torqueStormTempos.length;
      targetTempo = torqueStormTempos[stageTempoIndex];
      targetTempoValue.textContent = targetTempo;
      stageBannerTitle.textContent = "TORQUE BEAT SHIFT";
      stageBannerMessage.textContent = `Target ${targetTempo} BPM. Reverse-spinning spikes are closing in.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
      tempoShiftTimer = 6;
      updateTempoFeedback();
    }
    stageMetricLabel.textContent = `SPIKES ${Math.ceil(spawnTimer)}s`;
  } else if (stage === 9) {
    stage9Elapsed += dt;
    tempoShiftTimer -= dt;
    if (tempoShiftTimer <= 0) {
      stageTempoIndex = (stageTempoIndex + 1) % mechanicalChaosTempos.length;
      targetTempo = mechanicalChaosTempos[stageTempoIndex];
      targetTempoValue.textContent = targetTempo;
      stageBannerTitle.textContent = "CHAOS TEMPO SHIFT";
      stageBannerMessage.textContent = `New target ${targetTempo} BPM. Multiple systems are out of sync.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
      tempoShiftTimer = 4.5;
      updateTempoFeedback();
    }
    stageMetricLabel.textContent = `MIX ${Math.ceil(tempoShiftTimer)}s`;
  } else if (stage === 10) {
    stage10Elapsed += dt;
    if (stage10Elapsed >= 60) {
      updateSurvivalProgress();
      endGame("TURBINE STABILIZED", true);
      return;
    }

    tempoShiftTimer -= dt;
    if (tempoShiftTimer <= 0) {
      stageTempoIndex = (stageTempoIndex + 1) % finalStageTempos.length;
      targetTempo = finalStageTempos[stageTempoIndex];
      targetTempoValue.textContent = targetTempo;
      stageBannerTitle.textContent = "CORE TEMPO SHIFT";
      stageBannerMessage.textContent = `Target ${targetTempo} BPM. Hold the beat through the final surge.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
      tempoShiftTimer = 5.5;
      updateTempoFeedback();
    }

    const electric = getElectricState();
    if (electric.cycle !== electricCycle) {
      electricCycle = electric.cycle;
      playSound("warning");
      stageBannerTitle.textContent = "SURGE · FIND SAFE LIFT";
      stageBannerMessage.textContent = `Ride SAFE LIFT 0${electric.platformIndex + 1} before the chamber discharges.`;
      stageBanner.classList.remove("hidden");
      stageBannerTime = 3;
    }

    const safeLift = `SAFE 0${electric.platformIndex + 1}`;
    if (electric.active) {
      stageMetricLabel.textContent = `SURGE ${Math.ceil(electric.countdown)}s · ${safeLift}`;
    } else if (electric.warning) {
      stageMetricLabel.textContent = `CHARGE ${Math.ceil(electric.countdown)}s · ${safeLift}`;
    } else {
      stageMetricLabel.textContent = `SURVIVE ${Math.ceil(60 - stage10Elapsed)}s`;
    }
  }
  if (pendingUnlockedLevel > 0) {
    const completedLevel = pendingUnlockedLevel - 1;
    stageBannerTitle.textContent = `LEVEL ${String(completedLevel).padStart(2, "0")} COMPLETE`;
    stageBannerMessage.textContent =
      `LEVEL ${String(pendingUnlockedLevel).padStart(2, "0")} UNLOCKED · ${levelNames[pendingUnlockedLevel - 1].name}`;
    stageBanner.classList.add("level-unlock");
    stageBanner.classList.remove("hidden");
    stageBannerTime = 5;
    pendingUnlockedLevel = 0;
  }
  updateSurvivalProgress();
  if (stageBannerTime > 0) {
    stageBannerTime -= dt;
    if (stageBannerTime <= 0) {
      stageBanner.classList.add("hidden");
      stageBanner.classList.remove("level-unlock");
    }
  }
  score += dt * 10;
  scoreValue.textContent = formatScore(score);

  for (const platform of platforms) {
    platform.previousX = platform.x;
    platform.previousY = platform.y;
    const tempoFactor = stage >= 3 ? getLiveTempo() / 78 : 1;
    platform.motionPhase += dt * platform.cadence * tempoFactor;
    const shake = stage === 4
      ? Math.sin(stage4Elapsed * 9 + platform.phase) *
        (3 + 5 * (0.5 + 0.5 * Math.sin(stage4Elapsed * 1.7)))
      : stage === 9
        ? Math.sin(stage9Elapsed * 11 + platform.phase) * (4 + 3 * Math.sin(stage9Elapsed * 2.3))
        : stage === 10
          ? Math.sin(stage10Elapsed * 13 + platform.phase) * (5 + 4 * Math.sin(stage10Elapsed * 2.7))
        : 0;
    platform.surge = (stage === 4 && Math.sin(stage4Elapsed * 1.7 + platform.phase) > 0.45) ||
      (stage === 9 && Math.sin(stage9Elapsed * 2.3 + platform.phase) > 0.2) ||
      (stage === 10 && Math.sin(stage10Elapsed * 2.7 + platform.phase) > 0.15);
    platform.x = platform.baseX + Math.sin(platform.motionPhase) * platform.amplitude + shake;
    platform.y = platform.baseY -
      (stage >= 3 ? Math.min(stage3Elapsed, 70) * rect.height * platform.riseRate : 0) +
      (stage === 4 ? Math.sin(stage4Elapsed * 8 + platform.phase) * 4 : 0) +
      (stage === 9 ? Math.sin(stage9Elapsed * 7 + platform.phase) * 5 : 0) +
      (!platform.tunnel && stage === 10
        ? -rect.height * (0.08 + Math.min(stage10Elapsed, 60) * 0.0005)
        : 0) +
      (stage === 10 ? Math.sin(stage10Elapsed * 9 + platform.phase) * 7 : 0);
  }

  if (player.standingPlatformId !== null) {
    const platform = platforms.find((item) => item.id === player.standingPlatformId);
    if (platform) {
      player.x += platform.x - platform.previousX;
      player.y += platform.y - platform.previousY;
    }
  }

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
  player.moving = Boolean(dx || dy);
  if (player.moving) player.stepPhase += dt * 13;
  if (dx || dy) player.facing = Math.atan2(dy, dx);
  player.x = Math.max(player.radius, Math.min(rect.width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(rect.height - player.radius, player.y));

  if (player.standingPlatformId !== null) {
    const platform = platforms.find((item) => item.id === player.standingPlatformId);
    if (!platform || !overlapsPlatform(player.x, player.y, platform)) {
      player.standingPlatformId = null;
      player.grounded = false;
    }
  }

  const previousZ = player.z;
  if (!player.grounded) {
    player.verticalVelocity -= 900 * dt;
    player.z += player.verticalVelocity * dt;

    let landingPlatform = null;
    if (player.verticalVelocity < 0) {
      for (const platform of platforms) {
        const crossedSurface = previousZ >= platform.elevation && player.z <= platform.elevation;
        if (crossedSurface && overlapsPlatform(player.x, player.y, platform) &&
            (!landingPlatform || platform.elevation > landingPlatform.elevation)) {
          landingPlatform = platform;
        }
      }
    }

    if (stage >= 3 && !(stage === 10 && stage10Elapsed < 4) &&
        player.y - player.z + 3 >= getWaterline(rect.height)) {
      burst(player.x, player.y, "#66dbe2", 28);
      endGame("Overtaken by water");
      return;
    }

    if (landingPlatform) {
      player.z = landingPlatform.elevation;
      player.verticalVelocity = 0;
      player.grounded = true;
      player.standingPlatformId = landingPlatform.id;
      burst(player.x, player.y, "#f3bb52", 8);
      playSound("land");
    } else if (player.z <= 0) {
      player.z = 0;
      player.verticalVelocity = 0;
      player.grounded = true;
      player.standingPlatformId = null;
      burst(player.x, player.y, "#66dbe2", 5);
      playSound("land");
    }
  }

  if (stage === 10 && stage10Elapsed >= 4 &&
      player.y - player.z + 3 >= getWaterline(rect.height)) {
    burst(player.x, player.y, "#66dbe2", 28);
    endGame("Overtaken by the final flood");
    return;
  }

  if (stage === 5 || stage === 10) {
    const electric = getElectricState();
    if (electric.active) {
      const safePlatform = platforms[electric.platformIndex];
      const safeRadius = Math.min(safePlatform.width * 0.42, 70);
      const isSheltered = player.standingPlatformId === safePlatform.id &&
        Math.hypot(player.x - safePlatform.x, player.y - safePlatform.y) <= safeRadius;
      if (!isSheltered) {
        burst(player.x, player.y, "#66dbe2", 24);
        endGame("Caught in the electric surge");
        return;
      }
    }
  }

  recordPlayerPosition();
  player.trail.unshift({ x: player.x, y: player.y });
  if (player.trail.length > 12) player.trail.pop();

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnHazard();
    if (stage === 1) {
      spawnTimer = Math.max(1.8, 3.2 - elapsed * 0.008);
    } else if (stage === 7) {
      spawnTimer = Math.max(0.7, 1.6 - stage7Elapsed * 0.012);
    } else if (stage === 8) {
      spawnTimer = Math.max(0.48, 1.15 - stage8Elapsed * 0.01);
    } else if (stage === 9) {
      if (Math.random() < 0.45) spawnHazard();
      spawnTimer = Math.max(0.72, 1.1 - stage9Elapsed * 0.006);
    } else if (stage === 10) {
      if (Math.random() < 0.3) spawnHazard();
      spawnTimer = Math.max(0.62, 1.15 - stage10Elapsed * 0.007);
    } else {
      spawnTimer = Math.max(1.25, 2.4 - elapsed * 0.006);
    }
  }

  for (let i = hazards.length - 1; i >= 0; i--) {
    const hazard = hazards[i];
    if (hazard.type === "backspin") {
      if (hazard.phase === "warning") {
        hazard.warning -= dt;
        hazard.rotation += hazard.spinRate * dt;
        if (hazard.warning > 0) continue;
        hazard.phase = "active";
      }

      hazard.reverseTimer -= dt;
      if (hazard.reverseTimer <= 0) {
        hazard.vx *= -1;
        hazard.vy *= -1;
        hazard.reverseTimer = 0.65 + Math.random() * 0.35;
      }
      hazard.rotation += hazard.spinRate * dt;
    }

    if (hazard.type === "chaser" && hazard.phase === "warning") {
      hazard.warning -= dt;
      hazard.rotation += dt * 1.8;
      if (hazard.warning > 0) continue;
      hazard.phase = "active";
    }

    if (hazard.type === "chaser") {
      const trackTarget = getDelayedPlayerPosition();
      const targetAngle = Math.atan2(trackTarget.y - hazard.y, trackTarget.x - hazard.x);
      const currentAngle = Math.atan2(hazard.vy, hazard.vx);
      const angleDelta = Math.atan2(
        Math.sin(targetAngle - currentAngle),
        Math.cos(targetAngle - currentAngle)
      );
      const maxTurn = 2.7 * dt;
      const turnedAngle = currentAngle + Math.max(-maxTurn, Math.min(maxTurn, angleDelta));
      const speed = stage === 10
        ? getFinalChaseSpeed()
        : stage === 9 ? getChaosChaseSpeed() : getShadowChaseSpeed();
      hazard.vx = Math.cos(turnedAngle) * speed;
      hazard.vy = Math.sin(turnedAngle) * speed;
    }

    if (hazard.type === "shadow") {
      if (hazard.phase === "warning") {
        hazard.warning -= dt;
        if (hazard.warning <= 0) hazard.phase = "active";
      } else {
        hazard.life -= dt;
        if (hazard.life <= 0) {
          hazards.splice(i, 1);
          continue;
        }
        const shadowXRadius = hazard.radius + player.radius;
        const shadowYRadius = hazard.radius * 0.58 + player.radius;
        if (player.z < 18 &&
            Math.hypot((hazard.x - player.x) / shadowXRadius,
              (hazard.y - player.y) / shadowYRadius) < 1) {
          burst(player.x, player.y, "#a783db", 28);
          endGame("Consumed by a shadow zone");
          return;
        }
      }
      continue;
    }

    if (hazard.type === "torque" && hazard.phase === "warning") {
      hazard.warning -= dt;
      if (hazard.warning > 0) continue;
      hazard.phase = "active";
    }

    hazard.x += hazard.vx * dt;
    hazard.y += hazard.vy * dt;
    if (hazard.type !== "backspin") hazard.rotation += dt * 1.8;

    const distance = Math.hypot(hazard.x - player.x, hazard.y - player.y);
    if (player.z < 18 && distance < hazard.radius + player.radius - 4) {
      const isChaser = hazard.type === "chaser";
      const isBackspin = hazard.type === "backspin";
      burst(player.x, player.y, isChaser ? "#a783db" : isBackspin ? "#f3bb52" : "#ff6b45", 28);
      const collisionReason = isChaser
        ? "Caught by a delayed shadow"
        : isBackspin
          ? "Struck by a backspin spike"
          : hazard.type === "torque" ? "Hit by a torque spike" : "Hit by flying debris";
      endGame(collisionReason);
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
      burst(orb.x, orb.y, "#f3bb52", 18);
      playSound("collect");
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
  const width = rect.width;
  const height = rect.height;
  const waterline = getWaterline(height);
  const scale = width / 900;

  const chamber = ctx.createLinearGradient(0, 0, 0, height);
  chamber.addColorStop(0, "#25343a");
  chamber.addColorStop(0.52, "#15272e");
  chamber.addColorStop(1, "#101c22");
  ctx.fillStyle = chamber;
  ctx.fillRect(0, 0, rect.width, rect.height);

  // Recessed concrete chamber and the heavy steel frame around the pit.
  ctx.fillStyle = "#34434a";
  ctx.fillRect(0, 0, width, height * 0.105);
  ctx.fillRect(0, height * 0.1, width * 0.045, height * 0.9);
  ctx.fillRect(width * 0.955, height * 0.1, width * 0.045, height * 0.9);
  ctx.fillStyle = "#1c2a30";
  ctx.fillRect(width * 0.045, height * 0.1, width * 0.91, height * 0.9);

  if (stage >= 6) {
    ctx.fillStyle = "#101b21";
    ctx.fillRect(0, height * 0.1, width * 0.085, height * 0.9);
    ctx.fillRect(width * 0.915, height * 0.1, width * 0.085, height * 0.9);
    ctx.strokeStyle = "#61777a";
    ctx.lineWidth = 5 * scale;
    for (let rib = 0.12; rib < 0.95; rib += 0.2) {
      ctx.beginPath();
      ctx.moveTo(width * (rib - 0.1), height * 0.66);
      ctx.quadraticCurveTo(width * rib, height * 0.06, width * (rib + 0.1), height * 0.66);
      ctx.stroke();
      ctx.strokeStyle = "rgba(201, 224, 214, 0.35)";
      ctx.lineWidth = 1.2 * scale;
      ctx.stroke();
      ctx.strokeStyle = "#61777a";
      ctx.lineWidth = 5 * scale;
    }
    ctx.fillStyle = "#22373d";
    ctx.fillRect(width * 0.085, height * 0.13, width * 0.016, height * 0.52);
    ctx.fillRect(width * 0.899, height * 0.13, width * 0.016, height * 0.52);
    ctx.fillStyle = "#66dbe2";
    ctx.fillRect(width * 0.089, height * 0.18, 3 * scale, height * 0.38);
    ctx.fillRect(width * 0.908, height * 0.18, 3 * scale, height * 0.38);
  }

  const wallLight = ctx.createLinearGradient(0, height * 0.1, 0, waterline);
  wallLight.addColorStop(0, "rgba(139, 171, 174, 0.16)");
  wallLight.addColorStop(0.45, "rgba(71, 106, 112, 0.08)");
  wallLight.addColorStop(1, "rgba(3, 12, 17, 0.28)");
  ctx.fillStyle = wallLight;
  ctx.fillRect(width * 0.045, height * 0.1, width * 0.91, height * 0.62);

  ctx.strokeStyle = "rgba(177, 198, 187, 0.12)";
  ctx.lineWidth = Math.max(1, scale);
  for (let x = width * 0.08; x < width; x += width * 0.14) {
    ctx.beginPath();
    ctx.moveTo(x, height * 0.12);
    ctx.lineTo(x, waterline - height * 0.08);
    ctx.stroke();
  }
  for (let y = height * 0.19; y < waterline; y += height * 0.15) {
    ctx.beginPath();
    ctx.moveTo(width * 0.05, y);
    ctx.lineTo(width * 0.95, y);
    ctx.stroke();
  }

  // Overhead penstocks: dark casings, steel bodies, joints and warning bands.
  const pipe = (points, thickness) => {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#0b1519";
    ctx.lineWidth = thickness + 8 * scale;
    ctx.stroke();
    ctx.strokeStyle = "#61777a";
    ctx.lineWidth = thickness;
    ctx.stroke();
    ctx.strokeStyle = "rgba(208, 228, 212, 0.28)";
    ctx.lineWidth = Math.max(1, thickness * 0.12);
    ctx.stroke();
  };

  pipe([
    [width * 0.12, height * 0.07],
    [width * 0.12, height * 0.22],
    [width * 0.23, height * 0.22],
    [width * 0.23, height * 0.34]
  ], 15 * scale);
  pipe([
    [width * 0.88, height * 0.07],
    [width * 0.88, height * 0.22],
    [width * 0.77, height * 0.22],
    [width * 0.77, height * 0.34]
  ], 15 * scale);
  pipe([
    [width * 0.34, height * 0.12],
    [width * 0.34, height * 0.2],
    [width * 0.66, height * 0.2],
    [width * 0.66, height * 0.12]
  ], 8 * scale);

  for (const x of [width * 0.12, width * 0.88]) {
    ctx.fillStyle = "#182329";
    ctx.fillRect(x - 9 * scale, height * 0.2, 18 * scale, 8 * scale);
    ctx.fillStyle = "#f3bb52";
    ctx.fillRect(x - 2 * scale, height * 0.205, 4 * scale, 7 * scale);
    ctx.beginPath();
    ctx.arc(x, height * 0.285, 9 * scale, 0, Math.PI * 2);
    ctx.fillStyle = "#24363b";
    ctx.fill();
    ctx.strokeStyle = "#a9c2b9";
    ctx.lineWidth = 2 * scale;
    ctx.stroke();
    ctx.fillStyle = "#f3bb52";
    ctx.fillRect(x - 2 * scale, height * 0.27, 4 * scale, 30 * scale);
  }

  const drawTurbine = (cx, cy, radius, rotation) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "#101b20";
    ctx.beginPath();
    ctx.arc(0, 0, radius + 16 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#73898a";
    ctx.lineWidth = 7 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 8 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "rgba(213, 230, 213, 0.45)";
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 15 * scale, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(rotation);
    for (let blade = 0; blade < 8; blade++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(7 * scale, -5 * scale);
      ctx.quadraticCurveTo(radius * 0.56, -radius * 0.25, radius * 0.79, 0);
      ctx.quadraticCurveTo(radius * 0.56, radius * 0.25, 7 * scale, 5 * scale);
      ctx.closePath();
      ctx.fillStyle = blade % 2 ? "#52686c" : "#809394";
      ctx.fill();
      ctx.strokeStyle = "rgba(215, 231, 211, 0.32)";
      ctx.lineWidth = 1 * scale;
      ctx.stroke();
    }

    ctx.fillStyle = "#273a40";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
    ctx.shadowColor = "#66dbe2";
    ctx.shadowBlur = (8 + 4 * (0.5 + 0.5 * Math.sin(elapsed * 3 + rotation))) * scale;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#b0c1b2";
    ctx.lineWidth = 3 * scale;
    ctx.stroke();
    ctx.fillStyle = "#f3bb52";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (stage >= 2) {
    ctx.lineCap = "round";
    ctx.strokeStyle = "#101b20";
    ctx.lineWidth = 18 * scale;
    ctx.beginPath();
    ctx.moveTo(width * 0.235, height * 0.45);
    ctx.lineTo(width * 0.5, height * 0.56);
    ctx.lineTo(width * 0.765, height * 0.45);
    ctx.stroke();
    ctx.strokeStyle = "#58787a";
    ctx.lineWidth = 7 * scale;
    ctx.stroke();
    ctx.setLineDash([12 * scale, 10 * scale]);
    ctx.lineDashOffset = -elapsed * 22 * scale;
    ctx.strokeStyle = "rgba(102, 219, 226, 0.9)";
    ctx.lineWidth = 2 * scale;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }

  drawTurbine(width * 0.235, height * 0.45, Math.min(width * 0.072, height * 0.13), elapsed * 0.75);
  drawTurbine(width * 0.765, height * 0.45, Math.min(width * 0.072, height * 0.13), -elapsed * 0.62);
  if (stage >= 2) {
    drawTurbine(width * 0.5, height * 0.56, Math.min(width * 0.05, height * 0.1), elapsed * 1.08);
  }

  const wheelJolt = stage === 4 ? Math.sin(stage4Elapsed * 13) * 2.5 * scale : 0;
  const wheelX = width * 0.5 + wheelJolt;
  const wheelY = height * 0.345 + (stage === 4 ? Math.sin(stage4Elapsed * 17) * 1.5 * scale : 0);
  const wheelRadius = Math.min(width * 0.09, height * 0.15);
  const weightRatio = (pendulumWeight - Number(weightSlider.min)) /
    (Number(weightSlider.max) - Number(weightSlider.min));
  const swingRate = getLiveTempo() * Math.PI / 60;
  const swingAngle = Math.sin(elapsed * swingRate) * 0.24;

  // The brass winding surrounds a guarded flywheel, driven by a visible spindle.
  ctx.save();
  ctx.translate(wheelX, wheelY);
  ctx.fillStyle = "#101b20";
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius + 13 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#839494";
  ctx.lineWidth = 6 * scale;
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius + 8 * scale, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#26383d";
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b18a4d";
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius * 0.83, 0, Math.PI * 2);
  ctx.stroke();

  for (let coil = 0; coil < 32; coil++) {
    const angle = coil / 32 * Math.PI * 2;
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(wheelRadius * 0.83, 0);
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, wheelRadius * 0.065, wheelRadius * 0.035, 0, 0, Math.PI * 2);
    ctx.fillStyle = coil % 2 ? "#b7773f" : "#e0aa5b";
    ctx.fill();
    ctx.strokeStyle = "#f0ca7c";
    ctx.lineWidth = 0.8 * scale;
    ctx.stroke();
    ctx.restore();
  }

  const flywheelSpin = stage === 4
    ? elapsed * 0.42 + Math.sin(stage4Elapsed * 3.4) * 0.2 + Math.sin(stage4Elapsed * 8) * 0.04
    : stage === 8
      ? elapsed * 0.42 - stage8Elapsed * 2.4 + Math.sin(stage8Elapsed * 8) * 0.08
      : stage === 9
        ? elapsed * 0.42 - stage9Elapsed * (2.1 + Math.sin(stage9Elapsed * 2.7) * 0.4)
        : stage === 10
          ? elapsed * 0.42 - stage10Elapsed * (2.6 + Math.sin(stage10Elapsed * 3.1) * 0.6)
          : elapsed * 0.42;
  ctx.save();
  ctx.rotate(flywheelSpin);
  for (let spoke = 0; spoke < 8; spoke++) {
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = "#64797a";
    ctx.lineWidth = 5 * scale;
    ctx.beginPath();
    ctx.moveTo(wheelRadius * 0.17, 0);
    ctx.lineTo(wheelRadius * 0.78, 0);
    ctx.stroke();
    ctx.strokeStyle = "rgba(228, 238, 213, 0.42)";
    ctx.lineWidth = 1 * scale;
    ctx.beginPath();
    ctx.moveTo(wheelRadius * 0.22, -2 * scale);
    ctx.lineTo(wheelRadius * 0.75, -2 * scale);
    ctx.stroke();
  }
  if (stage === 4) {
    ctx.shadowColor = "#ff704d";
    ctx.shadowBlur = 7 * scale;
    ctx.strokeStyle = "#ff704d";
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(-wheelRadius * 0.14, -wheelRadius * 0.12);
    ctx.lineTo(-wheelRadius * 0.02, -wheelRadius * 0.29);
    ctx.lineTo(-wheelRadius * 0.19, -wheelRadius * 0.44);
    ctx.lineTo(-wheelRadius * 0.09, -wheelRadius * 0.66);
    ctx.moveTo(wheelRadius * 0.12, wheelRadius * 0.1);
    ctx.lineTo(wheelRadius * 0.28, wheelRadius * 0.22);
    ctx.lineTo(wheelRadius * 0.2, wheelRadius * 0.39);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  ctx.fillStyle = "#17272c";
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius * 0.19, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f3bb52";
  ctx.lineWidth = 3 * scale;
  ctx.stroke();
  ctx.fillStyle = "#d6e0c3";
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // The slider changes the bob's position along the oscillating pendulum rod.
  const pivotY = wheelY + wheelRadius * 0.48;
  const bobDistance = height * (0.14 + weightRatio * 0.11);
  ctx.save();
  ctx.translate(wheelX, pivotY);
  ctx.rotate(swingAngle);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#101b20";
  ctx.lineWidth = 7 * scale;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, bobDistance);
  ctx.stroke();
  ctx.strokeStyle = "#b8c2ad";
  ctx.lineWidth = 2.5 * scale;
  ctx.beginPath();
  ctx.moveTo(-scale, 0);
  ctx.lineTo(-scale, bobDistance);
  ctx.stroke();
  ctx.strokeStyle = "#dfad5d";
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.arc(0, 0, 9 * scale, 0, Math.PI * 2);
  ctx.stroke();

  ctx.translate(0, bobDistance);
  ctx.shadowColor = "rgba(243, 187, 82, 0.55)";
  ctx.shadowBlur = 12 * scale;
  ctx.fillStyle = "#26383d";
  ctx.beginPath();
  ctx.ellipse(0, 0, 15 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f3bb52";
  ctx.lineWidth = 3 * scale;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#d9a24f";
  ctx.fillRect(-18 * scale, -3 * scale, 36 * scale, 6 * scale);
  ctx.fillStyle = "#f5d17b";
  ctx.beginPath();
  ctx.arc(0, 0, 3 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Steel grates and the yellow-black hazard edge around the water basin.
  ctx.fillStyle = "#46565a";
  ctx.fillRect(0, waterline - 7 * scale, width, 15 * scale);
  ctx.fillStyle = "#f3bb52";
  for (let x = 0; x < width; x += 32 * scale) {
    ctx.beginPath();
    ctx.moveTo(x, waterline - 7 * scale);
    ctx.lineTo(x + 13 * scale, waterline - 7 * scale);
    ctx.lineTo(x + 4 * scale, waterline + 8 * scale);
    ctx.lineTo(x - 9 * scale, waterline + 8 * scale);
    ctx.closePath();
    ctx.fill();
  }

  const water = ctx.createLinearGradient(0, waterline, 0, height);
  water.addColorStop(0, stage >= 6 ? "rgba(29, 169, 190, 0.88)" : "rgba(34, 156, 169, 0.8)");
  water.addColorStop(0.18, "rgba(16, 105, 127, 0.89)");
  water.addColorStop(1, "rgba(5, 37, 54, 0.98)");
  ctx.fillStyle = water;
  ctx.fillRect(0, waterline + 5 * scale, width, height - waterline);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, waterline, width, height - waterline);
  ctx.clip();
  for (let i = 0; i < 13; i++) {
    const y = waterline + 13 * scale + i * 13 * scale;
    const drift = (elapsed * (24 + i * 3) + i * width * 0.17) % (width + 110 * scale);
    const x = drift - 55 * scale;
    ctx.strokeStyle = `rgba(147, 235, 222, ${0.24 - i * 0.012})`;
    ctx.lineWidth = (1 + (i % 3) * 0.5) * scale;
    ctx.beginPath();
    ctx.moveTo(x, y + Math.sin(elapsed * 2 + i) * 2 * scale);
    ctx.quadraticCurveTo(x + 23 * scale, y - 3 * scale, x + 47 * scale, y);
    ctx.stroke();
  }

  for (let i = 0; i < 17; i++) {
    const x = ((i * 83 * scale + elapsed * (17 + i % 4 * 8)) % (width + 20 * scale)) - 10 * scale;
    const y = waterline + 17 * scale + ((i * 29 * scale + elapsed * (9 + i % 3 * 5)) % (height - waterline - 20 * scale));
    ctx.fillStyle = `rgba(178, 242, 222, ${0.28 + (i % 3) * 0.12})`;
    ctx.fillRect(x, y, (2 + i % 3) * scale, scale);
  }
  ctx.restore();

  // Moist air, suspended droplets and pool reflections.
  for (let i = 0; i < 16; i++) {
    const x = ((i * 137 * scale + Math.sin(elapsed * 0.7 + i) * 9 * scale) % width);
    const y = height * 0.24 + ((i * 47 * scale + elapsed * (8 + i % 4 * 3)) % (height * 0.48));
    ctx.fillStyle = "rgba(179, 226, 219, 0.3)";
    ctx.beginPath();
    ctx.arc(x, y, (1 + i % 2) * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function overlapsPlatform(x, y, platform) {
  const nearestX = Math.max(platform.x - platform.width / 2,
    Math.min(x, platform.x + platform.width / 2));
  const nearestY = Math.max(platform.y - platform.depth / 2,
    Math.min(y, platform.y + platform.depth / 2));
  return Math.hypot(x - nearestX, y - nearestY) < player.radius;
}

function drawMovingPlatforms(rect) {
  const scale = rect.width / 900;
  for (const platform of platforms) {
    const left = platform.x - platform.width / 2;
    const top = platform.y - platform.elevation;
    const thickness = 9 * scale;

    ctx.fillStyle = "rgba(2, 12, 17, 0.42)";
    ctx.fillRect(left + 5 * scale, top + platform.depth + 5 * scale,
      platform.width, thickness + 3 * scale);

    ctx.fillStyle = "#18272c";
    ctx.fillRect(left, top + platform.depth - 2 * scale, platform.width, thickness);

    ctx.fillStyle = platform.tunnel ? "#466d72" : "#647a7b";
    ctx.fillRect(left, top, platform.width, platform.depth);
    ctx.fillStyle = "#91a29a";
    ctx.fillRect(left, top, platform.width, 3 * scale);

    ctx.fillStyle = platform.surge ? "#ff704d" : platform.tunnel ? "#66dbe2" : "#e0ae54";
    for (let stripe = 0; stripe < platform.width; stripe += 27 * scale) {
      ctx.beginPath();
      ctx.moveTo(left + stripe, top + platform.depth);
      ctx.lineTo(left + stripe + 11 * scale, top + platform.depth);
      ctx.lineTo(left + stripe + 20 * scale, top + platform.depth - 5 * scale);
      ctx.lineTo(left + stripe + 9 * scale, top + platform.depth - 5 * scale);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(220, 235, 213, 0.36)";
    ctx.lineWidth = scale;
    ctx.beginPath();
    ctx.moveTo(left + 8 * scale, top + platform.depth * 0.48);
    ctx.lineTo(left + platform.width - 8 * scale, top + platform.depth * 0.48);
    ctx.stroke();
    if (platform.tunnel) {
      ctx.strokeStyle = "rgba(102, 219, 226, 0.8)";
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.moveTo(left + 3 * scale, top + platform.depth - 2 * scale);
      ctx.lineTo(left + platform.width - 3 * scale, top + platform.depth - 2 * scale);
      ctx.stroke();
    }
    if (platform.surge) {
      ctx.strokeStyle = "rgba(255, 112, 77, 0.9)";
      ctx.lineWidth = 2 * scale;
      ctx.strokeRect(left, top, platform.width, platform.depth);
    }

    ctx.fillStyle = "#142329";
    ctx.font = `${Math.max(7, 8 * scale)}px "DM Mono", monospace`;
    ctx.textAlign = "center";
    ctx.fillText(platform.tunnel ? `TUNNEL 0${platform.id - 2}` : `LIFT 0${platform.id + 1}`,
      platform.x, top + platform.depth * 0.42);
  }
}

function drawElectricSurge(rect) {
  if (stage !== 5 && stage !== 10) return;
  const surgeElapsed = stage === 10 ? stage10Elapsed : stage5Elapsed;
  const electric = getElectricState();
  const safePlatform = platforms[electric.platformIndex];
  if (!safePlatform) {
    console.error("Electric safe lift is missing.", {
      stage,
      platformIndex: electric.platformIndex,
      platformCount: platforms.length,
      stage5Elapsed,
      stage10Elapsed
    });
    return;
  }
  const safeRadius = Math.min(safePlatform.width * 0.42, 70);
  const active = electric.active;
  const boltPaths = [
    [rect.width * 0.04, rect.height * 0.16, rect.width * 0.94, rect.height * 0.66],
    [rect.width * 0.96, rect.height * 0.18, rect.width * 0.08, rect.height * 0.64],
    [rect.width * 0.18, rect.height * 0.12, rect.width * 0.82, rect.height * 0.62]
  ];

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = active ? "rgba(112, 239, 255, 0.92)" : "rgba(102, 219, 226, 0.32)";
  ctx.lineWidth = active ? 2.5 : 1.2;
  ctx.shadowColor = "#66dbe2";
  ctx.shadowBlur = active ? 23 : 8;
  ctx.setLineDash(active ? [] : [7, 9]);

  for (let bolt = 0; bolt < boltPaths.length; bolt++) {
    const [x1, y1, x2, y2] = boltPaths[bolt];
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let segment = 1; segment <= 12; segment++) {
      const progress = segment / 12;
      const x = x1 + (x2 - x1) * progress;
      const y = y1 + (y2 - y1) * progress;
      const jitter = active ? 16 : 5;
      const offset = segment === 12 || segment === 0
        ? 0
        : Math.sin(surgeElapsed * 19 + bolt * 7 + segment * 2.3) * jitter;
      ctx.lineTo(x + offset, y - offset * 0.6);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.shadowBlur = 0;

  const zoneY = safePlatform.y - safePlatform.elevation;
  const pulse = 1 + Math.sin(surgeElapsed * 7) * 0.06;
  ctx.translate(safePlatform.x, zoneY);
  ctx.fillStyle = active ? "rgba(102, 219, 226, 0.28)" : "rgba(102, 219, 226, 0.11)";
  ctx.beginPath();
  ctx.arc(0, 0, safeRadius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = active ? "#b9fff4" : "#66dbe2";
  ctx.lineWidth = active ? 3 : 2;
  ctx.setLineDash(active ? [] : [6, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, safeRadius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#e9fff7";
  ctx.font = '8px "DM Mono", monospace';
  ctx.textAlign = "center";
  ctx.shadowColor = "#66dbe2";
  ctx.shadowBlur = active ? 12 : 5;
  ctx.fillText(`SAFE LIFT 0${safePlatform.id + 1}`, 0, -safeRadius - 7);
  ctx.restore();
}

function draw() {
  const rect = canvas.getBoundingClientRect();
  drawBackground(rect);
  drawMovingPlatforms(rect);
  drawElectricSurge(rect);
  if (stage === 7) {
    const shadowVeil = ctx.createRadialGradient(
      rect.width * 0.5, rect.height * 0.42, rect.width * 0.12,
      rect.width * 0.5, rect.height * 0.42, rect.width * 0.7
    );
    shadowVeil.addColorStop(0, "rgba(35, 18, 54, 0.02)");
    shadowVeil.addColorStop(1, "rgba(17, 7, 32, 0.32)");
    ctx.fillStyle = shadowVeil;
    ctx.fillRect(0, 0, rect.width, rect.height);
  } else if (stage === 8) {
    const stormVeil = ctx.createRadialGradient(
      rect.width * 0.5, rect.height * 0.5, rect.width * 0.08,
      rect.width * 0.5, rect.height * 0.5, rect.width * 0.72
    );
    stormVeil.addColorStop(0, "rgba(112, 42, 38, 0.02)");
    stormVeil.addColorStop(1, "rgba(112, 42, 38, 0.28)");
    ctx.fillStyle = stormVeil;
    ctx.fillRect(0, 0, rect.width, rect.height);
  } else if (stage === 9) {
    const chaosPulse = 0.16 + Math.sin(stage9Elapsed * 4) * 0.04;
    const chaosVeil = ctx.createRadialGradient(
      rect.width * 0.5, rect.height * 0.48, rect.width * 0.06,
      rect.width * 0.5, rect.height * 0.48, rect.width * 0.76
    );
    chaosVeil.addColorStop(0, "rgba(140, 94, 36, 0.01)");
    chaosVeil.addColorStop(1, `rgba(140, 94, 36, ${chaosPulse})`);
    ctx.fillStyle = chaosVeil;
    ctx.fillRect(0, 0, rect.width, rect.height);
  } else if (stage === 10) {
    const corePulse = 0.18 + Math.sin(stage10Elapsed * 5) * 0.06;
    const coreVeil = ctx.createRadialGradient(
      rect.width * 0.5, rect.height * 0.5, rect.width * 0.04,
      rect.width * 0.5, rect.height * 0.5, rect.width * 0.78
    );
    coreVeil.addColorStop(0, "rgba(102, 219, 226, 0.02)");
    coreVeil.addColorStop(1, `rgba(102, 219, 226, ${corePulse})`);
    ctx.fillStyle = coreVeil;
    ctx.fillRect(0, 0, rect.width, rect.height);
  }

  for (let i = player.trail.length - 1; i >= 0; i--) {
    const point = player.trail[i];
    const alpha = (player.trail.length - i) / player.trail.length * 0.16;
    ctx.beginPath();
    ctx.fillStyle = `rgba(102, 219, 226, ${alpha})`;
    ctx.arc(point.x, point.y, player.radius * (1 - i / 18), 0, Math.PI * 2);
    ctx.fill();
  }

  for (const orb of orbs) {
    const pulse = 1 + Math.sin(orb.pulse) * 0.18;
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.shadowColor = "#f3bb52";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#f3bb52";
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(243, 187, 82, 0.42)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (hazards.some((hazard) => hazard.type === "chaser" && hazard.phase === "active")) {
    const echo = getDelayedPlayerPosition();
    ctx.save();
    ctx.strokeStyle = "rgba(214, 160, 255, 0.62)";
    ctx.fillStyle = "rgba(214, 160, 255, 0.82)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(echo.x, echo.y, player.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '8px "DM Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("3S ECHO", echo.x, echo.y - player.radius - 14);
    ctx.restore();
  }

  for (const hazard of hazards) {
    ctx.save();
    ctx.translate(hazard.x, hazard.y);

    if (hazard.type === "chaser") {
      const pulse = 1 + Math.sin(elapsed * 12 + hazard.rotation) * 0.1;
      ctx.shadowColor = "#b061ec";
      ctx.shadowBlur = hazard.phase === "warning" ? 11 : 24;
      if (hazard.phase === "warning") {
        ctx.fillStyle = "rgba(28, 17, 46, 0.66)";
        ctx.beginPath();
        ctx.arc(0, 0, hazard.radius * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#d6a0ff";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, hazard.radius * 1.65 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#f4e8ff";
        ctx.font = '8px "DM Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("3S TRACK LOCK", 0, 3);
      } else {
        const trailLength = 34;
        const direction = Math.atan2(hazard.vy, hazard.vx);
        ctx.save();
        ctx.rotate(direction);
        ctx.strokeStyle = "rgba(176, 97, 236, 0.58)";
        ctx.lineWidth = hazard.radius * 0.75;
        ctx.beginPath();
        ctx.moveTo(-trailLength, 0);
        ctx.lineTo(-hazard.radius * 0.4, 0);
        ctx.stroke();
        ctx.restore();

        ctx.rotate(hazard.rotation);
        ctx.fillStyle = "#241631";
        ctx.beginPath();
        for (let point = 0; point < 12; point++) {
          const angle = point / 12 * Math.PI * 2;
          const pointRadius = point % 2 === 0 ? hazard.radius * 1.18 : hazard.radius * 0.72;
          const x = Math.cos(angle) * pointRadius;
          const y = Math.sin(angle) * pointRadius;
          if (point === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#bc74ec";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#ffb8ed";
        ctx.beginPath();
        ctx.arc(-5, -2, 2, 0, Math.PI * 2);
        ctx.arc(5, -2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      continue;
    }

    if (hazard.type === "shadow") {
      const pulse = 1 + Math.sin(elapsed * 9) * 0.06;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = hazard.phase === "warning"
        ? "rgba(25, 16, 43, 0.38)"
        : "rgba(23, 12, 39, 0.82)";
      ctx.shadowColor = hazard.phase === "warning" ? "#8d6bbd" : "#c15bf1";
      ctx.shadowBlur = hazard.phase === "warning" ? 9 : 22;
      ctx.beginPath();
      ctx.ellipse(0, 0, hazard.radius, hazard.radius * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = hazard.phase === "warning"
        ? "rgba(243, 187, 82, 0.9)"
        : "rgba(193, 91, 241, 0.88)";
      ctx.lineWidth = 2;
      ctx.setLineDash(hazard.phase === "warning" ? [5, 4] : []);
      ctx.beginPath();
      ctx.ellipse(0, 0, hazard.radius * 0.84, hazard.radius * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#edf1d8";
      ctx.font = '8px "DM Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(hazard.phase === "warning" ? "SHADOW CHARGING" : "SHADOW", 0, 3);
      ctx.restore();
      continue;
    }

    if ((hazard.type === "torque" || hazard.type === "backspin") &&
        hazard.phase === "warning") {
      const angle = Math.atan2(hazard.vy, hazard.vx);
      ctx.rotate(angle);
      ctx.strokeStyle = hazard.type === "backspin"
        ? "rgba(243, 187, 82, 0.88)"
        : "rgba(255, 112, 77, 0.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(rect.width + rect.height, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.rotate(-angle);
      if (hazard.type === "backspin") {
        ctx.fillStyle = "#ffe09a";
        ctx.font = 'bold 9px "DM Mono", monospace';
        ctx.textAlign = "center";
        ctx.fillText("BACKSPIN", 0, -hazard.radius * 1.65);
      }
    }

    ctx.rotate(hazard.rotation);
    const isSpinningSpike = hazard.type === "torque" || hazard.type === "backspin";
    ctx.shadowColor = hazard.type === "backspin" ? "#f35d79" : "#ff6b45";
    ctx.shadowBlur = isSpinningSpike ? 22 : 14;
    ctx.fillStyle = hazard.type === "backspin"
      ? "#e64c70"
      : hazard.type === "torque" ? "#f3bb52" : "#ff6b45";
    ctx.beginPath();
    const points = hazard.type === "backspin" ? 20 : hazard.type === "torque" ? 16 : 6;
    for (let i = 0; i < points; i++) {
      const angle = i / points * Math.PI * 2;
      const pointRadius = isSpinningSpike && i % 2 === 0
        ? hazard.radius * (hazard.type === "backspin" ? 1.55 : 1.45)
        : hazard.radius * 0.72;
      const x = Math.cos(angle) * pointRadius;
      const y = Math.sin(angle) * pointRadius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    if (isSpinningSpike) {
      ctx.strokeStyle = hazard.type === "backspin" ? "#ffd0dd" : "#ffe09a";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#19262a";
      ctx.beginPath();
      ctx.arc(0, 0, hazard.radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 1.5 + 2.5 * particle.life / particle.maxLife, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  const jumpHeight = player.z;
  const shadowScale = 1 + jumpHeight / 55;

  ctx.save();
  ctx.translate(player.x, player.y + 3);
  ctx.scale(shadowScale, 1);
  ctx.fillStyle = `rgba(2, 12, 17, ${Math.max(0.08, 0.38 - jumpHeight / 260)})`;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  const walkBob = player.grounded && player.moving ? Math.sin(player.stepPhase) * 2 : 0;
  ctx.translate(player.x, player.y - jumpHeight - 10 + walkBob);
  ctx.rotate(player.facing + Math.PI / 2);

  // Backpack and boots sit behind the high-visibility work jacket.
  ctx.fillStyle = "#354b50";
  ctx.beginPath();
  ctx.roundRect(-8, -1, 16, 11, 4);
  ctx.fill();
  ctx.fillStyle = "#17262b";
  ctx.beginPath();
  ctx.roundRect(-7, 7, 5, 6, 2);
  ctx.roundRect(2, 7, 5, 6, 2);
  ctx.fill();

  ctx.shadowColor = "#66dbe2";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#dca64f";
  ctx.beginPath();
  ctx.roundRect(-7, -3, 14, 14, 5);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#f4d781";
  ctx.fillRect(-6, 2, 12, 2);
  ctx.fillStyle = "#e9c56c";
  ctx.beginPath();
  ctx.arc(0, -9, 6, 0, Math.PI * 2);
  ctx.fill();

  // Hard hat brim, lamp, and small side-lit gloves make the silhouette readable.
  ctx.fillStyle = "#f3bb52";
  ctx.beginPath();
  ctx.ellipse(0, -11, 7, 4.5, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -11, 16, 2);
  ctx.fillStyle = "#fff0b0";
  ctx.beginPath();
  ctx.arc(0, -14, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e5bd75";
  ctx.beginPath();
  ctx.arc(-9, 3, 2.5, 0, Math.PI * 2);
  ctx.arc(9, 3, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function loop(now) {
  const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.033));
  lastTime = now;
  if (state === "playing") update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "w", "a", "s", "d", " "].includes(key)) {
    event.preventDefault();
  }
  if (key === " ") {
    if (!event.repeat) jump();
  } else if (key === "p") {
    togglePause();
  } else if (key === "r") {
    if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      restartCurrentLevel();
    }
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

document.querySelector('[data-action="jump"]').addEventListener("pointerdown", (event) => {
  event.preventDefault();
  jump();
});

levelPickerSelect.addEventListener("change", () => {
  selectedLevel = Number(levelPickerSelect.value);
  refreshLevelPicker(false);
});
levelSelectButton.addEventListener("click", () => {
  state = "start";
  gameCard.classList.add("start-screen");
  gameOverOverlay.classList.add("hidden");
  gameOverOverlay.classList.remove("victory");
  startOverlay.classList.remove("hidden");
  instantRestartButton.hidden = true;
  refreshLevelPicker();
});
instantRestartButton.addEventListener("click", restartCurrentLevel);
soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  if (soundEnabled) ensureAudioContext();
  updateSoundButton();
});
startButton.addEventListener("click", () => {
  ensureAudioContext();
  startGame();
});
restartButton.addEventListener("click", () => {
  ensureAudioContext();
  startGame();
});
resumeButton.addEventListener("click", () => {
  ensureAudioContext();
  togglePause();
});
pauseButton.addEventListener("click", togglePause);
weightSlider.addEventListener("input", () => {
  pendulumWeight = Number(weightSlider.value);
  weightReadout.textContent = `${pendulumWeight}%`;
  updateTempoFeedback();
});
window.addEventListener("resize", resizeCanvas);

resizeCanvas();
resetGame();
requestAnimationFrame(loop);
