// ── Preview animation ──
const pc = document.getElementById('preview-canvas');
const px = pc.getContext('2d');
const B = 20, C = 10, R = 15;

const COLORS = ['#e74c3c','#e67e22','#9b59b6','#27ae60','#2980b9','#f39c12','#c0392b'];
const SHAPES = [
  [[1,1,1,1]],
  [[1,1],[1,1]],
  [[0,1,0],[1,1,1]],
  [[0,1,1],[1,1,0]],
  [[1,0,0],[1,1,1]],
];

const board = Array.from({ length: R }, () => Array(C).fill(0));

[12, 13, 14].forEach(r => {
  for (let c = 0; c < C; c++) {
    if (Math.random() > 0.15) board[r][c] = COLORS[Math.floor(Math.random() * COLORS.length)];
  }
});
[10, 11].forEach(r => {
  for (let c = 0; c < C; c++) {
    if (Math.random() > 0.4) board[r][c] = COLORS[Math.floor(Math.random() * COLORS.length)];
  }
});

let piece = null;

function spawnPreview() {
  const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  piece = {
    shape: s,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    x: Math.floor((C - s[0].length) / 2),
    y: 0,
  };
}

function collidesPreview(p) {
  for (let r = 0; r < p.shape.length; r++)
    for (let c = 0; c < p.shape[r].length; c++) {
      if (!p.shape[r][c]) continue;
      const ny = p.y + r + 1, nx = p.x + c;
      if (ny >= R || (ny >= 0 && board[ny][nx])) return true;
    }
  return false;
}

function drawPreview() {
  px.clearRect(0, 0, pc.width, pc.height);
  px.strokeStyle = '#EEEEEE';
  px.lineWidth = 0.5;
  for (let r = 0; r <= R; r++) {
    px.beginPath(); px.moveTo(0, r * B); px.lineTo(C * B, r * B); px.stroke();
  }
  for (let c = 0; c <= C; c++) {
    px.beginPath(); px.moveTo(c * B, 0); px.lineTo(c * B, R * B); px.stroke();
  }
  board.forEach((row, r) => row.forEach((col, c) => {
    if (col) { px.fillStyle = col; px.fillRect(c*B+1, r*B+1, B-2, B-2); }
  }));
  if (piece) {
    piece.shape.forEach((row, r) => row.forEach((v, c) => {
      if (v) { px.fillStyle = piece.color; px.fillRect((piece.x+c)*B+1, (piece.y+r)*B+1, B-2, B-2); }
    }));
  }
}

spawnPreview();

setInterval(() => {
  if (!piece) { spawnPreview(); return; }
  if (!collidesPreview(piece)) {
    piece.y++;
  } else {
    piece.shape.forEach((row, r) => row.forEach((v, c) => {
      if (v && piece.y + r < R) board[piece.y + r][piece.x + c] = piece.color;
    }));
    for (let r = R - 1; r >= 0; r--) {
      if (board[r].every(v => v)) {
        board.splice(r, 1);
        board.unshift(Array(C).fill(0));
      }
    }
    piece = null;
  }
  drawPreview();
}, 500);

// ── Material ripple effect ──
document.querySelectorAll('.ripple').forEach(el => {
  el.addEventListener('click', function (e) {
    const rect = this.getBoundingClientRect();
    const wave = document.createElement('span');
    wave.classList.add('ripple-wave');
    const size = Math.max(rect.width, rect.height);
    wave.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size/2}px;top:${e.clientY - rect.top - size/2}px`;
    this.appendChild(wave);
    setTimeout(() => wave.remove(), 600);
  });
});
