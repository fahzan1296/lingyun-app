export type LangCode = 'id' | 'en' | 'zh' | 'ja';

export const LANG_LABELS: Record<LangCode, string> = {
  id: 'ID',
  en: 'EN',
  zh: '中文',
  ja: '日本語',
};

export const LANG_FULL_NAMES: Record<LangCode, string> = {
  id: 'Bahasa Indonesia',
  en: 'English',
  zh: '简体中文',
  ja: '日本語',
};

export interface Translations {
  // Nav & Top Bar
  navPlay: string;
  navAnalyze: string;
  navModel: string;
  navSettings: string;
  navSupport: string;
  navBuild: string;
  newGame: string;

  // Board & Status
  whiteToMove: string;
  blackToMove: string;
  searchingLocally: string;
  youWhite: string;
  youBlack: string;
  white: string;
  black: string;
  draw: string;
  flip: string;
  hint: string;
  undo: string;
  resign: string;
  saveGame: string;
  saved: string;
  playAgain: string;
  analyzeAction: string;
  pause: string;
  resume: string;
  choosePromotion: string;
  cancel: string;
  close: string;

  // Game outcomes
  whiteWinsResign: string;
  blackWinsResign: string;
  whiteWinsTime: string;
  blackWinsTime: string;
  checkmate: string;
  wins: string;
  drawStalemate: string;
  drawRepetition: string;
  drawMaterial: string;
  drawFifty: string;
  pliesPlayed: string;

  // Play setup & custom controls
  opponentSide: string;
  playWhite: string;
  playBlack: string;
  twoPlayer: string;
  engineVsEngine: string;
  customEngineConfig: string;
  searchDepth: string;
  unlimitedDepth: string;
  moveTime: string;
  noTimeLimit: string;
  strength: string;
  fullStrength: string;
  bookMaxPlies: string;
  timeControl: string;
  unlimited: string;
  customClock: string;
  minutes: string;
  incrementSec: string;
  applyClock: string;
  boardPrefs: string;
  coordinates: string;
  evalBar: string;
  autoQueen: string;
  legalHints: string;

  // Opening book & Score sheet
  openingBook: string;
  bookLines: string;
  scoreSheet: string;
  scoreSheetEmpty: string;
  exportPgnFile: string;
  savedGames: string;
  noSavedGames: string;
  load: string;
  delete: string;

  // Analyze & Position Editor
  multiPvLines: string;
  computingLines: string;
  analysisPaused: string;
  loadFenPgn: string;
  fenPgnPlaceholder: string;
  testPositions: string;
  boardEditor: string;
  exitEditor: string;
  clearBoard: string;
  startPosition: string;
  sideToMove: string;
  castlingRights: string;
  applyPosition: string;
  eraseSquare: string;
  editorHint: string;

  // Threat Inspector
  evalCascadeTitle: string;
  staticEval: string;
  sharpness: string;
  uncertainty: string;
  dangerDamp: string;
  threatVectorTitle: string;
  threatSubtitle: string;
  evaluatingPosition: string;

  // Model Studio
  modelStudioTitle: string;
  modelStudioDesc: string;
  dropLy1Title: string;
  dropLy1Sub: string;
  selectLy1Btn: string;
  genBaselineBtn: string;
  exportBaselineBtn: string;
  unloadModelBtn: string;
  activeBackendTitle: string;
  nnueLoaded: string;
  pestoFallback: string;
  noModelDesc: string;
  uciOptionsTitle: string;
  hashTable: string;
  contemptLabel: string;
  moveOverheadLabel: string;
  useOpeningBook: string;
  enabled: string;
  disabled: string;
  uciConsoleTitle: string;
  clear: string;
  send: string;
  uciPlaceholder: string;
  uciEmptyHint: string;

  // Build Hub
  buildHubTitle: string;
  buildHubDesc: string;
  buildPipeline: string;
  copy: string;
  copied: string;
  installLocalApp: string;
  installedLocally: string;
  offlineBanner: string;

  // Selective Single-Model Picker & Cache Library
  selectivePickerTitle: string;
  selectivePickerDesc: string;
  activeNow: string;
  activateModel: string;
  downloadSingle: string;
  downloading: string;
  cancelDownload: string;
  openReleasePage: string;
  fetchByUrlTitle: string;
  fetchByUrlDesc: string;
  fetchByUrlPlaceholder: string;
  fetchBtn: string;
  cachedLibraryTitle: string;
  cachedLibraryEmpty: string;
  totalCacheUsed: string;
  switchActive: string;
  removeFromCache: string;
  buildLocalBaseline: string;
  builtInZeroDownload: string;

  // Author Support, Contributors & Community Hub
  supportHubTitle: string;
  supportHubDesc: string;
  authorCardTitle: string;
  authorRole: string;
  licenseLabel: string;
  copyEmail: string;
  emailCopied: string;
  supportWaysTitle: string;
  starGithubTitle: string;
  starGithubDesc: string;
  starGithubBtn: string;
  lichessBotTitle: string;
  lichessBotDesc: string;
  lichessBotBtn: string;
  shareLingyunTitle: string;
  shareLingyunDesc: string;
  copyShareTemplate: string;
  citeProjectTitle: string;
  citeProjectDesc: string;
  contributeDataTitle: string;
  contributeDataDesc: string;
  exportGamesPackBtn: string;
  noGamesToExport: string;
  runBenchReportBtn: string;
  benchRunning: string;
  copyBenchReportBtn: string;
  issueTemplateTitle: string;
  issueTemplateDesc: string;
  copyBugTemplate: string;
  copyFeatureTemplate: string;
  contributorGuideTitle: string;
  contributorGuideDesc: string;
  prChecklistTitle: string;
  verifyCommandsTitle: string;
  attributionNoticeTitle: string;
  attributionNoticeBody: string;

  // Dedicated Settings Workspace
  settingsTitle: string;
  settingsDesc: string;
  settingsSecAppearance: string;
  settingsSecEngine: string;
  settingsSecDataset: string;
  settingsSecBuild: string;
  themeModeLabel: string;
  darkMode: string;
  lightMode: string;
  languageLabel: string;
  boardThemeLabel: string;
  soundEffectsLabel: string;
  paletteWalnut: string;
  paletteSlate: string;
  paletteForest: string;
  paletteStone: string;

  // Terms & Conditions + Dataset Policy + Consent Modal
  termsTitle: string;
  termsModalSubtitle: string;
  termsAcceptAllBtn: string;
  termsLocalOnlyBtn: string;
  termsReviewBtn: string;
  termsAcceptedStatus: string;
  termsPendingStatus: string;
  datasetConsentLabel: string;
  datasetConsentDesc: string;
  autoSaveGamesLabel: string;
  autoSaveGamesDesc: string;
  contributorAliasLabel: string;
  contributorAliasPlaceholder: string;
  syncEndpointLabel: string;
  syncEndpointDesc: string;
  datasetVaultTitle: string;
  datasetQueuedCount: string;
  datasetSyncedCount: string;
  datasetTotalCount: string;
  syncNowBtn: string;
  syncingNow: string;
  exportJsonlBtn: string;
  exportDatasetPgnBtn: string;
  clearDatasetBtn: string;
  legalTabTerms: string;
  legalTabPrivacy: string;
  legalTabLicense: string;

  dbAccountTitle: string;
  dbSignedIn: string;
  dbSignInHint: string;
  dbSignInGoogleBtn: string;
  dbSignOutBtn: string;
  dbParquetTitle: string;
  dbParquetDesc: string;
  dbThresholdLabel: string;
  dbCompileNowBtn: string;
  dbRecentBatches: string;
}

