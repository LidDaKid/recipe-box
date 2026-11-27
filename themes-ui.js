// ---------- recipe box theme drawer (engine in themes.js, from yoink) ----------
FONTS.round = 'Fredoka';
BUILTIN.unshift(T('recipebox', 'recipe box', '#120d12', '#1d151d', '#f7e9f2', '#ff6fb5', '#ffb3d9', '#3a2a39', 'glow', 'solid', 'solid', 'round'));

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
let myThemes = [];
try { myThemes = JSON.parse(store.get('rb-themes', '[]')) || []; } catch { myThemes = []; }
let curTheme = null;
const allThemes = () => myThemes.concat(BUILTIN);
const saveMyThemes = () => store.set('rb-themes', JSON.stringify(myThemes));

function applyTheme(t, save = true) {
  paint(document.documentElement, t);
  if (save) { curTheme = t; store.set('rb-theme', t.id); }
  document.querySelectorAll('.tile[data-id]').forEach(x => x.classList.toggle('on', !!curTheme && x.dataset.id === curTheme.id));
}

(function buildDrawer() {
  const d = document.createElement('div');
  d.innerHTML = `
  <div class="shade" id="shade" hidden></div>
  <div class="drawer" id="drawer" hidden>
    <div class="dhead"><span class="dtitle" id="dTitle">Themes</span><button class="btn small" id="dClose">Close</button></div>
    <div id="dList">
      <div class="lbl">Yours</div><div class="tiles" id="tMine"></div>
      <div class="lbl">All</div><div class="tiles" id="tAll"></div>
    </div>
    <div id="dEdit" hidden>
      <div class="lbl">Name</div><input class="field" id="eName" maxlength="24" autocomplete="off">
      <div class="lbl">Colors</div>
      <div class="ecols">
        <label class="col"><input type="color" id="eBg">Background</label>
        <label class="col"><input type="color" id="eCard">Card</label>
        <label class="col"><input type="color" id="eText">Text</label>
        <label class="col"><input type="color" id="eA1">Main</label>
        <label class="col"><input type="color" id="eA2">Second</label>
        <label class="col"><input type="color" id="eLine">Borders</label>
      </div>
      <div class="lbl">Pattern</div><div class="echips" id="ePat"></div>
      <div class="lbl">Borders</div><div class="echips" id="eBorder"></div>
      <div class="lbl">Title</div><div class="echips" id="eTitle"></div>
      <div class="lbl">Font</div><div class="echips" id="eFont"></div>
      <div class="erow"><button class="btn small" id="eRand">Random</button><button class="btn small danger" id="eDel">Delete</button></div>
      <div class="erow"><button class="btn" id="eCancel">Cancel</button><button class="btn pink" id="eSave">Save</button></div>
    </div>
  </div>`;
  document.body.append(...d.children);
})();

const $t = id => document.getElementById(id);
const drawer = $t('drawer'), shade = $t('shade');
function openThemes() { drawer.hidden = shade.hidden = false; showThemeList(); }
function closeThemes() { if (!$t('dEdit').hidden) cancelEdit(); drawer.hidden = shade.hidden = true; }
$t('dClose').onclick = closeThemes;
shade.onclick = closeThemes;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) closeThemes(); });

function tile(t, editable) {
  const el = document.createElement('div');
  el.className = 'tile'; el.dataset.id = t.id;
  el.innerHTML = `<span class="tt">Recipes</span><div class="tc"><i></i><i></i></div><span class="tn"></span><button class="te" title="Edit">Edit</button>`;
  el.querySelector('.tn').textContent = t.name;
  paint(el, t);
  el.classList.toggle('on', !!curTheme && curTheme.id === t.id);
  el.onclick = e => { if (e.target.closest('.te')) return editTheme(t, editable); applyTheme(t); };
  return el;
}
function showThemeList() {
  $t('dList').hidden = false; $t('dEdit').hidden = true; $t('dTitle').textContent = 'Themes';
  const tm = $t('tMine'), ta = $t('tAll');
  tm.innerHTML = ''; ta.innerHTML = '';
  const add = document.createElement('div');
  add.className = 'tile add'; add.textContent = '+';
  add.onclick = () => editTheme(randomTheme(), false);
  tm.append(add);
  myThemes.forEach(t => tm.append(tile(t, true)));
  BUILTIN.forEach(t => ta.append(tile(t, false)));
}

