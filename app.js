/**
 * バルバワークス 業務数値管理ウェブアプリ - フロントエンド (app.js v3)
 *
 * 【設定方法】
 * 下の DEFAULT_GAS_API_URL に、GASのウェブアプリURL（末尾が /exec）を貼り付けて保存してください。
 */
const DEFAULT_GAS_API_URL = 'https://script.google.com/macros/s/AKfycbxtAhM-CEsmOM7up49Hq5VdW7b9UCRYg7z8y8zZzZidohqF7CwDv5o6pxxwZLxmX8_Z/exec';

const STORAGE_AUTH_KEY = 'balba_kpi_auth_v2';
const STORAGE_URL_KEY = 'balba_kpi_gas_url_v2';

const FALLBACK_STORES = ['🟦フクイ', '🟧イシカワ', '🟨タカオカ', '🟪ウェブ', '◼️本社'];
const FALLBACK_STAFF = ['黒川', '三好', '寺本', '橋本', '和郎', '智子', '正一', 'みどり', '谷江', 'BOSS'];
const FALLBACK_STORE_STAFF_MAP = {
  '🟦フクイ': ['三好', '黒川', '寺本'],
  '🟧イシカワ': ['和郎', '橋本', '智子'],
  '🟨タカオカ': ['正一', 'みどり'],
  '🟪ウェブ': [],
  '◼️本社': []
};
const DOW_JP = ['日', '月', '火', '水', '木', '金', '土'];

const FIELD_LABELS = {
  time: '何時に',
  staff: 'スタッフ名',
  who: '誰に',
  what: '何を / 内容',
  why: 'なぜ',
  how: 'どのように',
  amount: '金額(円)'
};

const state = {
  user: null,
  master: null,
  activeTab: 'entry',
  entry: {
    mode: 'actual',
    periodType: 'day',
    periodKey: '',
    draft: {},
    todayPlans: [],
    itemTargets: {},
    openCats: {},
    activeDays: {}
  },
  summary: {
    periodType: 'day',
    periodKey: '',
    viewStore: '🟦フクイ'
  },
  compare: {
    periodType: 'week',
    periodKey: ''
  },
  yearly: {
    year: new Date().getFullYear(),
    viewStore: '🟦フクイ'
  }
};

// ==============================================================================
// 安全な localStorage アクセス（PCのプライバシー設定やローカル閲覧時の例外防止）
// ==============================================================================
function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

function safeStorageSet(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch (e) {
    // ストレージ不可環境でも動作継続
  }
}

function getStoreSalesStaff(store) {
  const map = (state.master && state.master.storeStaffMap) || FALLBACK_STORE_STAFF_MAP;
  return map[store] || [];
}

// ==============================================================================
// 日付・バルバ週（金曜始まり〜木曜終わり）・最終水曜判定
// ==============================================================================
function formatYmd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseYmd(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function todayYmd() {
  return formatYmd(new Date());
}

function getBalbaWeekKey(ymd) {
  const d = parseYmd(ymd);
  const diff = (d.getDay() - 5 + 7) % 7;
  d.setDate(d.getDate() - diff);
  return formatYmd(d);
}

function getWeekDates(weekKey) {
  const start = parseYmd(weekKey);
  const arr = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const dow = d.getDay();
    arr.push({
      ymd: formatYmd(d),
      md: `${d.getMonth() + 1}/${d.getDate()}`,
      dow,
      dowLabel: DOW_JP[dow],
      isHoliday: dow === 3 || dow === 4
    });
  }
  return arr;
}

function getDefaultTargetMonth() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const lastDay = new Date(y, m + 1, 0);
  const lastWed = new Date(lastDay);
  while (lastWed.getDay() !== 3) {
    lastWed.setDate(lastWed.getDate() - 1);
  }
  const todayMidnight = new Date(y, m, now.getDate());
  if (todayMidnight >= lastWed) {
    const next = new Date(y, m + 1, 1);
    return { ym: `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`, autoNext: true };
  }
  return { ym: `${y}-${String(m + 1).padStart(2, '0')}`, autoNext: false };
}

function shiftPeriod(periodType, periodKey, delta) {
  if (periodType === 'day') {
    const d = parseYmd(periodKey);
    d.setDate(d.getDate() + delta);
    return formatYmd(d);
  }
  if (periodType === 'week') {
    const d = parseYmd(periodKey);
    d.setDate(d.getDate() + delta * 7);
    return formatYmd(d);
  }
  const [y, m] = periodKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatPeriodDisplay(periodType, periodKey) {
  if (periodType === 'day') {
    const d = parseYmd(periodKey);
    const dow = DOW_JP[d.getDay()];
    return {
      main: `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 (${dow})`,
      sub: (d.getDay() === 3 || d.getDay() === 4) ? '定休日（水・木）' : '営業日'
    };
  }
  if (periodType === 'week') {
    const wd = getWeekDates(periodKey);
    return {
      main: `${wd[0].md}(金) 〜 ${wd[6].md}(木)`,
      sub: `${periodKey.slice(0, 4)}年 週サイクル（金曜始まり）`
    };
  }
  const [y, m] = periodKey.split('-').map(Number);
  return {
    main: `${y}年${m}月`,
    sub: '月次集計・目標'
  };
}

function formatNum(v, unit = '') {
  if (v === null || v === undefined || v === '' || isNaN(v)) return '—';
  const n = Number(v);
  if (unit === '%') return `${Math.round(n * 10) / 10}%`;
  return `${n.toLocaleString('ja-JP')}${unit}`;
}

function escHtml(str) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ==============================================================================
// UI ユーティリティ
// ==============================================================================
function showLoading(msg = '通信中...') {
  document.getElementById('loadingText').textContent = msg;
  document.getElementById('loadingOverlay').classList.remove('hidden');
}

function hideLoading() {
  document.getElementById('loadingOverlay').classList.add('hidden');
}

let toastTimer = null;
function showToast(msg, type = '') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
}

// ==============================================================================
// API 通信
// ==============================================================================
async function apiCall(payload) {
  const rawUrl = (state.user && state.user.apiUrl) || DEFAULT_GAS_API_URL || safeStorageGet(STORAGE_URL_KEY) || '';
  const url = String(rawUrl).trim().replace(/\/exec\/exec$/i, '/exec');
  if (!url) throw new Error('GASのウェブアプリURLが設定されていません。');

  const body = JSON.stringify({
    ...payload,
    passcode: state.user ? state.user.passcode : payload.passcode
  });

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body
  });
  if (!res.ok) throw new Error(`通信エラー (${res.status})`);
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'サーバーエラーが発生しました');
  return json.data;
}

// ==============================================================================
// ログイン画面
// ==============================================================================
let selectedLoginStore = '';
let selectedLoginStaff = '';

function initLoginUI() {
  const storeGrid = document.getElementById('loginStoreGrid');
  const staffGrid = document.getElementById('loginStaffGrid');

  // HTMLにプリレンダリング済みだが、念のため空なら補完
  if (!storeGrid.querySelector('.chip-btn')) {
    storeGrid.innerHTML = FALLBACK_STORES.map(st =>
      `<button type="button" class="chip-btn" data-store="${escHtml(st)}">${escHtml(st)}</button>`
    ).join('');
  }
  if (!staffGrid.querySelector('.chip-btn')) {
    staffGrid.innerHTML = FALLBACK_STAFF.map(sf =>
      `<button type="button" class="chip-btn" data-staff="${escHtml(sf)}">${escHtml(sf)}</button>`
    ).join('');
  }

  storeGrid.addEventListener('click', e => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    selectedLoginStore = btn.dataset.store;
    storeGrid.querySelectorAll('.chip-btn').forEach(b => b.classList.toggle('selected', b === btn));
  });

  staffGrid.addEventListener('click', e => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    selectedLoginStaff = btn.dataset.staff;
    staffGrid.querySelectorAll('.chip-btn').forEach(b => b.classList.toggle('selected', b === btn));
  });

  const savedAuth = loadSavedAuth();
  const savedUrl = DEFAULT_GAS_API_URL || safeStorageGet(STORAGE_URL_KEY) || safeStorageGet('balba_kpi_gas_url_v1') || '';
  document.getElementById('gasUrlInput').value = savedUrl;
  if (!savedUrl) document.getElementById('apiSettingDetails').open = true;

  if (savedAuth) {
    selectedLoginStore = savedAuth.store || '';
    selectedLoginStaff = savedAuth.staff || '';
    document.getElementById('loginPasscode').value = savedAuth.passcode || '';
    storeGrid.querySelectorAll('.chip-btn').forEach(b => b.classList.toggle('selected', b.dataset.store === selectedLoginStore));
    staffGrid.querySelectorAll('.chip-btn').forEach(b => b.classList.toggle('selected', b.dataset.staff === selectedLoginStaff));
  }

  document.getElementById('loginBtn').addEventListener('click', handleLogin);
  document.getElementById('loginPasscode').addEventListener('keydown', e => { if (e.key === 'Enter') handleLogin(); });
}

