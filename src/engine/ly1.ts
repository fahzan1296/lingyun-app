// Exact Lingyun LY-Net v1 (.ly1) binary decoder, FNV-1a 32-bit verifier, and local inference engine
// Ported directly from lingyun/src/nn/model/{mod,hm16,encode,decode/*}.rs and lingyun/src/nn/eval/{mod,stage1,stage2}.rs

import {
  dangerDampFromPair,
  EG_TABLE,
  EG_VALUE,
  extractThreatVector,
  MG_TABLE,
  MG_VALUE,
  type FastBoard,
} from './psqt';
import type { Ly1Metadata, Ly1Variant } from './types';

export const LY_VERSION = 1;
export const LY_KB = 12;
export const LY_KB4 = 4;
export const LY_F = 768;
export const LY_H_K = 512;
export const LY_T_DIM = 32;
export const LY_L1 = 64;
export const LY_L2 = 32;
export const LY_PHASE_ZONES = 4;
export const LY_OUT = 3;
export const LY_Q_SCALE = 256;

export const LY_FLAG_QSCALED = 1;
export const LY_FLAG_FAST_SCRELU = 2;
export const LY_FLAG_SCRELU_OB8 = 4;
export const LY_FLAG_KB4 = 8;
export const LY_FLAG_HM16_PW = 16;

export const LY_HEADER_LEN = 64;
export const LY_BODY_LEN =
  2 * LY_F * LY_H_K * 2 +
  2 * LY_H_K * 2 +
  6 * 64 * 2 +
  2 * LY_H_K * LY_OUT * 2 +
  2 * LY_OUT * 4 +
  LY_T_DIM * LY_OUT * 2 +
  2 * LY_T_DIM * LY_H_K * 2 +
  2 * LY_T_DIM * 4 +
  LY_H_K * LY_L1 * 2 +
  LY_L1 * 4 +
  LY_L1 * LY_L2 * 2 +
  LY_L2 * 4 +
  LY_L2 * LY_PHASE_ZONES * LY_OUT * 2 +
  LY_PHASE_ZONES * LY_OUT * 4;

export const LY_FILE_LEN = LY_HEADER_LEN + LY_BODY_LEN; // 1,813,928 bytes
export const LY_KB4_EXTRA_LEN = (LY_KB4 - 1) * 2 * LY_F * LY_H_K * 2;
export const LY_FILE_LEN_KB4 = LY_FILE_LEN + LY_KB4_EXTRA_LEN; // 6,437,320 bytes
export const LY_EXT_FILE_LEN = 4_944_328;

// HM16-H1536-PW-OB8 constants
export const LY_HM16_KB = 16;
export const LY_HM16_H = 1536;
export const LY_HM16_PAIR = LY_HM16_H / 2; // 768
export const LY_HM16_OB = 8;
export const LY_HM16_QA = 255;
export const LY_HM16_QB = 64;
export const LY_HM16_SCALE = 400;
export const LY_HM16_DIV = ((LY_HM16_QA * LY_HM16_QA) >> 7) * LY_HM16_QB; // 32512
export const LY_HM16_BODY_LEN =
  LY_HM16_KB * LY_F * LY_HM16_H * 2 +
  LY_HM16_H * 2 +
  LY_HM16_OB * 2 * LY_HM16_PAIR * 2 +
  LY_HM16_OB * 4;
export const LY_FILE_LEN_HM16 = LY_HEADER_LEN + LY_HM16_BODY_LEN; // 37,776,480 bytes

export interface Hm16ModelWeights {
  kind: 'hm16';
  wFt: Int16Array; // 16 * 768 * 1536
  bFt: Int16Array; // 1536
  wOut: Int16Array; // 8 * 2 * 768
  bOut: Int32Array; // 8
}

export interface CompactModelWeights {
  kind: 'compact';
  kbCount: number; // 1 or 4
  qScaled: boolean;
  fastScrelu: boolean;
  screluOb8: boolean;
  wK: Int16Array; // kbCount * 2 * 768 * 512
  bAcc: Int16Array; // 2 * 512
  wPsqt: Int16Array; // 6 * 64
  wS1: Int16Array; // 2 * 512 * 3
  bS1: Int32Array; // 2 * 3
  wS1T: Int16Array; // 32 * 3
  wFilm: Int16Array; // 2 * 32 * 512
  bFilm: Int32Array; // 2 * 32
  wL1: Int16Array; // 512 * 64
  bL1: Int32Array; // 64
  wL2: Int16Array; // 64 * 32
  bL2: Int32Array; // 32
  wHead: Int16Array; // 32 * 4 * 3
  bHead: Int32Array; // 4 * 3
}

export interface LoadedLy1Model {
  metadata: Ly1Metadata;
  weights: Hm16ModelWeights | CompactModelWeights;
}

export interface Ly1EvalOut {
  evalCp: number;
  sharpness: number;
  uncertainty: number;
  dangerDamp: number;
  earlyExit: boolean;
  kingBucketUs: number;
  kingBucketThem: number;
  outputBucket: number;
  backend: 'ly-net-hm16' | 'ly-net-cascade';
}

