import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  MES_OPTIONS,
  PACKAGES_BY_MES,
  SCAN_ERROR_MESSAGE,
  getPackagesForMes,
  normalizeScanValue,
  validateScanValue,
} from '../src/packages.js';

describe('mock package data', () => {
  it('exposes MES 10 and MES 11 as the supported workstation options', () => {
    assert.deepEqual(
      MES_OPTIONS.map((option) => option.id),
      ['MES 10', 'MES 11'],
    );
    assert.deepEqual(Object.keys(PACKAGES_BY_MES), ['MES 10', 'MES 11']);
  });

  it('returns the matching list for each MES and rejects unsupported values', () => {
    assert.equal(getPackagesForMes('MES 10'), PACKAGES_BY_MES['MES 10']);
    assert.equal(getPackagesForMes('MES 11'), PACKAGES_BY_MES['MES 11']);
    assert.notEqual(getPackagesForMes('MES 10'), getPackagesForMes('MES 11'));
    assert.throws(() => getPackagesForMes('MES 12'), /Unsupported MES: MES 12/);
    assert.throws(() => getPackagesForMes('toString'), /Unsupported MES/);
  });

  it('keeps the key values from the supplied MES 10 reference', () => {
    const mes10 = getPackagesForMes('MES 10');
    assert.equal(mes10.length, 9);
    assert.deepEqual(
      {
        icn: mes10[0].icn,
        run: mes10[0].productionRunId,
        currentLayer: mes10[0].currentLayer,
        maxLayers: mes10[0].maxLayers,
        grade: mes10[0].grade,
        layerCode: mes10[0].layerCode,
        layerValue: mes10[0].layerValue,
        status: mes10[0].status,
      },
      {
        icn: '0506841',
        run: 'C16724',
        currentLayer: 6,
        maxLayers: 6,
        grade: 'QP247',
        layerCode: 'K',
        layerValue: 54,
        status: 'CLOSED',
      },
    );
    assert.equal(mes10[1].status, 'OPEN');
    assert.equal(mes10[1].layerValue, 18);
    assert.equal(mes10[7].icn, '0506322');
    assert.equal(mes10[8].icn, '0506322');
  });

  it('has a separate, non-empty synthetic data set for MES 11', () => {
    const mes11 = getPackagesForMes('MES 11');
    assert.equal(mes11.length, 8);
    assert.equal(mes11[0].icn, '0507101');
    assert.equal(mes11[0].grade, 'QP310');
    assert.ok(mes11.some((item) => item.status === 'CLOSED'));
    assert.ok(mes11.some((item) => item.status === 'OPEN'));
  });

  it('contains complete, internally consistent package records', () => {
    const ids = new Set();

    for (const [mesId, packages] of Object.entries(PACKAGES_BY_MES)) {
      assert.ok(packages.length > 0, `${mesId} must have packages`);

      for (const item of packages) {
        const context = `${mesId}/${item.id}`;
        assert.match(item.id, /^mes\d{2}-\d{2}$/, `${context}: id`);
        assert.ok(!ids.has(item.id), `${context}: duplicate internal id`);
        ids.add(item.id);

        assert.match(item.icn, /^\d{7}$/, `${context}: ICN`);
        assert.match(item.productionRunId, /^C\d{5}$/, `${context}: production run id`);
        assert.match(item.grade, /^QP\d{3}$/, `${context}: grade`);
        assert.match(item.layerCode, /^[A-Z]$/, `${context}: layer code`);
        assert.ok(Number.isInteger(item.layerValue) && item.layerValue > 0, `${context}: layer value`);
        assert.ok(Number.isInteger(item.maxLayers) && item.maxLayers > 0, `${context}: max layers`);
        assert.ok(
          Number.isInteger(item.currentLayer) &&
            item.currentLayer >= 1 &&
            item.currentLayer <= item.maxLayers,
          `${context}: current layer`,
        );
        assert.ok(['OPEN', 'CLOSED'].includes(item.status), `${context}: status`);
      }
    }
  });
});

describe('scan validation', () => {
  it('accepts a non-empty label and trims surrounding whitespace', () => {
    assert.equal(normalizeScanValue('  0506841  '), '0506841');
    assert.deepEqual(validateScanValue('  0506841  '), { ok: true, value: '0506841' });
    assert.deepEqual(validateScanValue('ICN 0506841'), { ok: true, value: 'ICN 0506841' });
  });

  it('rejects empty and whitespace-only input with a clear message', () => {
    for (const value of ['', '   ', '\t\n', null, undefined, 12345]) {
      assert.deepEqual(validateScanValue(value), {
        ok: false,
        error: SCAN_ERROR_MESSAGE,
      });
    }
  });
});
