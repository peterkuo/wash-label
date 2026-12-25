'use strict';

const el = id => document.getElementById(id);
const STORAGE_LANG_KEY = 'wash-label.language';
const STORAGE_STATE_KEY = 'wash-label.state.v1';

const languageSelect = el('language');
const dialog = document.querySelector('dialog');
const canvas = el('cardCanvas');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoClear');

let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try {
  langChoice = langChoice || matchLanguage(localStorage.getItem(STORAGE_LANG_KEY));
} catch {}

let state = {
  selected: [],
  nickname: '',
  note: '',
  photoDataUrl: ''
};
let photoImg = null;
let undoSnapshot = null;
let toastTimer = null;

function currentLang() {
  return langChoice || detectLanguage(navigator.languages, navigator.language);
}

function getDict() {
  return messages[currentLang()] || messages['zh-TW'];
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;
    if (Array.isArray(parsed.selected)) {
      state.selected = parsed.selected.filter(id => typeof id === 'string' && SYMBOL_MAP[id]);
    }
    if (typeof parsed.nickname === 'string') state.nickname = parsed.nickname.slice(0, 40);
    if (typeof parsed.note === 'string') state.note = parsed.note.slice(0, 80);
    if (typeof parsed.photoDataUrl === 'string' && parsed.photoDataUrl.startsWith('data:image/')) {
      state.photoDataUrl = parsed.photoDataUrl;
    }
  } catch {
    // Ignore corrupt saved data and start cleanly.
    state = { selected: [], nickname: '', note: '', photoDataUrl: '' };
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify({
      selected: state.selected,
      nickname: state.nickname,
      note: state.note,
      photoDataUrl: state.photoDataUrl
    }));
  } catch {
    // If photo exceeds storage quota, save text & tags without the photo.
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify({
        selected: state.selected,
        nickname: state.nickname,
        note: state.note,
        photoDataUrl: ''
      }));
    } catch {}
  }
}

function hasUserWork() {
  return state.selected.length > 0 || Boolean(state.nickname.trim()) || Boolean(state.note.trim()) || Boolean(state.photoDataUrl);
}

function showToast(text, withUndo = false) {
  clearTimeout(toastTimer);
  toastText.textContent = text;
  undoBtn.hidden = !withUndo;
  toast.hidden = false;
  toastTimer = setTimeout(() => {
    toast.hidden = true;
    undoBtn.hidden = true;
    undoSnapshot = null;
  }, withUndo ? 5000 : 1900);
}