function loadSavedAuth() {
  try {
    const raw = safeStorageGet(STORAGE_AUTH_KEY) || safeStorageGet('balba_kpi_auth_v1');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

async function handleLogin() {
  const passcode = document.getElementById('loginPasscode').value.trim();
  const apiUrl = (document.getElementById('gasUrlInput').value.trim() || DEFAULT_GAS_API_URL).trim().replace(/\/exec\/exec$/i, '/exec');

  if (!selectedLoginStore) return showToast('所属ストアを選択してください', 'error');
  if (!selectedLoginStaff) return showToast('個人名を選択してください', 'error');
  if (!passcode) return showToast('パスコードを入力してください', 'error');
  if (!apiUrl) {
    document.getElementById('apiSettingDetails').open = true;
    return showToast('初回設定からGAS URLを入力してください', 'error');
  }

  state.user = { store: selectedLoginStore, staff: selectedLoginStaff, passcode, apiUrl };
  showLoading('ログイン・マスタ読込中...');
  try {
    const data = await apiCall({ action: 'init' });
    state.master = data;
    safeStorageSet(STORAGE_AUTH_KEY, JSON.stringify(state.user));
    safeStorageSet(STORAGE_URL_KEY, apiUrl);
    enterApp();
  } catch (err) {
    state.user = null;
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function enterApp() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appShell').classList.remove('hidden');
  document.getElementById('headerStoreBadge').textContent = state.user.store;
  document.getElementById('headerStaffName').textContent = state.user.staff;

  const today = todayYmd();
  state.entry.mode = 'actual';
  state.entry.periodType = 'day';
  state.entry.periodKey = today;

  const isNormalStore = state.master.summaryStores.includes(state.user.store);
  state.summary.periodType = isNormalStore ? 'day' : 'week';
  state.summary.periodKey = isNormalStore ? today : getBalbaWeekKey(today);
  state.summary.viewStore = isNormalStore ? state.user.store : state.master.summaryStores[0];

  state.compare.periodType = 'week';
  state.compare.periodKey = getBalbaWeekKey(today);

  state.yearly.year = new Date().getFullYear();
  state.yearly.viewStore = state.master.compareStores.includes(state.user.store)
    ? state.user.store : state.master.summaryStores[0];

  if (state.user.store === '◼️本社') {
    document.getElementById('hqNotice').classList.remove('hidden');
    document.getElementById('entryContainer').classList.add('hidden');
    switchTab('summary');
  } else {
    document.getElementById('hqNotice').classList.add('hidden');
    document.getElementById('entryContainer').classList.remove('hidden');
    switchTab('entry');
  }
}

// ==============================================================================
// タブ切り替え・イベント配線
// ==============================================================================
function bindAppEvents() {
  document.getElementById('switchUserBtn').addEventListener('click', () => {
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
  });

  document.getElementById('refreshBtn').addEventListener('click', () => loadActiveTabData());

  document.querySelectorAll('.nav-tab').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-entry-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.entryMode;
      state.entry.mode = mode;
      document.querySelectorAll('[data-entry-mode]').forEach(b => b.classList.toggle('active', b === btn));
      if (mode === 'actual') {
        state.entry.periodType = 'day';
        state.entry.periodKey = todayYmd();
      } else {
        state.entry.periodType = 'week';
        state.entry.periodKey = getBalbaWeekKey(todayYmd());
      }
      renderEntrySubTabs();
      loadEntryData();
    });
  });

  document.getElementById('entryPrevBtn').addEventListener('click', () => {
    state.entry.periodKey = shiftPeriod(state.entry.periodType, state.entry.periodKey, -1);
    loadEntryData();
  });
  document.getElementById('entryNextBtn').addEventListener('click', () => {
    state.entry.periodKey = shiftPeriod(state.entry.periodType, state.entry.periodKey, 1);
    loadEntryData();
  });
  document.getElementById('saveEntryBtn').addEventListener('click', saveCurrentEntry);

  document.querySelectorAll('[data-sum-period]').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.sumPeriod;
      if (p === 'day' && !state.master.summaryStores.includes(state.user.store)) {
        return showToast('日集計は所属ストア（フクイ・イシカワ・タカオカ）本人のみ閲覧できます', 'error');
      }
      state.summary.periodType = p;
      const today = todayYmd();
      if (p === 'day') {
        state.summary.periodKey = today;
        state.summary.viewStore = state.user.store;
      } else if (p === 'week') {
        state.summary.periodKey = getBalbaWeekKey(today);
      } else {
        state.summary.periodKey = today.slice(0, 7);
      }
      loadSummaryData();
    });
  });
  document.getElementById('sumPrevBtn').addEventListener('click', () => {
    state.summary.periodKey = shiftPeriod(state.summary.periodType, state.summary.periodKey, -1);
    loadSummaryData();
  });
  document.getElementById('sumNextBtn').addEventListener('click', () => {
    state.summary.periodKey = shiftPeriod(state.summary.periodType, state.summary.periodKey, 1);
    loadSummaryData();
  });

  document.querySelectorAll('[data-cmp-period]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.compare.periodType = btn.dataset.cmpPeriod;
      const today = todayYmd();
      state.compare.periodKey = state.compare.periodType === 'week' ? getBalbaWeekKey(today) : today.slice(0, 7);
      loadCompareData();
    });
  });
  document.getElementById('cmpPrevBtn').addEventListener('click', () => {
    state.compare.periodKey = shiftPeriod(state.compare.periodType, state.compare.periodKey, -1);
    loadCompareData();
  });
  document.getElementById('cmpNextBtn').addEventListener('click', () => {
    state.compare.periodKey = shiftPeriod(state.compare.periodType, state.compare.periodKey, 1);
    loadCompareData();
  });

  document.getElementById('yearPrevBtn').addEventListener('click', () => { state.yearly.year--; loadYearlyData(); });
  document.getElementById('yearNextBtn').addEventListener('click', () => { state.yearly.year++; loadYearlyData(); });
}

function switchTab(tabName) {
  state.activeTab = tabName;
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tabName));
  loadActiveTabData();
}

function loadActiveTabData() {
  if (state.activeTab === 'entry') {
    if (state.user.store === '◼️本社') return;
    renderEntrySubTabs();
    loadEntryData();
  } else if (state.activeTab === 'summary') {
    loadSummaryData();
  } else if (state.activeTab === 'compare') {
    loadCompareData();
  } else if (state.activeTab === 'yearly') {
    loadYearlyData();
  }
}

// ==============================================================================
// タブ1：記入（実績 & 目標）
// ==============================================================================
function renderEntrySubTabs() {
  const wrap = document.getElementById('entryPeriodTabs');
  const mode = state.entry.mode;
  const tabs = mode === 'actual'
    ? [{ k: 'day', l: '日' }, { k: 'week', l: '週' }, { k: 'month', l: '月' }]
    : [{ k: 'week', l: '週目標（金曜記入）' }, { k: 'month', l: '月目標（最終水曜）' }];

  wrap.innerHTML = tabs.map(t =>
    `<button type="button" class="seg-btn ${state.entry.periodType === t.k ? 'active' : ''}" data-ep="${t.k}">${t.l}</button>`
  ).join('');

  wrap.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.ep;
      state.entry.periodType = p;
      const today = todayYmd();
      if (p === 'day') state.entry.periodKey = today;
      else if (p === 'week') state.entry.periodKey = getBalbaWeekKey(today);
      else if (mode === 'target') {
        const dm = getDefaultTargetMonth();
        state.entry.periodKey = dm.ym;
      } else {
        state.entry.periodKey = today.slice(0, 7);
      }
      renderEntrySubTabs();
      loadEntryData();
    });
  });
}

