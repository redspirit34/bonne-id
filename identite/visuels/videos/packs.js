/* Bonne id • Boucles décoratives dans les trois cartes e-commerce */
(() => {
  'use strict';
  const base = document.currentScript?.src;
  const grid = document.querySelector('#offre .packs');
  if (!base || !grid || grid.dataset.biLoops || !document.createElement('video').canPlayType('video/mp4')) return;
  const entries = [];
  for (const id of ['packshot', 'situation', 'figurant']) {
    const img = grid.querySelector('.pack > img.bi-visuel[src*="/' + id + '.webp"]');
    if (!img) continue;
    const video = document.createElement('video');
    video.className = img.className;
    video.width = 1008;
    video.height = 504;
    video.preload = 'none';
    video.muted = video.defaultMuted = true;
    video.playsInline = video.loop = true;
    video.disablePictureInPicture = true;
    video.setAttribute('aria-hidden', 'true');
    video.setAttribute('muted', '');
    video.poster = new URL(id + '.webp', base).href;
    entries.push({video, img, id, visible: false, failed: false});
  }
  if (entries.length !== 3) return;
  grid.dataset.biLoops = '1';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !motion.matches && !navigator.connection?.saveData;
  const control = document.createElement('button');
  control.type = 'button';
  control.className = 'bi-pause-packs';
  control.style.cssText = 'display:inline-flex;align-items:center;gap:9px;min-height:40px;padding:8px 14px;margin:0 0 16px;border:1px solid currentColor;color:var(--ink,#2b1120);background:var(--paper,#fffaf0);border-radius:8px;cursor:pointer;font:650 14px/1.2 var(--font,system-ui)';
  grid.before(control);
  function label() {
    const d = enabled ? 'M4 3H9V21H4ZM15 3H20V21H15Z' : 'M5 2L22 12L5 22Z';
    control.innerHTML = '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="' + d + '"/></svg>' +
      (enabled ? 'Mettre en pause' : 'Animer les visuels');
    control.setAttribute('aria-label', enabled ? 'Mettre en pause les animations des trois packs' : 'Lire les animations des trois packs');
  }
  function update() {
    label();
    for (const item of entries) {
      const {id, video, visible, failed} = item;
      if (failed) continue;
      if (!enabled || document.hidden || !visible) {
        video.pause();
        continue;
      }
      if (!video.hasAttribute('src')) {
        const small = matchMedia('(max-width: 760px)').matches || navigator.connection?.saveData;
        video.src = new URL(id + (small ? '-720' : '') + '.mp4', base).href;
      }
      if (video.paused) video.play().catch(err => {
        if (err.name === 'NotAllowedError' && enabled) {
          enabled = false;
          update();
        }
      });
    }
  }
  const viewer = 'IntersectionObserver' in window ? new IntersectionObserver(changes => {
    for (const change of changes) {
      const item = entries.find(it => it.video === change.target);
      if (item) item.visible = change.isIntersecting;
    }
    update();
  }) : null;
  for (const item of entries) {
    const {video, img} = item;
    video.addEventListener('error', () => {
      item.failed = true;
      viewer?.unobserve(video);
      video.replaceWith(img);
      if (entries.every(it => it.failed)) control.remove();
    });
    img.replaceWith(video);
    if (viewer) viewer.observe(video);
    else item.visible = true;
  }
  control.addEventListener('click', () => { enabled = !enabled; update(); });
  document.addEventListener('visibilitychange', update);
  motion.addEventListener?.('change', () => {enabled = !motion.matches && !navigator.connection?.saveData; update();});
  update();
})();
