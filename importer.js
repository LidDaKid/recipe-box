// Recipe import: from a link (reads the schema.org Recipe JSON-LD most recipe sites include) or from pasted text.
// A static site can't fetch other sites directly (CORS), so links go through public CORS relays, tried in order.
const RELAYS = [
  { url: u => u },
  { url: u => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u) },
  { url: u => 'https://api.allorigins.win/get?url=' + encodeURIComponent(u), json: 'contents' },
  { url: u => 'https://api.codetabs.com/v1/proxy/?quest=' + encodeURIComponent(u) },
  { url: u => 'https://corsproxy.io/?url=' + encodeURIComponent(u) },
];

async function fetchOne(relay, url, as, ms){
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(relay.url(url), { signal: ctl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    if (as === 'blob') {
      if (relay.json) throw new Error('skip');
      const b = await res.blob();
      if (b.type.startsWith('image/') && b.size > 500) return b;
      throw new Error('not an image');
    }
    const txt = relay.json ? (await res.json())[relay.json] : await res.text();
    if (!txt || txt.length < 200) throw new Error('empty page');
    return txt;
  } finally { clearTimeout(t); }
}

// every relay at once; first one that passes `check` wins
async function raceRelays(url, as, check = x => x, ms = 20000){
  let gotPage = false;
  try {
    return await Promise.any(RELAYS.map(async relay => {
      const got = await fetchOne(relay, url, as, ms);
      gotPage = true;
      const ok = await check(got);
      if (!ok) throw new Error('no recipe found');
      return ok;
    }));
  } catch { throw new Error(gotPage ? 'no recipe found' : 'fetch failed'); }
}
const fetchVia = (url, as = 'text') => raceRelays(url, as);

const decodeHTML = s => { const d = new DOMParser().parseFromString('<!doctype html><body>' + String(s ?? ''), 'text/html'); return (d.body.textContent || '').replace(/\s+/g, ' ').trim(); };

function isoMinutes(s){
  if (!s || typeof s !== 'string') return '';
  const m = s.match(/P(?:(\d+)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?)?/i);
  if (!m) return '';
  const mins = (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + Math.round(+m[3] || 0);
  return mins ? String(mins) : '';
}
function textMinutes(s){
  if (!s) return '';
  let mins = 0;
  const h = s.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i); if (h) mins += Math.round(+h[1] * 60);
  const m = s.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/i); if (m) mins += +m[1];
  if (!h && !m) { const n = s.match(/^\s*(\d+)\s*$/); if (n) mins = +n[1]; }
  return mins ? String(mins) : '';
}
const servingsFrom = y => {
  const list = Array.isArray(y) ? y : [y];
  for (const v of list) { const m = String(v ?? '').match(/\d+(?:\s*(?:-|to)\s*\d+)?/); if (m) return m[0].replace(/\s*to\s*/, '-').replace(/\s+/g, ''); }
  return '';
};
const numOnly = v => { const m = String(v ?? '').replace(',', '').match(/\d+(?:\.\d+)?/); return m ? String(Math.round(parseFloat(m[0]) * 10) / 10) : ''; };

function guessMeal(cats){
  const t = cats.join(' ').toLowerCase(), out = new Set();
  if (/breakfast|brunch/.test(t)) out.add('breakfast');
  if (/lunch|sandwich/.test(t)) out.add('lunch');
  if (/dinner|main|entr[eé]e|supper/.test(t)) out.add('dinner');
  if (/snack|appetizer|starter/.test(t)) out.add('snack');
  if (/dessert|cookie|cake|baking|sweet|pie|candy/.test(t)) out.add('dessert');
  if (/drink|beverage|cocktail|smoothie|mocktail/.test(t)) out.add('drink');
  return [...out];
}

function findRecipeNode(node){
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) { for (const n of node) { const f = findRecipeNode(n); if (f) return f; } return null; }
  const type = node['@type'];
  if (type === 'Recipe' || (Array.isArray(type) && type.includes('Recipe'))) return node;
  for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item']) { const f = findRecipeNode(node[k]); if (f) return f; }
  return null;
}

