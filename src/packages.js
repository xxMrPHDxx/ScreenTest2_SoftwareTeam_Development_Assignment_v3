export const MES_OPTIONS = Object.freeze([
  Object.freeze({ id: 'MES 10', label: 'MES 10' }),
  Object.freeze({ id: 'MES 11', label: 'MES 11' }),
]);

export const SCAN_ERROR_MESSAGE = 'Enter or scan an ICN label first.';

function freezePackages(packages) {
  return Object.freeze(packages.map((item) => Object.freeze({ ...item })));
}

// Synthetic data only. MES 10 mirrors the supplied visual reference;
// duplicate ICNs are retained there and distinguished by the internal id.
export const PACKAGES_BY_MES = Object.freeze({
  'MES 10': freezePackages([
    { id: 'mes10-01', icn: '0506841', productionRunId: 'C16724', currentLayer: 6, maxLayers: 6, grade: 'QP247', layerCode: 'K', layerValue: 54, status: 'CLOSED' },
    { id: 'mes10-02', icn: '0506842', productionRunId: 'C16724', currentLayer: 3, maxLayers: 6, grade: 'QP247', layerCode: 'K', layerValue: 18, status: 'OPEN' },
    { id: 'mes10-03', icn: '0506843', productionRunId: 'C16724', currentLayer: 5, maxLayers: 6, grade: 'QP247', layerCode: 'L', layerValue: 36, status: 'OPEN' },
    { id: 'mes10-04', icn: '0506844', productionRunId: 'C16724', currentLayer: 6, maxLayers: 6, grade: 'QP247', layerCode: 'M', layerValue: 45, status: 'OPEN' },
    { id: 'mes10-05', icn: '0506802', productionRunId: 'C16725', currentLayer: 6, maxLayers: 6, grade: 'QP245', layerCode: 'L', layerValue: 60, status: 'CLOSED' },
    { id: 'mes10-06', icn: '0506803', productionRunId: 'C16725', currentLayer: 6, maxLayers: 6, grade: 'QP245', layerCode: 'K', layerValue: 60, status: 'CLOSED' },
    { id: 'mes10-07', icn: '0506322', productionRunId: 'C16724', currentLayer: 6, maxLayers: 6, grade: 'QP245', layerCode: 'K', layerValue: 50, status: 'OPEN' },
    { id: 'mes10-08', icn: '0506322', productionRunId: 'C16724', currentLayer: 6, maxLayers: 6, grade: 'QP245', layerCode: 'K', layerValue: 50, status: 'OPEN' },
    { id: 'mes10-09', icn: '0506322', productionRunId: 'C16724', currentLayer: 6, maxLayers: 6, grade: 'QP245', layerCode: 'K', layerValue: 50, status: 'OPEN' },
  ]),
  'MES 11': freezePackages([
    { id: 'mes11-01', icn: '0507101', productionRunId: 'C24018', currentLayer: 2, maxLayers: 6, grade: 'QP310', layerCode: 'K', layerValue: 12, status: 'OPEN' },
    { id: 'mes11-02', icn: '0507102', productionRunId: 'C24018', currentLayer: 4, maxLayers: 6, grade: 'QP310', layerCode: 'L', layerValue: 24, status: 'OPEN' },
    { id: 'mes11-03', icn: '0507103', productionRunId: 'C24018', currentLayer: 6, maxLayers: 6, grade: 'QP310', layerCode: 'M', layerValue: 36, status: 'CLOSED' },
    { id: 'mes11-04', icn: '0507104', productionRunId: 'C24019', currentLayer: 1, maxLayers: 6, grade: 'QP310', layerCode: 'K', layerValue: 6, status: 'OPEN' },
    { id: 'mes11-05', icn: '0507105', productionRunId: 'C24019', currentLayer: 3, maxLayers: 6, grade: 'QP312', layerCode: 'L', layerValue: 18, status: 'OPEN' },
    { id: 'mes11-06', icn: '0507106', productionRunId: 'C24019', currentLayer: 6, maxLayers: 6, grade: 'QP312', layerCode: 'M', layerValue: 48, status: 'CLOSED' },
    { id: 'mes11-07', icn: '0507107', productionRunId: 'C24020', currentLayer: 5, maxLayers: 6, grade: 'QP312', layerCode: 'K', layerValue: 30, status: 'OPEN' },
    { id: 'mes11-08', icn: '0507108', productionRunId: 'C24020', currentLayer: 6, maxLayers: 6, grade: 'QP312', layerCode: 'L', layerValue: 60, status: 'CLOSED' },
  ]),
});

export function getPackagesForMes(mesId) {
  if (!Object.prototype.hasOwnProperty.call(PACKAGES_BY_MES, mesId)) {
    throw new Error(`Unsupported MES: ${mesId}`);
  }
  return PACKAGES_BY_MES[mesId];
}

export function normalizeScanValue(rawValue) {
  return typeof rawValue === 'string' ? rawValue.trim() : '';
}

export function validateScanValue(rawValue) {
  const value = normalizeScanValue(rawValue);
  if (!value) {
    return { ok: false, error: SCAN_ERROR_MESSAGE };
  }
  return { ok: true, value };
}
