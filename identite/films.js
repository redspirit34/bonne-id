/* Le lien externe reste utilisable sans script ou si le navigateur ne gère pas dialog. */
(() => {
  const menu = document.querySelector('.bi-menu');
  if (menu) {
    document.addEventListener('click', e => {
      if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false;
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
  }
  const viewer = document.querySelector('.bi-dialog');
  if (!viewer || typeof viewer.showModal !== 'function') return;
  let previous;
  for (const link of document.querySelectorAll('a[data-bi-film]')) {
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
      const [service, id] = link.dataset.biFilm.split('/');
      const base = service === 'vimeo' ? 'https://player.vimeo.com/video/' :
                   service === 'youtube' ? 'https://www.youtube-nocookie.com/embed/' : '';
      if (!base || !/^[a-zA-Z0-9_-]+$/.test(id)) return;
      e.preventDefault();
      const f = document.createElement('iframe');
      f.title = link.getAttribute('aria-label');
      viewer.querySelector('strong').textContent = f.title;
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.src = base + id + '?autoplay=1&playsinline=1&' + (service === 'vimeo' ? 'dnt=1' : 'rel=0');
      previous = link;
      viewer.append(f);
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', e => {
    if (e.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    viewer.querySelector('iframe')?.remove();
    previous?.focus({preventScroll:true});
  });
})();
