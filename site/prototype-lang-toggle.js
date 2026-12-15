// PROTOTYPE — throwaway. Question: "What should the 中文／法文 interface switch look like?"
// Three variants of the existing SCR-001 page, switchable via ?variant=A|B|C and the floating bottom bar.
// Only runs on localhost so it can never show on GitHub Pages. Translation is a crude text-node pass, not real i18n.
if (!['localhost', '127.0.0.1'].includes(location.hostname)) throw new Error('prototype only on localhost');

const MONTHS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const EXACT = {
  '日期聽力練習': 'Exercice d’écoute', '題型': 'Type de question', '日期題': 'Dates', '電話號碼題': 'Numéros de téléphone',
  '語速': 'Vitesse', '正常': 'Normale', '慢': 'Lente', '▶ 播放': '▶ Écouter', '只練特殊念法題': 'Seulement les cas particuliers',
  '日': 'Jour', '月': 'Mois', '未選': '— choisir —', '電話號碼': 'Numéro de téléphone', '對答案': 'Vérifier', '下一題': 'Question suivante',
  '答對了！': 'Bravo, c’est juste !', '答錯了': 'Ce n’est pas ça', '播放中…': 'Lecture…', '下一題起生效': 'Prend effet à la question suivante',
  '按「下一題」繼續': 'Appuyez sur « Question suivante »', '先對答案才能換下一題': 'Vérifiez d’abord votre réponse',
  '這題有連音': 'Liaison dans cette question', '‿ 表示連音': '‿ indique une liaison', '這題有不省略的念法': 'Pas d’élision ici',
  '請填寫電話號碼': 'Saisissez le numéro', '只能填數字': 'Chiffres uniquement', '請填 10 碼數字': 'Saisissez 10 chiffres',
  '請填寫日期和月份': 'Saisissez le jour et le mois', '日要填 1～31': 'Le jour doit être entre 1 et 31',
  '再按 ▶ 播放才會用慢速': 'Réécoutez (▶) pour la vitesse lente', '再按 ▶ 播放才會用正常速度': 'Réécoutez (▶) pour la vitesse normale',
  '播放失敗，請再按一次 ▶ 播放': 'Échec de lecture, appuyez encore sur ▶',
  '你的瀏覽器沒有法文語音，請改用 Chrome、Edge 或 Safari': 'Pas de voix française : utilisez Chrome, Edge ou Safari',
  '按 ▶ 播放 聽題目，再填寫你聽到的日期': 'Appuyez sur ▶ pour écouter, puis saisissez la date entendue',
  '按 ▶ 播放 聽題目，再填寫你聽到的電話號碼': 'Appuyez sur ▶ pour écouter, puis saisissez le numéro entendu',
};
const PATTERNS = [
  [/^(\d+) 月$/, (_, m) => MONTHS_FR[m - 1]],
  [/本次：答對 (\d+)／(\d+) 題/, (_, c, a) => `Cette session : ${c} / ${a} bonnes réponses`],
  [/(\d+) 月 (\d+) 日/g, (_, m, d) => `${d} ${MONTHS_FR[m - 1]}`],
  [/正確答案：/, () => 'Bonne réponse : '], [/你的答案：/, () => 'Votre réponse : '], [/聽錯：/, () => 'Mal entendu : '],
  [/(\S+) 前面的 le 不省略/, (_, w) => `pas d’élision de « le » devant ${w}`], [/、/g, () => ', '], [/（/g, () => ' ('], [/）/g, () => ')'],
];
const toFr = (zh) => {
  const t = zh.trim();
  if (!t || !/[一-龥]/.test(t)) return null;
  const fr = EXACT[t] ?? PATTERNS.reduce((s, [re, fn]) => s.replace(re, fn), t);
  return fr === t ? null : zh.replace(t, fr);
};

// ---- translation pass over <main> ----
let mode = 'zh'; // 'zh' | 'fr' | 'both'
const original = new WeakMap(); // text node -> its Chinese text
const main = document.querySelector('main');
const observer = new MutationObserver(() => apply());
function textNodes() {
  const out = [];
  const walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('[lang="fr"], .proto-ui') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  while (walk.nextNode()) out.push(walk.currentNode);
  return out;
}
function apply() {
  observer.disconnect();
  main.querySelectorAll('.proto-fr').forEach((s) => s.remove());
  for (const n of textNodes()) {
    if (!original.has(n)) original.set(n, n.nodeValue);
    const zh = original.get(n);
    const fr = toFr(zh);
    n.nodeValue = mode === 'fr' && fr ? fr : mode === 'both' && fr && n.parentElement.tagName === 'OPTION' ? `${zh.trim()} · ${fr.trim()}` : zh;
    if (mode === 'both' && fr && n.parentElement.tagName !== 'OPTION' && zh.trim()) {
      const s = Object.assign(document.createElement('small'), { className: 'proto-fr', lang: 'fr', textContent: fr.trim() });
      n.after(s);
    }
  }
  document.title = mode === 'fr' ? EXACT['日期聽力練習'] : '日期聽力練習';
  document.documentElement.lang = mode === 'fr' ? 'fr' : 'zh-Hant';
  renderState(); // before re-observing: variant sync may touch DOM inside <main>
  observer.observe(main, { childList: true, subtree: true, characterData: true });
}
const setMode = (m) => { mode = m; apply(); };

