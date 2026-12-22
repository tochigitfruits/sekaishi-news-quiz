// キャスター（画像生成で作った架空の人物）。1人につき4枚：base（口を閉じた基本）・half（半開き）・open（開き）・blink（まばたき）
// 映し方：wide（引き：絵の全体。右の空いた壁に見出しや絵を重ねる）・close（寄り：顔と肩）・pip（小さな枠で隅に置く）・off
// 4枚は同じ位置で作ってあるので、寄りの切り出し範囲は data/casters.json の close を4枚とも同じに使う。

const FRAMES = ['base', 'half', 'open', 'blink'];

/** その回の女性キャスター（7回ごとに交代）と男性キャスター */
export function castOf(cfg, no) {
  const rot = (cfg && cfg.rotation) || {};
  const F = rot.female || [], every = rot.every || 7;
  const f = F.length ? F[Math.floor((no - 1) / every) % F.length] : null;
  const m = Object.keys((cfg && cfg.casters) || {}).find(k => cfg.casters[k].role === 'm') || null;
  return { f, m };
}

/**
 * @param {HTMLElement} root  画面の中のキャスターの層
 * @param {object} cfg        data/casters.json
 * @param {() => boolean} reduced  動きを減らす設定か
 */
export function makeCaster(root, cfg, reduced) {
  const C = (cfg && cfg.casters) || {};
  root.innerHTML = `<div class="cs-f">${FRAMES.map(n => `<img class="cs-i cs-${n}" alt="" decoding="async" draggable="false">`).join('')}</div>`
    + `<div class="cs-wall"><small class="cs-ws"></small><b class="cs-wt"></b></div><span class="cs-tag">キャスター</span>`;
  const box = root.querySelector('.cs-f'), img = {};
  FRAMES.forEach(n => { img[n] = root.querySelector('.cs-' + n); });
  let cur = null, mode = 'off', talking = false, mouthT = 0, blinkT = 0, blinkOff = 0;

  const ready = id => !!(id && C[id] && C[id].ready);
  const frame = n => { // half・open は基本の上に重ねて短く切り替える（ずれが目立たないよう、重なりの時間を少し持たせる）
    img.half.classList.toggle('on', n === 'half');
    img.open.classList.toggle('on', n === 'open');
  };
  const load = id => {
    if (id === cur) return;
    cur = id;
    FRAMES.forEach(n => { img[n].src = `casters/${id}/${n}.webp`; });
    const c = (C[id] && C[id].close) || { x: 0, y: 0, w: 0.5 }, a = C[id] && C[id].w && C[id].h ? `${C[id].w} / ${C[id].h}` : '16 / 9';
    root.style.setProperty('--cs-w', (100 / c.w).toFixed(3) + '%');
    root.style.setProperty('--cs-x', (-c.x * 100).toFixed(3) + '%');
    root.style.setProperty('--cs-y', (-c.y * 100).toFixed(3) + '%');
    root.style.setProperty('--cs-ar', a);
  };
  const stopMouth = () => { clearTimeout(mouthT); mouthT = 0; frame('base'); };
  const mouth = () => {
    clearTimeout(mouthT);
    if (!root.isConnected || !talking || mode === 'off' || reduced()) { frame('base'); return; }
    // 口の3枚を不規則に。半開きが多め、開きと閉じはときどき
    const r = Math.random(), cn = img.open.classList.contains('on') ? 'open' : img.half.classList.contains('on') ? 'half' : 'base';
    let n = r < 0.48 ? 'half' : r < 0.78 ? 'open' : 'base';
    if (n === cn) n = cn === 'half' ? (Math.random() < 0.5 ? 'open' : 'base') : 'half';
    frame(n);
    mouthT = setTimeout(mouth, 85 + Math.random() * 110);
  };
  const blink = () => {
    clearTimeout(blinkT);
    if (!root.isConnected || mode === 'off' || reduced()) { img.blink.classList.remove('on'); return; }
    blinkT = setTimeout(() => {
      if (mode !== 'off' && !reduced()) {
        img.blink.classList.add('on');
        clearTimeout(blinkOff); blinkOff = setTimeout(() => img.blink.classList.remove('on'), 130);
      }
      blink();
    }, 4000 + Math.random() * 2000);
  };

  return {
    ready,
    /** 映す。id の絵が無いときは映さない（false を返す。スタジオのシルエットで代用） */
    show(id, m, wall) {
      if (m === 'off' || !ready(id)) { this.hide(); return false; }
      load(id);
      const was = mode; mode = m;
      root.dataset.mode = m; root.hidden = false;
      root.querySelector('.cs-wt').textContent = (wall && wall.title) || '';
      root.querySelector('.cs-ws').textContent = (wall && wall.sub) || '';
      root.classList.toggle('has-wall', !!(wall && (wall.title || wall.sub)));
      if (was === 'off') blink();
      if (talking) mouth(); else frame('base');
      return true;
    },
    hide() {
      mode = 'off'; root.dataset.mode = 'off'; root.hidden = true;
      stopMouth(); clearTimeout(blinkT); clearTimeout(blinkOff); img.blink.classList.remove('on');
    },
    /** 読み上げ中だけ口を動かす */
    talk(on) {
      talking = !!on;
      if (talking && mode !== 'off') mouth(); else stopMouth();
    },
    get mode() { return mode; },
    get id() { return cur; },
  };
}

