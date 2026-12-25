/**
 * バルバワークス 業務数値管理システム v2.7 — フロントエンド (app.js)
 *
 * 【最初に設定する場所】
 * 下の DEFAULT_GAS_API_URL に、Google Apps Script をウェブアプリとしてデプロイした際の
 * URL（末尾が /exec のもの）を貼り付けて GitHub Pages にアップロードしてください。
 */
const DEFAULT_GAS_API_URL = 'https://script.google.com/macros/s/AKfycbw9ISVjfwFrJ7wYF-IE3HGk03cs8yfEZVVvwbAgSuh6wEb5G9bEqyS9TzEhk-pH1gzX/exec';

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

const CATEGORY_ORDER = [
  '売上', '来店', '接客', '納車納品', '行コール', 'イベント',
  '販売企画', '販売イベント', 'レコメンド', 'サポロー', '成る活',
  'SNS', '販売準備', 'サービス準備', '工房', 'ストコン',
  'クレーム', '会計', 'スケジュール'
];

const STORE_COLORS = {
  '🟦フクイ': '#2563EB',    // 青
  '🟧イシカワ': '#EA580C',  // オレンジ
  '🟨タカオカ': '#EAB308',  // 黄色（見やすいゴールドイエロー）
  '🟪ウェブ': '#172554',    // 濃紺
  '◼️本社': '#334155'
};

const STAFF_COLORS = {
  // 🟦フクイ（青系）
  '三好': '#1D4ED8',
  '黒川': '#3B82F6',
  '寺本': '#0284C7',
  // 🟧イシカワ（オレンジ系）
  '和郎': '#C2410C',
  '橋本': '#F97316',
  '智子': '#FB923C',
  // 🟨タカオカ（黄色系・見やすいゴールド/アンバー）
  '正一': '#CA8A04',
  'みどり': '#EAB308',
  // 🟪ウェブ / 谷江（濃紺）
  '谷江': '#172554',
  'BOSS': '#334155'
};

function getCategoryRank(cat) {
  const idx = CATEGORY_ORDER.indexOf(String(cat || '').trim());
  return idx >= 0 ? idx : 999;
}

function sortByCategoryOrder(list) {
  return list.sort((a, b) => {
    const ca = getCategoryRank(a.category);
    const cb = getCategoryRank(b.category);
    if (ca !== cb) return ca - cb;
    return Number(a.sort_order || 0) - Number(b.sort_order || 0);
  });
}

function getStoreColor(store) {
  return STORE_COLORS[store] || '#0f766e';
}

function getStaffColor(staff, store) {
  if (STAFF_COLORS[staff]) return STAFF_COLORS[staff];
  if (store && STORE_COLORS[store]) return STORE_COLORS[store];
  return '#475569';
}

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
  inputCallEvents: [],
  inputWeekCallSummary: null,
  inputMonthSalesProgress: null,
  inputCashSummary: null,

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
  compareYear: '',
  staffComparePeriod: 'week',
  staffCompareWeekKey: '',
  staffCompareMonthKey: '',
  staffCompareYear: '',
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