export function fnv1a32(bytes: Uint8Array, startOffset = 0): number {
  let hash = 0x811c9dc5;
  for (let i = startOffset; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function decodeFlagNames(flags: number): string[] {
  const names: string[] = [];
  if (flags & LY_FLAG_QSCALED) names.push('LY_FLAG_QSCALED');
  if (flags & LY_FLAG_FAST_SCRELU) names.push('LY_FLAG_FAST_SCRELU');
  if (flags & LY_FLAG_SCRELU_OB8) names.push('LY_FLAG_SCRELU_OB8');
  if (flags & LY_FLAG_KB4) names.push('LY_FLAG_KB4');
  if (flags & LY_FLAG_HM16_PW) names.push('LY_FLAG_HM16_PW');
  if (names.length === 0) names.push('STANDARD_CASCADE');
  return names;
}

function readInt16Slice(view: DataView, byteOffset: number, count: number): Int16Array {
  const arr = new Int16Array(count);
  for (let i = 0; i < count; i++) {
    arr[i] = view.getInt16(byteOffset + i * 2, true);
  }
  return arr;
}

function readInt32Slice(view: DataView, byteOffset: number, count: number): Int32Array {
  const arr = new Int32Array(count);
  for (let i = 0; i < count; i++) {
    arr[i] = view.getInt32(byteOffset + i * 4, true);
  }
  return arr;
}

function clampI16(v: number): number {
  const r = Math.round(v);
  if (r > 32767) return 32767;
  if (r < -32768) return -32768;
  return r;
}

function clampI32(v: number): number {
  const r = Math.round(v);
  if (r > 2147483647) return 2147483647;
  if (r < -2147483648) return -2147483648;
  return r;
}

export function parseLy1Buffer(buffer: ArrayBuffer, fileName: string): LoadedLy1Model {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 40) {
    throw new Error(`File too small (${bytes.length} bytes) to be a valid .ly1 model.`);
  }

  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2]);
  if (magic !== 'LY1') {
    throw new Error(`Invalid magic bytes "${magic}". Expected "LY1".`);
  }

  const view = new DataView(buffer);
  const versionByte = bytes[3];

  // Format 1: Full Ext v1 (lingyun-model.ly1, 4,944,328 bytes, version byte 0)
  if (bytes.length === LY_EXT_FILE_LEN && versionByte === 0) {
    const extVer = view.getUint32(4, true);
    const kb = view.getUint32(8, true);
    const h = view.getUint32(12, true);
    const tDim = view.getUint32(16, true);
    const l1 = view.getUint32(20, true);
    const l2 = view.getUint32(24, true);
    const zones = view.getUint32(28, true);
    const qScale = view.getFloat32(32, true);
    if (extVer !== 1 || kb !== LY_KB || h !== LY_H_K || tDim !== LY_T_DIM) {
      throw new Error('Header dimensions mismatch for Ext v1 .ly1 format.');
    }

    const wK = new Int16Array(2 * LY_F * LY_H_K);
    const OFF_WK = 40;
    for (let fk = 0; fk < LY_F; fk++) {
      const src = OFF_WK + fk * LY_H_K;
      const dst0 = fk * LY_H_K;
      const dst1 = (LY_F + fk) * LY_H_K;
      for (let hi = 0; hi < LY_H_K; hi++) {
        const val = view.getInt8(src + hi);
        wK[dst0 + hi] = val;
        wK[dst1 + hi] = val;
      }
    }

    const OFF_B_ACC = OFF_WK + LY_KB * LY_F * LY_H_K;
    const bAcc = new Int16Array(2 * LY_H_K);
    for (let hi = 0; hi < LY_H_K; hi++) {
      const b = view.getInt16(OFF_B_ACC + hi * 2, true);
      bAcc[hi] = b;
      bAcc[LY_H_K + hi] = b;
    }

    const OFF_S1 = OFF_B_ACC + LY_H_K * 2;
    const OFF_B_S1 = OFF_S1 + LY_OUT * (2 * LY_H_K + LY_T_DIM) * 4;
    const wS1 = new Int16Array(2 * LY_H_K * LY_OUT);
    const wS1T = new Int16Array(LY_T_DIM * LY_OUT);
    const bS1 = new Int32Array(2 * LY_OUT);

    for (let o = 0; o < LY_OUT; o++) {
      const headOff = OFF_S1 + o * (2 * LY_H_K + LY_T_DIM) * 4;
      for (let p = 0; p < 2; p++) {
        for (let hi = 0; hi < LY_H_K; hi++) {
          const fv = view.getFloat32(headOff + (p * LY_H_K + hi) * 4, true);
          wS1[(p * LY_H_K + hi) * LY_OUT + o] = clampI16(fv);
        }
      }
      const tOff = headOff + 2 * LY_H_K * 4;
      for (let ti = 0; ti < LY_T_DIM; ti++) {
        wS1T[ti * LY_OUT + o] = clampI16(view.getFloat32(tOff + ti * 4, true));
      }
      bS1[o] = clampI32(view.getFloat32(OFF_B_S1 + o * 4, true));
    }

    const OFF_W_FILM = 4_732_376;
    const OFF_B_FILM = OFF_W_FILM + LY_T_DIM * LY_H_K * 4;
    const OFF_W_L1 = OFF_B_FILM + LY_H_K * 4;
    const OFF_B_L1 = OFF_W_L1 + LY_H_K * LY_L1 * 4;
    const OFF_W_L2 = OFF_B_L1 + LY_L1 * 4;
    const OFF_B_L2 = OFF_W_L2 + LY_L1 * LY_L2 * 4;
    const OFF_W_HEAD = OFF_B_L2 + LY_L2 * 4;
    const OFF_B_HEAD = OFF_W_HEAD + LY_PHASE_ZONES * LY_OUT * LY_L2 * 4;
    const OFF_MG_PSQT = OFF_B_HEAD + LY_PHASE_ZONES * LY_OUT * 4;
    const OFF_MG_MAT = OFF_MG_PSQT + 2 * 6 * 64 * 4;

    const wFilm = new Int16Array(2 * LY_T_DIM * LY_H_K);
    for (let ti = 0; ti < LY_T_DIM; ti++) {
      for (let hi = 0; hi < LY_H_K; hi++) {
        const v = clampI16(view.getFloat32(OFF_W_FILM + (ti * LY_H_K + hi) * 4, true));
        wFilm[ti * LY_H_K + hi] = v;
        wFilm[(LY_T_DIM + ti) * LY_H_K + hi] = v;
      }
    }

    const wL1 = new Int16Array(LY_H_K * LY_L1);
    for (let i = 0; i < LY_H_K * LY_L1; i++) {
      wL1[i] = clampI16(view.getFloat32(OFF_W_L1 + i * 4, true));
    }
    const bL1 = new Int32Array(LY_L1);
    for (let i = 0; i < LY_L1; i++) {
      bL1[i] = clampI32(view.getFloat32(OFF_B_L1 + i * 4, true));
    }
    const wL2 = new Int16Array(LY_L1 * LY_L2);
    for (let i = 0; i < LY_L1 * LY_L2; i++) {
      wL2[i] = clampI16(view.getFloat32(OFF_W_L2 + i * 4, true));
    }
    const bL2 = new Int32Array(LY_L2);
    for (let i = 0; i < LY_L2; i++) {
      bL2[i] = clampI32(view.getFloat32(OFF_B_L2 + i * 4, true));
    }
    const wHead = new Int16Array(LY_L2 * LY_PHASE_ZONES * LY_OUT);
    const bHead = new Int32Array(LY_PHASE_ZONES * LY_OUT);
    for (let z = 0; z < LY_PHASE_ZONES; z++) {
      for (let o = 0; o < LY_OUT; o++) {
        for (let k = 0; k < LY_L2; k++) {
          const off = OFF_W_HEAD + ((z * LY_OUT + o) * LY_L2 + k) * 4;
          wHead[(k * LY_PHASE_ZONES + z) * LY_OUT + o] = clampI16(view.getFloat32(off, true));
        }
        bHead[z * LY_OUT + o] = clampI32(
          view.getFloat32(OFF_B_HEAD + (z * LY_OUT + o) * 4, true)
        );
      }
    }
    const wPsqt = new Int16Array(6 * 64);
    for (let kind = 0; kind < 6; kind++) {
      const mat = view.getFloat32(OFF_MG_MAT + kind * 4, true);
      for (let sq = 0; sq < 64; sq++) {
        const v = view.getFloat32(OFF_MG_PSQT + (kind * 64 + sq) * 4, true);
        wPsqt[kind * 64 + sq] = clampI16((v + mat) * 2.0);
      }
    }

    const checksum = fnv1a32(bytes, 40);
    return {
      metadata: {
        magic,
        version: extVer,
        fileLength: bytes.length,
        variant: 'ext-v1',
        variantLabel: 'LY-Net v1 Ext (Full Float32/Int8)',
        kingBuckets: kb,
        featureSpace: LY_F,
        accumulatorWidth: h,
        threatDim: tDim,
        l1Width: l1,
        l2Width: l2,
        phaseZones: zones,
        outputs: LY_OUT,
        qScale: Math.round(qScale),
        checksumHex: `0x${checksum.toString(16).padStart(8, '0')}`,
        checksumValid: true,
        flags: 0,
        flagNames: ['EXT_V1_FLOAT32'],
        paramCount: LY_KB * LY_F * LY_H_K + LY_H_K * LY_L1 + LY_L1 * LY_L2,
        fileName,
        loadedAt: Date.now(),
      },
      weights: {
        kind: 'compact',
        kbCount: 1,
        qScaled: false,
        fastScrelu: false,
        screluOb8: false,
        wK,
        bAcc,
        wPsqt,
        wS1,
        bS1,
        wS1T,
        wFilm,
        bFilm: new Int32Array(2 * LY_T_DIM),
        wL1,
        bL1,
        wL2,
        bL2,
        wHead,
        bHead,
      },
    };
  }

  // Standard 64-byte Header Formats (v1)
  if (bytes.length < LY_HEADER_LEN || versionByte !== LY_VERSION) {
    throw new Error(
      `Unsupported .ly1 schema version ${versionByte} or truncated header (${bytes.length} bytes).`
    );
  }

  const headerFileLen = view.getUint32(4, true);
  const kingBuckets = view.getUint32(8, true);
  const featureSpace = view.getUint32(12, true);
  const accumulatorWidth = view.getUint32(16, true);
  const threatDim = view.getUint32(20, true);
  const l1Width = view.getUint32(24, true);
  const l2Width = view.getUint32(28, true);
  const phaseZones = view.getUint32(32, true);
  const outputs = view.getUint32(36, true);
  const qScale = view.getUint32(40, true);
  const expectedChecksum = view.getUint32(44, true);
  const flags = view.getUint32(48, true);

  const computedChecksum = fnv1a32(bytes, LY_HEADER_LEN);
  const checksumValid = computedChecksum === expectedChecksum;
  if (!checksumValid) {
    throw new Error(
      `FNV-1a checksum mismatch: header 0x${expectedChecksum.toString(16).padStart(8, '0')} vs computed 0x${computedChecksum.toString(16).padStart(8, '0')}.`
    );
  }

  // Format 2: HM16-H1536-PW-OB8 (37,776,480 bytes)
  if ((flags & LY_FLAG_HM16_PW) !== 0) {
    if (bytes.length !== LY_FILE_LEN_HM16 || headerFileLen !== LY_FILE_LEN_HM16) {
      throw new Error(
        `Invalid HM16 .ly1 length: expected ${LY_FILE_LEN_HM16} bytes, got ${bytes.length}.`
      );
    }
    if (
      kingBuckets !== LY_HM16_KB ||
      featureSpace !== LY_F ||
      accumulatorWidth !== LY_HM16_H ||
      phaseZones !== LY_HM16_OB
    ) {
      throw new Error('HM16 header dimensions do not match 16×768×1536×OB8 spec.');
    }

    let off = LY_HEADER_LEN;
    const wFtCount = LY_HM16_KB * LY_F * LY_HM16_H;
    const wFt = readInt16Slice(view, off, wFtCount);
    off += wFtCount * 2;
    const bFt = readInt16Slice(view, off, LY_HM16_H);
    off += LY_HM16_H * 2;
    const wOutCount = LY_HM16_OB * 2 * LY_HM16_PAIR;
    const wOut = readInt16Slice(view, off, wOutCount);
    off += wOutCount * 2;
    const bOut = readInt32Slice(view, off, LY_HM16_OB);

    return {
      metadata: {
        magic,
        version: versionByte,
        fileLength: bytes.length,
        variant: 'hm16-pw-ob8',
        variantLabel: 'HM16-H1536-PW-OB8 (16 King Buckets · Pairwise CReLU)',
        kingBuckets,
        featureSpace,
        accumulatorWidth,
        threatDim,
        l1Width,
        l2Width,
        phaseZones,
        outputs,
        qScale,
        checksumHex: `0x${computedChecksum.toString(16).padStart(8, '0')}`,
        checksumValid: true,
        flags,
        flagNames: decodeFlagNames(flags),
        paramCount: wFtCount + LY_HM16_H + wOutCount + LY_HM16_OB,
        fileName,
        loadedAt: Date.now(),
      },
      weights: {
        kind: 'hm16',
        wFt,
        bFt,
        wOut,
        bOut,
      },
    };
  }

  // Format 3: Compact Standard (1.72 MiB) or Compact KB4 (6.14 MiB)
  const isKb4 = (flags & LY_FLAG_KB4) !== 0;
  const expectedLen = isKb4 ? LY_FILE_LEN_KB4 : LY_FILE_LEN;
  if (bytes.length !== expectedLen || headerFileLen !== expectedLen) {
    throw new Error(
      `Invalid .ly1 compact length: expected ${expectedLen} bytes, got ${bytes.length}.`
    );
  }

  const bucketStride = 2 * LY_F * LY_H_K;
  const kbCount = isKb4 ? LY_KB4 : 1;
  const wK = new Int16Array(kbCount * bucketStride);

  let off = LY_HEADER_LEN;
  for (let i = 0; i < bucketStride; i++) {
    wK[i] = view.getInt16(off, true);
    off += 2;
  }
  const bAcc = readInt16Slice(view, off, 2 * LY_H_K);
  off += 2 * LY_H_K * 2;
  const wPsqt = readInt16Slice(view, off, 6 * 64);
  off += 6 * 64 * 2;
  const wS1 = readInt16Slice(view, off, 2 * LY_H_K * LY_OUT);
  off += 2 * LY_H_K * LY_OUT * 2;
  const bS1 = readInt32Slice(view, off, 2 * LY_OUT);
  off += 2 * LY_OUT * 4;
  const wS1T = readInt16Slice(view, off, LY_T_DIM * LY_OUT);
  off += LY_T_DIM * LY_OUT * 2;
  const wFilm = readInt16Slice(view, off, 2 * LY_T_DIM * LY_H_K);
  off += 2 * LY_T_DIM * LY_H_K * 2;
  const bFilm = readInt32Slice(view, off, 2 * LY_T_DIM);
  off += 2 * LY_T_DIM * 4;
  const wL1 = readInt16Slice(view, off, LY_H_K * LY_L1);
  off += LY_H_K * LY_L1 * 2;
  const bL1 = readInt32Slice(view, off, LY_L1);
  off += LY_L1 * 4;
  const wL2 = readInt16Slice(view, off, LY_L1 * LY_L2);
  off += LY_L1 * LY_L2 * 2;
  const bL2 = readInt32Slice(view, off, LY_L2);
  off += LY_L2 * 4;
  const wHead = readInt16Slice(view, off, LY_L2 * LY_PHASE_ZONES * LY_OUT);
  off += LY_L2 * LY_PHASE_ZONES * LY_OUT * 2;
  const bHead = readInt32Slice(view, off, LY_PHASE_ZONES * LY_OUT);
  off += LY_PHASE_ZONES * LY_OUT * 4;

  if (isKb4) {
    for (let kb = 1; kb < LY_KB4; kb++) {
      const start = kb * bucketStride;
      for (let i = 0; i < bucketStride; i++) {
        wK[start + i] = view.getInt16(off, true);
        off += 2;
      }
    }
  }

  const variant: Ly1Variant = isKb4 ? 'compact-kb4' : 'compact-standard';
  return {
    metadata: {
      magic,
      version: versionByte,
      fileLength: bytes.length,
      variant,
      variantLabel: isKb4
        ? 'LY-Net v1 KB4 Preview (4 King Buckets · Cascade)'
        : 'LY-Net v1 Standard (512 Acc · FiLM Triple-Head)',
      kingBuckets: isKb4 ? LY_KB4 : kingBuckets,
      featureSpace,
      accumulatorWidth,
      threatDim,
      l1Width,
      l2Width,
      phaseZones,
      outputs,
      qScale,
      checksumHex: `0x${computedChecksum.toString(16).padStart(8, '0')}`,
      checksumValid: true,
      flags,
      flagNames: decodeFlagNames(flags),
      paramCount:
        wK.length +
        bAcc.length +
        wPsqt.length +
        wS1.length +
        wS1T.length +
        wFilm.length +
        wL1.length +
        wL2.length +
        wHead.length,
      fileName,
      loadedAt: Date.now(),
    },
    weights: {
      kind: 'compact',
      kbCount,
      qScaled: (flags & LY_FLAG_QSCALED) !== 0,
      fastScrelu: (flags & LY_FLAG_FAST_SCRELU) !== 0,
      screluOb8: (flags & LY_FLAG_SCRELU_OB8) !== 0,
      wK,
      bAcc,
      wPsqt,
      wS1,
      bS1,
      wS1T,
      wFilm,
      bFilm,
      wL1,
      bL1,
      wL2,
      bL2,
      wHead,
      bHead,
    },
  };
}