const EN: Translations = {
  navPlay: 'Play',
  navAnalyze: 'Analyze',
  navModel: 'Model',
  navSettings: 'Settings',
  navSupport: 'Support',
  navBuild: 'Build',
  newGame: 'New Game',

  whiteToMove: 'White to move',
  blackToMove: 'Black to move',
  searchingLocally: 'Searching locally',
  youWhite: 'You (White)',
  youBlack: 'You (Black)',
  white: 'White',
  black: 'Black',
  draw: 'Draw',
  flip: 'Flip',
  hint: 'Hint',
  undo: 'Undo',
  resign: 'Resign',
  saveGame: 'Save',
  saved: 'Saved',
  playAgain: 'Play Again',
  analyzeAction: 'Analyze',
  pause: 'Pause',
  resume: 'Resume',
  choosePromotion: 'Choose promotion piece',
  cancel: 'Cancel',
  close: 'Close',

  whiteWinsResign: 'White wins by resignation',
  blackWinsResign: 'Black wins by resignation',
  whiteWinsTime: 'White wins on time',
  blackWinsTime: 'Black wins on time',
  checkmate: 'Checkmate',
  wins: 'wins',
  drawStalemate: 'Draw by stalemate',
  drawRepetition: 'Draw by repetition',
  drawMaterial: 'Draw · insufficient material',
  drawFifty: 'Draw (50-move rule)',
  pliesPlayed: 'plies played locally',

  opponentSide: 'Match Mode',
  playWhite: 'Play White',
  playBlack: 'Play Black',
  twoPlayer: 'Two Player',
  engineVsEngine: 'Engine Match',
  customEngineConfig: 'Custom Depth, Time & Strength',
  searchDepth: 'Max Depth',
  unlimitedDepth: 'Time-capped',
  moveTime: 'Think Time',
  noTimeLimit: 'Depth-only',
  strength: 'Engine Strength',
  fullStrength: 'Full',
  bookMaxPlies: 'Book Limit',
  timeControl: 'Clock Control',
  unlimited: 'Unlimited',
  customClock: 'Custom',
  minutes: 'Minutes',
  incrementSec: 'Increment (s)',
  applyClock: 'Apply Clock',
  boardPrefs: 'Board Options',
  coordinates: 'Coords',
  evalBar: 'Eval Bar',
  autoQueen: 'Auto-Queen',
  legalHints: 'Move Dots',

  openingBook: 'Opening Book',
  bookLines: 'lines',
  scoreSheet: 'Score Sheet',
  scoreSheetEmpty: 'Make a move on the board to begin recording notation.',
  exportPgnFile: 'Download PGN',
  savedGames: 'Saved Games',
  noSavedGames: 'No saved games yet. Save any match to reload or study later.',
  load: 'Load',
  delete: 'Delete',

  multiPvLines: 'Best Lines',
  computingLines: 'Analyzing position...',
  analysisPaused: 'Analysis paused.',
  loadFenPgn: 'Load FEN or PGN',
  fenPgnPlaceholder: 'Paste FEN string or PGN moves...',
  testPositions: 'Curated Positions & Tactics',
  boardEditor: 'Position Editor',
  exitEditor: 'Done Editing',
  clearBoard: 'Clear Board',
  startPosition: 'Start Pos',
  sideToMove: 'Side to move',
  castlingRights: 'Castling',
  applyPosition: 'Analyze Position',
  eraseSquare: 'Erase',
  editorHint: 'Select a piece below, then click or tap squares on the board to place or erase.',

  evalCascadeTitle: 'Position Evaluation',
  staticEval: 'Score',
  sharpness: 'Sharpness',
  uncertainty: 'Complexity',
  dangerDamp: 'King Safety',
  threatVectorTitle: 'Tactical Factors',
  threatSubtitle: '',
  evaluatingPosition: 'Evaluating position...',

  modelStudioTitle: 'Engine Model',
  modelStudioDesc:
    'Choose between the built-in model or load the official Flagship .ly1 file from GitHub Releases directly on your device.',
  dropLy1Title: 'Drop your .ly1 model file here',
  dropLy1Sub: 'Select lingyun-model.ly1 downloaded from GitHub Releases.',
  selectLy1Btn: 'Select .ly1 File',
  genBaselineBtn: 'Generate & Load Baseline .ly1',
  exportBaselineBtn: 'Export Baseline .ly1',
  unloadModelBtn: 'Unload Model',
  activeBackendTitle: 'Active Evaluation Backend',
  nnueLoaded: 'NNUE Loaded Locally',
  pestoFallback: 'PeSTO PSQT Fallback',
  noModelDesc:
    'No external .ly1 file is loaded. Matching the native Rust Lingyun engine, evaluation falls back to Lingyun Tapered PeSTO MG/EG PSQT tables, Bishop Pair, and the 32-dimension Threat Signal Vector.',
  uciOptionsTitle: 'UCI Engine Parameters',
  hashTable: 'Hash Table',
  contemptLabel: 'Contempt (Draw Bias)',
  moveOverheadLabel: 'Move Overhead',
  useOpeningBook: 'Use Polyglot Opening Book',
  enabled: 'Enabled',
  disabled: 'Disabled',
  uciConsoleTitle: 'Local UCI Protocol Console',
  clear: 'Clear',
  send: 'Send',
  uciPlaceholder: 'Type UCI command (e.g. go depth 5)...',
  uciEmptyHint: 'Send a UCI command such as uci, eval, d, go depth 4, or bench 3.',

  buildHubTitle: 'Cross-Platform Local Packaging',
  buildHubDesc:
    'This workspace includes the cloned lingyun/ Rust repository, Polyglot opening book, Capacitor Android config, and Tauri v2 desktop sidecar manifest. Every evaluation runs locally without cloud dependencies.',
  buildPipeline: 'Build Pipeline',
  copy: 'Copy',
  copied: 'Copied',
  installLocalApp: 'Install Local App',
  installedLocally: 'Installed locally',
  offlineBanner: 'Offline mode — Local engine & cached book active',

  selectivePickerTitle: 'Choose Your Active Model (Flagship or Built-in PeSTO)',
  selectivePickerDesc:
    'Currently only the Flagship LY-Net v1 model (HM16-H1536-PW-OB8, 36.03 MiB) is published on GitHub Releases—Hugging Face hosts datasets only. Download the single Flagship .ly1 or stay on zero-download built-in PeSTO.',
  activeNow: 'Active',
  activateModel: 'Use Model',
  downloadSingle: 'Fetch Single File',
  downloading: 'Downloading',
  cancelDownload: 'Cancel',
  openReleasePage: 'Releases',
  fetchByUrlTitle: 'Fetch One Specific .ly1 by Direct URL',
  fetchByUrlDesc:
    'Paste a direct link to a single .ly1 file (GitHub Releases asset, LAN mirror, or local HTTP server) to cache only that file.',
  fetchByUrlPlaceholder:
    'https://github.com/fahzan1296/lingyun/releases/latest/download/lingyun-model.ly1',
  fetchBtn: 'Fetch .ly1',
  cachedLibraryTitle: 'Your Local Offline Model Cache',
  cachedLibraryEmpty:
    'No .ly1 files cached yet. Pick a single model above, generate the compact baseline, or drop a .ly1 file.',
  totalCacheUsed: 'Local cache',
  switchActive: 'Activate',
  removeFromCache: 'Remove',
  buildLocalBaseline: 'Build Offline Baseline',
  builtInZeroDownload: 'Zero download · Instant',

  supportHubTitle: 'Support Author & Contributors',
  supportHubDesc:
    'Lingyun is an open-source Apache-2.0 chess engine and LY-Net v1 architecture authored by Fahzan Dewantara. Support development through stars, game packs, hardware benchmarks, citations, or code contributions.',
  authorCardTitle: 'Project Author & Official Channels',
  authorRole: 'Creator & Maintainer of Lingyun / LY-Net v1',
  licenseLabel: 'License',
  copyEmail: 'Copy Email',
  emailCopied: 'Email Copied',
  supportWaysTitle: 'Ways to Support & Contribute',
  starGithubTitle: 'Star & Watch on GitHub',
  starGithubDesc:
    'Starring fahzan1296/lingyun helps other engine developers, testers, and chess players discover the project.',
  starGithubBtn: 'Open GitHub Repo',
  lichessBotTitle: 'Challenge @LingyunChess on Lichess',
  lichessBotDesc:
    'Play rated or casual test games against the live Lichess bot to help measure real-world tactical strength.',
  lichessBotBtn: 'Open Lichess Bot',
  shareLingyunTitle: 'Share with Chess & Rust Communities',
  shareLingyunDesc:
    'Copy a clean release summary ready for chess forums, Discord servers, Reddit, or X without writing from scratch.',
  copyShareTemplate: 'Copy Share Post',
  citeProjectTitle: 'Academic & Benchmark Citation',
  citeProjectDesc:
    'Use the official CITATION.cff or BibTeX entry when referencing Lingyun or LY-Net v1 in papers, blogs, or rating lists.',
  contributeDataTitle: 'Donate Local Games & Hardware Benchmarks',
  contributeDataDesc:
    'Export your locally played games as a combined PGN pack for engine testing, or run a real local benchmark to submit hardware NPS telemetry to GitHub Discussions.',
  exportGamesPackBtn: 'Export Saved Games (.pgn)',
  noGamesToExport: 'Save at least 1 game in Play tab to bundle a PGN pack.',
  runBenchReportBtn: 'Run Local Benchmark',
  benchRunning: 'Running bench 3...',
  copyBenchReportBtn: 'Copy Benchmark Report',
  issueTemplateTitle: 'Pre-Filled Issue & Feedback Templates',
  issueTemplateDesc:
    'Generate a structured Markdown bug report or feature request already filled with your active .ly1 backend, checksum, and platform details.',
  copyBugTemplate: 'Copy Bug Report',
  copyFeatureTemplate: 'Copy Feature Proposal',
  contributorGuideTitle: 'Contributors & Pull Request Standards',
  contributorGuideDesc:
    'Following lingyun/CONTRIBUTING.md: every contributor is credited in Git history, release notes, and NOTICE under Apache-2.0.',
  prChecklistTitle: 'PR Readiness Checklist',
  verifyCommandsTitle: 'Required Local Verification Commands',
  attributionNoticeTitle: 'License & Attribution Notice',
  attributionNoticeBody:
    'Licensed under Apache-2.0. Redistributions and derivative works should retain the copyright and NOTICE attribution for Fahzan Dewantara (Lingyun).',

  settingsTitle: 'Application Settings',
  settingsDesc:
    'Configure appearance, language, board behavior, local UCI engine defaults, dataset contribution privacy, and native cross-platform packaging in one structured workspace.',
  settingsSecAppearance: 'Appearance & Language',
  settingsSecEngine: 'Engine & UCI',
  settingsSecDataset: 'Database & Parquet',
  settingsSecBuild: 'Build & Install',
  themeModeLabel: 'Interface Theme',
  darkMode: 'Dark',
  lightMode: 'Light',
  languageLabel: 'Display Language',
  boardThemeLabel: 'Board Surface Palette',
  soundEffectsLabel: 'Chess Audio Cues',
  paletteWalnut: 'Walnut (Cream)',
  paletteSlate: 'Slate (Gray)',
  paletteForest: 'Forest (Green)',
  paletteStone: 'Stone (Gray)',

  termsTitle: 'Terms & Conditions',
  termsModalSubtitle: '',
  termsAcceptAllBtn: 'Accept',
  termsLocalOnlyBtn: 'Keep Local',
  termsReviewBtn: 'Read Terms & Conditions',
  termsAcceptedStatus: 'Active',
  termsPendingStatus: 'Pending',
  datasetConsentLabel: 'Database Storage',
  datasetConsentDesc: '',
  autoSaveGamesLabel: 'Auto-Save Games',
  autoSaveGamesDesc: '',
  contributorAliasLabel: 'Alias',
  contributorAliasPlaceholder: '',
  syncEndpointLabel: 'Endpoint',
  syncEndpointDesc: '',
  datasetVaultTitle: 'Database & Parquet',
  datasetQueuedCount: 'Pending Parquet',
  datasetSyncedCount: 'Uploaded to HF',
  datasetTotalCount: 'Saved in DB',
  syncNowBtn: 'Upload Now',
  syncingNow: 'Compiling & uploading...',
  exportJsonlBtn: 'Export JSONL',
  exportDatasetPgnBtn: 'Export PGN',
  clearDatasetBtn: 'Clear',
  legalTabTerms: 'Terms & Conditions',
  legalTabPrivacy: 'Privacy',
  legalTabLicense: 'Apache-2.0',

  dbAccountTitle: 'Cloud Database Account',
  dbSignedIn: 'Connected to Firestore',
  dbSignInHint: 'Sign in with Google to save matches in Firestore and enable automatic Parquet uploads.',
  dbSignInGoogleBtn: 'Sign in with Google',
  dbSignOutBtn: 'Sign Out',
  dbParquetTitle: 'Parquet Compilation & Hugging Face',
  dbParquetDesc: 'Automatically compiles pending Firestore games into Parquet when the batch threshold is reached and uploads to Fahzan1096/Lingyun-data.',
  dbThresholdLabel: 'Auto-compile batch threshold (games)',
  dbCompileNowBtn: 'Compile Parquet & Upload Now',
  dbRecentBatches: 'Recent Parquet Batches',
};

