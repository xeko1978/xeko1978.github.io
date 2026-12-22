(function () {
  'use strict';

  const CFG = window.NLS_WEB_CONFIG || {};
  const LETTERS = ['A', 'B', 'C', 'D'];
  const LOCAL_CACHE_PREFIX = 'nls_web_progress_';

  let sb = null;
  let presenceChannel = null;
  let onlineUsers = []; // [{ email, name }]
  let currentUser = null;
  let currentProfile = null;
  let isGuestMode = false;
  let isFullActive = false;
  let DATA = null;
  let appLimits = {
    guest_enabled: true,
    guest_max_questions: 16,
    guest_allow_exam: false,
    guest_allow_search: true,
    test_max_questions: 40,
    test_allow_exam: false,
    test_allow_search: true
  };
  let state = defaultState();
  let syncTimer = null;

  let currentTab = 'dashboard';
  let authMode = 'login'; // 'login' | 'register' | 'forgot'

  let practice = {
    groupId: 'all', topicId: 'all', videoId: 'all',
    level: 'all', type: 'all',
    atttOnly: false, finalOnly: false,
    shuffleOpts: false, shuffleQuestions: false,
    gridFilter: 'all',
    list: [], idx: 0, optOrder: [0, 1, 2, 3],
    pickedOrigIdx: null, revealed: false
  };

  let exam = {
    preset: 'final',
    cfg: { count: 50, minutes: 45, passPct: 80, groupId: 'all', topicId: '', videoId: '', atttOnly: false, finalOnly: true },
    active: null,
    review: null
  };

  let searchUI = {
    query: '', groupId: 'all', level: 'all',
    atttOnly: false, showAllAns: false, revealedIds: {}, limit: 30
  };

  let adminUI = {
    users: [], query: '', filter: 'all', loading: false,
    visitStats: { total_visits: 0, today_visits: 0, last_7d_visits: 0 }
  };

  function defaultState() {
    return {
      theme: 'light', audience: 'all',
      cellStatus: {}, stats: {}, bookmarks: {},
      examHistory: [], studyDays: [],
      updatedAt: 0
    };
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function stripAccents(str) {
    return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  }

  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function checkProfileIsFull(prof) {
    if (!prof || prof.is_locked) return false;
    if (prof.role === 'admin') return true;
    if (prof.tier !== 'full') return false;
    if (!prof.expires_at) return true;
    return new Date(prof.expires_at).getTime() > Date.now();
  }

  function formatDateVN(iso) {
    if (!iso) return 'Vĩnh viễn';
    try { return new Date(iso).toLocaleDateString('vi-VN'); } catch (e) { return iso; }
  }

  function getContactButtonsHtml() {
    const email = CFG.CONTACT_EMAIL || 'zizolabsp@gmail.com';
    const zalo = CFG.CONTACT_ZALO || '';
    const zaloLabel = CFG.CONTACT_ZALO_LABEL || 'Nhắn Zalo';
    const subj = encodeURIComponent('Đăng ký nâng cấp Full User - Ôn thi Năng lực số Hà Nội');
    const body = encodeURIComponent(`Chào ZizoLab,\nTôi muốn kích hoạt gói Full User (Tháng/Năm) cho tài khoản: ${currentProfile ? currentProfile.email : ''}`);
    const zaloBtn = zalo && !zalo.includes('09xxxxxxxx')
      ? `<a class="btn btn-primary btn-sm" href="${esc(zalo)}" target="_blank" rel="noopener">💬 ${esc(zaloLabel)}</a>`
      : `<button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.copyMyEmail()">💬 Liên hệ Zalo (Copy Email)</button>`;
    return `
      ${zaloBtn}
      <a class="btn btn-ok btn-sm" href="mailto:${esc(email)}?subject=${subj}&body=${body}">✉️ Gửi Email (${esc(email)})</a>
    `;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function setSyncPill(text, ok) {
    const el = document.getElementById('syncPill');
    if (!el) return;
    el.textContent = text;
    el.style.background = ok ? 'var(--ok-soft)' : 'var(--warn-soft)';
    el.style.color = ok ? 'var(--ok)' : 'var(--warn)';
  }

  function saveState() {
    state.updatedAt = Date.now();
    if (currentUser) {
      try { localStorage.setItem(LOCAL_CACHE_PREFIX + currentUser.id, JSON.stringify(state)); } catch (e) {}
      scheduleCloudSync();
    } else if (isGuestMode) {
      try { localStorage.setItem(LOCAL_CACHE_PREFIX + 'guest', JSON.stringify(state)); } catch (e) {}
    }
    updateDrawerProgress();
  }

  function scheduleCloudSync() {
    if (!sb || !currentUser) return;
    setSyncPill('⏳ Đang đồng bộ...', false);
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      try {
        const { error } = await sb.from('user_progress').upsert({
          user_id: currentUser.id,
          data: state,
          updated_at: new Date().toISOString()
        });
        if (error) throw error;
        setSyncPill('☁️ Đã đồng bộ', true);
      } catch (e) {
        setSyncPill('⚠️ Lưu cục bộ', false);
      }
    }, 1000);
  }

  function recordStudyDay() {
    const today = new Date().toISOString().slice(0, 10);
    if (!state.studyDays.includes(today)) {
      state.studyDays.push(today);
      if (state.studyDays.length > 365) state.studyDays.shift();
    }
  }

  function getStreak() {
    if (!state.studyDays.length) return 0;
    const set = new Set(state.studyDays);
    let streak = 0;
    const d = new Date();
    if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
    while (set.has(d.toISOString().slice(0, 10))) { streak++; d.setDate(d.getDate() - 1); }
    return streak;
  }

  function getAudienceQuestions() {
    if (!DATA) return [];
    if (state.audience === 'chung') return DATA.questions.filter(q => q.audience === 'Chung');
    if (state.audience === 'lanhdao') return DATA.questions.filter(q => q.audience !== 'Chung');
    return DATA.questions;
  }

  function applyTheme(t) {
    state.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('zizolab_nls_theme', t); } catch (e) {}
    const btn = document.getElementById('btnThemeToggle');
    if (btn) btn.textContent = t === 'dark' ? '☀️' : '🌙';
  }

  function updateDrawerProgress() {
    const pool = getAudienceQuestions();
    let green = 0;
    pool.forEach(q => { if (state.cellStatus[q.id] === 'ok') green++; });
    const pct = pool.length ? Math.round((green / pool.length) * 100) : 0;
    const cntEl = document.getElementById('drawerGreenCount');
    const barEl = document.getElementById('drawerGreenBar');
    if (cntEl) cntEl.textContent = `${green} / ${pool.length}`;
    if (barEl) barEl.style.width = `${pct}%`;
  }

  function updateHeaderUserUI() {
    const tag = document.getElementById('headerTierTag');
    if (isGuestMode || !currentProfile) {
      document.getElementById('headerUserAvatar').textContent = '👤';
      document.getElementById('headerUserName').textContent = 'Đăng nhập';
      tag.className = 'tag tag-brand'; tag.textContent = 'Guest';
      return;
    }
    const displayName = (currentProfile.full_name || '').trim() || currentProfile.email.split('@')[0];
    document.getElementById('headerUserAvatar').textContent = displayName.slice(0, 1).toUpperCase();
    document.getElementById('headerUserName').textContent = displayName;
    if (currentProfile.role === 'admin') {
      tag.className = 'tag tag-brand'; tag.textContent = 'Admin';
    } else if (isFullActive) {
      tag.className = 'tag tag-ok'; tag.textContent = 'Full';
    } else {
      tag.className = 'tag tag-warn'; tag.textContent = 'Test';
    }
  }

  function toggleDrawer(open) {
    document.getElementById('drawerOverlay').classList.toggle('hidden', !open);
  }

  function switchTab(tabId) {
    currentTab = tabId;
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
    const target = document.getElementById('tab-' + tabId);
    if (target) target.classList.remove('hidden');

    const modeLabel = isFullActive ? 'Full (905 câu)' : (isGuestMode ? `Khách (${DATA ? DATA.questions.length : 16} câu mẫu)` : `Test (${DATA ? DATA.questions.length : 40} câu mẫu)`);
    const names = {
      dashboard: `Tổng quan · ${modeLabel}`,
      practice: `Luyện thi · ${modeLabel}`,
      exam: isFullActive ? 'Thi thử · 50 câu / 45 phút / 80%' : 'Thi thử (Full User)',
      stats: 'Thống kê & Sổ lỗi',
      search: `Tra cứu · ${modeLabel}`,
      account: 'Tài khoản & Cài đặt cá nhân',
      admin: 'Trang quản trị Admin'
    };
    document.getElementById('headerBreadcrumb').textContent = names[tabId] || '';

    document.querySelectorAll('#drawerNav .nav-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('#mobileNav .mob-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));

    if (tabId === 'dashboard') renderDashboard();
    else if (tabId === 'practice') { rebuildPracticeList(false); renderPractice(); }
    else if (tabId === 'exam') renderExam();
    else if (tabId === 'stats') renderStats();
    else if (tabId === 'search') renderSearch();
    else if (tabId === 'account') renderAccount();
    else if (tabId === 'admin') loadAndRenderAdmin();

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function formatSec(sec) {
    const s = Math.max(0, sec);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function canUseExam() {
    if (isFullActive) return true;
    return isGuestMode ? !!appLimits.guest_allow_exam : !!appLimits.test_allow_exam;
  }

  function canUseSearch() {
    if (isFullActive) return true;
    return isGuestMode ? !!appLimits.guest_allow_search : !!appLimits.test_allow_search;
  }

  function sliceDemoPayload(rawPayload, maxQuestions) {
    const limit = Math.max(1, Number(maxQuestions) || 16);
    if (!rawPayload || !rawPayload.questions || rawPayload.questions.length <= limit) return rawPayload;
    // Distribute evenly across groups
    const byGroup = {};
    rawPayload.questions.forEach(q => { (byGroup[q.groupId] = byGroup[q.groupId] || []).push(q); });
    const gids = Object.keys(byGroup).sort((a, b) => Number(a) - Number(b));
    const picked = [];
    let cursor = 0;
    while (picked.length < limit) {
      let added = false;
      for (const g of gids) {
        if (picked.length >= limit) break;
        if (byGroup[g][cursor]) { picked.push(byGroup[g][cursor]); added = true; }
      }
      if (!added) break;
      cursor++;
    }
    const tids = new Set(picked.map(q => q.topicId));
    const vids = new Set(picked.map(q => q.videoId));
    return {
      meta: Object.assign({}, rawPayload.meta, { totalQuestions: picked.length }),
      groups: rawPayload.groups,
      topics: rawPayload.topics.filter(t => tids.has(t.id)),
      videos: rawPayload.videos.filter(v => vids.has(v.id)),
      questions: picked
    };
  }

  function demoBannerHtml() {
    if (isFullActive) return '';
    if (isGuestMode) {
      return `
        <div class="status-banner" style="background:var(--brand-soft); border-color:var(--brand); color:var(--text-main);">
          <div style="font-size:13px;">
            <strong style="color:var(--brand-text);">👀 Chế độ Khách (Guest):</strong> Bạn đang trải nghiệm miễn phí <strong>${DATA.questions.length} câu mẫu</strong>. Đăng ký miễn phí để mở <strong>${appLimits.test_max_questions} câu</strong> &amp; lưu tiến độ đám mây!
          </div>
          <button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.openAuthScreen('register')">Đăng ký miễn phí</button>
        </div>
      `;
    }
    const expiredNote = (currentProfile && currentProfile.tier === 'full' && currentProfile.expires_at)
      ? `Gói Full của bạn đã hết hạn ngày <strong>${formatDateVN(currentProfile.expires_at)}</strong>. `
      : '';
    return `
      <div class="status-banner" style="background:var(--warn-soft); border-color:var(--warn-border); color:var(--text-main);">
        <div style="font-size:13px;">
          <strong style="color:var(--warn);">🧪 Chế độ Dùng thử (Test User):</strong> ${expiredNote}Bạn đang luyện tập giới hạn <strong>${DATA.questions.length} / 905 câu hỏi</strong>${canUseExam() ? '' : ' và chưa mở chế độ <strong>Thi thử</strong>'}.
        </div>
        <button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.openUpgradeModal()">⭐ Nâng cấp Full</button>
      </div>
    `;
  }

  // ==================== DASHBOARD ====================
  function renderDashboard() {
    const pool = getAudienceQuestions();
    let green = 0, red = 0, totalRight = 0, totalWrong = 0;
    pool.forEach(q => {
      const st = state.cellStatus[q.id];
      if (st === 'ok') green++; else if (st === 'err') red++;
      const qs = state.stats[q.id];
      if (qs) { totalRight += qs.right || 0; totalWrong += qs.wrong || 0; }
    });
    const totalAttempts = totalRight + totalWrong;
    const accPct = totalAttempts ? ((totalRight / totalAttempts) * 100).toFixed(1) : '0.0';
    const greenPct = pool.length ? ((green / pool.length) * 100).toFixed(1) : '0.0';
    const streak = getStreak();
    const lastExam = state.examHistory[0];

    const groupCards = DATA.groups.map(g => {
      const gqs = pool.filter(q => q.groupId === g.id);
      if (!gqs.length) return '';
      let gOk = 0, gErr = 0;
      gqs.forEach(q => { if (state.cellStatus[q.id] === 'ok') gOk++; else if (state.cellStatus[q.id] === 'err') gErr++; });
      const okW = (gOk / gqs.length) * 100, errW = (gErr / gqs.length) * 100;
      return `
        <div class="card" style="cursor:pointer; padding:14px;" onclick="window.__NLS_ACT.openGroupPractice(${g.id})">
          <div style="font-weight:700; font-size:13px; margin-bottom:4px;">Nhóm ${g.id}. ${esc(g.name)}</div>
          <div class="flex-between" style="font-size:11.5px; margin-bottom:6px;">
            <span class="muted">${gOk} xanh · ${gErr} đỏ / ${gqs.length}</span>
            <strong class="mono" style="color:var(--ok);">${Math.round(okW)}%</strong>
          </div>
          <div class="pbar-track"><div class="pbar-ok" style="width:${okW.toFixed(1)}%;"></div><div class="pbar-err" style="width:${errW.toFixed(1)}%;"></div></div>
        </div>
      `;
    }).join('');

    document.getElementById('tab-dashboard').innerHTML = `
      ${demoBannerHtml()}
      <div class="hero-card">
        <div style="max-width:640px;">
          <div style="font-size:12px; opacity:0.9; font-weight:600; text-transform:uppercase; letter-spacing:0.4px;">
            ${streak > 0 ? `Chuỗi ${streak} ngày ôn tập liên tiếp 🔥` : 'Chào mừng trở lại'} · ${isFullActive ? 'Gói FULL USER' : 'Gói TEST USER'}
          </div>
          <h1 style="font-size:20px; margin:6px 0 4px;">Bồi dưỡng Năng lực số Thành phố Hà Nội</h1>
          <div style="font-size:13px; opacity:0.92;">${isFullActive ? 'Đã mở khóa đầy đủ 905 câu hỏi và chế độ Thi thử cuối khóa (50 câu · 45 phút · Đạt ≥ 80%).' : 'Đang dùng thử 40 câu mẫu (5 câu mỗi nhóm). Nâng cấp Full User để mở đủ 905 câu & Thi thử.'}</div>
        </div>
        <div class="flex-wrap">
          <button class="btn btn-white" onclick="window.__NLS_ACT.goTab('practice')">📘 Luyện thi</button>
          ${isFullActive
            ? `<button class="btn btn-glass" onclick="window.__NLS_ACT.goTab('exam')">⏱️ Thi thử ngay</button>`
            : `<button class="btn btn-glass" onclick="window.__NLS_ACT.openUpgradeModal()">⭐ Nâng cấp Full</button>`
          }
        </div>
      </div>

      <div class="kpi-grid">
        <div class="card">
          <div class="muted" style="font-size:12px;">Đã tô xanh</div>
          <div style="font-size:22px; font-weight:800; color:var(--ok); margin-top:4px;">${green} <span class="muted" style="font-size:13px; font-weight:500;">/ ${pool.length}</span></div>
          <div class="muted" style="font-size:12px; margin-top:4px;">${greenPct}% bộ hiện tại</div>
        </div>
        <div class="card">
          <div class="muted" style="font-size:12px;">Đang tô đỏ (cần ôn lại)</div>
          <div style="font-size:22px; font-weight:800; color:var(--err); margin-top:4px;">${red} câu</div>
          <div style="margin-top:4px;">${red > 0 ? `<button class="btn-sm" style="border:none; background:none; padding:0; color:var(--err); text-decoration:underline; font-weight:600;" onclick="window.__NLS_ACT.openRedPractice()">Làm lại cho xanh →</button>` : `<span class="muted" style="font-size:12px;">Chưa có câu sai nào</span>`}</div>
        </div>
        <div class="card">
          <div class="muted" style="font-size:12px;">Tỷ lệ trả lời đúng</div>
          <div style="font-size:22px; font-weight:800; color:var(--brand-text); margin-top:4px;">${accPct}%</div>
          <div class="muted" style="font-size:12px; margin-top:4px;">${totalAttempts} lượt trả lời</div>
        </div>
        <div class="card">
          <div class="muted" style="font-size:12px;">Thi thử gần nhất</div>
          <div style="font-size:22px; font-weight:800; margin-top:4px;">${isFullActive ? (lastExam ? `${lastExam.score}/${lastExam.total}` : '—') : '🔒 Full'}</div>
          <div style="font-size:12px; margin-top:4px; color:${isFullActive && lastExam ? (lastExam.passed ? 'var(--ok)' : 'var(--err)') : 'var(--text-muted)'};">${isFullActive ? (lastExam ? `${lastExam.pct}% · ${lastExam.passed ? 'Đạt' : 'Chưa đạt'}` : 'Chưa làm bài thi thử') : 'Mở khóa ở gói Full'}</div>
        </div>
      </div>

      <div class="card">
        <div class="flex-between" style="margin-bottom:12px;">
          <h2 style="font-size:15px; margin:0;">Tiến độ theo 8 Nhóm năng lực</h2>
          <span class="muted" style="font-size:12px;">Bấm vào một nhóm để luyện ngay</span>
        </div>
        <div class="group-grid">${groupCards}</div>
      </div>
    `;
  }

  // ==================== PRACTICE MODE ====================
  function rebuildPracticeList(resetIdx) {
    let list = getAudienceQuestions();
    if (practice.groupId !== 'all') list = list.filter(q => q.groupId === Number(practice.groupId));
    if (practice.topicId !== 'all') list = list.filter(q => q.topicId === practice.topicId);
    if (practice.videoId !== 'all') list = list.filter(q => q.videoId === practice.videoId);
    if (practice.level !== 'all') list = list.filter(q => q.level === practice.level);
    if (practice.type !== 'all') list = list.filter(q => q.type === practice.type);
    if (practice.atttOnly) list = list.filter(q => q.attt);
    if (practice.finalOnly) list = list.filter(q => q.finalExam);
    if (practice.shuffleQuestions && resetIdx) list = shuffleArr(list);
    practice.list = list;
    if (resetIdx || practice.idx >= list.length) { practice.idx = 0; resetCurrentPracticeQuestion(); }
  }

  function resetCurrentPracticeQuestion() {
    practice.pickedOrigIdx = null;
    practice.revealed = false;
    practice.optOrder = practice.shuffleOpts ? shuffleArr([0, 1, 2, 3]) : [0, 1, 2, 3];
  }

  function renderPractice() {
    const container = document.getElementById('tab-practice');
    const topicsForGroup = practice.groupId === 'all' ? DATA.topics : DATA.topics.filter(t => t.groupId === Number(practice.groupId));
    const videosForTopic = practice.topicId === 'all'
      ? (practice.groupId === 'all' ? DATA.videos : DATA.videos.filter(v => v.groupId === Number(practice.groupId)))
      : DATA.videos.filter(v => v.topicId === practice.topicId);

    const filtersHtml = `
      ${demoBannerHtml()}
      <div class="card" style="padding:12px 14px;">
        <div class="flex-wrap">
          <select id="pGroup" class="select select-full-mob" onchange="window.__NLS_ACT.setPFilter('groupId', this.value)">
            <option value="all">Tất cả 8 nhóm (${getAudienceQuestions().length})</option>
            ${DATA.groups.map(g => `<option value="${g.id}" ${String(practice.groupId) === String(g.id) ? 'selected' : ''}>Nhóm ${g.id}. ${esc(g.name)}</option>`).join('')}
          </select>
          <select id="pTopic" class="select select-full-mob" onchange="window.__NLS_ACT.setPFilter('topicId', this.value)">
            <option value="all">Tất cả chuyên đề</option>
            ${topicsForGroup.map(t => `<option value="${t.id}" ${practice.topicId === t.id ? 'selected' : ''}>CĐ ${t.id}. ${esc(t.name)}</option>`).join('')}
          </select>
          <select id="pVideo" class="select select-full-mob" onchange="window.__NLS_ACT.setPFilter('videoId', this.value)">
            <option value="all">Tất cả bài học (Video)</option>
            ${videosForTopic.map(v => `<option value="${v.id}" ${practice.videoId === v.id ? 'selected' : ''}>Video ${v.id}. ${esc(v.name)}</option>`).join('')}
          </select>
          <select class="select" onchange="window.__NLS_ACT.setPFilter('level', this.value)">
            <option value="all" ${practice.level === 'all' ? 'selected' : ''}>Mức: Tất cả</option>
            ${['M1','M2','M3','M4'].map(m => `<option value="${m}" ${practice.level === m ? 'selected' : ''}>Mức ${m}</option>`).join('')}
          </select>
          <select class="select" onchange="window.__NLS_ACT.setPFilter('type', this.value)">
            <option value="all" ${practice.type === 'all' ? 'selected' : ''}>Loại: Tất cả</option>
            <option value="Lý thuyết" ${practice.type === 'Lý thuyết' ? 'selected' : ''}>Lý thuyết</option>
            <option value="Thực hành" ${practice.type === 'Thực hành' ? 'selected' : ''}>Thực hành</option>
          </select>
          <label class="check-chip"><input type="checkbox" ${practice.shuffleOpts ? 'checked' : ''} onchange="window.__NLS_ACT.setPFilter('shuffleOpts', this.checked)" /> Đảo phương án</label>
          <label class="check-chip"><input type="checkbox" ${practice.atttOnly ? 'checked' : ''} onchange="window.__NLS_ACT.setPFilter('atttOnly', this.checked)" /> Chỉ ATTT</label>
          <label class="check-chip"><input type="checkbox" ${practice.finalOnly ? 'checked' : ''} onchange="window.__NLS_ACT.setPFilter('finalOnly', this.checked)" /> Đề cuối khóa</label>
        </div>
      </div>
    `;

    if (!practice.list.length) {
      container.innerHTML = filtersHtml + `<div class="card" style="text-align:center; padding:36px 20px;"><div style="font-size:16px; font-weight:700;">Không có câu hỏi nào phù hợp bộ lọc</div><button class="btn btn-primary" style="margin-top:12px;" onclick="window.__NLS_ACT.resetPFilters()">Đặt lại bộ lọc</button></div>`;
      return;
    }

    const q = practice.list[practice.idx], isBm = !!state.bookmarks[q.id];
    const picked = practice.pickedOrigIdx, hasAnswered = picked !== null, isRight = hasAnswered && picked === q.answer;
    let cntGreen = 0, cntRed = 0, cntWhite = 0, cntBm = 0;
    practice.list.forEach(item => {
      const st = state.cellStatus[item.id];
      if (st === 'ok') cntGreen++; else if (st === 'err') cntRed++; else cntWhite++;
      if (state.bookmarks[item.id]) cntBm++;
    });

    const optionsHtml = practice.optOrder.map((origIdx, dispIdx) => {
      let cls = 'option-card';
      if (hasAnswered) {
        if (origIdx === picked) cls += isRight ? ' is-correct' : ' is-wrong';
        if (practice.revealed && origIdx === q.answer) cls += ' is-correct';
      }
      return `<button class="${cls}" onclick="window.__NLS_ACT.pickPractice(${origIdx})"><span class="option-letter">${LETTERS[dispIdx]}</span><span>${esc(q.options[origIdx])}</span></button>`;
    }).join('');

    const correctDispIdx = practice.optOrder.indexOf(q.answer);
    const statusHtml = hasAnswered ? `
      <div class="status-banner ${isRight ? 'ok' : 'err'}">
        <div style="font-weight:700;">${isRight ? '✓ Chính xác! Ô câu hỏi đã chuyển màu xanh.' : '✕ Chưa đúng! Bạn có thể chọn lại hoặc bấm "Xem đáp án".'}</div>
        <button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.toggleRevealPractice()">${practice.revealed ? 'Ẩn đáp án' : '👁 Xem đáp án & giải thích'}</button>
      </div>
    ` : '';
    const explainHtml = (hasAnswered && practice.revealed) ? `
      <div class="explain-box">
        <div style="font-weight:700; color:var(--brand-text); margin-bottom:4px;">💡 Đáp án đúng & Giải thích</div>
        <div style="font-weight:700; color:var(--ok); margin-bottom:6px;">Đáp án đúng: ${LETTERS[correctDispIdx]}. ${esc(q.options[q.answer])}</div>
        <div>${esc(q.explanation)}</div>
      </div>
    ` : '';

    const gridCells = practice.list.map((item, i) => {
      const st = state.cellStatus[item.id], bm = !!state.bookmarks[item.id];
      if (practice.gridFilter === 'err' && st !== 'err') return '';
      if (practice.gridFilter === 'todo' && st) return '';
      if (practice.gridFilter === 'bm' && !bm) return '';
      return `<button class="${['q-cell', st || '', i === practice.idx ? 'current' : ''].join(' ')}" onclick="window.__NLS_ACT.jumpPractice(${i})" title="Câu ${i + 1} (${item.id})">${i + 1}${bm ? '<span class="bm-dot">★</span>' : ''}</button>`;
    }).join('');

    const prevGrid = container.querySelector('.q-grid-map');
    const savedGridScroll = prevGrid ? prevGrid.scrollTop : null;

    container.innerHTML = `
      ${filtersHtml}
      <div class="two-col">
        <div class="card card-lg stack-md">
          <div class="flex-between">
            <div class="flex-wrap">
              <span class="tag tag-brand">Câu ${practice.idx + 1} · ${esc(q.id)}</span>
              <span class="tag">${esc(q.cdr)}</span>
              <span class="tag">${esc(q.level)} · ${esc(q.type)}</span>
              ${q.attt ? '<span class="tag tag-warn">ATTT</span>' : ''}
              ${q.finalExam ? '<span class="tag tag-ok">Đề cuối khóa</span>' : ''}
              ${q.audience !== 'Chung' ? '<span class="tag tag-err">Lãnh đạo, QL</span>' : ''}
            </div>
            <button class="btn btn-subtle btn-sm" onclick="window.__NLS_ACT.toggleBookmark('${q.id}')" style="${isBm ? 'color:var(--warn);' : ''}">${isBm ? '★ Đã đánh dấu' : '☆ Đánh dấu'}</button>
          </div>
          <div style="font-size:15.5px; font-weight:700; line-height:1.55;">${esc(q.question)}</div>
          <div class="option-list">${optionsHtml}</div>
          ${statusHtml}
          ${explainHtml}
          <div class="flex-between" style="padding-top:12px; border-top:1px solid var(--border-main);">
            <button class="btn btn-subtle btn-sm" onclick="window.__NLS_ACT.jumpPractice(${practice.idx - 1})">← Câu trước</button>
            <span class="muted" style="font-size:12.5px; font-weight:600;">Câu ${practice.idx + 1} / ${practice.list.length}</span>
            <button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.jumpPractice(${practice.idx + 1})">Câu tiếp →</button>
          </div>
        </div>
        <div class="card stack-sm">
          <div class="flex-between"><strong style="font-size:13.5px;">Sơ đồ câu hỏi (${practice.list.length})</strong><button class="btn btn-outline-err btn-sm" onclick="window.__NLS_ACT.clearPracticeGridColors()">🗑 Xóa tô màu</button></div>
          <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px; text-align:center; font-size:11px;">
            <div style="background:var(--ok-soft); color:var(--ok); border-radius:9px; padding:6px 4px;"><div style="font-size:15px; font-weight:800;">${cntGreen}</div><div>Đúng (Xanh)</div></div>
            <div style="background:var(--err-soft); color:var(--err); border-radius:9px; padding:6px 4px;"><div style="font-size:15px; font-weight:800;">${cntRed}</div><div>Sai (Đỏ)</div></div>
            <div style="background:var(--bg-subtle); color:var(--text-sub); border-radius:9px; padding:6px 4px;"><div style="font-size:15px; font-weight:800;">${cntWhite}</div><div>Chưa làm</div></div>
          </div>
          <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px;">
            ${[['all','Tất cả'],['err',`Đỏ (${cntRed})`],['todo',`Trắng (${cntWhite})`],['bm',`★ (${cntBm})`]].map(([k, lbl]) => `
              <button class="btn btn-sm ${practice.gridFilter === k ? 'btn-primary' : 'btn-subtle'}" style="padding:5px 4px; font-size:11px;" onclick="window.__NLS_ACT.setGridFilter('${k}')">${lbl}</button>
            `).join('')}
          </div>
          <div class="q-grid-map">${gridCells || '<div class="muted" style="grid-column:1/-1; text-align:center; padding:18px 8px; font-size:12px;">Không có câu nào trong mục lọc này 🎉</div>'}</div>
        </div>
      </div>
    `;

    const newGrid = container.querySelector('.q-grid-map');
    if (newGrid) {
      if (savedGridScroll !== null) newGrid.scrollTop = savedGridScroll;
      const cur = newGrid.querySelector('.q-cell.current');
      if (cur) {
        const gRect = newGrid.getBoundingClientRect();
        const cRect = cur.getBoundingClientRect();
        const relTop = cRect.top - gRect.top + newGrid.scrollTop;
        const relBot = relTop + cRect.height;
        if (relTop < newGrid.scrollTop) newGrid.scrollTop = Math.max(0, relTop - 8);
        else if (relBot > newGrid.scrollTop + newGrid.clientHeight) newGrid.scrollTop = relBot - newGrid.clientHeight + 8;
      }
    }
  }

  // ==================== MOCK EXAM MODE ====================
  function renderExam() {
    const container = document.getElementById('tab-exam');
    if (!canUseExam()) {
      container.innerHTML = `
        <div class="card card-lg stack-md" style="max-width:640px; margin:12px auto; text-align:center;">
          <div style="font-size:40px;">🔒</div>
          <h2 style="margin:0; font-size:19px;">Chế độ Thi thử hiện đang khóa với ${isGuestMode ? 'Khách (Guest)' : 'tài khoản Test User'}</h2>
          <div class="sub" style="font-size:14px; line-height:1.6;">
            ${isGuestMode
              ? 'Hãy <strong>Đăng ký tài khoản miễn phí</strong> hoặc nâng cấp lên <strong>Full User</strong> để mở khóa đầy đủ <strong>905 câu hỏi</strong> và 4 chế độ Thi thử.'
              : 'Nâng cấp lên <strong>Full User</strong> (theo Tháng hoặc theo Năm) để mở khóa đủ <strong>905 câu hỏi</strong> và đầy đủ 4 chế độ Thi thử.'}
          </div>
          <div class="flex-wrap" style="justify-content:center; margin-top:4px;">
            ${isGuestMode ? `<button class="btn btn-primary" onclick="window.__NLS_ACT.openAuthScreen('register')">Đăng ký tài khoản ngay</button><button class="btn btn-subtle" onclick="window.__NLS_ACT.openAuthScreen('login')">Đăng nhập</button>` : getContactButtonsHtml()}
          </div>
          ${!isGuestMode ? `<div class="muted" style="font-size:12px;">Email tài khoản của bạn: <strong class="mono">${esc(currentProfile ? currentProfile.email : '')}</strong></div>` : ''}
        </div>
      `;
      return;
    }
    if (exam.active) return renderExamRunner(container);
    if (exam.review) return renderExamReview(container);
    renderExamSetup(container);
  }

  function renderExamSetup(container) {
    const p = exam.preset, c = exam.cfg;
    let extraControls = '';
    if (p === 'topic') {
      extraControls = `<div class="stack-sm"><label style="font-size:12.5px; font-weight:700;">Chọn chuyên đề (20 câu · 20 phút · Đạt ≥ 80%)</label><select class="select" style="width:100%;" onchange="window.__NLS_ACT.setExamCfg('topicId', this.value)">${DATA.topics.map(t => `<option value="${t.id}" ${c.topicId === t.id ? 'selected' : ''}>Chuyên đề ${t.id}. ${esc(t.name)}</option>`).join('')}</select></div>`;
    } else if (p === 'video') {
      extraControls = `<div class="stack-sm"><label style="font-size:12.5px; font-weight:700;">Chọn bài học / Video (10 câu · 10 phút · Đạt ≥ 80%)</label><select class="select" style="width:100%;" onchange="window.__NLS_ACT.setExamCfg('videoId', this.value)">${DATA.videos.map(v => `<option value="${v.id}" ${c.videoId === v.id ? 'selected' : ''}>Video ${v.id}. ${esc(v.name)}</option>`).join('')}</select></div>`;
    } else {
      extraControls = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:12px;">
          <div class="stack-sm"><label style="font-size:12px; font-weight:700;">Số câu hỏi</label><input type="number" min="5" max="150" class="input" value="${c.count}" onchange="window.__NLS_ACT.setExamCfg('count', Number(this.value))" /></div>
          <div class="stack-sm"><label style="font-size:12px; font-weight:700;">Thời gian (phút)</label><input type="number" min="5" max="180" class="input" value="${c.minutes}" onchange="window.__NLS_ACT.setExamCfg('minutes', Number(this.value))" /></div>
          <div class="stack-sm"><label style="font-size:12px; font-weight:700;">Ngưỡng đạt (%)</label><input type="number" min="50" max="100" class="input" value="${c.passPct}" onchange="window.__NLS_ACT.setExamCfg('passPct', Number(this.value))" /></div>
          ${p === 'custom' ? `<div class="stack-sm"><label style="font-size:12px; font-weight:700;">Phạm vi nhóm</label><select class="select" onchange="window.__NLS_ACT.setExamCfg('groupId', this.value)"><option value="all" ${c.groupId === 'all' ? 'selected' : ''}>Tất cả 8 nhóm</option>${DATA.groups.map(g => `<option value="${g.id}" ${String(c.groupId) === String(g.id) ? 'selected' : ''}>Nhóm ${g.id}</option>`).join('')}</select></div>` : ''}
        </div>
        <div class="flex-wrap" style="margin-top:8px;">
          <label class="check-chip"><input type="checkbox" ${c.finalOnly ? 'checked' : ''} onchange="window.__NLS_ACT.setExamCfg('finalOnly', this.checked)" /> Chỉ lấy câu Đề cuối khóa</label>
          <label class="check-chip"><input type="checkbox" ${c.atttOnly ? 'checked' : ''} onchange="window.__NLS_ACT.setExamCfg('atttOnly', this.checked)" /> Chỉ câu ATTT</label>
        </div>
      `;
    }
    container.innerHTML = `
      <div class="preset-grid">
        <button class="preset-card ${p === 'final' ? 'active' : ''}" onclick="window.__NLS_ACT.selectExamPreset('final')"><div style="font-weight:700; font-size:13.5px;">🏆 Thi thử cuối khóa</div><div class="muted" style="font-size:12px; margin-top:4px;">50 câu · 45 phút · Đạt ≥ 80%</div></button>
        <button class="preset-card ${p === 'topic' ? 'active' : ''}" onclick="window.__NLS_ACT.selectExamPreset('topic')"><div style="font-weight:700; font-size:13.5px;">📑 Sau chuyên đề</div><div class="muted" style="font-size:12px; margin-top:4px;">20 câu · 20 phút · 1 chuyên đề</div></button>
        <button class="preset-card ${p === 'video' ? 'active' : ''}" onclick="window.__NLS_ACT.selectExamPreset('video')"><div style="font-weight:700; font-size:13.5px;">🎬 Sau bài học (Video)</div><div class="muted" style="font-size:12px; margin-top:4px;">10 câu · 10 phút · 1 video</div></button>
        <button class="preset-card ${p === 'custom' ? 'active' : ''}" onclick="window.__NLS_ACT.selectExamPreset('custom')"><div style="font-weight:700; font-size:13.5px;">⚙️ Tự cấu hình đề</div><div class="muted" style="font-size:12px; margin-top:4px;">Tuỳ chỉnh số câu, nhóm, phút</div></button>
      </div>
      <div class="card card-lg stack-md">
        <div class="flex-between">
          <div><h2 style="font-size:16px; margin:0;">Cấu hình bài thi thử</h2><div class="muted" style="font-size:12.5px; margin-top:3px;">Tự động đảo câu hỏi và đảo 4 phương án A/B/C/D.</div></div>
          <span class="tag tag-brand">Đối tượng: ${state.audience === 'chung' ? 'Chung' : (state.audience === 'lanhdao' ? 'Lãnh đạo, QL' : 'Tất cả')}</span>
        </div>
        ${extraControls}
        <div class="flex-between" style="padding-top:10px; border-top:1px solid var(--border-main);">
          <span class="muted" style="font-size:12px;">Chọn đúng: +1 điểm · Sai/bỏ trống: 0 điểm.</span>
          <button class="btn btn-primary" onclick="window.__NLS_ACT.startExam()">🚀 Bắt đầu làm bài</button>
        </div>
      </div>
    `;
  }

  function startExam() {
    if (!canUseExam()) return;
    let pool = getAudienceQuestions();
    let modeName = '', count = exam.cfg.count, minutes = exam.cfg.minutes, passPct = exam.cfg.passPct;
    if (exam.preset === 'final') { modeName = `Thi thử cuối khóa (${count} câu)`; if (exam.cfg.finalOnly) pool = pool.filter(q => q.finalExam); if (exam.cfg.atttOnly) pool = pool.filter(q => q.attt); }
    else if (exam.preset === 'topic') { modeName = `Ôn chuyên đề ${exam.cfg.topicId}`; pool = DATA.questions.filter(q => q.topicId === exam.cfg.topicId); count = Math.min(20, pool.length); minutes = 20; passPct = 80; }
    else if (exam.preset === 'video') { modeName = `Ôn bài học Video ${exam.cfg.videoId}`; pool = DATA.questions.filter(q => q.videoId === exam.cfg.videoId); count = Math.min(10, pool.length); minutes = 10; passPct = 80; }
    else { modeName = `Đề tự chọn (${count} câu)`; if (exam.cfg.groupId !== 'all') pool = pool.filter(q => q.groupId === Number(exam.cfg.groupId)); if (exam.cfg.finalOnly) pool = pool.filter(q => q.finalExam); if (exam.cfg.atttOnly) pool = pool.filter(q => q.attt); }
    if (!pool.length) { showToast('Không đủ câu hỏi phù hợp!'); return; }

    let chosenQs = [];
    if (exam.preset === 'final' && pool.length > count) {
      const byGroup = {}; pool.forEach(q => { (byGroup[q.groupId] = byGroup[q.groupId] || []).push(q); });
      const gids = Object.keys(byGroup); gids.forEach(g => { byGroup[g] = shuffleArr(byGroup[g]); });
      let rem = count, cursor = 0;
      while (rem > 0) {
        let pickedAny = false;
        for (const g of gids) { if (rem <= 0) break; if (byGroup[g][cursor]) { chosenQs.push(byGroup[g][cursor]); rem--; pickedAny = true; } }
        if (!pickedAny) break; cursor++;
      }
      chosenQs = shuffleArr(chosenQs);
    } else chosenQs = shuffleArr(pool).slice(0, Math.min(count, pool.length));

    exam.active = {
      modeName, items: chosenQs.map(q => ({ q, optOrder: shuffleArr([0, 1, 2, 3]) })),
      answers: {}, flags: {}, idx: 0, remainingSec: minutes * 60, totalSec: minutes * 60, passPct, timerId: null
    };
    exam.active.timerId = setInterval(() => {
      if (!exam.active) return;
      exam.active.remainingSec--;
      const tEl = document.getElementById('examTimerDisplay');
      if (tEl) tEl.textContent = '⏱ ' + formatSec(exam.active.remainingSec);
      if (exam.active.remainingSec <= 0) submitExam(true);
    }, 1000);
    renderExam();
  }

  function renderExamRunner(container) {
    const prevGrid = container.querySelector('.q-grid-map');
    const savedGridScroll = prevGrid ? prevGrid.scrollTop : null;
    const ex = exam.active, item = ex.items[ex.idx], q = item.q;
    const chosen = ex.answers[ex.idx], answeredCount = Object.keys(ex.answers).length, isFlagged = !!ex.flags[ex.idx];
    const optsHtml = item.optOrder.map((origIdx, dispIdx) => `<button class="option-card${chosen === origIdx ? ' is-selected' : ''}" onclick="window.__NLS_ACT.pickExamOpt(${origIdx})"><span class="option-letter">${LETTERS[dispIdx]}</span><span>${esc(q.options[origIdx])}</span></button>`).join('');
    const paletteHtml = ex.items.map((_, i) => `<button class="${['q-cell', ex.flags[i] ? 'flagged' : (ex.answers[i] !== undefined ? 'answered' : ''), i === ex.idx ? 'current' : ''].join(' ')}" onclick="window.__NLS_ACT.jumpExam(${i})">${i + 1}</button>`).join('');
    container.innerHTML = `
      <div class="two-col">
        <div class="card card-lg stack-md">
          <div class="flex-between" style="border-bottom:1px solid var(--border-main); padding-bottom:12px;">
            <div style="font-size:13px; font-weight:700;">Câu ${ex.idx + 1} / ${ex.items.length} · ${esc(ex.modeName)}</div>
            <div class="flex-wrap">
              <span id="examTimerDisplay" class="tag ${ex.remainingSec < 300 ? 'tag-err' : 'tag-brand'} mono" style="font-size:13px; padding:4px 10px;">⏱ ${formatSec(ex.remainingSec)}</span>
              <button class="btn btn-sm ${isFlagged ? 'btn-primary' : 'btn-subtle'}" style="${isFlagged ? 'background:var(--warn);' : ''}" onclick="window.__NLS_ACT.toggleExamFlag()">⚑ ${isFlagged ? 'Đã gắn cờ' : 'Xem lại'}</button>
            </div>
          </div>
          <div style="font-size:15.5px; font-weight:700; line-height:1.55;">${esc(q.question)}</div>
          <div class="option-list">${optsHtml}</div>
          <div class="flex-between" style="padding-top:12px; border-top:1px solid var(--border-main);">
            <button class="btn btn-subtle btn-sm" onclick="window.__NLS_ACT.jumpExam(${ex.idx - 1})">← Câu trước</button>
            <span class="muted" style="font-size:12.5px;">Đã chọn: ${answeredCount}/${ex.items.length}</span>
            <button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.jumpExam(${ex.idx + 1})">Câu tiếp →</button>
          </div>
        </div>
        <div class="card stack-sm">
          <div class="flex-between"><strong style="font-size:13.5px;">Bảng câu hỏi (${answeredCount}/${ex.items.length})</strong><button class="btn btn-outline-err btn-sm" onclick="window.__NLS_ACT.cancelExam()">Hủy bài</button></div>
          <div class="q-grid-map">${paletteHtml}</div>
          <button class="btn btn-ok" style="width:100%; margin-top:6px;" onclick="window.__NLS_ACT.submitExam(false)">✓ Nộp bài & Chấm điểm</button>
        </div>
      </div>
    `;

    const newGrid = container.querySelector('.q-grid-map');
    if (newGrid) {
      if (savedGridScroll !== null) newGrid.scrollTop = savedGridScroll;
      const cur = newGrid.querySelector('.q-cell.current');
      if (cur) {
        const gRect = newGrid.getBoundingClientRect();
        const cRect = cur.getBoundingClientRect();
        const relTop = cRect.top - gRect.top + newGrid.scrollTop;
        const relBot = relTop + cRect.height;
        if (relTop < newGrid.scrollTop) newGrid.scrollTop = Math.max(0, relTop - 8);
        else if (relBot > newGrid.scrollTop + newGrid.clientHeight) newGrid.scrollTop = relBot - newGrid.clientHeight + 8;
      }
    }
  }

  function submitExam(auto) {
    const ex = exam.active; if (!ex) return;
    const unanswered = ex.items.length - Object.keys(ex.answers).length;
    if (!auto && unanswered > 0 && !confirm(`Bạn còn ${unanswered} câu chưa trả lời. Xác nhận nộp bài?`)) return;
    clearInterval(ex.timerId);
    const usedSec = ex.totalSec - Math.max(0, ex.remainingSec);
    let score = 0;
    const reviewItems = ex.items.map((it, i) => {
      const chosen = ex.answers[i] !== undefined ? ex.answers[i] : null, isRight = chosen === it.q.answer;
      if (isRight) score++;
      const qid = it.q.id, qs = state.stats[qid] || { right: 0, wrong: 0 };
      if (isRight) { qs.right++; state.cellStatus[qid] = 'ok'; } else { qs.wrong++; state.cellStatus[qid] = 'err'; }
      qs.lastAt = new Date().toISOString(); state.stats[qid] = qs;
      return { qid, chosen, correct: it.q.answer, optOrder: it.optOrder };
    });
    const pct = Math.round((score / ex.items.length) * 100);
    const record = {
      id: 'EX-' + Date.now(), date: new Date().toLocaleString('vi-VN'),
      modeName: ex.modeName, score, total: ex.items.length,
      pct, passed: pct >= ex.passPct, passPct: ex.passPct, durationSec: usedSec, items: reviewItems
    };
    recordStudyDay(); state.examHistory.unshift(record);
    if (state.examHistory.length > 50) state.examHistory.pop();
    saveState(); exam.active = null; exam.review = { record, filter: 'all' }; renderExam();
  }

  function renderExamReview(container) {
    const rec = exam.review.record, flt = exam.review.filter;
    const qMap = {}; DATA.questions.forEach(q => { qMap[q.id] = q; });
    const grpStats = {};
    rec.items.forEach(it => {
      const q = qMap[it.qid]; if (!q) return;
      const g = grpStats[q.groupId] || { ok: 0, total: 0 }; g.total++; if (it.chosen === it.correct) g.ok++; grpStats[q.groupId] = g;
    });
    const breakdownRows = Object.keys(grpStats).sort((a,b) => Number(a) - Number(b)).map(gid => {
      const g = DATA.groups.find(x => x.id === Number(gid)), s = grpStats[gid], p = Math.round((s.ok/s.total)*100);
      return `<tr><td>Nhóm ${gid}. ${esc(g ? g.name : '')}</td><td class="mono">${s.ok}/${s.total}</td><td style="font-weight:700; color:${p >= rec.passPct ? 'var(--ok)' : 'var(--err)'};">${p}%</td></tr>`;
    }).join('');
    const itemsHtml = rec.items.map((it, idx) => {
      const q = qMap[it.qid]; if (!q) return '';
      const isRight = it.chosen === it.correct; if (flt === 'wrong' && isRight) return '';
      const order = it.optOrder || [0,1,2,3];
      return `
        <div class="card stack-sm" style="border-left:4px solid ${isRight ? 'var(--ok)' : 'var(--err)'};">
          <div class="flex-wrap"><span class="tag tag-brand">Câu ${idx + 1} · ${esc(q.id)}</span><span class="tag ${isRight ? 'tag-ok' : 'tag-err'}">${isRight ? '✓ Đúng' : (it.chosen === null ? '○ Bỏ trống' : '✕ Sai')}</span></div>
          <div style="font-weight:700; font-size:14.5px;">${esc(q.question)}</div>
          <div class="stack-sm">${order.map((origIdx, dispIdx) => {
            let bg = 'var(--bg-subtle)', bd = 'var(--border-main)';
            if (origIdx === it.correct) { bg = 'var(--ok-soft)'; bd = 'var(--ok-border)'; }
            else if (origIdx === it.chosen && !isRight) { bg = 'var(--err-soft)'; bd = 'var(--err-border)'; }
            return `<div style="padding:8px 12px; border-radius:10px; border:1px solid ${bd}; background:${bg}; font-size:13px;"><strong>${LETTERS[dispIdx]}.</strong> ${esc(q.options[origIdx])} ${origIdx === it.correct ? '<strong style="color:var(--ok);">(Đáp án đúng)</strong>' : ''} ${origIdx === it.chosen && !isRight ? '<strong style="color:var(--err);">(Bạn chọn)</strong>' : ''}</div>`;
          }).join('')}</div>
          <div style="font-size:13px; color:var(--text-sub); background:var(--brand-soft); padding:10px 12px; border-radius:10px;"><strong>Giải thích:</strong> ${esc(q.explanation)}</div>
        </div>
      `;
    }).join('');
    container.innerHTML = `
      <div class="card card-lg stack-md" style="border-top:5px solid ${rec.passed ? 'var(--ok)' : 'var(--err)'};">
        <div class="flex-between">
          <div><span class="tag ${rec.passed ? 'tag-ok' : 'tag-err'}">${rec.passed ? '🏆 ĐẠT YÊU CẦU' : '✕ CHƯA ĐẠT'}</span><h2 style="margin:8px 0 4px; font-size:20px;">${esc(rec.modeName)}</h2><div class="muted" style="font-size:12.5px;">${esc(rec.date)} · Thời gian: ${formatSec(rec.durationSec)}</div></div>
          <div style="text-align:right;"><div style="font-size:28px; font-weight:800; color:${rec.passed ? 'var(--ok)' : 'var(--err)'};">${rec.score} / ${rec.total}</div><div style="font-size:14px; font-weight:700;">${rec.pct}% (Đạt ≥ ${rec.passPct}%)</div></div>
        </div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Nhóm năng lực</th><th>Đúng/Tổng</th><th>Tỷ lệ</th></tr></thead><tbody>${breakdownRows}</tbody></table></div>
        <div class="flex-between">
          <div class="flex-wrap">
            <button class="btn btn-sm ${flt === 'all' ? 'btn-primary' : 'btn-subtle'}" onclick="window.__NLS_ACT.setReviewFilter('all')">Tất cả (${rec.total})</button>
            <button class="btn btn-sm ${flt === 'wrong' ? 'btn-err' : 'btn-subtle'}" onclick="window.__NLS_ACT.setReviewFilter('wrong')">Chỉ câu sai (${rec.total - rec.score})</button>
          </div>
          <button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.closeExamReview()">Làm đề thi mới</button>
        </div>
      </div>
      <div class="stack-sm">${itemsHtml || '<div class="card" style="text-align:center;">🎉 Không có câu nào sai!</div>'}</div>
    `;
  }

  // ==================== STATS & BACKUP ====================
  function renderStats() {
    const pool = getAudienceQuestions();
    let red = 0, bmCount = 0;
    pool.forEach(q => { if (state.cellStatus[q.id] === 'err') red++; if (state.bookmarks[q.id]) bmCount++; });
    const levelRows = ['M1','M2','M3','M4'].map(m => {
      const mqs = pool.filter(q => q.level === m); if (!mqs.length) return '';
      const ok = mqs.filter(q => state.cellStatus[q.id] === 'ok').length;
      const err = mqs.filter(q => state.cellStatus[q.id] === 'err').length;
      return `<tr><td><strong>Mức ${m}</strong></td><td class="mono">${ok}</td><td class="mono" style="color:var(--err);">${err}</td><td class="mono">${mqs.length}</td><td><strong>${Math.round((ok/mqs.length)*100)}%</strong></td></tr>`;
    }).join('');
    const histRows = state.examHistory.map((h, i) => `
      <tr>
        <td style="white-space:nowrap;">${esc(h.date)}</td>
        <td><strong>${esc(h.modeName)}</strong></td>
        <td class="mono"><strong>${h.score}/${h.total}</strong> (${h.pct}%)</td>
        <td><span class="tag ${h.passed ? 'tag-ok' : 'tag-err'}">${h.passed ? 'Đạt' : 'Chưa đạt'}</span></td>
        <td style="text-align:right;"><button class="btn btn-subtle btn-sm" onclick="window.__NLS_ACT.openHistReview(${i})">Xem lại</button></td>
      </tr>
    `).join('');
    document.getElementById('tab-stats').innerHTML = `
      ${demoBannerHtml()}
      <div class="half-grid">
        <div class="card stack-sm">
          <div class="flex-between"><h3 style="margin:0; font-size:15px;">Sổ câu hay sai & Đánh dấu</h3><span class="tag tag-err">${red} câu đỏ</span></div>
          <div class="flex-wrap" style="margin-top:4px;">
            <button class="btn btn-err btn-sm" onclick="window.__NLS_ACT.openRedPractice()">Luyện ${red} câu đỏ</button>
            <button class="btn btn-subtle btn-sm" onclick="window.__NLS_ACT.openBmPractice()">★ Xem ${bmCount} câu đánh dấu</button>
          </div>
        </div>
        <div class="card stack-sm">
          <h3 style="margin:0; font-size:15px;">Đồng bộ đám mây & Sao lưu JSON</h3>
          <div class="sub" style="font-size:12.5px;">Tiến độ tự động đồng bộ qua tài khoản Supabase.</div>
          <div class="flex-wrap">
            <button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.exportBackup()">⬇ Xuất sao lưu</button>
            <button class="btn btn-subtle btn-sm" onclick="document.getElementById('importFileInput').click()">⬆ Nhập sao lưu</button>
            <button class="btn btn-outline-err btn-sm" onclick="window.__NLS_ACT.resetAllProgress()">Xóa tiến độ</button>
          </div>
        </div>
      </div>
      <div class="card stack-sm">
        <h3 style="margin:0; font-size:15px;">Phân tích theo Mức năng lực</h3>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Phân loại</th><th>Đúng (Xanh)</th><th>Sai (Đỏ)</th><th>Tổng</th><th>Hoàn thành</th></tr></thead><tbody>${levelRows}</tbody></table></div>
      </div>
      <div class="card stack-sm">
        <h3 style="margin:0; font-size:15px;">Lịch sử bài thi thử (${state.examHistory.length} lượt)</h3>
        ${state.examHistory.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Thời gian</th><th>Chế độ</th><th>Điểm</th><th>Kết quả</th><th style="text-align:right;">Chi tiết</th></tr></thead><tbody>${histRows}</tbody></table></div>` : `<div class="muted" style="font-size:13px;">Chưa có bài thi thử nào.</div>`}
      </div>
    `;
  }

  // ==================== SEARCH BANK ====================
  function renderSearch() {
    if (!canUseSearch()) {
      document.getElementById('tab-search').innerHTML = `
        <div class="card card-lg stack-md" style="max-width:620px; margin:12px auto; text-align:center;">
          <div style="font-size:38px;">🔍</div>
          <h2 style="margin:0; font-size:18px;">Chức năng Tra cứu hiện đang giới hạn</h2>
          <div class="sub" style="font-size:13.5px;">${isGuestMode ? 'Vui lòng đăng ký tài khoản hoặc nâng cấp Full User để sử dụng Tra cứu toàn bộ 905 câu.' : 'Nâng cấp lên Full User để tra cứu toàn bộ 905 câu hỏi.'}</div>
          <div class="flex-wrap" style="justify-content:center;">
            ${isGuestMode ? `<button class="btn btn-primary" onclick="window.__NLS_ACT.openAuthScreen('register')">Đăng ký miễn phí</button>` : getContactButtonsHtml()}
          </div>
        </div>
      `;
      return;
    }
    const qNorm = stripAccents(searchUI.query.trim());
    let list = getAudienceQuestions();
    if (searchUI.groupId !== 'all') list = list.filter(q => q.groupId === Number(searchUI.groupId));
    if (searchUI.level !== 'all') list = list.filter(q => q.level === searchUI.level);
    if (searchUI.atttOnly) list = list.filter(q => q.attt);
    if (qNorm) list = list.filter(q => stripAccents(q.id + ' ' + q.cdr + ' ' + q.question + ' ' + q.options.join(' ') + ' ' + q.explanation).includes(qNorm));
    const shown = list.slice(0, searchUI.limit);

    const cardsHtml = shown.map(q => {
      const showAns = searchUI.showAllAns || !!searchUI.revealedIds[q.id];
      return `
        <div class="card stack-sm">
          <div class="flex-between">
            <div class="flex-wrap"><span class="tag tag-brand">${esc(q.id)}</span><span class="tag">Nhóm ${q.groupId} · Video ${esc(q.videoId)}</span><span class="tag">${esc(q.level)}</span>${q.attt ? '<span class="tag tag-warn">ATTT</span>' : ''}</div>
            ${!searchUI.showAllAns ? `<button class="btn btn-subtle btn-sm" onclick="window.__NLS_ACT.toggleSearchCard('${q.id}')">${showAns ? 'Ẩn đáp án' : '👁 Xem đáp án'}</button>` : ''}
          </div>
          <div style="font-weight:700; font-size:14.5px;">${esc(q.question)}</div>
          <div class="stack-sm" style="font-size:13px; gap:4px;">${q.options.map((o, i) => `<div style="padding:5px 9px; border-radius:8px; ${showAns && i === q.answer ? 'background:var(--ok-soft); color:var(--ok); font-weight:700;' : 'color:var(--text-sub);'}"><strong>${LETTERS[i]}.</strong> ${esc(o)}</div>`).join('')}</div>
          ${showAns ? `<div style="font-size:13px; background:var(--brand-soft); padding:10px 12px; border-radius:10px;"><strong>Giải thích:</strong> ${esc(q.explanation)}</div>` : ''}
        </div>
      `;
    }).join('');

    document.getElementById('tab-search').innerHTML = `
      ${demoBannerHtml()}
      <div class="card" style="padding:12px 14px;">
        <div class="flex-wrap">
          <input id="searchInput" type="text" class="input" style="flex:1; min-width:200px;" placeholder="Tìm từ khóa, mã câu (vd: 1.1-01, số hóa, iHanoi, OTP)..." value="${esc(searchUI.query)}" oninput="window.__NLS_ACT.setSearchQuery(this.value)" />
          <select class="select" onchange="window.__NLS_ACT.setSearchFilter('groupId', this.value)"><option value="all">Tất cả 8 nhóm</option>${DATA.groups.map(g => `<option value="${g.id}" ${String(searchUI.groupId) === String(g.id) ? 'selected' : ''}>Nhóm ${g.id}</option>`).join('')}</select>
          <select class="select" onchange="window.__NLS_ACT.setSearchFilter('level', this.value)"><option value="all">Tất cả mức</option>${['M1','M2','M3','M4'].map(m => `<option value="${m}" ${searchUI.level === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
          <label class="check-chip"><input type="checkbox" ${searchUI.atttOnly ? 'checked' : ''} onchange="window.__NLS_ACT.setSearchFilter('atttOnly', this.checked)" /> ATTT</label>
          <label class="check-chip"><input type="checkbox" ${searchUI.showAllAns ? 'checked' : ''} onchange="window.__NLS_ACT.setSearchFilter('showAllAns', this.checked)" /> Hiện sẵn đáp án</label>
        </div>
        <div class="muted" style="font-size:12px; margin-top:8px;">Tìm thấy <strong>${list.length}</strong> câu hỏi (đang hiển thị ${shown.length}).</div>
      </div>
      <div class="stack-sm">${cardsHtml || '<div class="card" style="text-align:center;">Không tìm thấy câu hỏi phù hợp.</div>'}</div>
      ${list.length > shown.length ? `<div style="text-align:center;"><button class="btn btn-subtle" onclick="window.__NLS_ACT.loadMoreSearch()">Xem thêm (${list.length - shown.length} câu còn lại)</button></div>` : ''}
    `;
    const inp = document.getElementById('searchInput');
    if (inp && document.activeElement !== inp && searchUI._focusSearch) {
      inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); searchUI._focusSearch = false;
    }
  }

  // ==================== USER ACCOUNT SETTINGS TAB ====================
  function renderAccount() {
    if (isGuestMode || !currentProfile) {
      document.getElementById('tab-account').innerHTML = `
        <div class="card card-lg stack-md" style="max-width:540px; margin:12px auto; text-align:center;">
          <div style="font-size:38px;">👤</div>
          <h2 style="margin:0; font-size:19px;">Bạn đang ở chế độ Khách (Guest)</h2>
          <div class="sub" style="font-size:13.5px;">Đăng ký tài khoản miễn phí để mở rộng lên <strong>${appLimits.test_max_questions} câu hỏi</strong>, lưu tiến độ đồng bộ đám mây giữa PC &amp; Điện thoại, hoặc nâng cấp lên <strong>Full User (905 câu + Thi thử)</strong>.</div>
          <div class="flex-wrap" style="justify-content:center;">
            <button class="btn btn-primary" onclick="window.__NLS_ACT.openAuthScreen('login')">Đăng nhập</button>
            <button class="btn btn-ok" onclick="window.__NLS_ACT.openAuthScreen('register')">Đăng ký miễn phí</button>
          </div>
        </div>
      `;
      return;
    }
    const p = currentProfile;
    const planLabel = p.role === 'admin' ? '🛡️ Admin (Toàn quyền)' : (isFullActive ? '⭐ Full User (Đầy đủ 905 câu + Thi thử)' : '🧪 Test User (Dùng thử 40 câu · Khóa Thi thử)');
    const expLabel = p.role === 'admin' ? 'Vĩnh viễn' : (p.tier === 'full' ? formatDateVN(p.expires_at) : 'Chưa kích hoạt Full');

    document.getElementById('tab-account').innerHTML = `
      <div class="card card-lg stack-sm">
        <div class="flex-between">
          <div>
            <h2 style="margin:0; font-size:17px;">Gói tài khoản hiện tại</h2>
            <div style="font-size:14px; font-weight:700; margin-top:6px; color:${isFullActive ? 'var(--ok)' : 'var(--warn)'};">${planLabel}</div>
            <div class="muted" style="font-size:12.5px; margin-top:2px;">Email: <strong class="mono">${esc(p.email)}</strong> · Hạn sử dụng: <strong>${expLabel}</strong></div>
          </div>
          ${!isFullActive ? `<button class="btn btn-primary" onclick="window.__NLS_ACT.openUpgradeModal()">⭐ Nâng cấp lên Full</button>` : ''}
        </div>
        ${!isFullActive ? `<div class="flex-wrap" style="margin-top:6px;">${getContactButtonsHtml()}</div>` : ''}
      </div>

      <div class="half-grid">
        <div class="card card-lg stack-sm">
          <h3 style="margin:0; font-size:15.5px;">📝 Thông tin cá nhân</h3>
          <form class="stack-sm" onsubmit="window.__NLS_ACT.saveMyProfile(event)">
            <div class="stack-sm" style="gap:4px;">
              <label style="font-size:12px; font-weight:700;">Họ và tên</label>
              <input id="accFullName" class="input" type="text" value="${esc(p.full_name || '')}" placeholder="Nhập họ và tên" />
            </div>
            <div class="stack-sm" style="gap:4px;">
              <label style="font-size:12px; font-weight:700;">Đơn vị / Cơ quan công tác</label>
              <input id="accOrg" class="input" type="text" value="${esc(p.organization || '')}" placeholder="Ví dụ: UBND phường..." />
            </div>
            <div class="stack-sm" style="gap:4px;">
              <label style="font-size:12px; font-weight:700;">Số điện thoại / Zalo</label>
              <input id="accPhone" class="input" type="tel" value="${esc(p.phone || '')}" placeholder="Ví dụ: 09xx..." />
            </div>
            <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start; margin-top:4px;">💾 Lưu thông tin</button>
          </form>
        </div>

        <div class="card card-lg stack-sm">
          <h3 style="margin:0; font-size:15.5px;">🔑 Đổi mật khẩu</h3>
          <form class="stack-sm" onsubmit="window.__NLS_ACT.changeMyPassword(event)">
            <div class="stack-sm" style="gap:4px;">
              <label style="font-size:12px; font-weight:700;">Mật khẩu mới (ít nhất 6 ký tự)</label>
              <input id="accNewPass" class="input" type="password" required minlength="6" placeholder="Nhập mật khẩu mới" />
            </div>
            <div class="stack-sm" style="gap:4px;">
              <label style="font-size:12px; font-weight:700;">Nhập lại mật khẩu mới</label>
              <input id="accNewPass2" class="input" type="password" required minlength="6" placeholder="Xác nhận mật khẩu mới" />
            </div>
            <button type="submit" class="btn btn-ok btn-sm" style="align-self:flex-start; margin-top:4px;">Cập nhật mật khẩu</button>
          </form>

          <div style="border-top:1px solid var(--border-main); padding-top:12px; margin-top:8px;" class="flex-wrap">
            <button class="btn btn-subtle btn-sm" onclick="window.__NLS_ACT.logout()">Đăng xuất</button>
            <button class="btn btn-outline-err btn-sm" onclick="window.__NLS_ACT.deleteMyAccount()">🗑 Xóa tài khoản vĩnh viễn</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== ADMIN DASHBOARD (ONLINE + VISITS + USERS + BACKUP) ====================
  async function loadAndRenderAdmin() {
    if (!currentProfile || currentProfile.role !== 'admin') return;
    adminUI.loading = true;
    renderAdmin();

    const [profRes, visitRes, limRes] = await Promise.all([
      sb.from('profiles').select('*').order('created_at', { ascending: false }),
      sb.rpc('admin_visit_stats'),
      sb.from('app_settings').select('config').eq('id', 'limits').maybeSingle()
    ]);

    adminUI.loading = false;
    if (profRes.error) { showToast('Lỗi tải danh sách: ' + profRes.error.message); }
    else { adminUI.users = profRes.data || []; }
    if (!visitRes.error && visitRes.data) { adminUI.visitStats = visitRes.data; }
    if (!limRes.error && limRes.data && limRes.data.config) {
      appLimits = Object.assign({}, appLimits, limRes.data.config);
    }
    renderAdmin();
  }

  function renderAdmin() {
    const el = document.getElementById('tab-admin');
    if (!currentProfile || currentProfile.role !== 'admin') { el.innerHTML = ''; return; }

    const total = adminUI.users.length;
    const fullCount = adminUI.users.filter(u => checkProfileIsFull(u)).length;
    const expiredCount = adminUI.users.filter(u => u.tier === 'full' && u.expires_at && new Date(u.expires_at).getTime() <= Date.now()).length;
    const lockedCount = adminUI.users.filter(u => u.is_locked).length;
    const vs = adminUI.visitStats || {};

    const q = stripAccents(adminUI.query.trim());
    const filtered = adminUI.users.filter(u => {
      const activeFull = checkProfileIsFull(u);
      const isExp = u.tier === 'full' && u.expires_at && new Date(u.expires_at).getTime() <= Date.now();
      if (adminUI.filter === 'full' && !activeFull) return false;
      if (adminUI.filter === 'test' && (activeFull || u.is_locked)) return false;
      if (adminUI.filter === 'expired' && !isExp) return false;
      if (adminUI.filter === 'locked' && !u.is_locked) return false;
      if (q && !stripAccents((u.email || '') + ' ' + (u.full_name || '') + ' ' + (u.phone || '') + ' ' + (u.organization || '')).includes(q)) return false;
      return true;
    });

    const onlineEmails = onlineUsers.map(u => u.email).filter(Boolean);

    const rows = filtered.map(u => {
      const activeFull = checkProfileIsFull(u);
      const isExp = u.tier === 'full' && u.expires_at && new Date(u.expires_at).getTime() <= Date.now();
      const isOnline = onlineEmails.includes(u.email);
      let badge = '<span class="tag">Test</span>';
      if (u.is_locked) badge = '<span class="tag tag-err">Bị khóa</span>';
      else if (u.role === 'admin') badge = '<span class="tag tag-brand">Admin</span>';
      else if (activeFull) badge = '<span class="tag tag-ok">Full</span>';
      else if (isExp) badge = '<span class="tag tag-warn">Hết hạn</span>';

      const expStr = u.role === 'admin' ? 'Vĩnh viễn' : (u.tier === 'full' ? formatDateVN(u.expires_at) : '—');
      const actions = u.role === 'admin' ? '<span class="muted" style="font-size:12px;">Chủ hệ thống</span>' : `
        <div class="flex-wrap" style="justify-content:flex-end; gap:4px;">
          <button class="btn btn-ok btn-sm" style="padding:4px 7px; font-size:11px;" onclick="window.__NLS_ACT.grantFull('${u.id}', 30)">+1T</button>
          <button class="btn btn-ok btn-sm" style="padding:4px 7px; font-size:11px;" onclick="window.__NLS_ACT.grantFull('${u.id}', 90)">+3T</button>
          <button class="btn btn-primary btn-sm" style="padding:4px 7px; font-size:11px;" onclick="window.__NLS_ACT.grantFull('${u.id}', 365)">+1N</button>
          <button class="btn btn-subtle btn-sm" style="padding:4px 7px; font-size:11px;" onclick="window.__NLS_ACT.grantFull('${u.id}', 0)">VV</button>
          ${u.tier === 'full' ? `<button class="btn btn-subtle btn-sm" style="padding:4px 7px; font-size:11px;" onclick="window.__NLS_ACT.setTierTest('${u.id}')">Test</button>` : ''}
          <button class="btn btn-subtle btn-sm" style="padding:4px 7px; font-size:11px;" title="Đổi mật khẩu cho học viên" onclick="window.__NLS_ACT.adminResetPass('${u.id}', '${esc(u.email)}')">🔑 MK</button>
          <button class="btn btn-outline-err btn-sm" style="padding:4px 7px; font-size:11px;" onclick="window.__NLS_ACT.toggleLock('${u.id}', ${!u.is_locked})">${u.is_locked ? '🔓' : '🔒'}</button>
          <button class="btn btn-outline-err btn-sm" style="padding:4px 7px; font-size:11px;" title="Xóa tài khoản" onclick="window.__NLS_ACT.adminDeleteUser('${u.id}', '${esc(u.email)}')">🗑</button>
        </div>
      `;

      return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:6px;">
              ${isOnline ? '<span title="Đang online" style="color:var(--ok); font-size:10px;">●</span>' : ''}
              <strong>${esc(u.full_name || '(Chưa nhập tên)')}</strong>
            </div>
            <div class="muted" style="font-size:11.5px;">${esc(u.email)}${u.phone ? ' · ' + esc(u.phone) : ''}</div>
            ${u.organization ? `<div class="muted" style="font-size:11px;">${esc(u.organization)}</div>` : ''}
          </td>
          <td>${badge}</td>
          <td class="mono" style="font-size:12px; white-space:nowrap;">${expStr}</td>
          <td style="text-align:right;">${actions}</td>
        </tr>
      `;
    }).join('');

    el.innerHTML = `
      <!-- Realtime Online & Visits Stats -->
      <div class="kpi-grid">
        <div class="card">
          <div class="muted" style="font-size:12px;">🟢 Đang truy cập Online</div>
          <div style="font-size:24px; font-weight:800; color:var(--ok); margin-top:4px;">${onlineUsers.length}</div>
          <div class="muted" style="font-size:11.5px; margin-top:2px;">Cập nhật theo thời gian thực</div>
        </div>
        <div class="card">
          <div class="muted" style="font-size:12px;">👁 Tổng lượt truy cập</div>
          <div style="font-size:24px; font-weight:800; color:var(--brand-text); margin-top:4px;">${vs.total_visits || 0}</div>
          <div class="muted" style="font-size:11.5px; margin-top:2px;">Hôm nay: ${vs.today_visits || 0} · 7 ngày: ${vs.last_7d_visits || 0}</div>
        </div>
        <div class="card">
          <div class="muted" style="font-size:12px;">👥 Học viên (Full / Tổng)</div>
          <div style="font-size:24px; font-weight:800; margin-top:4px;">${fullCount} <span class="muted" style="font-size:13px;">/ ${total}</span></div>
          <div class="muted" style="font-size:11.5px; margin-top:2px;">Hết hạn: ${expiredCount} · Khóa: ${lockedCount}</div>
        </div>
        <div class="card stack-sm" style="justify-content:center;">
          <div class="muted" style="font-size:12px;">💾 Sao lưu toàn hệ thống</div>
          <button class="btn btn-primary btn-sm" onclick="window.__NLS_ACT.adminExportBackup()">⬇ Tải Backup (.json)</button>
        </div>
      </div>

      ${onlineEmails.length ? `
        <div class="card" style="padding:12px 14px; font-size:12.5px;">
          <strong style="color:var(--ok);">● Đang online (${onlineUsers.length} — gồm ${onlineEmails.length} tài khoản + ${onlineUsers.length - onlineEmails.length} khách):</strong>
          <span class="sub">${onlineEmails.map(e => esc(e)).join(', ')}</span>
        </div>
      ` : ''}

      <!-- Admin Limits Settings for Guest & Registered (Test) Users -->
      <div class="card stack-sm">
        <div class="flex-between">
          <h3 style="margin:0; font-size:15px;">⚙️ Cài đặt giới hạn Khách (Guest) &amp; Tài khoản dùng thử (Registered Test)</h3>
          <span class="muted" style="font-size:11.5px;">Có hiệu lực ngay sau khi bấm Lưu</span>
        </div>
        <form class="half-grid" onsubmit="window.__NLS_ACT.saveAppLimits(event)">
          <div class="drawer-box stack-sm">
            <strong style="font-size:13px; color:var(--brand-text);">👀 Khách chưa đăng nhập (Guest User)</strong>
            <label class="check-chip"><input id="limGuestEnabled" type="checkbox" ${appLimits.guest_enabled ? 'checked' : ''} /> Cho phép vào xem chế độ Khách không cần đăng nhập</label>
            <div class="flex-between">
              <label for="limGuestMax" style="font-size:12px; font-weight:600;">Số câu tối đa (1–40):</label>
              <input id="limGuestMax" type="number" min="1" max="40" class="input" style="width:90px; background:var(--bg-surface);" value="${appLimits.guest_max_questions}" />
            </div>
            <div class="flex-wrap">
              <label class="check-chip"><input id="limGuestExam" type="checkbox" ${appLimits.guest_allow_exam ? 'checked' : ''} /> Cho phép Thi thử</label>
              <label class="check-chip"><input id="limGuestSearch" type="checkbox" ${appLimits.guest_allow_search ? 'checked' : ''} /> Cho phép Tra cứu</label>
            </div>
          </div>

          <div class="drawer-box stack-sm">
            <strong style="font-size:13px; color:var(--warn);">🧪 Đã đăng ký – Test User (Registered User)</strong>
            <div class="flex-between">
              <label for="limTestMax" style="font-size:12px; font-weight:600;">Số câu tối đa (1–40):</label>
              <input id="limTestMax" type="number" min="1" max="40" class="input" style="width:90px; background:var(--bg-surface);" value="${appLimits.test_max_questions}" />
            </div>
            <div class="flex-wrap">
              <label class="check-chip"><input id="limTestExam" type="checkbox" ${appLimits.test_allow_exam ? 'checked' : ''} /> Cho phép Thi thử</label>
              <label class="check-chip"><input id="limTestSearch" type="checkbox" ${appLimits.test_allow_search ? 'checked' : ''} /> Cho phép Tra cứu</label>
            </div>
            <div style="margin-top:4px;">
              <button type="submit" class="btn btn-primary btn-sm">💾 Lưu cấu hình giới hạn</button>
            </div>
          </div>
        </form>
      </div>

      <div class="card stack-sm">
        <div class="flex-between">
          <div class="flex-wrap" style="flex:1;">
            <input type="text" class="input" style="flex:1; min-width:180px;" placeholder="Tìm theo email, họ tên, SĐT, đơn vị..." value="${esc(adminUI.query)}" oninput="window.__NLS_ACT.setAdminQuery(this.value)" />
            <select class="select" onchange="window.__NLS_ACT.setAdminFilter(this.value)">
              <option value="all" ${adminUI.filter === 'all' ? 'selected' : ''}>Tất cả (${total})</option>
              <option value="test" ${adminUI.filter === 'test' ? 'selected' : ''}>Test User</option>
              <option value="full" ${adminUI.filter === 'full' ? 'selected' : ''}>Full còn hạn (${fullCount})</option>
              <option value="expired" ${adminUI.filter === 'expired' ? 'selected' : ''}>Hết hạn (${expiredCount})</option>
              <option value="locked" ${adminUI.filter === 'locked' ? 'selected' : ''}>Bị khóa (${lockedCount})</option>
            </select>
          </div>
          <button class="btn btn-subtle btn-sm" onclick="window.__NLS_ACT.refreshAdmin()">🔄 Tải lại</button>
        </div>

        ${adminUI.loading ? '<div class="muted" style="padding:16px; text-align:center;">Đang tải danh sách...</div>' : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Học viên</th><th>Gói</th><th>Hạn dùng</th><th style="text-align:right;">Quản lý (+1T / +3T / +1N / VV / MK / Khóa / Xóa)</th></tr></thead>
              <tbody>${rows || '<tr><td colspan="4" class="muted" style="text-align:center;">Không có tài khoản nào.</td></tr>'}</tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function startPresence(identityKey, email, name) {
    if (!sb || presenceChannel) return;
    try {
      presenceChannel = sb.channel('nls-online-presence', { config: { presence: { key: identityKey } } });
      presenceChannel.on('presence', { event: 'sync' }, () => {
        const st = presenceChannel.presenceState();
        const list = [];
        Object.keys(st).forEach(k => {
          const arr = st[k];
          if (arr && arr.length) list.push(arr[0]);
        });
        onlineUsers = list;
        if (currentTab === 'admin') renderAdmin();
      });
      presenceChannel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await presenceChannel.track({ email: email || '', name: name || 'Khách', at: Date.now() });
        }
      });
    } catch (e) {}
  }

  // ==================== ACTIONS ====================
  window.__NLS_ACT = {
    openAuthScreen(mode) {
      document.getElementById('btnContinueGuest').classList.toggle('hidden', !appLimits.guest_enabled);
      showOnly('authScreen');
      const btn = mode === 'register' ? document.getElementById('authTabRegister') : document.getElementById('authTabLogin');
      if (btn) btn.click();
    },
    async saveAppLimits(e) {
      e.preventDefault();
      const newCfg = {
        guest_enabled: document.getElementById('limGuestEnabled').checked,
        guest_max_questions: Math.max(1, Math.min(40, Number(document.getElementById('limGuestMax').value) || 16)),
        guest_allow_exam: document.getElementById('limGuestExam').checked,
        guest_allow_search: document.getElementById('limGuestSearch').checked,
        test_max_questions: Math.max(1, Math.min(40, Number(document.getElementById('limTestMax').value) || 40)),
        test_allow_exam: document.getElementById('limTestExam').checked,
        test_allow_search: document.getElementById('limTestSearch').checked
      };
      const { error } = await sb.from('app_settings').upsert({ id: 'limits', config: newCfg, updated_at: new Date().toISOString() });
      if (error) { showToast('Lỗi lưu cấu hình: ' + error.message); return; }
      appLimits = newCfg;
      showToast('Đã lưu cài đặt giới hạn cho Guest & Test User!');
      renderAdmin();
    },
    goTab: switchTab,
    openUpgradeModal() {
      document.getElementById('upgradeUserEmail').textContent = currentProfile ? currentProfile.email : '';
      document.getElementById('upgradeContactBtns').innerHTML = getContactButtonsHtml();
      document.getElementById('upgradeModal').classList.remove('hidden');
      toggleDrawer(false);
    },
    closeUpgradeModal() { document.getElementById('upgradeModal').classList.add('hidden'); },
    copyMyEmail() {
      const email = currentProfile ? currentProfile.email : ''; if (!email) return;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(email).then(() => showToast('Đã sao chép: ' + email)).catch(() => showToast(email));
      else showToast(email);
    },
    openGroupPractice(gid) { practice.groupId = String(gid); practice.topicId = 'all'; practice.videoId = 'all'; practice.gridFilter = 'all'; rebuildPracticeList(true); switchTab('practice'); },
    openRedPractice() { practice.groupId = 'all'; practice.topicId = 'all'; practice.videoId = 'all'; practice.level = 'all'; practice.type = 'all'; practice.atttOnly = false; practice.finalOnly = false; practice.gridFilter = 'err'; rebuildPracticeList(true); const i = practice.list.findIndex(q => state.cellStatus[q.id] === 'err'); if (i >= 0) { practice.idx = i; resetCurrentPracticeQuestion(); } switchTab('practice'); },
    openBmPractice() { practice.groupId = 'all'; practice.topicId = 'all'; practice.videoId = 'all'; practice.gridFilter = 'bm'; rebuildPracticeList(true); const i = practice.list.findIndex(q => !!state.bookmarks[q.id]); if (i >= 0) { practice.idx = i; resetCurrentPracticeQuestion(); } switchTab('practice'); },
    setPFilter(k, v) { practice[k] = v; if (k === 'groupId') { practice.topicId = 'all'; practice.videoId = 'all'; } if (k === 'topicId') practice.videoId = 'all'; rebuildPracticeList(true); renderPractice(); },
    resetPFilters() { practice.groupId = 'all'; practice.topicId = 'all'; practice.videoId = 'all'; practice.level = 'all'; practice.type = 'all'; practice.atttOnly = false; practice.finalOnly = false; practice.gridFilter = 'all'; rebuildPracticeList(true); renderPractice(); },
    pickPractice(origIdx) {
      const q = practice.list[practice.idx]; if (!q) return;
      practice.pickedOrigIdx = origIdx;
      const isRight = origIdx === q.answer;
      state.cellStatus[q.id] = isRight ? 'ok' : 'err';
      const qs = state.stats[q.id] || { right: 0, wrong: 0 };
      if (isRight) qs.right++; else qs.wrong++;
      qs.lastAt = new Date().toISOString(); state.stats[q.id] = qs;
      recordStudyDay(); saveState(); renderPractice();
    },
    toggleRevealPractice() { practice.revealed = !practice.revealed; renderPractice(); },
    jumpPractice(i) { if (!practice.list.length) return; if (i < 0) i = practice.list.length - 1; if (i >= practice.list.length) i = 0; practice.idx = i; resetCurrentPracticeQuestion(); renderPractice(); },
    setGridFilter(f) { practice.gridFilter = f; renderPractice(); },
    clearPracticeGridColors() {
      if (!confirm(`Xóa trắng màu (Xanh/Đỏ) cho toàn bộ ${practice.list.length} câu đang lọc để ôn lại?`)) return;
      practice.list.forEach(q => { delete state.cellStatus[q.id]; });
      resetCurrentPracticeQuestion(); saveState(); renderPractice(); showToast('Đã xóa trắng tô màu!');
    },
    toggleBookmark(qid) { if (state.bookmarks[qid]) delete state.bookmarks[qid]; else state.bookmarks[qid] = true; saveState(); renderPractice(); },
    selectExamPreset(p) { exam.preset = p; if (p === 'final') { exam.cfg.count = 50; exam.cfg.minutes = 45; exam.cfg.passPct = 80; exam.cfg.finalOnly = true; exam.cfg.atttOnly = false; } else if (p === 'custom') exam.cfg.finalOnly = false; renderExam(); },
    setExamCfg(k, v) { exam.cfg[k] = v; },
    startExam,
    pickExamOpt(origIdx) { if (!exam.active) return; exam.active.answers[exam.active.idx] = origIdx; renderExam(); },
    jumpExam(i) { if (!exam.active) return; const l = exam.active.items.length; if (i < 0) i = l - 1; if (i >= l) i = 0; exam.active.idx = i; renderExam(); },
    toggleExamFlag() { if (!exam.active) return; const i = exam.active.idx; if (exam.active.flags[i]) delete exam.active.flags[i]; else exam.active.flags[i] = true; renderExam(); },
    cancelExam() { if (!confirm('Hủy bài thi thử đang làm?')) return; clearInterval(exam.active.timerId); exam.active = null; renderExam(); },
    submitExam,
    setReviewFilter(f) { if (exam.review) { exam.review.filter = f; renderExam(); } },
    closeExamReview() { exam.review = null; renderExam(); },
    openHistReview(i) { const rec = state.examHistory[i]; if (!rec) return; exam.review = { record: rec, filter: 'all' }; switchTab('exam'); },
    exportBackup() {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = `nls-hanoi-backup-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
      showToast('Đã xuất tệp sao lưu!');
    },
    resetAllProgress() {
      if (!confirm('Xóa toàn bộ tiến độ học tập trên tài khoản này?')) return;
      const keepTheme = state.theme; state = defaultState(); state.theme = keepTheme;
      saveState(); renderStats(); showToast('Đã đặt lại toàn bộ tiến độ.');
    },
    setSearchQuery(v) { searchUI.query = v; searchUI.limit = 30; searchUI._focusSearch = true; renderSearch(); },
    setSearchFilter(k, v) { searchUI[k] = v; searchUI.limit = 30; renderSearch(); },
    toggleSearchCard(qid) { searchUI.revealedIds[qid] = !searchUI.revealedIds[qid]; renderSearch(); },
    loadMoreSearch() { searchUI.limit += 30; renderSearch(); },

    // User Account Actions
    async saveMyProfile(e) {
      e.preventDefault();
      const full_name = document.getElementById('accFullName').value.trim();
      const organization = document.getElementById('accOrg').value.trim();
      const phone = document.getElementById('accPhone').value.trim();
      const { error } = await sb.from('profiles').update({ full_name, organization, phone }).eq('id', currentUser.id);
      if (error) { showToast('Lỗi lưu thông tin: ' + error.message); return; }
      currentProfile.full_name = full_name; currentProfile.organization = organization; currentProfile.phone = phone;
      updateHeaderUserUI();
      showToast('Đã cập nhật thông tin tài khoản!');
    },
    async changeMyPassword(e) {
      e.preventDefault();
      const p1 = document.getElementById('accNewPass').value;
      const p2 = document.getElementById('accNewPass2').value;
      if (p1 !== p2) { showToast('Mật khẩu nhập lại không khớp!'); return; }
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) { showToast('Lỗi đổi mật khẩu: ' + error.message); return; }
      document.getElementById('accNewPass').value = '';
      document.getElementById('accNewPass2').value = '';
      showToast('Đã đổi mật khẩu thành công!');
    },
    async logout() {
      await sb.auth.signOut();
      location.reload();
    },
    async deleteMyAccount() {
      if (!confirm('XÓA VĨNH VIỄN tài khoản và toàn bộ tiến độ học tập của bạn?')) return;
      const { error } = await sb.rpc('delete_my_account');
      if (error) { showToast('Lỗi xóa tài khoản: ' + error.message); return; }
      await sb.auth.signOut();
      alert('Tài khoản và toàn bộ dữ liệu của bạn đã được xóa.');
      location.reload();
    },

    // Admin Actions
    refreshAdmin: loadAndRenderAdmin,
    setAdminQuery(v) { adminUI.query = v; renderAdmin(); },
    setAdminFilter(v) { adminUI.filter = v; renderAdmin(); },
    async grantFull(uid, days) {
      const u = adminUI.users.find(x => x.id === uid);
      let newExp = null;
      if (days > 0) {
        const baseTime = (u && u.tier === 'full' && u.expires_at && new Date(u.expires_at).getTime() > Date.now())
          ? new Date(u.expires_at).getTime() : Date.now();
        newExp = new Date(baseTime + days * 86400000).toISOString();
      }
      const { error } = await sb.from('profiles').update({ tier: 'full', expires_at: newExp, is_locked: false }).eq('id', uid);
      if (error) { showToast('Lỗi: ' + error.message); return; }
      showToast(days > 0 ? `Đã cấp Full (+${days} ngày) đến ${formatDateVN(newExp)}` : 'Đã cấp Full Vĩnh viễn!');
      loadAndRenderAdmin();
    },
    async setTierTest(uid) {
      const { error } = await sb.from('profiles').update({ tier: 'test', expires_at: null }).eq('id', uid);
      if (error) { showToast('Lỗi: ' + error.message); return; }
      showToast('Đã chuyển tài khoản về Test User.');
      loadAndRenderAdmin();
    },
    async toggleLock(uid, locked) {
      const { error } = await sb.from('profiles').update({ is_locked: locked }).eq('id', uid);
      if (error) { showToast('Lỗi: ' + error.message); return; }
      showToast(locked ? 'Đã khóa tài khoản!' : 'Đã mở khóa tài khoản!');
      loadAndRenderAdmin();
    },
    async adminResetPass(uid, email) {
      const newPass = prompt(`Nhập mật khẩu mới (ít nhất 6 ký tự) cho ${email}:`);
      if (!newPass) return;
      if (newPass.length < 6) { showToast('Mật khẩu phải từ 6 ký tự trở lên!'); return; }
      const { error } = await sb.rpc('admin_set_user_password', { target_user_id: uid, new_password: newPass });
      if (error) { showToast('Lỗi đổi mật khẩu: ' + error.message); return; }
      showToast(`Đã đổi mật khẩu mới cho ${email}!`);
    },
    async adminDeleteUser(uid, email) {
      if (!confirm(`XÓA VĨNH VIỄN tài khoản ${email} và toàn bộ tiến độ của họ?`)) return;
      const { error } = await sb.rpc('admin_delete_user', { target_user_id: uid });
      if (error) { showToast('Lỗi xóa user: ' + error.message); return; }
      showToast(`Đã xóa tài khoản ${email}!`);
      loadAndRenderAdmin();
    },
    async adminExportBackup() {
      showToast('Đang tạo bản sao lưu toàn hệ thống...');
      const { data, error } = await sb.rpc('admin_export_backup');
      if (error) { showToast('Lỗi sao lưu: ' + error.message); return; }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = `zizolab-nls-FULL-BACKUP-${new Date().toISOString().slice(0,10)}.json`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
      showToast('Đã tải tệp sao lưu toàn hệ thống!');
    }
  };

  // ==================== AUTH & BOOTSTRAP ====================
  function showOnly(screenId) {
    ['loadingScreen', 'authScreen', 'recoveryScreen', 'lockedScreen', 'appMain'].forEach(id => {
      document.getElementById(id).classList.toggle('hidden', id !== screenId);
    });
  }

  let appEventsBound = false;
  function bindAppEventsOnce() {
    if (appEventsBound) return;
    appEventsBound = true;

    document.getElementById('btnOpenDrawer').addEventListener('click', () => toggleDrawer(true));
    document.getElementById('btnCloseDrawer').addEventListener('click', () => toggleDrawer(false));
    document.getElementById('drawerBackdrop').addEventListener('click', () => toggleDrawer(false));
    document.getElementById('btnHeaderAccount').addEventListener('click', () => {
      if (isGuestMode) window.__NLS_ACT.openAuthScreen('login');
      else switchTab('account');
    });
    document.getElementById('btnThemeToggle').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      saveState();
    });
    document.getElementById('globalAudience').addEventListener('change', (e) => {
      state.audience = e.target.value;
      saveState();
      rebuildPracticeList(true);
      switchTab(currentTab);
    });
    document.querySelectorAll('#drawerNav button.nav-item').forEach(btn => {
      btn.addEventListener('click', () => { switchTab(btn.dataset.tab); toggleDrawer(false); });
    });
    document.querySelectorAll('#mobileNav .mob-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    document.getElementById('importFileInput').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(String(reader.result));
          if (!imported || typeof imported !== 'object') throw new Error();
          state = Object.assign(defaultState(), imported);
          let savedTheme = 'light';
    try { savedTheme = localStorage.getItem('zizolab_nls_theme') || 'light'; } catch (e) {}
    applyTheme(savedTheme);
          saveState();
          switchTab(currentTab);
          showToast('Đã nhập sao lưu & đồng bộ đám mây!');
        } catch (err) { showToast('Tệp sao lưu không hợp lệ!'); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
    document.addEventListener('keydown', (e) => {
      if (currentTab !== 'practice' || !DATA) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (!practice.list.length) return;
      const key = e.key.toLowerCase();
      if (['1','2','3','4'].includes(key)) window.__NLS_ACT.pickPractice(practice.optOrder[Number(key) - 1]);
      else if (['a','b','c','d'].includes(key)) window.__NLS_ACT.pickPractice(practice.optOrder['abcd'.indexOf(key)]);
      else if (key === 'arrowright') window.__NLS_ACT.jumpPractice(practice.idx + 1);
      else if (key === 'arrowleft') window.__NLS_ACT.jumpPractice(practice.idx - 1);
      else if (key === 'e' && practice.pickedOrigIdx !== null) window.__NLS_ACT.toggleRevealPractice();
    });
  }

  async function loadAppLimits() {
    try {
      const { data } = await sb.from('app_settings').select('config').eq('id', 'limits').maybeSingle();
      if (data && data.config) appLimits = Object.assign({}, appLimits, data.config);
    } catch (e) {}
  }

  async function enterGuestMode() {
    isGuestMode = true;
    currentUser = null;
    currentProfile = null;
    isFullActive = false;
    showOnly('loadingScreen');

    const { data: bankRow, error: bErr } = await sb.from('question_banks').select('payload').eq('id', CFG.BANK_DEMO_ID || 'nls-hanoi-2026-demo').single();
    if (bErr || !bankRow || !bankRow.payload) {
      showOnly('authScreen');
      return;
    }
    DATA = sliceDemoPayload(bankRow.payload, appLimits.guest_max_questions);
    exam.cfg.topicId = DATA.topics[0] ? DATA.topics[0].id : '';
    exam.cfg.videoId = DATA.videos[0] ? DATA.videos[0].id : '';

    try { state = Object.assign(defaultState(), JSON.parse(localStorage.getItem(LOCAL_CACHE_PREFIX + 'guest') || '{}')); } catch (e) { state = defaultState(); }

    try {
      if (!sessionStorage.getItem('nls_visit_recorded')) {
        sessionStorage.setItem('nls_visit_recorded', '1');
        sb.rpc('record_visit').then(() => {}).catch(() => {});
      }
    } catch (e) {}

    let guestKey = '';
    try {
      guestKey = sessionStorage.getItem('nls_guest_key') || ('guest-' + Math.random().toString(36).slice(2, 10));
      sessionStorage.setItem('nls_guest_key', guestKey);
    } catch (e) { guestKey = 'guest-' + Date.now(); }
    startPresence(guestKey, '', 'Khách');

    bindAppEventsOnce();
    document.getElementById('navAdminBtn').classList.add('hidden');
    setSyncPill('👀 Chế độ Khách', false);
    updateHeaderUserUI();
    document.getElementById('globalAudience').value = state.audience || 'all';
    let savedTheme = 'light';
    try { savedTheme = localStorage.getItem('zizolab_nls_theme') || 'light'; } catch (e) {}
    applyTheme(savedTheme);
    updateDrawerProgress();
    showOnly('appMain');
    switchTab('dashboard');
  }

  async function enterSession(session) {
    isGuestMode = false;
    currentUser = session.user;
    showOnly('loadingScreen');

    const { data: prof, error: pErr } = await sb.from('profiles').select('*').eq('id', currentUser.id).single();
    if (pErr || !prof) {
      showToast('Không tải được hồ sơ tài khoản.');
      showOnly('authScreen');
      return;
    }
    currentProfile = prof;

    if (prof.is_locked) {
      document.getElementById('lockedEmail').textContent = prof.email;
      document.getElementById('lockedContactBtns').innerHTML = getContactButtonsHtml();
      showOnly('lockedScreen');
      return;
    }

    isFullActive = checkProfileIsFull(prof);
    const bankId = isFullActive ? (CFG.BANK_FULL_ID || 'nls-hanoi-2026-full') : (CFG.BANK_DEMO_ID || 'nls-hanoi-2026-demo');

    const { data: bankRow, error: bErr } = await sb.from('question_banks').select('payload').eq('id', bankId).single();
    if (bErr || !bankRow || !bankRow.payload) {
      alert(`Chưa nạp ngân hàng câu hỏi (${bankId}) lên Supabase.`);
      showOnly('authScreen');
      return;
    }
    DATA = isFullActive ? bankRow.payload : sliceDemoPayload(bankRow.payload, appLimits.test_max_questions);
    exam.cfg.topicId = DATA.topics[0] ? DATA.topics[0].id : '';
    exam.cfg.videoId = DATA.videos[0] ? DATA.videos[0].id : '';

    let localSt = null;
    try { localSt = JSON.parse(localStorage.getItem(LOCAL_CACHE_PREFIX + currentUser.id) || 'null'); } catch (e) {}
    const { data: progRow } = await sb.from('user_progress').select('data').eq('user_id', currentUser.id).maybeSingle();
    const cloudSt = progRow && progRow.data ? progRow.data : null;

    if (cloudSt && localSt) {
      state = Object.assign(defaultState(), (cloudSt.updatedAt || 0) >= (localSt.updatedAt || 0) ? cloudSt : localSt);
    } else {
      state = Object.assign(defaultState(), cloudSt || localSt || {});
    }

    try {
      if (!sessionStorage.getItem('nls_visit_recorded')) {
        sessionStorage.setItem('nls_visit_recorded', '1');
        sb.rpc('record_visit').then(() => {}).catch(() => {});
      }
    } catch (e) {}

    startPresence(prof.id, prof.email, prof.full_name || '');

    bindAppEventsOnce();
    document.getElementById('navAdminBtn').classList.toggle('hidden', prof.role !== 'admin');
    setSyncPill('☁️ Đã đồng bộ', true);
    updateHeaderUserUI();
    document.getElementById('globalAudience').value = state.audience || 'all';
    let savedTheme = 'light';
    try { savedTheme = localStorage.getItem('zizolab_nls_theme') || 'light'; } catch (e) {}
    applyTheme(savedTheme);
    updateDrawerProgress();
    showOnly('appMain');
    switchTab('dashboard');
  }

  function setupAuthUI() {
    const tabL = document.getElementById('authTabLogin');
    const tabR = document.getElementById('authTabRegister');
    const tabsWrap = document.getElementById('authTabsWrap');
    const nameG = document.getElementById('regNameGroup');
    const passG = document.getElementById('passGroup');
    const passInp = document.getElementById('authPass');
    const btn = document.getElementById('btnAuthSubmit');
    const btnBack = document.getElementById('btnBackToLogin');
    const msg = document.getElementById('authMsg');

    const setMode = (m) => {
      authMode = m;
      tabsWrap.classList.toggle('hidden', m === 'forgot');
      tabL.classList.toggle('active', m === 'login');
      tabR.classList.toggle('active', m === 'register');
      nameG.classList.toggle('hidden', m !== 'register');
      passG.classList.toggle('hidden', m === 'forgot');
      passInp.required = m !== 'forgot';
      btnBack.classList.toggle('hidden', m !== 'forgot');
      btn.textContent = m === 'login' ? 'Đăng nhập' : (m === 'register' ? 'Đăng ký dùng thử (Miễn phí)' : 'Gửi email khôi phục mật khẩu');
      msg.classList.add('hidden');
    };
    tabL.addEventListener('click', () => setMode('login'));
    tabR.addEventListener('click', () => setMode('register'));
    document.getElementById('btnForgotMode').addEventListener('click', () => setMode('forgot'));
    btnBack.addEventListener('click', () => setMode('login'));

    document.getElementById('authForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!sb) { showToast('Chưa cấu hình Supabase trong config.js'); return; }
      const email = document.getElementById('authEmail').value.trim();
      const password = passInp.value;
      const fullName = document.getElementById('authName').value.trim();
      btn.disabled = true;
      msg.classList.add('hidden');
      try {
        if (authMode === 'forgot') {
          const { error } = await sb.auth.resetPasswordForEmail(email, {
            redirectTo: location.origin + location.pathname
          });
          if (error) throw error;
          msg.style.color = 'var(--ok)';
          msg.textContent = 'Đã gửi liên kết đặt lại mật khẩu tới email của bạn. Vui lòng kiểm tra hộp thư (kể cả Spam).';
          msg.classList.remove('hidden');
        } else if (authMode === 'login') {
          const { data, error } = await sb.auth.signInWithPassword({ email, password });
          if (error) throw error;
          await enterSession(data.session);
        } else {
          const { data, error } = await sb.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
          if (error) throw error;
          if (data.session) await enterSession(data.session);
          else {
            msg.style.color = 'var(--ok)';
            msg.textContent = 'Đăng ký thành công! Vui lòng kiểm tra email xác nhận hoặc đăng nhập ngay.';
            msg.classList.remove('hidden');
          }
        }
      } catch (err) {
        msg.style.color = 'var(--err)';
        msg.textContent = err.message || 'Thao tác thất bại, vui lòng thử lại.';
        msg.classList.remove('hidden');
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById('recoveryForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const p1 = document.getElementById('recNewPass').value;
      const p2 = document.getElementById('recNewPass2').value;
      const recMsg = document.getElementById('recMsg');
      if (p1 !== p2) {
        recMsg.style.color = 'var(--err)'; recMsg.textContent = 'Mật khẩu nhập lại không khớp!'; recMsg.classList.remove('hidden');
        return;
      }
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) {
        recMsg.style.color = 'var(--err)'; recMsg.textContent = error.message; recMsg.classList.remove('hidden');
        return;
      }
      showToast('Đổi mật khẩu thành công!');
      const { data } = await sb.auth.getSession();
      if (data && data.session) await enterSession(data.session);
      else showOnly('authScreen');
    });

    document.getElementById('btnContinueGuest').addEventListener('click', () => enterGuestMode());

    document.getElementById('btnLockedLogout').addEventListener('click', async () => {
      await sb.auth.signOut();
      location.reload();
    });
  }

  async function init() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    setupAuthUI();

    const configured = CFG.SUPABASE_URL && !CFG.SUPABASE_URL.includes('YOUR-PROJECT-REF') && CFG.SUPABASE_ANON_KEY && !CFG.SUPABASE_ANON_KEY.includes('YOUR-SUPABASE');
    if (!configured || !window.supabase) {
      document.getElementById('configWarnBox').classList.remove('hidden');
      showOnly('authScreen');
      return;
    }

    sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

    sb.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        showOnly('recoveryScreen');
      }
    });

    await loadAppLimits();

    const { data } = await sb.auth.getSession();
    if (data && data.session && !location.hash.includes('type=recovery')) {
      await enterSession(data.session);
    } else if (!location.hash.includes('type=recovery')) {
      if (appLimits.guest_enabled) {
        await enterGuestMode();
      } else {
        showOnly('authScreen');
      }
    }
  }

  init();
})();