export function kingBucketHm(persp: 0 | 1, ks: number): { mirror: number; kb: number } {
  const ksOrient = persp === 0 ? ks : ks ^ 56;
  const file = ksOrient & 7;
  const mirror = file >= 4 ? 7 : 0;
  const mf = file ^ mirror; // 0..3
  const rank = ksOrient >> 3; // 0..7
  let kb: number;
  if (rank === 0) kb = mf;
  else if (rank === 1) kb = 4 + mf;
  else if (rank < 4) kb = 8 + (rank - 2) * 2 + (mf >> 1);
  else kb = 12 + ((rank - 4) >> 1) * 2 + (mf >> 1);
  return { mirror, kb };
}

export function kingBucketStd(ks: number): { mirror: number; kb: number } {
  const f = ks & 7;
  const r = ks >> 3;
  const mirror = f > 3 ? 7 : 0;
  const mf = Math.min(3, f > 3 ? 7 - f : f);
  let kb: number;
  if (r === 0) kb = mf;
  else if (r === 1) kb = 4 + mf;
  else if (r === 2 || r === 3) kb = 8 + (mf < 2 ? 0 : 1);
  else kb = 10 + (mf < 2 ? 0 : 1);
  return { mirror, kb };
}

// Reusable scratch buffers to keep GC zero inside search loops
const hmAccUs = new Int32Array(LY_HM16_H);
const hmAccThem = new Int32Array(LY_HM16_H);
const stdAccUs = new Int32Array(LY_H_K);
const stdAccThem = new Int32Array(LY_H_K);
const stdAct = new Int32Array(LY_H_K);
const stdL1 = new Int32Array(LY_L1);
const stdL2 = new Int32Array(LY_L2);

