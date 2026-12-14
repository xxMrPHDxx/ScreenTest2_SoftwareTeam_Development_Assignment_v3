import { MES_OPTIONS, getPackagesForMes, validateScanValue } from './packages.js';

const activeMesLabel = document.querySelector('#active-mes-label');
const mesButtons = Array.from(document.querySelectorAll('.mes-option'));
const scanLabelButton = document.querySelector('#scan-label-button');
const createPackageButton = document.querySelector('#create-package-button');
const scanLayerButton = document.querySelector('#scan-layer-button');
const scanForm = document.querySelector('#scan-form');
const scanInput = document.querySelector('#scan-input');
const scanError = document.querySelector('#scan-error');
const packagesGrid = document.querySelector('#packages-grid');
const packagesSummary = document.querySelector('#packages-summary');

const scanResultDialog = document.querySelector('#scan-result-dialog');
const scanResultValue = document.querySelector('#scan-result-value');
const createPackageDialog = document.querySelector('#create-package-dialog');
const scanLayerDialog = document.querySelector('#scan-layer-dialog');
const dialogs = [scanResultDialog, createPackageDialog, scanLayerDialog];

let activeMes = MES_OPTIONS[0].id;

function createVisuallyHiddenText(text) {
  const span = document.createElement('span');
  span.className = 'visually-hidden';
  span.textContent = text;
  return span;
}

function createMetaItem(label, value) {
  const wrapper = document.createElement('div');
  const term = document.createElement('dt');
  const description = document.createElement('dd');
  term.textContent = label;
  description.textContent = value;
  wrapper.append(term, description);
  return wrapper;
}

function createPackageCard(packageItem) {
  const statusClass = packageItem.status.toLowerCase();
  const card = document.createElement('article');
  card.className = `package-card package-card--${statusClass}`;
  card.dataset.packageId = packageItem.id;

  const heading = document.createElement('h3');
  heading.className = 'visually-hidden';
  heading.textContent = `Package ${packageItem.icn}`;

  const metaList = document.createElement('dl');
  metaList.className = 'package-meta';
  metaList.append(
    createMetaItem('Package ICN', packageItem.icn),
    createMetaItem('Production Run ID', packageItem.productionRunId),
    createMetaItem('Current Layer', `${packageItem.currentLayer} / ${packageItem.maxLayers}`),
  );

  const layerPanel = document.createElement('div');
  layerPanel.className = 'layer-panel';

  const gradeChip = document.createElement('div');
  gradeChip.className = 'grade-chip';
  gradeChip.append(createVisuallyHiddenText('Grade '), document.createTextNode(packageItem.grade));

  const tiles = document.createElement('div');
  tiles.className = 'layer-tiles';

  const codeTile = document.createElement('div');
  codeTile.className = 'layer-tile layer-tile--code';
  codeTile.append(
    createVisuallyHiddenText('Layer code '),
    document.createTextNode(packageItem.layerCode),
  );

  const valueTile = document.createElement('div');
  valueTile.className = 'layer-tile layer-tile--value';
  valueTile.append(
    createVisuallyHiddenText('Layer value '),
    document.createTextNode(String(packageItem.layerValue)),
  );

  tiles.append(codeTile, valueTile);
  layerPanel.append(gradeChip, tiles);

  const statusBar = document.createElement('div');
  statusBar.className = 'status-bar';
  statusBar.textContent = packageItem.status;

  card.append(heading, metaList, layerPanel, statusBar);
  return card;
}

function renderPackages() {
  const packages = getPackagesForMes(activeMes);
  const fragment = document.createDocumentFragment();

  packagesSummary.textContent = `${packages.length} ${packages.length === 1 ? 'package' : 'packages'}`;

  if (packages.length === 0) {
    const emptyState = document.createElement('p');
    emptyState.className = 'empty-state';
    emptyState.textContent = `No packages available for ${activeMes}.`;
    fragment.append(emptyState);
  } else {
    for (const packageItem of packages) {
      fragment.append(createPackageCard(packageItem));
    }
  }

  packagesGrid.replaceChildren(fragment);
}

function selectMes(mesId) {
  activeMes = mesId;
  activeMesLabel.textContent = mesId;

  for (const button of mesButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.mes === mesId));
  }

  renderPackages();
}

function clearScanError() {
  scanError.hidden = true;
  scanError.textContent = '';
  scanInput.removeAttribute('aria-invalid');
}

function showScanError(message) {
  scanError.textContent = message;
  scanError.hidden = false;
  scanInput.setAttribute('aria-invalid', 'true');
}

function openDialog(dialog) {
  if (dialog.open) return;
  dialog.showModal();
}

for (const button of mesButtons) {
  button.addEventListener('click', () => {
    if (button.dataset.mes !== activeMes) {
      selectMes(button.dataset.mes);
    }
  });
}

scanLabelButton.addEventListener('click', () => {
  scanInput.focus();
  scanInput.select();
});

scanInput.addEventListener('input', () => {
  if (!scanError.hidden) {
    clearScanError();
  }
});

scanForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const result = validateScanValue(scanInput.value);

  if (!result.ok) {
    showScanError(result.error);
    scanInput.focus();
    return;
  }

  clearScanError();
  scanResultValue.textContent = result.value;
  openDialog(scanResultDialog);
});

createPackageButton.addEventListener('click', () => openDialog(createPackageDialog));
scanLayerButton.addEventListener('click', () => openDialog(scanLayerDialog));

scanResultDialog.addEventListener('close', () => {
  scanInput.value = '';
  clearScanError();
  scanInput.focus();
});

for (const dialog of dialogs) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
}

selectMes(MES_OPTIONS[0].id);