const ID: Translations = {
  navPlay: 'Main',
  navAnalyze: 'Analisis',
  navModel: 'Model',
  navSettings: 'Pengaturan',
  navSupport: 'Dukung',
  navBuild: 'Build',
  newGame: 'Gim Baru',

  whiteToMove: 'Giliran Putih',
  blackToMove: 'Giliran Hitam',
  searchingLocally: 'Menghitung lokal',
  youWhite: 'Anda (Putih)',
  youBlack: 'Anda (Hitam)',
  white: 'Putih',
  black: 'Hitam',
  draw: 'Seri',
  flip: 'Putar',
  hint: 'Saran',
  undo: 'Batal',
  resign: 'Menyerah',
  saveGame: 'Simpan',
  saved: 'Tersimpan',
  playAgain: 'Main Lagi',
  analyzeAction: 'Analisis',
  pause: 'Jeda',
  resume: 'Lanjut',
  choosePromotion: 'Pilih bidak promosi',
  cancel: 'Batal',
  close: 'Tutup',

  whiteWinsResign: 'Putih menang (lawan menyerah)',
  blackWinsResign: 'Hitam menang (lawan menyerah)',
  whiteWinsTime: 'Putih menang waktu',
  blackWinsTime: 'Hitam menang waktu',
  checkmate: 'Skakmat',
  wins: 'menang',
  drawStalemate: 'Seri karena pat (stalemate)',
  drawRepetition: 'Seri karena pengulangan posisi',
  drawMaterial: 'Seri · material tidak cukup',
  drawFifty: 'Seri (aturan 50 langkah)',
  pliesPlayed: 'langkah dimainkan lokal',

  opponentSide: 'Mode Pertandingan',
  playWhite: 'Main Putih',
  playBlack: 'Main Hitam',
  twoPlayer: '2 Pemain',
  engineVsEngine: 'Mesin vs Mesin',
  customEngineConfig: 'Depth, Waktu & Kekuatan Kustom',
  searchDepth: 'Batas Depth',
  unlimitedDepth: 'Batas waktu',
  moveTime: 'Waktu Berpikir',
  noTimeLimit: 'Hanya depth',
  strength: 'Kekuatan Mesin',
  fullStrength: 'Penuh',
  bookMaxPlies: 'Batas Buku',
  timeControl: 'Kontrol Jam',
  unlimited: 'Bebas',
  customClock: 'Kustom',
  minutes: 'Menit',
  incrementSec: 'Tambah (dtk)',
  applyClock: 'Terapkan Jam',
  boardPrefs: 'Opsi Papan',
  coordinates: 'Koordinat',
  evalBar: 'Bar Eval',
  autoQueen: 'Auto-Menteri',
  legalHints: 'Titik Langkah',

  openingBook: 'Buku Pembukaan',
  bookLines: 'jalur',
  scoreSheet: 'Notasi Langkah',
  scoreSheetEmpty: 'Jalankan bidak di papan untuk mulai mencatat notasi.',
  exportPgnFile: 'Unduh PGN',
  savedGames: 'Arsip Gim',
  noSavedGames: 'Belum ada gim tersimpan. Simpan pertandingan untuk dipelajari ulang kapan saja.',
  load: 'Muat',
  delete: 'Hapus',

  multiPvLines: 'Variasi Terbaik',
  computingLines: 'Menganalisis posisi...',
  analysisPaused: 'Analisis dijeda.',
  loadFenPgn: 'Muat FEN atau PGN',
  fenPgnPlaceholder: 'Tempel string FEN atau notasi PGN...',
  testPositions: 'Posisi Uji & Taktik Kurasi',
  boardEditor: 'Editor Posisi',
  exitEditor: 'Selesai Edit',
  clearBoard: 'Kosongkan',
  startPosition: 'Posisi Awal',
  sideToMove: 'Giliran jalan',
  castlingRights: 'Hak Rokade',
  applyPosition: 'Analisis Posisi',
  eraseSquare: 'Hapus',
  editorHint: 'Pilih bidak di bawah lalu klik/ketuk petak di papan untuk menaruh atau menghapus bidak.',

  evalCascadeTitle: 'Evaluasi Posisi',
  staticEval: 'Skor',
  sharpness: 'Ketajaman',
  uncertainty: 'Kompleksitas',
  dangerDamp: 'Keamanan Raja',
  threatVectorTitle: 'Faktor Taktis',
  threatSubtitle: '',
  evaluatingPosition: 'Mengevaluasi posisi...',

  modelStudioTitle: 'Model Mesin Catur',
  modelStudioDesc:
    'Pilih model bawaan atau muat file model Flagship .ly1 resmi dari GitHub Releases langsung di perangkat Anda.',
  dropLy1Title: 'Tarik & lepas file model .ly1 di sini',
  dropLy1Sub: 'Pilih file lingyun-model.ly1 yang diunduh dari GitHub Releases.',
  selectLy1Btn: 'Pilih File .ly1',
  genBaselineBtn: 'Buat & Muat .ly1 Dasar',
  exportBaselineBtn: 'Unduh .ly1 Dasar',
  unloadModelBtn: 'Lepas Model',
  activeBackendTitle: 'Mesin Evaluasi Aktif',
  nnueLoaded: 'NNUE Dimuat Lokal',
  pestoFallback: 'Fallback PeSTO PSQT',
  noModelDesc:
    'Belum ada file .ly1 eksternal yang dimuat. Sesuai perilaku binary Rust Lingyun, evaluasi otomatis menggunakan tabel Tapered PeSTO MG/EG, Bishop Pair, dan Vektor Ancaman 32 dimensi.',
  uciOptionsTitle: 'Parameter Mesin UCI',
  hashTable: 'Tabel Hash',
  contemptLabel: 'Contempt (Bias Seri)',
  moveOverheadLabel: 'Overhead Langkah',
  useOpeningBook: 'Gunakan Buku Pembukaan Polyglot',
  enabled: 'Aktif',
  disabled: 'Nonaktif',
  uciConsoleTitle: 'Konsol Protokol UCI Lokal',
  clear: 'Bersihkan',
  send: 'Kirim',
  uciPlaceholder: 'Ketik perintah UCI (mis. go depth 5)...',
  uciEmptyHint: 'Kirim perintah UCI seperti uci, eval, d, go depth 4, atau bench 3.',

  buildHubTitle: 'Pemaketan Lokal Lintas Platform',
  buildHubDesc:
    'Workspace ini sudah menyertakan repositori Rust lingyun/ hasil clone, buku pembukaan Polyglot, konfigurasi Android Capacitor, dan manifest sidecar Tauri v2. Semua evaluasi berjalan lokal tanpa cloud.',
  buildPipeline: 'Alur Build',
  copy: 'Salin',
  copied: 'Disalin',
  installLocalApp: 'Pasang Aplikasi Lokal',
  installedLocally: 'Terpasang lokal',
  offlineBanner: 'Mode offline — Mesin lokal & buku pembukaan aktif',

  selectivePickerTitle: 'Pilih Model Aktif (Flagship atau PeSTO Bawaan)',
  selectivePickerDesc:
    'Saat ini hanya tersedia model Flagship LY-Net v1 (HM16-H1536-PW-OB8, 36,03 MiB) di GitHub Releases—Hugging Face khusus menyimpan dataset saja. Unduh satu file Flagship dari GitHub Releases atau gunakan PeSTO bawaan tanpa unduh.',
  activeNow: 'Aktif',
  activateModel: 'Pakai Model',
  downloadSingle: 'Ambil 1 File',
  downloading: 'Mengunduh',
  cancelDownload: 'Batalkan',
  openReleasePage: 'Releases',
  fetchByUrlTitle: 'Unduh Satu File .ly1 via URL Langsung',
  fetchByUrlDesc:
    'Tempel tautan langsung ke satu file .ly1 saja (aset GitHub Releases, mirror LAN, atau server lokal) agar hanya file itu yang disimpan.',
  fetchByUrlPlaceholder:
    'https://github.com/fahzan1296/lingyun/releases/latest/download/lingyun-model.ly1',
  fetchBtn: 'Ambil .ly1',
  cachedLibraryTitle: 'Pustaka Model Offline Lokal Anda',
  cachedLibraryEmpty:
    'Belum ada file .ly1 tersimpan. Pilih satu model di atas, buat baseline offline, atau tarik file .ly1 Anda.',
  totalCacheUsed: 'Cache lokal',
  switchActive: 'Aktifkan',
  removeFromCache: 'Hapus',
  buildLocalBaseline: 'Buat Baseline Offline',
  builtInZeroDownload: 'Tanpa unduh · Instan',

  supportHubTitle: 'Dukung Author & Penyumbang',
  supportHubDesc:
    'Lingyun adalah mesin catur open-source Apache-2.0 dan arsitektur LY-Net v1 karya Fahzan Dewantara. Dukung pengembangan lewat bintang GitHub, sumbangan paket gim uji, laporan benchmark perangkat, sitasi, atau kontribusi kode.',
  authorCardTitle: 'Pembuat Proyek & Kanal Resmi',
  authorRole: 'Kreator & Maintainer Lingyun / LY-Net v1',
  licenseLabel: 'Lisensi',
  copyEmail: 'Salin Email',
  emailCopied: 'Email Disalin',
  supportWaysTitle: 'Beragam Cara Mendukung & Berkontribusi',
  starGithubTitle: 'Beri Bintang & Ikuti di GitHub',
  starGithubDesc:
    'Memberi star pada fahzan1296/lingyun membantu pengembang mesin catur, penguji, dan komunitas menemukan proyek ini.',
  starGithubBtn: 'Buka Repo GitHub',
  lichessBotTitle: 'Tantang Bot @LingyunChess di Lichess',
  lichessBotDesc:
    'Mainkan partai uji langsung melawan bot resmi di Lichess untuk membantu evaluasi kekuatan taktis di dunia nyata.',
  lichessBotBtn: 'Buka Bot Lichess',
  shareLingyunTitle: 'Bagikan ke Komunitas Catur & Rust',
  shareLingyunDesc:
    'Salin template pengenalan proyek yang rapi dan siap kirim ke forum catur, Discord, Reddit, atau media sosial.',
  copyShareTemplate: 'Salin Teks Promosi',
  citeProjectTitle: 'Sitasi Akademik & Rating List',
  citeProjectDesc:
    'Gunakan entri resmi CITATION.cff atau BibTeX saat mengutip Lingyun atau LY-Net v1 di makalah, blog, atau daftar rating.',
  contributeDataTitle: 'Sumbang Paket Gim & Laporan Benchmark',
  contributeDataDesc:
    'Ekspor semua gim lokal tersimpan menjadi satu file PGN gabungan untuk bahan uji, atau jalankan benchmark lokal asli lalu salin laporan NPS perangkat ke GitHub Discussions.',
  exportGamesPackBtn: 'Ekspor Paket Gim (.pgn)',
  noGamesToExport: 'Simpan minimal 1 gim di tab Main untuk membuat paket PGN.',
  runBenchReportBtn: 'Jalankan Benchmark Lokal',
  benchRunning: 'Menjalankan bench 3...',
  copyBenchReportBtn: 'Salin Laporan Benchmark',
  issueTemplateTitle: 'Generator Laporan Bug & Usulan Fitur',
  issueTemplateDesc:
    'Salin template Markdown terstruktur yang otomatis memuat info backend .ly1 aktif, checksum, dan perangkat Anda.',
  copyBugTemplate: 'Salin Laporan Bug',
  copyFeatureTemplate: 'Salin Usulan Fitur',
  contributorGuideTitle: 'Panduan Penyumbang & Standar Pull Request',
  contributorGuideDesc:
    'Mengacu pada lingyun/CONTRIBUTING.md: setiap penyumbang kode, dokumentasi, maupun pengujian dicatat dalam riwayat Git, catatan rilis, dan NOTICE di bawah lisensi Apache-2.0.',
  prChecklistTitle: 'Daftar Periksa Kesiapan PR',
  verifyCommandsTitle: 'Perintah Verifikasi Lokal Wajib',
  attributionNoticeTitle: 'Lisensi & Atribusi NOTICE',
  attributionNoticeBody:
    'Berlisensi Apache-2.0. Distribusi ulang maupun karya turunan wajib mempertahankan pemberitahuan hak cipta dan atribusi NOTICE untuk Fahzan Dewantara (Lingyun).',

  settingsTitle: 'Pengaturan Aplikasi',
  settingsDesc:
    'Atur tampilan, bahasa, perilaku papan, parameter default mesin UCI lokal, privasi kontribusi dataset gim, serta pemaketan lintas platform di satu tempat yang terstruktur.',
  settingsSecAppearance: 'Tampilan & Bahasa',
  settingsSecEngine: 'Mesin & UCI',
  settingsSecDataset: 'Database & Parquet',
  settingsSecBuild: 'Build & Pasang',
  themeModeLabel: 'Tema Antarmuka',
  darkMode: 'Gelap',
  lightMode: 'Terang',
  languageLabel: 'Bahasa Tampilan',
  boardThemeLabel: 'Palet Permukaan Papan',
  soundEffectsLabel: 'Efek Suara Catur',
  paletteWalnut: 'Walnut (Krem)',
  paletteSlate: 'Slate (Abu)',
  paletteForest: 'Hutan (Hijau)',
  paletteStone: 'Batu (Abu-abu)',

  termsTitle: 'Syarat & Ketentuan',
  termsModalSubtitle: '',
  termsAcceptAllBtn: 'Setujui',
  termsLocalOnlyBtn: 'Lokal Saja',
  termsReviewBtn: 'Baca Syarat & Ketentuan',
  termsAcceptedStatus: 'Aktif',
  termsPendingStatus: 'Menunggu',
  datasetConsentLabel: 'Penyimpanan Database',
  datasetConsentDesc: '',
  autoSaveGamesLabel: 'Simpan Otomatis',
  autoSaveGamesDesc: '',
  contributorAliasLabel: 'Alias',
  contributorAliasPlaceholder: '',
  syncEndpointLabel: 'Endpoint',
  syncEndpointDesc: '',
  datasetVaultTitle: 'Database & Parquet',
  datasetQueuedCount: 'Antrean Parquet',
  datasetSyncedCount: 'Terunggah ke HF',
  datasetTotalCount: 'Tersimpan di DB',
  syncNowBtn: 'Unggah Sekarang',
  syncingNow: 'Mengompilasi & mengunggah...',
  exportJsonlBtn: 'Ekspor JSONL',
  exportDatasetPgnBtn: 'Ekspor PGN',
  clearDatasetBtn: 'Bersihkan',
  legalTabTerms: 'Syarat & Ketentuan',
  legalTabPrivacy: 'Privasi',
  legalTabLicense: 'Lisensi Apache-2.0',

  dbAccountTitle: 'Akun Database Cloud',
  dbSignedIn: 'Terhubung ke Firestore',
  dbSignInHint: 'Masuk dengan Google untuk menyimpan gim ke Firestore dan mengaktifkan kompilasi Parquet otomatis.',
  dbSignInGoogleBtn: 'Masuk dengan Google',
  dbSignOutBtn: 'Keluar',
  dbParquetTitle: 'Kompilasi Parquet & Hugging Face',
  dbParquetDesc: 'Mengompilasi gim di Firestore ke format Parquet secara otomatis saat mencapai batas jumlah tertentu lalu mengunggahnya ke Fahzan1096/Lingyun-data.',
  dbThresholdLabel: 'Batas otomatis kompilasi batch (jumlah gim)',
  dbCompileNowBtn: 'Kompilasi Parquet & Upload Sekarang',
  dbRecentBatches: 'Batch Parquet Terbaru',
};