export function evaluateLy1(
  model: LoadedLy1Model,
  board: FastBoard,
  computeThreat = false
): Ly1EvalOut {
  const us = board.turn;
  const them: 0 | 1 = us === 0 ? 1 : 0;
  const ksUs = board.kingSq[us];
  const ksThem = board.kingSq[them];

  if (model.weights.kind === 'hm16') {
    const hm = model.weights;
    const { mirror: mUs, kb: kbUs } = kingBucketHm(us, ksUs >= 0 ? ksUs : 4);
    const { mirror: mThem, kb: kbThem } = kingBucketHm(them, ksThem >= 0 ? ksThem : 60);

    for (let i = 0; i < LY_HM16_H; i++) {
      const b = hm.bFt[i];
      hmAccUs[i] = b;
      hmAccThem[i] = b;
    }

    const kbUsBase = kbUs * LY_F * LY_HM16_H;
    const kbThemBase = kbThem * LY_F * LY_HM16_H;

    for (let sq = 0; sq < 64; sq++) {
      const pidx = board.squares[sq];
      if (pidx < 0) continue;
      const color = pidx >= 6 ? 1 : 0;
      const kind = pidx % 6;

      // Us perspective
      const relUs = color === us ? 0 : 1;
      const sqUs = (us === 0 ? sq : sq ^ 56) ^ mUs;
      const fkUs = (relUs * 6 + kind) * 64 + sqUs;
      const offUs = kbUsBase + fkUs * LY_HM16_H;

      // Them perspective
      const relThem = color === them ? 0 : 1;
      const sqThem = (them === 0 ? sq : sq ^ 56) ^ mThem;
      const fkThem = (relThem * 6 + kind) * 64 + sqThem;
      const offThem = kbThemBase + fkThem * LY_HM16_H;

      for (let i = 0; i < LY_HM16_H; i++) {
        hmAccUs[i] += hm.wFt[offUs + i];
        hmAccThem[i] += hm.wFt[offThem + i];
      }
    }

    const ob = Math.min(7, Math.floor(Math.max(0, board.pieceCount - 2) / 4));
    const wOutUsOff = (ob * 2) * LY_HM16_PAIR;
    const wOutThemOff = (ob * 2 + 1) * LY_HM16_PAIR;

    let sumUs = 0;
    let sumThem = 0;
    for (let i = 0; i < LY_HM16_PAIR; i++) {
      const u0 = Math.max(0, Math.min(LY_HM16_QA, hmAccUs[i]));
      const u1 = Math.max(0, Math.min(LY_HM16_QA, hmAccUs[i + LY_HM16_PAIR]));
      sumUs += ((u0 * u1) >> 7) * hm.wOut[wOutUsOff + i];

      const t0 = Math.max(0, Math.min(LY_HM16_QA, hmAccThem[i]));
      const t1 = Math.max(0, Math.min(LY_HM16_QA, hmAccThem[i + LY_HM16_PAIR]));
      sumThem += ((t0 * t1) >> 7) * hm.wOut[wOutThemOff + i];
    }

    const total = sumUs + sumThem + hm.bOut[ob];
    const evalCp = Math.max(-29000, Math.min(29000, Math.trunc((total * LY_HM16_SCALE) / LY_HM16_DIV)));
    return {
      evalCp,
      sharpness: 0,
      uncertainty: 0,
      dangerDamp: 1000,
      earlyExit: true,
      kingBucketUs: kbUs,
      kingBucketThem: kbThem,
      outputBucket: ob,
      backend: 'ly-net-hm16',
    };
  }

  // Compact / KB4 / Ext cascade path
  const m = model.weights;
  const { mirror: mUs, kb: kbUsFull } = kingBucketStd(ksUs >= 0 ? ksUs : 4);
  const { mirror: mThem, kb: kbThemFull } = kingBucketStd(ksThem >= 0 ? ksThem : 60);
  const kbUs = m.kbCount === 4 ? Math.min(3, kbUsFull >> 2) : 0;
  const kbThem = m.kbCount === 4 ? Math.min(3, kbThemFull >> 2) : 0;
  const bucketStride = 2 * LY_F * LY_H_K;

  for (let i = 0; i < LY_H_K; i++) {
    stdAccUs[i] = m.bAcc[i];
    stdAccThem[i] = m.bAcc[LY_H_K + i];
  }

  let whitePsqt = 0;
  for (let sq = 0; sq < 64; sq++) {
    const pidx = board.squares[sq];
    if (pidx < 0) continue;
    const color = pidx >= 6 ? 1 : 0;
    const kind = pidx % 6;

    if (color === 0) whitePsqt += m.wPsqt[kind * 64 + sq];
    else whitePsqt -= m.wPsqt[kind * 64 + (sq ^ 56)];

    const fkUs = pidx * 64 + (sq ^ mUs);
    const fkThem = pidx * 64 + (sq ^ mThem);
    const offUs = kbUs * bucketStride + fkUs * LY_H_K;
    const offThem = kbThem * bucketStride + (LY_F + fkThem) * LY_H_K;

    for (let i = 0; i < LY_H_K; i++) {
      stdAccUs[i] += m.wK[offUs + i];
      stdAccThem[i] += m.wK[offThem + i];
    }
  }

  const psqtCp = Math.trunc((us === 0 ? whitePsqt : -whitePsqt) / 2);

  if (m.fastScrelu) {
    let e0 = 0;
    let e1 = 0;
    for (let i = 0; i < LY_H_K; i++) {
      const a0 = Math.max(0, Math.min(LY_Q_SCALE, stdAccUs[i]));
      const a1 = Math.max(0, Math.min(LY_Q_SCALE, stdAccThem[i]));
      e0 += a0 * a0 * m.wS1[i * LY_OUT];
      e1 += a1 * a1 * m.wS1[(LY_H_K + i) * LY_OUT];
    }
    const raw = e0 + e1 + m.bS1[0] + m.bS1[LY_OUT];
    return {
      evalCp: Math.max(-29000, Math.min(29000, (raw >> 16) + psqtCp)),
      sharpness: 0,
      uncertainty: 0,
      dangerDamp: 1000,
      earlyExit: true,
      kingBucketUs: kbUsFull,
      kingBucketThem: kbThemFull,
      outputBucket: 0,
      backend: 'ly-net-cascade',
    };
  }

  const threat = computeThreat ? extractThreatVector(board) : null;
  const tVec = threat ? threat.raw : null;
  const damp = threat ? threat.dangerDamp : dangerDampFromPair(0, 0);

  // Stage-1 fast dot
  let e0 = 0, s0 = 0, u0 = 0;
  let e1 = 0, s1 = 0, u1 = 0;
  for (let i = 0; i < LY_H_K; i++) {
    const a0 = Math.max(0, Math.min(LY_Q_SCALE, stdAccUs[i]));
    const a1 = Math.max(0, Math.min(LY_Q_SCALE, stdAccThem[i]));
    const o0 = i * LY_OUT;
    const o1 = (LY_H_K + i) * LY_OUT;
    e0 += a0 * m.wS1[o0];
    s0 += a0 * m.wS1[o0 + 1];
    u0 += a0 * m.wS1[o0 + 2];
    e1 += a1 * m.wS1[o1];
    s1 += a1 * m.wS1[o1 + 1];
    u1 += a1 * m.wS1[o1 + 2];
  }

  const evalRaw = e0 + e1 + m.bS1[0] + m.bS1[LY_OUT];
  let evalFast = m.qScaled ? evalRaw >> 16 : evalRaw;
  let sharpFast = s0 + s1 + m.bS1[1] + m.bS1[LY_OUT + 1];
  let sigmaFast = u0 + u1 + m.bS1[2] + m.bS1[LY_OUT + 2];

  if (tVec) {
    for (let ti = 0; ti < LY_T_DIM; ti++) {
      const tv = tVec[ti];
      if (tv !== 0) {
        evalFast += tv * m.wS1T[ti * LY_OUT];
        sharpFast += tv * m.wS1T[ti * LY_OUT + 1];
        sigmaFast += tv * m.wS1T[ti * LY_OUT + 2];
      }
    }
  }

  evalFast += Math.trunc((psqtCp * damp) / 1000);

  // Stage-2 deep path (Pairwise SCReLU + L1 + L2 + Triple-Head)
  const HALF = LY_H_K / 2;
  for (let i = 0; i < HALF; i++) {
    const a0 = Math.max(0, Math.min(LY_Q_SCALE, stdAccUs[i]));
    const b0 = Math.max(0, Math.min(LY_Q_SCALE, stdAccUs[i + HALF]));
    stdAct[i] = (a0 * b0) >> 8;

    const a1 = Math.max(0, Math.min(LY_Q_SCALE, stdAccThem[i]));
    const b1 = Math.max(0, Math.min(LY_Q_SCALE, stdAccThem[i + HALF]));
    stdAct[HALF + i] = (a1 * b1) >> 8;
  }

  for (let j = 0; j < LY_L1; j++) {
    let acc = m.bL1[j];
    for (let i = 0; i < LY_H_K; i++) {
      const v = stdAct[i];
      if (v !== 0) acc += v * m.wL1[i * LY_L1 + j];
    }
    if (m.qScaled) acc >>= 6;
    stdL1[j] = Math.max(0, Math.min(LY_Q_SCALE * 4, acc));
  }

  for (let k = 0; k < LY_L2; k++) {
    let acc = m.bL2[k];
    for (let j = 0; j < LY_L1; j++) {
      const v = stdL1[j];
      if (v !== 0) acc += v * m.wL2[j * LY_L2 + k];
    }
    if (m.qScaled) acc >>= 6;
    stdL2[k] = Math.max(0, acc);
  }

  const n = Math.max(0, Math.min(32, board.pieceCount));
  const z0 = Math.min(3, Math.floor(n / 8));
  const z1 = Math.min(3, z0 + 1);
  const w1 = (n % 8) * 125;
  const w0 = 1000 - w1;

  let evalY = 0;
  let sharpY = 0;
  let sigmaY = 0;
  for (let k = 0; k < LY_L2; k++) {
    const lv = stdL2[k];
    if (lv === 0) continue;
    const h0 = (k * LY_PHASE_ZONES + z0) * LY_OUT;
    const h1 = (k * LY_PHASE_ZONES + z1) * LY_OUT;
    evalY += lv * Math.trunc((m.wHead[h0] * w0 + m.wHead[h1] * w1) / 1000);
    sharpY += lv * Math.trunc((m.wHead[h0 + 1] * w0 + m.wHead[h1 + 1] * w1) / 1000);
    sigmaY += lv * Math.trunc((m.wHead[h0 + 2] * w0 + m.wHead[h1 + 2] * w1) / 1000);
  }

  evalY += Math.trunc((m.bHead[z0 * LY_OUT] * w0 + m.bHead[z1 * LY_OUT] * w1) / 1000);
  sharpY += Math.trunc((m.bHead[z0 * LY_OUT + 1] * w0 + m.bHead[z1 * LY_OUT + 1] * w1) / 1000);
  sigmaY += Math.trunc((m.bHead[z0 * LY_OUT + 2] * w0 + m.bHead[z1 * LY_OUT + 2] * w1) / 1000);

  const evalHead = m.qScaled ? evalY >> 12 : evalY;
  const evalTotal = evalHead + Math.trunc((psqtCp * damp) / 1000);

  // If Stage-2 head is zero-initialized (e.g. PSQT-seeded baseline .ly1), prefer Stage-1 + PSQT
  const finalEval = evalHead === 0 && evalFast !== 0 ? evalFast : evalTotal;

  return {
    evalCp: Math.max(-29000, Math.min(29000, finalEval)),
    sharpness: Math.max(0, Math.min(128, Math.max(sharpFast, sharpY))),
    uncertainty: Math.max(0, Math.min(128, Math.max(sigmaFast, sigmaY))),
    dangerDamp: damp,
    earlyExit: false,
    kingBucketUs: kbUsFull,
    kingBucketThem: kbThemFull,
    outputBucket: z0,
    backend: 'ly-net-cascade',
  };
}

