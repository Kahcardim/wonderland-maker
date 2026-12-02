const storageKey = 'wonderland-workspace-v1';
const presets = { balanced: 0.39, preview: 0.28, timeline: 0.56 };
const defaults = { layout: 'balanced', ratio: presets.balanced, library: 238, inspector: 260 };
const clamp = (value, min, max) => Math.round(Math.min(max, Math.max(min, value)));

function readPreferences() {
  const result = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (!saved || typeof saved !== 'object') return result;
    for (const key of ['ratio', 'library', 'inspector']) {
      if (Number.isFinite(saved[key]) && saved[key] > 0) result[key] = saved[key];
    }
    if (saved.layout === 'custom' || Object.hasOwn(presets, saved.layout)) result.layout = saved.layout;
  } catch {
    // The editor layout is usable when the browser blocks local storage.
  }
  return result;
}

export function setupWorkspacePanels(workspace) {
  const desktop = matchMedia('(min-width: 821px)');
  const threeColumns = matchMedia('(min-width: 961px)');
  const layout = workspace.querySelector('#workspace-layout');
  const custom = layout.querySelector('[value=custom]');
  const preferences = readPreferences();
  const handles = [...workspace.querySelectorAll('[data-resize-panel]')];
  const previous = new Map();
  let panels = {};
  let drag;

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(preferences)); } catch {}
  }

  function render() {
    const mode = preferences.layout === 'custom' && !desktop.matches ? 'balanced' : preferences.layout;
    workspace.dataset.layout = mode;
    custom.hidden = mode !== 'custom';
    layout.value = mode;
    if (!desktop.matches) return;

    const { clientWidth: width, clientHeight: height } = workspace;
    const usableHeight = height - 12;
    const timelineMax = usableHeight - (height < 520 ? 207 : 230);
    const budget = width - (threeColumns.matches ? 64 + 24 + 330 : 60 + 12 + 320);
    const inspector = threeColumns.matches ? clamp(preferences.inspector, 200, Math.min(430, budget - 180)) : 0;
    const library = clamp(preferences.library, 180, Math.min(400, budget - inspector));
    panels = {
      timeline: { min: 150, max: timelineMax, value: clamp(usableHeight * preferences.ratio, 150, timelineMax) },
      library: { min: 180, max: Math.min(400, budget - inspector), value: library },
      inspector: { min: 200, max: Math.min(430, budget - library), value: inspector }
    };
    for (const handle of handles) {
      const name = handle.dataset.resizePanel;
      if (name === 'inspector' && !threeColumns.matches) continue;
      const { min, max, value } = panels[name];
      workspace.style.setProperty(`--${name}-size`, `${value}px`);
      handle.setAttribute('aria-valuemin', min);
      handle.setAttribute('aria-valuemax', max);
      handle.setAttribute('aria-valuenow', value);
      handle.setAttribute('aria-valuetext', `${value} pixels`);
    }
  }

  function setSize(name, requested) {
    const { min, max, value } = panels[name];
    const next = clamp(requested, min, max);
    if (next === value) return;
    if (name === 'timeline') {
      preferences.layout = 'custom';
      preferences.ratio = next / (workspace.clientHeight - 12);
    } else {
      preferences[name] = next;
    }
    render();
  }

  function reset(name) {
    if (name === 'timeline') {
      preferences.layout = defaults.layout;
      preferences.ratio = defaults.ratio;
    } else {
      preferences[name] = defaults[name];
    }
    previous.delete(name);
    render();
    save();
  }

  for (const handle of handles) {
    const name = handle.dataset.resizePanel;
    const horizontal = name === 'timeline';
    const direction = name === 'library' ? 1 : -1;
    const coordinate = event => horizontal ? event.clientY : event.clientX;
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary || drag) return;
      event.preventDefault();
      handle.focus({ preventScroll: true });
      handle.setPointerCapture(event.pointerId);
      drag = { handle, id: event.pointerId, origin: coordinate(event), size: panels[name].value, start: { ...preferences } };
      workspace.dataset.resizing = horizontal ? 'rows' : 'columns';
    });
    handle.addEventListener('pointermove', event => {
      if (drag?.handle !== handle || drag.id !== event.pointerId || !handle.getClientRects().length) return;
      setSize(name, drag.size + direction * (coordinate(event) - drag.origin));
    });
    function finish(event) {
      if (drag?.handle !== handle || drag.id !== event.pointerId) return;
      if (event.type === 'pointercancel') Object.assign(preferences, drag.start);
      drag = undefined;
      delete workspace.dataset.resizing;
      render();
      save();
    }
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
    handle.addEventListener('lostpointercapture', finish);
    handle.addEventListener('dblclick', () => reset(name));
    handle.addEventListener('keydown', event => {
      const { min, max, value } = panels[name];
      const step = event.shiftKey ? 40 : 10;
      const decrease = horizontal ? 'ArrowUp' : 'ArrowLeft';
      const increase = horizontal ? 'ArrowDown' : 'ArrowRight';
      let next;
      switch (event.key) {
        case decrease: next = value - direction * step; break;
        case increase: next = value + direction * step; break;
        case 'Home': next = min; break;
        case 'End': next = max; break;
        case 'Enter':
          if (value > min) previous.set(name, value);
          next = value > min ? min : (previous.get(name) ?? defaults[name] ?? (workspace.clientHeight - 12) * defaults.ratio);
          break;
        default: return;
      }
      event.preventDefault();
      event.stopPropagation();
      setSize(name, next);
      save();
    });
  }

  layout.addEventListener('change', () => {
    if (!Object.hasOwn(presets, layout.value)) return;
    preferences.layout = layout.value;
    preferences.ratio = presets[layout.value];
    render();
    save();
  });

  new ResizeObserver(render).observe(workspace);
  render();
}
