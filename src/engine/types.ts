export type Ly1Variant =
  | 'hm16-pw-ob8'
  | 'compact-kb4'
  | 'compact-standard'
  | 'ext-v1';

export interface Ly1Metadata {
  magic: string;
  version: number;
  fileLength: number;
  variant: Ly1Variant;
  variantLabel: string;
  kingBuckets: number;
  featureSpace: number;
  accumulatorWidth: number;
  threatDim: number;
  l1Width: number;
  l2Width: number;
  phaseZones: number;
  outputs: number;
  qScale: number;
  checksumHex: string;
  checksumValid: boolean;
  flags: number;
  flagNames: string[];
  paramCount: number;
  fileName: string;
  loadedAt: number;
}

export interface ThreatGroupMetric {
  id: string;
  label: string;
  dims: string;
  summary: string;
  score: number; // normalized 0..100 visual magnitude
  values: number[];
}

export interface ThreatBreakdown {
  raw: number[]; // length 32
  dangerSelf: number;
  dangerEnemy: number;
  dangerDamp: number; // 500..1000 (1000 = 1.0)
  groups: ThreatGroupMetric[];
}

export interface EvalSnapshot {
  evalCp: number; // relative to side to move
  whiteEvalCp: number; // normalized to White POV (+ = White better)
  sharpness: number; // 0..128
  uncertainty: number; // 0..128
  dangerDamp: number; // 500..1000
  earlyExit: boolean;
  backend: 'ly-net-hm16' | 'ly-net-cascade' | 'pesto-psqt';
  wdl: [number, number, number]; // [win, draw, loss] summing to 1000 from White POV
  threat: ThreatBreakdown;
  kingBucketUs: number;
  kingBucketThem: number;
  outputBucket: number;
  bookMoves: BookMoveEntry[];
}

export interface BookMoveEntry {
  uci: string;
  weight: number;
  probability: number;
}

export interface PvLine {
  multipv: number;
  depth: number;
  scoreCp: number; // White POV
  mateIn: number | null; // White POV (+ = White mates, - = Black mates)
  nodes: number;
  nps: number;
  timeMs: number;
  movesUci: string[];
  wdl: [number, number, number]; // White POV
}

export interface EngineOptions {
  hashMb: number;
  multiPv: number;
  showWdl: boolean;
  contempt: number;
  moveOverhead: number;
  useBook: boolean;
  skillLevel: number; // 1..20 (20 = full strength)
  bookMaxPlies: number; // 0..30
}

export type WorkerCommand =
  | { type: 'init'; bookBuffer?: ArrayBuffer }
  | { type: 'load_model'; fileName: string; buffer: ArrayBuffer }
  | { type: 'unload_model' }
  | { type: 'set_options'; options: Partial<EngineOptions> }
  | { type: 'evaluate'; fen: string }
  | {
      type: 'search';
      requestId: number;
      fen: string;
      depth: number; // 0 = time-capped iterative deepening, 1..12 = fixed max depth
      movetimeMs: number; // 0 = depth-only, >0 = max milliseconds
      multiPv: number;
      useBook: boolean;
      plyNumber?: number;
      skillLevel?: number;
    }
  | { type: 'stop' }
  | { type: 'uci_command'; command: string; currentFen: string };

export type WorkerEvent =
  | { type: 'ready'; bookEntries: number }
  | { type: 'model_loaded'; metadata: Ly1Metadata }
  | { type: 'model_error'; error: string }
  | { type: 'model_unloaded' }
  | { type: 'eval_result'; fen: string; snapshot: EvalSnapshot }
  | { type: 'search_info'; requestId: number; lines: PvLine[] }
  | {
      type: 'search_done';
      requestId: number;
      bestMove: string | null;
      fromBook: boolean;
      lines: PvLine[];
    }
  | { type: 'uci_output'; lines: string[] };
