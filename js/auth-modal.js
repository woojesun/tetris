// ── Ripple helper ─────────────────────────────────────────────────────────────
function attachRipple(el) {
  el.addEventListener('click', function (e) {
    const rect = this.getBoundingClientRect();
    const wave = document.createElement('span');
    wave.className = 'ripple-wave';
    const size = Math.max(rect.width, rect.height);
    wave.style.cssText =
      `width:${size}px;height:${size}px;` +
      `left:${e.clientX - rect.left - size / 2}px;` +
      `top:${e.clientY - rect.top - size / 2}px`;
    this.appendChild(wave);
    setTimeout(() => wave.remove(), 600);
  });
}

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
}

// ── App bar ───────────────────────────────────────────────────────────────────
const appBarActions = document.getElementById('app-bar-actions');

function renderAppBar() {
  const user = authStore.getUser();
  if (user) {
    appBarActions.innerHTML = `
      <span class="app-bar-username">${escHtml(user.username)}</span>
      <button class="app-bar-btn" id="logout-btn">로그아웃</button>
    `;
    const logoutBtn = document.getElementById('logout-btn');
    attachRipple(logoutBtn);
    logoutBtn.addEventListener('click', () => {
      authStore.clear();
      renderAppBar();
      loadLeaderboard();
    });
  } else {
    appBarActions.innerHTML = `
      <button class="app-bar-btn" id="login-btn">로그인</button>
      <button class="app-bar-btn" id="register-btn">회원가입</button>
    `;
    attachRipple(document.getElementById('login-btn'));
    attachRipple(document.getElementById('register-btn'));
    document.getElementById('login-btn').addEventListener('click', () => openModal('login'));
    document.getElementById('register-btn').addEventListener('click', () => openModal('register'));
  }
}

// ── Modal ─────────────────────────────────────────────────────────────────────
const modal      = document.getElementById('auth-modal');
const modalTitle = document.getElementById('modal-title');
const authForm   = document.getElementById('auth-form');
const authError  = document.getElementById('auth-error');
const authSubmit = document.getElementById('auth-submit');
const switchBtn  = document.getElementById('modal-switch');
const usernameField = document.getElementById('username-field');

let mode = 'login';

function openModal(m) {
  mode = m;
  applyMode();
  modal.style.display = 'flex';
  document.getElementById('auth-email').focus();
}

function closeModal() {
  modal.style.display = 'none';
  authError.textContent = '';
  authForm.reset();
}

function applyMode() {
  const isLogin = mode === 'login';
  modalTitle.textContent       = isLogin ? '로그인' : '회원가입';
  authSubmit.textContent       = isLogin ? '로그인' : '회원가입';
  usernameField.style.display  = isLogin ? 'none' : 'block';
  document.getElementById('auth-username').required = !isLogin;
  switchBtn.innerHTML = isLogin
    ? '계정이 없으신가요? <b>회원가입</b>'
    : '이미 계정이 있으신가요? <b>로그인</b>';
}

modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.getElementById('modal-close').addEventListener('click', closeModal);
switchBtn.addEventListener('click', () => {
  mode = mode === 'login' ? 'register' : 'login';
  applyMode();
  authError.textContent = '';
});

authForm.addEventListener('submit', async e => {
  e.preventDefault();
  const email    = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const username = document.getElementById('auth-username').value.trim();
  authError.textContent = '';
  authSubmit.disabled = true;
  authSubmit.textContent = '처리 중...';

  try {
    const res = mode === 'login'
      ? await api.login(email, password)
      : await api.register(email, username, password);
    const user = await api.me(res.access_token);
    authStore.save(res.access_token, user);
    closeModal();
    renderAppBar();
    loadLeaderboard();
  } catch (err) {
    authError.textContent = err.message;
  } finally {
    authSubmit.disabled = false;
    applyMode();
  }
});

// ── Leaderboard ───────────────────────────────────────────────────────────────
async function loadLeaderboard() {
  const tbody = document.getElementById('leaderboard-body');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="4" class="lb-state">불러오는 중...</td></tr>';
  try {
    const rows = await api.leaderboard(10);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="lb-state">아직 기록이 없습니다.</td></tr>';
      return;
    }
    const medals = ['🥇', '🥈', '🥉'];
    tbody.innerHTML = rows.map((r, i) => `
      <tr class="${i === 0 ? 'lb-gold' : i === 1 ? 'lb-silver' : i === 2 ? 'lb-bronze' : ''}">
        <td class="lb-rank">${medals[i] ?? i + 1}</td>
        <td>${escHtml(r.username)}</td>
        <td class="lb-score">${r.score.toLocaleString()}</td>
        <td>Lv.${r.level} · ${r.lines}줄</td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="4" class="lb-state lb-err">백엔드 서버에 연결할 수 없습니다.</td></tr>';
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────
renderAppBar();
loadLeaderboard();
