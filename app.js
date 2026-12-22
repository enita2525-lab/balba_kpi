/**
 * バルバワークス 業務数値管理システム v2 — フロントエンド (app.js)
 *
 * 【最初に設定する場所】
 * 下の DEFAULT_GAS_API_URL に、Google Apps Script をウェブアプリとしてデプロイした際の
 * URL（末尾が /exec のもの）を貼り付けて GitHub Pages にアップロードしてください。
 */
const DEFAULT_GAS_API_URL = 'https://script.google.com/macros/s/AKfycbzGFcJhz9hITWV5xUx4dJ7j9zXgTf-eX_AwR3MDxjmaeZUMnpjm8uM083epM4Rc0IBtFQ/exec';

const STORAGE_KEYS = {
  API_URL: 'balba_kpi_v2_api_url',
  SESSION: 'balba_kpi_v2_session'
};

const DEFAULT_STORE_STAFF = {
  '🟦フクイ': ['三好', '黒川', '寺本'],
  '🟧イシカワ': ['和郎', '橋本', '智子'],
  '🟨タカオカ': ['正一', 'みどり'],
  '🟪ウェブ': ['谷江'],
  '◼️本社': ['BOSS', '谷江']
};

const DEFAULT_ALL_STAFFS = ['黒川', '三好', '寺本', '橋本', '和郎', '智子', '正一', 'みどり', '谷江', 'BOSS'];

const DEFAULT_NARUKATSU_AREAS = {
  '🟦フクイ': ['フクイ', 'サカイ', 'オクエツ', 'エチゼン', 'ツルガ', 'ナガハマ'],
  '🟧イシカワ': ['カナザワ', 'ハクサン'],
  '🟨タカオカ': ['タカオカ', 'ナント', 'トヤマ']
};

const ROW_SCHEMAS = {
  rows_staff_customer_amount: {
    addLabel: '＋ 明細を追加',
    sumField: 'amount',
    sumUnit: '円',
    linkedAutoId: {
      mono_kobetsu_content: 'mono_kobetsu_amount',
      delivery_content: 'delivery_amount'
    },
    fields: [
      { key: 'staff', label: 'スタッフ名', type: 'staff' },
      { key: 'customer', label: '顧客名', type: 'text', placeholder: '例：山田様' },
      { key: 'what', label: '何を', type: 'text', placeholder: '商品・車種・内容', wide: true },
      { key: 'amount', label: '金額（円）', type: 'number', placeholder: '0' },
      { key: 'result', label: '結果', type: 'text', placeholder: '成約 / 検討中 / 納車完了など', wide: true }
    ]
  },
  rows_staff_customer: {
    addLabel: '＋ 明細を追加',
    fields: [
      { key: 'staff', label: 'スタッフ名', type: 'staff' },
      { key: 'customer', label: '顧客名', type: 'text', placeholder: '例：佐藤様' },
      { key: 'what', label: '何を', type: 'text', placeholder: '提案・連絡内容', wide: true },
      { key: 'result', label: '結果', type: 'text', placeholder: '反応・次回アクション', wide: true }
    ]
  },
  rows_sns: {
    addLabel: '＋ SNS投稿を追加',
    sumField: 'minutes',
    sumUnit: '分',
    fields: [
      { key: 'staff', label: 'スタッフ名', type: 'staff' },
      { key: 'title', label: 'タイトル', type: 'text', placeholder: '投稿・リール・記事タイトル', wide: true },
      { key: 'minutes', label: 'かかった時間（分）', type: 'number', placeholder: '例：30' }
    ]
  },
  rows_prep: {
    addLabel: '＋ 実施内容を追加',
    fields: [
      { key: 'staff', label: 'スタッフ名', type: 'staff' },
      { key: 'what', label: '何を', type: 'text', placeholder: '準備・整備・POP作成など', wide: true },
      { key: 'result', label: '結果', type: 'text', placeholder: '完了 / 進捗状況など', wide: true }
    ]
  },
  rows_workshop: {
    addLabel: '＋ 工房作業を追加',
    sumField: 'actualMin',
    sumTargetField: 'targetMin',
    sumUnit: '分',
    fields: [
      { key: 'owner', label: '誰の', type: 'text', placeholder: '顧客名 / 在庫車' },
      { key: 'bike', label: '何を（自転車名等）', type: 'text', placeholder: '例：TARMAC SL8' },
      { key: 'work', label: '作業内容', type: 'text', placeholder: 'OH / 組立 / 調整など', wide: true },
      { key: 'targetMin', label: '目標時間（分）', type: 'number', placeholder: '例：60' },
      { key: 'actualMin', label: 'かかった時間（分）', type: 'number', placeholder: '例：55' }
    ]
  },
  rows_order: {
    addLabel: '＋ 発注を追加',
    sumField: 'amount',
    sumUnit: '円',
    linkedAutoId: {
      acc_order_content: 'acc_order_amount'
    },
    fields: [
      { key: 'vendor', label: '発注先', type: 'text', placeholder: '例：シマノセールス / ミズタニ', wide: true },
      { key: 'amount', label: '金額（円）', type: 'number', placeholder: '0' }
    ]
  }
};

const TARGET_FIELD_LABELS = {
  time: '時間・日付',
  staff: 'スタッフ',
  who: '誰に',
  what: '何を',
  why: 'なぜ',
  how: 'どうやって',
  amount: '金額(円)'
};

/* =========================================================
 * アプリ状態
 * ========================================================= */
const state = {
  apiUrl: '',
  passcode: '',
  store: '',
  staff: '',
  config: null,
  items: [],
  targets: [],
  activeTab: 'input',

  // 実績入力状態
  inputPeriod: 'day', // day | week | month
  inputDate: '',
  inputWeekKey: '',
  inputMonth: '',
  inputActuals: [],
  inputTargets: [],

  // 目標設定状態
  targetPeriod: 'week', // week | month
  targetWeekKey: '',
  targetMonth: '',
  targetSaved: [],

  // 集計タブ状態
  weekReportStore: '',
  weekReportKey: '',
  monthReportStore: '',
  monthReportKey: '',
  comparePeriod: 'week',
  compareWeekKey: '',
  compareMonthKey: '',
  annualStore: 'ALL',
  annualYear: ''
};

/* =========================================================
 * 日付・週計算ユーティリティ（金曜開始〜木曜終了）
 * ========================================================= */
function pad2(n) { return String(n).padStart(2, '0'); }

