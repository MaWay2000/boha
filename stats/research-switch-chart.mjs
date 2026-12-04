const dataUrl = new URL('./research-switches.json', import.meta.url);
async function loadData() {
  const response = await fetch(dataUrl, {cache: 'no-cache'});
  if (!response.ok) throw new Error('Research timings could not be loaded.');
  return response.json();
}

// Published bins use completion minus start, from -10s to +1.5s.
// The chart axis uses start minus completion, from -1.5s to +10s.
export function displayTimingBins(bins) {
  return [...bins].reverse();
}

function renderChart(doc, container, sourceBins) {
  const bins = displayTimingBins(sourceBins);
  const peak = Math.max(1, ...bins);
  const total = bins.reduce((sum, count) => sum + count, 0);
  let cumulative = 0, percent = 10;
  const tickStep = Math.max(1, Math.ceil(60 * bins.length / Math.max(container.clientWidth, 1)));
  const fragment = doc.createDocumentFragment();
  bins.forEach((count, i) => {
    const column = doc.createElement('div');
    column.className = 'research-switch-column';
    const area = doc.createElement('div');
    area.className = 'research-switch-area';
    area.tabIndex = 0;
    const seconds = (i - 15) / 10;
    area.setAttribute('aria-label', `${seconds.toFixed(1)} seconds relative to completion: ${count.toLocaleString()} switches`);
    const bar = doc.createElement('div');
    bar.className = 'research-switch-bar';
    bar.style.height = `${count / peak * 100}%`;
    const tooltip = doc.createElement('span');
    tooltip.className = 'research-switch-count';
    tooltip.style.bottom = `${count / peak * 100}%`;
    tooltip.textContent = count.toLocaleString();
    area.append(bar, tooltip);
    cumulative += count;
    const markers = [];
    while (total && percent <= 100 && cumulative * 100 >= total * percent) {
      markers.push(`${percent}%`);
      percent += 10;
    }
    if (markers.length) {
      const marker = doc.createElement('span');
      marker.className = 'research-switch-marker';
      marker.textContent = markers.join(' / ');
      marker.setAttribute('aria-hidden', 'true');
      area.append(marker);
    }
    const tick = doc.createElement('span');
    tick.className = 'research-switch-tick';
    if (i === 15 || (i - 15) % tickStep === 0) tick.textContent = seconds === 0 ? '0' : `${seconds > 0 ? '+' : ''}${seconds.toFixed(1)}`;
    column.append(area, tick);
    fragment.append(column);
  });
  container.replaceChildren(fragment);
}

export async function openResearchSwitchChart(playerKey, playerName) {
  let doc = document;
  try { if (window.parent !== window && window.parent.document) doc = window.parent.document; } catch { /* use the current document */ }
  let dialog = doc.getElementById('research-switch-dialog');
  if (!dialog) {
    dialog = doc.createElement('dialog');
    dialog.id = 'research-switch-dialog';
    dialog.className = 'research-switch-dialog';
    dialog.innerHTML = `<header>
      <div class="research-switch-heading"><h2></h2>
        <div class="research-switch-help-wrap">
          <button type="button" class="research-switch-help" aria-label="About this chart" aria-describedby="research-switch-help-text" aria-expanded="false">?</button>
          <div class="research-switch-help-text" id="research-switch-help-text" role="tooltip">
            <p>Each bar counts recorded starts of a different research topic in the same lab, grouped in 0.1-second intervals relative to the previous topic’s completion.</p>
            <p>Negative seconds mean the next start order was recorded before completion; positive seconds mean after. Zero means the same recorded time. Hover or focus on a bar to see its count.</p>
            <p>Yellow lines mark each cumulative 10% of switches shown in the −1.5 to +10 second range. Switches outside that range are not included in those percentages.</p>
            <p>Only matched replay events are counted. Network and recording timing can differ from the actual click time.</p>
          </div>
        </div>
      </div>
      <button type="button" class="research-switch-close" aria-label="Close research chart" autofocus>×</button>
    </header><div class="research-switch-content" role="status"></div>`;
    const help = dialog.querySelector('.research-switch-help');
    const helpWrap = dialog.querySelector('.research-switch-help-wrap');
    const setHelpOpen = open => {
      helpWrap.classList.toggle('is-open', open);
      help.setAttribute('aria-expanded', String(open));
    };
    help.addEventListener('click', () => setHelpOpen(!helpWrap.classList.contains('is-open')));
    dialog.addEventListener('click', event => {
      if (!helpWrap.contains(event.target)) setHelpOpen(false);
    });
    dialog.addEventListener('cancel', event => {
      if (helpWrap.classList.contains('is-open')) {
        event.preventDefault();
        setHelpOpen(false);
        dialog.querySelector('.research-switch-close').focus();
      }
    });
    dialog.addEventListener('close', () => setHelpOpen(false));
    dialog.querySelector('.research-switch-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    doc.body.append(dialog);
  }
  dialog.querySelector('h2').textContent = `${playerName} · Research switches`;
  const content = dialog.querySelector('.research-switch-content');
  content.className = 'research-switch-content';
  content.textContent = 'Loading research timings…';
  if (!dialog.open) dialog.showModal();
  try {
    const data = await loadData();
    if (!dialog.open || dialog.querySelector('h2').textContent !== `${playerName} · Research switches`) return;
    const bins = data[playerKey]?.bins;
    if (!Array.isArray(bins) || bins.length !== 116) { content.textContent = 'Research timing data is not available for this player.'; return; }
    content.innerHTML = '<div class="research-switch-plot"><span class="research-switch-y-label">Switches</span><div class="research-switch-chart"></div></div><div class="research-switch-x-label">Seconds relative to completion</div>';
    content.setAttribute('aria-label', 'Research switches from 1.5 seconds before to 10 seconds after completion. Yellow lines mark cumulative 10% intervals.');
    renderChart(doc, content.querySelector('.research-switch-chart'), bins);
  } catch {
    content.textContent = 'Research timing data could not be loaded.';
  }
}
