// Local ECO Opening Recognizer + Curated Test Positions & Tactical Studies

export interface OpeningInfo {
  eco: string;
  name: string;
}

const ECO_LINES: [string, string, string][] = [
  ['e4 e5 Nf3 Nc6 Bb5 a6', 'C70', 'Ruy Lopez · Morphy Defense'],
  ['e4 e5 Nf3 Nc6 Bb5 Nf6', 'C65', 'Ruy Lopez · Berlin Defense'],
  ['e4 e5 Nf3 Nc6 Bb5', 'C60', 'Ruy Lopez'],
  ['e4 e5 Nf3 Nc6 Bc4 Bc5', 'C50', 'Italian Game · Giuoco Piano'],
  ['e4 e5 Nf3 Nc6 Bc4 Nf6', 'C55', 'Italian Game · Two Knights Defense'],
  ['e4 e5 Nf3 Nc6 Bc4', 'C50', 'Italian Game'],
  ['e4 e5 Nf3 Nc6 d4', 'C45', 'Scotch Game'],
  ['e4 e5 Nf3 Nf6', 'C42', "Petrov's Defense"],
  ['e4 e5 f4', 'C30', "King's Gambit"],
  ['e4 e5 Nc3', 'C25', 'Vienna Game'],
  ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', 'B90', 'Sicilian Defense · Najdorf'],
  ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6', 'B70', 'Sicilian Defense · Dragon'],
  ['e4 c5 Nf3 Nc6 d4 cxd4 Nxd4', 'B32', 'Sicilian Defense · Open'],
  ['e4 c5 Nc3', 'B23', 'Sicilian Defense · Closed'],
  ['e4 c5 c3', 'B22', 'Sicilian Defense · Alapin'],
  ['e4 c5', 'B20', 'Sicilian Defense'],
  ['e4 e6 d4 d5 Nc3', 'C11', 'French Defense · Classical'],
  ['e4 e6 d4 d5 e5', 'C02', 'French Defense · Advance'],
  ['e4 e6 d4 d5', 'C00', 'French Defense'],
  ['e4 e6', 'C00', 'French Defense'],
  ['e4 c6 d4 d5 Nc3', 'B15', 'Caro-Kann Defense · Classical'],
  ['e4 c6 d4 d5 e5', 'B12', 'Caro-Kann Defense · Advance'],
  ['e4 c6', 'B10', 'Caro-Kann Defense'],
  ['e4 d5', 'B01', 'Scandinavian Defense'],
  ['e4 Nf6', 'B02', "Alekhine's Defense"],
  ['e4 d6 d4 Nf6 Nc3 g6', 'B07', 'Pirc Defense'],
  ['e4 g6', 'B06', 'Modern Defense'],
  ['d4 d5 c4 e6', 'D30', "Queen's Gambit Declined"],
  ['d4 d5 c4 c6', 'D10', 'Slav Defense'],
  ['d4 d5 c4 dxc4', 'D20', "Queen's Gambit Accepted"],
  ['d4 d5 c4', 'D06', "Queen's Gambit"],
  ['d4 d5 Bf4', 'D00', 'London System'],
  ['d4 Nf6 c4 g6 Nc3 Bg7', 'E60', "King's Indian Defense"],
  ['d4 Nf6 c4 e6 Nc3 Bb4', 'E20', 'Nimzo-Indian Defense'],
  ['d4 Nf6 c4 e6 Nf3 b6', 'E12', "Queen's Indian Defense"],
  ['d4 Nf6 c4 g6 Nc3 d5', 'D80', 'Grünfeld Defense'],
  ['d4 Nf6 c4 c5 d5', 'A60', 'Benoni Defense'],
  ['d4 Nf6 Bf4', 'A45', 'London System'],
  ['d4 f5', 'A80', 'Dutch Defense'],
  ['c4 e5', 'A20', 'English Opening · Reversed Sicilian'],
  ['c4 c5', 'A30', 'English Opening · Symmetrical'],
  ['c4', 'A10', 'English Opening'],
  ['Nf3 d5 g3', 'A07', "King's Indian Attack"],
  ['Nf3', 'A04', 'Réti Opening'],
  ['f4', 'A02', "Bird's Opening"],
  ['b3', 'A01', "Nimzo-Larsen Attack"],
];

export function detectOpening(historySans: string[]): OpeningInfo | null {
  if (historySans.length === 0) return null;
  const joined = historySans.slice(0, 16).join(' ');
  let best: OpeningInfo | null = null;
  let bestLen = 0;

  for (const [line, eco, name] of ECO_LINES) {
    if (joined === line || joined.startsWith(`${line} `)) {
      if (line.length > bestLen) {
        bestLen = line.length;
        best = { eco, name };
      }
    }
  }
  return best;
}

export interface CuratedPosition {
  id: string;
  title: string;
  category: string;
  fen: string;
}

export const CURATED_POSITIONS: CuratedPosition[] = [
  {
    id: 'startpos',
    title: 'Standard Start',
    category: 'Opening',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  },
  {
    id: 'kiwipete',
    title: 'Kiwipete Tactical Stress',
    category: 'Benchmark',
    fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
  },
  {
    id: 'mate2',
    title: 'Queen Sacrifice Mate in 2',
    category: 'Tactic',
    fen: 'r1bq2r1/b4pk1/p1pp1p2/1p2pP2/1P2P1PB/3P4/1PPQ2P1/R3K2R w - - 0 1',
  },
  {
    id: 'najdorf',
    title: 'Sicilian Najdorf Sharp Attack',
    category: 'Middlegame',
    fen: 'r2qkb1r/1p2pppp/p1np1n2/6B1/3NP3/2N5/PPP2PPP/R2QKB1R w KQkq - 0 7',
  },
  {
    id: 'king-storm',
    title: 'Opposite Castling King Storm',
    category: 'Threat Vector',
    fen: '2kr3r/ppp2ppp/2n1bn2/3q4/3P2b1/2N1BN2/PPP1QPPP/R3K2R w KQ - 4 11',
  },
  {
    id: 'lucena',
    title: 'Lucena Rook Endgame',
    category: 'Endgame',
    fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1',
  },
];