let draft = null, draftIsMine = false;
const COLOR_FIELDS = { eBg: 'bg', eCard: 'card', eText: 'text', eA1: 'a1', eA2: 'a2', eLine: 'line' };
function chipGroup(el, keys, onPick, styleFn) {
  el.innerHTML = '';
  const set = v => el.querySelectorAll('.echip').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  keys.forEach(k => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'echip'; b.dataset.v = k; b.textContent = k;
    if (styleFn) styleFn(b, k);
    b.onclick = () => { set(k); onPick(k); };
    el.append(b);
  });
  return { set };
}
const live = () => draft && paint(document.documentElement, draft);
const ePat = chipGroup($t('ePat'), Object.keys(PATTERNS), v => { draft.pattern = v; live(); });
const eBorder = chipGroup($t('eBorder'), BORDERS, v => { draft.border = v; live(); }, (b, k) => { b.style.borderStyle = k; if (k === 'double') b.style.borderWidth = '4px'; });
const eTitle = chipGroup($t('eTitle'), Object.keys(TITLES), v => { draft.title = v; live(); });
const eFont = chipGroup($t('eFont'), Object.keys(FONTS), v => { draft.font = v; live(); }, (b, k) => { b.style.fontFamily = `'${FONTS[k]}'`; });
Object.entries(COLOR_FIELDS).forEach(([id, key]) => $t(id).addEventListener('input', e => { draft[key] = e.target.value; live(); }));
$t('eName').addEventListener('input', e => { draft.name = e.target.value; });

function loadDraft() {
  Object.entries(COLOR_FIELDS).forEach(([id, key]) => { $t(id).value = draft[key]; });
  $t('eName').value = draft.name;
  ePat.set(draft.pattern); eBorder.set(draft.border); eTitle.set(draft.title); eFont.set(draft.font);
  live();
}
function editTheme(t, isMine) {
  draft = { ...t }; draftIsMine = isMine;
  if (!isMine) { draft.id = null; draft.name = t.id ? t.name + ' 2' : t.name; }
  $t('dList').hidden = true; $t('dEdit').hidden = false;
  $t('dTitle').textContent = isMine ? 'Edit theme' : 'New theme';
  $t('eDel').hidden = !isMine; $t('eDel').textContent = 'Delete';
  loadDraft(); drawer.scrollTop = 0;
}
function randomTheme() {
  const h = Math.random() * 360, light = Math.random() < .3, h2 = h + 120 + Math.random() * 120;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const t = light
    ? { bg: hsl(h, 80, 96), card: '#ffffff', text: hsl(h, 40, 18), a1: hsl(h, 85, 60), a2: hsl(h2, 80, 70), line: hsl(h, 60, 86) }
    : { bg: hsl(h, 25, 5), card: hsl(h, 20, 10), text: hsl(h, 40, 94), a1: hsl(h, 95, 63), a2: hsl(h2, 90, 75), line: hsl(h, 25, 22) };
  return { id: null, name: 'my theme', ...t, pattern: pick(Object.keys(PATTERNS)), border: pick(BORDERS), title: pick(Object.keys(TITLES)), font: pick(Object.keys(FONTS)) };
}
$t('eRand').onclick = () => { const keep = { id: draft.id, name: draft.name }; draft = { ...randomTheme(), ...keep }; loadDraft(); };
function cancelEdit() { draft = null; if (curTheme) applyTheme(curTheme, false); showThemeList(); }
$t('eCancel').onclick = cancelEdit;
$t('eSave').onclick = () => {
  draft.name = (draft.name || '').trim() || 'my theme';
  if (draftIsMine && draft.id) myThemes = myThemes.map(t => t.id === draft.id ? draft : t);
  else { draft.id = 'c' + Date.now().toString(36); myThemes.unshift(draft); }
  const t = draft; draft = null;
  saveMyThemes(); applyTheme(t); showThemeList();
};
$t('eDel').onclick = () => {
  const b = $t('eDel');
  if (b.textContent !== 'Sure?') { b.textContent = 'Sure?'; return; }
  const id = draft.id;
  myThemes = myThemes.filter(t => t.id !== id); draft = null; saveMyThemes();
  if (curTheme && curTheme.id === id) applyTheme(BUILTIN[0]); else if (curTheme) applyTheme(curTheme, false);
  showThemeList();
};
function importThemes(list) {
  if (!Array.isArray(list)) return;
  for (const t of list) if (t && t.id && !myThemes.some(m => m.id === t.id)) myThemes.push(t);
  saveMyThemes();
}

applyTheme(allThemes().find(t => t.id === store.get('rb-theme', 'recipebox')) || BUILTIN[0]);