function formatDateYMD(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseYMD(str) {
  const [y, m, d] = String(str).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(ymd, delta) {
  const d = parseYMD(ymd);
  d.setDate(d.getDate() + delta);
  return formatDateYMD(d);
}

function addMonths(ym, delta) {
  const [y, m] = String(ym).split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

function getTodayYMD() {
  return formatDateYMD(new Date());
}

function getWeekdayJP(ymd) {
  const names = ['日', '月', '火', '水', '木', '金', '土'];
  return names[parseYMD(ymd).getDay()];
}

function getFridayWeekKey(ymd) {
  const d = parseYMD(ymd);
  const dow = d.getDay(); // 0:日..5:金,6:土
  const diff = (dow - 5 + 7) % 7;
  d.setDate(d.getDate() - diff);
  return formatDateYMD(d);
}

function getWeekRangeLabel(weekKey) {
  const end = addDays(weekKey, 6);
  const s = weekKey.replace(/-/g, '/');
  const e = end.slice(5).replace('-', '/');
  return `${s}(金) 〜 ${e}(木)`;
}

function getDayKind(ymd) {
  const dow = parseYMD(ymd).getDay();
  if (dow === 2 || dow === 3 || dow === 4) return 'weekday'; // 火水木
  if (dow === 6 || dow === 0) return 'weekend'; // 土日
  return 'other'; // 月金
}

function isClosedDay(ymd) {
  const dow = parseYMD(ymd).getDay();
  return dow === 3 || dow === 4; // 水木定休
}

function getLastWednesdayOfPrevMonth(ym) {
  const [y, m] = String(ym).split('-').map(Number);
  const lastDay = new Date(y, m - 1, 0); // 前月末
  while (lastDay.getDay() !== 3) {
    lastDay.setDate(lastDay.getDate() - 1);
  }
  return formatDateYMD(lastDay);
}

function fmtNum(val) {
  if (val === '' || val === null || val === undefined || isNaN(Number(val))) return '0';
  return Number(val).toLocaleString('ja-JP');
}

function fmtYen(val) {
  return fmtNum(val) + '円';
}

function fmtMinutes(min) {
  const n = Number(min) || 0;
  if (n < 60) return `${n}分`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${n}分（${h}時間${m}分）` : `${n}分（${h}時間）`;
}

function escHtml(str) {
  return String(str === null || str === undefined ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseJsonSafe(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (_) {
    return fallback;
  }
}

function sanitizeApiUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  // 誤って2回貼り付けられたURL（.../exechttps://.../exec）を自動修復
  const match = trimmed.match(/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/);
  if (match) return match[0];
  return trimmed;
}

/* =========================================================
 * UIヘルパー（ローディング・トースト・スタッフ一覧）
 * ========================================================= */
function showLoading(msg = '読み込み中...') {
  document.getElementById('loadingText').textContent = msg;
  document.getElementById('loadingOverlay').classList.remove('hidden');
}

function hideLoading() {
  document.getElementById('loadingOverlay').classList.add('hidden');
}

let toastTimer = null;
function showToast(msg, type = 'ok') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast ${type}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

function getStoreStaffs(store) {
  const map = (state.config && state.config.storeStaffMap) || DEFAULT_STORE_STAFF;
  return map[store] || [];
}

function getAllStaffs() {
  return (state.config && state.config.staffs && state.config.staffs.length)
    ? state.config.staffs
    : DEFAULT_ALL_STAFFS;
}

function getNarukatsuAreas(store) {
  const map = (state.config && state.config.narukatsuAreaMap) || DEFAULT_NARUKATSU_AREAS;
  return map[store] || [];
}

function buildStaffOptionsHtml(store, selectedVal = '', includeEmpty = true) {
  const primary = getStoreStaffs(store);
  const all = getAllStaffs();
  const others = all.filter(s => !primary.includes(s));
  let html = '';
  if (includeEmpty) {
    html += `<option value="">-- 選択 --</option>`;
  }
  if (primary.length) {
    html += `<optgroup label="${escHtml(store)} 所属">`;
    primary.forEach(s => {
      html += `<option value="${escHtml(s)}"${s === selectedVal ? ' selected' : ''}>${escHtml(s)}</option>`;
    });
    html += `</optgroup>`;
  }
  if (others.length) {
    html += `<optgroup label="その他スタッフ">`;
    others.forEach(s => {
      html += `<option value="${escHtml(s)}"${s === selectedVal ? ' selected' : ''}>${escHtml(s)}</option>`;
    });
    html += `</optgroup>`;
  }
  return html;
}

/* =========================================================
 * GAS API 通信（text/plain POST でCORSプリフライト回避）
 * ========================================================= */
async function apiCall(action, body = {}) {
  const url = sanitizeApiUrl(state.apiUrl || DEFAULT_GAS_API_URL);
  if (!url) {
    throw new Error('接続先GAS URLが設定されていません。ログイン画面の「接続先GAS URL設定」に入力するか、app.jsのDEFAULT_GAS_API_URLを設定してください。');
  }
  const payload = Object.assign({}, body, {
    action,
    passcode: state.passcode
  });
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    redirect: 'follow',
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new Error(`通信エラー (HTTP ${res.status})`);
  }
  const json = await res.json();
  if (!json || json.ok === false) {
    throw new Error((json && json.error) || 'サーバー処理でエラーが発生しました。');
  }
  return json;
}

/* =========================================================
 * ログイン & 初期化
 * ========================================================= */
function populateLoginStaffs(store) {
  const sel = document.getElementById('loginStaff');
  const prev = sel.value;
  sel.innerHTML = buildStaffOptionsHtml(store, prev, false);
  const primary = getStoreStaffs(store);
  if (primary.length && !primary.includes(prev)) {
    sel.value = primary[0];
  }
}

function initDates() {
  const today = getTodayYMD();
  const weekKey = getFridayWeekKey(today);
  const ym = today.slice(0, 7);
  state.inputDate = today;
  state.inputWeekKey = weekKey;
  state.inputMonth = ym;
  state.targetWeekKey = weekKey;
  state.targetMonth = ym;
  state.weekReportKey = weekKey;
  state.monthReportKey = ym;
  state.compareWeekKey = weekKey;
  state.compareMonthKey = ym;
  state.annualYear = String(new Date().getFullYear());
}

function initLoginScreen() {
  initDates();
  const storeSel = document.getElementById('loginStore');
  populateLoginStaffs(storeSel.value);
  storeSel.addEventListener('change', () => populateLoginStaffs(storeSel.value));

  const savedApi = sanitizeApiUrl(localStorage.getItem(STORAGE_KEYS.API_URL) || DEFAULT_GAS_API_URL);
  const apiInput = document.getElementById('loginApiUrl');
  apiInput.value = savedApi;
  if (!savedApi) {
    document.getElementById('apiSettingDetails').open = true;
  }

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errBox = document.getElementById('loginError');
    errBox.classList.add('hidden');

    const store = document.getElementById('loginStore').value;
    const staff = document.getElementById('loginStaff').value;
    const passcode = document.getElementById('loginPasscode').value.trim();
    const inputUrl = sanitizeApiUrl(document.getElementById('loginApiUrl').value || DEFAULT_GAS_API_URL);

    if (!inputUrl) {
      errBox.textContent = '接続先GAS URL（/exec）を入力してください。';
      errBox.classList.remove('hidden');
      document.getElementById('apiSettingDetails').open = true;
      return;
    }

    state.apiUrl = inputUrl;
    state.passcode = passcode;
    state.store = store;
    state.staff = staff;

    showLoading('認証・マスタ読み込み中...');
    try {
      const res = await apiCall('bootstrap');
      state.config = res.config;
      state.items = (res.items || []).sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
      state.targets = (res.targets || []).sort((a, b) => Number(a.sort_order) - Number(b.sort_order));

      localStorage.setItem(STORAGE_KEYS.API_URL, inputUrl);
      sessionStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify({
        apiUrl: inputUrl, passcode, store, staff
      }));
      enterApp();
    } catch (err) {
      errBox.textContent = err.message || 'ログインに失敗しました。';
      errBox.classList.remove('hidden');
    } finally {
      hideLoading();
    }
  });

  // セッション復元
  const savedSession = parseJsonSafe(sessionStorage.getItem(STORAGE_KEYS.SESSION), null);
  if (savedSession && savedSession.passcode && (savedSession.apiUrl || DEFAULT_GAS_API_URL)) {
    state.apiUrl = sanitizeApiUrl(savedSession.apiUrl || DEFAULT_GAS_API_URL);
    state.passcode = savedSession.passcode;
    state.store = savedSession.store;
    state.staff = savedSession.staff;
    showLoading('セッション復元中...');
    apiCall('bootstrap')
      .then(res => {
        state.config = res.config;
        state.items = (res.items || []).sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
        state.targets = (res.targets || []).sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
        enterApp();
      })
      .catch(() => {
        sessionStorage.removeItem(STORAGE_KEYS.SESSION);
      })
      .finally(hideLoading);
  }
}

function enterApp() {
  document.getElementById('loginView').classList.add('hidden');
  document.getElementById('appView').classList.remove('hidden');

  document.getElementById('headerStoreBadge').textContent = state.store;
  document.getElementById('headerStaffName').textContent = state.staff;

  const activeStores = (state.config.stores || []).filter(s => s !== '◼️本社');
  const defaultReportStore = state.store === '◼️本社' ? (activeStores[0] || '🟦フクイ') : state.store;
  state.weekReportStore = defaultReportStore;
  state.monthReportStore = defaultReportStore;

  populateReportStoreSelectors(activeStores, defaultReportStore);
  populateAnnualSelectors(activeStores);
  buildNavigation();
  bindGlobalEvents();

  const initialTab = state.store === '◼️本社' ? 'week' : 'input';
  switchTab(initialTab);
}

function populateReportStoreSelectors(activeStores, defaultStore) {
  ['weekReportStore', 'monthReportStore'].forEach(id => {
    const sel = document.getElementById(id);
    sel.innerHTML = activeStores.map(s =>
      `<option value="${escHtml(s)}"${s === defaultStore ? ' selected' : ''}>${escHtml(s)}</option>`
    ).join('');
  });
}

function populateAnnualSelectors(activeStores) {
  const stSel = document.getElementById('annualStore');
  stSel.innerHTML = `<option value="ALL">全ストア合計</option>` +
    activeStores.map(s => `<option value="${escHtml(s)}">${escHtml(s)}</option>`).join('');
  stSel.value = state.store === '◼️本社' ? 'ALL' : state.store;
  state.annualStore = stSel.value;

  const curY = new Date().getFullYear();
  const ySel = document.getElementById('annualYear');
  const years = [curY - 1, curY, curY + 1];
  ySel.innerHTML = years.map(y =>
    `<option value="${y}"${String(y) === state.annualYear ? ' selected' : ''}>${y}年</option>`
  ).join('');
}

function buildNavigation() {
  const isHQ = state.store === '◼️本社';
  const tabs = [];
  if (!isHQ) {
    tabs.push({ id: 'input', label: '実績入力', shortLabel: '入力' });
    tabs.push({ id: 'target', label: '目標設定', shortLabel: '目標' });
  }
  tabs.push({ id: 'week', label: '週次集計', shortLabel: '週次' });
  tabs.push({ id: 'month', label: '月次集計', shortLabel: '月次' });
  tabs.push({ id: 'compare', label: 'ストア比較', shortLabel: '比較' });
  tabs.push({ id: 'annual', label: '年間レビュー', shortLabel: '年間' });

  const desk = document.getElementById('desktopNav');
  const bot = document.getElementById('bottomNav');

  desk.innerHTML = tabs.map(t => `<button type="button" data-tab="${t.id}">${t.label}</button>`).join('');
  // 下部ナビに絵文字は一切使わない
  bot.innerHTML = tabs.map(t => `<button type="button" data-tab="${t.id}">${t.shortLabel}</button>`).join('');

  [desk, bot].forEach(nav => {
    nav.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
  });
}

let globalEventsBound = false;
function bindGlobalEvents() {
  if (globalEventsBound) return;
  globalEventsBound = true;

  document.getElementById('btnLogout').addEventListener('click', () => {
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    location.reload();
  });

  // 実績入力: 日/週/月切替
  document.getElementById('inputPeriodTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-period]');
    if (!btn) return;
    state.inputPeriod = btn.dataset.period;
    document.querySelectorAll('#inputPeriodTabs .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadInputTab();
  });

  document.getElementById('btnSaveActuals').addEventListener('click', handleSaveActuals);

  // 目標設定: 週/月切替
  document.getElementById('targetPeriodTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-period]');
    if (!btn) return;
    state.targetPeriod = btn.dataset.period;
    document.querySelectorAll('#targetPeriodTabs .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadTargetTab();
  });

  document.getElementById('btnSaveTargets').addEventListener('click', handleSaveTargets);

  // 週次・月次ストア切替
  document.getElementById('weekReportStore').addEventListener('change', (e) => {
    state.weekReportStore = e.target.value;
    loadWeekReportTab();
  });
  document.getElementById('monthReportStore').addEventListener('change', (e) => {
    state.monthReportStore = e.target.value;
    loadMonthReportTab();
  });

  // ストア比較: 週/月切替
  document.getElementById('comparePeriodTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-period]');
    if (!btn) return;
    state.comparePeriod = btn.dataset.period;
    document.querySelectorAll('#comparePeriodTabs .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadCompareTab();
  });

  // 年間レビュー
  document.getElementById('annualStore').addEventListener('change', (e) => {
    state.annualStore = e.target.value;
    loadAnnualTab();
  });
  document.getElementById('annualYear').addEventListener('change', (e) => {
    state.annualYear = e.target.value;
    loadAnnualTab();
  });
}

function switchTab(tabId) {
  state.activeTab = tabId;
  document.querySelectorAll('.tab-panel').forEach(sec => {
    sec.classList.toggle('hidden', sec.id !== `tab-${tabId}`);
  });
  document.querySelectorAll('#desktopNav button, #bottomNav button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabId);
  });

  if (tabId === 'input') loadInputTab();
  if (tabId === 'target') loadTargetTab();
  if (tabId === 'week') loadWeekReportTab();
  if (tabId === 'month') loadMonthReportTab();
  if (tabId === 'compare') loadCompareTab();
  if (tabId === 'annual') loadAnnualTab();
}

/* =========================================================
 * 日付コントロール共通生成
 * ========================================================= */
function renderDateControls(containerId, mode, currentVal, onChange) {
  const el = document.getElementById(containerId);
  if (mode === 'day') {
    el.innerHTML = `
      <button type="button" class="btn btn-secondary btn-sm" data-step="-1">前日</button>
      <input type="date" value="${escHtml(currentVal)}" />
      <button type="button" class="btn btn-secondary btn-sm" data-step="1">翌日</button>
      <button type="button" class="btn btn-secondary btn-sm" data-today="1">今日</button>
    `;
    el.querySelector('input').addEventListener('change', e => { if (e.target.value) onChange(e.target.value); });
    el.querySelectorAll('button[data-step]').forEach(b =>
      b.addEventListener('click', () => onChange(addDays(currentVal, Number(b.dataset.step))))
    );
    el.querySelector('button[data-today]').addEventListener('click', () => onChange(getTodayYMD()));
  } else if (mode === 'week') {
    el.innerHTML = `
      <button type="button" class="btn btn-secondary btn-sm" data-step="-7">前週</button>
      <input type="date" value="${escHtml(currentVal)}" title="日付を選ぶとその週（金〜木）に移動" />
      <button type="button" class="btn btn-secondary btn-sm" data-step="7">翌週</button>
      <button type="button" class="btn btn-secondary btn-sm" data-today="1">今週</button>
    `;
    el.querySelector('input').addEventListener('change', e => {
      if (e.target.value) onChange(getFridayWeekKey(e.target.value));
    });
    el.querySelectorAll('button[data-step]').forEach(b =>
      b.addEventListener('click', () => onChange(addDays(currentVal, Number(b.dataset.step))))
    );
    el.querySelector('button[data-today]').addEventListener('click', () => onChange(getFridayWeekKey(getTodayYMD())));
  } else {
    el.innerHTML = `
      <button type="button" class="btn btn-secondary btn-sm" data-step="-1">前月</button>
      <input type="month" value="${escHtml(currentVal)}" />
      <button type="button" class="btn btn-secondary btn-sm" data-step="1">翌月</button>
      <button type="button" class="btn btn-secondary btn-sm" data-today="1">今月</button>
    `;
    el.querySelector('input').addEventListener('change', e => { if (e.target.value) onChange(e.target.value); });
    el.querySelectorAll('button[data-step]').forEach(b =>
      b.addEventListener('click', () => onChange(addMonths(currentVal, Number(b.dataset.step))))
    );
    el.querySelector('button[data-today]').addEventListener('click', () => onChange(getTodayYMD().slice(0, 7)));
  }
}

/* =========================================================
 * タブ1：実績入力（目標を実績項目の上に配置＋新10仕様完全対応）
 * ========================================================= */
async function loadInputTab() {
  const mode = state.inputPeriod;
  const metaBar = document.getElementById('inputMetaBar');

  if (mode === 'day') {
    state.inputWeekKey = getFridayWeekKey(state.inputDate);
    state.inputMonth = state.inputDate.slice(0, 7);
    renderDateControls('inputDateControls', 'day', state.inputDate, (val) => {
      state.inputDate = val;
      loadInputTab();
    });
    const dow = getWeekdayJP(state.inputDate);
    const closed = isClosedDay(state.inputDate);
    const dayKind = getDayKind(state.inputDate);
    const naruBadge = dayKind === 'weekday'
      ? '<span class="badge badge-teal">成る活：平日(火水木)</span>'
      : (dayKind === 'weekend' ? '<span class="badge badge-teal">成る活：土日</span>' : '');
    metaBar.innerHTML = `
      <span>対象日：<strong>${escHtml(state.inputDate)}（${dow}）</strong></span>
      <span>所属週：${escHtml(getWeekRangeLabel(state.inputWeekKey))}</span>
      ${closed ? '<span class="badge badge-warn">水・木 定休日</span>' : ''}
      ${naruBadge}
    `;
  } else if (mode === 'week') {
    state.inputMonth = state.inputWeekKey.slice(0, 7);
    renderDateControls('inputDateControls', 'week', state.inputWeekKey, (val) => {
      state.inputWeekKey = val;
      loadInputTab();
    });
    metaBar.innerHTML = `
      <span>対象週：<strong>${escHtml(getWeekRangeLabel(state.inputWeekKey))}</strong></span>
      <span>※週次でまとめて記入する項目を表示しています</span>
    `;
  } else {
    renderDateControls('inputDateControls', 'month', state.inputMonth, (val) => {
      state.inputMonth = val;
      loadInputTab();
    });
    metaBar.innerHTML = `
      <span>対象月：<strong>${escHtml(state.inputMonth)}</strong></span>
      <span>※月次でまとめて記入する項目を表示しています</span>
    `;
  }

  showLoading('実績・目標データを読み込み中...');
  try {
    const res = await apiCall('getDayData', {
      store: state.store,
      period_type: mode,
      target_date: state.inputDate,
      week_key: state.inputWeekKey,
      year_month: state.inputMonth
    });
    state.inputActuals = res.actuals || [];
    state.inputTargets = res.targets || [];
    renderInputForm();
    document.getElementById('inputSaveStatus').textContent = '読み込み完了';
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function getVisibleItemsForInput() {
  const isWeb = state.store === '🟪ウェブ';
  const mode = state.inputPeriod;
  return state.items.filter(it => {
    if (isWeb && !it.web_target) return false;
    if (it.input_type === 'auto_sum') return false; // 自動合計項目は明細欄内で自動表示・自動保存
    if (mode === 'day') return !!it.in_day;
    if (mode === 'week') return !!it.in_week;
    if (mode === 'month') return !!it.in_month;
    return false;
  });
}

function findActual(itemId, staff = '') {
  return state.inputActuals.find(r => r.item_id === itemId && String(r.staff || '') === String(staff || '')) || null;
}

function buildTargetAboveHtml(category) {
  const catTargets = state.targets.filter(t => t.category === category && (state.store !== '🟪ウェブ' || t.web_target));
  if (!catTargets.length) return '';

  const lines = [];
  catTargets.forEach(tDef => {
    // 週目標・月目標のうち設定されているものを優先表示
    const wRecs = state.inputTargets.filter(r => r.target_id === tDef.target_id && r.period_type === 'week');
    const mRecs = state.inputTargets.filter(r => r.target_id === tDef.target_id && r.period_type === 'month');
    const recList = wRecs.length ? wRecs : mRecs;
    const pLabel = wRecs.length ? '週目標' : (mRecs.length ? '月目標' : '');
    if (!recList.length) return;

    const storeRec = recList.find(r => !r.staff) || recList[0];
    const detail = parseJsonSafe(storeRec.detail_json, null);

    if (tDef.ui_type === 'staff_number') {
      const staffChips = recList.filter(r => r.staff).map(r => `${r.staff}: ${fmtNum(r.total_number)}${tDef.unit}`);
      const totalStr = storeRec.total_number !== '' ? `${fmtNum(storeRec.total_number)}${tDef.unit}` : '未設定';
      lines.push(`
        <div><strong>[${pLabel}] ${escHtml(tDef.item_name)}</strong>：ストア合計 <strong>${totalStr}</strong></div>
        ${staffChips.length ? `<div class="target-chip-row">${staffChips.map(c => `<span class="target-chip">${escHtml(c)}</span>`).join('')}</div>` : ''}
      `);
    } else if (tDef.ui_type === 'narukatsu_area_target' && detail && detail.areas) {
      const areaChips = Object.keys(detail.areas).map(a => {
        const obj = detail.areas[a] || {};
        return `${a}(平:${obj.weekday || 0}/土日:${obj.weekend || 0})`;
      });
      lines.push(`
        <div><strong>[${pLabel}] 成る活目標</strong>：平日合計 <strong>${fmtNum(storeRec.total_number)}人</strong> ／ 土日合計 <strong>${fmtNum(storeRec.total_number_2)}人</strong></div>
        <div class="target-chip-row">${areaChips.map(c => `<span class="target-chip">${escHtml(c)}</span>`).join('')}</div>
      `);
    } else if (tDef.ui_type === 'item_dual_metric_list') {
      lines.push(`<div><strong>[${pLabel}] ${escHtml(tDef.item_name)}</strong>：${fmtNum(storeRec.total_number)}点 ／ ${fmtYen(storeRec.total_number_2)}</div>`);
    } else if (storeRec.total_number !== '' && storeRec.total_number !== null) {
      lines.push(`<div><strong>[${pLabel}] ${escHtml(tDef.item_name)}</strong>：${fmtNum(storeRec.total_number)}${escHtml(tDef.unit || '')}</div>`);
    } else if (detail && Array.isArray(detail) && detail.length) {
      lines.push(`<div><strong>[${pLabel}] ${escHtml(tDef.item_name)}</strong>：予定 ${detail.length}件</div>`);
    } else if (storeRec.memo) {
      lines.push(`<div><strong>[${pLabel}] ${escHtml(tDef.item_name)}</strong>：${escHtml(storeRec.memo)}</div>`);
    }
  });

  if (!lines.length) {
    return `
      <div class="target-above-box">
        <div class="target-above-title">今期目標（${escHtml(category)}）</div>
        <div class="target-above-body"><span style="color:var(--text-light);">未設定（「目標設定」タブから登録するとここに表示されます）</span></div>
      </div>
    `;
  }

  return `
    <div class="target-above-box">
      <div class="target-above-title">今期目標（${escHtml(category)}）</div>
      <div class="target-above-body">${lines.join('')}</div>
    </div>
  `;
}

function renderInputForm() {
  const container = document.getElementById('inputFormContainer');
  const items = getVisibleItemsForInput();
  if (!items.length) {
    container.innerHTML = `<div class="empty-note">この期間に記入する項目はありません。</div>`;
    return;
  }

  // カテゴリー順にグループ化
  const groups = [];
  const map = {};
  items.forEach(it => {
    if (!map[it.category]) {
      map[it.category] = { category: it.category, items: [] };
      groups.push(map[it.category]);
    }
    map[it.category].items.push(it);
  });

  container.innerHTML = groups.map(g => {
    const targetBox = buildTargetAboveHtml(g.category);
    const itemsHtml = g.items.map(it => renderSingleInputItem(it)).join('');
    return `
      <article class="cat-card" data-category="${escHtml(g.category)}">
        <header class="cat-header">
          <h2 class="cat-title">${escHtml(g.category)}</h2>
        </header>
        <div class="cat-body">
          ${targetBox}
          ${itemsHtml}
        </div>
      </article>
    `;
  }).join('');

  bindDynamicInputEvents(container);
}

function renderSingleInputItem(it) {
  const type = it.input_type;
  const noteHtml = it.note ? `<span class="item-note">${escHtml(it.note)}</span>` : '';

  // 1. スタッフ別数値＋ストア合計自動算出（売上・行コール実施人数）
  if (type === 'staff_number') {
    const staffs = getStoreStaffs(state.store);
    const storeRec = findActual(it.item_id, '');
    const storeDetail = parseJsonSafe(storeRec && storeRec.detail_value, {});
    const otherVal = storeDetail.other !== undefined ? storeDetail.other : '';

    let staffSum = 0;
    const staffInputs = staffs.map(st => {
      const sRec = findActual(it.item_id, st);
      const val = sRec && sRec.num_value !== '' ? sRec.num_value : '';
      staffSum += Number(val) || 0;
      return `
        <div class="mini-field">
          <label>${escHtml(st)}</label>
          <div class="input-with-unit">
            <input type="number" inputmode="numeric" class="js-staff-num" data-item-id="${escHtml(it.item_id)}" data-staff="${escHtml(st)}" value="${escHtml(val)}" placeholder="0" />
            <span class="unit-tag">${escHtml(it.unit)}</span>
          </div>
        </div>
      `;
    }).join('');

    const total = staffSum + (Number(otherVal) || 0);
    return `
      <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="staff_number">
        <div class="item-head">
          <div>
            <div class="item-label">${escHtml(it.item_name)}</div>
            ${noteHtml}
          </div>
          <div class="auto-sum-bar">
            <span>ストア合計：</span>
            <span class="auto-sum-val js-staff-total" data-item-id="${escHtml(it.item_id)}">${fmtNum(total)}</span>
            <span>${escHtml(it.unit)}</span>
          </div>
        </div>
        <div class="staff-num-grid">
          ${staffInputs}
          <div class="mini-field">
            <label>店舗共通 / その他</label>
            <div class="input-with-unit">
              <input type="number" inputmode="numeric" class="js-staff-other" data-item-id="${escHtml(it.item_id)}" value="${escHtml(otherVal)}" placeholder="0" />
              <span class="unit-tag">${escHtml(it.unit)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // 2. 成る活 エリア別人数入力＋合計自動算出
  if (type === 'narukatsu_area') {
    const areas = getNarukatsuAreas(state.store);
    const rec = findActual(it.item_id, '');
    const savedObj = parseJsonSafe(rec && rec.detail_value, {});
    const savedAreas = savedObj.areas || {};
    let total = 0;

    const areaInputs = areas.map(a => {
      const val = savedAreas[a] !== undefined ? savedAreas[a] : '';
      total += Number(val) || 0;
      return `
        <div class="mini-field">
          <label>${escHtml(a)}</label>
          <div class="input-with-unit">
            <input type="number" inputmode="numeric" min="0" class="js-area-num" data-item-id="${escHtml(it.item_id)}" data-area="${escHtml(a)}" value="${escHtml(val)}" placeholder="0" />
            <span class="unit-tag">人</span>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="narukatsu_area">
        <div class="item-head">
          <div>
            <div class="item-label">${escHtml(it.item_name)}（エリア別）</div>
            ${noteHtml}
          </div>
          <div class="auto-sum-bar">
            <span>合計参加人数：</span>
            <span class="auto-sum-val js-area-total" data-item-id="${escHtml(it.item_id)}">${fmtNum(total)}</span>
            <span>人</span>
          </div>
        </div>
        <div class="area-grid">${areaInputs}</div>
      </div>
    `;
  }

  // 3. 複数件明細入力（個別モノレコ・個別コトレコ・サポロー新規/固定・納車納品・SNS・販売/サービス準備・工房・会計発注）
  if (ROW_SCHEMAS[type]) {
    const schema = ROW_SCHEMAS[type];
    const rec = findActual(it.item_id, '');
    const savedRows = parseJsonSafe(rec && rec.detail_value, []);
    const rows = Array.isArray(savedRows) && savedRows.length ? savedRows : [createEmptyRow(type)];
    const sumHtml = buildRowSumPillHtml(it.item_id, type, rows);

    return `
      <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="${escHtml(type)}">
        <div class="item-head">
          <div>
            <div class="item-label">${escHtml(it.item_name)}</div>
            ${noteHtml}
          </div>
          ${sumHtml}
        </div>
        <div class="rows-list js-rows-list" data-item-id="${escHtml(it.item_id)}" data-schema="${escHtml(type)}">
          ${rows.map((r, idx) => renderDetailRowHtml(type, r, idx)).join('')}
        </div>
        <button type="button" class="btn btn-add js-add-row" data-item-id="${escHtml(it.item_id)}" data-schema="${escHtml(type)}">${escHtml(schema.addLabel)}</button>
      </div>
    `;
  }

  // 4. 男女顧客種別12区分 / 顧客種別6区分
  if (type === 'split_12' || type === 'split_6') {
    const labels = type === 'split_12'
      ? (state.config.visitGenders || [])
      : (state.config.customerSegments || []);
    const rec = findActual(it.item_id, '');
    const savedMap = parseJsonSafe(rec && rec.detail_value, {});
    let total = 0;
    const boxes = labels.map(lbl => {
      const val = savedMap[lbl] !== undefined ? savedMap[lbl] : '';
      total += Number(val) || 0;
      return `
        <div class="mini-field">
          <label>${escHtml(lbl)}</label>
          <div class="input-with-unit">
            <input type="number" inputmode="numeric" class="js-split-num" data-item-id="${escHtml(it.item_id)}" data-label="${escHtml(lbl)}" value="${escHtml(val)}" placeholder="0" />
            <span class="unit-tag">${escHtml(it.unit)}</span>
          </div>
        </div>
      `;
    }).join('');
    return `
      <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="${escHtml(type)}">
        <div class="item-head">
          <div>
            <div class="item-label">${escHtml(it.item_name)}</div>
            ${noteHtml}
          </div>
          <div class="auto-sum-bar">
            <span>合計：</span>
            <span class="auto-sum-val js-split-total" data-item-id="${escHtml(it.item_id)}">${fmtNum(total)}</span>
            <span>${escHtml(it.unit)}</span>
          </div>
        </div>
        <div class="split-grid">${boxes}</div>
      </div>
    `;
  }

  // 5. 単一数値・パーセント
  if (type === 'number' || type === 'percent') {
    const rec = findActual(it.item_id, '');
    const val = rec && rec.num_value !== '' ? rec.num_value : '';
    const step = type === 'percent' ? '0.1' : '1';
    return `
      <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="${escHtml(type)}">
        <div class="item-head">
          <div>
            <div class="item-label">${escHtml(it.item_name)}</div>
            ${noteHtml}
          </div>
        </div>
        <div class="input-with-unit" style="max-width:260px;">
          <input type="number" step="${step}" inputmode="decimal" class="js-simple-num" data-item-id="${escHtml(it.item_id)}" value="${escHtml(val)}" placeholder="0" />
          <span class="unit-tag">${escHtml(it.unit)}</span>
        </div>
      </div>
    `;
  }

  // 6. テキスト（PDCA・自由記述）
  const rec = findActual(it.item_id, '');
  const txt = rec ? (rec.detail_value || '') : '';
  return `
    <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="text">
      <div class="item-head">
        <div>
          <div class="item-label">${escHtml(it.item_name)}</div>
          ${noteHtml}
        </div>
      </div>
      <textarea class="js-simple-text" data-item-id="${escHtml(it.item_id)}" placeholder="${escHtml(it.item_name)}を記入">${escHtml(txt)}</textarea>
    </div>
  `;
}

function createEmptyRow(schemaKey) {
  const obj = {};
  const schema = ROW_SCHEMAS[schemaKey];
  schema.fields.forEach(f => {
    obj[f.key] = (f.type === 'staff') ? (state.staff || '') : '';
  });
  return obj;
}

function renderDetailRowHtml(schemaKey, rowData, idx) {
  const schema = ROW_SCHEMAS[schemaKey];
  const fieldsHtml = schema.fields.map(f => {
    const val = rowData && rowData[f.key] !== undefined ? rowData[f.key] : '';
    const wideCls = f.wide ? ' field-wide' : '';
    if (f.type === 'staff') {
      return `
        <div class="field-cell${wideCls}">
          <label>${escHtml(f.label)}</label>
          <select class="js-row-field" data-field="${escHtml(f.key)}">
            ${buildStaffOptionsHtml(state.store, val, true)}
          </select>
        </div>
      `;
    }
    if (f.type === 'number') {
      return `
        <div class="field-cell${wideCls}">
          <label>${escHtml(f.label)}</label>
          <input type="number" inputmode="numeric" class="js-row-field" data-field="${escHtml(f.key)}" value="${escHtml(val)}" placeholder="${escHtml(f.placeholder || '')}" />
        </div>
      `;
    }
    return `
      <div class="field-cell${wideCls}">
        <label>${escHtml(f.label)}</label>
        <input type="text" class="js-row-field" data-field="${escHtml(f.key)}" value="${escHtml(val)}" placeholder="${escHtml(f.placeholder || '')}" />
      </div>
    `;
  }).join('');

  return `
    <div class="detail-row-card js-detail-row">
      <div class="detail-row-top">
        <span class="row-idx-badge">明細 #${idx + 1}</span>
        <button type="button" class="btn btn-danger-outline js-remove-row">削除</button>
      </div>
      <div class="detail-fields-grid">${fieldsHtml}</div>
    </div>
  `;
}

function calcRowSumInfo(schemaKey, rows) {
  const filled = rows.filter(isRowFilled);
  const schema = ROW_SCHEMAS[schemaKey];
  if (schemaKey === 'rows_workshop') {
    const tSum = filled.reduce((s, r) => s + (Number(r.targetMin) || 0), 0);
    const aSum = filled.reduce((s, r) => s + (Number(r.actualMin) || 0), 0);
    return { count: filled.length, sum: aSum, targetSum: tSum };
  }
  if (schema.sumField) {
    const sum = filled.reduce((s, r) => s + (Number(r[schema.sumField]) || 0), 0);
    return { count: filled.length, sum };
  }
  return { count: filled.length, sum: null };
}

function buildRowSumPillHtml(itemId, schemaKey, rows) {
  const info = calcRowSumInfo(schemaKey, rows);
  const schema = ROW_SCHEMAS[schemaKey];
  let inner = `<span>件数：<strong class="js-row-count">${info.count}</strong>件</span>`;
  if (schemaKey === 'rows_workshop') {
    const diff = info.sum - info.targetSum;
    const diffStr = diff > 0 ? `+${diff}分` : `${diff}分`;
    inner += `<span>／ 目標合計：<strong class="js-row-target-sum">${fmtNum(info.targetSum)}</strong>分</span>`;
    inner += `<span>／ 実時間合計：<span class="auto-sum-val js-row-sum">${fmtNum(info.sum)}</span>分（差 ${diffStr}）</span>`;
  } else if (schema.sumField) {
    const lbl = schema.sumUnit === '円' ? '当日合計金額' : '合計時間';
    inner += `<span>／ ${lbl}：<span class="auto-sum-val js-row-sum">${fmtNum(info.sum)}</span>${escHtml(schema.sumUnit)}</span>`;
  }
  return `<div class="auto-sum-bar js-row-sum-bar" data-item-id="${escHtml(itemId)}">${inner}</div>`;
}

function isRowFilled(rowObj) {
  return Object.keys(rowObj).some(k => k !== 'staff' && String(rowObj[k] || '').trim() !== '');
}

function readRowsFromListEl(listEl) {
  const rows = [];
  listEl.querySelectorAll('.js-detail-row').forEach(card => {
    const obj = {};
    card.querySelectorAll('.js-row-field').forEach(inp => {
      obj[inp.dataset.field] = inp.value.trim();
    });
    rows.push(obj);
  });
  return rows;
}

function updateRowBadgesAndSum(blockEl) {
  const itemId = blockEl.dataset.itemBlock;
  const schemaKey = blockEl.dataset.inputType;
  const listEl = blockEl.querySelector('.js-rows-list');
  listEl.querySelectorAll('.js-detail-row').forEach((card, idx) => {
    const b = card.querySelector('.row-idx-badge');
    if (b) b.textContent = `明細 #${idx + 1}`;
  });
  const rows = readRowsFromListEl(listEl);
  const oldBar = blockEl.querySelector('.js-row-sum-bar');
  if (oldBar) {
    oldBar.outerHTML = buildRowSumPillHtml(itemId, schemaKey, rows);
  }
}

function bindDynamicInputEvents(container) {
  // スタッフ別数値の自動合計
  container.addEventListener('input', (e) => {
    const t = e.target;
    document.getElementById('inputSaveStatus').textContent = '未保存の変更があります';

    if (t.classList.contains('js-staff-num') || t.classList.contains('js-staff-other')) {
      const id = t.dataset.itemId;
      const blk = container.querySelector(`[data-item-block="${id}"]`);
      let sum = 0;
      blk.querySelectorAll('.js-staff-num, .js-staff-other').forEach(inp => sum += Number(inp.value) || 0);
      blk.querySelector('.js-staff-total').textContent = fmtNum(sum);
    }

    if (t.classList.contains('js-area-num')) {
      const id = t.dataset.itemId;
      const blk = container.querySelector(`[data-item-block="${id}"]`);
      let sum = 0;
      blk.querySelectorAll('.js-area-num').forEach(inp => sum += Number(inp.value) || 0);
      blk.querySelector('.js-area-total').textContent = fmtNum(sum);
    }

    if (t.classList.contains('js-split-num')) {
      const id = t.dataset.itemId;
      const blk = container.querySelector(`[data-item-block="${id}"]`);
      let sum = 0;
      blk.querySelectorAll('.js-split-num').forEach(inp => sum += Number(inp.value) || 0);
      blk.querySelector('.js-split-total').textContent = fmtNum(sum);
    }

    if (t.classList.contains('js-row-field')) {
      const blk = t.closest('[data-item-block]');
      if (blk) updateRowBadgesAndSum(blk);
    }
  });

  // 複数行追加・削除
  container.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.js-add-row');
    if (addBtn) {
      const blk = addBtn.closest('[data-item-block]');
      const schemaKey = addBtn.dataset.schema;
      const listEl = blk.querySelector('.js-rows-list');
      const idx = listEl.querySelectorAll('.js-detail-row').length;
      listEl.insertAdjacentHTML('beforeend', renderDetailRowHtml(schemaKey, createEmptyRow(schemaKey), idx));
      updateRowBadgesAndSum(blk);
      return;
    }

    const delBtn = e.target.closest('.js-remove-row');
    if (delBtn) {
      const blk = delBtn.closest('[data-item-block]');
      const listEl = blk.querySelector('.js-rows-list');
      const card = delBtn.closest('.js-detail-row');
      if (listEl.querySelectorAll('.js-detail-row').length > 1) {
        card.remove();
      } else {
        // 最後の1行は中身をクリア
        card.querySelectorAll('input').forEach(inp => inp.value = '');
      }
      updateRowBadgesAndSum(blk);
      document.getElementById('inputSaveStatus').textContent = '未保存の変更があります';
    }
  });
}

async function handleSaveActuals() {
  const container = document.getElementById('inputFormContainer');
  const blocks = container.querySelectorAll('[data-item-block]');
  const records = [];

  const baseMeta = {
    period_type: state.inputPeriod,
    target_date: state.inputPeriod === 'day' ? state.inputDate : (state.inputPeriod === 'week' ? state.inputWeekKey : `${state.inputMonth}-01`),
    week_key: state.inputPeriod === 'month' ? '' : state.inputWeekKey,
    year_month: state.inputMonth,
    store: state.store
  };

  blocks.forEach(blk => {
    const itemId = blk.dataset.itemBlock;
    const type = blk.dataset.inputType;

    if (type === 'staff_number') {
      let total = 0;
      const staffMap = {};
      blk.querySelectorAll('.js-staff-num').forEach(inp => {
        const st = inp.dataset.staff;
        const raw = inp.value.trim();
        const num = raw === '' ? '' : Number(raw);
        if (num !== '') total += num;
        staffMap[st] = num;
        records.push(Object.assign({}, baseMeta, {
          staff: st,
          item_id: itemId,
          num_value: num,
          detail_value: ''
        }));
      });
      const otherRaw = blk.querySelector('.js-staff-other').value.trim();
      const otherNum = otherRaw === '' ? '' : Number(otherRaw);
      if (otherNum !== '') total += otherNum;

      const hasAny = Object.values(staffMap).some(v => v !== '') || otherNum !== '';
      records.push(Object.assign({}, baseMeta, {
        staff: '',
        item_id: itemId,
        num_value: hasAny ? total : '',
        detail_value: JSON.stringify({ staffs: staffMap, other: otherNum })
      }));
      return;
    }

    if (type === 'narukatsu_area') {
      const areaMap = {};
      let total = 0;
      let hasAny = false;
      blk.querySelectorAll('.js-area-num').forEach(inp => {
        const a = inp.dataset.area;
        const raw = inp.value.trim();
        const n = raw === '' ? 0 : Number(raw);
        if (raw !== '') hasAny = true;
        areaMap[a] = n;
        total += n;
      });
      records.push(Object.assign({}, baseMeta, {
        staff: '',
        item_id: itemId,
        num_value: hasAny ? total : '',
        detail_value: hasAny ? JSON.stringify({
          dayKind: getDayKind(state.inputDate),
          areas: areaMap,
          total
        }) : ''
      }));
      return;
    }

    if (ROW_SCHEMAS[type]) {
      const schema = ROW_SCHEMAS[type];
      const listEl = blk.querySelector('.js-rows-list');
      const allRows = readRowsFromListEl(listEl);
      const filled = allRows.filter(isRowFilled);
      const info = calcRowSumInfo(type, filled);

      records.push(Object.assign({}, baseMeta, {
        staff: '',
        item_id: itemId,
        num_value: filled.length ? (schema.sumField ? info.sum : filled.length) : '',
        detail_value: filled.length ? JSON.stringify(filled) : ''
      }));

      // 自動合計項目（個別モノレコ金額・納品金額・発注金額）にも自動同期保存
      if (schema.linkedAutoId && schema.linkedAutoId[itemId]) {
        const linkedId = schema.linkedAutoId[itemId];
        records.push(Object.assign({}, baseMeta, {
          staff: '',
          item_id: linkedId,
          num_value: filled.length ? info.sum : '',
          detail_value: ''
        }));
      }
      return;
    }

    if (type === 'split_12' || type === 'split_6') {
      const map = {};
      let total = 0;
      let hasAny = false;
      blk.querySelectorAll('.js-split-num').forEach(inp => {
        const raw = inp.value.trim();
        const n = raw === '' ? 0 : Number(raw);
        if (raw !== '') hasAny = true;
        map[inp.dataset.label] = n;
        total += n;
      });
      records.push(Object.assign({}, baseMeta, {
        staff: '',
        item_id: itemId,
        num_value: hasAny ? total : '',
        detail_value: hasAny ? JSON.stringify(map) : ''
      }));
      return;
    }

    if (type === 'number' || type === 'percent') {
      const raw = blk.querySelector('.js-simple-num').value.trim();
      records.push(Object.assign({}, baseMeta, {
        staff: '',
        item_id: itemId,
        num_value: raw === '' ? '' : Number(raw),
        detail_value: ''
      }));
      return;
    }

    const txt = blk.querySelector('.js-simple-text').value.trim();
    records.push(Object.assign({}, baseMeta, {
      staff: '',
      item_id: itemId,
      num_value: '',
      detail_value: txt
    }));
  });

  showLoading('実績を保存中...');
  try {
    const res = await apiCall('saveActuals', { records });
    document.getElementById('inputSaveStatus').textContent = `保存完了（${res.updatedAt}）`;
    showToast('実績を保存しました');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

/* =========================================================
 * タブ2：目標設定（成る活エリア目標・行コールスタッフ別目標対応）
 * ========================================================= */
async function loadTargetTab() {
  const mode = state.targetPeriod;
  const periodKey = mode === 'week' ? state.targetWeekKey : state.targetMonth;
  const metaBar = document.getElementById('targetMetaBar');

  if (mode === 'week') {
    renderDateControls('targetDateControls', 'week', state.targetWeekKey, (val) => {
      state.targetWeekKey = val;
      loadTargetTab();
    });
    metaBar.innerHTML = `
      <span>対象週：<strong>${escHtml(getWeekRangeLabel(state.targetWeekKey))}</strong></span>
      <span class="badge badge-teal">金曜スタート週目標</span>
    `;
  } else {
    renderDateControls('targetDateControls', 'month', state.targetMonth, (val) => {
      state.targetMonth = val;
      loadTargetTab();
    });
    const prevWed = getLastWednesdayOfPrevMonth(state.targetMonth);
    metaBar.innerHTML = `
      <span>対象月：<strong>${escHtml(state.targetMonth)}</strong></span>
      <span class="badge badge-teal">目標確定目安（前月最終水曜）：${escHtml(prevWed)}</span>
    `;
  }

  showLoading('目標データを読み込み中...');
  try {
    const res = await apiCall('getTargets', {
      store: state.store,
      period_type: mode,
      period_key: periodKey
    });
    state.targetSaved = res.targets || [];
    renderTargetForm();
    document.getElementById('targetSaveStatus').textContent = '読み込み完了';
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function findSavedTarget(targetId, staff = '') {
  return state.targetSaved.find(r => r.target_id === targetId && String(r.staff || '') === String(staff || '')) || null;
}

function renderTargetForm() {
  const container = document.getElementById('targetFormContainer');
  const mode = state.targetPeriod;
  const isWeb = state.store === '🟪ウェブ';
  const defs = state.targets.filter(t => {
    if (isWeb && !t.web_target) return false;
    return mode === 'week' ? !!t.in_week : !!t.in_month;
  });

  if (!defs.length) {
    container.innerHTML = `<div class="empty-note">この期間に設定する目標項目はありません。</div>`;
    return;
  }

  const groups = [];
  const map = {};
  defs.forEach(t => {
    if (!map[t.category]) {
      map[t.category] = { category: t.category, defs: [] };
      groups.push(map[t.category]);
    }
    map[t.category].defs.push(t);
  });

  container.innerHTML = groups.map(g => `
    <article class="cat-card">
      <header class="cat-header"><h2 class="cat-title">${escHtml(g.category)}</h2></header>
      <div class="cat-body">
        ${g.defs.map(renderSingleTargetDef).join('')}
      </div>
    </article>
  `).join('');

  bindTargetFormEvents(container);
}

function renderSingleTargetDef(t) {
  const ui = t.ui_type;
  const cfg = parseJsonSafe(t.config_json, {});
  const noteHtml = t.note ? `<span class="item-note">${escHtml(t.note)}</span>` : '';

  // 1. スタッフ別目標＋ストア合計自動算出（売上目標・行コール実施人数目標）
  if (ui === 'staff_number') {
    const staffs = getStoreStaffs(state.store);
    const storeRec = findSavedTarget(t.target_id, '');
    const det = parseJsonSafe(storeRec && storeRec.detail_json, {});
    const otherVal = det.other !== undefined ? det.other : '';
    let sum = Number(otherVal) || 0;

    const boxes = staffs.map(st => {
      const r = findSavedTarget(t.target_id, st);
      const val = r && r.total_number !== '' ? r.total_number : '';
      sum += Number(val) || 0;
      return `
        <div class="mini-field">
          <label>${escHtml(st)}</label>
          <div class="input-with-unit">
            <input type="number" inputmode="numeric" class="js-t-staff-num" data-target-id="${escHtml(t.target_id)}" data-staff="${escHtml(st)}" value="${escHtml(val)}" placeholder="0" />
            <span class="unit-tag">${escHtml(t.unit)}</span>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="staff_number">
        <div class="item-head">
          <div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div>
          <div class="auto-sum-bar">
            <span>ストア合計目標：</span>
            <span class="auto-sum-val js-t-staff-total">${fmtNum(sum)}</span>
            <span>${escHtml(t.unit)}</span>
          </div>
        </div>
        <div class="staff-num-grid">
          ${boxes}
          <div class="mini-field">
            <label>店舗共通 / その他</label>
            <div class="input-with-unit">
              <input type="number" inputmode="numeric" class="js-t-staff-other" data-target-id="${escHtml(t.target_id)}" value="${escHtml(otherVal)}" placeholder="0" />
              <span class="unit-tag">${escHtml(t.unit)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // 2. 成る活 エリア別目標（平日・土日それぞれ入力＋合計自動算出）
  if (ui === 'narukatsu_area_target') {
    const areas = getNarukatsuAreas(state.store);
    const rec = findSavedTarget(t.target_id, '');
    const saved = parseJsonSafe(rec && rec.detail_json, {});
    const savedAreas = saved.areas || {};
    let wSum = 0, eSum = 0;

    const rowsHtml = areas.map(a => {
      const obj = savedAreas[a] || {};
      const wv = obj.weekday !== undefined ? obj.weekday : '';
      const ev = obj.weekend !== undefined ? obj.weekend : '';
      wSum += Number(wv) || 0;
      eSum += Number(ev) || 0;
      return `
        <tr>
          <td><strong>${escHtml(a)}</strong></td>
          <td><input type="number" min="0" inputmode="numeric" class="js-t-naru-w" data-area="${escHtml(a)}" value="${escHtml(wv)}" placeholder="0" /></td>
          <td><input type="number" min="0" inputmode="numeric" class="js-t-naru-e" data-area="${escHtml(a)}" value="${escHtml(ev)}" placeholder="0" /></td>
        </tr>
      `;
    }).join('');

    return `
      <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="narukatsu_area_target">
        <div class="item-head">
          <div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div>
          <div class="auto-sum-bar">
            <span>平日合計：<strong class="js-t-naru-w-sum">${fmtNum(wSum)}</strong>人</span>
            <span>／ 土日合計：<strong class="js-t-naru-e-sum">${fmtNum(eSum)}</strong>人</span>
          </div>
        </div>
        <div class="table-scroll">
          <table class="area-target-table">
            <thead><tr><th>エリア</th><th>平日（火水木）目標（人）</th><th>土日 目標（人）</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
            <tfoot>
              <tr>
                <td>合計（自動算出）</td>
                <td><span class="js-t-naru-w-sum-foot">${fmtNum(wSum)}</span> 人</td>
                <td><span class="js-t-naru-e-sum-foot">${fmtNum(eSum)}</span> 人</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  }

  // 3. 12区分 / 6区分目標
  if (ui === 'split_12' || ui === 'split_6') {
    const labels = ui === 'split_12' ? (state.config.visitGenders || []) : (state.config.customerSegments || []);
    const rec = findSavedTarget(t.target_id, '');
    const savedMap = parseJsonSafe(rec && rec.detail_json, {});
    let total = 0;
    const boxes = labels.map(lbl => {
      const val = savedMap[lbl] !== undefined ? savedMap[lbl] : '';
      total += Number(val) || 0;
      return `
        <div class="mini-field">
          <label>${escHtml(lbl)}</label>
          <div class="input-with-unit">
            <input type="number" inputmode="numeric" class="js-t-split-num" data-label="${escHtml(lbl)}" value="${escHtml(val)}" placeholder="0" />
            <span class="unit-tag">${escHtml(t.unit)}</span>
          </div>
        </div>
      `;
    }).join('');
    return `
      <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="${escHtml(ui)}">
        <div class="item-head">
          <div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div>
          <div class="auto-sum-bar"><span>合計：</span><span class="auto-sum-val js-t-split-total">${fmtNum(total)}</span><span>${escHtml(t.unit)}</span></div>
        </div>
        <div class="split-grid">${boxes}</div>
      </div>
    `;
  }

  // 4. リスト型目標（item_metric_list / item_dual_metric_list / customer_amount / customer_plan / delivery_amount / daily_schedule）
  if (['item_metric_list', 'item_dual_metric_list', 'customer_amount', 'customer_plan', 'delivery_amount', 'daily_schedule'].includes(ui)) {
    const rec = findSavedTarget(t.target_id, '');
    const savedRows = parseJsonSafe(rec && rec.detail_json, []);
    const fields = getTargetListFields(ui, cfg);
    const rows = Array.isArray(savedRows) && savedRows.length ? savedRows : [{}];
    const sumHtml = buildTargetListSumHtml(ui, rows);

    return `
      <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="${escHtml(ui)}" data-config='${escHtml(JSON.stringify(cfg))}'>
        <div class="item-head">
          <div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div>
          ${sumHtml}
        </div>
        <div class="rows-list js-t-rows-list">
          ${rows.map((r, idx) => renderTargetListRowHtml(fields, r, idx)).join('')}
        </div>
        <button type="button" class="btn btn-add js-t-add-row">＋ 目標行を追加</button>
      </div>
    `;
  }

  // 5. 単一数値・パーセント・テキスト
  const rec = findSavedTarget(t.target_id, '');
  if (ui === 'simple_text') {
    return `
      <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="simple_text">
        <div class="item-head"><div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div></div>
        <textarea class="js-t-simple-text" placeholder="目標を記入">${escHtml(rec ? rec.memo : '')}</textarea>
      </div>
    `;
  }
  const val = rec && rec.total_number !== '' ? rec.total_number : '';
  const step = ui === 'simple_percent' ? '0.1' : '1';
  return `
    <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="${escHtml(ui)}">
      <div class="item-head"><div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div></div>
      <div class="input-with-unit" style="max-width:260px;">
        <input type="number" step="${step}" inputmode="decimal" class="js-t-simple-num" value="${escHtml(val)}" placeholder="0" />
        <span class="unit-tag">${escHtml(t.unit)}</span>
      </div>
    </div>
  `;
}

function getTargetListFields(ui, cfg) {
  if (ui === 'item_metric_list') {
    return [
      { key: 'name', label: cfg.nameLabel || '項目名', type: 'text', wide: true },
      { key: 'val1', label: cfg.valLabel || '目標数', type: 'number' }
    ];
  }
  if (ui === 'item_dual_metric_list') {
    return [
      { key: 'name', label: cfg.nameLabel || '項目名', type: 'text', wide: true },
      { key: 'val1', label: cfg.val1Label || '点数', type: 'number' },
      { key: 'val2', label: cfg.val2Label || '金額(円)', type: 'number' }
    ];
  }
  const fieldKeys = Array.isArray(cfg.fields) ? cfg.fields : ['staff', 'who', 'what'];
  return fieldKeys.map(k => ({
    key: k,
    label: TARGET_FIELD_LABELS[k] || k,
    type: k === 'staff' ? 'staff' : (k === 'amount' ? 'number' : 'text'),
    wide: k === 'what' || k === 'why' || k === 'how'
  }));
}

function renderTargetListRowHtml(fields, rowData, idx) {
  const html = fields.map(f => {
    const val = rowData && rowData[f.key] !== undefined ? rowData[f.key] : '';
    const wide = f.wide ? ' field-wide' : '';
    if (f.type === 'staff') {
      return `<div class="field-cell${wide}"><label>${escHtml(f.label)}</label><select class="js-t-row-field" data-field="${escHtml(f.key)}">${buildStaffOptionsHtml(state.store, val, true)}</select></div>`;
    }
    return `<div class="field-cell${wide}"><label>${escHtml(f.label)}</label><input type="${f.type === 'number' ? 'number' : 'text'}" class="js-t-row-field" data-field="${escHtml(f.key)}" value="${escHtml(val)}" /></div>`;
  }).join('');
  return `
    <div class="detail-row-card js-t-detail-row">
      <div class="detail-row-top">
        <span class="row-idx-badge">目標 #${idx + 1}</span>
        <button type="button" class="btn btn-danger-outline js-t-remove-row">削除</button>
      </div>
      <div class="detail-fields-grid">${html}</div>
    </div>
  `;
}

function buildTargetListSumHtml(ui, rows) {
  const filled = rows.filter(r => Object.keys(r).some(k => k !== 'staff' && String(r[k] || '').trim() !== ''));
  if (ui === 'item_metric_list') {
    const s1 = filled.reduce((s, r) => s + (Number(r.val1) || 0), 0);
    return `<div class="auto-sum-bar js-t-sum-bar"><span>合計：<span class="auto-sum-val">${fmtNum(s1)}</span></span></div>`;
  }
  if (ui === 'item_dual_metric_list') {
    const s1 = filled.reduce((s, r) => s + (Number(r.val1) || 0), 0);
    const s2 = filled.reduce((s, r) => s + (Number(r.val2) || 0), 0);
    return `<div class="auto-sum-bar js-t-sum-bar"><span>点数合計：<strong>${fmtNum(s1)}</strong> ／ 金額合計：<span class="auto-sum-val">${fmtYen(s2)}</span></span></div>`;
  }
  if (ui === 'customer_amount' || ui === 'delivery_amount') {
    const s1 = filled.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    return `<div class="auto-sum-bar js-t-sum-bar"><span>件数：${filled.length}件 ／ 累計金額：<span class="auto-sum-val">${fmtYen(s1)}</span></span></div>`;
  }
  return `<div class="auto-sum-bar js-t-sum-bar"><span>登録予定：<strong>${filled.length}</strong>件</span></div>`;
}

function bindTargetFormEvents(container) {
  container.addEventListener('input', (e) => {
    const t = e.target;
    document.getElementById('targetSaveStatus').textContent = '未保存の変更があります';
    const blk = t.closest('[data-target-block]');
    if (!blk) return;
    const ui = blk.dataset.uiType;

    if (ui === 'staff_number') {
      let sum = 0;
      blk.querySelectorAll('.js-t-staff-num, .js-t-staff-other').forEach(inp => sum += Number(inp.value) || 0);
      blk.querySelector('.js-t-staff-total').textContent = fmtNum(sum);
    } else if (ui === 'narukatsu_area_target') {
      let ws = 0, es = 0;
      blk.querySelectorAll('.js-t-naru-w').forEach(inp => ws += Number(inp.value) || 0);
      blk.querySelectorAll('.js-t-naru-e').forEach(inp => es += Number(inp.value) || 0);
      blk.querySelector('.js-t-naru-w-sum').textContent = fmtNum(ws);
      blk.querySelector('.js-t-naru-e-sum').textContent = fmtNum(es);
      blk.querySelector('.js-t-naru-w-sum-foot').textContent = fmtNum(ws);
      blk.querySelector('.js-t-naru-e-sum-foot').textContent = fmtNum(es);
    } else if (ui === 'split_12' || ui === 'split_6') {
      let sum = 0;
      blk.querySelectorAll('.js-t-split-num').forEach(inp => sum += Number(inp.value) || 0);
      blk.querySelector('.js-t-split-total').textContent = fmtNum(sum);
    } else if (t.classList.contains('js-t-row-field')) {
      refreshTargetListSum(blk);
    }
  });

  container.addEventListener('click', (e) => {
    const addBtn = e.target.closest('.js-t-add-row');
    if (addBtn) {
      const blk = addBtn.closest('[data-target-block]');
      const cfg = parseJsonSafe(blk.dataset.config, {});
      const fields = getTargetListFields(blk.dataset.uiType, cfg);
      const listEl = blk.querySelector('.js-t-rows-list');
      const idx = listEl.querySelectorAll('.js-t-detail-row').length;
      listEl.insertAdjacentHTML('beforeend', renderTargetListRowHtml(fields, {}, idx));
      refreshTargetListSum(blk);
      return;
    }
    const delBtn = e.target.closest('.js-t-remove-row');
    if (delBtn) {
      const blk = delBtn.closest('[data-target-block]');
      const listEl = blk.querySelector('.js-t-rows-list');
      const card = delBtn.closest('.js-t-detail-row');
      if (listEl.querySelectorAll('.js-t-detail-row').length > 1) {
        card.remove();
      } else {
        card.querySelectorAll('input').forEach(inp => inp.value = '');
      }
      refreshTargetListSum(blk);
      document.getElementById('targetSaveStatus').textContent = '未保存の変更があります';
    }
  });
}

function readTargetRowsFromBlk(blk) {
  const rows = [];
  blk.querySelectorAll('.js-t-detail-row').forEach(card => {
    const obj = {};
    card.querySelectorAll('.js-t-row-field').forEach(inp => obj[inp.dataset.field] = inp.value.trim());
    rows.push(obj);
  });
  return rows;
}

function refreshTargetListSum(blk) {
  blk.querySelectorAll('.js-t-detail-row').forEach((card, i) => {
    const b = card.querySelector('.row-idx-badge');
    if (b) b.textContent = `目標 #${i + 1}`;
  });
  const rows = readTargetRowsFromBlk(blk);
  const oldBar = blk.querySelector('.js-t-sum-bar');
  if (oldBar) oldBar.outerHTML = buildTargetListSumHtml(blk.dataset.uiType, rows);
}

async function handleSaveTargets() {
  const container = document.getElementById('targetFormContainer');
  const periodType = state.targetPeriod;
  const periodKey = periodType === 'week' ? state.targetWeekKey : state.targetMonth;
  const records = [];

  container.querySelectorAll('[data-target-block]').forEach(blk => {
    const targetId = blk.dataset.targetBlock;
    const ui = blk.dataset.uiType;
    const base = { period_type: periodType, period_key: periodKey, store: state.store, target_id: targetId };

    if (ui === 'staff_number') {
      let total = 0;
      const staffMap = {};
      blk.querySelectorAll('.js-t-staff-num').forEach(inp => {
        const st = inp.dataset.staff;
        const raw = inp.value.trim();
        const num = raw === '' ? '' : Number(raw);
        if (num !== '') total += num;
        staffMap[st] = num;
        records.push(Object.assign({}, base, { staff: st, total_number: num, total_number_2: '', detail_json: '', memo: '' }));
      });
      const otherRaw = blk.querySelector('.js-t-staff-other').value.trim();
      const otherNum = otherRaw === '' ? '' : Number(otherRaw);
      if (otherNum !== '') total += otherNum;
      const hasAny = Object.values(staffMap).some(v => v !== '') || otherNum !== '';
      records.push(Object.assign({}, base, {
        staff: '',
        total_number: hasAny ? total : '',
        total_number_2: '',
        detail_json: JSON.stringify({ staffs: staffMap, other: otherNum }),
        memo: ''
      }));
      return;
    }

    if (ui === 'narukatsu_area_target') {
      const areas = {};
      let wSum = 0, eSum = 0, hasAny = false;
      blk.querySelectorAll('.js-t-naru-w').forEach(inp => {
        const a = inp.dataset.area;
        const wRaw = inp.value.trim();
        const eInp = blk.querySelector(`.js-t-naru-e[data-area="${a}"]`);
        const eRaw = eInp ? eInp.value.trim() : '';
        if (wRaw !== '' || eRaw !== '') hasAny = true;
        const wn = Number(wRaw) || 0;
        const en = Number(eRaw) || 0;
        areas[a] = { weekday: wn, weekend: en };
        wSum += wn;
        eSum += en;
      });
      records.push(Object.assign({}, base, {
        staff: '',
        total_number: hasAny ? wSum : '',
        total_number_2: hasAny ? eSum : '',
        detail_json: hasAny ? JSON.stringify({ areas, weekdayTotal: wSum, weekendTotal: eSum }) : '',
        memo: ''
      }));
      return;
    }

    if (ui === 'split_12' || ui === 'split_6') {
      const map = {};
      let sum = 0, hasAny = false;
      blk.querySelectorAll('.js-t-split-num').forEach(inp => {
        const raw = inp.value.trim();
        if (raw !== '') hasAny = true;
        const n = Number(raw) || 0;
        map[inp.dataset.label] = n;
        sum += n;
      });
      records.push(Object.assign({}, base, {
        staff: '',
        total_number: hasAny ? sum : '',
        total_number_2: '',
        detail_json: hasAny ? JSON.stringify(map) : '',
        memo: ''
      }));
      return;
    }

    if (['item_metric_list', 'item_dual_metric_list', 'customer_amount', 'customer_plan', 'delivery_amount', 'daily_schedule'].includes(ui)) {
      const filled = readTargetRowsFromBlk(blk).filter(r =>
        Object.keys(r).some(k => k !== 'staff' && String(r[k] || '').trim() !== '')
      );
      let n1 = '', n2 = '';
      if (filled.length) {
        if (ui === 'item_metric_list') n1 = filled.reduce((s, r) => s + (Number(r.val1) || 0), 0);
        if (ui === 'item_dual_metric_list') {
          n1 = filled.reduce((s, r) => s + (Number(r.val1) || 0), 0);
          n2 = filled.reduce((s, r) => s + (Number(r.val2) || 0), 0);
        }
        if (ui === 'customer_amount' || ui === 'delivery_amount') {
          n1 = filled.reduce((s, r) => s + (Number(r.amount) || 0), 0);
        }
      }
      records.push(Object.assign({}, base, {
        staff: '',
        total_number: n1,
        total_number_2: n2,
        detail_json: filled.length ? JSON.stringify(filled) : '',
        memo: ''
      }));
      return;
    }

    if (ui === 'simple_text') {
      const memo = blk.querySelector('.js-t-simple-text').value.trim();
      records.push(Object.assign({}, base, { staff: '', total_number: '', total_number_2: '', detail_json: '', memo }));
      return;
    }

    const raw = blk.querySelector('.js-t-simple-num').value.trim();
    records.push(Object.assign({}, base, {
      staff: '',
      total_number: raw === '' ? '' : Number(raw),
      total_number_2: '',
      detail_json: '',
      memo: ''
    }));
  });

  showLoading('目標を保存中...');
  try {
    const res = await apiCall('saveTargets', { records });
    document.getElementById('targetSaveStatus').textContent = `保存完了（${res.updatedAt}）`;
    showToast('目標を保存しました');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

/* =========================================================
 * タブ3 & タブ4：週次集計・月次集計（目標を実績の上に配置）
 * ========================================================= */
async function loadWeekReportTab() {
  renderDateControls('weekReportDateControls', 'week', state.weekReportKey, (val) => {
    state.weekReportKey = val;
    loadWeekReportTab();
  });
  document.getElementById('weekReportMetaBar').innerHTML = `
    <span>対象期間：<strong>${escHtml(getWeekRangeLabel(state.weekReportKey))}</strong></span>
    <span>ストア：<strong>${escHtml(state.weekReportStore)}</strong></span>
  `;
  await fetchAndRenderPeriodReport('week', state.weekReportStore, state.weekReportKey, 'weekReportContainer');
}

async function loadMonthReportTab() {
  renderDateControls('monthReportDateControls', 'month', state.monthReportKey, (val) => {
    state.monthReportKey = val;
    loadMonthReportTab();
  });
  document.getElementById('monthReportMetaBar').innerHTML = `
    <span>対象月：<strong>${escHtml(state.monthReportKey)}</strong></span>
    <span>ストア：<strong>${escHtml(state.monthReportStore)}</strong></span>
  `;
  await fetchAndRenderPeriodReport('month', state.monthReportStore, state.monthReportKey, 'monthReportContainer');
}

async function fetchAndRenderPeriodReport(periodType, store, periodKey, containerId) {
  showLoading('集計データを読み込み中...');
  try {
    const res = await apiCall('getPeriodReport', { store, period_type: periodType, period_key: periodKey });
    renderPeriodReport(containerId, periodType, store, res.actuals || [], res.targets || []);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function sumStoreItem(actuals, itemId) {
  return actuals
    .filter(r => r.item_id === itemId && !r.staff && r.num_value !== '')
    .reduce((s, r) => s + (Number(r.num_value) || 0), 0);
}

function getLastStoreItem(actuals, itemId) {
  const rows = actuals
    .filter(r => r.item_id === itemId && !r.staff && r.num_value !== '')
    .sort((a, b) => String(a.target_date).localeCompare(String(b.target_date)));
  return rows.length ? Number(rows[rows.length - 1].num_value) : null;
}

function calcNarukatsuStats(actuals, store) {
  const areas = getNarukatsuAreas(store);
  const logs = actuals
    .filter(r => r.item_id === 'narukatsu_count' && !r.staff && r.num_value !== '')
    .sort((a, b) => String(a.target_date).localeCompare(String(b.target_date)));

  const weekdayTotals = [];
  const weekendTotals = [];
  const areaWeekday = {};
  const areaWeekend = {};
  areas.forEach(a => { areaWeekday[a] = []; areaWeekend[a] = []; });

  const dailyRows = logs.map(r => {
    const det = parseJsonSafe(r.detail_value, {});
    const dayKind = det.dayKind || getDayKind(r.target_date);
    const total = Number(r.num_value) || 0;
    const areaVals = det.areas || {};
    if (dayKind === 'weekday') {
      weekdayTotals.push(total);
      areas.forEach(a => areaWeekday[a].push(Number(areaVals[a]) || 0));
    } else if (dayKind === 'weekend') {
      weekendTotals.push(total);
      areas.forEach(a => areaWeekend[a].push(Number(areaVals[a]) || 0));
    }
    return { date: r.target_date, dayKind, total, areas: areaVals };
  });

  const avg = arr => arr.length ? (arr.reduce((s, v) => s + v, 0) / arr.length) : null;
  const areaStats = areas.map(a => ({
    area: a,
    weekdayAvg: avg(areaWeekday[a]),
    weekendAvg: avg(areaWeekend[a]),
    totalSum: [...areaWeekday[a], ...areaWeekend[a]].reduce((s, v) => s + v, 0)
  }));

  return {
    areas,
    weekdayAvg: avg(weekdayTotals),
    weekendAvg: avg(weekendTotals),
    weekdayDays: weekdayTotals.length,
    weekendDays: weekendTotals.length,
    areaStats,
    dailyRows
  };
}

function pctBarHtml(actual, target) {
  if (!target || Number(target) <= 0) return '';
  const pct = Math.round((Number(actual) / Number(target)) * 100);
  const cls = pct >= 100 ? 'over' : (pct < 70 ? 'low' : '');
  const w = Math.min(100, Math.max(0, pct));
  return `
    <div class="kpi-card-sub">達成率：<strong>${pct}%</strong></div>
    <div class="progress-track"><div class="progress-fill ${cls}" style="width:${w}%"></div></div>
  `;
}

function renderPeriodReport(containerId, periodType, store, actuals, targets) {
  const el = document.getElementById(containerId);
  const isWeb = store === '🟪ウェブ';

  const findT = (tid, st = '') => targets.find(t => t.target_id === tid && String(t.staff || '') === String(st || '')) || null;

  // トップKPIサマリー
  const salesAct = sumStoreItem(actuals, 'sales_total');
  const salesT = findT('t_sales_total');
  const callAct = sumStoreItem(actuals, 'call_count');
  const callT = findT('t_call_count');
  const monoKAct = sumStoreItem(actuals, 'mono_kobetsu_amount');
  const monoKT = findT('t_mono_kobetsu');
  const delivAct = sumStoreItem(actuals, 'delivery_amount');
  const delivT = findT('t_delivery');
  const orderAct = sumStoreItem(actuals, 'acc_order_amount');
  const orderT = findT('t_acc_order');
  const naru = calcNarukatsuStats(actuals, store);
  const naruT = findT('t_narukatsu');

  const kpiCards = [
    `
      <div class="kpi-card">
        <div class="kpi-card-label">売上合計</div>
        <div class="kpi-card-target">目標：${salesT && salesT.total_number !== '' ? fmtYen(salesT.total_number) : '未設定'}</div>
        <div class="kpi-card-val">${fmtYen(salesAct)}</div>
        ${pctBarHtml(salesAct, salesT && salesT.total_number)}
      </div>
    `
  ];

  if (!isWeb) {
    kpiCards.push(
      `
        <div class="kpi-card">
          <div class="kpi-card-label">行コール実施人数</div>
          <div class="kpi-card-target">目標：${callT && callT.total_number !== '' ? fmtNum(callT.total_number) + '人' : '未設定'}</div>
          <div class="kpi-card-val">${fmtNum(callAct)}人</div>
          ${pctBarHtml(callAct, callT && callT.total_number)}
        </div>
      `,
      `
        <div class="kpi-card">
          <div class="kpi-card-label">個別モノレコ金額</div>
          <div class="kpi-card-target">目標：${monoKT && monoKT.total_number !== '' ? fmtYen(monoKT.total_number) : '未設定'}</div>
          <div class="kpi-card-val">${fmtYen(monoKAct)}</div>
          ${pctBarHtml(monoKAct, monoKT && monoKT.total_number)}
        </div>
      `,
      `
        <div class="kpi-card">
          <div class="kpi-card-label">成る活 平日 / 土日平均</div>
          <div class="kpi-card-target">目標：平 ${naruT && naruT.total_number !== '' ? naruT.total_number + '人' : '-'} ／ 土日 ${naruT && naruT.total_number_2 !== '' ? naruT.total_number_2 + '人' : '-'}</div>
          <div class="kpi-card-val">${naru.weekdayAvg !== null ? naru.weekdayAvg.toFixed(1) : '-'} / ${naru.weekendAvg !== null ? naru.weekendAvg.toFixed(1) : '-'}人</div>
          <div class="kpi-card-sub">記録日数：平${naru.weekdayDays}日・土日${naru.weekendDays}日</div>
        </div>
      `,
      `
        <div class="kpi-card">
          <div class="kpi-card-label">納車納品金額</div>
          <div class="kpi-card-target">目標：${delivT && delivT.total_number !== '' ? fmtYen(delivT.total_number) : '未設定'}</div>
          <div class="kpi-card-val">${fmtYen(delivAct)}</div>
          ${pctBarHtml(delivAct, delivT && delivT.total_number)}
        </div>
      `,
      `
        <div class="kpi-card">
          <div class="kpi-card-label">発注金額合計</div>
          <div class="kpi-card-target">目安：${orderT && orderT.total_number !== '' ? fmtYen(orderT.total_number) : '未設定'}</div>
          <div class="kpi-card-val">${fmtYen(orderAct)}</div>
          ${pctBarHtml(orderAct, orderT && orderT.total_number)}
        </div>
      `
    );
  }

  // 詳細カテゴリーカード
  const visibleItems = state.items.filter(it => {
    if (isWeb && !it.web_target) return false;
    if (it.input_type === 'auto_sum') return false;
    return periodType === 'week' ? !!it.show_week : !!it.show_month;
  });

  const groups = [];
  const gMap = {};
  visibleItems.forEach(it => {
    if (!gMap[it.category]) {
      gMap[it.category] = { category: it.category, items: [] };
      groups.push(gMap[it.category]);
    }
    gMap[it.category].items.push(it);
  });

  const cardsHtml = groups.map(g => {
    // 目標ボックスを上に配置
    const tDefs = state.targets.filter(t => t.category === g.category && (!isWeb || t.web_target));
    const tLines = [];
    tDefs.forEach(td => {
      const tr = findT(td.target_id, '');
      if (!tr) return;
      if (td.ui_type === 'narukatsu_area_target') {
        tLines.push(`<strong>${escHtml(td.item_name)}</strong>：平日合計 ${fmtNum(tr.total_number)}人 ／ 土日合計 ${fmtNum(tr.total_number_2)}人`);
      } else if (td.ui_type === 'item_dual_metric_list') {
        tLines.push(`<strong>${escHtml(td.item_name)}</strong>：${fmtNum(tr.total_number)}点 ／ ${fmtYen(tr.total_number_2)}`);
      } else if (tr.total_number !== '') {
        tLines.push(`<strong>${escHtml(td.item_name)}</strong>：${fmtNum(tr.total_number)}${escHtml(td.unit)}`);
      } else if (tr.memo) {
        tLines.push(`<strong>${escHtml(td.item_name)}</strong>：${escHtml(tr.memo)}`);
      }
    });
    const tBox = tLines.length ? `
      <div class="target-above-box">
        <div class="target-above-title">${periodType === 'week' ? '週次目標' : '月次目標'}（${escHtml(g.category)}）</div>
        <div class="target-above-body">${tLines.map(l => `<div>${l}</div>`).join('')}</div>
      </div>
    ` : '';

    const bodyHtml = g.items.map(it => renderReportItem(it, store, actuals, targets, periodType)).join('');
    return `
      <article class="cat-card">
        <header class="cat-header"><h2 class="cat-title">${escHtml(g.category)}</h2></header>
        <div class="cat-body">
          ${tBox}
          ${bodyHtml}
        </div>
      </article>
    `;
  }).join('');

  el.innerHTML = `<div class="kpi-grid">${kpiCards.join('')}</div>${cardsHtml}`;
}

function renderReportItem(it, store, actuals, targets, periodType) {
  const type = it.input_type;

  // スタッフ別数値集計（売上・行コール実施人数）
  if (type === 'staff_number') {
    const staffs = getStoreStaffs(store);
    const totalAct = sumStoreItem(actuals, it.item_id);
    const tid = it.item_id === 'sales_total' ? 't_sales_total' : (it.item_id === 'call_count' ? 't_call_count' : '');
    const tStore = targets.find(t => t.target_id === tid && !t.staff);

    const rows = staffs.map(st => {
      const sAct = actuals
        .filter(r => r.item_id === it.item_id && r.staff === st && r.num_value !== '')
        .reduce((s, r) => s + (Number(r.num_value) || 0), 0);
      const tSt = targets.find(t => t.target_id === tid && t.staff === st);
      const tVal = tSt && tSt.total_number !== '' ? Number(tSt.total_number) : null;
      const rate = tVal && tVal > 0 ? `${Math.round((sAct / tVal) * 100)}%` : '-';
      return `<tr><td>${escHtml(st)}</td><td class="num">${tVal !== null ? fmtNum(tVal) + it.unit : '-'}</td><td class="num"><strong>${fmtNum(sAct)}${escHtml(it.unit)}</strong></td><td class="num">${rate}</td></tr>`;
    }).join('');

    const totT = tStore && tStore.total_number !== '' ? Number(tStore.total_number) : null;
    const totRate = totT && totT > 0 ? `${Math.round((totalAct / totT) * 100)}%` : '-';

    return `
      <div class="item-block">
        <div class="item-head"><div class="item-label">${escHtml(it.item_name)}（ストア・スタッフ別）</div></div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>担当</th><th class="num">目標</th><th class="num">実績</th><th class="num">達成率</th></tr></thead>
            <tbody>
              ${rows}
              <tr class="total-row">
                <td>ストア合計</td>
                <td class="num">${totT !== null ? fmtNum(totT) + it.unit : '-'}</td>
                <td class="num">${fmtNum(totalAct)}${escHtml(it.unit)}</td>
                <td class="num">${totRate}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // 成る活 エリア別集計
  if (type === 'narukatsu_area') {
    const naru = calcNarukatsuStats(actuals, store);
    const tRec = targets.find(t => t.target_id === 't_narukatsu' && !t.staff);
    const tDet = parseJsonSafe(tRec && tRec.detail_json, {});
    const tAreas = tDet.areas || {};

    const areaRows = naru.areaStats.map(st => {
      const ta = tAreas[st.area] || {};
      return `
        <tr>
          <td><strong>${escHtml(st.area)}</strong></td>
          <td class="num">${ta.weekday !== undefined ? ta.weekday + '人' : '-'}</td>
          <td class="num">${st.weekdayAvg !== null ? st.weekdayAvg.toFixed(1) + '人' : '-'}</td>
          <td class="num">${ta.weekend !== undefined ? ta.weekend + '人' : '-'}</td>
          <td class="num">${st.weekendAvg !== null ? st.weekendAvg.toFixed(1) + '人' : '-'}</td>
          <td class="num">${fmtNum(st.totalSum)}人</td>
        </tr>
      `;
    }).join('');

    const dailyHtml = (periodType === 'week' && naru.dailyRows.length) ? `
      <div class="table-scroll" style="margin-top:10px;">
        <table class="data-table">
          <thead><tr><th>日付</th><th>区分</th>${naru.areas.map(a => `<th class="num">${escHtml(a)}</th>`).join('')}<th class="num">合計</th></tr></thead>
          <tbody>
            ${naru.dailyRows.map(d => `
              <tr>
                <td>${escHtml(d.date)}（${getWeekdayJP(d.date)}）</td>
                <td>${d.dayKind === 'weekday' ? '平日' : (d.dayKind === 'weekend' ? '土日' : '他')}</td>
                ${naru.areas.map(a => `<td class="num">${fmtNum(d.areas[a] || 0)}</td>`).join('')}
                <td class="num"><strong>${fmtNum(d.total)}人</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    ` : '';

    return `
      <div class="item-block">
        <div class="item-head"><div class="item-label">成る活 参加人数（エリア別平均＆合計）</div></div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr><th>エリア</th><th class="num">平日目標</th><th class="num">平日平均</th><th class="num">土日目標</th><th class="num">土日平均</th><th class="num">延べ人数</th></tr>
            </thead>
            <tbody>
              ${areaRows}
              <tr class="total-row">
                <td>ストア合計</td>
                <td class="num">${tRec && tRec.total_number !== '' ? tRec.total_number + '人' : '-'}</td>
                <td class="num">${naru.weekdayAvg !== null ? naru.weekdayAvg.toFixed(1) + '人' : '-'}</td>
                <td class="num">${tRec && tRec.total_number_2 !== '' ? tRec.total_number_2 + '人' : '-'}</td>
                <td class="num">${naru.weekendAvg !== null ? naru.weekendAvg.toFixed(1) + '人' : '-'}</td>
                <td class="num">${fmtNum(naru.dailyRows.reduce((s, d) => s + d.total, 0))}人</td>
              </tr>
            </tbody>
          </table>
        </div>
        ${dailyHtml}
      </div>
    `;
  }

  // 複数件明細の一覧＆自動集計
  if (ROW_SCHEMAS[type]) {
    const schema = ROW_SCHEMAS[type];
    const logs = actuals
      .filter(r => r.item_id === it.item_id && !r.staff && r.detail_value)
      .sort((a, b) => String(a.target_date).localeCompare(String(b.target_date)));

    const flat = [];
    logs.forEach(l => {
      const arr = parseJsonSafe(l.detail_value, []);
      if (Array.isArray(arr)) {
        arr.forEach(row => flat.push(Object.assign({ _date: l.target_date }, row)));
      }
    });

    if (!flat.length) {
      return `<div class="item-block"><div class="item-label">${escHtml(it.item_name)}</div><div class="empty-note" style="margin-top:6px;">記録なし</div></div>`;
    }

    // スタッフ別サマリー（スタッフ欄がある明細の場合）
    let staffSummaryHtml = '';
    if (schema.fields.some(f => f.key === 'staff')) {
      const bySt = {};
      flat.forEach(r => {
        const st = r.staff || '未選択';
        if (!bySt[st]) bySt[st] = { count: 0, sum: 0 };
        bySt[st].count++;
        if (schema.sumField) bySt[st].sum += Number(r[schema.sumField]) || 0;
      });
      const chips = Object.keys(bySt).map(st => {
        const s = bySt[st];
        const valPart = schema.sumField ? ` / ${fmtNum(s.sum)}${schema.sumUnit}` : '';
        return `<span class="target-chip">${escHtml(st)}：${s.count}件${escHtml(valPart)}</span>`;
      });
      staffSummaryHtml = `<div class="target-chip-row" style="margin-bottom:8px;">${chips.join('')}</div>`;
    }

    let totalBadge = `<span>計 ${flat.length}件</span>`;
    if (type === 'rows_workshop') {
      const tSum = flat.reduce((s, r) => s + (Number(r.targetMin) || 0), 0);
      const aSum = flat.reduce((s, r) => s + (Number(r.actualMin) || 0), 0);
      totalBadge += `<span>／ 目標合計 ${fmtMinutes(tSum)} ／ 実作業合計 ${fmtMinutes(aSum)}</span>`;
    } else if (schema.sumField) {
      const s = flat.reduce((acc, r) => acc + (Number(r[schema.sumField]) || 0), 0);
      totalBadge += `<span>／ 合計：<span class="auto-sum-val">${schema.sumUnit === '分' ? fmtMinutes(s) : fmtNum(s) + schema.sumUnit}</span></span>`;
    }

    const ths = `<th>日付</th>` + schema.fields.map(f =>
      `<th class="${f.type === 'number' ? 'num' : ''}">${escHtml(f.label)}</th>`
    ).join('');

    const trs = flat.map(r => `
      <tr>
        <td style="white-space:nowrap;">${escHtml(r._date)}</td>
        ${schema.fields.map(f => {
          const v = r[f.key] || '';
          if (f.type === 'number') return `<td class="num">${v !== '' ? fmtNum(v) : '-'}</td>`;
          return `<td>${escHtml(v)}</td>`;
        }).join('')}
      </tr>
    `).join('');

    return `
      <div class="item-block">
        <div class="item-head">
          <div class="item-label">${escHtml(it.item_name)}</div>
          <div class="auto-sum-bar">${totalBadge}</div>
        </div>
        ${staffSummaryHtml}
        <div class="table-scroll">
          <table class="data-table"><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
        </div>
      </div>
    `;
  }

  // 12区分 / 6区分集計
  if (type === 'split_12' || type === 'split_6') {
    const labels = type === 'split_12' ? (state.config.visitGenders || []) : (state.config.customerSegments || []);
    const sums = {};
    labels.forEach(l => sums[l] = 0);
    actuals.filter(r => r.item_id === it.item_id && !r.staff && r.detail_value).forEach(r => {
      const m = parseJsonSafe(r.detail_value, {});
      labels.forEach(l => sums[l] += Number(m[l]) || 0);
    });
    const total = labels.reduce((s, l) => s + sums[l], 0);
    return `
      <div class="item-block">
        <div class="item-head">
          <div class="item-label">${escHtml(it.item_name)}</div>
          <div class="auto-sum-bar"><span>合計：<span class="auto-sum-val">${fmtNum(total)}</span>${escHtml(it.unit)}</span></div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>区分</th><th class="num">実績</th></tr></thead>
            <tbody>
              ${labels.map(l => `<tr><td>${escHtml(l)}</td><td class="num">${fmtNum(sums[l])}${escHtml(it.unit)}</td></tr>`).join('')}
              <tr class="total-row"><td>合計</td><td class="num">${fmtNum(total)}${escHtml(it.unit)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // 数値・パーセント
  if (type === 'number' || type === 'percent') {
    const agg = periodType === 'week' ? it.agg_week : it.agg_month;
    const isLast = String(agg).startsWith('last');
    const val = isLast ? getLastStoreItem(actuals, it.item_id) : sumStoreItem(actuals, it.item_id);
    const valStr = val === null ? '記録なし' : `${fmtNum(val)}${it.unit}`;
    return `
      <div class="item-block">
        <div class="item-head">
          <div class="item-label">${escHtml(it.item_name)}</div>
          <div class="auto-sum-bar"><span class="auto-sum-val">${escHtml(valStr)}</span></div>
        </div>
      </div>
    `;
  }

  // テキスト / PDCAリスト
  const txtRows = actuals
    .filter(r => r.item_id === it.item_id && !r.staff && String(r.detail_value || '').trim())
    .sort((a, b) => String(a.target_date).localeCompare(String(b.target_date)));

  if (!txtRows.length) {
    return `<div class="item-block"><div class="item-label">${escHtml(it.item_name)}</div><div class="empty-note" style="margin-top:6px;">記載なし</div></div>`;
  }
  return `
    <div class="item-block">
      <div class="item-label" style="margin-bottom:6px;">${escHtml(it.item_name)}</div>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th style="width:110px;">日付</th><th>内容</th></tr></thead>
          <tbody>
            ${txtRows.map(r => `<tr><td>${escHtml(r.target_date)}</td><td style="white-space:pre-wrap;">${escHtml(r.detail_value)}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

/* =========================================================
 * タブ5：ストア比較（本社除外・ウェブ含む横並び比較）
 * ========================================================= */
async function loadCompareTab() {
  const mode = state.comparePeriod;
  const periodKey = mode === 'week' ? state.compareWeekKey : state.compareMonthKey;
  if (mode === 'week') {
    renderDateControls('compareDateControls', 'week', state.compareWeekKey, (val) => {
      state.compareWeekKey = val;
      loadCompareTab();
    });
    document.getElementById('compareMetaBar').innerHTML = `<span>週次比較：<strong>${escHtml(getWeekRangeLabel(state.compareWeekKey))}</strong></span>`;
  } else {
    renderDateControls('compareDateControls', 'month', state.compareMonthKey, (val) => {
      state.compareMonthKey = val;
      loadCompareTab();
    });
    document.getElementById('compareMetaBar').innerHTML = `<span>月次比較：<strong>${escHtml(state.compareMonthKey)}</strong></span>`;
  }

  showLoading('ストア比較データを集計中...');
  try {
    const res = await apiCall('getCompareReport', { period_type: mode, period_key: periodKey });
    renderCompareReport(res.stores || [], res.actuals || [], res.targets || []);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderCompareReport(stores, actuals, targets) {
  const el = document.getElementById('compareContainer');
  const rows = stores.map(st => {
    const stAct = actuals.filter(r => r.store === st);
    const stTgt = targets.filter(t => t.store === st && !t.staff);
    const getT = (tid) => {
      const f = stTgt.find(x => x.target_id === tid);
      return f && f.total_number !== '' ? Number(f.total_number) : null;
    };
    const sales = sumStoreItem(stAct, 'sales_total');
    const salesT = getT('t_sales_total');
    const rate = salesT && salesT > 0 ? Math.round((sales / salesT) * 100) : null;
    const isWeb = st === '🟪ウェブ';
    const naru = isWeb ? null : calcNarukatsuStats(stAct, st);

    return {
      store: st,
      isWeb,
      sales,
      salesT,
      rate,
      callCount: isWeb ? null : sumStoreItem(stAct, 'call_count'),
      monoKobetsu: isWeb ? null : sumStoreItem(stAct, 'mono_kobetsu_amount'),
      delivery: isWeb ? null : sumStoreItem(stAct, 'delivery_amount'),
      order: isWeb ? null : sumStoreItem(stAct, 'acc_order_amount'),
      naruW: naru && naru.weekdayAvg !== null ? naru.weekdayAvg.toFixed(1) : '-',
      naruE: naru && naru.weekendAvg !== null ? naru.weekendAvg.toFixed(1) : '-'
    };
  });

  const totSales = rows.reduce((s, r) => s + r.sales, 0);
  const totSalesT = rows.reduce((s, r) => s + (r.salesT || 0), 0);
  const totRate = totSalesT > 0 ? `${Math.round((totSales / totSalesT) * 100)}%` : '-';

  el.innerHTML = `
    <article class="cat-card">
      <header class="cat-header"><h2 class="cat-title">全ストア主要KPI 横並び比較</h2></header>
      <div class="cat-body">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>ストア</th>
                <th class="num">売上目標</th>
                <th class="num">売上実績</th>
                <th class="num">達成率</th>
                <th class="num">行コール人数</th>
                <th class="num">個別モノレコ</th>
                <th class="num">納車納品</th>
                <th class="num">成る活(平/土日)</th>
                <th class="num">発注合計</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${escHtml(r.store)}</strong></td>
                  <td class="num">${r.salesT !== null ? fmtYen(r.salesT) : '-'}</td>
                  <td class="num"><strong>${fmtYen(r.sales)}</strong></td>
                  <td class="num">${r.rate !== null ? r.rate + '%' : '-'}</td>
                  <td class="num">${r.isWeb ? '—' : fmtNum(r.callCount) + '人'}</td>
                  <td class="num">${r.isWeb ? '—' : fmtYen(r.monoKobetsu)}</td>
                  <td class="num">${r.isWeb ? '—' : fmtYen(r.delivery)}</td>
                  <td class="num">${r.isWeb ? '—' : `${r.naruW} / ${r.naruE}`}</td>
                  <td class="num">${r.isWeb ? '—' : fmtYen(r.order)}</td>
                </tr>
              `).join('')}
              <tr class="total-row">
                <td>全ストア合計</td>
                <td class="num">${totSalesT > 0 ? fmtYen(totSalesT) : '-'}</td>
                <td class="num">${fmtYen(totSales)}</td>
                <td class="num">${totRate}</td>
                <td class="num">${fmtNum(rows.reduce((s, r) => s + (r.callCount || 0), 0))}人</td>
                <td class="num">${fmtYen(rows.reduce((s, r) => s + (r.monoKobetsu || 0), 0))}</td>
                <td class="num">${fmtYen(rows.reduce((s, r) => s + (r.delivery || 0), 0))}</td>
                <td class="num">—</td>
                <td class="num">${fmtYen(rows.reduce((s, r) => s + (r.order || 0), 0))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </article>
  `;
}

/* =========================================================
 * タブ6：年間レビュー（12ヶ月推移表＆SVGグラフ）
 * ========================================================= */
async function loadAnnualTab() {
  document.getElementById('annualMetaBar').innerHTML = `
    <span>対象年：<strong>${escHtml(state.annualYear)}年</strong></span>
    <span>表示対象：<strong>${state.annualStore === 'ALL' ? '全ストア合計' : escHtml(state.annualStore)}</strong></span>
  `;
  showLoading('年間データを集計中...');
  try {
    const res = await apiCall('getAnnualReport', { year: state.annualYear, store: state.annualStore });
    renderAnnualReport(res.year, res.actuals || [], res.targets || []);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderAnnualReport(year, actuals, targets) {
  const el = document.getElementById('annualContainer');
  const months = [];
  for (let m = 1; m <= 12; m++) {
    const ym = `${year}-${pad2(m)}`;
    const mAct = actuals.filter(r => r.year_month === ym && !r.staff);
    const mTgt = targets.filter(t => t.period_key === ym && !t.staff);
    const sales = mAct.filter(r => r.item_id === 'sales_total').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const salesT = mTgt.filter(t => t.target_id === 't_sales_total').reduce((s, t) => s + (Number(t.total_number) || 0), 0);
    const call = mAct.filter(r => r.item_id === 'call_count').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const monoK = mAct.filter(r => r.item_id === 'mono_kobetsu_amount').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const deliv = mAct.filter(r => r.item_id === 'delivery_amount').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const order = mAct.filter(r => r.item_id === 'acc_order_amount').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    months.push({ m, ym, sales, salesT, call, monoK, deliv, order });
  }

  const maxSales = Math.max(1, ...months.map(x => Math.max(x.sales, x.salesT)));
  const svgW = 720, svgH = 220, padL = 16, padB = 28, chartH = 165;
  const slotW = (svgW - padL * 2) / 12;
  const bars = months.map((x, idx) => {
    const gx = padL + idx * slotW;
    const hT = Math.round((x.salesT / maxSales) * chartH);
    const hA = Math.round((x.sales / maxSales) * chartH);
    return `
      <rect x="${gx + 6}" y="${18 + chartH - hT}" width="${slotW * 0.36}" height="${hT}" fill="#cbd5e1" rx="3"></rect>
      <rect x="${gx + 6 + slotW * 0.4}" y="${18 + chartH - hA}" width="${slotW * 0.36}" height="${hA}" fill="#0f766e" rx="3"></rect>
      <text x="${gx + slotW / 2}" y="${svgH - 8}" text-anchor="middle" font-size="11" fill="#475569">${x.m}月</text>
    `;
  }).join('');

  const totSales = months.reduce((s, x) => s + x.sales, 0);
  const totSalesT = months.reduce((s, x) => s + x.salesT, 0);

  el.innerHTML = `
    <article class="cat-card">
      <header class="cat-header"><h2 class="cat-title">${escHtml(year)}年 月別売上推移（灰：目標 ／ 緑：実績）</h2></header>
      <div class="cat-body">
        <div class="chart-wrap">
          <svg viewBox="0 0 ${svgW} ${svgH}" width="100%" style="max-width:760px;min-width:460px;display:block;margin:0 auto;">
            <line x1="${padL}" y1="${18 + chartH}" x2="${svgW - padL}" y2="${18 + chartH}" stroke="#94a3b8" stroke-width="1" />
            ${bars}
          </svg>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>月</th>
                <th class="num">売上目標</th>
                <th class="num">売上実績</th>
                <th class="num">達成率</th>
                <th class="num">行コール</th>
                <th class="num">個別モノレコ</th>
                <th class="num">納車納品</th>
                <th class="num">発注合計</th>
              </tr>
            </thead>
            <tbody>
              ${months.map(x => `
                <tr>
                  <td>${x.m}月</td>
                  <td class="num">${x.salesT ? fmtYen(x.salesT) : '-'}</td>
                  <td class="num"><strong>${fmtYen(x.sales)}</strong></td>
                  <td class="num">${x.salesT ? Math.round((x.sales / x.salesT) * 100) + '%' : '-'}</td>
                  <td class="num">${fmtNum(x.call)}人</td>
                  <td class="num">${fmtYen(x.monoK)}</td>
                  <td class="num">${fmtYen(x.deliv)}</td>
                  <td class="num">${fmtYen(x.order)}</td>
                </tr>
              `).join('')}
              <tr class="total-row">
                <td>年間合計</td>
                <td class="num">${totSalesT ? fmtYen(totSalesT) : '-'}</td>
                <td class="num">${fmtYen(totSales)}</td>
                <td class="num">${totSalesT ? Math.round((totSales / totSalesT) * 100) + '%' : '-'}</td>
                <td class="num">${fmtNum(months.reduce((s, x) => s + x.call, 0))}人</td>
                <td class="num">${fmtYen(months.reduce((s, x) => s + x.monoK, 0))}</td>
                <td class="num">${fmtYen(months.reduce((s, x) => s + x.deliv, 0))}</td>
                <td class="num">${fmtYen(months.reduce((s, x) => s + x.order, 0))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </article>
  `;
}

/* =========================================================
 * 起動
 * ========================================================= */
document.addEventListener('DOMContentLoaded', initLoginScreen);