// ---- variants ----
const css = document.head.appendChild(document.createElement('style'));
css.textContent = `
  .proto-fr { display:block; font-size:.75em; color:#666; font-style:italic; line-height:1.2; }
  label .proto-fr, legend .proto-fr, button .proto-fr { display:inline; margin-left:.3em; }
  .proto-bar { position:fixed; left:50%; bottom:1rem; transform:translateX(-50%); z-index:99; display:flex; gap:.5rem; align-items:center;
    background:#222; color:#fff; padding:.35rem .6rem; border-radius:999px; box-shadow:0 4px 14px #0006; font:14px system-ui; }
  .proto-bar button { background:none; border:0; color:#fff; font-size:1.1rem; cursor:pointer; padding:0 .4rem; }
  .proto-state { position:fixed; right:.5rem; bottom:4rem; font:12px monospace; background:#ffe; border:1px dashed #aa8; padding:.3rem .5rem; z-index:99; }
  /* A */
  .vA-head { display:flex; justify-content:space-between; align-items:center; }
  .vA-seg { display:inline-flex; border:1px solid #1a5fb4; border-radius:999px; overflow:hidden; }
  .vA-seg button { border:0; border-radius:0; padding:.25rem .8rem; font-size:.95rem; background:#fff; color:#1a5fb4; }
  .vA-seg button[aria-pressed="true"] { background:#1a5fb4; color:#fff; }
  /* C */
  .vC-overlay { position:fixed; inset:0; background:#1a5fb4ee; display:grid; place-items:center; z-index:50; }
  .vC-card { background:#fff; border-radius:1rem; padding:2rem; text-align:center; max-width:22rem; }
  .vC-card button { display:block; width:100%; margin:.6rem 0; font-size:1.3rem; padding:.8rem; }
  .vC-foot { margin-top:2rem; text-align:center; font-size:.9rem; color:#555; }
  .vC-foot a { color:#1a5fb4; cursor:pointer; }
`;
const ui = (html) => Object.assign(document.createElement('div'), { className: 'proto-ui', innerHTML: html });
let mounted = [];
const mount = (el, where, how = 'append') => { where[how](el); mounted.push(el); return el; };

const VARIANTS = {
  A: {
    name: '標題旁切換鈕（中文｜Français）',
    mount() {
      const h1 = main.querySelector('h1');
      const head = mount(ui(''), h1, 'before');
      head.classList.add('vA-head');
      head.append(h1);
      const seg = ui('<span class="vA-seg"><button type="button" data-m="zh">中文</button><button type="button" data-m="fr" lang="fr">Français</button></span>');
      head.append(seg);
      seg.addEventListener('click', (e) => e.target.dataset.m && setMode(e.target.dataset.m));
      this.sync = () => seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === mode));
      setMode('zh');
    },
    unmount() { const head = main.querySelector('.vA-head'); head?.replaceWith(main.querySelector('h1')); },
  },
  B: {
    name: '設定列「介面語言」三選一（含中法對照）',
    mount() {
      const fs = mount(ui(`<fieldset id="proto-lang"><legend>介面語言</legend>
        <label><input type="radio" name="proto-lang" value="zh"> 中文</label>
        <label><input type="radio" name="proto-lang" value="both"> 中法對照</label>
        <label lang="fr"><input type="radio" name="proto-lang" value="fr"> Français</label></fieldset>`), main.querySelector('#question-type'), 'before');
      fs.style.width = 'fit-content';
      fs.addEventListener('change', (e) => setMode(e.target.value));
      this.sync = () => (fs.querySelector(`input[value="${mode}"]`).checked = true);
      setMode('both');
    },
  },
  C: {
    name: '進入時先選語言，頁尾可改',
    mount() {
      const overlay = mount(ui(`<div class="vC-overlay"><div class="vC-card">
        <p>選擇介面語言<br><span lang="fr">Choisissez la langue</span></p>
        <button class="primary" data-m="zh">中文</button><button class="secondary" data-m="fr" lang="fr">Français</button></div></div>`), document.body);
      overlay.addEventListener('click', (e) => { if (e.target.dataset.m) { setMode(e.target.dataset.m); overlay.hidden = true; } });
      const foot = mount(ui('<p class="vC-foot"></p>'), main);
      foot.addEventListener('click', (e) => e.target.tagName === 'A' && setMode(mode === 'zh' ? 'fr' : 'zh'));
      this.sync = () => (foot.innerHTML = mode === 'zh' ? '🌐 <a lang="fr">Passer en français</a>' : '🌐 <a>切換成中文</a>');
      setMode('zh');
    },
  },
};

// ---- switcher + state readout ----
const keys = Object.keys(VARIANTS);
let current = keys.includes(new URLSearchParams(location.search).get('variant')) ? new URLSearchParams(location.search).get('variant') : 'A';
const bar = document.body.appendChild(ui('<div class="proto-bar"><button data-d="-1">←</button><span></span><button data-d="1">→</button></div>'));
const state = document.body.appendChild(ui('<div class="proto-state"></div>'));
function renderState() { VARIANTS[current].sync?.(); state.firstChild.textContent = `PROTOTYPE · variant=${current} · mode=${mode}`; }
function show(k) {
  VARIANTS[current].unmount?.();
  mounted.forEach((el) => el.remove()); mounted = [];
  current = k;
  const url = new URL(location); url.searchParams.set('variant', k); history.replaceState(null, '', url);
  bar.querySelector('span').textContent = `${k}（${VARIANTS[k].name}）`;
  VARIANTS[k].mount();
}
const step = (d) => show(keys[(keys.indexOf(current) + d + keys.length) % keys.length]);
bar.addEventListener('click', (e) => e.target.dataset.d && step(+e.target.dataset.d));
document.addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
show(current);
