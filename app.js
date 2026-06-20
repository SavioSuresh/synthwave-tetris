// --- Tetris Constants & Configurations ---
const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30; // pixels

// Neon Synthwave Tetromino Colors
const SHAPE_COLORS = {
  'I': '#00f0ff', // Neon Cyan
  'O': '#ffdf00', // Neon Yellow
  'T': '#9d00ff', // Neon Purple
  'S': '#39ff14', // Neon Green
  'Z': '#ff073a', // Neon Red
  'J': '#005eff', // Neon Blue
  'L': '#ff5f00'  // Neon Orange
};

// Tetromino Matrices
const SHAPES = {
  'I': [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  'O': [
    [1, 1],
    [1, 1]
  ],
  'T': [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  'S': [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
  ],
  'Z': [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
  ],
  'J': [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  'L': [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
  ]
};

// --- Particles System ---
class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 8;
    this.vy = (Math.random() - 0.5) * 8 - 2.5; // Upward burst
    this.color = color;
    this.alpha = 1.0;
    this.decay = 0.02 + Math.random() * 0.02;
    this.size = 2 + Math.random() * 3;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.15; // Gravity
    this.alpha -= this.decay;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// --- Game Engine Variables ---
let canvas, ctx;
let holdCanvas, holdCtx;
let nextCanvas, nextCtx;

let grid = [];
let particles = [];
let activePiece = null;
let nextPieceType = null;
let holdPieceType = null;
let holdLocked = false;

let score = 0;
let level = 1;
let lines = 0;
let highScore = 0;

let gameInterval = null;
let isPlaying = false;
let isPaused = false;
let isGameOver = false;

// Speed details (milliseconds per tick) per level
let dropInterval = 1000;
let lastDropTime = 0;

// Random bag generator (standard 7-bag rule)
let bag = [];

// Initialize Page Elements
document.addEventListener("DOMContentLoaded", () => {
  canvas = document.getElementById("game-canvas");
  ctx = canvas.getContext("2d");

  holdCanvas = document.getElementById("hold-canvas");
  holdCtx = holdCanvas.getContext("2d");

  nextCanvas = document.getElementById("next-canvas");
  nextCtx = nextCanvas.getContext("2d");

  loadHighScore();
  setupEvents();
  resizeCanvases();
});

// Load High Score from LocalStorage
function loadHighScore() {
  const saved = localStorage.getItem("tetris_high_score");
  if (saved) {
    highScore = parseInt(saved, 10);
    updateUI();
  }
}

// Save High Score
function saveHighScore() {
  if (score > highScore) {
    highScore = score;
    localStorage.setItem("tetris_high_score", highScore.toString());
    updateUI();
  }
}

// Scale canvas for HD screen resolutions
function resizeCanvases() {
  // Main canvas sizes: 300 x 600
  canvas.width = COLS * BLOCK_SIZE;
  canvas.height = ROWS * BLOCK_SIZE;
}

// Shuffled bag-of-7 selector
function getNextPieceFromBag() {
  if (bag.length === 0) {
    bag = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
    // Fisher-Yates Shuffle
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  return bag.pop();
}

// Spawn next piece
function spawnPiece() {
  activePiece = {
    type: nextPieceType,
    matrix: SHAPES[nextPieceType],
    color: SHAPE_COLORS[nextPieceType],
    pos: {
      x: Math.floor((COLS - SHAPES[nextPieceType][0].length) / 2),
      y: nextPieceType === 'I' ? -1 : 0
    }
  };

  nextPieceType = getNextPieceFromBag();
  holdLocked = false;

  // Draw Next queue preview
  drawCenteredPreview(nextCanvas, nextPieceType);

  // Check initial spawn collision (triggers Game Over)
  if (checkCollision()) {
    gameOver();
  }
}

// Reset Game Grid
function resetGrid() {
  grid = [];
  for (let r = 0; r < ROWS; r++) {
    grid.push(new Array(COLS).fill(0));
  }
}

// --- Collision Detection ---
function checkCollision(offset = { x: 0, y: 0 }, matrix = activePiece.matrix) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        const boardX = activePiece.pos.x + c + offset.x;
        const boardY = activePiece.pos.y + r + offset.y;

        // Wall collisions
        if (boardX < 0 || boardX >= COLS || boardY >= ROWS) {
          return true;
        }

        // Locked pieces collision (ignore above ceil)
        if (boardY >= 0 && grid[boardY][boardX] !== 0) {
          return true;
        }
      }
    }
  }
  return false;
}