function flattenSteps(ins){
  const out = [];
  const walk = (x) => {
    if (!x) return;
    if (typeof x === 'string') { decodeHTMLLines(x).forEach(l => out.push(l)); return; }
    if (Array.isArray(x)) { x.forEach(walk); return; }
    const type = Array.isArray(x['@type']) ? x['@type'].join() : x['@type'];
    if (/HowToSection/.test(type || '')) { if (x.name) out.push(decodeHTML(x.name).replace(/:?\s*$/, ':')); walk(x.itemListElement); return; }
    if (x.text) { decodeHTMLLines(x.text).forEach(l => out.push(l)); return; }
    if (x.name) out.push(decodeHTML(x.name));
    if (x.itemListElement) walk(x.itemListElement);
  };
  walk(ins);
  return out.filter(Boolean);
}
const decodeHTMLLines = s => String(s).replace(/<br\s*\/?>|<\/p>|<\/li>/gi, '\n').split(/\n+/).map(decodeHTML).filter(Boolean);

function imageUrlOf(img){
  if (!img) return '';
  if (typeof img === 'string') return img;
  if (Array.isArray(img)) { for (const i of img) { const u = imageUrlOf(i); if (u) return u; } return ''; }
  return img.url || img.contentUrl || '';
}

function recipeFromJsonLd(doc, pageUrl){
  for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
    let data;
    try { data = JSON.parse(s.textContent.replace(/^\s*<!--|-->\s*$/g, '')); } catch { continue; }
    const r = findRecipeNode(data);
    if (r) return recipeFromNode(r, pageUrl);
  }
  return null;
}

function recipeFromNode(r, pageUrl){
  {
    const prep = isoMinutes(r.prepTime), cook = isoMinutes(r.cookTime), tot = isoMinutes(r.totalTime);
    const n = r.nutrition || {};
    const cats = [].concat(r.recipeCategory || [], r.name || '');
    const imgUrl = imageUrlOf(r.image);
    return {
      name: decodeHTML(r.name || ''),
      prep, cook: cook || (tot && prep ? String(Math.max(0, +tot - +prep)) : tot) || '',
      servings: servingsFrom(r.recipeYield),
      tags: [].concat(r.recipeCuisine || []).map(t => decodeHTML(t).toLowerCase()).filter(Boolean).slice(0, 3),
      meal: guessMeal(cats.map(String)),
      nutrition: {
        calories: numOnly(n.calories), protein: numOnly(n.proteinContent), carbs: numOnly(n.carbohydrateContent),
        fat: numOnly(n.fatContent), fiber: numOnly(n.fiberContent), sugar: numOnly(n.sugarContent), sodium: numOnly(n.sodiumContent),
      },
      ingredients: [].concat(r.recipeIngredient || r.ingredients || []).map(decodeHTML).filter(Boolean),
      steps: flattenSteps(r.recipeInstructions),
      imageUrl: imgUrl ? (() => { try { return new URL(imgUrl, pageUrl).href; } catch { return ''; } })() : '',
    };
  }
}

// cover: try to pull the image in as a real saved copy; fall back to linking the web image
async function attachCover(rec){
  if (!rec.imageUrl) return rec;
  try { rec.cover = await shrink(await raceRelays(rec.imageUrl, 'blob', b => b, 10000)); }
  catch { rec.cover = rec.imageUrl; }
  return rec;
}

async function importFromUrl(url){
  url = url.trim();
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  const rec = await raceRelays(url, 'text', html => {
    const r = recipeFromJsonLd(new DOMParser().parseFromString(html, 'text/html'), url);
    return r && (r.ingredients.length || r.steps.length) ? r : null;
  });
  rec.notes = 'From ' + url;
  return rec;
}

// data sent over by the bookmark button: either a schema Recipe node or the page's text
async function importFromBookmark(payload){
  const { u, n, t, title } = payload;
  let rec;
  if (n) rec = recipeFromNode(n, u);
  else { rec = recipeFromText(t || ''); if (!rec.name || rec.name.length > 90) rec.name = title || rec.name; }
  if (u) rec.notes = [rec.notes, 'From ' + u].filter(Boolean).join('\n');
  return rec;
}