async function loadEntryData() {
  const { mode, periodType, periodKey } = state.entry;
  const disp = formatPeriodDisplay(periodType, periodKey);
  document.getElementById('entryPeriodLabel').textContent = disp.main;
  document.getElementById('entryPeriodSub').textContent = disp.sub;

  const hintEl = document.getElementById('entryAutoHint');
  if (mode === 'target' && periodType === 'month') {
    const dm = getDefaultTargetMonth();
    if (dm.autoNext && dm.ym === periodKey) {
      hintEl.textContent = '前月の最終水曜以降のため、翌月目標を自動で選択しています。';
      hintEl.classList.remove('hidden');
    } else {
      hintEl.classList.add('hidden');
    }
  } else if (state.user.store === '🟪ウェブ') {
    hintEl.textContent = '🟪ウェブは「売上」のみ入力・集計対象です。';
    hintEl.classList.remove('hidden');
  } else {
    hintEl.classList.add('hidden');
  }

  showLoading('記入データを読み込み中...');
  try {
    const data = await apiCall({
      action: 'getEntryData',
      mode, periodType, periodKey,
      store: state.user.store,
      staff: state.user.staff
    });
    state.entry.draft = {};
    state.entry.todayPlans = data.todayPlans || [];
    state.entry.itemTargets = data.itemTargets || {};

    if (mode === 'actual') {
      initActualDraft(data.values || {});
      renderTodayPlans();
      renderActualForm();
    } else {
      document.getElementById('todayPlansBox').classList.add('hidden');
      initTargetDraft(data.values || {});
      renderTargetForm();
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderTodayPlans() {
  const box = document.getElementById('todayPlansBox');
  const plans = state.entry.todayPlans || [];
  if (state.entry.periodType !== 'day' || plans.length === 0) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = `
    <details>
      <summary>本日の週目標・実施予定まとめ（${plans.length}件）</summary>
      ${plans.map(p => {
        const e = p.entry || {};
        const parts = [e.time, e.staff, e.who ? `対象:${e.who}` : '', e.what, e.why ? `理由:${e.why}` : '', e.how, e.amount ? `¥${Number(e.amount).toLocaleString()}` : ''].filter(Boolean);
        return `<div class="plan-item-row"><strong>[${escHtml(p.category)} / ${escHtml(p.item_name)}]</strong> ${escHtml(parts.join(' / '))}</div>`;
      }).join('')}
    </details>
  `;
}

// ==============================================================================
// 各項目上部に「週目標・月目標」を表示するフォーマッター
// ==============================================================================
function renderItemTargetsBoxHtml(m) {
  const tBucket = state.entry.itemTargets && state.entry.itemTargets[m.item_id];
  if (!tBucket) return '';

  const showWeek = (state.entry.periodType === 'day' || state.entry.periodType === 'week');
  const weekList = showWeek ? (tBucket.week || []) : [];
  const monthList = tBucket.month || [];

  const rowsHtml = [];
  weekList.forEach(t => {
    const body = formatTargetReferenceBody(t, 'week');
    if (body) {
      rowsHtml.push(`
        <div class="target-ref-row">
          <span class="target-pill week">週目標</span>
          <div class="target-ref-body">${body}</div>
        </div>
      `);
    }
  });
  monthList.forEach(t => {
    const body = formatTargetReferenceBody(t, 'month');
    if (body) {
      rowsHtml.push(`
        <div class="target-ref-row">
          <span class="target-pill month">月目標</span>
          <div class="target-ref-body">${body}</div>
        </div>
      `);
    }
  });

  if (rowsHtml.length === 0) return '';
  return `<div class="field-target-box">${rowsHtml.join('')}</div>`;
}

function formatPlanEntryLine(e) {
  if (!e) return '';
  return [
    e.time,
    e.staff,
    e.who ? `${e.who}` : '',
    e.what,
    e.why ? `(${e.why})` : '',
    e.how,
    (e.amount !== undefined && e.amount !== '') ? `¥${Number(e.amount).toLocaleString()}` : ''
  ].filter(Boolean).join(' / ');
}

function formatTargetReferenceBody(t, pType) {
  const ui = t.ui_type;
  const det = t.detail;

  // 1. 売上（ストア＋スタッフ別）
  if (ui === 'sales_store_staff') {
    const storeVal = (det && det.store !== undefined && det.store !== '') ? det.store : t.total_number;
    const staffObj = (det && det.staff) || {};
    const storeMembers = getStoreSalesStaff(state.user.store);
    const staffKeys = [...storeMembers, ...Object.keys(staffObj).filter(k => !storeMembers.includes(k))];
    const staffParts = staffKeys
      .filter(k => staffObj[k] !== '' && staffObj[k] !== undefined && staffObj[k] !== null)
      .map(k => `${escHtml(k)}: ${formatNum(staffObj[k], '円')}`);
    if ((storeVal === '' || storeVal === null || storeVal === undefined) && staffParts.length === 0) return '';
    return `
      <div><strong>ストア売上: ${formatNum(storeVal, '円')}</strong></div>
      ${staffParts.length ? `<div class="target-ref-sub">${staffParts.join(' ／ ')}</div>` : ''}
    `;
  }

  // 2. 単一数値・パーセント
  if (ui === 'simple_number' || ui === 'simple_percent') {
    if (t.total_number === '' || t.total_number === null || t.total_number === undefined) return '';
    return `<strong>${formatNum(t.total_number, t.unit)}</strong>`;
  }

  // 3. 単一テキスト
  if (ui === 'simple_text') {
    if (!t.memo || !t.memo.trim()) return '';
    return `<div>${escHtml(t.memo).replace(/\n/g, '<br>')}</div>`;
  }

  // 4. 成る活（平日・土日目標）
  if (ui === 'narukatsu_target') {
    if (!det || (det.weekday === '' && det.weekend === '')) return '';
    return `<strong>平日平均: ${det.weekday !== '' ? escHtml(det.weekday) + '人' : '—'} ／ 土日平均: ${det.weekend !== '' ? escHtml(det.weekend) + '人' : '—'}</strong>`;
  }

  // 5. 男女顧客種別12区分 / 顧客種別6区分
  if (ui === 'split_12' || ui === 'split_6') {
    if (!det) return '';
    const unit = ui === 'split_12' ? '人' : '円';
    const entries = Object.entries(det).filter(([, v]) => v !== '' && v !== null && Number(v) !== 0);
    if (entries.length === 0 && (t.total_number === '' || t.total_number === null)) return '';
    let head = `<strong>合計: ${formatNum(t.total_number, unit)}</strong>`;
    if (ui === 'split_12') {
      const segs = state.master.genderSegments;
      const mSum = segs.slice(0, 6).reduce((a, k) => a + (Number(det[k]) || 0), 0);
      const fSum = segs.slice(6, 12).reduce((a, k) => a + (Number(det[k]) || 0), 0);
      head += ` <span class="target-ref-sub">（男性 ${mSum.toLocaleString()}人 ／ 女性 ${fSum.toLocaleString()}人）</span>`;
    }
    const detailList = entries.map(([k, v]) => `${escHtml(k)}: ${formatNum(v, unit)}`).join('、');
    return `<div>${head}</div>${detailList ? `<details class="target-ref-details"><summary>区分別内訳を見る</summary><div class="target-ref-sub">${detailList}</div></details>` : ''}`;
  }

  // 6. 単一数値リスト（行コールイベント別）
  if (ui === 'item_metric_list') {
    const rows = (det && det.rows) || [];
    if (rows.length === 0) return '';
    const listHtml = rows.map(r => `・${escHtml(r.name || '未記入')}: ${formatNum(r.val, t.unit)}`).join('<br>');
    return `<div><strong>合計: ${formatNum(t.total_number, t.unit)}</strong></div><div class="target-ref-sub">${listHtml}</div>`;
  }

  // 7. 2項目リスト（モノレコメンド・販売企画・販売イベント）
  if (ui === 'item_dual_metric_list') {
    const rows = (det && det.rows) || [];
    if (rows.length === 0) return '';
    const mainVal = t.isSecondLink
      ? `合計金額: ${formatNum(t.total_number_2, '円')}`
      : `合計点数: ${formatNum(t.total_number, '点')}`;
    const listHtml = rows.map(r => {
      const valStr = t.isSecondLink ? formatNum(r.val2, '円') : `${formatNum(r.val1, '点')} / ${formatNum(r.val2, '円')}`;
      return `・${escHtml(r.name || '未記入')}: ${valStr}`;
    }).join('<br>');
    return `<div><strong>${mainVal}</strong></div><div class="target-ref-sub">${listHtml}</div>`;
  }

  // 8. 納車納品
  if (ui === 'delivery_amount') {
    const rows = (det && det.rows) || [];
    if (rows.length === 0) return '';
    const listHtml = rows.map(r => `・${escHtml(r.who || '未記入')} / ${escHtml(r.what || '')} (${formatNum(r.amount, '円')})`).join('<br>');
    return `<div><strong>累計納品金額: ${formatNum(t.total_number, '円')}</strong></div><div class="target-ref-sub">${listHtml}</div>`;
  }

  // 9. 日別予定・個別モノレコ・個別コトレコ
  if (ui === 'daily_schedule' || ui === 'customer_amount' || ui === 'customer_plan') {
    const hasAmt = (ui === 'customer_amount');
    // 週目標（日別構造）
    if (pType === 'week' && det && det.days) {
      const todayKey = state.entry.periodType === 'day' ? state.entry.periodKey : '';
      const todayList = todayKey ? (det.days[todayKey] || []) : [];
      const allDays = Object.keys(det.days).sort().filter(k => (det.days[k] || []).length > 0);
      if (allDays.length === 0) return '';

      let html = hasAmt ? `<div><strong>週累計目標: ${formatNum(t.total_number, '円')}</strong></div>` : '';
      if (todayList.length > 0) {
        html += `<div class="target-ref-today">本日の予定: ${todayList.map(e => escHtml(formatPlanEntryLine(e))).join('<br>')}</div>`;
      }
      const allLines = allDays.map(ymd => {
        const md = ymd.slice(5).replace('-', '/');
        const itemsTxt = det.days[ymd].map(e => escHtml(formatPlanEntryLine(e))).join(' ／ ');
        return `・${md}: ${itemsTxt}`;
      }).join('<br>');

      if (state.entry.periodType === 'day') {
        html += `<details class="target-ref-details"><summary>今週の全予定を見る（${allDays.length}日分）</summary><div class="target-ref-sub">${allLines}</div></details>`;
      } else {
        html += `<div class="target-ref-sub">${allLines}</div>`;
      }
      return html;
    }

    // 月目標（一覧構造）
    if (det && Array.isArray(det.rows) && det.rows.length > 0) {
      const header = hasAmt ? `<div><strong>月累計目標: ${formatNum(t.total_number, '円')}</strong></div>` : '';
      const lines = det.rows.map(r => `・${escHtml(formatPlanEntryLine(r))}`).join('<br>');
      if (det.rows.length <= 3) {
        return `${header}<div class="target-ref-sub">${lines}</div>`;
      }
      return `${header}<details class="target-ref-details"><summary>対象リストを見る（${det.rows.length}件）</summary><div class="target-ref-sub">${lines}</div></details>`;
    }
  }

  return '';
}

// ==============================================================================
// 売上（ストア＋所属スタッフ別）共通ウィジェット
// ==============================================================================
function renderSalesStoreStaffHtml(fieldKey, salesObj, storeName) {
  const members = getStoreSalesStaff(storeName);
  const storeVal = (salesObj && salesObj.store !== undefined && salesObj.store !== null) ? salesObj.store : '';
  const staffMap = (salesObj && salesObj.staff) || {};

  if (members.length === 0) {
    // 🟪ウェブ等：ストア売上のみ
    return `
      <div class="num-input-wrap">
        <input type="number" inputmode="numeric" class="input-field sales-store-input" data-id="${fieldKey}" value="${escHtml(storeVal)}" placeholder="売上を入力" />
        <span class="unit-label">円</span>
      </div>
    `;
  }

  const staffSum = members.reduce((acc, s) => acc + (Number(staffMap[s]) || 0), 0);
  return `
    <div class="sales-group-box">
      <div class="sales-store-row">
        <label class="sales-sub-label">ストア売上（${escHtml(storeName)} 全体）</label>
        <div class="num-input-wrap">
          <input type="number" inputmode="numeric" class="input-field sales-store-input" data-id="${fieldKey}" value="${escHtml(storeVal)}" placeholder="ストア全体の売上" />
          <span class="unit-label">円</span>
        </div>
      </div>
      <label class="sales-sub-label">スタッフ別売上（個別記入）</label>
      <div class="sales-staff-grid">
        ${members.map(s => `
          <div class="sales-staff-cell">
            <label>${escHtml(s)}</label>
            <input type="number" inputmode="numeric" class="input-field sales-staff-input" data-id="${fieldKey}" data-staff="${escHtml(s)}" value="${escHtml(staffMap[s] ?? '')}" placeholder="0" />
          </div>
        `).join('')}
      </div>
      <div class="sales-ref-bar" id="salesref-${fieldKey}">
        <span>スタッフ売上合計（参考）</span>
        <span>${staffSum.toLocaleString('ja-JP')}円</span>
      </div>
    </div>
  `;
}

function updateSalesRefBar(fieldKey, staffMap, storeName) {
  const bar = document.getElementById('salesref-' + fieldKey);
  if (!bar) return;
  const members = getStoreSalesStaff(storeName);
  const staffSum = members.reduce((acc, s) => acc + (Number(staffMap[s]) || 0), 0);
  bar.innerHTML = `<span>スタッフ売上合計（参考）</span><span>${staffSum.toLocaleString('ja-JP')}円</span>`;
}

// ==============================================================================
// 実績ドラフト初期化＆フォーム描画
// ==============================================================================
function getVisibleActualItems() {
  const { periodType } = state.entry;
  const isWeb = state.user.store === '🟪ウェブ';
  return state.master.actualMaster.filter(m => {
    if (isWeb && !m.web_target) return false;
    if (periodType === 'day') return m.in_day;
    if (periodType === 'week') return m.in_week;
    return m.in_month;
  });
}

function initActualDraft(values) {
  getVisibleActualItems().forEach(m => {
    const v = values[m.item_id] || { num_value: '', detail_value: '' };
    if (m.item_id === 'sales_total') {
      let storeVal = v.num_value === '' ? '' : v.num_value;
      let staffObj = {};
      if (v.detail_value) {
        try {
          const parsed = JSON.parse(v.detail_value);
          if (parsed && typeof parsed === 'object') {
            if (parsed.store !== undefined) storeVal = parsed.store;
            if (parsed.staff && typeof parsed.staff === 'object') staffObj = parsed.staff;
          }
        } catch (e) {}
      }
      state.entry.draft[m.item_id] = { sales: { store: storeVal, staff: staffObj } };
    } else if (m.input_type === 'split_12' || m.input_type === 'split_6') {
      let obj = {};
      try { obj = v.detail_value ? JSON.parse(v.detail_value) : {}; } catch (e) {}
      state.entry.draft[m.item_id] = { split: obj };
    } else if (m.input_type === 'number' || m.input_type === 'percent' || m.input_type === 'narukatsu') {
      state.entry.draft[m.item_id] = { num: v.num_value === '' ? '' : v.num_value };
    } else {
      state.entry.draft[m.item_id] = { text: v.detail_value || '' };
    }
  });
}

function renderActualForm() {
  const items = getVisibleActualItems();
  const area = document.getElementById('entryFormArea');
  if (items.length === 0) {
    area.innerHTML = `<div class="notice-card">この期間に記入する項目はありません。</div>`;
    return;
  }

  const groups = groupByCategory(items);
  area.innerHTML = groups.map((g, idx) => {
    const open = state.entry.openCats[g.cat] !== undefined ? state.entry.openCats[g.cat] : (idx < 2);
    const filled = g.items.filter(m => isActualFilled(m)).length;
    return `
      <div class="cat-card ${open ? 'open' : ''}" data-cat="${escHtml(g.cat)}">
        <button type="button" class="cat-header">
          <span>${escHtml(g.cat)}</span>
          <span class="cat-badge ${filled > 0 ? 'has-data' : ''}">${filled} / ${g.items.length}</span>
        </button>
        <div class="cat-body">
          ${g.items.map(m => renderActualFieldHtml(m)).join('')}
        </div>
      </div>
    `;
  }).join('');

  attachAccordionEvents(area);
  attachActualFieldEvents(area);
}

function isActualFilled(m) {
  const d = state.entry.draft[m.item_id];
  if (!d) return false;
  if (d.sales) {
    const hasStore = d.sales.store !== '' && d.sales.store !== undefined && d.sales.store !== null;
    const hasStaff = Object.values(d.sales.staff || {}).some(v => v !== '' && v !== undefined && v !== null);
    return hasStore || hasStaff;
  }
  if (m.input_type === 'split_12' || m.input_type === 'split_6') {
    return Object.values(d.split || {}).some(v => v !== '' && v !== undefined && v !== null);
  }
  if (d.num !== undefined) return d.num !== '';
  return !!(d.text && d.text.trim());
}

function renderActualFieldHtml(m) {
  const d = state.entry.draft[m.item_id] || {};
  const scopeTag = m.scope_staff
    ? `<span class="scope-tag staff">${m.scope_store ? 'ストア＋個人' : '個人'}</span>`
    : `<span class="scope-tag">ストア</span>`;

  // 各項目上部に週・月目標を表示
  const targetBoxHtml = renderItemTargetsBoxHtml(m);

  let body = '';
  if (m.item_id === 'sales_total') {
    body = renderSalesStoreStaffHtml(m.item_id, d.sales || { store: '', staff: {} }, state.user.store);
  } else if (m.input_type === 'split_12') {
    body = renderSplit12Html(m.item_id, d.split || {}, '人');
  } else if (m.input_type === 'split_6') {
    body = renderSplit6Html(m.item_id, d.split || {}, '円');
  } else if (m.input_type === 'narukatsu') {
    const dow = parseYmd(state.entry.periodKey).getDay();
    let dayHint = '';
    if ([2, 3, 4].includes(dow)) dayHint = '<p class="hint-text">平日（火・水・木）の成る活として平均集計されます</p>';
    else if (dow === 6 || dow === 0) dayHint = '<p class="hint-text">土日の成る活として平均集計されます</p>';
    else dayHint = '<p class="hint-text">※ 成る活は通常 火・水・木・土・日 に記入します</p>';
    body = `
      <div class="num-input-wrap">
        <input type="number" inputmode="numeric" class="input-field act-num-input" data-id="${m.item_id}" value="${escHtml(d.num)}" placeholder="0" />
        <span class="unit-label">人</span>
      </div>
      ${dayHint}
    `;
  } else if (m.input_type === 'number' || m.input_type === 'percent') {
    const step = m.input_type === 'percent' ? '0.1' : '1';
    const mode = m.input_type === 'percent' ? 'decimal' : 'numeric';
    body = `
      <div class="num-input-wrap">
        <input type="number" step="${step}" inputmode="${mode}" class="input-field act-num-input" data-id="${m.item_id}" value="${escHtml(d.num)}" placeholder="数値を入力" />
        <span class="unit-label">${escHtml(m.unit || '')}</span>
      </div>
    `;
  } else {
    body = `<textarea class="input-field act-text-input" data-id="${m.item_id}" placeholder="内容・振り返りを記入">${escHtml(d.text || '')}</textarea>`;
  }

  return `
    <div class="field-block">
      <div class="field-head">
        <span class="field-title">${escHtml(m.item_name)}</span>
        ${scopeTag}
      </div>
      ${targetBoxHtml}
      ${body}
    </div>
  `;
}

function renderSplit12Html(id, obj, unit) {
  const segs = state.master.genderSegments;
  const male = segs.slice(0, 6);
  const female = segs.slice(6, 12);
  const mSum = male.reduce((a, k) => a + (Number(obj[k]) || 0), 0);
  const fSum = female.reduce((a, k) => a + (Number(obj[k]) || 0), 0);

  const cell = k => `
    <div class="split-cell">
      <label>${escHtml(k.replace(/^男性|^女性/, ''))}</label>
      <input type="number" inputmode="numeric" class="input-field split-input" data-id="${id}" data-seg="${escHtml(k)}" value="${escHtml(obj[k] ?? '')}" placeholder="0" />
    </div>
  `;
  return `
    <div class="split-section-title">男性</div>
    <div class="split-grid">${male.map(cell).join('')}</div>
    <div class="split-section-title">女性</div>
    <div class="split-grid">${female.map(cell).join('')}</div>
    <div class="auto-sum-bar" id="sumbar-${id}">
      <span>男性計: ${mSum.toLocaleString()}${unit}</span>
      <span>女性計: ${fSum.toLocaleString()}${unit}</span>
      <span>総合計: ${(mSum + fSum).toLocaleString()}${unit}</span>
    </div>
  `;
}

function renderSplit6Html(id, obj, unit) {
  const segs = state.master.customerSegments;
  const total = segs.reduce((a, k) => a + (Number(obj[k]) || 0), 0);
  return `
    <div class="split-grid">
      ${segs.map(k => `
        <div class="split-cell">
          <label>${escHtml(k)}</label>
          <input type="number" inputmode="numeric" class="input-field split-input" data-id="${id}" data-seg="${escHtml(k)}" value="${escHtml(obj[k] ?? '')}" placeholder="0" />
        </div>
      `).join('')}
    </div>
    <div class="auto-sum-bar" id="sumbar-${id}">
      <span>合計: ${total.toLocaleString()}${unit}</span>
    </div>
  `;
}

function attachActualFieldEvents(area) {
  area.querySelectorAll('.sales-store-input').forEach(inp => {
    inp.addEventListener('input', () => {
      const id = inp.dataset.id;
      if (!state.entry.draft[id]) state.entry.draft[id] = { sales: { store: '', staff: {} } };
      state.entry.draft[id].sales.store = inp.value;
      updateCatBadges(area, getVisibleActualItems(), isActualFilled);
    });
  });
  area.querySelectorAll('.sales-staff-input').forEach(inp => {
    inp.addEventListener('input', () => {
      const id = inp.dataset.id;
      const st = inp.dataset.staff;
      if (!state.entry.draft[id]) state.entry.draft[id] = { sales: { store: '', staff: {} } };
      state.entry.draft[id].sales.staff[st] = inp.value;
      updateSalesRefBar(id, state.entry.draft[id].sales.staff, state.user.store);
      updateCatBadges(area, getVisibleActualItems(), isActualFilled);
    });
  });
  area.querySelectorAll('.act-num-input').forEach(inp => {
    inp.addEventListener('input', () => {
      state.entry.draft[inp.dataset.id] = { num: inp.value };
      updateCatBadges(area, getVisibleActualItems(), isActualFilled);
    });
  });
  area.querySelectorAll('.act-text-input').forEach(inp => {
    inp.addEventListener('input', () => {
      state.entry.draft[inp.dataset.id] = { text: inp.value };
      updateCatBadges(area, getVisibleActualItems(), isActualFilled);
    });
  });
  area.querySelectorAll('.split-input').forEach(inp => {
    inp.addEventListener('input', () => {
      const id = inp.dataset.id;
      const seg = inp.dataset.seg;
      if (!state.entry.draft[id]) state.entry.draft[id] = { split: {} };
      state.entry.draft[id].split[seg] = inp.value;
      updateSplitSumBar(id, state.entry.draft[id].split);
      updateCatBadges(area, getVisibleActualItems(), isActualFilled);
    });
  });
}

function updateSplitSumBar(id, obj) {
  const bar = document.getElementById('sumbar-' + id);
  if (!bar) return;
  const is12 = state.master.genderSegments.some(k => Object.prototype.hasOwnProperty.call(obj, k)) || id.includes('visit_gender');
  if (is12) {
    const segs = state.master.genderSegments;
    const mSum = segs.slice(0, 6).reduce((a, k) => a + (Number(obj[k]) || 0), 0);
    const fSum = segs.slice(6, 12).reduce((a, k) => a + (Number(obj[k]) || 0), 0);
    bar.innerHTML = `<span>男性計: ${mSum.toLocaleString()}人</span><span>女性計: ${fSum.toLocaleString()}人</span><span>総合計: ${(mSum + fSum).toLocaleString()}人</span>`;
  } else {
    const total = state.master.customerSegments.reduce((a, k) => a + (Number(obj[k]) || 0), 0);
    bar.innerHTML = `<span>合計: ${total.toLocaleString()}円</span>`;
  }
}

// ==============================================================================
// 目標ドラフト初期化＆フォーム描画
// ==============================================================================
function getVisibleTargetItems() {
  const { periodType } = state.entry;
  const isWeb = state.user.store === '🟪ウェブ';
  return state.master.targetMaster.filter(m => {
    if (isWeb && !m.web_target) return false;
    return periodType === 'week' ? m.in_week : m.in_month;
  });
}

function initTargetDraft(values) {
  const weekDates = state.entry.periodType === 'week' ? getWeekDates(state.entry.periodKey) : [];
  getVisibleTargetItems().forEach(m => {
    const v = values[m.target_id] || {};
    let parsed = null;
    try { parsed = v.detail_json ? JSON.parse(v.detail_json) : null; } catch (e) {}

    if (m.target_id === 't_sales_total') {
      const storeVal = (parsed && parsed.store !== undefined) ? parsed.store : (v.total_number ?? '');
      const staffObj = (parsed && parsed.staff && typeof parsed.staff === 'object') ? parsed.staff : {};
      state.entry.draft[m.target_id] = { sales: { store: storeVal, staff: staffObj } };
    } else if (m.ui_type === 'simple_number' || m.ui_type === 'simple_percent') {
      state.entry.draft[m.target_id] = { num: v.total_number ?? '' };
    } else if (m.ui_type === 'simple_text') {
      state.entry.draft[m.target_id] = { text: v.memo || '' };
    } else if (m.ui_type === 'narukatsu_target') {
      state.entry.draft[m.target_id] = {
        weekday: parsed && parsed.weekday !== undefined ? parsed.weekday : '',
        weekend: parsed && parsed.weekend !== undefined ? parsed.weekend : ''
      };
    } else if (m.ui_type === 'split_12' || m.ui_type === 'split_6') {
      state.entry.draft[m.target_id] = { split: parsed || {} };
    } else if (m.ui_type === 'item_metric_list' || m.ui_type === 'item_dual_metric_list' || m.ui_type === 'delivery_amount') {
      state.entry.draft[m.target_id] = { rows: (parsed && Array.isArray(parsed.rows)) ? parsed.rows : [] };
    } else if (m.ui_type === 'daily_schedule') {
      state.entry.draft[m.target_id] = { days: (parsed && parsed.days) ? parsed.days : {} };
      if (weekDates.length) state.entry.activeDays[m.target_id] = weekDates[0].ymd;
    } else if (m.ui_type === 'customer_amount' || m.ui_type === 'customer_plan') {
      if (state.entry.periodType === 'week') {
        state.entry.draft[m.target_id] = { days: (parsed && parsed.days) ? parsed.days : {} };
        if (weekDates.length) state.entry.activeDays[m.target_id] = weekDates[0].ymd;
      } else {
        state.entry.draft[m.target_id] = { rows: (parsed && Array.isArray(parsed.rows)) ? parsed.rows : [] };
      }
    }
  });
}

function isTargetFilled(m) {
  const d = state.entry.draft[m.target_id];
  if (!d) return false;
  if (d.sales) {
    const hasStore = d.sales.store !== '' && d.sales.store !== undefined && d.sales.store !== null;
    const hasStaff = Object.values(d.sales.staff || {}).some(v => v !== '' && v !== undefined && v !== null);
    return hasStore || hasStaff;
  }
  if (d.num !== undefined) return d.num !== '';
  if (d.text !== undefined) return !!d.text.trim();
  if (d.weekday !== undefined) return d.weekday !== '' || d.weekend !== '';
  if (d.split) return Object.values(d.split).some(v => v !== '' && v !== undefined);
  if (d.rows) return d.rows.length > 0;
  if (d.days) return Object.values(d.days).some(arr => Array.isArray(arr) && arr.length > 0);
  return false;
}

function renderTargetForm() {
  const items = getVisibleTargetItems();
  const area = document.getElementById('entryFormArea');
  if (items.length === 0) {
    area.innerHTML = `<div class="notice-card">この期間に記入する目標項目はありません。</div>`;
    return;
  }

  const groups = groupByCategory(items);
  area.innerHTML = groups.map((g, idx) => {
    const open = state.entry.openCats[g.cat] !== undefined ? state.entry.openCats[g.cat] : (idx < 2);
    const filled = g.items.filter(m => isTargetFilled(m)).length;
    return `
      <div class="cat-card ${open ? 'open' : ''}" data-cat="${escHtml(g.cat)}">
        <button type="button" class="cat-header">
          <span>${escHtml(g.cat)}</span>
          <span class="cat-badge ${filled > 0 ? 'has-data' : ''}">${filled} / ${g.items.length}</span>
        </button>
        <div class="cat-body">
          ${g.items.map(m => `
            <div class="field-block" id="tfield-${m.target_id}">
              <div class="field-head">
                <span class="field-title">${escHtml(m.item_name)}</span>
                <span class="scope-tag ${m.scope_staff ? 'staff' : ''}">${m.scope_staff ? 'ストア＋個人' : 'ストア'}</span>
              </div>
              <div class="target-widget" id="twidget-${m.target_id}"></div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  attachAccordionEvents(area);
  items.forEach(m => renderTargetWidget(m));
}

function renderTargetWidget(m) {
  const container = document.getElementById('twidget-' + m.target_id);
  if (!container) return;
  const d = state.entry.draft[m.target_id] || {};
  const id = m.target_id;
  const area = document.getElementById('entryFormArea');
  const onChange = () => updateCatBadges(area, getVisibleTargetItems(), isTargetFilled);

  // 売上目標（ストア＋所属スタッフ別）
  if (m.target_id === 't_sales_total') {
    container.innerHTML = renderSalesStoreStaffHtml(id, d.sales || { store: '', staff: {} }, state.user.store);
    const sInp = container.querySelector('.sales-store-input');
    if (sInp) {
      sInp.addEventListener('input', () => { d.sales.store = sInp.value; onChange(); });
    }
    container.querySelectorAll('.sales-staff-input').forEach(inp => {
      inp.addEventListener('input', () => {
        d.sales.staff[inp.dataset.staff] = inp.value;
        updateSalesRefBar(id, d.sales.staff, state.user.store);
        onChange();
      });
    });
    return;
  }

  if (m.ui_type === 'simple_number' || m.ui_type === 'simple_percent') {
    const step = m.ui_type === 'simple_percent' ? '0.1' : '1';
    const mode = m.ui_type === 'simple_percent' ? 'decimal' : 'numeric';
    container.innerHTML = `
      <div class="num-input-wrap">
        <input type="number" step="${step}" inputmode="${mode}" class="input-field" value="${escHtml(d.num)}" placeholder="目標値を入力" />
        <span class="unit-label">${escHtml(m.unit || '')}</span>
      </div>`;
    container.querySelector('input').addEventListener('input', e => { d.num = e.target.value; onChange(); });
    return;
  }

  if (m.ui_type === 'simple_text') {
    container.innerHTML = `<textarea class="input-field" placeholder="目標の実施内容を記入">${escHtml(d.text || '')}</textarea>`;
    container.querySelector('textarea').addEventListener('input', e => { d.text = e.target.value; onChange(); });
    return;
  }

  if (m.ui_type === 'narukatsu_target') {
    container.innerHTML = `
      <div class="split-grid">
        <div class="split-cell">
          <label>平日目標（火・水・木平均）</label>
          <input type="number" step="0.1" inputmode="decimal" class="input-field" data-k="weekday" value="${escHtml(d.weekday)}" placeholder="人" />
        </div>
        <div class="split-cell">
          <label>土日目標（土・日平均）</label>
          <input type="number" step="0.1" inputmode="decimal" class="input-field" data-k="weekend" value="${escHtml(d.weekend)}" placeholder="人" />
        </div>
      </div>`;
    container.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', () => { d[inp.dataset.k] = inp.value; onChange(); });
    });
    return;
  }

  if (m.ui_type === 'split_12' || m.ui_type === 'split_6') {
    container.innerHTML = m.ui_type === 'split_12'
      ? renderSplit12Html(id, d.split || {}, '人')
      : renderSplit6Html(id, d.split || {}, '円');
    container.querySelectorAll('.split-input').forEach(inp => {
      inp.addEventListener('input', () => {
        d.split[inp.dataset.seg] = inp.value;
        updateSplitSumBar(id, d.split);
        onChange();
      });
    });
    return;
  }

  if (m.ui_type === 'item_metric_list') {
    const rows = d.rows || [];
    const total = rows.reduce((a, r) => a + (Number(r.val) || 0), 0);
    container.innerHTML = `
      ${rows.map((r, i) => `
        <div class="dyn-row-card">
          <button type="button" class="btn-del-row" data-del="${i}">削除</button>
          <div class="dyn-row-grid two-col">
            <div>
              <span class="dyn-mini-label">${escHtml(m.config.nameLabel || '項目名')}</span>
              <input type="text" class="input-field" data-idx="${i}" data-f="name" value="${escHtml(r.name || '')}" />
            </div>
            <div>
              <span class="dyn-mini-label">${escHtml(m.config.valLabel || '数値')}</span>
              <input type="number" inputmode="numeric" class="input-field" data-idx="${i}" data-f="val" value="${escHtml(r.val ?? '')}" />
            </div>
          </div>
        </div>
      `).join('')}
      <button type="button" class="btn-add-row">＋ 項目を追加</button>
      <div class="auto-sum-bar"><span>合計: ${total.toLocaleString()}${escHtml(m.unit || '')}</span></div>
    `;
    container.querySelector('.btn-add-row').addEventListener('click', () => {
      rows.push({ name: '', val: '' }); renderTargetWidget(m); onChange();
    });
    container.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      rows.splice(Number(b.dataset.del), 1); renderTargetWidget(m); onChange();
    }));
    container.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => {
      rows[Number(inp.dataset.idx)][inp.dataset.f] = inp.value;
      const t = rows.reduce((a, r) => a + (Number(r.val) || 0), 0);
      container.querySelector('.auto-sum-bar').innerHTML = `<span>合計: ${t.toLocaleString()}${escHtml(m.unit || '')}</span>`;
      onChange();
    }));
    return;
  }

  if (m.ui_type === 'item_dual_metric_list') {
    const rows = d.rows || [];
    const sum1 = rows.reduce((a, r) => a + (Number(r.val1) || 0), 0);
    const sum2 = rows.reduce((a, r) => a + (Number(r.val2) || 0), 0);
    container.innerHTML = `
      ${rows.map((r, i) => `
        <div class="dyn-row-card">
          <button type="button" class="btn-del-row" data-del="${i}">削除</button>
          <div class="dyn-row-grid">
            <div>
              <span class="dyn-mini-label">${escHtml(m.config.nameLabel || '名称')}</span>
              <input type="text" class="input-field" data-idx="${i}" data-f="name" value="${escHtml(r.name || '')}" />
            </div>
          </div>
          <div class="dyn-row-grid two-col" style="margin-top:6px;">
            <div>
              <span class="dyn-mini-label">${escHtml(m.config.val1Label || '点数')}</span>
              <input type="number" inputmode="numeric" class="input-field" data-idx="${i}" data-f="val1" value="${escHtml(r.val1 ?? '')}" />
            </div>
            <div>
              <span class="dyn-mini-label">${escHtml(m.config.val2Label || '金額(円)')}</span>
              <input type="number" inputmode="numeric" class="input-field" data-idx="${i}" data-f="val2" value="${escHtml(r.val2 ?? '')}" />
            </div>
          </div>
        </div>
      `).join('')}
      <button type="button" class="btn-add-row">＋ 追加する</button>
      <div class="auto-sum-bar">
        <span>合計点数: ${sum1.toLocaleString()}点</span>
        <span>合計金額: ¥${sum2.toLocaleString()}</span>
      </div>
    `;
    container.querySelector('.btn-add-row').addEventListener('click', () => {
      rows.push({ name: '', val1: '', val2: '' }); renderTargetWidget(m); onChange();
    });
    container.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      rows.splice(Number(b.dataset.del), 1); renderTargetWidget(m); onChange();
    }));
    container.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => {
      rows[Number(inp.dataset.idx)][inp.dataset.f] = inp.value;
      const s1 = rows.reduce((a, r) => a + (Number(r.val1) || 0), 0);
      const s2 = rows.reduce((a, r) => a + (Number(r.val2) || 0), 0);
      container.querySelector('.auto-sum-bar').innerHTML = `<span>合計点数: ${s1.toLocaleString()}点</span><span>合計金額: ¥${s2.toLocaleString()}</span>`;
      onChange();
    }));
    return;
  }

  if (m.ui_type === 'delivery_amount') {
    const rows = d.rows || [];
    const total = rows.reduce((a, r) => a + (Number(r.amount) || 0), 0);
    container.innerHTML = `
      ${rows.map((r, i) => `
        <div class="dyn-row-card">
          <button type="button" class="btn-del-row" data-del="${i}">削除</button>
          <div class="dyn-row-grid two-col">
            <div>
              <span class="dyn-mini-label">誰に（お客様名）</span>
              <input type="text" class="input-field" data-idx="${i}" data-f="who" value="${escHtml(r.who || '')}" />
            </div>
            <div>
              <span class="dyn-mini-label">納品金額(円)</span>
              <input type="number" inputmode="numeric" class="input-field" data-idx="${i}" data-f="amount" value="${escHtml(r.amount ?? '')}" />
            </div>
          </div>
          <div style="margin-top:6px;">
            <span class="dyn-mini-label">何を</span>
            <input type="text" class="input-field" data-idx="${i}" data-f="what" value="${escHtml(r.what || '')}" />
          </div>
        </div>
      `).join('')}
      <button type="button" class="btn-add-row">＋ 納車納品を追加（「誰に」ごと）</button>
      <div class="auto-sum-bar"><span>累計納品金額（自動算出）: ¥${total.toLocaleString()}</span></div>
    `;
    container.querySelector('.btn-add-row').addEventListener('click', () => {
      rows.push({ who: '', what: '', amount: '' }); renderTargetWidget(m); onChange();
    });
    container.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      rows.splice(Number(b.dataset.del), 1); renderTargetWidget(m); onChange();
    }));
    container.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => {
      rows[Number(inp.dataset.idx)][inp.dataset.f] = inp.value;
      const t = rows.reduce((a, r) => a + (Number(r.amount) || 0), 0);
      container.querySelector('.auto-sum-bar').innerHTML = `<span>累計納品金額（自動算出）: ¥${t.toLocaleString()}</span>`;
      onChange();
    }));
    return;
  }

  if ((m.ui_type === 'customer_amount' || m.ui_type === 'customer_plan') && state.entry.periodType === 'month') {
    const fields = m.config.monthFields || ['staff', 'who', 'what', 'why'];
    const hasAmt = m.ui_type === 'customer_amount';
    const rows = d.rows || [];
    const total = hasAmt ? rows.reduce((a, r) => a + (Number(r.amount) || 0), 0) : 0;

    container.innerHTML = `
      ${rows.map((r, i) => renderDynamicEntryCardHtml(r, i, fields)).join('')}
      <button type="button" class="btn-add-row">＋ 対象者を追加（「誰に」ごと）</button>
      ${hasAmt ? `<div class="auto-sum-bar"><span>月累計金額（自動算出）: ¥${total.toLocaleString()}</span></div>` : ''}
    `;
    container.querySelector('.btn-add-row').addEventListener('click', () => {
      rows.push({ staff: state.user.staff }); renderTargetWidget(m); onChange();
    });
    container.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      rows.splice(Number(b.dataset.del), 1); renderTargetWidget(m); onChange();
    }));
    container.querySelectorAll('input, select').forEach(inp => inp.addEventListener('input', () => {
      rows[Number(inp.dataset.idx)][inp.dataset.f] = inp.value;
      if (hasAmt) {
        const t = rows.reduce((a, r) => a + (Number(r.amount) || 0), 0);
        container.querySelector('.auto-sum-bar').innerHTML = `<span>月累計金額（自動算出）: ¥${t.toLocaleString()}</span>`;
      }
      onChange();
    }));
    return;
  }

  const weekDates = getWeekDates(state.entry.periodKey);
  const activeYmd = state.entry.activeDays[id] || weekDates[0].ymd;
  const daysObj = d.days || {};
  const list = daysObj[activeYmd] || [];
  const fields = (m.ui_type === 'daily_schedule')
    ? (m.config.fields || ['what'])
    : (m.config.weekFields || ['time', 'staff', 'who', 'what', 'why', 'how']);
  const hasAmt = m.ui_type === 'customer_amount';

  const calcWeekTotal = () => {
    let sum = 0;
    Object.values(daysObj).forEach(arr => (arr || []).forEach(r => sum += (Number(r.amount) || 0)));
    return sum;
  };

  container.innerHTML = `
    <div class="day-pills">
      ${weekDates.map(wd => {
        const cnt = (daysObj[wd.ymd] || []).length;
        return `
          <button type="button" class="day-pill ${wd.isHoliday ? 'holiday' : ''} ${wd.ymd === activeYmd ? 'active' : ''}" data-day="${wd.ymd}">
            ${wd.md}<br>(${wd.dowLabel})${wd.isHoliday ? '休' : ''}
            <span class="cnt-dot">${cnt > 0 ? cnt + '件' : '・'}</span>
          </button>`;
      }).join('')}
    </div>
    ${list.map((r, i) => renderDynamicEntryCardHtml(r, i, fields)).join('')}
    <button type="button" class="btn-add-row">＋ ${activeYmd.slice(5).replace('-', '/')} の予定を追加</button>
    ${hasAmt ? `<div class="auto-sum-bar"><span>週累計金額（自動算出）: ¥${calcWeekTotal().toLocaleString()}</span></div>` : ''}
  `;

  container.querySelectorAll('.day-pill').forEach(b => b.addEventListener('click', () => {
    state.entry.activeDays[id] = b.dataset.day;
    renderTargetWidget(m);
  }));
  container.querySelector('.btn-add-row').addEventListener('click', () => {
    if (!daysObj[activeYmd]) daysObj[activeYmd] = [];
    daysObj[activeYmd].push({ staff: state.user.staff });
    renderTargetWidget(m);
    onChange();
  });
  container.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
    daysObj[activeYmd].splice(Number(b.dataset.del), 1);
    renderTargetWidget(m);
    onChange();
  }));
  container.querySelectorAll('input, select').forEach(inp => inp.addEventListener('input', () => {
    daysObj[activeYmd][Number(inp.dataset.idx)][inp.dataset.f] = inp.value;
    if (hasAmt) {
      container.querySelector('.auto-sum-bar').innerHTML = `<span>週累計金額（自動算出）: ¥${calcWeekTotal().toLocaleString()}</span>`;
    }
    onChange();
  }));
}