// --- Game Logic Actions ---

function moveLeft() {
  if (!isPlaying || isPaused || isGameOver) return;
  if (!checkCollision({ x: -1, y: 0 })) {
    activePiece.pos.x--;
    sound.playMove();
  }
}

function moveRight() {
  if (!isPlaying || isPaused || isGameOver) return;
  if (!checkCollision({ x: 1, y: 0 })) {
    activePiece.pos.x++;
    sound.playMove();
  }
}

function softDrop() {
  if (!isPlaying || isPaused || isGameOver) return;
  if (!checkCollision({ x: 0, y: 1 })) {
    activePiece.pos.y++;
    score += 1; // Soft drop points
    updateUI();
  } else {
    lockPiece();
  }
}

function hardDrop() {
  if (!isPlaying || isPaused || isGameOver) return;
  let dropDistance = 0;
  while (!checkCollision({ x: 0, y: 1 })) {
    activePiece.pos.y++;
    dropDistance++;
  }
  score += dropDistance * 2; // Hard drop double points
  sound.playDrop();
  lockPiece();
}

function rotatePiece() {
  if (!isPlaying || isPaused || isGameOver) return;
  const originalMatrix = activePiece.matrix;
  
  // Rotate 90 deg clockwise
  const rotated = activePiece.matrix[0].map((_, i) =>
    activePiece.matrix.map(row => row[i]).reverse()
  );

  activePiece.matrix = rotated;

  // Wall kick tests (basic displacements to allow rotating near edges/blocks)
  const kicks = [
    { x: 0, y: 0 },
    { x: -1, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: 0 },
    { x: 2, y: 0 },
    { x: 0, y: -1 },
    { x: 0, y: -2 }
  ];

  let success = false;
  for (let kick of kicks) {
    if (!checkCollision({ x: kick.x, y: kick.y })) {
      activePiece.pos.x += kick.x;
      activePiece.pos.y += kick.y;
      success = true;
      break;
    }
  }

  if (!success) {
    activePiece.matrix = originalMatrix; // Revert
  } else {
    sound.playRotate();
  }
}

// Hold Piece mechanics
function holdPiece() {
  if (!isPlaying || isPaused || isGameOver || holdLocked) return;

  sound.playRotate();

  if (holdPieceType === null) {
    holdPieceType = activePiece.type;
    spawnPiece();
  } else {
    const temp = holdPieceType;
    holdPieceType = activePiece.type;
    nextPieceType = temp; // Set next piece as the old hold, then spawn
    spawnPiece();
  }

  holdLocked = true;
  drawCenteredPreview(holdCanvas, holdPieceType);
}

// Lock falling piece into game grid
function lockPiece() {
  const matrix = activePiece.matrix;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        const boardX = activePiece.pos.x + c;
        const boardY = activePiece.pos.y + r;

        // If piece locks above ceiling, game over
        if (boardY < 0) {
          gameOver();
          return;
        }
        grid[boardY][boardX] = activePiece.type; // Save shape letter to grid
      }
    }
  }

  clearLines();
  spawnPiece();
}