function statusIconSvg(level) {
  if (level === 'danger') {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  }
  if (level === 'safe') {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  if (level === 'caution') {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5v7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.6" fill="currentColor"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
}

function buildSymbolPicker() {
  const container = el('symbolGroups');
  const t = getDict();
  container.innerHTML = '';

  for (const cat of WASH_CATEGORIES) {
    const items = WASH_SYMBOLS.filter(s => s.category === cat.id);
    const groupEl = document.createElement('section');
    groupEl.className = 'sym-group';

    const head = document.createElement('div');
    head.className = 'sym-group-head';
    const title = document.createElement('h2');
    title.textContent = t.catTitles[cat.id];
    const hint = document.createElement('span');
    hint.textContent = t.catHints[cat.id];
    head.append(title, hint);

    const grid = document.createElement('div');
    grid.className = 'sym-grid';
    grid.dataset.cols = String(items.length === 4 ? 4 : items.length === 8 ? 4 : items.length === 6 ? 6 : 3);

    for (const sym of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sym-btn';
      btn.dataset.symbolId = sym.id;
      if (sym.id === 'dry-no' || sym.id === 'wash-no') btn.dataset.danger = 'true';
      const active = state.selected.includes(sym.id);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.setAttribute('aria-label', t.symbols[sym.id].full);
      btn.innerHTML = symbolSvg(sym.id) + `<span class="sym-label">${t.symbols[sym.id].short}</span>`;
      btn.onclick = () => {
        state.selected = toggleSymbolSelection(state.selected, sym.id);
        saveState();
        renderAll();
      };
      grid.append(btn);
    }

    groupEl.append(head, grid);
    container.append(groupEl);
  }
}

function renderVerdictAndCard() {
  const lang = currentLang();
  const t = getDict();
  const verdict = evaluateCare(state.selected);

  const panel = el('verdictPanel');
  panel.dataset.level = verdict.level;
  el('verdictIcon').innerHTML = statusIconSvg(verdict.level);
  el('verdictTitle').textContent = t[verdict.headlineKey];
  el('verdictSub').textContent = t[verdict.subKey];

  const tipsEl = el('verdictTips');
  tipsEl.innerHTML = '';
  if (verdict.tips.length > 0) {
    for (const key of verdict.tips) {
      const li = document.createElement('li');
      li.textContent = t[key];
      tipsEl.append(li);
    }
    tipsEl.hidden = false;
  } else {
    tipsEl.hidden = true;
  }

  const bar = el('selectedBar');
  const chipsEl = el('selectedChips');
  chipsEl.innerHTML = '';
  if (state.selected.length > 0) {
    for (const id of state.selected) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.setAttribute('aria-label', `${t.removeChipPrefix} ${t.symbols[id].full}`);
      const labelSpan = document.createElement('span');
      labelSpan.textContent = t.symbols[id].short;
      const xSpan = document.createElement('span');
      xSpan.className = 'chip-x';
      xSpan.textContent = '×';
      chip.append(labelSpan, xSpan);
      chip.onclick = () => {
        state.selected = state.selected.filter(s => s !== id);
        saveState();
        renderAll();
      };
      chipsEl.append(chip);
    }
    bar.hidden = false;
  } else {
    bar.hidden = true;
  }

  // Update button aria-pressed states without rebuilding DOM unnecessarily
  for (const btn of document.querySelectorAll('[data-symbol-id]')) {
    const active = state.selected.includes(btn.dataset.symbolId);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }

  // Render 1080px preview canvas
  renderReminderCard(canvas, {
    lang,
    t,
    selected: state.selected,
    verdict,
    nickname: state.nickname,
    note: state.note,
    photoImg,
    release: typeof RELEASE === 'string' ? RELEASE : 'v001'
  });

  el('removePhoto').hidden = !photoImg && !state.photoDataUrl;
}

function buildCopySummary() {
  const t = getDict();
  const verdict = evaluateCare(state.selected);
  const lines = [t.copyHeader];
  if (state.nickname.trim()) lines.push(t.copyItemPrefix + state.nickname.trim());
  lines.push(t.copyVerdictPrefix + t[verdict.headlineKey]);
  for (const key of verdict.tips.slice(0, 5)) {
    lines.push('・' + t[key]);
  }
  if (state.note.trim()) lines.push(t.copyNotePrefix + state.note.trim());
  lines.push(t.copyFooter);
  return lines.join('\n');
}

function canvasToPngBlob() {
  return new Promise((resolve, reject) => {
    if (!canvas.toBlob) {
      reject(Error('toBlob unavailable'));
      return;
    }
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(Error('PNG encode failed'));
    }, 'image/png');
  });
}

function safeFileSlug() {
  const base = state.nickname.trim().replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 20);
  return base ? `wash-label-${base}.png` : 'wash-label-reminder.png';
}

function updateShareVisibility() {
  const shareBtn = el('shareCard');
  if (!navigator.canShare || typeof File !== 'function') {
    shareBtn.hidden = true;
    return;
  }
  try {
    const testFile = new File([new Uint8Array([1])], 'test.png', { type: 'image/png' });
    shareBtn.hidden = !navigator.canShare({ files: [testFile] });
  } catch {
    shareBtn.hidden = true;
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code] || messages['zh-TW'];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appName;
  el('version').textContent = `${RELEASE} · ${t.versionSuffix}`;
  if (languageSelect.options.length > 0) {
    languageSelect.options[0].textContent = t.auto;
    languageSelect.value = langChoice || 'auto';
  }
  el('language').setAttribute('aria-label', t.language);
  el('help').setAttribute('aria-label', t.help);
  el('close').setAttribute('aria-label', t.close);
  el('nicknameInput').placeholder = t.nicknamePlaceholder;
  el('noteInput').placeholder = t.notePlaceholder;
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key]) node.textContent = t[key];
  }
}

