import {
  parseCSV,
  indexRowsByPosition,
  computeCardPositions,
  resolveActiveGames,
  composeCardHTML,
} from './lib/render-logic.js';

async function fetchText(path) {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${path}: ${res.status}`);
  }
  return res.text();
}

async function folderExists(name) {
  try {
    await fetchText(`games/${name}/data.csv`);
    return true;
  } catch {
    return false;
  }
}

async function loadGame(name) {
  const [layoutCss, templateHtml, dataCsvText] = await Promise.all([
    fetchText(`games/${name}/layout.css`),
    fetchText(`games/${name}/template.html`),
    fetchText(`games/${name}/data.csv`),
  ]);
  const rows = parseCSV(dataCsvText);
  return {
    name,
    layoutCss,
    template: templateHtml,
    rowsByPosition: indexRowsByPosition(rows),
  };
}

function injectStyle(css) {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
}

export async function renderDeck() {
  const manifestText = await fetchText('games/manifest.json');
  const manifestNames = JSON.parse(manifestText);

  const existenceChecks = await Promise.all(
    manifestNames.map(async (name) => [name, await folderExists(name)])
  );
  const existingFolders = new Set(
    existenceChecks.filter(([, exists]) => exists).map(([name]) => name)
  );
  const activeNames = resolveActiveGames(manifestNames, existingFolders);

  const activeGames = await Promise.all(activeNames.map(loadGame));
  activeGames.forEach((game) => injectStyle(game.layoutCss));

  const positions = computeCardPositions(
    activeGames.map((game) => Array.from(game.rowsByPosition.values()))
  );

  const cacheBuster = Date.now();
  const sheet = document.getElementById('sheet');
  for (const position of positions) {
    const cardSlot = document.createElement('div');
    cardSlot.className = 'card-slot';
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = composeCardHTML(position, activeGames);
    card.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src');
      img.setAttribute('src', `${src}${src.includes('?') ? '&' : '?'}_=${cacheBuster}`);
    });
    cardSlot.appendChild(card);
    sheet.appendChild(cardSlot);
  }
}

renderDeck().catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML(
    'beforeend',
    `<pre style="color:red">${err.message}</pre>`
  );
});