function getMonthEndDate(ym) {
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m) return `${ym}-31`;
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${pad2(m)}-${pad2(lastDay)}`;
}

function getTodayYMD() {
  return formatDateYMD(new Date());
}

function getWeekdayJP(ymd) {
  const names = ['日', '月', '火', '水', '木', '金', '土'];
  return names[parseYMD(ymd).getDay()];
}

function fmtShortDate(ymd) {
  if (!ymd) return '未設定';
  const parts = String(ymd).split('-');
  if (parts.length < 3) return ymd;
  return `${Number(parts[1])}/${Number(parts[2])}(${getWeekdayJP(ymd)})`;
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
  const lastDay = new Date(y, m - 1, 0);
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
  const match = trimmed.match(/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/);
  if (match) return match[0];
  return trimmed;
}

function buildEventKey(name, eventDate) {
  return `${String(name || '').trim()}|${String(eventDate || '').trim()}`;
}

function getEventStatusBadge(ev, refDate) {
  if (!refDate) return '';
  if (ev.eventDate && refDate === ev.eventDate) {
    return '<span class="badge badge-ok">本日開催</span>';
  }
  if (ev.callEndDate && refDate === ev.callEndDate) {
    return '<span class="badge badge-warn">本日締切</span>';
  }
  if (ev.eventDate && refDate > ev.eventDate) {
    return '<span class="badge badge-muted">開催済み</span>';
  }
  if (ev.callEndDate && refDate > ev.callEndDate) {
    return '<span class="badge badge-info">締切後・開催待ち</span>';
  }
  if (ev.callStartDate && refDate >= ev.callStartDate) {
    return '<span class="badge badge-teal">コール期間中</span>';
  }
  if (ev.callStartDate && refDate < ev.callStartDate) {
    return '<span class="badge badge-muted">開始前</span>';
  }
  return '';
}

function isEventInCallPeriod(ev, dateStr) {
  if (!dateStr) return false;
  const start = String(ev.callStartDate || '').trim();
  const end = String(ev.callEndDate || '').trim();
  if (start && end) {
    return dateStr >= start && dateStr <= end;
  }
  if (start && !end) {
    return dateStr >= start && (!ev.eventDate || dateStr <= ev.eventDate);
  }
  if (!start && end) {
    return dateStr <= end;
  }
  return false;
}

function isEventCallPeriodOverlapsRange(ev, startYmd, endYmd) {
  const start = String(ev.callStartDate || '').trim();
  const end = String(ev.callEndDate || '').trim();
  if (start && end) {
    return start <= endYmd && end >= startYmd;
  }
  if (start && !end) {
    const effEnd = ev.eventDate || '9999-12-31';
    return start <= endYmd && effEnd >= startYmd;
  }
  if (!start && end) {
    return end >= startYmd;
  }
  return false;
}

function isEventHeldInRange(ev, startYmd, endYmd) {
  return !!(ev.eventDate && ev.eventDate >= startYmd && ev.eventDate <= endYmd);
}

function isEventActiveInRange(ev, startYmd, endYmd) {
  if (isEventHeldInRange(ev, startYmd, endYmd)) return true;
  if (isEventCallPeriodOverlapsRange(ev, startYmd, endYmd)) return true;
  return false;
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
 * GAS API 通信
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
  const curYear = String(new Date().getFullYear());
  state.compareWeekKey = weekKey;
  state.compareMonthKey = ym;
  state.compareYear = curYear;
  state.staffCompareWeekKey = weekKey;
  state.staffCompareMonthKey = ym;
  state.staffCompareYear = curYear;
  state.annualYear = curYear;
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
      state.config = ensureConfigV25(res.config);
      state.items = ensureVirtualItems((res.items || []).sort((a, b) => Number(a.sort_order) - Number(b.sort_order)));
      state.targets = ensureVirtualTargets((res.targets || []).sort((a, b) => Number(a.sort_order) - Number(b.sort_order)));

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

  const savedSession = parseJsonSafe(sessionStorage.getItem(STORAGE_KEYS.SESSION), null);
  if (savedSession && savedSession.passcode && (savedSession.apiUrl || DEFAULT_GAS_API_URL)) {
    state.apiUrl = sanitizeApiUrl(savedSession.apiUrl || DEFAULT_GAS_API_URL);
    state.passcode = savedSession.passcode;
    state.store = savedSession.store;
    state.staff = savedSession.staff;
    showLoading('セッション復元中...');
    apiCall('bootstrap')
      .then(res => {
        state.config = ensureConfigV25(res.config);
        state.items = ensureVirtualItems((res.items || []).sort((a, b) => Number(a.sort_order) - Number(b.sort_order)));
        state.targets = ensureVirtualTargets((res.targets || []).sort((a, b) => Number(a.sort_order) - Number(b.sort_order)));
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
  tabs.push({ id: 'compare', label: 'ストア比較', shortLabel: '店舗比' });
  tabs.push({ id: 'staff-compare', label: 'スタッフ比較', shortLabel: '個人比' });
  tabs.push({ id: 'annual', label: '年間レビュー', shortLabel: '年間' });

  const desk = document.getElementById('desktopNav');
  const bot = document.getElementById('bottomNav');

  desk.innerHTML = tabs.map(t => `<button type="button" data-tab="${t.id}">${t.label}</button>`).join('');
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

  document.getElementById('inputPeriodTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-period]');
    if (!btn) return;
    state.inputPeriod = btn.dataset.period;
    document.querySelectorAll('#inputPeriodTabs .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadInputTab();
  });

  document.getElementById('btnSaveActuals').addEventListener('click', handleSaveActuals);

  document.getElementById('targetPeriodTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-period]');
    if (!btn) return;
    state.targetPeriod = btn.dataset.period;
    document.querySelectorAll('#targetPeriodTabs .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadTargetTab();
  });

  document.getElementById('btnSaveTargets').addEventListener('click', handleSaveTargets);

  document.getElementById('weekReportStore').addEventListener('change', (e) => {
    state.weekReportStore = e.target.value;
    loadWeekReportTab();
  });
  document.getElementById('monthReportStore').addEventListener('change', (e) => {
    state.monthReportStore = e.target.value;
    loadMonthReportTab();
  });

  document.getElementById('comparePeriodTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-period]');
    if (!btn) return;
    state.comparePeriod = btn.dataset.period;
    document.querySelectorAll('#comparePeriodTabs .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadCompareTab();
  });

  document.getElementById('staffComparePeriodTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-period]');
    if (!btn) return;
    state.staffComparePeriod = btn.dataset.period;
    document.querySelectorAll('#staffComparePeriodTabs .seg-btn').forEach(b => b.classList.toggle('active', b === btn));
    loadStaffCompareTab();
  });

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
  if (tabId === 'staff-compare') loadStaffCompareTab();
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
  } else if (mode === 'year') {
    const curY = Number(currentVal) || new Date().getFullYear();
    const baseY = new Date().getFullYear();
    const years = [baseY - 2, baseY - 1, baseY, baseY + 1];
    if (!years.includes(curY)) years.push(curY);
    years.sort((a, b) => a - b);
    el.innerHTML = `
      <button type="button" class="btn btn-secondary btn-sm" data-step="-1">前年</button>
      <select style="width:auto;min-width:104px;">${years.map(y => `<option value="${y}"${y === curY ? ' selected' : ''}>${y}年</option>`).join('')}</select>
      <button type="button" class="btn btn-secondary btn-sm" data-step="1">翌年</button>
      <button type="button" class="btn btn-secondary btn-sm" data-today="1">今年</button>
    `;
    el.querySelector('select').addEventListener('change', e => { if (e.target.value) onChange(String(e.target.value)); });
    el.querySelectorAll('button[data-step]').forEach(b =>
      b.addEventListener('click', () => onChange(String(curY + Number(b.dataset.step))))
    );
    el.querySelector('button[data-today]').addEventListener('click', () => onChange(String(new Date().getFullYear())));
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
 * タブ1：実績入力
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
    state.inputCallEvents = res.callEvents || [];
    state.inputWeekCallSummary = res.weekCallSummary || null;
    state.inputMonthSalesProgress = res.monthSalesProgress || null;
    state.inputCashSummary = res.cashSummary || null;
    renderInputForm();
    document.getElementById('inputSaveStatus').textContent = '読み込み完了';
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function ensureConfigV25(cfg) {
  const out = Object.assign({}, cfg || {});
  const defaultVisits = [
    '男性新規顧客', '男性新規購入顧客', '男性流動顧客', '男性レギュラー顧客', '男性固定レーサー顧客', '男性固定レイダー顧客', '男性固定ライダー顧客',
    '女性新規顧客', '女性新規購入顧客', '女性流動顧客', '女性レギュラー顧客', '女性固定レーサー顧客', '女性固定レイダー顧客', '女性固定ライダー顧客'
  ];
  const defaultSegs = [
    '新規顧客', '新規購入顧客', '流動顧客', 'レギュラー顧客', '固定レーサー顧客', '固定レイダー顧客', '固定ライダー顧客'
  ];

  let vg = Array.isArray(out.visitGenders) ? out.visitGenders.slice() : [];
  if (!vg.length) {
    vg = defaultVisits;
  } else {
    if (!vg.includes('男性レギュラー顧客')) {
      const idx = vg.indexOf('男性流動顧客');
      if (idx >= 0) vg.splice(idx + 1, 0, '男性レギュラー顧客');
      else vg.push('男性レギュラー顧客');
    }
    if (!vg.includes('女性レギュラー顧客')) {
      const idx = vg.indexOf('女性流動顧客');
      if (idx >= 0) vg.splice(idx + 1, 0, '女性レギュラー顧客');
      else vg.push('女性レギュラー顧客');
    }
  }
  out.visitGenders = vg;

  let seg = Array.isArray(out.customerSegments) ? out.customerSegments.slice() : [];
  if (!seg.length) {
    seg = defaultSegs;
  } else if (!seg.includes('レギュラー顧客')) {
    const idx = seg.indexOf('流動顧客');
    if (idx >= 0) seg.splice(idx + 1, 0, 'レギュラー顧客');
    else seg.push('レギュラー顧客');
  }
  out.customerSegments = seg;
  out.cashTargetAmount = Number(out.cashTargetAmount) || 10000000;
  return out;
}

function calcAreaFollowerRate(totalVal, areaVal) {
  const t = Number(totalVal);
  const a = Number(areaVal);
  if (!t || isNaN(t) || t <= 0 || areaVal === '' || areaVal === null || areaVal === undefined || isNaN(a)) {
    return null;
  }
  return ((a / t) * 100).toFixed(1);
}

function parseSalesGoalRecord(storeRec) {
  if (!storeRec) {
    return {
      mustReach: '',
      satisfaction: '',
      carryover: '',
      goalMustReach: '',
      goalSatisfaction: '',
      staffTotal: '',
      staffs: {},
      other: '',
      hasAny: false
    };
  }
  const det = parseJsonSafe(storeRec.detail_json, {}) || {};
  const hasNewSchema = det.mustReach !== undefined || det.satisfaction !== undefined || det.carryover !== undefined;

  const toNumOrEmpty = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v))) ? '' : Number(v);

  let mustReach = hasNewSchema ? toNumOrEmpty(det.mustReach) : toNumOrEmpty(storeRec.total_number);
  let satisfaction = hasNewSchema ? toNumOrEmpty(det.satisfaction) : toNumOrEmpty(storeRec.total_number_2);
  let carryover = hasNewSchema ? toNumOrEmpty(det.carryover) : '';
  const staffs = (det && typeof det.staffs === 'object' && det.staffs) ? det.staffs : {};
  const other = toNumOrEmpty(det.other);
  const staffTotal = det.staffTotal !== undefined ? toNumOrEmpty(det.staffTotal) : '';

  const carryN = carryover === '' ? 0 : carryover;
  const goalMustReach = mustReach !== '' ? (mustReach + carryN) : '';
  const goalSatisfaction = satisfaction !== '' ? (satisfaction + carryN) : '';
  const hasAny = mustReach !== '' || satisfaction !== '' || carryover !== '' || staffTotal !== '';

  return {
    mustReach,
    satisfaction,
    carryover,
    goalMustReach,
    goalSatisfaction,
    staffTotal,
    staffs,
    other,
    hasAny
  };
}

function ensureVirtualItems(items) {
  const list = Array.isArray(items) ? items.map(it => Object.assign({}, it)) : [];

  const ensureById = (itemObj, afterId) => {
    if (list.some(it => it.item_id === itemObj.item_id)) return;
    const idx = afterId ? list.findIndex(it => it.item_id === afterId) : -1;
    if (idx >= 0) {
      itemObj.sort_order = Number(list[idx].sort_order) + 0.1;
      list.splice(idx + 1, 0, itemObj);
    } else {
      const maxS = list.reduce((m, x) => Math.max(m, Number(x.sort_order) || 0), 0);
      itemObj.sort_order = maxS + 1;
      list.push(itemObj);
    }
  };

  // v2.3: 週次行コールまとめ
  ensureById({
    item_id: 'call_week_summary',
    category: '行コール',
    item_name: '週次行コールまとめ',
    input_type: 'call_week_summary',
    unit: '人',
    scope_store: true,
    scope_staff: true,
    in_day: false,
    in_week: true,
    in_month: false,
    show_day: false,
    show_week: true,
    show_month: true,
    agg_week: 'call_week_summary',
    agg_month: 'call_week_summary',
    web_target: false,
    note: '週記入（自動集計）。その週(金〜木)の行コール実施人数のスタッフ毎積算とイベント毎の最終人数を表示'
  }, 'call_result');

  // v2.5: 日次クレームPDCA（週・月まとめにも対応）
  ensureById({
    item_id: 'claim_pdca',
    category: 'クレーム',
    item_name: 'PDCA',
    input_type: 'text',
    unit: '',
    scope_store: true,
    scope_staff: false,
    in_day: true,
    in_week: true,
    in_month: true,
    show_day: true,
    show_week: true,
    show_month: true,
    agg_week: 'list',
    agg_month: 'list',
    web_target: false,
    note: '日・週・月記入'
  }, 'claim_content');

  // v2.5: 週・月まとめPDCAが無いカテゴリーへ自動補完
  ensureById({
    item_id: 'sales_pdca',
    category: '売上',
    item_name: 'PDCA',
    input_type: 'text',
    unit: '',
    scope_store: true,
    scope_staff: false,
    in_day: false,
    in_week: true,
    in_month: true,
    show_day: false,
    show_week: true,
    show_month: true,
    agg_week: 'list',
    agg_month: 'list',
    web_target: true,
    note: '週・月まとめPDCA'
  }, 'sales_profit_rate');

  ensureById({
    item_id: 'visit_pdca',
    category: '来店',
    item_name: 'PDCA',
    input_type: 'text',
    unit: '',
    scope_store: true,
    scope_staff: false,
    in_day: false,
    in_week: true,
    in_month: true,
    show_day: false,
    show_week: true,
    show_month: true,
    agg_week: 'list',
    agg_month: 'list',
    web_target: false,
    note: '週・月まとめPDCA'
  }, 'visit_gender');

  ensureById({
    item_id: 'storecon_pdca',
    category: 'ストコン',
    item_name: 'PDCA',
    input_type: 'text',
    unit: '',
    scope_store: true,
    scope_staff: false,
    in_day: false,
    in_week: true,
    in_month: true,
    show_day: false,
    show_week: true,
    show_month: true,
    agg_week: 'list',
    agg_month: 'list',
    web_target: false,
    note: '週・月まとめPDCA'
  }, 'storecon_other');

  ensureById({
    item_id: 'acc_pdca',
    category: '会計',
    item_name: 'PDCA',
    input_type: 'text',
    unit: '',
    scope_store: true,
    scope_staff: false,
    in_day: false,
    in_week: true,
    in_month: true,
    show_day: false,
    show_week: true,
    show_month: true,
    agg_week: 'list',
    agg_month: 'list',
    web_target: false,
    note: '週・月まとめPDCA'
  }, 'acc_cash');

  // 既存PDCA項目をすべて週次・月次まとめPDCA対応へ自動正規化（成る活PDCAは日次も有効化）
  // v2.6: 現預金(acc_cash)を週1→月1記入へ自動正規化（旧シート互換）
  list.forEach(it => {
    if (it.item_id === 'acc_cash') {
      it.in_day = false;
      it.in_week = false;
      it.in_month = true;
      it.show_day = false;
      it.show_week = true;
      it.show_month = true;
      it.agg_week = 'cash_status';
      it.agg_month = 'cash_status';
    } else if (it.item_id === 'narukatsu_pdca') {
      it.in_day = true;
      it.in_week = true;
      it.in_month = true;
      it.show_day = true;
      it.show_week = true;
      it.show_month = true;
    } else if (String(it.item_id || '').endsWith('_pdca')) {
      it.in_week = true;
      it.in_month = true;
      it.show_week = true;
      it.show_month = true;
      if (it.item_id === 'sns_pdca') it.show_day = true;
    }
  });

  return sortByCategoryOrder(list);
}

function ensureVirtualTargets(targets) {
  // v2.4/v2.5互換: 発注金額目安(t_acc_order)を除外し、在庫金額目標(t_acc_inventory)と売上目標(満足/必達/繰越)を保証する
  const list = (Array.isArray(targets) ? targets : [])
    .filter(t => t.target_id !== 't_acc_order')
    .map(t => {
      const copy = Object.assign({}, t);
      if (copy.target_id === 't_sales_total') {
        copy.ui_type = 'sales_goal_targets';
      }
      return copy;
    });

  const hasInv = list.some(t => t.target_id === 't_acc_inventory');
  if (!hasInv) {
    const maxSort = list.reduce((m, t) => Math.max(m, Number(t.sort_order) || 0), 0);
    list.push({
      target_id: 't_acc_inventory',
      sort_order: maxSort + 1,
      category: '会計',
      item_name: '在庫金額',
      ui_type: 'simple_number',
      unit: '円',
      scope_store: true,
      scope_staff: false,
      in_week: true,
      in_month: true,
      linked_actual_id: 'acc_inventory',
      linked_actual_id_2: '',
      web_target: false,
      config_json: '{}',
      note: '週・月の在庫金額目標'
    });
  }
  return sortByCategoryOrder(list);
}

function getCashTargetAmount() {
  return (state.config && Number(state.config.cashTargetAmount) > 0)
    ? Number(state.config.cashTargetAmount)
    : 10000000;
}

function fmtManYenShort(val) {
  const n = Number(val) || 0;
  if (Math.abs(n) >= 10000) {
    const man = n / 10000;
    return (Number.isInteger(man) ? man.toLocaleString('ja-JP') : man.toFixed(1)) + '万円';
  }
  return fmtYen(n);
}

function buildCashBarChartHtml(opts) {
  const target = Number(opts.target) || getCashTargetAmount();
  const baseCash = (opts.baseCash !== null && opts.baseCash !== undefined && opts.baseCash !== '' && !isNaN(Number(opts.baseCash)))
    ? Number(opts.baseCash)
    : null;
  const usedAmount = Math.max(0, Number(opts.usedAmount) || 0);
  const remaining = baseCash !== null ? (baseCash - usedAmount) : null;
  const baseCashMonth = opts.baseCashMonth || '';
  const isFallbackMonth = !!opts.isFallbackMonth;
  const contextLabel = opts.contextLabel || '';
  const usedSubText = opts.usedSubText || '';

  let statusBadge = '<span class="badge badge-warn">月次現預金 未記入</span>';
  let remCls = 'warn';
  let remBoxCls = '';
  let barRemCls = 'rem-warn';
  let pctStr = '-';
  let diffStr = '';

  if (remaining !== null) {
    const pct = target > 0 ? ((remaining / target) * 100) : 0;
    pctStr = `${pct.toFixed(1)}%`;
    const diff = remaining - target;
    diffStr = diff >= 0 ? `目標比 +${fmtYen(diff)}` : `目標まであと ${fmtYen(Math.abs(diff))}`;
    if (remaining >= target) {
      statusBadge = '<span class="badge badge-ok">目標1,000万円 達成</span>';
      remCls = 'pos';
      remBoxCls = 'highlight';
      barRemCls = 'rem-ok';
    } else if (remaining <= 0) {
      statusBadge = '<span class="badge badge-warn" style="background:var(--danger-bg);color:var(--danger);border-color:#fecaca;">残高不足（0円以下）</span>';
      remCls = 'neg';
      remBoxCls = 'danger';
      barRemCls = 'rem-danger';
    } else if (pct >= 70) {
      statusBadge = `<span class="badge badge-teal">目標比 ${pct.toFixed(1)}%</span>`;
      remCls = 'teal';
      remBoxCls = 'highlight';
      barRemCls = 'rem-teal';
    } else {
      statusBadge = `<span class="badge badge-warn">目標比 ${pct.toFixed(1)}%</span>`;
      remCls = 'warn';
      barRemCls = 'rem-warn';
    }
  }

  // 横棒グラフの最大スケール算出（1,000万円ラインが常に収まるように余白確保）
  const maxVal = Math.max(target, baseCash || 0, Math.max(0, remaining || 0), usedAmount);
  const scaleMax = Math.ceil((maxVal * 1.12) / 1000000) * 1000000 || 12000000;
  const toPct = (v) => Math.min(100, Math.max(0, (Math.max(0, Number(v) || 0) / scaleMax) * 100));
  const targetPct = toPct(target);
  const basePct = baseCash !== null ? toPct(baseCash) : 0;
  const usedPct = toPct(usedAmount);
  const remPct = remaining !== null ? toPct(remaining) : 0;

  // ラベルが端に寄りすぎないようクランプ
  const labelLeftPct = Math.min(86, Math.max(14, targetPct));

  const baseSub = baseCash !== null
    ? (isFallbackMonth ? `${baseCashMonth}月記録（当月未記入のため参照）` : `${baseCashMonth || opts.baseYm || ''}月 基準現預金`)
    : '「月次記入」の現預金で登録';

  const noteHtml = baseCash === null
    ? `<div class="cash-hbar-note">※「実績入力」→「月次記入」の「会計：現預金」に月1回残高を記入すると、発注使用額をマイナスした残高と横棒グラフが自動反映されます。</div>`
    : (isFallbackMonth
      ? `<div class="cash-hbar-note">※当月の現預金が未記入のため、直近記録（${escHtml(baseCashMonth)}）を基準に当月の発注使用額を差し引いています。</div>`
      : '');

  return `
    <div class="cash-chart-card">
      <div class="cash-chart-head">
        <div class="cash-chart-title">現預金残高（発注差引後）${contextLabel ? ` — ${escHtml(contextLabel)}` : ''}</div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <span class="badge badge-muted">一律目標：${fmtManYenShort(target)}</span>
          ${statusBadge}
        </div>
      </div>

      <div class="cash-chart-metrics">
        <div class="cash-metric-box">
          <div class="cash-metric-lbl">現預金（月次基準）</div>
          <div class="cash-metric-val">${baseCash !== null ? fmtYen(baseCash) : '未記入'}</div>
          <div class="cash-metric-sub">${escHtml(baseSub)}</div>
        </div>
        <div class="cash-metric-box">
          <div class="cash-metric-lbl">発注使用額（マイナス）</div>
          <div class="cash-metric-val warn">-${fmtYen(usedAmount)}</div>
          <div class="cash-metric-sub">${escHtml(usedSubText || '当月発注累計')}</div>
        </div>
        <div class="cash-metric-box ${remBoxCls}">
          <div class="cash-metric-lbl">発注差引後 現預金残高</div>
          <div class="cash-metric-val ${remCls}">${remaining !== null ? fmtYen(remaining) : '算出待ち'}</div>
          <div class="cash-metric-sub">${escHtml(diffStr || '基準現預金 − 発注使用額')}</div>
        </div>
        <div class="cash-metric-box">
          <div class="cash-metric-lbl">目標 ${fmtManYenShort(target)} 達成率</div>
          <div class="cash-metric-val ${remCls}">${pctStr}</div>
          <div class="cash-metric-sub">目標：${fmtYen(target)}</div>
        </div>
      </div>

      <div class="cash-hbar-wrap">
        <div class="cash-hbar-target-label" style="left:${labelLeftPct.toFixed(1)}%;">目標 ${fmtManYenShort(target)}</div>
        <div class="cash-hbar-rows">
          <div class="cash-hbar-row">
            <div class="cash-hbar-row-top">
              <span class="cash-hbar-name">現預金（月次基準）</span>
              <span class="cash-hbar-num">${baseCash !== null ? fmtYen(baseCash) : '未記入'}</span>
            </div>
            <div class="cash-hbar-track">
              <div class="cash-hbar-fill base" style="width:${basePct.toFixed(1)}%;"></div>
              <div class="cash-hbar-target-line" style="left:${targetPct.toFixed(1)}%;"></div>
            </div>
          </div>

          <div class="cash-hbar-row">
            <div class="cash-hbar-row-top">
              <span class="cash-hbar-name">発注使用額（マイナス）</span>
              <span class="cash-hbar-num" style="color:var(--warn);">-${fmtYen(usedAmount)}</span>
            </div>
            <div class="cash-hbar-track">
              <div class="cash-hbar-fill used" style="width:${usedPct.toFixed(1)}%;"></div>
              <div class="cash-hbar-target-line" style="left:${targetPct.toFixed(1)}%;"></div>
            </div>
          </div>

          <div class="cash-hbar-row">
            <div class="cash-hbar-row-top">
              <span class="cash-hbar-name">発注差引後 現預金残高</span>
              <span class="cash-hbar-num" style="color:${remaining !== null && remaining <= 0 ? 'var(--danger)' : (remaining !== null && remaining >= target ? 'var(--ok)' : 'var(--teal)')};">${remaining !== null ? fmtYen(remaining) : '未記入'}</span>
            </div>
            <div class="cash-hbar-track">
              <div class="cash-hbar-fill ${barRemCls}" style="width:${remPct.toFixed(1)}%;"></div>
              <div class="cash-hbar-target-line" style="left:${targetPct.toFixed(1)}%;"></div>
            </div>
          </div>
        </div>
        <div class="cash-hbar-axis">
          <span>0円</span>
          <span>${fmtManYenShort(Math.round(scaleMax / 2))}</span>
          <span>${fmtManYenShort(scaleMax)}</span>
        </div>
      </div>
      ${noteHtml}
    </div>
  `;
}

function buildDailyCashChartFromInput(todayOrderSum) {
  const cs = state.inputCashSummary || {};
  const priorOrders = Number(cs.monthOrdersBeforeDate) || 0;
  const todayVal = Math.max(0, Number(todayOrderSum) || 0);
  const usedTotal = priorOrders + todayVal;
  return buildCashBarChartHtml({
    target: cs.targetAmount || getCashTargetAmount(),
    baseCash: cs.baseCash !== undefined ? cs.baseCash : null,
    baseCashMonth: cs.baseCashMonth || '',
    baseYm: state.inputMonth,
    isFallbackMonth: !!cs.isFallbackMonth,
    usedAmount: usedTotal,
    usedSubText: `前日まで -${fmtYen(priorOrders)} ＋ 本日入力 -${fmtYen(todayVal)}`,
    contextLabel: `${state.inputDate} 時点`
  });
}

function buildMonthlyCashInputChart(inputBaseCashVal) {
  const cs = state.inputCashSummary || {};
  const raw = String(inputBaseCashVal === null || inputBaseCashVal === undefined ? '' : inputBaseCashVal).trim();
  const baseVal = raw === '' ? null : Number(raw);
  const usedTotal = Number(cs.monthOrdersTotal) || 0;
  return buildCashBarChartHtml({
    target: cs.targetAmount || getCashTargetAmount(),
    baseCash: (baseVal !== null && !isNaN(baseVal)) ? baseVal : null,
    baseCashMonth: state.inputMonth,
    baseYm: state.inputMonth,
    isFallbackMonth: false,
    usedAmount: usedTotal,
    usedSubText: `${state.inputMonth}月 発注累計`,
    contextLabel: `${state.inputMonth}月 月次確認`
  });
}

function getVisibleItemsForInput() {
  const isWeb = state.store === '🟪ウェブ';
  const mode = state.inputPeriod;
  return state.items.filter(it => {
    if (isWeb && !it.web_target) return false;
    if (it.input_type === 'auto_sum') return false;
    if (mode === 'day') return !!it.in_day;
    if (mode === 'week') return !!it.in_week;
    if (mode === 'month') return !!it.in_month;
    return false;
  });
}

function findActual(itemId, staff = '') {
  return state.inputActuals.find(r => r.item_id === itemId && String(r.staff || '') === String(staff || '')) || null;
}

function buildCallEventsScheduleChipsHtml(events, refDate) {
  if (!events || !events.length) return '';
  return `<div class="target-chip-row">${events.map(ev => {
    const latestStr = ev.latestResult !== '' ? ` / 現在${fmtNum(ev.latestResult)}人` : '';
    const periodStr = (ev.callStartDate || ev.callEndDate)
      ? `（コール ${ev.callStartDate ? fmtShortDate(ev.callStartDate) : '?'}〜${ev.callEndDate ? fmtShortDate(ev.callEndDate) : '?'}）`
      : '';
    return `<span class="target-chip">${escHtml(ev.name)}｜開催:${escHtml(fmtShortDate(ev.eventDate))}${escHtml(periodStr)}｜目標:${ev.targetCount !== '' ? fmtNum(ev.targetCount) + '人' : '-'}${escHtml(latestStr)}</span>`;
  }).join('')}</div>`;
}

function buildTargetAboveHtml(category) {
  const catTargets = state.targets.filter(t => t.category === category && (state.store !== '🟪ウェブ' || t.web_target));
  const lines = [];

  catTargets.forEach(tDef => {
    const wRecs = state.inputTargets.filter(r => r.target_id === tDef.target_id && r.period_type === 'week');
    const mRecs = state.inputTargets.filter(r => r.target_id === tDef.target_id && r.period_type === 'month');
    const recList = wRecs.length ? wRecs : mRecs;
    const pLabel = wRecs.length ? '週目標' : (mRecs.length ? '月目標' : '');

    // 行コール結果人数：日次は行コール開始日〜締切日の期間内イベントのみ表示
    if (tDef.ui_type === 'call_event_targets' || tDef.target_id === 't_call_result') {
      const allTargetEvs = state.inputCallEvents.filter(ev => !ev.isManual);
      let targetEvs = [];
      let labelTxt = '[月目標] 本日の行コール対象イベント';
      if (state.inputPeriod === 'day') {
        targetEvs = allTargetEvs.filter(ev => isEventInCallPeriod(ev, state.inputDate));
      } else if (state.inputPeriod === 'week') {
        const weekEnd = addDays(state.inputWeekKey, 6);
        targetEvs = allTargetEvs.filter(ev => isEventActiveInRange(ev, state.inputWeekKey, weekEnd));
        labelTxt = '[月目標] 今週の行コール・開催対象イベント';
      } else {
        targetEvs = allTargetEvs.filter(ev =>
          ev.targetMonth === state.inputMonth ||
          isEventCallPeriodOverlapsRange(ev, `${state.inputMonth}-01`, getMonthEndDate(state.inputMonth))
        );
        labelTxt = '[月目標] 今月の行コール対象イベント';
      }
      if (targetEvs.length) {
        const refD = state.inputPeriod === 'day' ? state.inputDate : addDays(state.inputWeekKey, 6);
        const totT = targetEvs.reduce((s, ev) => s + (Number(ev.targetCount) || 0), 0);
        lines.push(`
          <div><strong>${labelTxt}</strong>（計 ${targetEvs.length}件 ／ 目標合計 <strong>${fmtNum(totT)}人</strong>）</div>
          ${buildCallEventsScheduleChipsHtml(targetEvs, refD)}
        `);
      }
      return;
    }

    // 売上目標（必達・満足・繰越＋当月累計進捗）
    if (tDef.ui_type === 'sales_goal_targets' || tDef.target_id === 't_sales_total') {
      const renderSalesLine = (list, lbl, showProgress) => {
        if (!list.length) return;
        const sRec = list.find(r => !r.staff) || list[0];
        const sg = parseSalesGoalRecord(sRec);
        const staffChips = list.filter(r => r.staff && r.total_number !== '').map(r => `${r.staff}: ${fmtYen(r.total_number)}`);
        const parts = [];
        if (sg.mustReach !== '') parts.push(`必達 <strong>${fmtYen(sg.mustReach)}</strong>`);
        if (sg.satisfaction !== '') parts.push(`満足 <strong>${fmtYen(sg.satisfaction)}</strong>`);
        if (sg.carryover !== '' && sg.carryover !== 0) parts.push(`繰越 <strong>${fmtYen(sg.carryover)}</strong>`);
        if (!parts.length && sg.staffTotal !== '') parts.push(`ストア合計 <strong>${fmtYen(sg.staffTotal)}</strong>`);
        let goalLine = '';
        if (sg.carryover !== '' && sg.carryover !== 0) {
          const gParts = [];
          if (sg.goalMustReach !== '') gParts.push(`必達+繰越 <strong>${fmtYen(sg.goalMustReach)}</strong>`);
          if (sg.goalSatisfaction !== '') gParts.push(`満足+繰越 <strong>${fmtYen(sg.goalSatisfaction)}</strong>`);
          if (gParts.length) goalLine = `<div>　└ ゴール合計：${gParts.join(' ／ ')}</div>`;
        }
        let progLine = '';
        if (showProgress && state.inputMonthSalesProgress) {
          const cur = Number(state.inputMonthSalesProgress.upToDate) || 0;
          const baseG = sg.carryover && sg.goalMustReach !== '' ? sg.goalMustReach : (sg.mustReach !== '' ? sg.mustReach : sg.satisfaction);
          const pct = (baseG && Number(baseG) > 0) ? `（達成率 ${Math.round((cur / Number(baseG)) * 100)}%）` : '';
          progLine = `<div>　└ 当月売上進捗（対象日まで）：<strong>${fmtYen(cur)}</strong>${pct}</div>`;
        }
        lines.push(`
          <div><strong>[${lbl}] 売上目標</strong>：${parts.length ? parts.join(' ／ ') : '未設定'}</div>
          ${goalLine}
          ${progLine}
          ${staffChips.length ? `<div class="target-chip-row">${staffChips.map(c => `<span class="target-chip">${escHtml(c)}</span>`).join('')}</div>` : ''}
        `);
      };
      if (state.inputPeriod === 'day') {
        renderSalesLine(mRecs, '月目標', true);
        renderSalesLine(wRecs, '週目標', false);
      } else if (state.inputPeriod === 'week') {
        renderSalesLine(wRecs, '週目標', false);
        renderSalesLine(mRecs, '月目標', true);
      } else {
        renderSalesLine(mRecs, '月目標', true);
      }
      return;
    }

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

  // イベントカテゴリーの上部にも月目標イベント予定（開催日・開始日・締切日・目標人数・最新結果）を自動表示
  if (category === 'イベント') {
    const targetEvs = state.inputCallEvents.filter(ev => !ev.isManual);
    if (targetEvs.length) {
      const weekEnd = addDays(state.inputWeekKey, 6);
      const relevant = state.inputPeriod === 'week'
        ? targetEvs.filter(ev => isEventActiveInRange(ev, state.inputWeekKey, weekEnd))
        : targetEvs.filter(ev => isEventInCallPeriod(ev, state.inputDate) || ev.eventDate === state.inputDate);
      if (relevant.length) {
        lines.push(`
          <div><strong>[月目標連携] 該当期間のイベント＆行コール予定</strong></div>
          ${buildCallEventsScheduleChipsHtml(relevant, state.inputDate)}
        `);
      }
    }
  }

  if (category === '会計') {
    lines.push(`<div><strong>[一律目標] 現預金</strong>：<strong>${fmtYen(getCashTargetAmount())}</strong>（各ストア一律）</div>`);
  }

  if (category === 'SNS') {
    const fRec = state.inputTargets.find(r => r.target_id === 't_sns_followers' && r.period_type === 'month' && !r.staff);
    const aRec = state.inputTargets.find(r => r.target_id === 't_sns_area_followers' && r.period_type === 'month' && !r.staff);
    if (fRec && aRec) {
      const rate = calcAreaFollowerRate(fRec.total_number, aRec.total_number);
      if (rate !== null) {
        lines.push(`<div><strong>[月目標] 目標エリアフォロワー割合（自動算出）</strong>：<strong>${rate}%</strong></div>`);
      }
    }
  }

  if (!catTargets.length && !lines.length) return '';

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

/* =========================================================
 * 行コールイベント別 結果入力（日次） & 週次イベント参加人数（自動反映）
 * ========================================================= */
function renderCallEventResultsBlock(it) {
  const noteHtml = it.note ? `<span class="item-note">${escHtml(it.note)}</span>` : '';
  const savedRec = findActual(it.item_id, '');
  const savedRows = parseJsonSafe(savedRec && savedRec.detail_value, []);
  const savedArr = Array.isArray(savedRows) ? savedRows : [];

  // 対象日が「行コール開始日〜行コール締切日」に含まれるイベントのみを月目標から抽出
  const targetEvents = state.inputCallEvents.filter(ev =>
    !ev.isManual && isEventInCallPeriod(ev, state.inputDate)
  );

  // 月目標イベントと当日保存済みデータをマージ
  const merged = [];
  const usedKeys = new Set();

  targetEvents.forEach(ev => {
    const found = savedArr.find(r => (r.eventKey && r.eventKey === ev.eventKey) || r.name === ev.name);
    usedKeys.add(ev.eventKey);
    merged.push({
      eventKey: ev.eventKey,
      name: ev.name,
      eventDate: ev.eventDate,
      callStartDate: ev.callStartDate,
      callEndDate: ev.callEndDate,
      targetCount: ev.targetCount,
      currentCount: found && found.currentCount !== undefined ? found.currentCount : '',
      memo: found ? (found.memo || '') : '',
      prevResult: ev.prevResult,
      prevDate: ev.prevDate,
      isManual: false
    });
  });

  // 当日保存済みのうち、月目標外（手動追加など）のイベントも復元
  savedArr.forEach(r => {
    const k = r.eventKey || buildEventKey(r.name, r.eventDate);
    if (!usedKeys.has(k) && String(r.name || '').trim()) {
      merged.push({
        eventKey: k,
        name: r.name,
        eventDate: r.eventDate || '',
        callStartDate: r.callStartDate || '',
        callEndDate: r.callEndDate || '',
        targetCount: r.targetCount !== undefined ? r.targetCount : '',
        currentCount: r.currentCount !== undefined ? r.currentCount : '',
        memo: r.memo || '',
        prevResult: '',
        prevDate: '',
        isManual: true
      });
    }
  });

  const curSum = merged.reduce((s, r) => s + (r.currentCount !== '' ? (Number(r.currentCount) || 0) : 0), 0);
  const tgtSum = merged.reduce((s, r) => s + (r.targetCount !== '' ? (Number(r.targetCount) || 0) : 0), 0);

  const cardsHtml = merged.length
    ? merged.map(ev => renderCallEventRowCard(ev)).join('')
    : `<div class="empty-note">この日（${escHtml(state.inputDate)}）が「行コール開始日〜行コール締切日」に含まれるイベントはありません。「目標設定（月次）」の「行コール結果人数」で開始日・締切日を設定すると、その期間中ここに自動表示されます。</div>`;

  return `
    <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="call_event_results">
      <div class="item-head">
        <div>
          <div class="item-label">${escHtml(it.item_name)}（イベント別）</div>
          ${noteHtml}
        </div>
        <div class="auto-sum-bar js-call-ev-sum-bar">
          <span>現在結果合計：<span class="auto-sum-val js-call-ev-cur-sum">${fmtNum(curSum)}</span>人</span>
          <span>／ 目標合計：<strong class="js-call-ev-tgt-sum">${fmtNum(tgtSum)}</strong>人</span>
        </div>
      </div>
      <div class="rows-list js-call-ev-list">
        ${cardsHtml}
      </div>
      <button type="button" class="btn btn-add js-add-manual-call-ev">＋ 予定外イベントを追加</button>
    </div>
  `;
}

function renderCallEventRowCard(ev) {
  const statusBadge = getEventStatusBadge(ev, state.inputDate);
  const pctStr = (ev.targetCount && Number(ev.targetCount) > 0 && ev.currentCount !== '')
    ? `${Math.round((Number(ev.currentCount) / Number(ev.targetCount)) * 100)}%`
    : '-';

  if (ev.isManual) {
    return `
      <div class="event-call-card js-call-ev-row" data-manual="1">
        <div class="event-call-head">
          <span class="row-idx-badge">手動追加イベント</span>
          <button type="button" class="btn btn-danger-outline js-remove-call-ev">削除</button>
        </div>
        <div class="detail-fields-grid">
          <div class="field-cell field-wide">
            <label>イベント名</label>
            <input type="text" class="js-cev-name" value="${escHtml(ev.name)}" placeholder="イベント名" />
          </div>
          <div class="field-cell">
            <label>イベント開催日</label>
            <input type="date" class="js-cev-date" value="${escHtml(ev.eventDate)}" />
          </div>
          <div class="field-cell">
            <label>目標人数（人）</label>
            <input type="number" inputmode="numeric" class="js-cev-target" value="${escHtml(ev.targetCount)}" placeholder="0" />
          </div>
          <div class="field-cell">
            <label>現在の結果人数（人）</label>
            <input type="number" inputmode="numeric" class="js-cev-current" value="${escHtml(ev.currentCount)}" placeholder="0" />
          </div>
          <div class="field-cell field-wide">
            <label>メモ（任意）</label>
            <input type="text" class="js-cev-memo" value="${escHtml(ev.memo)}" placeholder="進捗・残り声かけ予定など" />
          </div>
        </div>
      </div>
    `;
  }

  const prevHint = ev.prevResult !== ''
    ? `<div class="event-prev-hint">
         <span>前回記録（${escHtml(fmtShortDate(ev.prevDate))}）：<strong>${fmtNum(ev.prevResult)}人</strong></span>
         <button type="button" class="btn-mini-link js-copy-prev-count" data-prev="${escHtml(ev.prevResult)}">前回値を入力</button>
       </div>`
    : `<div class="event-prev-hint"><span>前回までの記録：なし</span></div>`;

  return `
    <div class="event-call-card js-call-ev-row"
         data-manual="0"
         data-event-key="${escHtml(ev.eventKey)}"
         data-name="${escHtml(ev.name)}"
         data-event-date="${escHtml(ev.eventDate)}"
         data-call-start="${escHtml(ev.callStartDate)}"
         data-call-end="${escHtml(ev.callEndDate)}"
         data-target-count="${escHtml(ev.targetCount)}">
      <div class="event-call-head">
        <div class="event-call-name">${escHtml(ev.name)}</div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          ${statusBadge}
          <span class="badge badge-teal">目標：${ev.targetCount !== '' ? fmtNum(ev.targetCount) + '人' : '未設定'}</span>
          <span class="badge badge-muted js-cev-rate">達成率：${pctStr}</span>
        </div>
      </div>
      <div class="event-schedule-row">
        <span class="schedule-pill">開催日：<strong>${escHtml(fmtShortDate(ev.eventDate))}</strong></span>
        <span class="schedule-pill">行コール開始：${escHtml(fmtShortDate(ev.callStartDate))}</span>
        <span class="schedule-pill">締切日：${escHtml(fmtShortDate(ev.callEndDate))}</span>
      </div>
      ${prevHint}
      <div class="event-call-inputs">
        <div class="field-cell">
          <label>現在の結果人数（人）</label>
          <div class="input-with-unit">
            <input type="number" min="0" inputmode="numeric" class="js-cev-current" value="${escHtml(ev.currentCount)}" placeholder="${ev.prevResult !== '' ? '前回 ' + ev.prevResult : '0'}" />
            <span class="unit-tag">人</span>
          </div>
        </div>
        <div class="field-cell" style="grid-column: span 2;">
          <label>進捗メモ（任意）</label>
          <input type="text" class="js-cev-memo" value="${escHtml(ev.memo)}" placeholder="例：返答待ち3名、残り要コールなど" />
        </div>
      </div>
    </div>
  `;
}

function calcAttendanceBadgeText(actualVal, expectedVal) {
  const hasActual = actualVal !== '' && actualVal !== null && actualVal !== undefined && !isNaN(Number(actualVal));
  const hasExp = expectedVal !== '' && expectedVal !== null && expectedVal !== undefined && !isNaN(Number(expectedVal));
  if (!hasActual) return '実参加 未記入';
  if (!hasExp) return '予定 未記録';
  const a = Number(actualVal);
  const e = Number(expectedVal);
  const diff = a - e;
  const diffStr = diff > 0 ? `+${diff}人` : `${diff}人`;
  const rateStr = e > 0 ? `${Math.round((a / e) * 100)}%` : '-';
  return `予定比 ${diffStr}（出席率 ${rateStr}）`;
}

function renderEventWeekParticipantsBlock(it) {
  const noteHtml = it.note ? `<span class="item-note">${escHtml(it.note)}</span>` : '';
  const weekStart = state.inputWeekKey;
  const weekEnd = addDays(weekStart, 6);

  const savedRec = findActual(it.item_id, '');
  const savedArr = parseJsonSafe(savedRec && savedRec.detail_value, []);
  const savedList = Array.isArray(savedArr) ? savedArr : [];

  // その週（金〜木）に開催日があるイベントを抽出
  const heldEvents = state.inputCallEvents.filter(ev => isEventHeldInRange(ev, weekStart, weekEnd));

  const merged = [];
  const usedKeys = new Set();

  heldEvents.forEach(ev => {
    const found = savedList.find(r => (r.eventKey && r.eventKey === ev.eventKey) || r.name === ev.name);
    usedKeys.add(ev.eventKey);
    // 参加予定人数＝行コール最終結果（最新記録があればそれを優先表示）
    const expectedCount = ev.latestResult !== ''
      ? Number(ev.latestResult)
      : (found && found.expectedCount !== undefined && found.expectedCount !== '' ? Number(found.expectedCount) : '');
    const callFinalDate = ev.latestDate || (found ? (found.callFinalDate || '') : '');
    // 実際に来た人数＝ユーザーが明示的に入力した値のみ復元（予定人数を勝手に入れない）
    const actualPart = (found && found.participants !== undefined && found.participants !== null && found.participants !== '')
      ? found.participants
      : '';

    merged.push({
      eventKey: ev.eventKey,
      name: ev.name,
      eventDate: ev.eventDate,
      callStartDate: ev.callStartDate,
      callEndDate: ev.callEndDate,
      targetCount: ev.targetCount,
      expectedCount: expectedCount,
      callFinalDate: callFinalDate,
      participants: actualPart,
      memo: found ? (found.memo || '') : '',
      isManual: false
    });
  });

  // 週次記入で手動追加された予定外イベントを復元
  savedList.forEach(r => {
    const k = r.eventKey || buildEventKey(r.name, r.eventDate);
    if (!usedKeys.has(k) && String(r.name || '').trim()) {
      const exp = (r.expectedCount !== undefined && r.expectedCount !== '')
        ? r.expectedCount
        : (r.callFinalCount !== undefined && r.callFinalCount !== '' ? r.callFinalCount : '');
      merged.push({
        eventKey: k,
        name: r.name,
        eventDate: r.eventDate || '',
        targetCount: r.targetCount !== undefined ? r.targetCount : '',
        expectedCount: exp,
        callFinalDate: r.callFinalDate || '',
        participants: (r.participants !== undefined && r.participants !== null) ? r.participants : '',
        memo: r.memo || '',
        isManual: true
      });
    }
  });

  const totalExpected = merged.reduce((s, r) => s + (r.expectedCount !== '' ? (Number(r.expectedCount) || 0) : 0), 0);
  const actualRows = merged.filter(r => r.participants !== '' && r.participants !== null && r.participants !== undefined);
  const totalActual = actualRows.reduce((s, r) => s + (Number(r.participants) || 0), 0);

  // 次週以降に開催予定のイベントを参考表示
  const upcoming = state.inputCallEvents.filter(ev =>
    !ev.isManual && !isEventHeldInRange(ev, weekStart, weekEnd) && ev.eventDate && ev.eventDate > weekEnd
  );

  const cardsHtml = merged.length
    ? merged.map(ev => renderWeekEventParticipantCard(ev)).join('')
    : `<div class="empty-note">この週（${escHtml(getWeekRangeLabel(weekStart))}）に開催日がある登録イベントはありません。予定外イベントがあれば下のボタンから追加できます。</div>`;

  const upcomingHtml = upcoming.length ? `
    <div style="margin-top:10px;padding:10px 12px;background:var(--surface-alt);border:1px solid var(--border-light);border-radius:8px;">
      <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:6px;">参考：翌週以降に開催予定のイベント（現在の行コール進捗）</div>
      ${buildCallEventsScheduleChipsHtml(upcoming, weekEnd)}
    </div>
  ` : '';

  const rateText = (actualRows.length && totalExpected > 0)
    ? `（出席率 ${Math.round((totalActual / totalExpected) * 100)}%）`
    : '';

  return `
    <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="event_week_participants">
      <div class="item-head">
        <div>
          <div class="item-label">${escHtml(it.item_name)}（行コール最終結果＝参加予定 ／ 実際に来た人数）</div>
          ${noteHtml}
        </div>
        <div class="auto-sum-bar js-wep-sum-bar">
          <span>参加予定合計：<strong class="js-wep-exp-total">${fmtNum(totalExpected)}</strong>人</span>
          <span>／ 実参加合計：<span class="auto-sum-val js-wep-total">${actualRows.length ? fmtNum(totalActual) : '-'}</span>人<span class="js-wep-rate-total">${rateText}</span></span>
        </div>
      </div>
      <div class="rows-list js-wep-list">
        ${cardsHtml}
      </div>
      <button type="button" class="btn btn-add js-add-manual-wep">＋ 予定外イベントを追加</button>
      ${upcomingHtml}
    </div>
  `;
}

function renderWeekEventParticipantCard(ev) {
  if (ev.isManual) {
    return `
      <div class="event-call-card js-wep-row" data-manual="1">
        <div class="event-call-head">
          <span class="row-idx-badge">手動追加イベント</span>
          <button type="button" class="btn btn-danger-outline js-remove-wep">削除</button>
        </div>
        <div class="detail-fields-grid">
          <div class="field-cell field-wide">
            <label>イベント名</label>
            <input type="text" class="js-wep-name" value="${escHtml(ev.name)}" placeholder="イベント名" />
          </div>
          <div class="field-cell">
            <label>開催日</label>
            <input type="date" class="js-wep-date" value="${escHtml(ev.eventDate)}" />
          </div>
          <div class="field-cell">
            <label>参加予定人数（人）</label>
            <input type="number" min="0" inputmode="numeric" class="js-wep-expected" value="${escHtml(ev.expectedCount)}" placeholder="0" />
          </div>
          <div class="field-cell">
            <label>実際に来た人数（人）</label>
            <input type="number" min="0" inputmode="numeric" class="js-wep-count" value="${escHtml(ev.participants)}" placeholder="実参加を入力" />
          </div>
          <div class="field-cell field-wide">
            <label>備考（飛び入り・欠席等）</label>
            <input type="text" class="js-wep-memo" value="${escHtml(ev.memo)}" placeholder="備考" />
          </div>
        </div>
      </div>
    `;
  }

  const hasExp = ev.expectedCount !== '' && ev.expectedCount !== null && ev.expectedCount !== undefined;
  const expText = hasExp
    ? `<strong>${fmtNum(ev.expectedCount)}人</strong>${ev.callFinalDate ? `（最終記録：${escHtml(fmtShortDate(ev.callFinalDate))}）` : ''}`
    : '日次行コール結果 未記録';
  const diffLabel = calcAttendanceBadgeText(ev.participants, ev.expectedCount);

  return `
    <div class="event-call-card js-wep-row"
         data-manual="0"
         data-event-key="${escHtml(ev.eventKey)}"
         data-name="${escHtml(ev.name)}"
         data-event-date="${escHtml(ev.eventDate)}"
         data-target-count="${escHtml(ev.targetCount)}"
         data-expected-count="${hasExp ? escHtml(ev.expectedCount) : ''}"
         data-call-final="${hasExp ? escHtml(ev.expectedCount) : ''}"
         data-call-final-date="${escHtml(ev.callFinalDate || '')}">
      <div class="event-call-head">
        <div class="event-call-name">${escHtml(ev.name)}</div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <span class="badge badge-ok">開催日：${escHtml(fmtShortDate(ev.eventDate))}</span>
          <span class="badge badge-teal">目標：${ev.targetCount !== '' ? fmtNum(ev.targetCount) + '人' : '-'}</span>
          <span class="badge badge-muted js-wep-diff">${escHtml(diffLabel)}</span>
        </div>
      </div>
      <div class="expected-count-banner">
        <div class="expected-count-info">
          <span class="expected-count-lbl">イベント参加予定人数（行コール最終結果）</span>
          <span class="expected-count-val">${expText}</span>
        </div>
        ${hasExp ? `<button type="button" class="btn-mini-link js-sync-call-final" data-final="${escHtml(ev.expectedCount)}">予定人数と同じを入力</button>` : ''}
      </div>
      <div class="event-call-inputs">
        <div class="field-cell">
          <label>実際に来た人数（実参加人数）</label>
          <div class="input-with-unit">
            <input type="number" min="0" inputmode="numeric" class="js-wep-count" value="${escHtml(ev.participants)}" placeholder="実際に来た人数を入力" />
            <span class="unit-tag">人</span>
          </div>
        </div>
        <div class="field-cell" style="grid-column: span 2;">
          <label>備考（当日飛び入り・キャンセル等）</label>
          <input type="text" class="js-wep-memo" value="${escHtml(ev.memo)}" placeholder="例：当日参加+1名、体調不良欠席1名など" />
        </div>
      </div>
    </div>
  `;
}

/* =========================================================
 * 週次新項目：行コールまとめ（スタッフ毎の日次積算＋イベント毎の最終人数）
 * ========================================================= */
function buildWeekCallSummaryHtml(summary, savedMemo = '', editable = false, itemId = 'call_week_summary', note = '') {
  const noteHtml = note ? `<span class="item-note">${escHtml(note)}</span>` : '';
  if (!summary || !Array.isArray(summary.weekDates)) {
    return `
      <div class="item-block" data-item-block="${escHtml(itemId)}" data-input-type="call_week_summary">
        <div class="item-head"><div><div class="item-label">週次行コールまとめ（スタッフ別積算・イベント別最終人数）</div>${noteHtml}</div></div>
        <div class="empty-note">週次行コール集計データが取得できませんでした（Code.gs を v2.3 に更新して再デプロイしてください）。</div>
      </div>
    `;
  }

  const dates = summary.weekDates;
  const staffTotals = summary.staffTotals || [];
  const otherTotal = Number(summary.otherTotal) || 0;
  const otherDaily = summary.otherDaily || {};
  const dailyTotals = summary.dailyTotals || {};
  const storeTotal = Number(summary.storeTotal) || 0;
  const storeTarget = summary.storeTarget;
  const events = summary.events || [];

  const dateHeaders = dates.map(d => {
    const md = `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    return `<th class="num" style="white-space:nowrap;">${md}<br><span style="font-size:10px;font-weight:600;">(${getWeekdayJP(d)})</span></th>`;
  }).join('');

  const staffRowsHtml = staffTotals.map(st => {
    const dayCells = dates.map(d => {
      const v = st.daily && st.daily[d] !== undefined ? Number(st.daily[d]) : null;
      return `<td class="num">${v !== null ? fmtNum(v) : '<span style="color:#cbd5e1;">-</span>'}</td>`;
    }).join('');
    const tVal = st.target !== '' && st.target !== undefined && st.target !== null ? Number(st.target) : null;
    const rate = (tVal && tVal > 0) ? `${Math.round((st.total / tVal) * 100)}%` : '-';
    return `
      <tr>
        <td style="white-space:nowrap;"><strong>${escHtml(st.staff)}</strong></td>
        ${dayCells}
        <td class="num"><strong>${fmtNum(st.total)}人</strong></td>
        <td class="num">${tVal !== null ? fmtNum(tVal) + '人' : '-'}</td>
        <td class="num">${rate}</td>
      </tr>
    `;
  }).join('');

  const otherRowHtml = otherTotal > 0 ? `
    <tr>
      <td style="white-space:nowrap;">店舗共通 / その他</td>
      ${dates.map(d => `<td class="num">${otherDaily[d] ? fmtNum(otherDaily[d]) : '<span style="color:#cbd5e1;">-</span>'}</td>`).join('')}
      <td class="num"><strong>${fmtNum(otherTotal)}人</strong></td>
      <td class="num">-</td>
      <td class="num">-</td>
    </tr>
  ` : '';

  const storeRate = (storeTarget !== '' && storeTarget !== null && storeTarget !== undefined && Number(storeTarget) > 0)
    ? `${Math.round((storeTotal / Number(storeTarget)) * 100)}%`
    : '-';

  const totalRowHtml = `
    <tr class="total-row">
      <td style="white-space:nowrap;">ストア合計</td>
      ${dates.map(d => `<td class="num">${dailyTotals[d] ? fmtNum(dailyTotals[d]) : '0'}</td>`).join('')}
      <td class="num">${fmtNum(storeTotal)}人</td>
      <td class="num">${storeTarget !== '' && storeTarget !== undefined && storeTarget !== null ? fmtNum(storeTarget) + '人' : '-'}</td>
      <td class="num">${storeRate}</td>
    </tr>
  `;

  // イベント毎の最終人数テーブル
  let eventsHtml = '';
  if (!events.length) {
    eventsHtml = `<div class="empty-note">今週（金〜木）に行コールが記録されたイベント・対象期間中のイベントはありません。</div>`;
  } else {
    const totT = Number(summary.targetTotal) || 0;
    const totF = Number(summary.finalTotal) || 0;
    const totRate = totT > 0 ? `${Math.round((totF / totT) * 100)}%` : '-';
    const evRows = events.map(ev => {
      const periodTxt = (ev.callStartDate || ev.callEndDate)
        ? `${ev.callStartDate ? fmtShortDate(ev.callStartDate) : '-'}〜${ev.callEndDate ? fmtShortDate(ev.callEndDate) : '-'}`
        : '-';
      let finalCell = '<span style="color:var(--text-light);">未記録</span>';
      if (ev.recordedInWeek) {
        finalCell = `<strong>${fmtNum(ev.weekFinalCount)}人</strong><div style="font-size:10px;color:var(--text-light);">最終:${escHtml(fmtShortDate(ev.weekFinalDate))}</div>`;
      } else if (ev.latestResult !== '') {
        finalCell = `<strong>${fmtNum(ev.latestResult)}人</strong><div style="font-size:10px;color:var(--warn);">前週時点(${escHtml(fmtShortDate(ev.latestDate))})</div>`;
      }
      const eff = ev.recordedInWeek ? ev.weekFinalCount : ev.latestResult;
      const rate = (ev.targetCount && Number(ev.targetCount) > 0 && eff !== '')
        ? `${Math.round((Number(eff) / Number(ev.targetCount)) * 100)}%`
        : '-';
      const tags = [];
      if (ev.heldInWeek) tags.push('<span class="badge badge-ok">開催週</span>');
      if (ev.inCallPeriod) tags.push('<span class="badge badge-teal">コール期間中</span>');
      if (!ev.recordedInWeek && ev.inCallPeriod) tags.push('<span class="badge badge-warn">今週未更新</span>');
      if (ev.recordedInWeek && !ev.inCallPeriod && !ev.heldInWeek) tags.push('<span class="badge badge-muted">今週記録あり</span>');

      return `
        <tr>
          <td><strong>${escHtml(ev.name)}</strong>${ev.weekFinalMemo ? `<div style="font-size:11px;color:var(--text-muted);">${escHtml(ev.weekFinalMemo)}</div>` : ''}</td>
          <td style="white-space:nowrap;">${escHtml(fmtShortDate(ev.eventDate))}</td>
          <td style="white-space:nowrap;font-size:12px;">${escHtml(periodTxt)}</td>
          <td class="num">${ev.targetCount !== '' ? fmtNum(ev.targetCount) + '人' : '-'}</td>
          <td class="num">${finalCell}</td>
          <td class="num">${rate}</td>
          <td><div style="display:flex;gap:4px;flex-wrap:wrap;">${tags.join('')}</div></td>
        </tr>
      `;
    }).join('');

    eventsHtml = `
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th>イベント名</th>
              <th>開催日</th>
              <th>コール期間</th>
              <th class="num">目標</th>
              <th class="num">最終人数</th>
              <th class="num">達成率</th>
              <th>ステータス</th>
            </tr>
          </thead>
          <tbody>
            ${evRows}
            <tr class="total-row">
              <td colspan="3">合計</td>
              <td class="num">${totT ? fmtNum(totT) + '人' : '-'}</td>
              <td class="num">${fmtNum(totF)}人</td>
              <td class="num">${totRate}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  const memoArea = editable
    ? `
      <div class="summary-memo-box">
        <label style="display:block;font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">週次行コール確認メモ（任意・「実績を保存する」で上記積算スナップショットとともに記録）</label>
        <textarea class="js-cws-memo" placeholder="例：〇〇イベントの締切前に追加フォロー実施、来週優先コール対象など">${escHtml(savedMemo)}</textarea>
      </div>
    `
    : (savedMemo ? `<div class="summary-memo-view"><strong>週次確認メモ：</strong><div style="white-space:pre-wrap;margin-top:2px;">${escHtml(savedMemo)}</div></div>` : '');

  return `
    <div class="item-block" data-item-block="${escHtml(itemId)}" data-input-type="call_week_summary">
      <div class="item-head">
        <div>
          <div class="item-label">週次行コールまとめ（スタッフ別の日次積算・イベント毎の最終人数）</div>
          ${noteHtml}
        </div>
        <div class="auto-sum-bar">
          <span>実施積算合計：<span class="auto-sum-val">${fmtNum(storeTotal)}</span>人</span>
          <span>／ 対象イベント：<strong>${events.length}</strong>件（最終人数計 <strong>${fmtNum(summary.finalTotal || 0)}</strong>人）</span>
        </div>
      </div>

      <div class="summary-sub-section">
        <div class="summary-sub-title">① スタッフ毎の日次積算（金〜木）</div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>スタッフ</th>
                ${dateHeaders}
                <th class="num">週積算</th>
                <th class="num">週目標</th>
                <th class="num">達成率</th>
              </tr>
            </thead>
            <tbody>
              ${staffRowsHtml}
              ${otherRowHtml}
              ${totalRowHtml}
            </tbody>
          </table>
        </div>
      </div>

      <div class="summary-sub-section">
        <div class="summary-sub-title">② イベント毎の最終人数</div>
        ${eventsHtml}
      </div>

      ${memoArea}
    </div>
  `;
}

function renderSingleInputItem(it) {
  const type = it.input_type;
  const noteHtml = it.note ? `<span class="item-note">${escHtml(it.note)}</span>` : '';

  // 行コール結果人数（イベント別）
  if (type === 'call_event_results' || it.item_id === 'call_result') {
    return renderCallEventResultsBlock(it);
  }

  // 週次 行コールまとめ（スタッフ毎の日次積算＋イベント毎の最終人数）
  if (type === 'call_week_summary' || it.item_id === 'call_week_summary') {
    const rec = findActual(it.item_id, '');
    const savedObj = parseJsonSafe(rec && rec.detail_value, {});
    const memo = savedObj && typeof savedObj === 'object' ? (savedObj.memo || '') : '';
    return buildWeekCallSummaryHtml(state.inputWeekCallSummary, memo, true, it.item_id, it.note || '');
  }

  // 週次 イベント参加人数（該当週開催イベントの行コール最終結果＝参加予定人数・実際に来た人数）
  if (type === 'event_week_participants' || it.item_id === 'event_participants') {
    return renderEventWeekParticipantsBlock(it);
  }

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

  // 3. 複数件明細入力（会計：発注明細には現預金差引残高＋横棒グラフを併設）
  if (ROW_SCHEMAS[type]) {
    const schema = ROW_SCHEMAS[type];
    const rec = findActual(it.item_id, '');
    const savedRows = parseJsonSafe(rec && rec.detail_value, []);
    const rows = Array.isArray(savedRows) && savedRows.length ? savedRows : [createEmptyRow(type)];
    const sumHtml = buildRowSumPillHtml(it.item_id, type, rows);
    let dailyCashChartHtml = '';
    if (it.item_id === 'acc_order_content' && state.inputPeriod === 'day') {
      const todayOrderSum = calcRowSumInfo(type, rows).sum || 0;
      dailyCashChartHtml = `<div class="js-daily-cash-chart-wrap">${buildDailyCashChartFromInput(todayOrderSum)}</div>`;
    }

    return `
      <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="${escHtml(type)}">
        <div class="item-head">
          <div>
            <div class="item-label">${escHtml(it.item_name)}</div>
            ${noteHtml}
          </div>
          ${sumHtml}
        </div>
        ${dailyCashChartHtml}
        <div class="rows-list js-rows-list" data-item-id="${escHtml(it.item_id)}" data-schema="${escHtml(type)}">
          ${rows.map((r, idx) => renderDetailRowHtml(type, r, idx)).join('')}
        </div>
        <button type="button" class="btn btn-add js-add-row" data-item-id="${escHtml(it.item_id)}" data-schema="${escHtml(type)}">${escHtml(schema.addLabel)}</button>
      </div>
    `;
  }

  // 4. 男女顧客区分(14区分) / 顧客種別(7区分)
  if (type === 'split_12' || type === 'split_6') {
    const labels = type === 'split_12'
      ? (state.config.visitGenders || [])
      : (state.config.customerSegments || []);
    const rec = findActual(it.item_id, '');
    const savedMap = parseJsonSafe(rec && rec.detail_value, {});
    let total = 0, maleSum = 0, femaleSum = 0;
    const boxes = labels.map(lbl => {
      const val = savedMap[lbl] !== undefined ? savedMap[lbl] : '';
      const n = Number(val) || 0;
      total += n;
      if (lbl.startsWith('男性')) maleSum += n;
      if (lbl.startsWith('女性')) femaleSum += n;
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
    const genderSub = type === 'split_12'
      ? `<span>男性：<strong class="js-split-male">${fmtNum(maleSum)}</strong>人 ／ 女性：<strong class="js-split-female">${fmtNum(femaleSum)}</strong>人 ／ </span>`
      : '';
    return `
      <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="${escHtml(type)}">
        <div class="item-head">
          <div>
            <div class="item-label">${escHtml(it.item_name)}</div>
            ${noteHtml}
          </div>
          <div class="auto-sum-bar">
            ${genderSub}<span>合計：</span>
            <span class="auto-sum-val js-split-total" data-item-id="${escHtml(it.item_id)}">${fmtNum(total)}</span>
            <span>${escHtml(it.unit)}</span>
          </div>
        </div>
        <div class="split-grid">${boxes}</div>
      </div>
    `;
  }

  // 5. 単一数値・パーセント（SNSエリアフォロワー数にはエリア割合％の自動算出バーを付与）
  if (type === 'number' || type === 'percent') {
    const rec = findActual(it.item_id, '');
    const val = rec && rec.num_value !== '' ? rec.num_value : '';
    const step = type === 'percent' ? '0.1' : '1';
    let ratioBannerHtml = '';
    if (it.item_id === 'sns_area_followers') {
      const fRec = findActual('sns_followers', '');
      const fVal = fRec && fRec.num_value !== '' ? fRec.num_value : '';
      const rate = calcAreaFollowerRate(fVal, val);
      ratioBannerHtml = `
        <div class="sns-ratio-banner">
          <span>エリアフォロワー割合（自動算出：エリアフォロワー数 ÷ フォロワー数）</span>
          <span class="sns-ratio-val js-sns-actual-ratio">${rate !== null ? rate + '%' : '-'}</span>
        </div>
      `;
    }
    if (it.item_id === 'acc_cash' && state.inputPeriod === 'month') {
      ratioBannerHtml = `<div class="js-monthly-cash-chart-wrap">${buildMonthlyCashInputChart(val)}</div>`;
    }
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
        ${ratioBannerHtml}
      </div>
    `;
  }

  // 6. テキスト（週次・月次のまとめPDCAはバッジ＆プレースホルダを明示）
  const rec = findActual(it.item_id, '');
  const txt = rec ? (rec.detail_value || '') : '';
  const isPdca = String(it.item_id || '').endsWith('_pdca');
  let periodBadge = '';
  let placeholder = `${it.item_name}を記入`;
  if (isPdca && state.inputPeriod === 'week') {
    periodBadge = '<span class="badge badge-teal">週次まとめPDCA</span>';
    placeholder = `この週（金〜木）の${it.category}まとめPDCAを記入`;
  } else if (isPdca && state.inputPeriod === 'month') {
    periodBadge = '<span class="badge badge-info">月次まとめPDCA</span>';
    placeholder = `この月の${it.category}まとめPDCAを記入`;
  }
  return `
    <div class="item-block" data-item-block="${escHtml(it.item_id)}" data-input-type="text">
      <div class="item-head">
        <div>
          <div class="item-label">${escHtml(it.item_name)} ${periodBadge}</div>
          ${noteHtml}
        </div>
      </div>
      <textarea class="js-simple-text" data-item-id="${escHtml(it.item_id)}" placeholder="${escHtml(placeholder)}">${escHtml(txt)}</textarea>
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
  if (itemId === 'acc_order_content' && state.inputPeriod === 'day') {
    const chartWrap = blockEl.querySelector('.js-daily-cash-chart-wrap');
    if (chartWrap) {
      const todayOrderSum = calcRowSumInfo(schemaKey, rows).sum || 0;
      chartWrap.innerHTML = buildDailyCashChartFromInput(todayOrderSum);
    }
  }
}

function updateCallEventSum(blockEl) {
  let curSum = 0;
  let tgtSum = 0;
  blockEl.querySelectorAll('.js-call-ev-row').forEach(card => {
    const curInp = card.querySelector('.js-cev-current');
    const curVal = curInp && curInp.value.trim() !== '' ? Number(curInp.value) : null;
    const isMan = card.dataset.manual === '1';
    const tgtVal = isMan
      ? (Number((card.querySelector('.js-cev-target') || {}).value) || 0)
      : (Number(card.dataset.targetCount) || 0);
    if (curVal !== null && !isNaN(curVal)) curSum += curVal;
    tgtSum += tgtVal;

    const rateEl = card.querySelector('.js-cev-rate');
    if (rateEl) {
      const rStr = (tgtVal > 0 && curVal !== null && !isNaN(curVal))
        ? `${Math.round((curVal / tgtVal) * 100)}%`
        : '-';
      rateEl.textContent = `達成率：${rStr}`;
    }
  });
  const cEl = blockEl.querySelector('.js-call-ev-cur-sum');
  const tEl = blockEl.querySelector('.js-call-ev-tgt-sum');
  if (cEl) cEl.textContent = fmtNum(curSum);
  if (tEl) tEl.textContent = fmtNum(tgtSum);
}

function updateWepSum(blockEl) {
  let expSum = 0;
  let actSum = 0;
  let hasAnyActual = false;

  blockEl.querySelectorAll('.js-wep-row').forEach(card => {
    const isMan = card.dataset.manual === '1';
    const expVal = isMan
      ? ((card.querySelector('.js-wep-expected') || {}).value || '').trim()
      : (card.dataset.expectedCount || '').trim();
    const actInp = card.querySelector('.js-wep-count');
    const actVal = actInp ? actInp.value.trim() : '';

    if (expVal !== '' && !isNaN(Number(expVal))) expSum += Number(expVal);
    if (actVal !== '' && !isNaN(Number(actVal))) {
      hasAnyActual = true;
      actSum += Number(actVal);
    }

    const diffBadge = card.querySelector('.js-wep-diff');
    if (diffBadge) {
      diffBadge.textContent = calcAttendanceBadgeText(actVal, expVal);
    }
  });

  const expEl = blockEl.querySelector('.js-wep-exp-total');
  if (expEl) expEl.textContent = fmtNum(expSum);
  const actEl = blockEl.querySelector('.js-wep-total');
  if (actEl) actEl.textContent = hasAnyActual ? fmtNum(actSum) : '-';
  const rateEl = blockEl.querySelector('.js-wep-rate-total');
  if (rateEl) {
    rateEl.textContent = (hasAnyActual && expSum > 0)
      ? `（出席率 ${Math.round((actSum / expSum) * 100)}%）`
      : '';
  }
}

function bindDynamicInputEvents(container) {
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
      let sum = 0, maleSum = 0, femaleSum = 0;
      blk.querySelectorAll('.js-split-num').forEach(inp => {
        const n = Number(inp.value) || 0;
        const lbl = inp.dataset.label || '';
        sum += n;
        if (lbl.startsWith('男性')) maleSum += n;
        if (lbl.startsWith('女性')) femaleSum += n;
      });
      blk.querySelector('.js-split-total').textContent = fmtNum(sum);
      const mEl = blk.querySelector('.js-split-male');
      const fEl = blk.querySelector('.js-split-female');
      if (mEl) mEl.textContent = fmtNum(maleSum);
      if (fEl) fEl.textContent = fmtNum(femaleSum);
    }

    if (t.classList.contains('js-simple-num') && t.dataset.itemId === 'acc_cash' && state.inputPeriod === 'month') {
      const blk = t.closest('[data-item-block]');
      const wrap = blk ? blk.querySelector('.js-monthly-cash-chart-wrap') : null;
      if (wrap) wrap.innerHTML = buildMonthlyCashInputChart(t.value);
    }

    if (t.classList.contains('js-simple-num') && (t.dataset.itemId === 'sns_followers' || t.dataset.itemId === 'sns_area_followers')) {
      const fInp = container.querySelector('.js-simple-num[data-item-id="sns_followers"]');
      const aInp = container.querySelector('.js-simple-num[data-item-id="sns_area_followers"]');
      const ratioEl = container.querySelector('.js-sns-actual-ratio');
      if (ratioEl && fInp && aInp) {
        const rate = calcAreaFollowerRate(fInp.value, aInp.value);
        ratioEl.textContent = rate !== null ? rate + '%' : '-';
      }
    }

    if (t.classList.contains('js-row-field')) {
      const blk = t.closest('[data-item-block]');
      if (blk) updateRowBadgesAndSum(blk);
    }

    if (t.classList.contains('js-cev-current') || t.classList.contains('js-cev-target')) {
      const blk = t.closest('[data-item-block]');
      if (blk) updateCallEventSum(blk);
    }

    if (t.classList.contains('js-wep-count') || t.classList.contains('js-wep-expected')) {
      const blk = t.closest('[data-item-block]');
      if (blk) updateWepSum(blk);
    }
  });

  container.addEventListener('click', (e) => {
    // 複数明細行追加・削除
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
        card.querySelectorAll('input').forEach(inp => inp.value = '');
      }
      updateRowBadgesAndSum(blk);
      document.getElementById('inputSaveStatus').textContent = '未保存の変更があります';
      return;
    }

    // 行コールイベント：前回値コピー
    const copyPrev = e.target.closest('.js-copy-prev-count');
    if (copyPrev) {
      const card = copyPrev.closest('.js-call-ev-row');
      const blk = copyPrev.closest('[data-item-block]');
      const inp = card.querySelector('.js-cev-current');
      if (inp) inp.value = copyPrev.dataset.prev;
      updateCallEventSum(blk);
      document.getElementById('inputSaveStatus').textContent = '未保存の変更があります';
      return;
    }

    // 行コールイベント：手動追加・削除
    const addCev = e.target.closest('.js-add-manual-call-ev');
    if (addCev) {
      const blk = addCev.closest('[data-item-block]');
      const listEl = blk.querySelector('.js-call-ev-list');
      const empty = listEl.querySelector('.empty-note');
      if (empty) empty.remove();
      listEl.insertAdjacentHTML('beforeend', renderCallEventRowCard({
        name: '', eventDate: '', targetCount: '', currentCount: '', memo: '', isManual: true
      }));
      updateCallEventSum(blk);
      return;
    }
    const delCev = e.target.closest('.js-remove-call-ev');
    if (delCev) {
      const blk = delCev.closest('[data-item-block]');
      delCev.closest('.js-call-ev-row').remove();
      updateCallEventSum(blk);
      document.getElementById('inputSaveStatus').textContent = '未保存の変更があります';
      return;
    }

    // 週次イベント参加人数：行コール最終結果の再反映
    const syncFinal = e.target.closest('.js-sync-call-final');
    if (syncFinal) {
      const card = syncFinal.closest('.js-wep-row');
      const blk = syncFinal.closest('[data-item-block]');
      const inp = card.querySelector('.js-wep-count');
      if (inp) inp.value = syncFinal.dataset.final;
      updateWepSum(blk);
      document.getElementById('inputSaveStatus').textContent = '未保存の変更があります';
      showToast('予定人数と同じ人数を入力しました');
      return;
    }

    // 週次イベント参加人数：手動追加・削除
    const addWep = e.target.closest('.js-add-manual-wep');
    if (addWep) {
      const blk = addWep.closest('[data-item-block]');
      const listEl = blk.querySelector('.js-wep-list');
      const empty = listEl.querySelector('.empty-note');
      if (empty) empty.remove();
      listEl.insertAdjacentHTML('beforeend', renderWeekEventParticipantCard({
        name: '', eventDate: state.inputWeekKey, expectedCount: '', participants: '', memo: '', isManual: true
      }));
      updateWepSum(blk);
      return;
    }
    const delWep = e.target.closest('.js-remove-wep');
    if (delWep) {
      const blk = delWep.closest('[data-item-block]');
      delWep.closest('.js-wep-row').remove();
      updateWepSum(blk);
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

    // 日次：行コール結果人数（イベント別）
    if (type === 'call_event_results') {
      const rows = [];
      let sum = 0;
      let hasAny = false;
      blk.querySelectorAll('.js-call-ev-row').forEach(card => {
        const isMan = card.dataset.manual === '1';
        const name = isMan ? card.querySelector('.js-cev-name').value.trim() : card.dataset.name;
        if (!name) return;
        const eventDate = isMan ? card.querySelector('.js-cev-date').value.trim() : card.dataset.eventDate;
        const callStartDate = isMan ? '' : (card.dataset.callStart || '');
        const callEndDate = isMan ? '' : (card.dataset.callEnd || '');
        const targetRaw = isMan ? card.querySelector('.js-cev-target').value.trim() : (card.dataset.targetCount || '');
        const curRaw = card.querySelector('.js-cev-current').value.trim();
        const memo = card.querySelector('.js-cev-memo').value.trim();

        if (curRaw !== '' || memo !== '') {
          hasAny = true;
          const curNum = curRaw === '' ? '' : Number(curRaw);
          if (curNum !== '' && !isNaN(curNum)) sum += curNum;
          rows.push({
            eventKey: isMan ? buildEventKey(name, eventDate) : card.dataset.eventKey,
            name,
            eventDate,
            callStartDate,
            callEndDate,
            targetCount: targetRaw === '' ? '' : Number(targetRaw),
            currentCount: curNum,
            memo
          });
        }
      });
      records.push(Object.assign({}, baseMeta, {
        staff: '',
        item_id: itemId,
        num_value: hasAny ? sum : '',
        detail_value: rows.length ? JSON.stringify(rows) : ''
      }));
      return;
    }

    // 週次：行コールまとめ（スナップショット＋任意メモ保存）
    if (type === 'call_week_summary') {
      const memoEl = blk.querySelector('.js-cws-memo');
      const memo = memoEl ? memoEl.value.trim() : '';
      const sumData = state.inputWeekCallSummary;
      const storeTotal = sumData ? (Number(sumData.storeTotal) || 0) : '';
      records.push(Object.assign({}, baseMeta, {
        staff: '',
        item_id: itemId,
        num_value: storeTotal,
        detail_value: JSON.stringify({
          memo,
          storeTotal,
          staffTotals: sumData ? (sumData.staffTotals || []).map(s => ({ staff: s.staff, total: s.total })) : [],
          events: sumData ? (sumData.events || []).map(ev => ({
            name: ev.name,
            eventDate: ev.eventDate,
            finalCount: ev.recordedInWeek ? ev.weekFinalCount : ev.latestResult,
            recordedInWeek: ev.recordedInWeek
          })) : []
        })
      }));
      return;
    }

    // 週次：イベント参加人数（参加予定人数＝行コール最終結果／実際に来た人数）
    if (type === 'event_week_participants') {
      const rows = [];
      let sum = 0;
      let hasAnyActual = false;
      blk.querySelectorAll('.js-wep-row').forEach(card => {
        const isMan = card.dataset.manual === '1';
        const name = isMan ? card.querySelector('.js-wep-name').value.trim() : card.dataset.name;
        if (!name) return;
        const eventDate = isMan ? card.querySelector('.js-wep-date').value.trim() : card.dataset.eventDate;
        const expRaw = isMan
          ? ((card.querySelector('.js-wep-expected') || {}).value || '').trim()
          : (card.dataset.expectedCount || '').trim();
        const pRaw = card.querySelector('.js-wep-count').value.trim();
        const memo = card.querySelector('.js-wep-memo').value.trim();
        if (pRaw !== '' || memo !== '' || (isMan && expRaw !== '')) {
          const expNum = expRaw === '' ? '' : Number(expRaw);
          const pNum = pRaw === '' ? '' : Number(pRaw);
          if (pNum !== '' && !isNaN(pNum)) {
            hasAnyActual = true;
            sum += pNum;
          }
          rows.push({
            eventKey: isMan ? buildEventKey(name, eventDate) : card.dataset.eventKey,
            name,
            eventDate,
            targetCount: isMan ? '' : (card.dataset.targetCount === '' ? '' : Number(card.dataset.targetCount)),
            expectedCount: expNum,
            callFinalCount: expNum,
            callFinalDate: isMan ? '' : (card.dataset.callFinalDate || ''),
            participants: pNum,
            memo
          });
        }
      });
      records.push(Object.assign({}, baseMeta, {
        staff: '',
        item_id: itemId,
        num_value: hasAnyActual ? sum : '',
        detail_value: rows.length ? JSON.stringify(rows) : ''
      }));
      return;
    }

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
 * タブ2：目標設定（行コールイベント開催日・開始日・締切日対応）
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
  // 旧マスタ互換
  let ui = t.ui_type;
  if (t.target_id === 't_call_result') ui = 'call_event_targets';
  if (t.target_id === 't_sales_total') ui = 'sales_goal_targets';
  const cfg = parseJsonSafe(t.config_json, {});
  const noteHtml = t.note ? `<span class="item-note">${escHtml(t.note)}</span>` : '';

  // 売上目標（必達目標・満足目標・繰越金額＋スタッフ別売上目標）
  if (ui === 'sales_goal_targets') {
    const staffs = getStoreStaffs(state.store);
    const storeRec = findSavedTarget(t.target_id, '');
    const sg = parseSalesGoalRecord(storeRec);
    let staffSum = Number(sg.other) || 0;

    const boxes = staffs.map(st => {
      const r = findSavedTarget(t.target_id, st);
      const val = r && r.total_number !== '' ? r.total_number : '';
      staffSum += Number(val) || 0;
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

    const goalMustTxt = sg.goalMustReach !== '' ? fmtYen(sg.goalMustReach) : '-';
    const goalSatTxt = sg.goalSatisfaction !== '' ? fmtYen(sg.goalSatisfaction) : '-';

    return `
      <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="sales_goal_targets">
        <div class="item-head">
          <div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div>
          <div class="auto-sum-bar">
            <span>スタッフ合計：<strong class="js-t-staff-total">${fmtNum(staffSum)}</strong>円</span>
          </div>
        </div>

        <div class="sales-goal-box">
          <div style="font-size:12px;font-weight:800;color:var(--navy-soft);">① ストア売上目標（必達／満足／繰越）</div>
          <div class="sales-goal-grid">
            <div class="mini-field">
              <label>必達目標（円）</label>
              <div class="input-with-unit">
                <input type="number" inputmode="numeric" class="js-t-sales-must" value="${escHtml(sg.mustReach)}" placeholder="例：8000000" />
                <span class="unit-tag">円</span>
              </div>
            </div>
            <div class="mini-field">
              <label>満足目標（円）</label>
              <div class="input-with-unit">
                <input type="number" inputmode="numeric" class="js-t-sales-sat" value="${escHtml(sg.satisfaction)}" placeholder="例：9000000" />
                <span class="unit-tag">円</span>
              </div>
            </div>
            <div class="mini-field">
              <label>繰越金額（円）</label>
              <div class="input-with-unit">
                <input type="number" inputmode="numeric" class="js-t-sales-carry" value="${escHtml(sg.carryover)}" placeholder="0（繰越がある場合）" />
                <span class="unit-tag">円</span>
              </div>
            </div>
          </div>
          <div class="sales-goal-calc-bar">
            <div>
              <span>ゴール合計（必達＋繰越）：<strong class="js-t-sales-goal-must">${goalMustTxt}</strong></span>
              <span style="margin-left:12px;">（満足＋繰越）：<strong class="js-t-sales-goal-sat">${goalSatTxt}</strong></span>
            </div>
            <button type="button" class="btn-mini-link js-copy-staff-to-must">スタッフ合計を必達目標に反映</button>
          </div>
        </div>

        <div style="font-size:12px;font-weight:800;color:var(--navy-soft);margin-bottom:8px;">② スタッフ別売上目標</div>
        <div class="staff-num-grid">
          ${boxes}
          <div class="mini-field">
            <label>店舗共通 / その他</label>
            <div class="input-with-unit">
              <input type="number" inputmode="numeric" class="js-t-staff-other" data-target-id="${escHtml(t.target_id)}" value="${escHtml(sg.other)}" placeholder="0" />
              <span class="unit-tag">${escHtml(t.unit)}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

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

  const listTypes = ['call_event_targets', 'item_metric_list', 'item_dual_metric_list', 'customer_amount', 'customer_plan', 'delivery_amount', 'daily_schedule'];
  if (listTypes.includes(ui)) {
    const rec = findSavedTarget(t.target_id, '');
    const savedRows = parseJsonSafe(rec && rec.detail_json, []);
    const fields = getTargetListFields(ui, cfg);
    const rows = Array.isArray(savedRows) && savedRows.length ? savedRows : [{}];
    const sumHtml = buildTargetListSumHtml(ui, rows);
    const addLabel = ui === 'call_event_targets' ? '＋ イベントを追加' : '＋ 目標行を追加';

    return `
      <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="${escHtml(ui)}" data-config='${escHtml(JSON.stringify(cfg))}'>
        <div class="item-head">
          <div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div>
          ${sumHtml}
        </div>
        <div class="rows-list js-t-rows-list">
          ${rows.map((r, idx) => renderTargetListRowHtml(fields, r, idx, ui)).join('')}
        </div>
        <button type="button" class="btn btn-add js-t-add-row">${escHtml(addLabel)}</button>
      </div>
    `;
  }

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
  let snsTargetRatioHtml = '';
  if (t.target_id === 't_sns_area_followers') {
    const fRec = findSavedTarget('t_sns_followers', '');
    const fVal = fRec && fRec.total_number !== '' ? fRec.total_number : '';
    const rate = calcAreaFollowerRate(fVal, val);
    snsTargetRatioHtml = `
      <div class="sns-ratio-banner">
        <span>目標エリアフォロワー割合（自動算出）</span>
        <span class="sns-ratio-val js-sns-target-ratio">${rate !== null ? rate + '%' : '-'}</span>
      </div>
    `;
  }
  return `
    <div class="item-block" data-target-block="${escHtml(t.target_id)}" data-ui-type="${escHtml(ui)}">
      <div class="item-head"><div><div class="item-label">${escHtml(t.item_name)}</div>${noteHtml}</div></div>
      <div class="input-with-unit" style="max-width:260px;">
        <input type="number" step="${step}" inputmode="decimal" class="js-t-simple-num" data-target-id="${escHtml(t.target_id)}" value="${escHtml(val)}" placeholder="0" />
        <span class="unit-tag">${escHtml(t.unit)}</span>
      </div>
      ${snsTargetRatioHtml}
    </div>
  `;
}