function renderAll() {
  translate();
  buildSymbolPicker();
  renderVerdictAndCard();
}

// Language selector setup
languageSelect.add(new Option('', 'auto'));
for (const [code, dict] of Object.entries(messages)) {
  languageSelect.add(new Option(dict.name, code));
}
languageSelect.onchange = () => {
  langChoice = matchLanguage(languageSelect.value);
  try {
    if (langChoice) localStorage.setItem(STORAGE_LANG_KEY, langChoice);
    else localStorage.removeItem(STORAGE_LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  renderAll();
};
window.addEventListener('languagechange', () => {
  if (!langChoice) renderAll();
});

// Wire controls
el('help').onclick = () => dialog.showModal();

el('reset').onclick = () => {
  if (!state.selected.length) return;
  undoSnapshot = { ...state, selected: [...state.selected] };
  state.selected = [];
  saveState();
  renderAll();
  showToast(getDict().clearDone, true);
};

undoBtn.onclick = () => {
  if (!undoSnapshot) return;
  state = { ...undoSnapshot, selected: [...undoSnapshot.selected] };
  undoSnapshot = null;
  saveState();
  el('nicknameInput').value = state.nickname;
  el('noteInput').value = state.note;
  toast.hidden = true;
  undoBtn.hidden = true;
  renderAll();
};

el('nicknameInput').addEventListener('input', event => {
  state.nickname = event.target.value.slice(0, 40);
  saveState();
  renderVerdictAndCard();
});

el('noteInput').addEventListener('input', event => {
  state.note = event.target.value.slice(0, 80);
  saveState();
  renderVerdictAndCard();
});

el('photoInput').addEventListener('change', async event => {
  const errEl = el('photoError');
  errEl.hidden = true;
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const { dataUrl, img } = await readLocalThumbnail(file, 360);
    state.photoDataUrl = dataUrl;
    photoImg = img;
    saveState();
    renderVerdictAndCard();
  } catch {
    errEl.textContent = getDict().photoFailed;
    errEl.hidden = false;
  } finally {
    event.target.value = '';
  }
});

el('removePhoto').onclick = () => {
  state.photoDataUrl = '';
  photoImg = null;
  el('photoError').hidden = true;
  saveState();
  renderVerdictAndCard();
};

el('downloadPng').onclick = async () => {
  try {
    const blob = await canvasToPngBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = safeFileSlug();
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(getDict().pngSavedToast);
  } catch {
    showToast(getDict().copyFailedToast);
  }
};

el('shareCard').onclick = async () => {
  try {
    const blob = await canvasToPngBlob();
    const file = new File([blob], safeFileSlug(), { type: 'image/png' });
    await navigator.share({
      title: getDict().appName,
      text: buildCopySummary(),
      files: [file]
    });
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    el('downloadPng').click();
  }
};

el('copyText').onclick = async () => {
  const text = buildCopySummary();
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      showToast(getDict().copiedToast);
      return;
    }
    throw Error('Clipboard API unavailable');
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      showToast(ok ? getDict().copiedToast : getDict().copyFailedToast);
    } catch {
      showToast(getDict().copyFailedToast);
    }
  }
};

// Initial boot
loadState();
el('nicknameInput').value = state.nickname;
el('noteInput').value = state.note;
if (state.photoDataUrl) {
  const img = new Image();
  img.onload = () => {
    photoImg = img;
    renderVerdictAndCard();
  };
  img.onerror = () => {
    state.photoDataUrl = '';
    photoImg = null;
    saveState();
    renderVerdictAndCard();
  };
  img.setAttribute('src', state.photoDataUrl);
}
updateShareVisibility();
renderAll();
