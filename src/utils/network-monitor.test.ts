import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateConnectionSnapshot } from './network-monitor';

test('evaluateConnectionSnapshot detects offline when navigator.onLine is false', () => {
  const res = evaluateConnectionSnapshot({
    onLine: false,
    connection: { effectiveType: '4g', downlink: 10, rtt: 40 },
  });
  assert.equal(res.quality, 'offline');
  assert.equal(res.isWeakOrOffline, true);
  assert.equal(res.reason, 'no-internet');
});

test('evaluateConnectionSnapshot detects lie-fi when probe fails despite onLine true', () => {
  const res = evaluateConnectionSnapshot({
    onLine: true,
    connection: { effectiveType: '4g', downlink: 10, rtt: 50 },
    probeOk: false,
  });
  assert.equal(res.quality, 'offline');
  assert.equal(res.isWeakOrOffline, true);
  assert.equal(res.reason, 'no-internet');
});

test('evaluateConnectionSnapshot detects slow-2g, 2g, weak 3g, low downlink, high RTT, and Save-Data', () => {
  const slow2g = evaluateConnectionSnapshot({
    onLine: true,
    connection: { effectiveType: 'slow-2g', downlink: 0.1, rtt: 1200 },
  });
  assert.equal(slow2g.quality, 'slow');
  assert.equal(slow2g.isWeakOrOffline, true);
  assert.equal(slow2g.reason, 'slow-network');

  const just2g = evaluateConnectionSnapshot({
    onLine: true,
    connection: { effectiveType: '2g' },
  });
  assert.equal(just2g.quality, 'slow');
  assert.equal(just2g.reason, 'slow-network');

  const weak3g = evaluateConnectionSnapshot({
    onLine: true,
    connection: { effectiveType: '3g', downlink: 0.4, rtt: 850 },
  });
  assert.equal(weak3g.quality, 'slow');
  assert.equal(weak3g.isWeakOrOffline, true);

  const highRtt = evaluateConnectionSnapshot({
    onLine: true,
    connection: { effectiveType: '4g', downlink: 5, rtt: 950 },
  });
  assert.equal(highRtt.quality, 'slow');
  assert.equal(highRtt.isWeakOrOffline, true);

  const saveData = evaluateConnectionSnapshot({
    onLine: true,
    connection: { effectiveType: '4g', downlink: 10, rtt: 50, saveData: true },
  });
  assert.equal(saveData.quality, 'slow');
  assert.equal(saveData.isWeakOrOffline, true);
});

test('evaluateConnectionSnapshot detects high probe latency as slow network', () => {
  const res = evaluateConnectionSnapshot({
    onLine: true,
    connection: { effectiveType: '4g', downlink: 8, rtt: 80 },
    probeOk: true,
    probeLatencyMs: 2100,
  });
  assert.equal(res.quality, 'slow');
  assert.equal(res.isWeakOrOffline, true);
  assert.equal(res.reason, 'slow-network');
  assert.equal(res.probeLatencyMs, 2100);
});

test('evaluateConnectionSnapshot reports good quality on fast healthy network', () => {
  const res = evaluateConnectionSnapshot({
    onLine: true,
    connection: { effectiveType: '4g', downlink: 10, rtt: 50, saveData: false },
    probeOk: true,
    probeLatencyMs: 120,
  });
  assert.equal(res.quality, 'good');
  assert.equal(res.isWeakOrOffline, false);
  assert.equal(res.reason, null);
});