function getTargetListFields(ui, cfg) {
  if (ui === 'call_event_targets') {
    return [
      { key: 'name', label: '行コールイベント名', type: 'text', wide: true, placeholder: '例：シーズンスタートサイクリング' },
      { key: 'val1', label: '目標人数（人）', type: 'number', placeholder: '0' },
      { key: 'eventDate', label: 'イベント開催日', type: 'date' },
      { key: 'callStartDate', label: '行コール開始日', type: 'date' },
      { key: 'callEndDate', label: '行コール締切日', type: 'date' }
    ];
  }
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

function renderTargetListRowHtml(fields, rowData, idx, ui) {
  const html = fields.map(f => {
    const val = rowData && rowData[f.key] !== undefined ? rowData[f.key] : '';
    const wide = f.wide ? ' field-wide' : '';
    if (f.type === 'staff') {
      return `<div class="field-cell${wide}"><label>${escHtml(f.label)}</label><select class="js-t-row-field" data-field="${escHtml(f.key)}">${buildStaffOptionsHtml(state.store, val, true)}</select></div>`;
    }
    const inputType = f.type === 'number' ? 'number' : (f.type === 'date' ? 'date' : 'text');
    return `<div class="field-cell${wide}"><label>${escHtml(f.label)}</label><input type="${inputType}" class="js-t-row-field" data-field="${escHtml(f.key)}" value="${escHtml(val)}" placeholder="${escHtml(f.placeholder || '')}" /></div>`;
  }).join('');
  const badgePrefix = ui === 'call_event_targets' ? 'イベント' : '目標';
  return `
    <div class="detail-row-card js-t-detail-row">
      <div class="detail-row-top">
        <span class="row-idx-badge">${badgePrefix} #${idx + 1}</span>
        <button type="button" class="btn btn-danger-outline js-t-remove-row">削除</button>
      </div>
      <div class="detail-fields-grid">${html}</div>
    </div>
  `;
}

function buildTargetListSumHtml(ui, rows) {
  const filled = rows.filter(r => Object.keys(r).some(k => k !== 'staff' && String(r[k] || '').trim() !== ''));
  if (ui === 'call_event_targets') {
    const s1 = filled.reduce((s, r) => s + (Number(r.val1) || 0), 0);
    return `<div class="auto-sum-bar js-t-sum-bar"><span>登録イベント：<strong>${filled.length}</strong>件 ／ 目標人数合計：<span class="auto-sum-val">${fmtNum(s1)}</span>人</span></div>`;
  }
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

    if (ui === 'sales_goal_targets') {
      let sum = 0;
      blk.querySelectorAll('.js-t-staff-num, .js-t-staff-other').forEach(inp => sum += Number(inp.value) || 0);
      blk.querySelector('.js-t-staff-total').textContent = fmtNum(sum);
      const mRaw = (blk.querySelector('.js-t-sales-must') || {}).value || '';
      const sRaw = (blk.querySelector('.js-t-sales-sat') || {}).value || '';
      const cRaw = (blk.querySelector('.js-t-sales-carry') || {}).value || '';
      const cVal = cRaw.trim() === '' ? 0 : (Number(cRaw) || 0);
      const gmEl = blk.querySelector('.js-t-sales-goal-must');
      const gsEl = blk.querySelector('.js-t-sales-goal-sat');
      if (gmEl) gmEl.textContent = mRaw.trim() !== '' ? fmtYen((Number(mRaw) || 0) + cVal) : '-';
      if (gsEl) gsEl.textContent = sRaw.trim() !== '' ? fmtYen((Number(sRaw) || 0) + cVal) : '-';
    } else if (ui === 'staff_number') {
      let sum = 0;
      blk.querySelectorAll('.js-t-staff-num, .js-t-staff-other').forEach(inp => sum += Number(inp.value) || 0);
      blk.querySelector('.js-t-staff-total').textContent = fmtNum(sum);
    } else if (t.classList.contains('js-t-simple-num') && (t.dataset.targetId === 't_sns_followers' || t.dataset.targetId === 't_sns_area_followers')) {
      const fInp = container.querySelector('.js-t-simple-num[data-target-id="t_sns_followers"]');
      const aInp = container.querySelector('.js-t-simple-num[data-target-id="t_sns_area_followers"]');
      const ratioEl = container.querySelector('.js-sns-target-ratio');
      if (ratioEl && fInp && aInp) {
        const rate = calcAreaFollowerRate(fInp.value, aInp.value);
        ratioEl.textContent = rate !== null ? rate + '%' : '-';
      }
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
    const copyStaffBtn = e.target.closest('.js-copy-staff-to-must');
    if (copyStaffBtn) {
      const blk = copyStaffBtn.closest('[data-target-block]');
      let sum = 0;
      blk.querySelectorAll('.js-t-staff-num, .js-t-staff-other').forEach(inp => sum += Number(inp.value) || 0);
      const mustInp = blk.querySelector('.js-t-sales-must');
      if (mustInp) {
        mustInp.value = sum > 0 ? sum : '';
        mustInp.dispatchEvent(new Event('input', { bubbles: true }));
      }
      showToast('スタッフ目標合計を必達目標に反映しました');
      return;
    }

    const addBtn = e.target.closest('.js-t-add-row');
    if (addBtn) {
      const blk = addBtn.closest('[data-target-block]');
      const ui = blk.dataset.uiType;
      const cfg = parseJsonSafe(blk.dataset.config, {});
      const fields = getTargetListFields(ui, cfg);
      const listEl = blk.querySelector('.js-t-rows-list');
      const idx = listEl.querySelectorAll('.js-t-detail-row').length;
      listEl.insertAdjacentHTML('beforeend', renderTargetListRowHtml(fields, {}, idx, ui));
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
  const ui = blk.dataset.uiType;
  const badgePrefix = ui === 'call_event_targets' ? 'イベント' : '目標';
  blk.querySelectorAll('.js-t-detail-row').forEach((card, i) => {
    const b = card.querySelector('.row-idx-badge');
    if (b) b.textContent = `${badgePrefix} #${i + 1}`;
  });
  const rows = readTargetRowsFromBlk(blk);
  const oldBar = blk.querySelector('.js-t-sum-bar');
  if (oldBar) oldBar.outerHTML = buildTargetListSumHtml(ui, rows);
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

    if (ui === 'sales_goal_targets') {
      let staffSum = 0;
      const staffMap = {};
      blk.querySelectorAll('.js-t-staff-num').forEach(inp => {
        const st = inp.dataset.staff;
        const raw = inp.value.trim();
        const num = raw === '' ? '' : Number(raw);
        if (num !== '') staffSum += num;
        staffMap[st] = num;
        records.push(Object.assign({}, base, { staff: st, total_number: num, total_number_2: '', detail_json: '', memo: '' }));
      });
      const otherRaw = blk.querySelector('.js-t-staff-other').value.trim();
      const otherNum = otherRaw === '' ? '' : Number(otherRaw);
      if (otherNum !== '') staffSum += otherNum;

      const mustRaw = blk.querySelector('.js-t-sales-must').value.trim();
      const satRaw = blk.querySelector('.js-t-sales-sat').value.trim();
      const carryRaw = blk.querySelector('.js-t-sales-carry').value.trim();
      const mustNum = mustRaw === '' ? '' : Number(mustRaw);
      const satNum = satRaw === '' ? '' : Number(satRaw);
      const carryNum = carryRaw === '' ? '' : Number(carryRaw);
      const cVal = carryNum === '' ? 0 : carryNum;

      const hasStaff = Object.values(staffMap).some(v => v !== '') || otherNum !== '';
      const hasAny = hasStaff || mustNum !== '' || satNum !== '' || carryNum !== '';
      const primaryNum = mustNum !== '' ? mustNum : (satNum !== '' ? satNum : (hasStaff ? staffSum : ''));

      records.push(Object.assign({}, base, {
        staff: '',
        total_number: hasAny ? primaryNum : '',
        total_number_2: satNum !== '' ? satNum : '',
        detail_json: hasAny ? JSON.stringify({
          mustReach: mustNum,
          satisfaction: satNum,
          carryover: carryNum,
          goalMustReach: mustNum !== '' ? (mustNum + cVal) : '',
          goalSatisfaction: satNum !== '' ? (satNum + cVal) : '',
          staffs: staffMap,
          other: otherNum,
          staffTotal: hasStaff ? staffSum : ''
        }) : '',
        memo: ''
      }));
      return;
    }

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

    const listTypes = ['call_event_targets', 'item_metric_list', 'item_dual_metric_list', 'customer_amount', 'customer_plan', 'delivery_amount', 'daily_schedule'];
    if (listTypes.includes(ui)) {
      const filled = readTargetRowsFromBlk(blk).filter(r =>
        Object.keys(r).some(k => k !== 'staff' && String(r[k] || '').trim() !== '')
      );
      let n1 = '', n2 = '';
      if (filled.length) {
        if (ui === 'call_event_targets' || ui === 'item_metric_list') {
          n1 = filled.reduce((s, r) => s + (Number(r.val1) || 0), 0);
        }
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
 * タブ3 & タブ4：週次集計・月次集計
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
  const mEndDay = getMonthEndDate(state.monthReportKey);
  document.getElementById('monthReportMetaBar').innerHTML = `
    <span>対象月：<strong>${escHtml(state.monthReportKey)}（1日〜${Number(mEndDay.slice(8, 10))}日締め）</strong></span>
    <span>ストア：<strong>${escHtml(state.monthReportStore)}</strong></span>
  `;
  await fetchAndRenderPeriodReport('month', state.monthReportStore, state.monthReportKey, 'monthReportContainer');
}

async function fetchAndRenderPeriodReport(periodType, store, periodKey, containerId) {
  showLoading('集計データを読み込み中...');
  try {
    const res = await apiCall('getPeriodReport', { store, period_type: periodType, period_key: periodKey });
    renderPeriodReport(containerId, periodType, store, periodKey, res.actuals || [], res.targets || [], res.callEvents || [], res.weekCallSummary || null, res.cashSummary || null);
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

function buildEventParticipantsSummary(periodType, periodKey, actuals, callEvents) {
  const rangeStart = periodType === 'week' ? periodKey : `${periodKey}-01`;
  const rangeEnd = periodType === 'week' ? addDays(periodKey, 6) : getMonthEndDate(periodKey);

  // 週次記入で保存されたイベント参加人数（実参加）を集める
  const savedRows = [];
  actuals
    .filter(r => r.item_id === 'event_participants' && !r.staff && r.detail_value)
    .forEach(r => {
      const arr = parseJsonSafe(r.detail_value, []);
      if (Array.isArray(arr)) arr.forEach(x => savedRows.push(x));
    });

  // 該当期間に開催日があるイベントを抽出
  const heldEvents = (callEvents || []).filter(ev => isEventHeldInRange(ev, rangeStart, rangeEnd));

  const merged = [];
  const usedKeys = new Set();

  heldEvents.forEach(ev => {
    const found = savedRows.find(r => (r.eventKey && r.eventKey === ev.eventKey) || r.name === ev.name);
    usedKeys.add(ev.eventKey);
    const expectedCount = ev.latestResult !== ''
      ? Number(ev.latestResult)
      : (found && found.expectedCount !== undefined && found.expectedCount !== '' ? Number(found.expectedCount) : null);
    const hasActual = found && found.participants !== '' && found.participants !== undefined && found.participants !== null && !isNaN(Number(found.participants));
    const actualCount = hasActual ? Number(found.participants) : null;

    merged.push({
      name: ev.name,
      eventDate: ev.eventDate,
      targetCount: ev.targetCount,
      expectedCount: expectedCount,
      callFinalDate: ev.latestDate || (found ? (found.callFinalDate || '') : ''),
      participants: actualCount,
      memo: found ? (found.memo || '') : (ev.latestMemo || '')
    });
  });

  // 手動追加された週次イベントも追加
  savedRows.forEach(r => {
    const k = r.eventKey || buildEventKey(r.name, r.eventDate);
    if (!usedKeys.has(k) && String(r.name || '').trim()) {
      const expRaw = (r.expectedCount !== undefined && r.expectedCount !== '') ? r.expectedCount : r.callFinalCount;
      merged.push({
        name: r.name,
        eventDate: r.eventDate || '',
        targetCount: r.targetCount !== undefined ? r.targetCount : '',
        expectedCount: (expRaw !== '' && expRaw !== undefined && expRaw !== null && !isNaN(Number(expRaw))) ? Number(expRaw) : null,
        callFinalDate: r.callFinalDate || '',
        participants: (r.participants !== '' && r.participants !== undefined && r.participants !== null && !isNaN(Number(r.participants))) ? Number(r.participants) : null,
        memo: r.memo || ''
      });
    }
  });

  const expectedTotal = merged.reduce((s, r) => s + (r.expectedCount !== null ? r.expectedCount : 0), 0);
  const actualRows = merged.filter(r => r.participants !== null);
  const actualTotal = actualRows.reduce((s, r) => s + r.participants, 0);
  return { rows: merged, expectedTotal, total: actualTotal, hasAnyActual: actualRows.length > 0 };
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

function renderPeriodReport(containerId, periodType, store, periodKey, actuals, targets, callEvents, weekCallSummary, cashSummary) {
  const el = document.getElementById(containerId);
  const isWeb = store === '🟪ウェブ';
  const findT = (tid, st = '') => targets.find(t => t.target_id === tid && String(t.staff || '') === String(st || '')) || null;

  const salesAct = sumStoreItem(actuals, 'sales_total');
  const salesT = findT('t_sales_total');
  const salesGoal = parseSalesGoalRecord(salesT);
  const callAct = sumStoreItem(actuals, 'call_count');
  const callT = findT('t_call_count');
  const monoKAct = sumStoreItem(actuals, 'mono_kobetsu_amount');
  const monoKT = findT('t_mono_kobetsu');
  const delivAct = sumStoreItem(actuals, 'delivery_amount');
  const delivT = findT('t_delivery');
  const invAct = getLastStoreItem(actuals, 'acc_inventory');
  const invT = findT('t_acc_inventory');
  const orderAct = sumStoreItem(actuals, 'acc_order_amount');
  const naru = calcNarukatsuStats(actuals, store);
  const naruT = findT('t_narukatsu');
  const evSummary = buildEventParticipantsSummary(periodType, periodKey, actuals, callEvents);

  const salesGoalLines = [];
  if (salesGoal.mustReach !== '') salesGoalLines.push(`必達 ${fmtYen(salesGoal.mustReach)}`);
  if (salesGoal.satisfaction !== '') salesGoalLines.push(`満足 ${fmtYen(salesGoal.satisfaction)}`);
  if (salesGoal.carryover !== '' && salesGoal.carryover !== 0) salesGoalLines.push(`繰越 ${fmtYen(salesGoal.carryover)}`);
  const salesBaseTarget = (salesGoal.carryover && salesGoal.goalMustReach !== '')
    ? salesGoal.goalMustReach
    : (salesGoal.mustReach !== '' ? salesGoal.mustReach : (salesGoal.satisfaction !== '' ? salesGoal.satisfaction : (salesT ? salesT.total_number : '')));
  const salesGoalSubHtml = (salesGoal.carryover && salesGoal.goalMustReach !== '')
    ? `<div class="kpi-card-sub">ゴール(必達+繰越)：<strong>${fmtYen(salesGoal.goalMustReach)}</strong></div>`
    : (salesGoal.satisfaction !== '' && salesGoal.mustReach !== '' ? `<div class="kpi-card-sub">満足達成率：<strong>${salesGoal.satisfaction > 0 ? Math.round((salesAct / salesGoal.satisfaction) * 100) + '%' : '-'}</strong></div>` : '');

  const kpiCards = [
    `
      <div class="kpi-card">
        <div class="kpi-card-label">売上合計</div>
        <div class="kpi-card-target">${salesGoalLines.length ? salesGoalLines.join(' ／ ') : '目標：未設定'}</div>
        <div class="kpi-card-val">${fmtYen(salesAct)}</div>
        ${salesGoalSubHtml}
        ${pctBarHtml(salesAct, salesBaseTarget)}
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
          <div class="kpi-card-label">イベント参加人数（予定／実参加）</div>
          <div class="kpi-card-target">参加予定：${fmtNum(evSummary.expectedTotal)}人（開催${evSummary.rows.length}件）</div>
          <div class="kpi-card-val">${evSummary.hasAnyActual ? fmtNum(evSummary.total) + '人' : '未記入'}</div>
          ${evSummary.hasAnyActual && evSummary.expectedTotal > 0 ? pctBarHtml(evSummary.total, evSummary.expectedTotal) : '<div class="kpi-card-sub">予定＝行コール最終結果</div>'}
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
          <div class="kpi-card-label">在庫金額（最新）</div>
          <div class="kpi-card-target">目標：${invT && invT.total_number !== '' ? fmtYen(invT.total_number) : '未設定'}</div>
          <div class="kpi-card-val">${invAct !== null ? fmtYen(invAct) : '記録なし'}</div>
          ${invAct !== null && invT && invT.total_number !== '' ? (() => {
            const diff = invAct - Number(invT.total_number);
            const sign = diff > 0 ? '+' : '';
            return `<div class="kpi-card-sub">目標差：<strong>${sign}${fmtYen(diff)}</strong></div>`;
          })() : '<div class="kpi-card-sub">週・月記入の最新在庫金額</div>'}
        </div>
      `,
      `
        <div class="kpi-card">
          <div class="kpi-card-label">発注金額合計</div>
          <div class="kpi-card-val">${fmtYen(orderAct)}</div>
          <div class="kpi-card-sub">発注明細からの自動合計</div>
        </div>
      `,
      (() => {
        const cs = cashSummary || {};
        const cTarget = cs.targetAmount || getCashTargetAmount();
        const cRem = (cs.remainingCash !== null && cs.remainingCash !== undefined) ? Number(cs.remainingCash) : null;
        return `
          <div class="kpi-card">
            <div class="kpi-card-label">現預金（発注差引後）</div>
            <div class="kpi-card-target">一律目標：${fmtYen(cTarget)}</div>
            <div class="kpi-card-val" style="${cRem !== null && cRem <= 0 ? 'color:var(--danger);' : ''}">${cRem !== null ? fmtYen(cRem) : '未記入'}</div>
            ${cRem !== null ? pctBarHtml(Math.max(0, cRem), cTarget) : '<div class="kpi-card-sub">月次記入で現預金を入力</div>'}
          </div>
        `;
      })()
    );
  }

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
    const tDefs = state.targets.filter(t => t.category === g.category && (!isWeb || t.web_target));
    const tLines = [];
    tDefs.forEach(td => {
      if (td.target_id === 't_call_result') {
        const tEvs = (callEvents || []).filter(ev => !ev.isManual);
        if (tEvs.length) {
          const tSum = tEvs.reduce((s, ev) => s + (Number(ev.targetCount) || 0), 0);
          tLines.push(`<strong>行コール対象イベント</strong>：計 ${tEvs.length}件 ／ 目標合計 ${fmtNum(tSum)}人`);
        }
        return;
      }
      const tr = findT(td.target_id, '');
      if (!tr) return;
      if (td.ui_type === 'sales_goal_targets' || td.target_id === 't_sales_total') {
        const sg = parseSalesGoalRecord(tr);
        const parts = [];
        if (sg.mustReach !== '') parts.push(`必達 ${fmtYen(sg.mustReach)}`);
        if (sg.satisfaction !== '') parts.push(`満足 ${fmtYen(sg.satisfaction)}`);
        if (sg.carryover !== '' && sg.carryover !== 0) parts.push(`繰越 ${fmtYen(sg.carryover)}（ゴール ${sg.goalMustReach !== '' ? fmtYen(sg.goalMustReach) : '-'}）`);
        if (parts.length) tLines.push(`<strong>売上目標</strong>：${parts.join(' ／ ')}`);
      } else if (td.ui_type === 'narukatsu_area_target') {
        tLines.push(`<strong>${escHtml(td.item_name)}</strong>：平日合計 ${fmtNum(tr.total_number)}人 ／ 土日合計 ${fmtNum(tr.total_number_2)}人`);
      } else if (td.ui_type === 'item_dual_metric_list') {
        tLines.push(`<strong>${escHtml(td.item_name)}</strong>：${fmtNum(tr.total_number)}点 ／ ${fmtYen(tr.total_number_2)}`);
      } else if (tr.total_number !== '') {
        tLines.push(`<strong>${escHtml(td.item_name)}</strong>：${fmtNum(tr.total_number)}${escHtml(td.unit)}`);
      } else if (tr.memo) {
        tLines.push(`<strong>${escHtml(td.item_name)}</strong>：${escHtml(tr.memo)}`);
      }
    });
    if (g.category === '会計') {
      tLines.push(`<strong>現預金目標（各ストア一律）</strong>：${fmtYen((cashSummary && cashSummary.targetAmount) || getCashTargetAmount())}`);
    }
    const tBox = tLines.length ? `
      <div class="target-above-box">
        <div class="target-above-title">${periodType === 'week' ? '週次目標' : '月次目標'}（${escHtml(g.category)}）</div>
        <div class="target-above-body">${tLines.map(l => `<div>${l}</div>`).join('')}</div>
      </div>
    ` : '';

    const bodyHtml = g.items.map(it => renderReportItem(it, store, periodKey, actuals, targets, periodType, callEvents, weekCallSummary, cashSummary)).join('');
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

function renderReportItem(it, store, periodKey, actuals, targets, periodType, callEvents, weekCallSummary, cashSummary) {
  const type = it.input_type;

  // 行コール結果人数（イベント別集計）
  if (type === 'call_event_results' || it.item_id === 'call_result') {
    const rangeStart = periodType === 'week' ? periodKey : `${periodKey}-01`;
    const rangeEnd = periodType === 'week' ? addDays(periodKey, 6) : getMonthEndDate(periodKey);
    const list = (callEvents || []).filter(ev =>
      periodType === 'week'
        ? isEventActiveInRange(ev, rangeStart, rangeEnd)
        : (ev.targetMonth === periodKey || isEventHeldInRange(ev, rangeStart, rangeEnd) || isEventCallPeriodOverlapsRange(ev, rangeStart, rangeEnd))
    );
    if (!list.length) {
      return `<div class="item-block"><div class="item-label">${escHtml(it.item_name)}（イベント別）</div><div class="empty-note" style="margin-top:6px;">対象イベントなし</div></div>`;
    }
    const totT = list.reduce((s, e) => s + (Number(e.targetCount) || 0), 0);
    const totR = list.reduce((s, e) => s + (e.latestResult !== '' ? (Number(e.latestResult) || 0) : 0), 0);
    const totRate = totT > 0 ? `${Math.round((totR / totT) * 100)}%` : '-';

    return `
      <div class="item-block">
        <div class="item-head">
          <div class="item-label">${escHtml(it.item_name)}（イベント別・最新結果）</div>
          <div class="auto-sum-bar"><span>結果合計：<span class="auto-sum-val">${fmtNum(totR)}</span>人 ／ 目標：${fmtNum(totT)}人（${totRate}）</span></div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>イベント名</th>
                <th>開催日</th>
                <th>コール期間</th>
                <th class="num">目標</th>
                <th class="num">最新結果</th>
                <th class="num">達成率</th>
                <th>最終記録日 / メモ</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(ev => {
                const rate = (ev.targetCount && Number(ev.targetCount) > 0 && ev.latestResult !== '')
                  ? `${Math.round((Number(ev.latestResult) / Number(ev.targetCount)) * 100)}%`
                  : '-';
                const periodTxt = (ev.callStartDate || ev.callEndDate)
                  ? `${ev.callStartDate ? fmtShortDate(ev.callStartDate) : '-'}〜${ev.callEndDate ? fmtShortDate(ev.callEndDate) : '-'}`
                  : '-';
                const noteTxt = [ev.latestDate ? fmtShortDate(ev.latestDate) : '', ev.latestMemo || ''].filter(Boolean).join(' / ');
                return `
                  <tr>
                    <td><strong>${escHtml(ev.name)}</strong></td>
                    <td style="white-space:nowrap;">${escHtml(fmtShortDate(ev.eventDate))}</td>
                    <td style="white-space:nowrap;">${escHtml(periodTxt)}</td>
                    <td class="num">${ev.targetCount !== '' ? fmtNum(ev.targetCount) + '人' : '-'}</td>
                    <td class="num"><strong>${ev.latestResult !== '' ? fmtNum(ev.latestResult) + '人' : '未記録'}</strong></td>
                    <td class="num">${rate}</td>
                    <td>${escHtml(noteTxt || '-')}</td>
                  </tr>
                `;
              }).join('')}
              <tr class="total-row">
                <td colspan="3">合計</td>
                <td class="num">${fmtNum(totT)}人</td>
                <td class="num">${fmtNum(totR)}人</td>
                <td class="num">${totRate}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // 週次行コールまとめ（スタッフ毎の日次積算＋イベント毎の最終人数）
  if (type === 'call_week_summary' || it.item_id === 'call_week_summary') {
    if (periodType === 'week') {
      const saved = actuals.find(r => r.item_id === 'call_week_summary' && !r.staff && r.detail_value);
      const savedObj = parseJsonSafe(saved && saved.detail_value, {});
      const memo = savedObj && typeof savedObj === 'object' ? (savedObj.memo || '') : '';
      return buildWeekCallSummaryHtml(weekCallSummary, memo, false, it.item_id, it.note || '');
    }
    // 月次集計では週次確認メモ一覧を表示（月間スタッフ合計・イベント最終は上の call_count / call_result に集約）
    const weekLogs = actuals
      .filter(r => r.item_id === 'call_week_summary' && !r.staff && r.detail_value)
      .sort((a, b) => String(a.week_key).localeCompare(String(b.week_key)));
    const memoRows = weekLogs.map(r => {
      const obj = parseJsonSafe(r.detail_value, {});
      return { weekKey: r.week_key, total: r.num_value, memo: obj.memo || '' };
    }).filter(x => x.memo || x.total !== '');
    if (!memoRows.length) {
      return '';
    }
    return `
      <div class="item-block">
        <div class="item-label" style="margin-bottom:6px;">週次行コールまとめ 記録一覧</div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th style="width:155px;">対象週</th><th class="num" style="width:100px;">週積算人数</th><th>確認メモ</th></tr></thead>
            <tbody>
              ${memoRows.map(x => `
                <tr>
                  <td style="white-space:nowrap;">${escHtml(getWeekRangeLabel(x.weekKey))}</td>
                  <td class="num">${x.total !== '' ? fmtNum(x.total) + '人' : '-'}</td>
                  <td style="white-space:pre-wrap;">${escHtml(x.memo || '-')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // イベント参加人数（参加予定人数＝行コール最終結果 ／ 実際に来た人数）
  if (type === 'event_week_participants' || it.item_id === 'event_participants') {
    const evSum = buildEventParticipantsSummary(periodType, periodKey, actuals, callEvents);
    if (!evSum.rows.length) {
      return `<div class="item-block"><div class="item-label">${escHtml(it.item_name)}（開催イベント）</div><div class="empty-note" style="margin-top:6px;">この期間に開催された登録イベントはありません</div></div>`;
    }
    const totT = evSum.rows.reduce((s, r) => s + (Number(r.targetCount) || 0), 0);
    const totalDiffStr = (evSum.hasAnyActual && evSum.expectedTotal > 0)
      ? `${evSum.total - evSum.expectedTotal >= 0 ? '+' : ''}${evSum.total - evSum.expectedTotal}人（${Math.round((evSum.total / evSum.expectedTotal) * 100)}%）`
      : '-';
    return `
      <div class="item-block">
        <div class="item-head">
          <div class="item-label">${escHtml(it.item_name)}（参加予定／実際に来た人数）</div>
          <div class="auto-sum-bar">
            <span>参加予定合計：<strong>${fmtNum(evSum.expectedTotal)}</strong>人</span>
            <span>／ 実参加合計：<span class="auto-sum-val">${evSum.hasAnyActual ? fmtNum(evSum.total) : '-'}</span>人</span>
          </div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>イベント名</th>
                <th>開催日</th>
                <th class="num">目標</th>
                <th class="num">参加予定<br><span style="font-size:10px;">(行コール最終)</span></th>
                <th class="num">実参加<br><span style="font-size:10px;">(実際に来た人数)</span></th>
                <th class="num">予定比 / 出席率</th>
                <th>備考</th>
              </tr>
            </thead>
            <tbody>
              ${evSum.rows.map(r => {
                const diffTxt = (r.participants !== null && r.expectedCount !== null)
                  ? `${r.participants - r.expectedCount >= 0 ? '+' : ''}${r.participants - r.expectedCount}人` + (r.expectedCount > 0 ? `（${Math.round((r.participants / r.expectedCount) * 100)}%）` : '')
                  : '-';
                const expCell = r.expectedCount !== null
                  ? `<strong>${fmtNum(r.expectedCount)}人</strong>${r.callFinalDate ? `<div style="font-size:10px;color:var(--text-light);">${escHtml(fmtShortDate(r.callFinalDate))}</div>` : ''}`
                  : '<span style="color:var(--text-light);">未記録</span>';
                const actCell = r.participants !== null
                  ? `<strong>${fmtNum(r.participants)}人</strong>`
                  : '<span style="color:var(--warn);">未記入</span>';
                return `
                  <tr>
                    <td><strong>${escHtml(r.name)}</strong></td>
                    <td style="white-space:nowrap;">${escHtml(fmtShortDate(r.eventDate))}</td>
                    <td class="num">${r.targetCount !== '' ? fmtNum(r.targetCount) + '人' : '-'}</td>
                    <td class="num">${expCell}</td>
                    <td class="num">${actCell}</td>
                    <td class="num">${diffTxt}</td>
                    <td>${escHtml(r.memo || '-')}</td>
                  </tr>
                `;
              }).join('')}
              <tr class="total-row">
                <td colspan="2">合計</td>
                <td class="num">${totT ? fmtNum(totT) + '人' : '-'}</td>
                <td class="num">${fmtNum(evSum.expectedTotal)}人</td>
                <td class="num">${evSum.hasAnyActual ? fmtNum(evSum.total) + '人' : '未記入'}</td>
                <td class="num">${totalDiffStr}</td>
                <td></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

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

    let salesBannerHtml = '';
    let totT = tStore && tStore.total_number !== '' ? Number(tStore.total_number) : null;
    if (it.item_id === 'sales_total' && tStore) {
      const sg = parseSalesGoalRecord(tStore);
      if (sg.mustReach !== '' || sg.satisfaction !== '' || (sg.carryover !== '' && sg.carryover !== 0)) {
        totT = sg.mustReach !== '' ? sg.mustReach : (sg.satisfaction !== '' ? sg.satisfaction : totT);
        const pills = [];
        if (sg.mustReach !== '') {
          const r = sg.mustReach > 0 ? `${Math.round((totalAct / sg.mustReach) * 100)}%` : '-';
          pills.push(`<span class="target-chip">必達目標：${fmtYen(sg.mustReach)}（達成率 ${r}）</span>`);
        }
        if (sg.satisfaction !== '') {
          const r = sg.satisfaction > 0 ? `${Math.round((totalAct / sg.satisfaction) * 100)}%` : '-';
          pills.push(`<span class="target-chip">満足目標：${fmtYen(sg.satisfaction)}（達成率 ${r}）</span>`);
        }
        if (sg.carryover !== '' && sg.carryover !== 0) {
          pills.push(`<span class="target-chip">繰越：${fmtYen(sg.carryover)}</span>`);
          if (sg.goalMustReach !== '') {
            const r = sg.goalMustReach > 0 ? `${Math.round((totalAct / sg.goalMustReach) * 100)}%` : '-';
            pills.push(`<span class="target-chip">必達+繰越ゴール：${fmtYen(sg.goalMustReach)}（達成率 ${r}）</span>`);
          }
          if (sg.goalSatisfaction !== '') {
            const r = sg.goalSatisfaction > 0 ? `${Math.round((totalAct / sg.goalSatisfaction) * 100)}%` : '-';
            pills.push(`<span class="target-chip">満足+繰越ゴール：${fmtYen(sg.goalSatisfaction)}（達成率 ${r}）</span>`);
          }
        }
        salesBannerHtml = `<div class="target-chip-row" style="margin-bottom:8px;">${pills.join('')}</div>`;
      }
    }
    const totRate = totT && totT > 0 ? `${Math.round((totalAct / totT) * 100)}%` : '-';

    return `
      <div class="item-block">
        <div class="item-head"><div class="item-label">${escHtml(it.item_name)}（ストア・スタッフ別）</div></div>
        ${salesBannerHtml}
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

  if (type === 'split_12' || type === 'split_6') {
    const labels = type === 'split_12' ? (state.config.visitGenders || []) : (state.config.customerSegments || []);
    const sums = {};
    labels.forEach(l => sums[l] = 0);
    actuals.filter(r => r.item_id === it.item_id && !r.staff && r.detail_value).forEach(r => {
      const m = parseJsonSafe(r.detail_value, {});
      labels.forEach(l => sums[l] += Number(m[l]) || 0);
    });
    const total = labels.reduce((s, l) => s + sums[l], 0);
    const maleSum = labels.filter(l => l.startsWith('男性')).reduce((s, l) => s + sums[l], 0);
    const femaleSum = labels.filter(l => l.startsWith('女性')).reduce((s, l) => s + sums[l], 0);
    const genderHdr = type === 'split_12'
      ? `<span>男性：<strong>${fmtNum(maleSum)}</strong>人 ／ 女性：<strong>${fmtNum(femaleSum)}</strong>人 ／ </span>`
      : '';
    const genderRows = type === 'split_12'
      ? `<tr><td><strong>男性計</strong></td><td class="num"><strong>${fmtNum(maleSum)}人</strong></td></tr><tr><td><strong>女性計</strong></td><td class="num"><strong>${fmtNum(femaleSum)}人</strong></td></tr>`
      : '';
    return `
      <div class="item-block">
        <div class="item-head">
          <div class="item-label">${escHtml(it.item_name)}</div>
          <div class="auto-sum-bar">${genderHdr}<span>合計：<span class="auto-sum-val">${fmtNum(total)}</span>${escHtml(it.unit)}</span></div>
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>区分</th><th class="num">実績</th></tr></thead>
            <tbody>
              ${labels.map(l => `<tr><td>${escHtml(l)}</td><td class="num">${fmtNum(sums[l])}${escHtml(it.unit)}</td></tr>`).join('')}
              ${genderRows}
              <tr class="total-row"><td>合計</td><td class="num">${fmtNum(total)}${escHtml(it.unit)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // 現預金（月次基準 − 当月発注累計 ＆ 目標1,000万円に対する横棒グラフ）
  if (it.item_id === 'acc_cash') {
    const cs = cashSummary || {};
    const usedSub = periodType === 'week'
      ? `今週発注 -${fmtYen(cs.weekOrders || 0)} ／ 当月累計(週末時点) -${fmtYen(cs.monthOrdersUpToWeekEnd || 0)}`
      : `${periodKey}月 発注累計`;
    const ctxLbl = periodType === 'week'
      ? `週次集計（${getWeekRangeLabel(periodKey)} 週末時点）`
      : `月次集計（${periodKey}月）`;
    const chartHtml = buildCashBarChartHtml({
      target: cs.targetAmount || getCashTargetAmount(),
      baseCash: cs.baseCash !== undefined ? cs.baseCash : null,
      baseCashMonth: cs.baseCashMonth || '',
      baseYm: cs.baseYm || (periodType === 'week' ? periodKey.slice(0, 7) : periodKey),
      isFallbackMonth: !!cs.isFallbackMonth,
      usedAmount: cs.usedAmount || 0,
      usedSubText: usedSub,
      contextLabel: ctxLbl
    });
    return `
      <div class="item-block">
        <div class="item-head">
          <div class="item-label">${escHtml(it.item_name)}（発注差引残高＆目標横棒グラフ）</div>
        </div>
        ${chartHtml}
      </div>
    `;
  }

  if (type === 'number' || type === 'percent') {
    const agg = periodType === 'week' ? it.agg_week : it.agg_month;
    const isLast = String(agg).startsWith('last');
    const val = isLast ? getLastStoreItem(actuals, it.item_id) : sumStoreItem(actuals, it.item_id);
    const valStr = val === null ? '記録なし' : `${fmtNum(val)}${it.unit}`;
    const linkedTDef = state.targets.find(td => td.linked_actual_id === it.item_id);
    const linkedT = linkedTDef ? targets.find(t => t.target_id === linkedTDef.target_id && !t.staff) : null;
    let targetBadgeHtml = '';
    if (linkedT && linkedT.total_number !== '' && linkedT.total_number !== null) {
      const tVal = Number(linkedT.total_number);
      const diffTxt = val !== null ? (() => {
        const d = val - tVal;
        return `（目標差 ${d > 0 ? '+' : ''}${fmtNum(d)}${it.unit}）`;
      })() : '';
      targetBadgeHtml = `<span>目標：<strong>${fmtNum(tVal)}${escHtml(it.unit)}</strong>${escHtml(diffTxt)} ／ 実績：</span>`;
    }
    let listTableHtml = '';
    if (String(agg) === 'last_list') {
      const histRows = actuals
        .filter(r => r.item_id === it.item_id && !r.staff && r.num_value !== '')
        .sort((a, b) => String(a.target_date).localeCompare(String(b.target_date)));
      if (histRows.length) {
        listTableHtml = `
          <div class="table-scroll" style="margin-top:8px;">
            <table class="data-table">
              <thead><tr><th>記録日</th><th>区分</th><th class="num">${escHtml(it.item_name)}</th></tr></thead>
              <tbody>
                ${histRows.map(r => `
                  <tr>
                    <td>${escHtml(r.target_date)}</td>
                    <td>${r.period_type === 'week' ? '週次' : (r.period_type === 'month' ? '月次' : '日次')}</td>
                    <td class="num"><strong>${fmtNum(r.num_value)}${escHtml(it.unit)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }
    let snsRatioRepHtml = '';
    if (it.item_id === 'sns_area_followers') {
      const fAct = getLastStoreItem(actuals, 'sns_followers');
      const aAct = val;
      const actRate = calcAreaFollowerRate(fAct, aAct);
      const fTgtRec = targets.find(t => t.target_id === 't_sns_followers' && !t.staff);
      const aTgtRec = targets.find(t => t.target_id === 't_sns_area_followers' && !t.staff);
      const tgtRate = (fTgtRec && aTgtRec) ? calcAreaFollowerRate(fTgtRec.total_number, aTgtRec.total_number) : null;
      snsRatioRepHtml = `
        <div class="sns-ratio-banner">
          <span>エリアフォロワー割合（自動算出）${tgtRate !== null ? `　目標：${tgtRate}%` : ''}</span>
          <span class="sns-ratio-val">${actRate !== null ? actRate + '%' : '記録不足'}</span>
        </div>
      `;
    }
    return `
      <div class="item-block">
        <div class="item-head">
          <div class="item-label">${escHtml(it.item_name)}</div>
          <div class="auto-sum-bar">${targetBadgeHtml}<span class="auto-sum-val">${escHtml(valStr)}</span></div>
        </div>
        ${snsRatioRepHtml}
        ${listTableHtml}
      </div>
    `;
  }

  const txtRows = actuals
    .filter(r => r.item_id === it.item_id && !r.staff && String(r.detail_value || '').trim())
    .sort((a, b) => String(a.target_date).localeCompare(String(b.target_date)));

  if (!txtRows.length) {
    return `<div class="item-block"><div class="item-label">${escHtml(it.item_name)}</div><div class="empty-note" style="margin-top:6px;">記載なし</div></div>`;
  }

  const summaryRows = txtRows.filter(r => r.period_type === periodType);
  const subRows = txtRows.filter(r => r.period_type !== periodType);
  const sumTitle = periodType === 'week' ? '週次まとめ' : '月次まとめ';
  const pBadge = (pt) => {
    if (pt === 'month') return '<span class="badge badge-info">月次</span>';
    if (pt === 'week') return '<span class="badge badge-teal">週次</span>';
    return '<span class="badge badge-muted">日次</span>';
  };

  const summaryBoxHtml = summaryRows.map(r => `
    <div class="pdca-summary-box">
      <div class="pdca-summary-title">${escHtml(sumTitle)}（${escHtml(it.item_name)}）</div>
      <div class="pdca-summary-text">${escHtml(r.detail_value)}</div>
    </div>
  `).join('');

  const subTableHtml = subRows.length ? `
    <div class="table-scroll">
      <table class="data-table">
        <thead><tr><th style="width:76px;">区分</th><th style="width:110px;">日付</th><th>内容</th></tr></thead>
        <tbody>
          ${subRows.map(r => `<tr><td>${pBadge(r.period_type)}</td><td style="white-space:nowrap;">${escHtml(r.target_date)}</td><td style="white-space:pre-wrap;">${escHtml(r.detail_value)}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  ` : '';

  return `
    <div class="item-block">
      <div class="item-label" style="margin-bottom:6px;">${escHtml(it.item_name)}</div>
      ${summaryBoxHtml}
      ${subTableHtml}
    </div>
  `;
}

/* =========================================================
 * 比較ページ共通：横棒グラフ（実数比較＆目標達成率比較）
 * ========================================================= */
function buildCompareBarChartBox(title, subtitle, entries, isRate, fmtValFn) {
  if (!entries || !entries.length) {
    return `
      <div class="cmp-chart-box">
        <div class="cmp-chart-title"><span>${escHtml(title)}</span>${subtitle ? `<span class="cmp-chart-sub">${escHtml(subtitle)}</span>` : ''}</div>
        <div class="empty-note">データなし</div>
      </div>
    `;
  }

  let scaleMax = 1;
  let refLinePct = null;
  if (isRate) {
    const maxR = Math.max(100, ...entries.map(e => (e.rate !== null && e.rate !== undefined && !isNaN(e.rate)) ? Math.max(0, Number(e.rate)) : 0));
    scaleMax = Math.max(120, Math.ceil((maxR * 1.12) / 10) * 10);
    refLinePct = (100 / scaleMax) * 100;
  } else {
    const maxV = Math.max(1, ...entries.map(e => Math.max(0, Number(e.value) || 0)));
    scaleMax = maxV * 1.12;
  }

  const refHeaderHtml = isRate
    ? `<div class="cmp-ref-header"><div class="cmp-ref-tag" style="left:${Math.min(88, Math.max(12, refLinePct)).toFixed(1)}%;">目標 100%</div></div>`
    : '';

  const rowsHtml = entries.map(e => {
    const subTag = e.subLabel ? `<span class="cmp-store-tag">${escHtml(e.subLabel)}</span>` : '';
    if (isRate) {
      const hasRate = e.rate !== null && e.rate !== undefined && !isNaN(e.rate);
      const rateNum = hasRate ? Number(e.rate) : 0;
      const pctW = hasRate ? Math.min(100, Math.max(0, (Math.max(0, rateNum) / scaleMax) * 100)) : 0;
      const valText = hasRate ? `${rateNum}%` : '目標未設定';
      const extraText = e.rateSub ? ` <small>${escHtml(e.rateSub)}</small>` : '';
      return `
        <div class="cmp-bar-row">
          <div class="cmp-bar-meta">
            <span class="cmp-bar-label"><span class="cmp-color-dot" style="background:${escHtml(e.color)};"></span>${escHtml(e.label)}${subTag}</span>
            <span class="cmp-bar-val">${escHtml(valText)}${extraText}</span>
          </div>
          <div class="cmp-bar-track">
            <div class="cmp-bar-fill" style="width:${pctW.toFixed(1)}%;background:${escHtml(e.color)};"></div>
            <div class="cmp-ref-line" style="left:${refLinePct.toFixed(1)}%;"></div>
          </div>
        </div>
      `;
    }

    const hasVal = e.value !== null && e.value !== undefined && !isNaN(Number(e.value));
    const numVal = hasVal ? Number(e.value) : 0;
    const pctW = hasVal ? Math.min(100, Math.max(0, (Math.max(0, numVal) / scaleMax) * 100)) : 0;
    const valText = hasVal ? fmtValFn(numVal) : '未記録';
    const extraText = e.valSub ? ` <small>${escHtml(e.valSub)}</small>` : '';
    const negStyle = (hasVal && numVal < 0) ? 'color:var(--danger);' : '';
    return `
      <div class="cmp-bar-row">
        <div class="cmp-bar-meta">
          <span class="cmp-bar-label"><span class="cmp-color-dot" style="background:${escHtml(e.color)};"></span>${escHtml(e.label)}${subTag}</span>
          <span class="cmp-bar-val" style="${negStyle}">${escHtml(valText)}${extraText}</span>
        </div>
        <div class="cmp-bar-track">
          <div class="cmp-bar-fill" style="width:${pctW.toFixed(1)}%;background:${escHtml(e.color)};"></div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="cmp-chart-box">
      <div class="cmp-chart-title">
        <span>${escHtml(title)}</span>
        ${subtitle ? `<span class="cmp-chart-sub">${escHtml(subtitle)}</span>` : ''}
      </div>
      ${refHeaderHtml}
      <div class="cmp-bars">${rowsHtml}</div>
    </div>
  `;
}

function buildCompareDualSection(sectionTitle, entries, fmtValFn, valueSub = '実数比較', rateSub = '目標に対する達成率') {
  return `
    <article class="cat-card">
      <header class="cat-header"><h2 class="cat-title">${escHtml(sectionTitle)}</h2></header>
      <div class="cat-body">
        <div class="cmp-dual-grid">
          ${buildCompareBarChartBox(`${sectionTitle}（実数）`, valueSub, entries, false, fmtValFn)}
          ${buildCompareBarChartBox(`${sectionTitle}（目標達成率）`, rateSub, entries, true, fmtValFn)}
        </div>
      </div>
    </article>
  `;
}

/* =========================================================
 * タブ5：ストア比較（週・月・年／棒グラフ・達成率・成る活エリア別・SNS・月現預金・在庫）
 * ========================================================= */
async function loadCompareTab() {
  const mode = state.comparePeriod;
  const periodKey = mode === 'week'
    ? state.compareWeekKey
    : (mode === 'month' ? state.compareMonthKey : state.compareYear);

  if (mode === 'week') {
    renderDateControls('compareDateControls', 'week', state.compareWeekKey, (val) => {
      state.compareWeekKey = val;
      loadCompareTab();
    });
    document.getElementById('compareMetaBar').innerHTML = `<span>週次比較（金〜木）：<strong>${escHtml(getWeekRangeLabel(state.compareWeekKey))}</strong></span>`;
  } else if (mode === 'month') {
    renderDateControls('compareDateControls', 'month', state.compareMonthKey, (val) => {
      state.compareMonthKey = val;
      loadCompareTab();
    });
    const mEnd = getMonthEndDate(state.compareMonthKey);
    document.getElementById('compareMetaBar').innerHTML = `<span>月次比較（1日〜${Number(mEnd.slice(8, 10))}日締め）：<strong>${escHtml(state.compareMonthKey)}</strong></span>`;
  } else {
    renderDateControls('compareDateControls', 'year', state.compareYear, (val) => {
      state.compareYear = val;
      loadCompareTab();
    });
    document.getElementById('compareMetaBar').innerHTML = `<span>年間比較（1/1〜12/31）：<strong>${escHtml(state.compareYear)}年</strong></span>`;
  }

  showLoading('ストア比較データを集計中...');
  try {
    const res = await apiCall('getCompareReport', { period_type: mode, period_key: periodKey });
    renderCompareReport(
      res.stores || [],
      res.actuals || [],
      res.targets || [],
      res.cashSummaryByStore || {},
      res.snapshotByStore || {},
      res.snsMonthTargetsByStore || {},
      mode
    );
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function sumStoreTargetMetric(stTargets, targetId, mode, field = 'total_number') {
  const rows = stTargets.filter(t => t.target_id === targetId && !t.staff);
  if (!rows.length) return null;
  if (mode === 'year') {
    let sum = 0, hasAny = false;
    rows.forEach(r => {
      const v = r[field];
      if (v !== '' && v !== null && v !== undefined && !isNaN(Number(v))) {
        hasAny = true;
        sum += Number(v);
      }
    });
    return hasAny ? sum : null;
  }
  const sorted = rows.sort((a, b) => String(a.period_key || '').localeCompare(String(b.period_key || '')));
  const last = sorted[sorted.length - 1];
  const v = last[field];
  return (v !== '' && v !== null && v !== undefined && !isNaN(Number(v))) ? Number(v) : null;
}

function getLatestStoreTargetMetric(stTargets, targetId) {
  const rows = stTargets
    .filter(t => t.target_id === targetId && !t.staff && t.total_number !== '' && t.total_number !== null && !isNaN(Number(t.total_number)))
    .sort((a, b) => String(a.period_key || '').localeCompare(String(b.period_key || '')));
  return rows.length ? Number(rows[rows.length - 1].total_number) : null;
}

function calcStoreSalesGoalAgg(stTargets, mode) {
  const rows = stTargets.filter(t => t.target_id === 't_sales_total' && !t.staff);
  if (!rows.length) return { mustReach: null, satisfaction: null, carryover: 0, baseForRate: null };
  if (mode === 'year') {
    let must = 0, sat = 0, hasM = false, hasS = false;
    rows.forEach(r => {
      const sg = parseSalesGoalRecord(r);
      if (sg.mustReach !== '') { hasM = true; must += Number(sg.mustReach) || 0; }
      else if (r.total_number !== '' && r.total_number !== null) { hasM = true; must += Number(r.total_number) || 0; }
      if (sg.satisfaction !== '') { hasS = true; sat += Number(sg.satisfaction) || 0; }
    });
    const mVal = hasM ? must : null;
    const sVal = hasS ? sat : null;
    return { mustReach: mVal, satisfaction: sVal, carryover: 0, baseForRate: mVal !== null ? mVal : sVal };
  }
  const sg = parseSalesGoalRecord(rows[rows.length - 1]);
  const mVal = sg.mustReach !== '' ? sg.mustReach : (sg.satisfaction !== '' ? sg.satisfaction : null);
  const sVal = sg.satisfaction !== '' ? sg.satisfaction : null;
  const carry = (sg.carryover !== '' && sg.carryover !== 0) ? sg.carryover : 0;
  const baseForRate = (carry && sg.goalMustReach !== '') ? sg.goalMustReach : mVal;
  return { mustReach: mVal, satisfaction: sVal, carryover: carry, baseForRate };
}

function renderCompareReport(stores, actuals, targets, cashSummaryByStore, snapshotByStore, snsMonthTargetsByStore, mode) {
  const el = document.getElementById('compareContainer');
  const cashTargetUniform = getCashTargetAmount();

  const storeRows = stores.map(st => {
    const stAct = actuals.filter(r => r.store === st);
    const stTgt = targets.filter(t => t.store === st && !t.staff);
    const isWeb = st === '🟪ウェブ';
    const color = getStoreColor(st);

    const sales = sumStoreItem(stAct, 'sales_total');
    const sg = calcStoreSalesGoalAgg(stTgt, mode);
    const salesRate = (sg.baseForRate && sg.baseForRate > 0) ? Math.round((sales / sg.baseForRate) * 100) : null;

    const callCount = isWeb ? null : sumStoreItem(stAct, 'call_count');
    const callT = isWeb ? null : sumStoreTargetMetric(stTgt, 't_call_count', mode);
    const callRate = (!isWeb && callT && callT > 0) ? Math.round((callCount / callT) * 100) : null;

    const monoKobetsu = isWeb ? null : sumStoreItem(stAct, 'mono_kobetsu_amount');
    const monoT = isWeb ? null : sumStoreTargetMetric(stTgt, 't_mono_kobetsu', mode);
    const monoRate = (!isWeb && monoT && monoT > 0) ? Math.round((monoKobetsu / monoT) * 100) : null;

    const delivery = isWeb ? null : sumStoreItem(stAct, 'delivery_amount');
    const delivT = isWeb ? null : sumStoreTargetMetric(stTgt, 't_delivery', mode);
    const delivRate = (!isWeb && delivT && delivT > 0) ? Math.round((delivery / delivT) * 100) : null;

    // 現預金（月次基準 − 当月発注額）＆目標1,000万円
    const cs = cashSummaryByStore[st] || null;
    const cashBase = (!isWeb && cs && cs.baseCash !== null && cs.baseCash !== undefined) ? Number(cs.baseCash) : null;
    const cashUsed = (!isWeb && cs) ? (Number(cs.usedAmount) || 0) : 0;
    const cashRemaining = (!isWeb && cs && cs.remainingCash !== null && cs.remainingCash !== undefined) ? Number(cs.remainingCash) : null;
    const cashTarget = (cs && cs.targetAmount) ? Number(cs.targetAmount) : cashTargetUniform;
    const cashRate = (!isWeb && cashRemaining !== null && cashTarget > 0) ? Math.round((cashRemaining / cashTarget) * 100) : null;

    // 在庫金額（最新）＆在庫目標
    const snap = snapshotByStore[st] || {};
    const inventory = isWeb ? null : (snap.inventory !== undefined ? snap.inventory : null);
    const invT = isWeb ? null : getLatestStoreTargetMetric(stTgt, 't_acc_inventory');
    const invRate = (!isWeb && inventory !== null && invT && invT > 0) ? Math.round((inventory / invT) * 100) : null;

    // SNS 総フォロワー数・エリアフォロワー数・エリア割合
    const snsFollowers = isWeb ? null : (snap.snsFollowers !== undefined ? snap.snsFollowers : null);
    const snsAreaFollowers = isWeb ? null : (snap.snsAreaFollowers !== undefined ? snap.snsAreaFollowers : null);
    const snsAreaRate = (!isWeb && snsFollowers !== null && snsAreaFollowers !== null)
      ? calcAreaFollowerRate(snsFollowers, snsAreaFollowers)
      : null;
    const snsT = snsMonthTargetsByStore[st] || {};
    const snsFollowersT = (!isWeb && snsT.followers !== '' && snsT.followers !== undefined && !isNaN(Number(snsT.followers))) ? Number(snsT.followers) : null;
    const snsAreaT = (!isWeb && snsT.areaFollowers !== '' && snsT.areaFollowers !== undefined && !isNaN(Number(snsT.areaFollowers))) ? Number(snsT.areaFollowers) : null;
    const snsFollowersRate = (!isWeb && snsFollowers !== null && snsFollowersT && snsFollowersT > 0) ? Math.round((snsFollowers / snsFollowersT) * 100) : null;
    const snsAreaAchieveRate = (!isWeb && snsAreaFollowers !== null && snsAreaT && snsAreaT > 0) ? Math.round((snsAreaFollowers / snsAreaT) * 100) : null;

    // 成る活 エリア別（全エリア）
    const naru = isWeb ? null : calcNarukatsuStats(stAct, st);
    const naruTRows = stTgt.filter(t => t.target_id === 't_narukatsu' && !t.staff)
      .sort((a, b) => String(a.period_key || '').localeCompare(String(b.period_key || '')));
    const naruTDet = naruTRows.length ? parseJsonSafe(naruTRows[naruTRows.length - 1].detail_json, {}) : {};
    const naruTAreas = naruTDet.areas || {};

    return {
      store: st,
      isWeb,
      color,
      sales,
      salesT: sg.mustReach,
      salesSat: sg.satisfaction,
      salesCarry: sg.carryover,
      salesBaseTarget: sg.baseForRate,
      salesRate,
      callCount,
      callT,
      callRate,
      monoKobetsu,
      monoT,
      monoRate,
      delivery,
      delivT,
      delivRate,
      cashBase,
      cashUsed,
      cashRemaining,
      cashTarget,
      cashRate,
      cashMonth: cs ? (cs.baseCashMonth || cs.baseYm || '') : '',
      cashFallback: cs ? !!cs.isFallbackMonth : false,
      inventory,
      invDate: snap.inventoryDate || '',
      invT,
      invRate,
      snsFollowers,
      snsFollowersMonth: snap.snsFollowersMonth || '',
      snsFollowersT,
      snsFollowersRate,
      snsAreaFollowers,
      snsAreaFollowersMonth: snap.snsAreaFollowersMonth || '',
      snsAreaT,
      snsAreaAchieveRate,
      snsAreaRate,
      naru,
      naruTAreas
    };
  });

  const physicalRows = storeRows.filter(r => !r.isWeb);
  const totSales = storeRows.reduce((s, r) => s + r.sales, 0);
  const totSalesT = storeRows.reduce((s, r) => s + (r.salesT || 0), 0);
  const totRate = totSalesT > 0 ? `${Math.round((totSales / totSalesT) * 100)}%` : '-';
  const totCashRem = physicalRows.reduce((s, r) => s + (r.cashRemaining !== null ? r.cashRemaining : 0), 0);
  const hasAnyCash = physicalRows.some(r => r.cashRemaining !== null);
  const totInv = physicalRows.reduce((s, r) => s + (r.inventory !== null ? r.inventory : 0), 0);
  const hasAnyInv = physicalRows.some(r => r.inventory !== null);
  const totSnsF = physicalRows.reduce((s, r) => s + (r.snsFollowers !== null ? r.snsFollowers : 0), 0);
  const totSnsA = physicalRows.reduce((s, r) => s + (r.snsAreaFollowers !== null ? r.snsAreaFollowers : 0), 0);
  const hasAnySns = physicalRows.some(r => r.snsFollowers !== null);

  // カラー凡例
  const legendHtml = `
    <div class="cmp-legend-row">
      <span style="color:var(--text-muted);font-size:11px;">ストアカラー：</span>
      ${storeRows.map(r => `<span class="cmp-legend-item"><span class="cmp-color-dot" style="background:${escHtml(r.color)};"></span>${escHtml(r.store)}</span>`).join('')}
    </div>
  `;

  // 全ストア主要KPI 横並び比較表（発注合計を削除し、月現預金・在庫金額・SNSフォロワーを追加）
  const mainTableHtml = `
    <article class="cat-card">
      <header class="cat-header"><h2 class="cat-title">全ストア主要KPI 横並び比較</h2></header>
      <div class="cat-body">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>ストア</th>
                <th class="num">売上目標<br><span style="font-size:10px;">(必達/満足)</span></th>
                <th class="num">売上実績</th>
                <th class="num">達成率</th>
                <th class="num">行コール</th>
                <th class="num">個別モノレコ</th>
                <th class="num">納車納品</th>
                <th class="num">月の現預金<br><span style="font-size:10px;">(発注差引後/目標1000万)</span></th>
                <th class="num">在庫金額</th>
                <th class="num">SNS総フォロワー</th>
                <th class="num">SNSエリア<br><span style="font-size:10px;">(割合％)</span></th>
              </tr>
            </thead>
            <tbody>
              ${storeRows.map(r => {
                const cashCell = r.isWeb
                  ? '—'
                  : (r.cashRemaining !== null
                    ? `<strong style="${r.cashRemaining <= 0 ? 'color:var(--danger);' : ''}">${fmtYen(r.cashRemaining)}</strong><div style="font-size:10px;color:var(--text-light);">元${fmtManYenShort(r.cashBase)} − 発注${fmtManYenShort(r.cashUsed)} (${r.cashRate}%)</div>`
                    : '<span style="color:var(--text-light);">未記入</span>');
                const invCell = r.isWeb
                  ? '—'
                  : (r.inventory !== null
                    ? `<strong>${fmtYen(r.inventory)}</strong>${r.invT ? `<div style="font-size:10px;color:var(--teal);">目標:${fmtManYenShort(r.invT)} (${r.invRate}%)</div>` : ''}`
                    : '<span style="color:var(--text-light);">未記入</span>');
                const snsFCell = r.isWeb
                  ? '—'
                  : (r.snsFollowers !== null
                    ? `<strong>${fmtNum(r.snsFollowers)}人</strong>${r.snsFollowersMonth ? `<div style="font-size:10px;color:var(--text-light);">${escHtml(r.snsFollowersMonth)}</div>` : ''}`
                    : '<span style="color:var(--text-light);">未記入</span>');
                const snsACell = r.isWeb
                  ? '—'
                  : (r.snsAreaFollowers !== null
                    ? `<strong>${fmtNum(r.snsAreaFollowers)}人</strong>${r.snsAreaRate !== null ? `<div style="font-size:10px;color:var(--teal);">割合 ${r.snsAreaRate}%</div>` : ''}`
                    : '<span style="color:var(--text-light);">未記入</span>');
                return `
                  <tr>
                    <td style="white-space:nowrap;"><span class="cmp-color-dot" style="background:${escHtml(r.color)};margin-right:6px;"></span><strong>${escHtml(r.store)}</strong></td>
                    <td class="num">${r.salesT !== null ? fmtYen(r.salesT) : '-'}${r.salesSat !== null ? `<div style="font-size:10px;color:var(--teal);">満足:${fmtYen(r.salesSat)}</div>` : ''}${r.salesCarry ? `<div style="font-size:10px;color:var(--warn);">繰越:+${fmtYen(r.salesCarry)}</div>` : ''}</td>
                    <td class="num"><strong>${fmtYen(r.sales)}</strong></td>
                    <td class="num">${r.salesRate !== null ? r.salesRate + '%' : '-'}</td>
                    <td class="num">${r.isWeb ? '—' : `${fmtNum(r.callCount)}人${r.callRate !== null ? `<div style="font-size:10px;color:var(--teal);">${r.callRate}%</div>` : ''}`}</td>
                    <td class="num">${r.isWeb ? '—' : `${fmtYen(r.monoKobetsu)}${r.monoRate !== null ? `<div style="font-size:10px;color:var(--teal);">${r.monoRate}%</div>` : ''}`}</td>
                    <td class="num">${r.isWeb ? '—' : `${fmtYen(r.delivery)}${r.delivRate !== null ? `<div style="font-size:10px;color:var(--teal);">${r.delivRate}%</div>` : ''}`}</td>
                    <td class="num">${cashCell}</td>
                    <td class="num">${invCell}</td>
                    <td class="num">${snsFCell}</td>
                    <td class="num">${snsACell}</td>
                  </tr>
                `;
              }).join('')}
              <tr class="total-row">
                <td>全ストア合計</td>
                <td class="num">${totSalesT > 0 ? fmtYen(totSalesT) : '-'}</td>
                <td class="num">${fmtYen(totSales)}</td>
                <td class="num">${totRate}</td>
                <td class="num">${fmtNum(physicalRows.reduce((s, r) => s + (r.callCount || 0), 0))}人</td>
                <td class="num">${fmtYen(physicalRows.reduce((s, r) => s + (r.monoKobetsu || 0), 0))}</td>
                <td class="num">${fmtYen(physicalRows.reduce((s, r) => s + (r.delivery || 0), 0))}</td>
                <td class="num">${hasAnyCash ? fmtYen(totCashRem) : '-'}</td>
                <td class="num">${hasAnyInv ? fmtYen(totInv) : '-'}</td>
                <td class="num">${hasAnySns ? fmtNum(totSnsF) + '人' : '-'}</td>
                <td class="num">${hasAnySns ? `${fmtNum(totSnsA)}人${calcAreaFollowerRate(totSnsF, totSnsA) ? ` (${calcAreaFollowerRate(totSnsF, totSnsA)}%)` : ''}` : '-'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </article>
  `;

  // 各種棒グラフ（実数比較＋達成率比較）
  const salesEntries = storeRows.map(r => ({
    label: r.store,
    color: r.color,
    value: r.sales,
    valSub: r.salesBaseTarget ? `(目標 ${fmtManYenShort(r.salesBaseTarget)})` : '',
    rate: r.salesRate,
    rateSub: r.salesBaseTarget ? `${fmtManYenShort(r.sales)} / ${fmtManYenShort(r.salesBaseTarget)}` : ''
  }));

  const callEntries = physicalRows.map(r => ({
    label: r.store,
    color: r.color,
    value: r.callCount,
    valSub: r.callT ? `(目標 ${fmtNum(r.callT)}人)` : '',
    rate: r.callRate,
    rateSub: r.callT ? `${fmtNum(r.callCount)} / ${fmtNum(r.callT)}人` : ''
  }));

  const monoEntries = physicalRows.map(r => ({
    label: r.store,
    color: r.color,
    value: r.monoKobetsu,
    valSub: r.monoT ? `(目標 ${fmtManYenShort(r.monoT)})` : '',
    rate: r.monoRate,
    rateSub: r.monoT ? `${fmtManYenShort(r.monoKobetsu)} / ${fmtManYenShort(r.monoT)}` : ''
  }));

  const delivEntries = physicalRows.map(r => ({
    label: r.store,
    color: r.color,
    value: r.delivery,
    valSub: r.delivT ? `(目標 ${fmtManYenShort(r.delivT)})` : '',
    rate: r.delivRate,
    rateSub: r.delivT ? `${fmtManYenShort(r.delivery)} / ${fmtManYenShort(r.delivT)}` : ''
  }));

  const cashEntries = physicalRows.map(r => ({
    label: r.store,
    color: r.color,
    value: r.cashRemaining,
    valSub: r.cashBase !== null ? `(元${fmtManYenShort(r.cashBase)} − 発注${fmtManYenShort(r.cashUsed)})` : '',
    rate: r.cashRate,
    rateSub: r.cashRemaining !== null ? `${fmtManYenShort(r.cashRemaining)} / 1,000万円` : ''
  }));

  const invEntries = physicalRows.map(r => ({
    label: r.store,
    color: r.color,
    value: r.inventory,
    valSub: r.invT ? `(目標 ${fmtManYenShort(r.invT)})` : '',
    rate: r.invRate,
    rateSub: (r.inventory !== null && r.invT) ? `${fmtManYenShort(r.inventory)} / ${fmtManYenShort(r.invT)}` : ''
  }));

  const snsFollowerEntries = physicalRows.map(r => ({
    label: r.store,
    color: r.color,
    value: r.snsFollowers,
    valSub: r.snsFollowersT ? `(目標 ${fmtNum(r.snsFollowersT)}人)` : '',
    rate: r.snsFollowersRate,
    rateSub: (r.snsFollowers !== null && r.snsFollowersT) ? `${fmtNum(r.snsFollowers)} / ${fmtNum(r.snsFollowersT)}人` : ''
  }));

  const snsAreaEntries = physicalRows.map(r => ({
    label: r.store,
    color: r.color,
    value: r.snsAreaFollowers,
    valSub: r.snsAreaRate !== null ? `(エリア割合 ${r.snsAreaRate}%)` : '',
    rate: r.snsAreaAchieveRate,
    rateSub: (r.snsAreaFollowers !== null && r.snsAreaT) ? `${fmtNum(r.snsAreaFollowers)} / ${fmtNum(r.snsAreaT)}人` : ''
  }));

  // 成る活 エリア別（全ストアの全エリアをすべて表示）
  const naruAreaAll = [];
  physicalRows.forEach(r => {
    const areas = getNarukatsuAreas(r.store);
    const stats = (r.naru && r.naru.areaStats) ? r.naru.areaStats : [];
    areas.forEach(areaName => {
      const stObj = stats.find(x => x.area === areaName) || { weekdayAvg: null, weekendAvg: null, totalSum: 0 };
      const tObj = r.naruTAreas[areaName] || {};
      const wT = (tObj.weekday !== undefined && tObj.weekday !== '') ? Number(tObj.weekday) : null;
      const eT = (tObj.weekend !== undefined && tObj.weekend !== '') ? Number(tObj.weekend) : null;
      const wRate = (stObj.weekdayAvg !== null && wT && wT > 0) ? Math.round((stObj.weekdayAvg / wT) * 100) : null;
      const eRate = (stObj.weekendAvg !== null && eT && eT > 0) ? Math.round((stObj.weekendAvg / eT) * 100) : null;
      naruAreaAll.push({
        store: r.store,
        area: areaName,
        color: r.color,
        weekdayAvg: stObj.weekdayAvg,
        weekdayT: wT,
        weekdayRate: wRate,
        weekendAvg: stObj.weekendAvg,
        weekendT: eT,
        weekendRate: eRate,
        totalSum: stObj.totalSum || 0
      });
    });
  });

  const naruWeekdayEntries = naruAreaAll.map(a => ({
    label: a.area,
    subLabel: a.store,
    color: a.color,
    value: a.weekdayAvg !== null ? Number(a.weekdayAvg.toFixed(1)) : null,
    valSub: a.weekdayT !== null ? `(目標 ${a.weekdayT}人)` : '',
    rate: a.weekdayRate,
    rateSub: (a.weekdayAvg !== null && a.weekdayT) ? `${a.weekdayAvg.toFixed(1)} / ${a.weekdayT}人` : ''
  }));

  const naruWeekendEntries = naruAreaAll.map(a => ({
    label: a.area,
    subLabel: a.store,
    color: a.color,
    value: a.weekendAvg !== null ? Number(a.weekendAvg.toFixed(1)) : null,
    valSub: a.weekendT !== null ? `(目標 ${a.weekendT}人)` : '',
    rate: a.weekendRate,
    rateSub: (a.weekendAvg !== null && a.weekendT) ? `${a.weekendAvg.toFixed(1)} / ${a.weekendT}人` : ''
  }));

  const naruAreaSectionHtml = `
    <article class="cat-card">
      <header class="cat-header"><h2 class="cat-title">成る活 エリア別参加人数 比較（全エリア表示）</h2></header>
      <div class="cat-body">
        <div class="cmp-dual-grid">
          ${buildCompareBarChartBox('平日（火水木）平均人数（全エリア）', '実数比較', naruWeekdayEntries, false, v => `${Number(v).toFixed(1)}人`)}
          ${buildCompareBarChartBox('平日（火水木）目標達成率（全エリア）', '目標100%ライン基準', naruWeekdayEntries, true, v => `${v}%`)}
        </div>
        <div class="cmp-dual-grid">
          ${buildCompareBarChartBox('土日 平均人数（全エリア）', '実数比較', naruWeekendEntries, false, v => `${Number(v).toFixed(1)}人`)}
          ${buildCompareBarChartBox('土日 目標達成率（全エリア）', '目標100%ライン基準', naruWeekendEntries, true, v => `${v}%`)}
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>ストア</th>
                <th>エリア</th>
                <th class="num">平日目標</th>
                <th class="num">平日平均</th>
                <th class="num">平日達成率</th>
                <th class="num">土日目標</th>
                <th class="num">土日平均</th>
                <th class="num">土日達成率</th>
                <th class="num">延べ人数</th>
              </tr>
            </thead>
            <tbody>
              ${naruAreaAll.map(a => `
                <tr>
                  <td style="white-space:nowrap;"><span class="cmp-color-dot" style="background:${escHtml(a.color)};margin-right:6px;"></span>${escHtml(a.store)}</td>
                  <td><strong>${escHtml(a.area)}</strong></td>
                  <td class="num">${a.weekdayT !== null ? a.weekdayT + '人' : '-'}</td>
                  <td class="num"><strong>${a.weekdayAvg !== null ? a.weekdayAvg.toFixed(1) + '人' : '-'}</strong></td>
                  <td class="num">${a.weekdayRate !== null ? a.weekdayRate + '%' : '-'}</td>
                  <td class="num">${a.weekendT !== null ? a.weekendT + '人' : '-'}</td>
                  <td class="num"><strong>${a.weekendAvg !== null ? a.weekendAvg.toFixed(1) + '人' : '-'}</strong></td>
                  <td class="num">${a.weekendRate !== null ? a.weekendRate + '%' : '-'}</td>
                  <td class="num">${fmtNum(a.totalSum)}人</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </article>
  `;

  el.innerHTML = [
    legendHtml,
    mainTableHtml,
    buildCompareDualSection('売上 比較', salesEntries, fmtYen),
    buildCompareDualSection('月の現預金（発注差引後）比較', cashEntries, fmtYen, '月次基準現預金 − 当月発注額', '一律目標1,000万円に対する達成率'),
    buildCompareDualSection('在庫金額 比較', invEntries, fmtYen, '最新在庫金額', '在庫目標に対する比率'),
    buildCompareDualSection('SNS 総フォロワー数 比較', snsFollowerEntries, v => `${fmtNum(v)}人`),
    buildCompareDualSection('SNS エリアフォロワー数 比較', snsAreaEntries, v => `${fmtNum(v)}人`),
    naruAreaSectionHtml,
    buildCompareDualSection('行コール実施人数 比較', callEntries, v => `${fmtNum(v)}人`),
    buildCompareDualSection('個別モノレコ金額 比較', monoEntries, fmtYen),
    buildCompareDualSection('納車納品金額 比較', delivEntries, fmtYen)
  ].join('');
}

/* =========================================================
 * タブ5.5：スタッフ比較（週・月・年／売上・行コール実施数・レコメンド実施数）
 * ========================================================= */
async function loadStaffCompareTab() {
  const mode = state.staffComparePeriod;
  const periodKey = mode === 'week'
    ? state.staffCompareWeekKey
    : (mode === 'month' ? state.staffCompareMonthKey : state.staffCompareYear);

  if (mode === 'week') {
    renderDateControls('staffCompareDateControls', 'week', state.staffCompareWeekKey, (val) => {
      state.staffCompareWeekKey = val;
      loadStaffCompareTab();
    });
    document.getElementById('staffCompareMetaBar').innerHTML = `<span>スタッフ週次比較（金〜木）：<strong>${escHtml(getWeekRangeLabel(state.staffCompareWeekKey))}</strong></span>`;
  } else if (mode === 'month') {
    renderDateControls('staffCompareDateControls', 'month', state.staffCompareMonthKey, (val) => {
      state.staffCompareMonthKey = val;
      loadStaffCompareTab();
    });
    const mEnd = getMonthEndDate(state.staffCompareMonthKey);
    document.getElementById('staffCompareMetaBar').innerHTML = `<span>スタッフ月次比較（1日〜${Number(mEnd.slice(8, 10))}日締め）：<strong>${escHtml(state.staffCompareMonthKey)}</strong></span>`;
  } else {
    renderDateControls('staffCompareDateControls', 'year', state.staffCompareYear, (val) => {
      state.staffCompareYear = val;
      loadStaffCompareTab();
    });
    document.getElementById('staffCompareMetaBar').innerHTML = `<span>スタッフ年間比較（1/1〜12/31）：<strong>${escHtml(state.staffCompareYear)}年</strong></span>`;
  }

  showLoading('スタッフ比較データを集計中...');
  try {
    const res = await apiCall('getStaffCompareReport', { period_type: mode, period_key: periodKey });
    renderStaffCompareReport(res.stores || [], res.actuals || [], res.targets || [], mode);
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    hideLoading();
  }
}

function renderStaffCompareReport(stores, actuals, targets, mode) {
  const el = document.getElementById('staffCompareContainer');

  // ストア所属順にスタッフ一覧を構築（フクイ→イシカワ→タカオカ→ウェブ）
  const staffList = [];
  const staffStoreMap = {};
  stores.forEach(st => {
    const members = getStoreStaffs(st);
    members.forEach(name => {
      if (!staffStoreMap[name]) {
        staffStoreMap[name] = st;
        staffList.push(name);
      }
    });
  });

  // 期間内に実績・目標がある未登録スタッフがいれば末尾に追加
  const addExtraStaff = (name, st) => {
    const clean = String(name || '').trim();
    if (!clean || clean === 'STORE') return;
    if (!staffStoreMap[clean]) {
      staffStoreMap[clean] = st || '';
      staffList.push(clean);
    }
  };
  actuals.forEach(r => { if (r.staff) addExtraStaff(r.staff, r.store); });
  targets.forEach(t => { if (t.staff) addExtraStaff(t.staff, t.store); });

  // レコメンド実施数（個別モノレコ＋個別コトレコの明細行からスタッフ名で集計）
  const recActualMap = {}; // { staff: { monoCount, monoAmount, kotoCount } }
  const ensureRec = (name, st) => {
    addExtraStaff(name, st);
    if (!recActualMap[name]) recActualMap[name] = { monoCount: 0, monoAmount: 0, kotoCount: 0 };
    return recActualMap[name];
  };

  actuals.forEach(r => {
    if (r.staff || !r.detail_value) return;
    if (r.item_id === 'mono_kobetsu_content' || r.item_id === 'koto_kobetsu_content') {
      const arr = parseJsonSafe(r.detail_value, []);
      if (!Array.isArray(arr)) return;
      arr.forEach(row => {
        const stName = String((row && row.staff) || '').trim();
        if (!stName) return;
        const bucket = ensureRec(stName, r.store);
        if (r.item_id === 'mono_kobetsu_content') {
          bucket.monoCount += 1;
          bucket.monoAmount += Number(row.amount) || 0;
        } else {
          bucket.kotoCount += 1;
        }
      });
    }
  });

  // レコメンド目標件数（t_mono_kobetsu / t_koto_kobetsu の detail_json 内のスタッフ指定行から集計）
  const recTargetMap = {}; // { staff: count }
  targets.forEach(t => {
    if (t.staff || !t.detail_json) return;
    if (t.target_id === 't_mono_kobetsu' || t.target_id === 't_koto_kobetsu') {
      const arr = parseJsonSafe(t.detail_json, []);
      if (!Array.isArray(arr)) return;
      arr.forEach(row => {
        const stName = String((row && row.staff) || '').trim();
        if (!stName) return;
        addExtraStaff(stName, t.store);
        recTargetMap[stName] = (recTargetMap[stName] || 0) + 1;
      });
    }
  });

  const rows = staffList.map(stName => {
    const store = staffStoreMap[stName] || '';
    const color = getStaffColor(stName, store);

    // 売上（実績・目標）
    const sales = actuals
      .filter(r => r.item_id === 'sales_total' && r.staff === stName && r.num_value !== '')
      .reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const salesTRows = targets.filter(t => t.target_id === 't_sales_total' && t.staff === stName && t.total_number !== '' && t.total_number !== null);
    const salesT = salesTRows.length ? salesTRows.reduce((s, t) => s + (Number(t.total_number) || 0), 0) : null;
    const salesRate = (salesT && salesT > 0) ? Math.round((sales / salesT) * 100) : null;

    // 行コール実施数（実績・目標）
    const callCount = actuals
      .filter(r => r.item_id === 'call_count' && r.staff === stName && r.num_value !== '')
      .reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const callTRows = targets.filter(t => t.target_id === 't_call_count' && t.staff === stName && t.total_number !== '' && t.total_number !== null);
    const callT = callTRows.length ? callTRows.reduce((s, t) => s + (Number(t.total_number) || 0), 0) : null;
    const callRate = (callT && callT > 0) ? Math.round((callCount / callT) * 100) : null;

    // レコメンド実施数（実績・目標）
    const recObj = recActualMap[stName] || { monoCount: 0, monoAmount: 0, kotoCount: 0 };
    const recTotal = recObj.monoCount + recObj.kotoCount;
    const recT = recTargetMap[stName] ? recTargetMap[stName] : null;
    const recRate = (recT && recT > 0) ? Math.round((recTotal / recT) * 100) : null;

    return {
      staff: stName,
      store,
      color,
      sales,
      salesT,
      salesRate,
      callCount,
      callT,
      callRate,
      recTotal,
      recMonoCount: recObj.monoCount,
      recMonoAmount: recObj.monoAmount,
      recKotoCount: recObj.kotoCount,
      recT,
      recRate
    };
  });

  const totSales = rows.reduce((s, r) => s + r.sales, 0);
  const totSalesT = rows.reduce((s, r) => s + (r.salesT || 0), 0);
  const totCall = rows.reduce((s, r) => s + r.callCount, 0);
  const totCallT = rows.reduce((s, r) => s + (r.callT || 0), 0);
  const totRec = rows.reduce((s, r) => s + r.recTotal, 0);
  const totRecT = rows.reduce((s, r) => s + (r.recT || 0), 0);

  const legendHtml = `
    <div class="cmp-legend-row">
      <span style="color:var(--text-muted);font-size:11px;">スタッフカラー（所属ストア準拠）：</span>
      ${rows.map(r => `<span class="cmp-legend-item"><span class="cmp-color-dot" style="background:${escHtml(r.color)};"></span>${escHtml(r.staff)}<span class="cmp-store-tag">${escHtml(r.store)}</span></span>`).join('')}
    </div>
  `;

  const tableHtml = `
    <article class="cat-card">
      <header class="cat-header"><h2 class="cat-title">スタッフ別 主要KPI 比較一覧</h2></header>
      <div class="cat-body">
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>スタッフ</th>
                <th>所属</th>
                <th class="num">売上目標</th>
                <th class="num">売上実績</th>
                <th class="num">売上達成率</th>
                <th class="num">行コール目標</th>
                <th class="num">行コール実績</th>
                <th class="num">行コール達成率</th>
                <th class="num">レコメンド目標</th>
                <th class="num">レコメンド実績<br><span style="font-size:10px;">(モノ / コト)</span></th>
                <th class="num">レコメンド達成率</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td style="white-space:nowrap;"><span class="cmp-color-dot" style="background:${escHtml(r.color)};margin-right:6px;"></span><strong>${escHtml(r.staff)}</strong></td>
                  <td style="white-space:nowrap;">${escHtml(r.store)}</td>
                  <td class="num">${r.salesT !== null ? fmtYen(r.salesT) : '-'}</td>
                  <td class="num"><strong>${fmtYen(r.sales)}</strong></td>
                  <td class="num">${r.salesRate !== null ? r.salesRate + '%' : '-'}</td>
                  <td class="num">${r.callT !== null ? fmtNum(r.callT) + '人' : '-'}</td>
                  <td class="num"><strong>${fmtNum(r.callCount)}人</strong></td>
                  <td class="num">${r.callRate !== null ? r.callRate + '%' : '-'}</td>
                  <td class="num">${r.recT !== null ? fmtNum(r.recT) + '件' : '-'}</td>
                  <td class="num"><strong>${fmtNum(r.recTotal)}件</strong><div style="font-size:10px;color:var(--text-light);">モノ${r.recMonoCount} / コト${r.recKotoCount}${r.recMonoAmount ? ` (${fmtManYenShort(r.recMonoAmount)})` : ''}</div></td>
                  <td class="num">${r.recRate !== null ? r.recRate + '%' : '-'}</td>
                </tr>
              `).join('')}
              <tr class="total-row">
                <td colspan="2">スタッフ合計</td>
                <td class="num">${totSalesT ? fmtYen(totSalesT) : '-'}</td>
                <td class="num">${fmtYen(totSales)}</td>
                <td class="num">${totSalesT ? Math.round((totSales / totSalesT) * 100) + '%' : '-'}</td>
                <td class="num">${totCallT ? fmtNum(totCallT) + '人' : '-'}</td>
                <td class="num">${fmtNum(totCall)}人</td>
                <td class="num">${totCallT ? Math.round((totCall / totCallT) * 100) + '%' : '-'}</td>
                <td class="num">${totRecT ? fmtNum(totRecT) + '件' : '-'}</td>
                <td class="num">${fmtNum(totRec)}件</td>
                <td class="num">${totRecT ? Math.round((totRec / totRecT) * 100) + '%' : '-'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </article>
  `;

  const salesEntries = rows.map(r => ({
    label: r.staff,
    subLabel: r.store,
    color: r.color,
    value: r.sales,
    valSub: r.salesT ? `(目標 ${fmtManYenShort(r.salesT)})` : '',
    rate: r.salesRate,
    rateSub: r.salesT ? `${fmtManYenShort(r.sales)} / ${fmtManYenShort(r.salesT)}` : ''
  }));

  const callEntries = rows.map(r => ({
    label: r.staff,
    subLabel: r.store,
    color: r.color,
    value: r.callCount,
    valSub: r.callT ? `(目標 ${fmtNum(r.callT)}人)` : '',
    rate: r.callRate,
    rateSub: r.callT ? `${fmtNum(r.callCount)} / ${fmtNum(r.callT)}人` : ''
  }));

  const recEntries = rows.map(r => ({
    label: r.staff,
    subLabel: r.store,
    color: r.color,
    value: r.recTotal,
    valSub: `(モノ${r.recMonoCount} / コト${r.recKotoCount})`,
    rate: r.recRate,
    rateSub: r.recT ? `${r.recTotal} / ${r.recT}件` : ''
  }));

  el.innerHTML = [
    legendHtml,
    tableHtml,
    buildCompareDualSection('スタッフ別 売上 比較', salesEntries, fmtYen),
    buildCompareDualSection('スタッフ別 行コール実施数 比較', callEntries, v => `${fmtNum(v)}人`),
    buildCompareDualSection('スタッフ別 レコメンド実施数 比較', recEntries, v => `${fmtNum(v)}件`, '個別モノレコ＋個別コトレコ 合計件数', '目標設定（スタッフ指定行）に対する達成率')
  ].join('');
}

/* =========================================================
 * タブ6：年間レビュー（各月1日〜末日締め・ストアカラー連動）
 * ========================================================= */
async function loadAnnualTab() {
  document.getElementById('annualMetaBar').innerHTML = `
    <span>対象年：<strong>${escHtml(state.annualYear)}年（各月1日〜末日締め）</strong></span>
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
  const barColor = state.annualStore === 'ALL' ? '#0f766e' : getStoreColor(state.annualStore);
  const months = [];

  for (let m = 1; m <= 12; m++) {
    const ym = `${year}-${pad2(m)}`;
    const mStart = `${ym}-01`;
    const mEnd = getMonthEndDate(ym);
    const mAct = actuals.filter(r => {
      if (r.staff) return false;
      if (r.period_type === 'day' && r.target_date) {
        return r.target_date >= mStart && r.target_date <= mEnd;
      }
      return r.year_month === ym;
    });
    const mTgt = targets.filter(t => t.period_key === ym && !t.staff);
    const sales = mAct.filter(r => r.item_id === 'sales_total').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const salesTRows = mTgt.filter(t => t.target_id === 't_sales_total');
    let salesT = 0, salesSat = 0, salesCarry = 0;
    salesTRows.forEach(tr => {
      const sg = parseSalesGoalRecord(tr);
      salesT += Number(sg.mustReach !== '' ? sg.mustReach : (tr.total_number || 0)) || 0;
      salesSat += Number(sg.satisfaction || 0) || 0;
      salesCarry += Number(sg.carryover || 0) || 0;
    });
    const call = mAct.filter(r => r.item_id === 'call_count').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const monoK = mAct.filter(r => r.item_id === 'mono_kobetsu_amount').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const deliv = mAct.filter(r => r.item_id === 'delivery_amount').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    const order = mAct.filter(r => r.item_id === 'acc_order_amount').reduce((s, r) => s + (Number(r.num_value) || 0), 0);
    months.push({ m, ym, sales, salesT, salesSat, salesCarry, call, monoK, deliv, order });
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
      <rect x="${gx + 6 + slotW * 0.4}" y="${18 + chartH - hA}" width="${slotW * 0.36}" height="${hA}" fill="${escHtml(barColor)}" rx="3"></rect>
      <text x="${gx + slotW / 2}" y="${svgH - 8}" text-anchor="middle" font-size="11" fill="#475569">${x.m}月</text>
    `;
  }).join('');

  const totSales = months.reduce((s, x) => s + x.sales, 0);
  const totSalesT = months.reduce((s, x) => s + x.salesT, 0);

  el.innerHTML = `
    <article class="cat-card">
      <header class="cat-header"><h2 class="cat-title">${escHtml(year)}年 月別売上推移（灰：目標 ／ 色：実績）</h2></header>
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
                <th class="num">必達目標</th>
                <th class="num">満足目標</th>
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
                  <td class="num">${x.salesT ? fmtYen(x.salesT) : '-'}${x.salesCarry ? `<div style="font-size:10px;color:var(--warn);">繰越:+${fmtYen(x.salesCarry)}</div>` : ''}</td>
                  <td class="num">${x.salesSat ? fmtYen(x.salesSat) : '-'}</td>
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
                <td class="num">${months.reduce((s, x) => s + x.salesSat, 0) ? fmtYen(months.reduce((s, x) => s + x.salesSat, 0)) : '-'}</td>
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

document.addEventListener('DOMContentLoaded', initLoginScreen);