// Clear full rows, trigger scoring & particle actions
function clearLines() {
  let linesClearedThisTurn = 0;
  
  for (let r = ROWS - 1; r >= 0; r--) {
    // If every item in row is filled
    if (grid[r].every(value => value !== 0)) {
      linesClearedThisTurn++;

      // Trigger sparks
      spawnClearParticles(r);

      // Remove row and append empty one on top
      grid.splice(r, 1);
      grid.unshift(new Array(COLS).fill(0));
      r++; // Stay on same row index since we shifted rows down
    }
  }

  if (linesClearedThisTurn > 0) {
    lines += linesClearedThisTurn;
    
    // Scoring logic (standard arcade Tetris rules)
    const lineScores = [0, 100, 300, 500, 800];
    score += (lineScores[linesClearedThisTurn] || 800) * level;

    // Check level progression (every 10 lines)
    const targetLevel = Math.floor(lines / 10) + 1;
    if (targetLevel > level) {
      level = targetLevel;
      sound.playLevelUp();
      // Speed up: drops faster as level grows
      dropInterval = Math.max(100, 1000 - (level - 1) * 80);
    } else {
      sound.playLineClear(linesClearedThisTurn);
    }

    saveHighScore();
    updateUI();
  }
}

// Spark emitter along a row index
function spawnClearParticles(rowY) {
  const pixelY = rowY * BLOCK_SIZE + BLOCK_SIZE / 2;
  for (let c = 0; c < COLS; c++) {
    const pixelX = c * BLOCK_SIZE + BLOCK_SIZE / 2;
    const shapeType = grid[rowY][c];
    const color = SHAPE_COLORS[shapeType] || '#ffffff';
    
    // Spawn multiple sparks per block
    for (let i = 0; i < 4; i++) {
      particles.push(new Particle(pixelX, pixelY, color));
    }
  }
}

// Ghost Piece Projection calculation
function getGhostY() {
  let ghostY = activePiece.pos.y;
  while (!checkCollision({ x: 0, y: ghostY - activePiece.pos.y + 1 })) {
    ghostY++;
  }
  return ghostY;
}

// Update game interface stats
function updateUI() {
  document.getElementById("score").textContent = formatStat(score);
  document.getElementById("level").textContent = level;
  document.getElementById("lines").textContent = lines;
  document.getElementById("high-score").textContent = formatStat(highScore);
}

function formatStat(num) {
  return num.toString().padStart(6, '0');
}

// --- Main Drawing Loop ---

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 1. Draw glowing grid backdrop
  drawGridLines();

  // 2. Draw landed board blocks
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (grid[r][c] !== 0) {
        const type = grid[r][c];
        drawBlock(ctx, c, r, SHAPE_COLORS[type], BLOCK_SIZE);
      }
    }
  }

  // 3. Draw active piece & ghost projection
  if (activePiece) {
    const ghostY = getGhostY();
    
    // Draw ghost projection first (behind active piece)
    drawPiece(ctx, activePiece.matrix, activePiece.pos.x, ghostY, activePiece.color, true);
    
    // Draw real falling piece
    drawPiece(ctx, activePiece.matrix, activePiece.pos.x, activePiece.pos.y, activePiece.color, false);
  }

  // 4. Update and render spark particles
  drawParticles();
}

// Draw faint grid grid lines
function drawGridLines() {
  ctx.strokeStyle = "rgba(150, 0, 255, 0.05)";
  ctx.lineWidth = 1;
  
  for (let r = 0; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK_SIZE);
    ctx.lineTo(canvas.width, r * BLOCK_SIZE);
    ctx.stroke();
  }
  for (let c = 0; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK_SIZE, 0);
    ctx.lineTo(c * BLOCK_SIZE, canvas.height);
    ctx.stroke();
  }
}