/**
 * Generates a 100% spec-compliant compact `.ly1` v1 binary (1,813,928 bytes)
 * seeded with Lingyun's calibrated Tapered PeSTO PSQT weights + threat weights
 * and a valid FNV-1a 32-bit checksum. Ready for local testing or export.
 */
export function buildPeStoSeededCompactLy1(): ArrayBuffer {
  const buf = new ArrayBuffer(LY_FILE_LEN);
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);

  // Header
  bytes[0] = 0x4c; // 'L'
  bytes[1] = 0x59; // 'Y'
  bytes[2] = 0x31; // '1'
  bytes[3] = LY_VERSION;
  view.setUint32(4, LY_FILE_LEN, true);
  view.setUint32(8, LY_KB, true);
  view.setUint32(12, LY_F, true);
  view.setUint32(16, LY_H_K, true);
  view.setUint32(20, LY_T_DIM, true);
  view.setUint32(24, LY_L1, true);
  view.setUint32(28, LY_L2, true);
  view.setUint32(32, LY_PHASE_ZONES, true);
  view.setUint32(36, LY_OUT, true);
  view.setUint32(40, LY_Q_SCALE, true);
  view.setUint32(48, 0, true); // standard cascade flags

  // Write PSQT table at exact offset (after w_k and b_acc)
  const offPsqt = LY_HEADER_LEN + 2 * LY_F * LY_H_K * 2 + 2 * LY_H_K * 2;
  for (let kind = 0; kind < 6; kind++) {
    const avgMat = Math.round((MG_VALUE[kind] + EG_VALUE[kind]) / 2);
    for (let sq = 0; sq < 64; sq++) {
      const visualIdx = sq ^ 56;
      const avgPsqt = Math.round((MG_TABLE[kind][visualIdx] + EG_TABLE[kind][visualIdx]) / 2);
      // Scaled ×2 because evaluate_cascade divides psqt_side / 2
      view.setInt16(offPsqt + (kind * 64 + sq) * 2, (avgMat + avgPsqt) * 2, true);
    }
  }

  // Write mild Threat Vector Stage-1 weights for sharpness (out=1) and uncertainty (out=2)
  const offS1T =
    offPsqt + 6 * 64 * 2 + 2 * LY_H_K * LY_OUT * 2 + 2 * LY_OUT * 4;
  // King ring pressure & tension drive sharpness and uncertainty readouts
  for (let ti = 0; ti < 8; ti++) {
    view.setInt16(offS1T + (ti * LY_OUT + 1) * 2, 7, true);
    view.setInt16(offS1T + (ti * LY_OUT + 2) * 2, 5, true);
  }
  view.setInt16(offS1T + (16 * LY_OUT + 1) * 2, 8, true);
  view.setInt16(offS1T + (17 * LY_OUT + 1) * 2, 8, true);
  view.setInt16(offS1T + (30 * LY_OUT + 1) * 2, 5, true);
  view.setInt16(offS1T + (30 * LY_OUT + 2) * 2, 4, true);

  const checksum = fnv1a32(bytes, LY_HEADER_LEN);
  view.setUint32(44, checksum, true);

  return buf;
}
