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

export function setupEditingPanels() {
  const compact = matchMedia('(max-width: 820px)');
  const tablet = matchMedia('(max-width: 960px)');
  const workspace = document.querySelector('.workspace');
  const library = document.querySelector('#workspace-library');
  const inspector = document.querySelector('#workspace-inspector');
  const inspectorDialog = document.querySelector('#inspector-dialog');
  const adjustments = document.querySelector('#inspector-toggle');
  const editTake = document.querySelector('#edit-take');
  const replaceTake = document.querySelector('#replace-take');
  const rail = workspace.querySelector('.rail');
  const toggles = [...rail.querySelectorAll('[data-tab]')];
  const studio = document.querySelector('#studio-tools');
  const studioAnchor = document.createComment('Ferramentas avançadas');
  const inspectorAnchor = document.createComment('Propriedades');
  studio.before(studioAnchor);
  inspector.before(inspectorAnchor);
  let activePanel;
  let opener;

  function dismiss(restore = true) {
    if (!activePanel) return;
    delete activePanel.dataset.mobileOpen;
    opener.setAttribute('aria-expanded', 'false');
    if (restore) opener.focus({ preventScroll: true });
    activePanel = undefined;
    opener = undefined;
  }

  function openPanel(panel, button) {
    const wasOpen = opener === button;
    dismiss(false);
    if (wasOpen) return;
    activePanel = panel;
    opener = button;
    panel.dataset.mobileOpen = '';
    button.setAttribute('aria-expanded', 'true');
    panel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    panel.querySelector('.panel-title h1, .panel-title h2').focus({ preventScroll: true });
  }

  function place() {
    dismiss(false);
    const docked = compact.matches;
    studio.classList.toggle('rail-item', docked);
    for (const toggle of [...toggles, adjustments, editTake, replaceTake]) {
      if (docked) toggle.setAttribute('aria-expanded', 'false');
      else toggle.removeAttribute('aria-expanded');
    }
    for (const toggle of toggles) toggle.setAttribute('aria-controls', library.id);
    if (docked) rail.querySelector('#help-open').before(studio);
    else studioAnchor.after(studio);

    if (inspectorDialog.open) inspectorDialog.close();
    if (tablet.matches && !docked) {
      inspectorDialog.append(inspector);
      adjustments.setAttribute('aria-haspopup', 'dialog');
      adjustments.setAttribute('aria-controls', inspectorDialog.id);
      replaceTake.setAttribute('aria-controls', inspectorDialog.id);
      replaceTake.setAttribute('aria-haspopup', 'dialog');
    } else {
      inspectorAnchor.after(inspector);
      adjustments.removeAttribute('aria-haspopup');
      adjustments.setAttribute('aria-controls', inspector.id);
      replaceTake.setAttribute('aria-controls', inspector.id);
      replaceTake.removeAttribute('aria-haspopup');
    }
  }

  rail.addEventListener('click', event => {
    const button = event.target.closest('[data-tab]');
    if (compact.matches && button) openPanel(library, button);
  });
  adjustments.onclick = () => {
    if (compact.matches) openPanel(inspector, adjustments);
    else inspectorDialog.showModal();
  };
  editTake.onclick = () => { if (compact.matches) openPanel(inspector, editTake); };
  replaceTake.onclick = () => {
    if (compact.matches) openPanel(inspector, replaceTake);
    else if (tablet.matches && !inspectorDialog.open) inspectorDialog.showModal();
    if (compact.matches && activePanel !== inspector) return;
    const section = inspector.querySelector('#replace-media-section');
    section?.scrollIntoView({ block: 'nearest' });
    section?.querySelector('h3').focus({ preventScroll: true });
  };
  document.querySelector('#mobile-library-close').onclick = () => dismiss();
  document.querySelector('#inspector-close').onclick = () => {
    if (compact.matches) dismiss();
    else inspectorDialog.close();
  };
  inspectorDialog.addEventListener('close', () => {
    if (!compact.matches) adjustments.focus({ preventScroll: true });
  });

  document.addEventListener('pointerdown', event => {
    if (activePanel && !activePanel.contains(event.target) && !event.target.closest('.rail, #inspector-toggle, #edit-take, #replace-take')) dismiss(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activePanel && !document.querySelector('dialog[open]')) dismiss();
  });
  compact.addEventListener('change', place);
  tablet.addEventListener('change', place);
  place();
  return dismiss;
}
