const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const PIECES = [
  { shape: [[1,1,1,1]],         color: '#e74c3c' }, // I
  { shape: [[1,1],[1,1]],       color: '#e67e22' }, // O
  { shape: [[0,1,0],[1,1,1]],   color: '#9b59b6' }, // T
  { shape: [[0,1,1],[1,1,0]],   color: '#27ae60' }, // S
  { shape: [[1,1,0],[0,1,1]],   color: '#c0392b' }, // Z
  { shape: [[1,0,0],[1,1,1]],   color: '#2980b9' }, // J
  { shape: [[0,0,1],[1,1,1]],   color: '#f39c12' }, // L
];

const canvas     = document.getElementById('board');
const ctx        = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx    = nextCanvas.getContext('2d');
const overlay    = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const startBtn   = document.getElementById('start-btn');
const scoreEl    = document.getElementById('score');
const levelEl    = document.getElementById('level');
const linesEl    = document.getElementById('lines');
const bestScoreEl  = document.getElementById('best-score');
const bestHolderEl = document.getElementById('best-holder');
const userInfoEl   = document.getElementById('user-info');

let board, current, next, score, level, lines, gameInterval, running;

// ── 로그인 게이트 + 유저 정보 표시 ───────────────────────────────────────────
(function initLoginGate() {
  const user = authStore.getUser();
  if (!authStore.getToken()) {
    overlayTitle.textContent = '로그인 필요';
    overlayMsg.textContent   = '게임을 시작하려면 로그인이 필요합니다.';
    startBtn.textContent     = '로그인하러 가기';
    startBtn.addEventListener('click', () => { window.location.href = 'landing.html'; });
    return;
  }
  if (user && userInfoEl) userInfoEl.textContent = `👤 ${user.username}`;
  startBtn.addEventListener('click', startGame);
})();

// ── 최고 기록 로드 ────────────────────────────────────────────────────────────
async function loadTopScore() {
  try {
    const top = await api.topScore();
    if (top) {
      bestScoreEl.textContent  = top.score.toLocaleString();
      bestHolderEl.textContent = top.username;
    } else {
      bestScoreEl.textContent  = '-';
      bestHolderEl.textContent = '';
    }
  } catch {
    bestScoreEl.textContent  = '-';
    bestHolderEl.textContent = '';
  }
}

loadTopScore();

// ── 게임 로직 ─────────────────────────────────────────────────────────────────
function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomPiece() {
  const p = PIECES[Math.floor(Math.random() * PIECES.length)];
  return {
    shape: p.shape.map(r => [...r]),
    color: p.color,
    x: Math.floor((COLS - p.shape[0].length) / 2),
    y: 0,
  };
}

function rotate(shape) {
  const rows = shape.length, cols = shape[0].length;
  return Array.from({ length: cols }, (_, c) =>
    Array.from({ length: rows }, (_, r) => shape[rows - 1 - r][c])
  );
}

function collides(piece, dx = 0, dy = 0, shape = piece.shape) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = piece.x + c + dx;
      const ny = piece.y + r + dy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function lock() {
  current.shape.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v) board[current.y + r][current.x + c] = current.color;
    })
  );
  clearLines();
  current = next;
  next = randomPiece();
  if (collides(current)) endGame();
}

function clearLines() {
  const cleared = [];
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) cleared.push(r);
  }
  cleared.forEach(r => {
    board.splice(r, 1);
    board.unshift(Array(COLS).fill(0));
  });
  const pts = [0, 100, 300, 500, 800][cleared.length] ?? 0;
  score += pts * level;
  lines += cleared.length;
  level = Math.floor(lines / 10) + 1;
  scoreEl.textContent = score;
  levelEl.textContent = level;
  linesEl.textContent = lines;
  if (cleared.length) resetInterval();
}

function resetInterval() {
  clearInterval(gameInterval);
  const speed = Math.max(100, 800 - (level - 1) * 70);
  gameInterval = setInterval(tick, speed);
}

function tick() {
  if (!collides(current, 0, 1)) {
    current.y++;
  } else {
    lock();
  }
  draw();
}