// bookmarklet source: runs on the recipe page itself, so no relay needed
function bookmarkletCode(appUrl){
  const fn = function(APP){
    var find = function(x){
      if (!x || typeof x !== 'object') return null;
      if (Array.isArray(x)) { for (var i = 0; i < x.length; i++) { var f = find(x[i]); if (f) return f; } return null; }
      var ty = x['@type']; if (ty === 'Recipe' || (Array.isArray(ty) && ty.indexOf('Recipe') > -1)) return x;
      var ks = ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item'];
      for (var j = 0; j < ks.length; j++) { var g = find(x[ks[j]]); if (g) return g; }
      return null;
    };
    var node = null, ss = document.querySelectorAll('script[type="application/ld+json"]');
    for (var i = 0; i < ss.length && !node; i++) { try { node = find(JSON.parse(ss[i].textContent)); } catch (e) {} }
    var p = { u: location.href, title: document.title };
    if (node) {
      var keep = ['name', 'image', 'prepTime', 'cookTime', 'totalTime', 'recipeYield', 'recipeCategory', 'recipeCuisine', 'nutrition', 'recipeIngredient', 'recipeInstructions'], n = {};
      keep.forEach(function(k){ if (node[k] != null) n[k] = node[k]; });
      p.n = n;
    } else {
      var sel = String(window.getSelection ? window.getSelection() : '');
      p.t = (sel.length > 50 ? sel : document.body.innerText).slice(0, 30000);
    }
    window.open(APP + '#/import/' + encodeURIComponent(JSON.stringify(p)), '_blank');
  };
  return 'javascript:(' + fn.toString().replace(/\s*\n\s*/g, ' ') + ')(' + JSON.stringify(appUrl) + ');void 0';
}

// ---------- pasted text ----------
function recipeFromText(text){
  const lines = text.split(/\r?\n/).map(l => l.trim());
  const H = {
    ing: /^(ingredients?)\s*:?\s*$/i,
    step: /^(instructions?|directions?|steps?|method|preparation|how to make( it)?)\s*:?\s*$/i,
    notes: /^(notes?|tips?|recipe notes?)\s*:?\s*$/i,
  };
  const out = { name: '', prep: '', cook: '', servings: '', tags: [], meal: [], nutrition: {}, ingredients: [], steps: [], notes: '' };
  let mode = null; const noteLines = [];
  const clean = l => l.replace(/^[\s•●○◦▪▢□☐✓✔\-*–·]+/, '').trim();
  for (const raw of lines) {
    if (!raw) continue;
    if (H.ing.test(raw)) { mode = 'ing'; continue; }
    if (H.step.test(raw)) { mode = 'step'; continue; }
    if (H.notes.test(raw)) { mode = 'notes'; continue; }
    const lower = raw.toLowerCase();
    let m;
    if ((m = lower.match(/^prep(?:aration)?(?: time)?\s*:?\s*(.+)$/)) && textMinutes(m[1])) { out.prep = textMinutes(m[1]); continue; }
    if ((m = lower.match(/^(?:cook|bake|baking|cooking)(?: time)?\s*:?\s*(.+)$/)) && textMinutes(m[1])) { out.cook = textMinutes(m[1]); continue; }
    if ((m = lower.match(/^total(?: time)?\s*:?\s*(.+)$/)) && textMinutes(m[1])) { if (!out.cook) out._total = textMinutes(m[1]); continue; }
    if ((m = lower.match(/^(?:servings?|serves|yield|makes)\s*:?\s*(.+)$/)) && servingsFrom(m[1])) { out.servings = servingsFrom(m[1]); continue; }
    if (!mode) { if (!out.name) out.name = raw; continue; }
    if (mode === 'ing') { const c = clean(raw); if (c) out.ingredients.push(c); }
    else if (mode === 'step') { const c = clean(raw).replace(/^(step\s*)?\d+\s*[.):-]\s*/i, ''); if (c) out.steps.push(c); }
    else noteLines.push(raw);
  }
  if (!out.cook && out._total) out.cook = out.prep ? String(Math.max(0, +out._total - +out.prep)) : out._total;
  delete out._total;
  out.notes = noteLines.join('\n');
  return out;
}