function renderDynamicEntryCardHtml(row, idx, fields) {
  const staffOpts = state.master.staffList.map(s =>
    `<option value="${escHtml(s)}" ${row.staff === s ? 'selected' : ''}>${escHtml(s)}</option>`
  ).join('');
  return `
    <div class="dyn-row-card">
      <button type="button" class="btn-del-row" data-del="${idx}">削除</button>
      <div class="dyn-row-grid two-col">
        ${fields.map(f => {
          const lbl = FIELD_LABELS[f] || f;
          if (f === 'staff') {
            return `<div><span class="dyn-mini-label">${lbl}</span>
              <select class="input-field" data-idx="${idx}" data-f="staff"><option value="">選択</option>${staffOpts}</select></div>`;
          }
          if (f === 'time') {
            return `<div><span class="dyn-mini-label">${lbl}</span>
              <input type="time" class="input-field" data-idx="${idx}" data-f="time" value="${escHtml(row.time || '')}" /></div>`;
          }
          if (f === 'amount') {
            return `<div><span class="dyn-mini-label">${lbl}</span>
              <input type="number" inputmode="numeric" class="input-field" data-idx="${idx}" data-f="amount" value="${escHtml(row.amount ?? '')}" placeholder="0" /></div>`;
          }
          return `<div><span class="dyn-mini-label">${lbl}</span>
            <input type="text" class="input-field" data-idx="${idx}" data-f="${f}" value="${escHtml(row[f] || '')}" /></div>`;
        }).join('')}
      </div>
    </div>
  `;
}

