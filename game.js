/* Water Campus Challenge — Memory Matching & Delivery Game */

const GRID_SIZE = 4;
const CYLINDER_CAPACITY = 4;
const COLORS = ["red", "green", "blue", "yellow"];
const TIMER_SECONDS = 90;
const BASE_REWARD = 150;

const JERRYCAN_LOGO_SVG = `<img src="logo.png" alt="charity: water" width="34" height="34" style="display:block; margin:auto; object-fit:contain;">`;

const CHARITY_ICONS = ["💧", "🚰", JERRYCAN_LOGO_SVG, "🧼", "🚿", "🧴", "🏥", "⛲"];

const PHASE = {
  CYLINDER_SORT: "cylinder_sort",
  UNLOCK_ANIM: "unlock_anim",
  PIPE_REVEAL: "pipe_reveal", // keeps existing phase name to minimize logic changes
  VICTORY: "victory",
  SESSION_COMPLETE: "session_complete",
};

// DOM
const startScreen = document.getElementById("startScreen");
const startGameBtn = document.getElementById("startGameBtn");
const gameApp = document.getElementById("gameApp");
const phaseLabel = document.getElementById("phaseLabel");
const timerBox = document.getElementById("timerBox");
const timerValue = document.getElementById("timerValue");
const gridPanel = document.getElementById("gridPanel");
const gridLockOverlay = document.getElementById("gridLockOverlay");
const pipeGrid = document.getElementById("pipeGrid");
const powerBeam = document.getElementById("powerBeam");
const cylindersEl = document.getElementById("cylinders");
const zoneHint = document.getElementById("zoneHint");
const victoryScene = document.getElementById("victoryScene");
const boyEl = document.getElementById("boy");
const bucketEl = document.getElementById("bucket");
const statusEl = document.getElementById("status");
const sessionComplete = document.getElementById("sessionComplete");
const rewardPoints = document.getElementById("rewardPoints");
const playAgainBtn = document.getElementById("playAgainBtn");

// State
let phase = PHASE.CYLINDER_SORT;
/** @type {string[][]} */
let cylinders = [];
let selectedCylinder = null;
let pipeCells = []; // Stores the matching card grid state
let selectedCards = []; // Tracks currently flipped cards
let timerRemaining = TIMER_SECONDS;
let timerInterval = null;
let inputLocked = false;

function buildPipeGrid() {
  // Generate 8 pairs of cards
  let cards = [...CHARITY_ICONS, ...CHARITY_ICONS];
  shuffleArray(cards);

  pipeCells = [];
  let idx = 0;
  for (let row = 0; row < GRID_SIZE; row++) {
    pipeCells[row] = [];
    for (let col = 0; col < GRID_SIZE; col++) {
      pipeCells[row][col] = {
        icon: cards[idx++],
        revealed: false,
        matched: false,
      };
    }
  }
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildCylinders() {
  const segments = [];
  COLORS.forEach((color) => {
    for (let i = 0; i < CYLINDER_CAPACITY; i++) segments.push(color);
  });
  shuffleArray(segments);

  cylinders = Array.from({ length: 6 }, () => []);
  let idx = 0;
  for (let c = 0; c < 4; c++) {
    for (let s = 0; s < CYLINDER_CAPACITY; s++) {
      cylinders[c].push(segments[idx++]);
    }
  }
}

function renderCylinders() {
  cylindersEl.innerHTML = "";
  cylinders.forEach((contents, i) => {
    const el = document.createElement("div");
    el.className = "cylinder";
    if (phase !== PHASE.CYLINDER_SORT) el.classList.add("disabled");
    if (selectedCylinder === i) el.classList.add("selected");

    const glass = document.createElement("div");
    glass.className = "cylinder-glass";

    contents.forEach((color) => {
      const seg = document.createElement("div");
      seg.className = `cylinder-segment color-${color}`;
      glass.appendChild(seg);
    });

    const label = document.createElement("span");
    label.className = "cylinder-label";
    label.textContent = String(i + 1);

    el.appendChild(glass);
    el.appendChild(label);
    el.addEventListener("click", () => onCylinderClick(i));
    cylindersEl.appendChild(el);
  });
}

function renderPipeGrid() {
  pipeGrid.innerHTML = "";

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const cell = document.createElement("div");
      cell.className = "grid-cell";
      cell.dataset.col = String(col);
      cell.dataset.row = String(row);

      const data = pipeCells[row][col];

      // Card back (blank face)
      const blank = document.createElement("div");
      blank.className = "blank-face";
      blank.textContent = "?";
      cell.appendChild(blank);

      // Card front (icon)
      const visual = document.createElement("div");
      visual.className = "card-icon";
      visual.innerHTML = data.icon;
      cell.appendChild(visual);

      if (data.revealed) cell.classList.add("revealed");
      if (data.matched) cell.classList.add("matched");

      if (phase === PHASE.PIPE_REVEAL) {
        cell.addEventListener("click", () => onGridCellClick(col, row));
      }

      pipeGrid.appendChild(cell);
    }
  }
}

