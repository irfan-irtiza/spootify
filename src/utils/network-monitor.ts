import { createTimeoutSignal } from './api-client';
import { isNativeApp } from './native-bridge';

export type NetworkQuality = 'good' | 'slow' | 'offline';
export type OfflineReason = 'no-internet' | 'slow-network' | 'manual' | null;

export interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
  addEventListener?: (type: string, cb: () => void) => void;
  removeEventListener?: (type: string, cb: () => void) => void;
}

export interface NetworkSnapshot {
  quality: NetworkQuality;
  isWeakOrOffline: boolean;
  reason: 'no-internet' | 'slow-network' | null;
  effectiveType?: string;
  downlinkMbps?: number;
  rttMs?: number;
  probeLatencyMs?: number | null;
}

export interface EvaluateConnectionParams {
  onLine?: boolean;
  connection?: NetworkInformationLike | null;
  probeOk?: boolean | null;
  probeLatencyMs?: number | null;
  slowLatencyThresholdMs?: number;
}

/**
 * Pure evaluator for current network health across offline, lie-fi, and slow connections.
 */
export function evaluateConnectionSnapshot(
  params: EvaluateConnectionParams
): NetworkSnapshot {
  const {
    onLine = true,
    connection = null,
    probeOk = null,
    probeLatencyMs = null,
    slowLatencyThresholdMs = 1800,
  } = params;

  const effectiveType = connection?.effectiveType;
  const downlinkMbps =
    typeof connection?.downlink === 'number' ? connection.downlink : undefined;
  const rttMs = typeof connection?.rtt === 'number' ? connection.rtt : undefined;

  if (onLine === false || probeOk === false) {
    return {
      quality: 'offline',
      isWeakOrOffline: true,
      reason: 'no-internet',
      effectiveType,
      downlinkMbps,
      rttMs,
      probeLatencyMs,
    };
  }

  const isProbeSlow =
    typeof probeLatencyMs === 'number' && probeLatencyMs >= slowLatencyThresholdMs;
  const isVerySlowType = effectiveType === 'slow-2g' || effectiveType === '2g';
  const isSlow3g =
    effectiveType === '3g' &&
    ((typeof downlinkMbps === 'number' && downlinkMbps > 0 && downlinkMbps <= 0.75) ||
      (typeof rttMs === 'number' && rttMs >= 600));
  const isLowDownlink =
    typeof downlinkMbps === 'number' && downlinkMbps > 0 && downlinkMbps <= 0.65;
  const isHighRtt = typeof rttMs === 'number' && rttMs >= 900;
  const isSaveData = connection?.saveData === true;

  if (
    isProbeSlow ||
    isVerySlowType ||
    isSlow3g ||
    isLowDownlink ||
    isHighRtt ||
    isSaveData
  ) {
    return {
      quality: 'slow',
      isWeakOrOffline: true,
      reason: 'slow-network',
      effectiveType,
      downlinkMbps,
      rttMs,
      probeLatencyMs,
    };
  }

  return {
    quality: 'good',
    isWeakOrOffline: false,
    reason: null,
    effectiveType,
    downlinkMbps,
    rttMs,
    probeLatencyMs,
  };
}

export function getBrowserNetworkConnection(): NetworkInformationLike | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as any;
  return nav.connection || nav.mozConnection || nav.webkitConnection || null;
}

export function getInitialNetworkSnapshot(): NetworkSnapshot {
  const onLine = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  const connection = getBrowserNetworkConnection();
  return evaluateConnectionSnapshot({ onLine, connection });
}

export async function probeNetworkHealth(options?: {
  timeoutMs?: number;
  slowLatencyThresholdMs?: number;
  signal?: AbortSignal;
}): Promise<{ ok: boolean; latencyMs: number | null; snapshot: NetworkSnapshot }> {
  const timeoutMs = options?.timeoutMs ?? 2500;
  const slowLatencyThresholdMs = options?.slowLatencyThresholdMs ?? 1800;
  const connection = getBrowserNetworkConnection();

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      latencyMs: null,
      snapshot: evaluateConnectionSnapshot({ onLine: false, connection }),
    };
  }

  const endpoint = isNativeApp()
    ? `https://spootify.web.app/version.json?_net=${Date.now()}`
    : `/version.json?_net=${Date.now()}`;

  const startedAt =
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      cache: 'no-store',
      signal: createTimeoutSignal(timeoutMs, options?.signal),
    });
    const endedAt =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    const latencyMs = Math.max(0, Math.round(endedAt - startedAt));
    const ok = Boolean(res && res.ok);
    return {
      ok,
      latencyMs: ok ? latencyMs : null,
      snapshot: evaluateConnectionSnapshot({
        onLine: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
        connection,
        probeOk: ok,
        probeLatencyMs: ok ? latencyMs : null,
        slowLatencyThresholdMs,
      }),
    };
  } catch {
    return {
      ok: false,
      latencyMs: null,
      snapshot: evaluateConnectionSnapshot({
        onLine: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
        connection,
        probeOk: false,
      }),
    };
  }
}
