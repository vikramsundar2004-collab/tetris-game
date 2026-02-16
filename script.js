const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = {
  I: "#22d3ee",
  O: "#facc15",
  T: "#a78bfa",
  S: "#4ade80",
  Z: "#f87171",
  J: "#60a5fa",
  L: "#fb923c"
};

const SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  Z: [[1, 1, 0], [0, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]]
};

const DROP_MS_BASE = 900;

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const levelEl = document.getElementById("level");
const restartBtn = document.getElementById("restart");
const overlay = document.getElementById("overlay");
const overlayText = document.getElementById("overlay-text");

let board;
let current;
let score;
let lines;
let level;
let dropTimer;
let dropInterval;
let gameOver;
let paused;
let frameReq;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function randomPiece() {
  const keys = Object.keys(SHAPES);
  const type = keys[Math.floor(Math.random() * keys.length)];
  const shape = SHAPES[type].map((row) => [...row]);
  return {
    type,
    shape,
    x: Math.floor((COLS - shape[0].length) / 2),
    y: 0
  };
}

function rotate(shape) {
  const h = shape.length;
  const w = shape[0].length;
  const out = Array.from({ length: w }, () => Array(h).fill(0));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      out[x][h - 1 - y] = shape[y][x];
    }
  }
  return out;
}

function collides(piece, dx = 0, dy = 0, testShape = piece.shape) {
  for (let y = 0; y < testShape.length; y++) {
    for (let x = 0; x < testShape[y].length; x++) {
      if (!testShape[y][x]) continue;
      const nx = piece.x + x + dx;
      const ny = piece.y + y + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function merge(piece) {
  piece.shape.forEach((row, y) => {
    row.forEach((value, x) => {
      if (!value) return;
      const by = piece.y + y;
      if (by < 0) return;
      board[by][piece.x + x] = piece.type;
    });
  });
}

function clearLines() {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every(Boolean)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(null));
      cleared++;
      y++;
    }
  }
  if (!cleared) return;

  const scoring = [0, 100, 300, 500, 800];
  score += scoring[cleared] * level;
  lines += cleared;
  level = 1 + Math.floor(lines / 10);
  dropInterval = Math.max(90, DROP_MS_BASE - (level - 1) * 70);
  syncStats();
}

function spawnNext() {
  current = randomPiece();
  if (collides(current)) {
    gameOver = true;
    showOverlay("Game Over");
  }
}

function hardDrop() {
  if (gameOver || paused) return;
  while (!collides(current, 0, 1)) {
    current.y++;
    score += 2;
  }
  lockPiece();
}

function lockPiece() {
  merge(current);
  clearLines();
  spawnNext();
}

function move(dx) {
  if (gameOver || paused) return;
  if (!collides(current, dx, 0)) current.x += dx;
}

function softDrop() {
  if (gameOver || paused) return;
  if (!collides(current, 0, 1)) {
    current.y++;
    score += 1;
    syncStats();
  } else {
    lockPiece();
  }
}

function rotateCurrent() {
  if (gameOver || paused) return;
  const rotated = rotate(current.shape);

  // Basic wall kicks to allow rotation near edges.
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collides(current, kick, 0, rotated)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
  const cellStroke = getComputedStyle(document.documentElement).getPropertyValue("--cell-stroke").trim() || "#0b1020";
  ctx.strokeStyle = cellStroke;
  ctx.lineWidth = 2;
  ctx.strokeRect(x * BLOCK, y * BLOCK, BLOCK, BLOCK);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (board[y][x]) drawCell(x, y, COLORS[board[y][x]]);
    }
  }

  current.shape.forEach((row, y) => {
    row.forEach((value, x) => {
      if (!value) return;
      const drawY = current.y + y;
      if (drawY >= 0) drawCell(current.x + x, drawY, COLORS[current.type]);
    });
  });
}

function tick(ts) {
  if (gameOver) {
    draw();
    return;
  }

  if (!dropTimer) dropTimer = ts;
  const delta = ts - dropTimer;

  if (!paused && delta >= dropInterval) {
    softDrop();
    dropTimer = ts;
  }

  draw();
  frameReq = requestAnimationFrame(tick);
}

function syncStats() {
  scoreEl.textContent = String(score);
  linesEl.textContent = String(lines);
  levelEl.textContent = String(level);
}

function showOverlay(text) {
  overlayText.textContent = text;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (paused) showOverlay("Paused");
  else {
    hideOverlay();
    dropTimer = performance.now();
  }
}

function reset() {
  cancelAnimationFrame(frameReq);
  board = createBoard();
  current = randomPiece();
  score = 0;
  lines = 0;
  level = 1;
  dropTimer = 0;
  dropInterval = DROP_MS_BASE;
  gameOver = false;
  paused = false;
  hideOverlay();
  syncStats();

  if (collides(current)) {
    gameOver = true;
    showOverlay("Game Over");
  }

  frameReq = requestAnimationFrame(tick);
}

document.addEventListener("keydown", (e) => {
  if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " ", "p", "P"].includes(e.key)) {
    e.preventDefault();
  }

  switch (e.key) {
    case "ArrowLeft":
      move(-1);
      break;
    case "ArrowRight":
      move(1);
      break;
    case "ArrowDown":
      softDrop();
      break;
    case "ArrowUp":
      rotateCurrent();
      break;
    case " ":
      hardDrop();
      break;
    case "p":
    case "P":
      togglePause();
      break;
    default:
      break;
  }
});

restartBtn.addEventListener("click", reset);

reset();