const ZH: Translations = {
  navPlay: '对弈',
  navAnalyze: '分析',
  navModel: '模型',
  navSettings: '设置',
  navSupport: '支持',
  navBuild: '打包',
  newGame: '新对局',

  whiteToMove: '白方行棋',
  blackToMove: '黑方行棋',
  searchingLocally: '本地计算中',
  youWhite: '你（白方）',
  youBlack: '你（黑方）',
  white: '白方',
  black: '黑方',
  draw: '和棋',
  flip: '翻转',
  hint: '提示',
  undo: '悔棋',
  resign: '认输',
  saveGame: '保存',
  saved: '已保存',
  playAgain: '再来一局',
  analyzeAction: '复盘分析',
  pause: '暂停',
  resume: '继续',
  choosePromotion: '选择升变棋子',
  cancel: '取消',
  close: '关闭',

  whiteWinsResign: '白方胜（黑方认输）',
  blackWinsResign: '黑方胜（白方认输）',
  whiteWinsTime: '白方超时胜',
  blackWinsTime: '黑方超时胜',
  checkmate: '将杀',
  wins: '获胜',
  drawStalemate: '逼和',
  drawRepetition: '三次重复局面和棋',
  drawMaterial: '子力不足和棋',
  drawFifty: '五十回合规则和棋',
  pliesPlayed: '步本地对弈',

  opponentSide: '对局模式',
  playWhite: '执白对弈',
  playBlack: '执黑对弈',
  twoPlayer: '双人本地',
  engineVsEngine: '引擎自战',
  customEngineConfig: '自定义深度、时间与棋力',
  searchDepth: '最大深度',
  unlimitedDepth: '仅限时',
  moveTime: '思考时间',
  noTimeLimit: '仅限深度',
  strength: '引擎强度',
  fullStrength: '全强',
  bookMaxPlies: '开局库步限',
  timeControl: '棋钟设置',
  unlimited: '不限时',
  customClock: '自定义',
  minutes: '分钟',
  incrementSec: '每步加秒',
  applyClock: '应用棋钟',
  boardPrefs: '棋盘选项',
  coordinates: '坐标',
  evalBar: '局势条',
  autoQueen: '自动变后',
  legalHints: '落点提示',

  openingBook: '开局库',
  bookLines: '着法',
  scoreSheet: '着法记录',
  scoreSheetEmpty: '在棋盘上走子即可开始记录着法。',
  exportPgnFile: '下载 PGN',
  savedGames: '对局存档',
  noSavedGames: '暂无存档。保存对局后可随时复盘。',
  load: '加载',
  delete: '删除',

  multiPvLines: '推荐着法',
  computingLines: '正在分析局面...',
  analysisPaused: '分析已暂停。',
  loadFenPgn: '导入 FEN 或 PGN',
  fenPgnPlaceholder: '粘贴 FEN 局面或 PGN 棋谱...',
  testPositions: '经典测试局面与战术题',
  boardEditor: '局面摆子',
  exitEditor: '完成摆子',
  clearBoard: '清空棋盘',
  startPosition: '初始局面',
  sideToMove: '先手方',
  castlingRights: '王车易位权',
  applyPosition: '分析此局面',
  eraseSquare: '擦除',
  editorHint: '选择下方棋子后，点击棋盘格放置或清除棋子。',

  evalCascadeTitle: '局面评估',
  staticEval: '评分',
  sharpness: '局面尖锐度',
  uncertainty: '复杂度',
  dangerDamp: '王安全度',
  threatVectorTitle: '战术要素',
  threatSubtitle: '',
  evaluatingPosition: '正在评估局面...',

  modelStudioTitle: '引擎模型',
  modelStudioDesc: '选择内置模型，或加载从 GitHub Releases 下载的官方旗舰 .ly1 模型文件。',
  dropLy1Title: '拖放 .ly1 模型文件到此处',
  dropLy1Sub: '选择从 GitHub Releases 下载的 lingyun-model.ly1 文件。',
  selectLy1Btn: '选择 .ly1 文件',
  genBaselineBtn: '生成并加载基准 .ly1',
  exportBaselineBtn: '导出基准 .ly1',
  unloadModelBtn: '卸载模型',
  activeBackendTitle: '当前评估后端',
  nnueLoaded: '本地 NNUE 已加载',
  pestoFallback: 'PeSTO PSQT 回退模式',
  noModelDesc:
    '当前未加载外部 .ly1 模型。与 Rust 原生引擎一致，系统自动回退至 PeSTO 子力位置表、双象奖励及 32 维威胁向量评估。',
  uciOptionsTitle: 'UCI 引擎参数',
  hashTable: '置换表大小',
  contemptLabel: '厌和因子',
  moveOverheadLabel: '走子开销',
  useOpeningBook: '启用 Polyglot 开局库',
  enabled: '已开启',
  disabled: '已关闭',
  uciConsoleTitle: '本地 UCI 协议控制台',
  clear: '清空',
  send: '发送',
  uciPlaceholder: '输入 UCI 指令（例如 go depth 5）...',
  uciEmptyHint: '可发送 uci、eval、d、go depth 4 或 bench 3 等指令。',

  buildHubTitle: '跨平台本地打包中心',
  buildHubDesc:
    '工作区已包含克隆的 lingyun/ Rust 源码、Polyglot 开局库、Android Capacitor 配置以及 Tauri v2 桌面端配置，全程本地运行。',
  buildPipeline: '构建流程',
  copy: '复制',
  copied: '已复制',
  installLocalApp: '安装本地应用',
  installedLocally: '已本地安装',
  offlineBanner: '离线模式 — 本地引擎与开局库运行中',

  selectivePickerTitle: '选择当前评估模型（旗舰模型或内置 PeSTO）',
  selectivePickerDesc:
    '当前官方仅在 GitHub Releases 发布旗舰模型 LY-Net v1 (HM16-H1536-PW-OB8, 36.03 MiB)，Hugging Face 仅用于托管数据集。可按需加载旗舰 .ly1 或直接使用零下载内置 PeSTO。',
  activeNow: '当前使用',
  activateModel: '启用模型',
  downloadSingle: '仅下载此文件',
  downloading: '下载中',
  cancelDownload: '取消',
  openReleasePage: 'Releases',
  fetchByUrlTitle: '通过直链按需获取单个 .ly1',
  fetchByUrlDesc:
    '粘贴单个 .ly1 权重文件的直链（GitHub Releases、局域网镜像或本地服务），仅缓存该单个文件。',
  fetchByUrlPlaceholder:
    'https://github.com/fahzan1296/lingyun/releases/latest/download/lingyun-model.ly1',
  fetchBtn: '获取 .ly1',
  cachedLibraryTitle: '本地离线模型库',
  cachedLibraryEmpty:
    '尚未缓存任何 .ly1 文件。请在上方单选一个模型、生成离线基准模型或拖入本地文件。',
  totalCacheUsed: '本地缓存',
  switchActive: '切换启用',
  removeFromCache: '删除',
  buildLocalBaseline: '生成离线基准',
  builtInZeroDownload: '零下载 · 即开即用',

  supportHubTitle: '支持作者与贡献者社区',
  supportHubDesc:
    'Lingyun 是由 Fahzan Dewantara 开发的 Apache-2.0 开源国际象棋引擎与 LY-Net v1 架构。欢迎通过点星、捐赠对局测试包、提交硬件基准测试、学术引用或代码贡献支持项目。',
  authorCardTitle: '项目作者与官方渠道',
  authorRole: 'Lingyun / LY-Net v1 作者与维护者',
  licenseLabel: '开源协议',
  copyEmail: '复制邮箱',
  emailCopied: '已复制邮箱',
  supportWaysTitle: '多种支持与参与方式',
  starGithubTitle: '在 GitHub 点星关注',
  starGithubDesc: '为 fahzan1296/lingyun 点亮 Star，帮助更多引擎开发者与棋手发现本项目。',
  starGithubBtn: '打开 GitHub 仓库',
  lichessBotTitle: '在 Lichess 挑战 @LingyunChess',
  lichessBotDesc: '与官方 Lichess 机器人进行实战对局，帮助验证真实对局棋力。',
  lichessBotBtn: '访问 Lichess 机器人',
  shareLingyunTitle: '分享至棋类与 Rust 社区',
  shareLingyunDesc: '一键复制整洁的项目推荐文案，方便分享至论坛、Discord、Reddit 或社交平台。',
  copyShareTemplate: '复制分享文案',
  citeProjectTitle: '学术与评测引用',
  citeProjectDesc: '在论文、博客或引擎等级分榜单中引用 Lingyun 或 LY-Net v1 时，可直接复制标准 BibTeX 或 CFF。',
  contributeDataTitle: '贡献对局棋谱与硬件基准报告',
  contributeDataDesc:
    '将本地保存的对局打包导出为统一 PGN 供测试使用，或运行本地真实 benchmark 并复制硬件 NPS 报告提交至 GitHub Discussions。',
  exportGamesPackBtn: '导出对局包 (.pgn)',
  noGamesToExport: '请先在对弈页保存至少 1 盘对局以生成 PGN 包。',
  runBenchReportBtn: '运行本地基准测试',
  benchRunning: '正在运行 bench 3...',
  copyBenchReportBtn: '复制基准报告',
  issueTemplateTitle: '预填 Issue 与反馈模板',
  issueTemplateDesc: '一键生成包含当前 .ly1 模型、校验和及设备信息的 Markdown 缺陷或建议模板。',
  copyBugTemplate: '复制缺陷报告模板',
  copyFeatureTemplate: '复制功能建议模板',
  contributorGuideTitle: '贡献者指南与 PR 规范',
  contributorGuideDesc:
    '遵循 lingyun/CONTRIBUTING.md：所有代码、文档及测试贡献者均将在 Git 历史、发布日志与 Apache-2.0 NOTICE 中署名。',
  prChecklistTitle: 'Pull Request 提交前检查',
  verifyCommandsTitle: '本地必检验证命令',
  attributionNoticeTitle: '协议与署名声明 (NOTICE)',
  attributionNoticeBody:
    '本项目采用 Apache-2.0 协议。再分发或衍生作品请保留 Fahzan Dewantara (Lingyun) 的版权与 NOTICE 署名声明。',

  settingsTitle: '应用设置',
  settingsDesc: '在此统一管理界面外观、语言、棋盘选项、本地 UCI 引擎默认参数、对局数据集隐私与跨平台打包配置。',
  settingsSecAppearance: '外观与语言',
  settingsSecEngine: '引擎与 UCI',
  settingsSecDataset: '数据库与 Parquet',
  settingsSecBuild: '打包与安装',
  themeModeLabel: '界面主题',
  darkMode: '深色',
  lightMode: '浅色',
  languageLabel: '界面语言',
  boardThemeLabel: '棋盘材质配色',
  soundEffectsLabel: '走子音效',
  paletteWalnut: '胡桃木 (奶油色)',
  paletteSlate: '石板 (灰色)',
  paletteForest: '森林 (绿色)',
  paletteStone: '石头 (灰色)',

  termsTitle: '使用条款',
  termsModalSubtitle: '',
  termsAcceptAllBtn: '同意',
  termsLocalOnlyBtn: '仅本地',
  termsReviewBtn: '阅读使用条款',
  termsAcceptedStatus: '已生效',
  termsPendingStatus: '待确认',
  datasetConsentLabel: '数据库存储',
  datasetConsentDesc: '',
  autoSaveGamesLabel: '自动保存',
  autoSaveGamesDesc: '',
  contributorAliasLabel: '署名',
  contributorAliasPlaceholder: '',
  syncEndpointLabel: '端点',
  syncEndpointDesc: '',
  datasetVaultTitle: '数据库与 Parquet',
  datasetQueuedCount: '待编译',
  datasetSyncedCount: '已上传至 HF',
  datasetTotalCount: '已存数据库',
  syncNowBtn: '立即上传',
  syncingNow: '编译与上传中...',
  exportJsonlBtn: '导出 JSONL',
  exportDatasetPgnBtn: '导出 PGN',
  clearDatasetBtn: '清空',
  legalTabTerms: '使用条款',
  legalTabPrivacy: '隐私说明',
  legalTabLicense: 'Apache-2.0 协议',

  dbAccountTitle: '云端数据库账户',
  dbSignedIn: '已连接 Firestore',
  dbSignInHint: '使用 Google 登录以将对局保存至 Firestore，并启用自动 Parquet 编译上传。',
  dbSignInGoogleBtn: '使用 Google 登录',
  dbSignOutBtn: '退出登录',
  dbParquetTitle: 'Parquet 编译与 Hugging Face 上传',
  dbParquetDesc: '当 Firestore 待导出对局达到设定数量时，自动编译为 Parquet 并上传至 Fahzan1096/Lingyun-data。',
  dbThresholdLabel: '自动编译批次阈值（局数）',
  dbCompileNowBtn: '立即编译 Parquet 并上传',
  dbRecentBatches: '最近上传的 Parquet 批次',
};

