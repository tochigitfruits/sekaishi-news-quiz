// キャスター（画像生成で作った架空の人物）。
// 口の動きは tools/talk.py で作った、なめらかに話す繰り返しの動画（WebP）。読み上げ中だけ動画を見せ、
// 読み上げていない間は、同じ範囲で切り出した口を閉じた基本の絵を見せる。切り替えは短く重ねる。
// 映し方：wide（引き：絵の全体。右の空いた壁に見出しや絵を重ねる）・close（寄り：顔と肩）・pip（小さな枠で隅に置く。寄りの絵）・off
// ファイル：casters/<id>/talk-close.webp・talk-close-base.webp・talk-wide.webp・talk-wide-base.webp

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
  root.innerHTML = `<div class="cs-f"><img class="cs-i cs-still" alt="" decoding="async" draggable="false"><img class="cs-i cs-talk" alt="" decoding="async" draggable="false"></div>`
    + `<div class="cs-wall"><small class="cs-ws"></small><b class="cs-wt"></b></div><span class="cs-tag">キャスター</span>`;
  const still = root.querySelector('.cs-still'), anim = root.querySelector('.cs-talk');
  let cur = '', mode = 'off', talking = false;

  const ready = id => !!(id && C[id] && C[id].ready);
  const view = m => (m === 'wide' ? 'wide' : 'close');
  const load = (id, m) => {
    const key = `${id}/${view(m)}`;
    if (key === cur) return;
    cur = key;
    still.src = `casters/${id}/talk-${view(m)}-base.webp`;
    // 動きを減らす設定では、動画を読み込まない（基本の絵だけ）
    if (reduced()) anim.removeAttribute('src'); else anim.src = `casters/${id}/talk-${view(m)}.webp`;
  };
  const apply = () => { anim.classList.toggle('on', talking && mode !== 'off' && !reduced() && anim.hasAttribute('src')); };

  return {
    ready,
    /** 映す。id の絵が無いときは映さない（false を返す。スタジオのシルエットで代用） */
    show(id, m, wall) {
      if (m === 'off' || !ready(id)) { this.hide(); return false; }
      load(id, m);
      mode = m;
      root.dataset.mode = m; root.hidden = false;
      root.querySelector('.cs-wt').textContent = (wall && wall.title) || '';
      root.querySelector('.cs-ws').textContent = (wall && wall.sub) || '';
      root.classList.toggle('has-wall', !!(wall && (wall.title || wall.sub)));
      apply();
      return true;
    },
    hide() { mode = 'off'; root.dataset.mode = 'off'; root.hidden = true; apply(); },
    /** 読み上げ中だけ口を動かす（動画を重ねる） */
    talk(on) { talking = !!on; apply(); },
    get mode() { return mode; },
    get id() { return cur.split('/')[0] || null; },
  };
}