function setStatus(msg) {
  statusEl.textContent = msg;
}

function setPhaseLabel(text) {
  phaseLabel.textContent = text;
}

function isCylinderSorted(contents) {
  if (contents.length === 0) return true;
  return contents.every((c) => c === contents[0]);
}

function allCylindersSorted() {
  return cylinders.every(isCylinderSorted);
}

function canPour(fromIdx, toIdx) {
  if (fromIdx === toIdx) return false;
  const from = cylinders[fromIdx];
  const to = cylinders[toIdx];
  if (from.length === 0) return false;
  if (to.length >= CYLINDER_CAPACITY) return false;

  const topColor = from[from.length - 1];
  if (to.length === 0) return true;
  return to[to.length - 1] === topColor;
}

function pour(fromIdx, toIdx) {
  const from = cylinders[fromIdx];
  const to = cylinders[toIdx];
  const topColor = from[from.length - 1];

  let count = 0;
  for (let i = from.length - 1; i >= 0; i--) {
    if (from[i] !== topColor) break;
    count++;
  }

  const space = CYLINDER_CAPACITY - to.length;
  const moveCount = Math.min(count, space);

  for (let i = 0; i < moveCount; i++) {
    to.push(from.pop());
  }
}

function onCylinderClick(index) {
  if (phase !== PHASE.CYLINDER_SORT || inputLocked) return;

  if (selectedCylinder === null) {
    if (cylinders[index].length === 0) return;
    selectedCylinder = index;
    renderCylinders();
    setStatus(`Cylinder ${index + 1} selected. Tap a destination cylinder.`);
    return;
  }

  if (selectedCylinder === index) {
    selectedCylinder = null;
    renderCylinders();
    setStatus("Selection cleared. Tap a cylinder to pour.");
    return;
  }

  if (!canPour(selectedCylinder, index)) {
    setStatus("Can't pour there — need space and matching top color.");
    selectedCylinder = null;
    renderCylinders();
    return;
  }

  pour(selectedCylinder, index);
  selectedCylinder = null;
  renderCylinders();

  if (allCylindersSorted()) {
    setStatus("Perfect! Power is flowing to the grid...");
    beginUnlockAnimation();
  } else {
    setStatus("Good pour! Keep sorting the colors.");
  }
}

async function beginUnlockAnimation() {
  phase = PHASE.UNLOCK_ANIM;
  inputLocked = true;
  selectedCylinder = null;
  renderCylinders();
  setPhaseLabel("Phase 2: Powering Up the Grid");

  powerBeam.classList.add("active");
  await wait(600);

  gridPanel.classList.remove("locked");
  gridPanel.classList.add("active");
  gridLockOverlay.classList.add("hidden");

  await wait(700);
  powerBeam.classList.remove("active");

  beginPipePhase();
}

function beginPipePhase() {
  phase = PHASE.PIPE_REVEAL;
  inputLocked = false;
  selectedCards = [];
  setPhaseLabel("Phase 3: Match the Charity Icons");
  zoneHint.textContent = "Tap cards to flip them and find matching pairs.";
  setStatus("Find all 8 matching pairs before time runs out!");
  timerBox.classList.remove("hidden");
  startTimer();
  renderPipeGrid();
}