const JA: Translations = {
  navPlay: '対局',
  navAnalyze: '解析',
  navModel: 'モデル',
  navSettings: '設定',
  navSupport: '支援',
  navBuild: 'ビルド',
  newGame: '新規対局',

  whiteToMove: '白の手番',
  blackToMove: '黒の手番',
  searchingLocally: 'ローカル探索中',
  youWhite: 'あなた（白）',
  youBlack: 'あなた（黒）',
  white: '白',
  black: '黒',
  draw: '引分',
  flip: '反転',
  hint: 'ヒント',
  undo: '待った',
  resign: '投了',
  saveGame: '保存',
  saved: '保存済',
  playAgain: '再対局',
  analyzeAction: '解析へ',
  pause: '一時停止',
  resume: '再開',
  choosePromotion: '昇格する駒を選択',
  cancel: 'キャンセル',
  close: '閉じる',

  whiteWinsResign: '白の勝ち（投了）',
  blackWinsResign: '黒の勝ち（投了）',
  whiteWinsTime: '白の時間切れ勝ち',
  blackWinsTime: '黒の時間切れ勝ち',
  checkmate: 'チェックメイト',
  wins: 'の勝ち',
  drawStalemate: 'ステイルメイト（引分）',
  drawRepetition: '千日手（引分）',
  drawMaterial: '駒不足による引分',
  drawFifty: '50手ルールによる引分',
  pliesPlayed: '手をローカルで対局',

  opponentSide: '対局モード',
  playWhite: '白で対局',
  playBlack: '黒で対局',
  twoPlayer: '2人対戦',
  engineVsEngine: 'エンジン同士',
  customEngineConfig: 'カスタム深さ・思考時間・強さ',
  searchDepth: '最大探索深さ',
  unlimitedDepth: '時間優先',
  moveTime: '思考時間',
  noTimeLimit: '深さ優先',
  strength: 'エンジン強度',
  fullStrength: '最大',
  bookMaxPlies: '定跡手数',
  timeControl: '持ち時間',
  unlimited: '無制限',
  customClock: 'カスタム',
  minutes: '分',
  incrementSec: '加算(秒)',
  applyClock: '時間を適用',
  boardPrefs: '盤面設定',
  coordinates: '座標',
  evalBar: '評価バー',
  autoQueen: '自動クイーン',
  legalHints: '合法手表示',

  openingBook: '定跡書',
  bookLines: '候補',
  scoreSheet: '棋譜',
  scoreSheetEmpty: '盤上の駒を動かすと棋譜が記録されます。',
  exportPgnFile: 'PGN保存',
  savedGames: '保存棋譜',
  noSavedGames: '保存された棋譜はまだありません。',
  load: '読込',
  delete: '削除',

  multiPvLines: '読み筋',
  computingLines: '局面を解析中...',
  analysisPaused: '解析を一時停止中。',
  loadFenPgn: 'FEN / PGN 読込',
  fenPgnPlaceholder: 'FEN 文字列または PGN 棋譜を貼り付け...',
  testPositions: 'テスト局面・タクティクス集',
  boardEditor: '局面編集',
  exitEditor: '編集完了',
  clearBoard: '盤面クリア',
  startPosition: '初期配置',
  sideToMove: '手番',
  castlingRights: 'キャスリング',
  applyPosition: 'この局面を解析',
  eraseSquare: '消去',
  editorHint: '下の駒を選んで盤面のマスをクリックすると配置・消去できます。',

  evalCascadeTitle: '局面評価',
  staticEval: '評価値',
  sharpness: '鋭さ',
  uncertainty: '複雑度',
  dangerDamp: '玉の安全度',
  threatVectorTitle: '戦術要素',
  threatSubtitle: '',
  evaluatingPosition: '局面を評価中...',

  modelStudioTitle: 'エンジンモデル',
  modelStudioDesc: '内蔵モデルまたは GitHub Releases の公式フラッグシップ .ly1 ファイルを選択できます。',
  dropLy1Title: '.ly1 モデルファイルをここにドロップ',
  dropLy1Sub: 'GitHub Releases から取得した lingyun-model.ly1 を選択してください。',
  selectLy1Btn: '.ly1 を選択',
  genBaselineBtn: '基準 .ly1 を生成・読込',
  exportBaselineBtn: '基準 .ly1 を出力',
  unloadModelBtn: 'モデル解除',
  activeBackendTitle: '現在の評価バックエンド',
  nnueLoaded: 'NNUE ローカル読込済',
  pestoFallback: 'PeSTO PSQT フォールバック',
  noModelDesc:
    '外部 .ly1 ファイルは未読込です。Rust版 Lingyun と同じく Tapered PeSTO PSQT、ビショップペア、32次元脅威ベクトルで評価します。',
  uciOptionsTitle: 'UCI エンジン設定',
  hashTable: 'ハッシュサイズ',
  contemptLabel: '引き分け回避 (Contempt)',
  moveOverheadLabel: '着手オーバーヘッド',
  useOpeningBook: 'Polyglot 定跡書を使用',
  enabled: '有効',
  disabled: '無効',
  uciConsoleTitle: 'ローカル UCI コンソール',
  clear: 'クリア',
  send: '送信',
  uciPlaceholder: 'UCI コマンドを入力 (例: go depth 5)...',
  uciEmptyHint: 'uci, eval, d, go depth 4, bench 3 などを実行できます。',

  buildHubTitle: 'クロスプラットフォーム・ローカルパッケージ',
  buildHubDesc:
    'クローン済みの lingyun/ Rust リポジトリ、定跡書、Capacitor Android 設定、Tauri v2 デスクトップ設定を同梱しています。すべてローカル動作します。',
  buildPipeline: 'ビルド手順',
  copy: 'コピー',
  copied: 'コピー済',
  installLocalApp: 'ローカルアプリとして導入',
  installedLocally: '導入済み',
  offlineBanner: 'オフラインモード — ローカルエンジンと定跡書が稼働中',

  selectivePickerTitle: '使用する評価モデルを選択（フラッグシップまたは内蔵 PeSTO）',
  selectivePickerDesc:
    '現在、公式モデルは GitHub Releases のフラッグシップ LY-Net v1 (HM16-H1536-PW-OB8, 36.03 MiB) のみ公開されています（Hugging Face はデータセット専用）。必要に応じて単体読込、またはダウンロード不要の内蔵 PeSTO を利用できます。',
  activeNow: '使用中',
  activateModel: 'モデル切替',
  downloadSingle: '単体取得',
  downloading: '取得中',
  cancelDownload: '中止',
  openReleasePage: 'Releases',
  fetchByUrlTitle: '直リンクで特定の .ly1 を1つ取得',
  fetchByUrlDesc:
    '単体の .ly1 ファイル URL（GitHub Releases、LANミラー、ローカルサーバー）を入力して、そのファイルだけを保存します。',
  fetchByUrlPlaceholder:
    'https://github.com/fahzan1296/lingyun/releases/latest/download/lingyun-model.ly1',
  fetchBtn: '.ly1 取得',
  cachedLibraryTitle: 'ローカル保存済みモデル一覧',
  cachedLibraryEmpty:
    'まだ .ly1 が保存されていません。上から1つ選ぶか、基準モデルを生成、またはファイルをドロップしてください。',
  totalCacheUsed: 'ローカル容量',
  switchActive: '有効化',
  removeFromCache: '削除',
  buildLocalBaseline: '基準モデル生成',
  builtInZeroDownload: 'ダウンロード不要・即時利用',

  supportHubTitle: '作者支援・コントリビューター',
  supportHubDesc:
    'Lingyun は Fahzan Dewantara 氏による Apache-2.0 オープンソース・チェスエンジンおよび LY-Net v1 です。GitHub スター、対局データ提供、ベンチマーク報告、引用、コード貢献で開発を支援できます。',
  authorCardTitle: '作者・公式リンク',
  authorRole: 'Lingyun / LY-Net v1 作者・メンテナー',
  licenseLabel: 'ライセンス',
  copyEmail: 'メールをコピー',
  emailCopied: 'コピー済',
  supportWaysTitle: '開発を支援・参加する方法',
  starGithubTitle: 'GitHub でスター・フォロー',
  starGithubDesc:
    'fahzan1296/lingyun にスターを付けることで、他の開発者やチェスプレイヤーにプロジェクトが届きやすくなります。',
  starGithubBtn: 'GitHub を開く',
  lichessBotTitle: 'Lichess で @LingyunChess に挑戦',
  lichessBotDesc: '公式 Lichess ボットと対局して実戦での戦術精度の検証に協力できます。',
  lichessBotBtn: 'Lichess ボットを開く',
  shareLingyunTitle: 'チェス・Rust コミュニティで共有',
  shareLingyunDesc: 'フォーラム、Discord、Reddit、SNS 向けの簡潔な紹介文をワンクリックでコピーできます。',
  copyShareTemplate: '紹介文をコピー',
  citeProjectTitle: '学術引用・ベンチマーク表記',
  citeProjectDesc:
    '論文、記事、レーティングリストで Lingyun や LY-Net v1 を参照する際は公式の BibTeX / CFF をご利用ください。',
  contributeDataTitle: '棋譜パック・ハードウェアベンチマーク提供',
  contributeDataDesc:
    '保存済みのローカル対局を1つの PGN にまとめて出力したり、実機でベンチマークを実行して NPS レポートを GitHub Discussions へ共有できます。',
  exportGamesPackBtn: '保存棋譜を出力 (.pgn)',
  noGamesToExport: 'PGN パックを作成するには対局タブで1局以上保存してください。',
  runBenchReportBtn: 'ローカルベンチ実行',
  benchRunning: 'bench 3 実行中...',
  copyBenchReportBtn: 'ベンチ結果をコピー',
  issueTemplateTitle: 'バグ報告・機能提案テンプレート',
  issueTemplateDesc:
    '使用中の .ly1 モデル、チェックサム、環境情報があらかじめ記入された Markdown テンプレートをコピーします。',
  copyBugTemplate: 'バグ報告をコピー',
  copyFeatureTemplate: '機能提案をコピー',
  contributorGuideTitle: 'コントリビューター向け PR 規約',
  contributorGuideDesc:
    'lingyun/CONTRIBUTING.md に準拠：コード・ドキュメント・検証への貢献は Git 履歴、リリースノート、NOTICE に記録されます。',
  prChecklistTitle: 'PR 提出前チェックリスト',
  verifyCommandsTitle: '必須ローカル検証コマンド',
  attributionNoticeTitle: 'ライセンスおよび NOTICE 表記',
  attributionNoticeBody:
    'Apache-2.0 ライセンスの下で公開されています。再配布や派生作品では Fahzan Dewantara (Lingyun) の著作権および NOTICE を保持してください。',

  settingsTitle: 'アプリケーション設定',
  settingsDesc: '外観、言語、盤面挙動、ローカル UCI エンジン設定、対局データセットのプライバシー管理、およびビルド手順を整理して管理します。',
  settingsSecAppearance: '外観と言語',
  settingsSecEngine: 'エンジン・UCI',
  settingsSecDataset: 'データベース・Parquet',
  settingsSecBuild: 'ビルド・導入',
  themeModeLabel: '表示テーマ',
  darkMode: 'ダーク',
  lightMode: 'ライト',
  languageLabel: '表示言語',
  boardThemeLabel: '盤面カラーテーマ',
  soundEffectsLabel: '効果音',
  paletteWalnut: 'ウォルナット (クリーム)',
  paletteSlate: 'スレート (グレー)',
  paletteForest: 'フォレスト (緑)',
  paletteStone: 'ストーン (グレー)',

  termsTitle: '利用規約',
  termsModalSubtitle: '',
  termsAcceptAllBtn: '同意する',
  termsLocalOnlyBtn: 'ローカルのみ',
  termsReviewBtn: '利用規約を読む',
  termsAcceptedStatus: '有効',
  termsPendingStatus: '保留',
  datasetConsentLabel: 'データベース保存',
  datasetConsentDesc: '',
  autoSaveGamesLabel: '自動保存',
  autoSaveGamesDesc: '',
  contributorAliasLabel: '表示名',
  contributorAliasPlaceholder: '',
  syncEndpointLabel: 'エンドポイント',
  syncEndpointDesc: '',
  datasetVaultTitle: 'データベース・Parquet',
  datasetQueuedCount: 'コンパイル待ち',
  datasetSyncedCount: 'HF 送信済',
  datasetTotalCount: 'DB 保存済',
  syncNowBtn: '今すぐ送信',
  syncingNow: 'Parquet 変換・送信中...',
  exportJsonlBtn: 'JSONL 出力',
  exportDatasetPgnBtn: 'PGN 出力',
  clearDatasetBtn: '消去',
  legalTabTerms: '利用規約',
  legalTabPrivacy: 'プライバシー',
  legalTabLicense: 'Apache-2.0',

  dbAccountTitle: 'クラウドデータベースアカウント',
  dbSignedIn: 'Firestore に接続済み',
  dbSignInHint: 'Google でログインすると対局が Firestore に保存され、一定数ごとに Parquet へ自動変換・アップロードされます。',
  dbSignInGoogleBtn: 'Google でログイン',
  dbSignOutBtn: 'ログアウト',
  dbParquetTitle: 'Parquet 変換・Hugging Face 送信',
  dbParquetDesc: 'Firestore の未出力対局が指定数に達すると自動で Parquet に変換し、Fahzan1096/Lingyun-data へアップロードします。',
  dbThresholdLabel: '自動変換バッチしきい値（対局数）',
  dbCompileNowBtn: '今すぐ Parquet 変換してアップロード',
  dbRecentBatches: '最近の Parquet バッチ',
};

export const TRANSLATIONS: Record<LangCode, Translations> = {
  en: EN,
  id: ID,
  zh: ZH,
  ja: JA,
};