// ==============================================================================
// 保存処理
// ==============================================================================
async function saveCurrentEntry() {
  const { mode, periodType, periodKey, draft } = state.entry;
  showLoading('スプレッドシートへ保存中...');
  try {
    if (mode === 'actual') {
      const items = getVisibleActualItems().map(m => {
        const d = draft[m.item_id] || {};
        if (m.item_id === 'sales_total' && d.sales) {
          const storeVal = d.sales.store ?? '';
          const staffObj = d.sales.staff || {};
          const hasAny = (storeVal !== '') || Object.values(staffObj).some(v => v !== '' && v !== undefined && v !== null);
          return {
            item_id: m.item_id,
            num_value: storeVal,
            detail_value: hasAny ? JSON.stringify({ store: storeVal, staff: staffObj }) : ''
          };
        }
        if (m.input_type === 'split_12' || m.input_type === 'split_6') {
          const total = Object.values(d.split || {}).reduce((a, v) => a + (Number(v) || 0), 0);
          const hasAny = Object.values(d.split || {}).some(v => v !== '' && v !== undefined);
          return { item_id: m.item_id, num_value: hasAny ? total : '', detail_value: hasAny ? JSON.stringify(d.split) : '' };
        }
        if (m.input_type === 'number' || m.input_type === 'percent' || m.input_type === 'narukatsu') {
          return { item_id: m.item_id, num_value: d.num ?? '', detail_value: '' };
        }
        return { item_id: m.item_id, num_value: '', detail_value: d.text || '' };
      });
      const res = await apiCall({
        action: 'saveActuals', periodType, periodKey,
        store: state.user.store, staff: state.user.staff, items
      });
      showToast(`実績を保存しました（${res.savedCount}項目）`, 'success');
    } else {
      const items = getVisibleTargetItems().map(m => {
        const d = draft[m.target_id] || {};
        let n1 = '', n2 = '', detail_json = '', memo = '';
        if (m.target_id === 't_sales_total' && d.sales) {
          const storeVal = d.sales.store ?? '';
          const staffObj = d.sales.staff || {};
          const hasAny = (storeVal !== '') || Object.values(staffObj).some(v => v !== '' && v !== undefined && v !== null);
          n1 = storeVal;
          detail_json = hasAny ? JSON.stringify({ store: storeVal, staff: staffObj }) : '';
        } else if (m.ui_type === 'simple_number' || m.ui_type === 'simple_percent') {
          n1 = d.num ?? '';
        } else if (m.ui_type === 'simple_text') {
          memo = d.text || '';
        } else if (m.ui_type === 'narukatsu_target') {
          if (d.weekday !== '' || d.weekend !== '') {
            detail_json = JSON.stringify({ weekday: d.weekday, weekend: d.weekend });
          }
        } else if (m.ui_type === 'split_12' || m.ui_type === 'split_6') {
          const hasAny = Object.values(d.split || {}).some(v => v !== '' && v !== undefined);
          if (hasAny) {
            n1 = Object.values(d.split).reduce((a, v) => a + (Number(v) || 0), 0);
            detail_json = JSON.stringify(d.split);
          }
        } else if (m.ui_type === 'item_metric_list') {
          if ((d.rows || []).length) {
            n1 = d.rows.reduce((a, r) => a + (Number(r.val) || 0), 0);
            detail_json = JSON.stringify({ rows: d.rows });
          }
        } else if (m.ui_type === 'item_dual_metric_list') {
          if ((d.rows || []).length) {
            n1 = d.rows.reduce((a, r) => a + (Number(r.val1) || 0), 0);
            n2 = d.rows.reduce((a, r) => a + (Number(r.val2) || 0), 0);
            detail_json = JSON.stringify({ rows: d.rows });
          }
        } else if (m.ui_type === 'delivery_amount') {
          if ((d.rows || []).length) {
            n1 = d.rows.reduce((a, r) => a + (Number(r.amount) || 0), 0);
            detail_json = JSON.stringify({ rows: d.rows });
          }
        } else if (m.ui_type === 'daily_schedule') {
          const hasAny = Object.values(d.days || {}).some(a => a && a.length);
          if (hasAny) detail_json = JSON.stringify({ days: d.days });
        } else if (m.ui_type === 'customer_amount' || m.ui_type === 'customer_plan') {
          if (periodType === 'week') {
            const hasAny = Object.values(d.days || {}).some(a => a && a.length);
            if (hasAny) {
              if (m.ui_type === 'customer_amount') {
                let s = 0;
                Object.values(d.days).forEach(arr => (arr || []).forEach(r => s += (Number(r.amount) || 0)));
                n1 = s;
              }
              detail_json = JSON.stringify({ days: d.days });
            }
          } else {
            if ((d.rows || []).length) {
              if (m.ui_type === 'customer_amount') {
                n1 = d.rows.reduce((a, r) => a + (Number(r.amount) || 0), 0);
              }
              detail_json = JSON.stringify({ rows: d.rows });
            }
          }
        }
        return { target_id: m.target_id, total_number: n1, total_number_2: n2, detail_json, memo };
      });
      const res = await apiCall({
        action: 'saveTargets', periodType, periodKey,
        store: state.user.store, staff: state.user.staff, items
      });
      showToast(`目標を保存しました（${res.savedCount}項目）`, 'success');
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

// ==============================================================================
// タブ2：ストア別集計（日・週・月）
// ==============================================================================
async function loadSummaryData() {
  const { periodType, periodKey, viewStore } = state.summary;
  document.querySelectorAll('[data-sum-period]').forEach(b => b.classList.toggle('active', b.dataset.sumPeriod === periodType));

  const storeBar = document.getElementById('summaryStoreBar');
  const accessNotice = document.getElementById('sumAccessNotice');
  if (periodType === 'day') {
    storeBar.classList.add('hidden');
    accessNotice.textContent = `日集計はログイン本人（${state.user.store} / ${state.user.staff}）のデータのみ表示されます。`;
    accessNotice.classList.remove('hidden');
  } else {
    storeBar.classList.remove('hidden');
    accessNotice.classList.add('hidden');
    storeBar.innerHTML = state.master.summaryStores.map(st =>
      `<button type="button" class="store-pill ${st === viewStore ? 'active' : ''}" data-vs="${escHtml(st)}">${escHtml(st)}</button>`
    ).join('');
    storeBar.querySelectorAll('.store-pill').forEach(b => b.addEventListener('click', () => {
      state.summary.viewStore = b.dataset.vs;
      loadSummaryData();
    }));
  }

  const disp = formatPeriodDisplay(periodType, periodKey);
  document.getElementById('sumPeriodLabel').textContent = disp.main;
  document.getElementById('sumPeriodSub').textContent = `${viewStore} の${periodType === 'day' ? '日次' : periodType === 'week' ? '週次' : '月次'}集計`;

  showLoading('集計データを取得中...');
  try {
    const data = await apiCall({
      action: 'getSummary',
      periodType, periodKey,
      loginStore: state.user.store,
      loginStaff: state.user.staff,
      viewStore
    });
    renderSummaryContent(data);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderSummaryContent(data) {
  const wrap = document.getElementById('summaryContent');
  if (!data.items || data.items.length === 0) {
    wrap.innerHTML = `<div class="notice-card">表示する集計項目がありません。</div>`;
    return;
  }

  const groups = groupByCategory(data.items);
  wrap.innerHTML = groups.map(g => `
    <div class="cat-card open">
      <button type="button" class="cat-header"><span>${escHtml(g.cat)}</span><span class="cat-badge">${g.items.length}項目</span></button>
      <div class="cat-body">
        ${g.items.map(it => renderSummaryItemHtml(it, data.periodType)).join('')}
      </div>
    </div>
  `).join('');

  attachAccordionEvents(wrap);
}

function renderSummaryItemHtml(it, periodType) {
  if (it.input_type === 'narukatsu') {
    const n = it.narukatsuData || {};
    if (periodType === 'day') {
      return `
        <div class="field-block">
          <div class="kpi-top"><span class="kpi-name">${escHtml(it.item_name)}</span><span class="kpi-val">${formatNum(it.value, '人')}</span></div>
        </div>`;
    }
    const maxV = Math.max(1, ...(n.series || []).map(s => s.value || 0));
    const seriesHtml = (periodType === 'week' && n.series && n.series.length) ? `
      <div class="naru-series">
        ${n.series.map(s => {
          const h = s.value !== null ? Math.max(8, Math.round((s.value / maxV) * 56)) : 4;
          return `
            <div class="naru-bar-col">
              <div class="naru-bar-val">${s.value !== null ? s.value : '—'}</div>
              <div class="naru-bar ${s.isWeekend ? 'wknd' : ''}" style="height:${h}px;opacity:${s.value !== null ? 1 : 0.2}"></div>
              <div class="naru-bar-lbl">${s.date.slice(5).replace('-','/')}(${s.dowLabel})</div>
            </div>`;
        }).join('')}
      </div>` : '';

    return `
      <div class="field-block">
        <div class="kpi-name">${escHtml(it.item_name)}</div>
        <div class="naru-grid">
          <div class="naru-box">
            <div class="lbl">平日平均（火水木 / ${n.weekdayDays || 0}日）</div>
            <div class="val">${n.weekdayAvg !== null && n.weekdayAvg !== undefined ? n.weekdayAvg + '人' : '—'}</div>
            <div class="hint-text">目標: ${n.weekdayTarget !== null && n.weekdayTarget !== undefined ? n.weekdayTarget + '人' : '未設定'}</div>
          </div>
          <div class="naru-box">
            <div class="lbl">土日平均（土日 / ${n.weekendDays || 0}日）</div>
            <div class="val">${n.weekendAvg !== null && n.weekendAvg !== undefined ? n.weekendAvg + '人' : '—'}</div>
            <div class="hint-text">目標: ${n.weekendTarget !== null && n.weekendTarget !== undefined ? n.weekendTarget + '人' : '未設定'}</div>
          </div>
        </div>
        ${seriesHtml}
      </div>`;
  }

  if (it.input_type === 'split_12' || it.input_type === 'split_6') {
    const segs = (it.splitData && it.splitData.segments) || [];
    const pct = (it.target && it.value !== null) ? Math.round((it.value / it.target) * 100) : null;
    return `
      <div class="field-block">
        <div class="kpi-top">
          <span class="kpi-name">${escHtml(it.item_name)}</span>
          <span class="kpi-val">${formatNum(it.value, it.unit)}</span>
        </div>
        ${it.target !== null ? `<div class="kpi-target-line"><span>目標: ${formatNum(it.target, it.unit)}</span><span>${pct !== null ? pct + '%' : ''}</span></div>` : ''}
        <div class="staff-mini-list">
          ${segs.map(s => `
            <div class="staff-mini-row">
              <span>${escHtml(s.name)}</span>
              <strong>${formatNum(s.actual, it.unit)}${s.target !== null ? ` <span class="hint-text">/ 目標 ${formatNum(s.target, it.unit)}</span>` : ''}</strong>
            </div>
          `).join('')}
        </div>
      </div>`;
  }

  if (it.input_type === 'number' || it.input_type === 'percent') {
    const pct = (it.target && it.target > 0 && it.value !== null) ? Math.round((it.value / it.target) * 100) : null;
    const barCls = pct === null ? '' : (pct >= 100 ? 'ok' : pct < 70 ? 'warn' : '');
    const titleLabel = it.item_id === 'sales_total' ? '売上（ストア全体）' : it.item_name;
    const staffHtml = (it.staffBreakdown && it.staffBreakdown.length > 0) ? `
      <div class="staff-mini-list">
        ${it.staffBreakdown.map(sb => {
          const spct = (sb.target && sb.target > 0 && sb.actual !== null) ? Math.round((sb.actual / sb.target) * 100) : null;
          return `
            <div class="staff-mini-row">
              <span>${escHtml(sb.staff)}</span>
              <strong>
                ${formatNum(sb.actual, it.unit)}
                ${sb.target !== null ? ` <span class="hint-text">/ 目標 ${formatNum(sb.target, it.unit)}</span>` : ''}
                ${spct !== null ? ` <span class="cell-pct ${spct >= 100 ? 'ok' : ''}">${spct}%</span>` : ''}
              </strong>
            </div>`;
        }).join('')}
      </div>` : '';
    const histHtml = (it.entries && it.entries.length > 0) ? `
      <div class="entry-log-list">
        ${it.entries.map(e => `<div class="entry-log-item"><div class="entry-log-meta">${escHtml(e.date)} / ${escHtml(e.staff)}</div><div class="entry-log-text">${escHtml(e.text)}</div></div>`).join('')}
      </div>` : '';

    return `
      <div class="field-block">
        <div class="kpi-top">
          <span class="kpi-name">${escHtml(titleLabel)}</span>
          <span class="kpi-val">${formatNum(it.value, it.unit)}</span>
        </div>
        ${it.target !== null ? `
          <div class="kpi-target-line">
            <span>目標: ${formatNum(it.target, it.unit)}</span>
            <strong>${pct !== null ? `達成率 ${pct}%` : ''}</strong>
          </div>
          <div class="progress-track"><div class="progress-fill ${barCls}" style="width:${Math.min(100, pct || 0)}%"></div></div>
        ` : ''}
        ${staffHtml}
        ${histHtml}
      </div>`;
  }

  const entries = it.entries || [];
  return `
    <div class="field-block">
      <div class="kpi-top">
        <span class="kpi-name">${escHtml(it.item_name)}</span>
        <span class="scope-tag">${entries.length}件</span>
      </div>
      ${entries.length === 0
        ? `<p class="hint-text">記入なし</p>`
        : `<div class="entry-log-list">
            ${entries.map(e => `
              <div class="entry-log-item">
                <div class="entry-log-meta">${escHtml(e.date)} ${e.staff ? `・ ${escHtml(e.staff)}` : ''}</div>
                <div class="entry-log-text">${escHtml(e.text)}</div>
              </div>`).join('')}
           </div>`}
    </div>`;
}

// ==============================================================================
// タブ3：ストア比較（週・月のみ／数値のみ）
// ==============================================================================
async function loadCompareData() {
  const { periodType, periodKey } = state.compare;
  document.querySelectorAll('[data-cmp-period]').forEach(b => b.classList.toggle('active', b.dataset.cmpPeriod === periodType));
  const disp = formatPeriodDisplay(periodType, periodKey);
  document.getElementById('cmpPeriodLabel').textContent = disp.main;
  document.getElementById('cmpPeriodSub').textContent = disp.sub;

  showLoading('ストア比較を集計中...');
  try {
    const data = await apiCall({ action: 'getCompare', periodType, periodKey });
    renderCompareTable(data);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderCompareTable(data) {
  const wrap = document.getElementById('compareContent');
  if (!data.rows || data.rows.length === 0) {
    wrap.innerHTML = `<div class="notice-card">比較する数値項目がありません。</div>`;
    return;
  }

  wrap.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>項目</th>
          ${data.stores.map(st => `<th>${escHtml(st)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${data.rows.map(r => `
          <tr>
            <td><span class="kpi-cat">${escHtml(r.category)}</span><br><strong>${escHtml(r.item_name)}</strong></td>
            ${data.stores.map(st => {
              const cell = r.stores[st] || {};
              if (cell.na) return `<td style="color:#cbd5e1;text-align:center;">—</td>`;
              if (r.input_type === 'narukatsu') {
                const n = cell.narukatsu || {};
                const wd = (n.weekdayAvg !== null && n.weekdayAvg !== undefined) ? `${n.weekdayAvg}人` : '—';
                const we = (n.weekendAvg !== null && n.weekendAvg !== undefined) ? `${n.weekendAvg}人` : '—';
                return `<td>平:${wd}<span class="cell-sub">土:${we}</span></td>`;
              }
              const pct = (cell.target && cell.target > 0 && cell.actual !== null)
                ? Math.round((cell.actual / cell.target) * 100) : null;
              return `<td>
                <strong>${formatNum(cell.actual, r.unit)}</strong>
                ${cell.target !== null && cell.target !== undefined ? `<span class="cell-sub">目:${formatNum(cell.target, r.unit)}</span>` : ''}
                ${pct !== null ? `<span class="cell-pct ${pct >= 100 ? 'ok' : ''}">${pct}%</span>` : ''}
              </td>`;
            }).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// ==============================================================================
// タブ4：年間レビュー
// ==============================================================================
async function loadYearlyData() {
  document.getElementById('yearLabel').textContent = `${state.yearly.year}年`;
  const storeBar = document.getElementById('yearlyStoreBar');
  storeBar.innerHTML = state.master.compareStores.map(st =>
    `<button type="button" class="store-pill ${st === state.yearly.viewStore ? 'active' : ''}" data-ys="${escHtml(st)}">${escHtml(st)}</button>`
  ).join('');
  storeBar.querySelectorAll('.store-pill').forEach(b => b.addEventListener('click', () => {
    state.yearly.viewStore = b.dataset.ys;
    loadYearlyData();
  }));

  showLoading(`${state.yearly.year}年のデータを集計中...`);
  try {
    const data = await apiCall({
      action: 'getYearly',
      year: state.yearly.year,
      viewStore: state.yearly.viewStore
    });
    renderYearlyTable(data);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderYearlyTable(data) {
  const wrap = document.getElementById('yearlyContent');
  const canJump = state.master.summaryStores.includes(data.store);

  wrap.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>項目</th>
          ${data.months.map(mo => `
            <th>${canJump
              ? `<button type="button" class="month-jump-btn" data-ym="${mo.yearMonth}">${mo.monthLabel}</button>`
              : mo.monthLabel}
            </th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${data.items.map(it => `
          <tr>
            <td><span class="kpi-cat">${escHtml(it.category)}</span><br><strong>${escHtml(it.item_name)}</strong></td>
            ${data.months.map(mo => {
              const v = mo.values[it.item_id] || {};
              if (it.input_type === 'narukatsu') {
                const n = v.narukatsu || {};
                const wd = (n.weekdayAvg !== null && n.weekdayAvg !== undefined) ? `${n.weekdayAvg}` : '—';
                const we = (n.weekendAvg !== null && n.weekendAvg !== undefined) ? `${n.weekendAvg}` : '—';
                return `<td>平:${wd}<span class="cell-sub">土:${we}</span></td>`;
              }
              return `<td>
                <strong>${formatNum(v.actual, it.unit)}</strong>
                ${v.target !== null && v.target !== undefined ? `<span class="cell-sub">目:${formatNum(v.target, it.unit)}</span>` : ''}
              </td>`;
            }).join('')}
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  wrap.querySelectorAll('.month-jump-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.summary.periodType = 'month';
      state.summary.periodKey = btn.dataset.ym;
      state.summary.viewStore = data.store;
      switchTab('summary');
    });
  });
}

// ==============================================================================
// 共通ヘルパー
// ==============================================================================
function groupByCategory(items) {
  const map = new Map();
  items.forEach(it => {
    if (!map.has(it.category)) map.set(it.category, []);
    map.get(it.category).push(it);
  });
  return Array.from(map.entries()).map(([cat, list]) => ({ cat, items: list }));
}

function attachAccordionEvents(root) {
  root.querySelectorAll('.cat-header').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.cat-card');
      card.classList.toggle('open');
      if (card.dataset.cat) state.entry.openCats[card.dataset.cat] = card.classList.contains('open');
    });
  });
}

function updateCatBadges(root, items, checkFn) {
  const groups = groupByCategory(items);
  groups.forEach(g => {
    const card = root.querySelector(`.cat-card[data-cat="${CSS.escape(g.cat)}"]`);
    if (!card) return;
    const filled = g.items.filter(checkFn).length;
    const badge = card.querySelector('.cat-badge');
    badge.textContent = `${filled} / ${g.items.length}`;
    badge.classList.toggle('has-data', filled > 0);
  });
}

// ==============================================================================
// 安全な起動（DOM準備済みでも確実に初期化）
// ==============================================================================
function bootApp() {
  initLoginUI();
  bindAppEvents();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootApp);
} else {
  bootApp();
}