// Draw single Tetris block
function drawBlock(targetCtx, x, y, colorCode, size, isGhost = false) {
  const xPos = x * size;
  const yPos = y * size;

  if (isGhost) {
    targetCtx.save();
    targetCtx.strokeStyle = colorCode;
    targetCtx.lineWidth = 1.5;
    targetCtx.strokeRect(xPos + 2, yPos + 2, size - 4, size - 4);
    targetCtx.fillStyle = colorCode + "15"; // Very faint fill
    targetCtx.fillRect(xPos + 3, yPos + 3, size - 6, size - 6);
    targetCtx.restore();
    return;
  }

  // Premium Neon Block design
  targetCtx.save();
  
  // Neon Drop Shadow Glow
  targetCtx.shadowColor = colorCode;
  targetCtx.shadowBlur = 6;
  targetCtx.fillStyle = colorCode;

  // Rounded rectangle paths
  const radius = 4;
  targetCtx.beginPath();
  targetCtx.roundRect(xPos + 1.5, yPos + 1.5, size - 3, size - 3, radius);
  targetCtx.fill();
  
  // Reset shadow for performance/transparency
  targetCtx.shadowBlur = 0;

  // Overlay glossy sheen gradient
  const gradient = targetCtx.createLinearGradient(xPos, yPos, xPos, yPos + size);
  gradient.addColorStop(0, "rgba(255, 255, 255, 0.4)");
  gradient.addColorStop(0.2, "rgba(255, 255, 255, 0.05)");
  gradient.addColorStop(0.8, "rgba(0, 0, 0, 0.1)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0.4)");
  
  targetCtx.fillStyle = gradient;
  targetCtx.beginPath();
  targetCtx.roundRect(xPos + 2.5, yPos + 2.5, size - 5, size - 5, radius - 1);
  targetCtx.fill();

  // Faint top/left bevel inner stroke
  targetCtx.strokeStyle = "rgba(255, 255, 255, 0.35)";
  targetCtx.lineWidth = 1;
  targetCtx.beginPath();
  targetCtx.moveTo(xPos + 4, yPos + size - 4);
  targetCtx.lineTo(xPos + 4, yPos + 4);
  targetCtx.lineTo(xPos + size - 4, yPos + 4);
  targetCtx.stroke();

  targetCtx.restore();
}

// Draw full tetromino shape matrix
function drawPiece(targetCtx, matrix, startX, startY, color, isGhost = false) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        drawBlock(targetCtx, startX + c, startY + r, color, BLOCK_SIZE, isGhost);
      }
    }
  }
}

// Render and filter dead particles
function drawParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update();
    if (particles[i].alpha <= 0) {
      particles.splice(i, 1);
    } else {
      particles[i].draw(ctx);
    }
  }
}

// Render centered shape inside Next and Hold mini panels
function drawCenteredPreview(targetCanvas, pieceType) {
  const targetCtx = targetCanvas.getContext("2d");
  targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  if (!pieceType) return;

  const matrix = SHAPES[pieceType];
  const color = SHAPE_COLORS[pieceType];

  // Trim empty borders of preview matrix to find tight coordinates
  let minX = matrix.length, maxX = -1, minY = matrix.length, maxY = -1;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        if (c < minX) minX = c;
        if (c > maxX) maxX = c;
        if (r < minY) minY = r;
        if (r > maxY) maxY = r;
      }
    }
  }

  const blockW = maxX - minX + 1;
  const blockH = maxY - minY + 1;

  const previewBlockSize = 16;
  // Calculate grid offsets to keep it centered
  const startX = (targetCanvas.width - blockW * previewBlockSize) / 2 - minX * previewBlockSize;
  const startY = (targetCanvas.height - blockH * previewBlockSize) / 2 - minY * previewBlockSize;

  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        drawBlock(
          targetCtx,
          (startX + c * previewBlockSize) / previewBlockSize,
          (startY + r * previewBlockSize) / previewBlockSize,
          color,
          previewBlockSize
        );
      }
    }
  }
}

// --- Main Game Loop Timer ---

function gameLoop(time) {
  if (!isPlaying || isPaused || isGameOver) return;

  const deltaTime = time - lastDropTime;
  if (deltaTime > dropInterval) {
    softDrop();
    lastDropTime = time;
  }

  draw();
  requestAnimationFrame(gameLoop);
}

// --- State Transitions ---

