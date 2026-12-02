const searchable = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function setupClipIndex({ project, selected, reveal, timecode }) {
  const dialog = document.querySelector('#clip-index-dialog');
  const search = dialog.querySelector('#clip-index-search');
  const filter = dialog.querySelector('#clip-index-track');
  const results = dialog.querySelector('#clip-index-results');
  const status = dialog.querySelector('#clip-index-status');
  const open = document.querySelector('#clip-index-open');

  function updateResults() {
    const { clips, tracks } = project();
    const query = searchable(search.value.trim());
    const trackNames = new Map(tracks.map(track => [track.id, track.name]));
    const matches = clips.filter(clip => {
      if (filter.value && clip.track !== filter.value) return false;
      return searchable(`${clip.name} ${clip.text ?? ''} ${trackNames.get(clip.track) ?? ''}`).includes(query);
    }).sort((a, b) => a.start - b.start);
    results.replaceChildren(...matches.map(clip => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.indexClip = clip.id;
      if (clip.id === selected()) button.setAttribute('aria-current', 'true');
      const name = document.createElement('strong');
      name.textContent = clip.name;
      const details = document.createElement('small');
      details.textContent = `${timecode(clip.start)} · ${trackNames.get(clip.track) ?? ''} · ${clip.duration.toFixed(2)} s`;
      button.append(name, details);
      item.append(button);
      return item;
    }));
    status.textContent = matches.length ? `${matches.length} ${matches.length === 1 ? 'clipe' : 'clipes'}`
      : (clips.length ? 'Nenhum clipe encontrado.' : 'A linha do tempo está vazia.');
  }

  open.onclick = () => {
    search.value = '';
    filter.replaceChildren(new Option('Todas as faixas', ''), ...project().tracks.map(track => new Option(track.name, track.id)));
    updateResults();
    dialog.showModal();
  };
  search.oninput = filter.onchange = updateResults;
  dialog.querySelector('#clip-index-close').onclick = () => dialog.close();
  results.onclick = event => {
    const button = event.target.closest('[data-index-clip]');
    if (!button) return;
    const clip = project().clips.find(item => item.id === button.dataset.indexClip);
    if (!clip) return;
    dialog.close();
    reveal(clip);
  };
}

export function setupPreviewFocus() {
  const viewer = document.querySelector('.viewer');
  const dialog = document.querySelector('#preview-focus-dialog');
  const open = viewer.querySelector('#preview-focus-open');
  const close = viewer.querySelector('#preview-focus-close');
  const anchor = document.createComment('Preview do vídeo');
  viewer.before(anchor);
  open.onclick = () => {
    dialog.append(viewer);
    dialog.showModal();
    close.focus({ preventScroll: true });
  };
  close.onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    anchor.after(viewer);
    open.focus({ preventScroll: true });
  });
}

export function setupMobileLibrary() {
  const compact = matchMedia('(max-width: 820px)');
  const library = document.querySelector('#workspace-library');
  const dialog = document.querySelector('#mobile-library-dialog');
  const toggles = [...document.querySelectorAll('.rail [data-tab]')];
  const studio = document.querySelector('#studio-tools');
  const studioAnchor = document.createComment('Ferramentas avançadas');
  studio.before(studioAnchor);
  const anchor = document.createComment('Ferramentas da biblioteca');
  const close = document.querySelector('#mobile-library-close');
  library.before(anchor);
  let opener;

  function place() {
    for (const toggle of toggles) {
      if (compact.matches) toggle.setAttribute('aria-haspopup', 'dialog');
      else toggle.removeAttribute('aria-haspopup');
    }
    studio.classList.toggle('rail-item', compact.matches);
    if (compact.matches) {
      dialog.append(library);
      document.querySelector('#help-open').before(studio);
    } else {
      if (dialog.open) dialog.close();
      anchor.after(library);
      studioAnchor.after(studio);
    }
  }

  document.querySelector('.rail').addEventListener('click', event => {
    const button = event.target.closest('[data-tab]');
    if (!compact.matches || !button) return;
    opener = button;
    dialog.showModal();
    close.focus({ preventScroll: true });
  });
  close.onclick = () => dialog.close();
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
  compact.addEventListener('change', place);
  place();
}