function drawBlock(cx, x, y, color, size = BLOCK) {
  cx.fillStyle = color;
  cx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  cx.fillStyle = 'rgba(255,255,255,0.28)';
  cx.fillRect(x * size + 2, y * size + 2, size - 4, 4);
  cx.fillStyle = 'rgba(0,0,0,0.12)';
  cx.fillRect(x * size + 2, y * size + size - 6, size - 4, 4);
}

function drawGhost() {
  let gy = current.y;
  while (!collides(current, 0, gy - current.y + 1)) gy++;
  if (gy === current.y) return;
  ctx.globalAlpha = 0.15;
  current.shape.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v) {
        ctx.fillStyle = current.color;
        ctx.fillRect((current.x + c) * BLOCK + 1, (gy + r) * BLOCK + 1, BLOCK - 2, BLOCK - 2);
      }
    })
  );
  ctx.globalAlpha = 1;
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#eee';
  ctx.lineWidth = 0.5;
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath(); ctx.moveTo(0, r * BLOCK); ctx.lineTo(COLS * BLOCK, r * BLOCK); ctx.stroke();
  }
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath(); ctx.moveTo(c * BLOCK, 0); ctx.lineTo(c * BLOCK, ROWS * BLOCK); ctx.stroke();
  }

  board.forEach((row, r) =>
    row.forEach((color, c) => { if (color) drawBlock(ctx, c, r, color); })
  );

  drawGhost();

  current.shape.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v) drawBlock(ctx, current.x + c, current.y + r, current.color);
    })
  );

  const ns = 20;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const ox = Math.floor((nextCanvas.width / ns - next.shape[0].length) / 2);
  const oy = Math.floor((nextCanvas.height / ns - next.shape.length) / 2);
  next.shape.forEach((row, r) =>
    row.forEach((v, c) => {
      if (v) drawBlock(nextCtx, ox + c, oy + r, next.color, ns);
    })
  );
}

function startGame() {
  board = createBoard();
  score = 0; level = 1; lines = 0;
  scoreEl.textContent = 0;
  levelEl.textContent = 1;
  linesEl.textContent = 0;
  current = randomPiece();
  next = randomPiece();
  running = true;
  overlay.style.display = 'none';
  resetInterval();
  draw();
}

async function endGame() {
  running = false;
  clearInterval(gameInterval);

  overlayTitle.textContent = '게임 오버';
  overlayMsg.innerHTML     = `최종 점수: <b>${score.toLocaleString()}</b>`;
  startBtn.textContent     = '다시 시작';
  startBtn.onclick         = startGame;
  overlay.style.display    = 'flex';

  const token = authStore.getToken();
  if (token) {
    try {
      await api.saveScore(token, score, level, lines);
      overlayMsg.innerHTML =
        `최종 점수: <b>${score.toLocaleString()}</b><br>` +
        `<span class="save-ok">✓ 점수가 저장되었습니다</span>`;
      loadTopScore();
    } catch {
      overlayMsg.innerHTML =
        `최종 점수: <b>${score.toLocaleString()}</b><br>` +
        `<span class="save-err">점수 저장에 실패했습니다</span>`;
    }
  } else {
    overlayMsg.innerHTML =
      `최종 점수: <b>${score.toLocaleString()}</b><br>` +
      `<span class="save-hint">로그인하면 점수가 저장됩니다</span>`;
  }
}

document.addEventListener('keydown', e => {
  if (!running) return;
  switch (e.key) {
    case 'ArrowLeft':
      if (!collides(current, -1, 0)) { current.x--; draw(); }
      break;
    case 'ArrowRight':
      if (!collides(current, 1, 0)) { current.x++; draw(); }
      break;
    case 'ArrowDown':
      if (!collides(current, 0, 1)) { current.y++; draw(); }
      break;
    case 'ArrowUp': {
      const rotated = rotate(current.shape);
      if (!collides(current, 0, 0, rotated)) { current.shape = rotated; draw(); }
      break;
    }
    case ' ':
      e.preventDefault();
      while (!collides(current, 0, 1)) current.y++;
      lock(); draw();
      break;
  }
});