function startGame() {
  sound.init(); // Initialize audio context on player click
  
  document.getElementById("overlay").classList.remove("show");
  document.getElementById("start-screen").classList.add("hidden");
  document.getElementById("pause-screen").classList.add("hidden");
  document.getElementById("game-over-screen").classList.add("hidden");

  resetGrid();
  particles = [];
  score = 0;
  level = 1;
  lines = 0;
  dropInterval = 1000;
  bag = [];
  holdPieceType = null;

  drawCenteredPreview(holdCanvas, null);
  updateUI();

  nextPieceType = getNextPieceFromBag();
  spawnPiece();

  isPlaying = true;
  isPaused = false;
  isGameOver = false;

  lastDropTime = performance.now();
  requestAnimationFrame(gameLoop);

  // Play BGM if active
  if (sound.bgmEnabled) {
    sound.startBGM();
  }
}

function pauseGame() {
  if (!isPlaying || isGameOver) return;

  isPaused = !isPaused;
  const overlay = document.getElementById("overlay");
  const pauseScreen = document.getElementById("pause-screen");

  if (isPaused) {
    overlay.classList.add("show");
    pauseScreen.classList.remove("hidden");
    sound.stopBGM();
  } else {
    overlay.classList.remove("show");
    pauseScreen.classList.add("hidden");
    lastDropTime = performance.now();
    requestAnimationFrame(gameLoop);
    if (sound.bgmEnabled) {
      sound.startBGM();
    }
  }
}

function gameOver() {
  isPlaying = false;
  isGameOver = true;
  sound.playGameOver();
  sound.stopBGM();

  document.getElementById("final-score").textContent = score;
  document.getElementById("final-level").textContent = level;

  document.getElementById("overlay").classList.add("show");
  document.getElementById("game-over-screen").classList.remove("hidden");
}

// --- Event Handlers & Input Mappings ---

function setupEvents() {
  // Keypress events
  window.addEventListener("keydown", event => {
    if (isGameOver) return;

    switch (event.key) {
      case "ArrowLeft":
      case "a":
      case "A":
        moveLeft();
        event.preventDefault();
        break;
      case "ArrowRight":
      case "d":
      case "D":
        moveRight();
        event.preventDefault();
        break;
      case "ArrowDown":
      case "s":
      case "S":
        softDrop();
        event.preventDefault();
        break;
      case "ArrowUp":
      case "w":
      case "W":
        rotatePiece();
        event.preventDefault();
        break;
      case " ": // Spacebar
        hardDrop();
        event.preventDefault();
        break;
      case "c":
      case "C":
      case "Shift":
        holdPiece();
        event.preventDefault();
        break;
      case "p":
      case "P":
      case "Escape":
        pauseGame();
        event.preventDefault();
        break;
    }
  });

  // UI buttons click events
  document.getElementById("start-btn").addEventListener("click", () => startGame());
  document.getElementById("resume-btn").addEventListener("click", () => pauseGame());
  document.getElementById("restart-btn").addEventListener("click", () => startGame());

  // Audio Toggles
  const bgmBtn = document.getElementById("bgm-toggle");
  bgmBtn.addEventListener("click", () => {
    const isPlayingMel = sound.toggleBGM();
    if (isPlayingMel) {
      bgmBtn.classList.remove("muted");
    } else {
      bgmBtn.classList.add("muted");
    }
  });
  // Default muted on start
  bgmBtn.classList.add("muted");

  const sfxBtn = document.getElementById("sfx-toggle");
  sfxBtn.addEventListener("click", () => {
    sound.sfxEnabled = !sound.sfxEnabled;
    if (sound.sfxEnabled) {
      sfxBtn.classList.remove("muted");
    } else {
      sfxBtn.classList.add("muted");
    }
  });

  // Mobile virtual buttons event hooks
  hookTouchButton("btn-left", () => moveLeft());
  hookTouchButton("btn-right", () => moveRight());
  hookTouchButton("btn-rotate", () => rotatePiece());
  hookTouchButton("btn-down", () => softDrop());
  hookTouchButton("btn-drop", () => hardDrop());
  hookTouchButton("btn-hold", () => holdPiece());
}

// Mobile touch buttons support
function hookTouchButton(id, callback) {
  const btn = document.getElementById(id);
  if (!btn) return;

  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!isPlaying || isPaused || isGameOver) return;
    callback();
  });
}