function onGridCellClick(col, row) {
  if (phase !== PHASE.PIPE_REVEAL || inputLocked) return;

  const cell = pipeCells[row][col];
  
  // Ignore clicks on already revealed or matched cards
  if (cell.revealed || cell.matched) return;

  // Reveal (flip) card
  cell.revealed = true;
  renderPipeGrid();

  selectedCards.push({ col, row });

  if (selectedCards.length === 2) {
    inputLocked = true;
    const first = pipeCells[selectedCards[0].row][selectedCards[0].col];
    const second = pipeCells[selectedCards[1].row][selectedCards[1].col];

    if (first.icon === second.icon) {
      // It's a match!
      first.matched = true;
      second.matched = true;
      
      setTimeout(() => {
        selectedCards = [];
        inputLocked = false;
        renderPipeGrid();

        // Check if all cards matched
        const allMatched = pipeCells.every(r => r.every(c => c.matched));
        if (allMatched) {
          triggerVictory();
        }
      }, 500);
    } else {
      // Not a match, flip back over after 1 second
      setTimeout(() => {
        first.revealed = false;
        second.revealed = false;
        selectedCards = [];
        inputLocked = false;
        renderPipeGrid();
      }, 1000);
    }
  }
}

function startTimer() {
  stopTimer();
  timerRemaining = TIMER_SECONDS;
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    timerRemaining--;
    updateTimerDisplay();
    if (timerRemaining <= 0) {
      stopTimer();
      onTimeUp();
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerDisplay() {
  const mins = Math.floor(timerRemaining / 60);
  const secs = timerRemaining % 60;
  timerValue.textContent = `${mins}:${secs.toString().padStart(2, "0")}`;
  timerValue.classList.toggle("urgent", timerRemaining <= 15);
}

function onTimeUp() {
  if (phase !== PHASE.PIPE_REVEAL) return;
  inputLocked = true;
  phase = PHASE.SESSION_COMPLETE;
  document.querySelector(".complete-card h2").textContent = "Time's Up!";
  document.querySelector(".complete-msg").textContent = "The pipeline wasn't finished in time. Try again!";
  rewardPoints.textContent = "+0";
  sessionComplete.classList.remove("hidden");
  setStatus("");
}

async function triggerVictory() {
  phase = PHASE.VICTORY;
  inputLocked = true;
  stopTimer();
  setPhaseLabel("Phase 4: Victory!");
  setStatus("All pairs matched! Watch the boy deliver clean water...");

  boyEl.classList.add("walk-to-valve");
  await wait(1000);

  boyEl.classList.add("pumping");
  setStatus("The boy is pumping the valve...");
  await wait(3600);
  boyEl.classList.remove("pumping");

  setStatus("Water is flowing!");
  await wait(500);

  bucketEl.classList.add("filled");
  setStatus("The bucket is full!");
  await wait(1200);

  boyEl.classList.remove("walk-to-valve");
  boyEl.classList.add("walk-to-bucket");
  await wait(900);

  boyEl.classList.add("waving");
  setStatus("Great job! The boy waves goodbye...");
  await wait(2000);

  boyEl.classList.remove("waving", "walk-to-bucket");
  boyEl.classList.add("walk-off");
  bucketEl.classList.add("carried");
  await wait(1500);

  alert("💧 Thank you! All charity icons matched and clean water is flowing!");
  showSessionComplete();
}

function showSessionComplete() {
  phase = PHASE.SESSION_COMPLETE;
  document.querySelector(".complete-card h2").textContent = "💧 Thank You!";
  document.querySelector(".complete-msg").textContent = "100% of public donations go directly to water projects.";
  const bonus = Math.max(0, timerRemaining) * 2;
  const total = BASE_REWARD + bonus;
  rewardPoints.textContent = `+${total}`;
  sessionComplete.classList.remove("hidden");
  setStatus("");
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function initGame() {
  phase = PHASE.CYLINDER_SORT;
  inputLocked = false;
  selectedCylinder = null;
  selectedCards = [];
  stopTimer();
  timerBox.classList.add("hidden");
  timerValue.classList.remove("urgent");
  gridPanel.classList.add("locked");
  gridPanel.classList.remove("active");
  gridLockOverlay.classList.remove("hidden");
  powerBeam.classList.remove("active");
  sessionComplete.classList.add("hidden");
  boyEl.className = "boy";
  bucketEl.classList.remove("filled", "carried");

  setPhaseLabel("Phase 1: Sort the Cylinders");
  zoneHint.textContent = "Tap a cylinder, then tap another to pour the top color.";
  setStatus("Sort each color into its own cylinder.");

  buildCylinders();
  buildPipeGrid();
  renderCylinders();
  renderPipeGrid();
}

playAgainBtn.addEventListener("click", initGame);

// Start Game button — hides start screen, shows game, and initializes
startGameBtn.addEventListener("click", () => {
  startScreen.classList.add("hidden");
  gameApp.classList.remove("hidden");
  initGame();
});
