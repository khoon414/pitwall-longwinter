const STORAGE_KEY = "winterPitwall.setups.v1";
const CURRENT_KEY = "winterPitwall.current.v1";
const CALENDAR_STORAGE_KEY = "winterPitwall.f1Calendar.2026.v1";
const BUDGET_BUILDER_STORAGE_KEY = "winterPitwall.budgetBuilder.v1";
const TEAM_HISTORY_STORAGE_KEY = "winterPitwall.teamHistory.v1";
const F1_CALENDAR = Array.isArray(window.F1_2026_CALENDAR) ? window.F1_2026_CALENDAR : [];
const FANTASY_POINTS_HISTORY = window.FANTASY_POINTS_HISTORY || { rounds: [], drivers: {}, constructors: {} };
const FANTASY_PRICE_HISTORY = window.FANTASY_PRICE_HISTORY || { races: {} };
const budgetModel = window.PitwallBudgetModel || {};

const budgetBuilderConstructorAliases = {
  RED: "RED",
  RBR: "RED",
  VRB: "VRB",
  RB: "VRB",
  HAA: "HAA",
  HAAS: "HAA",
  AST: "AST",
  AMR: "AST",
  MER: "MER",
  FER: "FER",
  MCL: "MCL",
  ALP: "ALP",
  AUD: "AUD",
  WIL: "WIL",
  CAD: "CAD",
};

const fantasyRulesMemo = {
  source: "https://fantasy.formula1.com/en/game-rules",
  roster: { drivers: 5, constructors: 2 },
  captain: "2X applies to one selected driver and can be moved before the team lock deadline without using a transfer.",
  transfers: "Driver and constructor asset changes consume free transfers. This local app counts each newly selected asset that was not in the previous roster as one transfer.",
  budget: "Cost cap is treated as selected asset total plus remaining cost cap for the saved team.",
  chips: "Chip usage is tracked per fantasy team. Each chip can be used once per season, and only one chip should be active for a team in a race weekend.",
  note: "Official F1 Fantasy pages are JavaScript-rendered; keep this memo aligned with the live rules when the official rules page text is available.",
};

const driverImageByShort = {
  RUS: "2026mercedesgeorus01front.avif",
  ANT: "2026mercedesandant01front.avif",
  HAM: "2026ferrarilewham01front.avif",
  LEC: "2026ferrarichalec01front.avif",
  NOR: "2026mclarenlannor01front.avif",
  PIA: "2026mclarenoscpia01front.avif",
  VER: "2026redbullracingmaxver01front.avif",
  HAD: "2026redbullracingisahad01front.avif",
  GAS: "2026alpinepiegas01front.avif",
  COL: "2026alpinefracol01front.avif",
  LAW: "2026racingbullslialaw01front.avif",
  LIN: "2026racingbullsarvlin01front.avif",
  OCO: "2026haasf1teamestoco01front.avif",
  BEA: "2026haasf1teamolibea01front.avif",
  SAI: "2026williamscarsai01front.avif",
  ALB: "2026williamsalealb01front.avif",
  HUL: "2026audinichul01front.avif",
  BOR: "2026audigabbor01front.avif",
  ALO: "2026astonmartinferalo01front.avif",
  STR: "2026astonmartinlanstr01front.avif",
  PER: "2026cadillacserper01front.avif",
  BOT: "2026cadillacvalbot01front.avif",
};

const constructorImageByShort = {
  MER: "2026mercedescarright.avif",
  FER: "2026ferraricarright.avif",
  MCL: "2026mclarencarright.avif",
  RED: "2026redbullracingcarright.avif",
  ALP: "2026alpinecarright.avif",
  VRB: "2026racingbullscarright.avif",
  HAA: "2026haasf1teamcarright.avif",
  WIL: "2026williamscarright.avif",
  AUD: "2026audicarright.avif",
  AST: "2026astonmartincarright.avif",
  CAD: "2026cadillaccarright.avif",
};

const previousRaceFantasyBaselines = {
  t1: { drivers: ["ANT", "BOR", "HAD", "LIN", "HUL"], constructors: ["MER", "FER"], freeTransferAllowance: 2 },
  t2: { drivers: ["HAM", "BOR", "GAS", "LIN", "HUL"], constructors: ["MER", "FER"], freeTransferAllowance: 3 },
  t3: { drivers: ["ANT", "NOR", "LIN", "HUL", "BOR"], constructors: ["MER", "AUD"], freeTransferAllowance: 2 },
};

const fantasyChipOrder = ["LL", "WC", "FF", "AP", "NN", "3X"];

const fantasyChipDefinitions = {
  AP: {
    code: "AP",
    label: "AP",
    name: "Autopilot",
    category: "score_boost",
    unlockCondition: "available_from_start",
    description: "주말 종료 후 팀 안에서 가장 높은 점수를 낸 드라이버에게 2X 효과를 자동 적용하는 칩.",
    strategicUse: "2X 후보가 둘 이상이고 확신이 낮은 주말, 스프린트나 변수가 큰 레이스에 적합.",
    riskNotes: "2X 선택 실수만 줄여주며 팀 전체가 부진한 상황까지 보호하지는 않음.",
  },
  "3X": {
    code: "3X",
    label: "X3",
    name: "3X Boost",
    category: "score_boost",
    unlockCondition: "available_from_start",
    description: "한 명의 드라이버 점수를 3배로 만드는 칩. 일반 2X 드라이버와 같은 선수에게는 적용하지 않음.",
    strategicUse: "한 드라이버의 고점이 매우 뚜렷하거나 스프린트 주말처럼 득점 기회가 많은 때 사용.",
    riskNotes: "고점은 크지만 DNF나 큰 실수에 취약하므로 타이밍이 중요.",
  },
  NN: {
    code: "NN",
    label: "NN",
    name: "No Negative",
    category: "risk_protection",
    unlockCondition: "available_from_start",
    description: "선택한 주말에 음수 점수가 팀을 깎아먹지 않도록 0점 바닥값을 적용하는 방어형 칩.",
    strategicUse: "비, 스트리트 서킷, 사고, 페널티, DNF 위험이 높은 레이스에 적합.",
    riskNotes: "손실 방어용이라 팀이 잘할 때 추가 고점을 만들지는 않음.",
  },
  WC: {
    code: "WC",
    label: "WC",
    name: "Wildcard",
    category: "transfer_chip",
    unlockCondition: "after_first_completed_race_weekend",
    description: "정상 코스트캡 안에서 라인업을 영구적으로 재구성할 수 있는 무제한 이적 칩.",
    strategicUse: "팀 구조가 크게 틀어져 일반 FT로는 수리하기 어려울 때 사용.",
    riskNotes: "Limitless와 달리 이후 라운드에도 유지되므로 잘못 짜면 장기 손해가 큼.",
  },
  LL: {
    code: "LL",
    label: "LL",
    name: "Limitless",
    category: "transfer_chip",
    unlockCondition: "after_first_completed_race_weekend",
    description: "한 레이스 주말 동안 무제한 이적과 무제한 코스트캡을 적용하는 임시 라인업 칩.",
    strategicUse: "무예산 최강 조합이 기존 팀을 크게 앞설 때, 특히 스프린트나 프리미엄 우세 주말에 고려.",
    riskNotes: "주말 이후 기존 팀으로 복귀하므로 장기적인 팀 수리에는 맞지 않음.",
  },
  FF: {
    code: "FF",
    label: "FF",
    name: "Final Fix",
    category: "emergency_fix",
    unlockCondition: "after_first_completed_race_weekend",
    description: "퀄리파잉 이후 본 레이스 전까지 드라이버 한 명을 교체하는 응급 수정 칩.",
    strategicUse: "그리드, 페널티, 차량 문제, 결장 위험처럼 퀄리파잉 후 새 정보가 나왔을 때 사용.",
    riskNotes: "사전 계획보다 막판 대응용에 가깝고 코스트캡 제약은 유지.",
  },
};

const initialFantasyChipUsage = {
  t1: { AP: { usedRound: 8, usedGpName: "Before British GP" }, NN: { usedRound: 8, usedGpName: "Before British GP" }, "3X": { usedRound: 8, usedGpName: "Before British GP" } },
  t2: { AP: { usedRound: 8, usedGpName: "Before British GP" } },
  t3: { WC: { usedRound: 8, usedGpName: "Before British GP" }, NN: { usedRound: 8, usedGpName: "Before British GP" }, "3X": { usedRound: 8, usedGpName: "Before British GP" } },
};

const budgetBuilderR09Seed = [
  { season: 2026, round: 9, assetType: "driver", short: "HAM", r7Points: 56, r8Points: 27, projectedPoints: 22.8, importedExpectedPriceChange: 0.25 },
  { season: 2026, round: 9, assetType: "driver", short: "RUS", r7Points: 28, r8Points: 35, projectedPoints: 40.4, importedExpectedPriceChange: 0.18 },
  { season: 2026, round: 9, assetType: "driver", short: "VER", r7Points: 22, r8Points: 43, projectedPoints: 28.9, importedExpectedPriceChange: 0.13 },
  { season: 2026, round: 9, assetType: "driver", short: "ANT", r7Points: -4, r8Points: 35, projectedPoints: 42.3, importedExpectedPriceChange: 0.06 },
  { season: 2026, round: 9, assetType: "driver", short: "PIA", r7Points: 19, r8Points: 23, projectedPoints: 20.1, importedExpectedPriceChange: -0.03 },
  { season: 2026, round: 9, assetType: "driver", short: "NOR", r7Points: 23, r8Points: 11, projectedPoints: 19.4, importedExpectedPriceChange: -0.11 },
  { season: 2026, round: 9, assetType: "driver", short: "LEC", r7Points: 0, r8Points: 9, projectedPoints: 20.6, importedExpectedPriceChange: -0.25 },
  { season: 2026, round: 9, assetType: "driver", short: "HAD", r7Points: 22, r8Points: 15, projectedPoints: 4.8, importedExpectedPriceChange: 0.24 },
  { season: 2026, round: 9, assetType: "driver", short: "LIN", r7Points: 10, r8Points: 6, projectedPoints: 3.8, importedExpectedPriceChange: 0.16 },
  { season: 2026, round: 9, assetType: "driver", short: "HUL", r7Points: -15, r8Points: 5, projectedPoints: -1.0, importedExpectedPriceChange: 0.07 },
  { season: 2026, round: 9, assetType: "driver", short: "BOT", r7Points: -18, r8Points: -17, projectedPoints: -9.4, importedExpectedPriceChange: 0.00 },
  { season: 2026, round: 9, assetType: "driver", short: "BOR", r7Points: 7, r8Points: 5, projectedPoints: 1.5, importedExpectedPriceChange: -0.01 },
  { season: 2026, round: 9, assetType: "driver", short: "LAW", r7Points: 9, r8Points: 7, projectedPoints: 4.0, importedExpectedPriceChange: -0.05 },
  { season: 2026, round: 9, assetType: "driver", short: "COL", r7Points: 9, r8Points: 10, projectedPoints: 1.8, importedExpectedPriceChange: -0.12 },
  { season: 2026, round: 9, assetType: "driver", short: "OCO", r7Points: 8, r8Points: 7, projectedPoints: 2.2, importedExpectedPriceChange: -0.24 },
  { season: 2026, round: 9, assetType: "driver", short: "GAS", r7Points: 17, r8Points: 3, projectedPoints: 3.2, importedExpectedPriceChange: -0.24 },
  { season: 2026, round: 9, assetType: "driver", short: "BEA", r7Points: 7, r8Points: 1, projectedPoints: 0.0, importedExpectedPriceChange: -0.25 },
  { season: 2026, round: 9, assetType: "driver", short: "PER", r7Points: 8, r8Points: -17, projectedPoints: -9.3, importedExpectedPriceChange: -0.59 },
  { season: 2026, round: 9, assetType: "driver", short: "ALB", r7Points: -16, r8Points: 7, projectedPoints: -5.1, importedExpectedPriceChange: -0.60 },
  { season: 2026, round: 9, assetType: "driver", short: "SAI", r7Points: 11, r8Points: -17, projectedPoints: -0.4, importedExpectedPriceChange: -0.60 },
  { season: 2026, round: 9, assetType: "driver", short: "ALO", r7Points: -17, r8Points: 7, projectedPoints: -7.7, importedExpectedPriceChange: -0.60 },
  { season: 2026, round: 9, assetType: "driver", short: "STR", r7Points: -20, r8Points: -17, projectedPoints: -8.5, importedExpectedPriceChange: -0.60 },
  { season: 2026, round: 9, assetType: "constructor", short: "FER", r7Points: 58, r8Points: 56, projectedPoints: 64.8, importedExpectedPriceChange: 0.30 },
  { season: 2026, round: 9, assetType: "constructor", short: "MER", r7Points: 39, r8Points: 85, projectedPoints: 97.4, importedExpectedPriceChange: 0.30 },
  { season: 2026, round: 9, assetType: "constructor", short: "RED", r7Points: 59, r8Points: 68, projectedPoints: 52.8, importedExpectedPriceChange: 0.30 },
  { season: 2026, round: 9, assetType: "constructor", short: "MCL", r7Points: 67, r8Points: 49, projectedPoints: 58.9, importedExpectedPriceChange: 0.29 },
  { season: 2026, round: 9, assetType: "constructor", short: "VRB", r7Points: 26, r8Points: 38, projectedPoints: 22.0, importedExpectedPriceChange: 0.57 },
  { season: 2026, round: 9, assetType: "constructor", short: "ALP", r7Points: 31, r8Points: 21, projectedPoints: 12.3, importedExpectedPriceChange: 0.30 },
  { season: 2026, round: 9, assetType: "constructor", short: "AUD", r7Points: 2, r8Points: 15, projectedPoints: 11.1, importedExpectedPriceChange: 0.24 },
  { season: 2026, round: 9, assetType: "constructor", short: "HAA", r7Points: 16, r8Points: 13, projectedPoints: 7.2, importedExpectedPriceChange: 0.18 },
  { season: 2026, round: 9, assetType: "constructor", short: "WIL", r7Points: 1, r8Points: -6, projectedPoints: 0.2, importedExpectedPriceChange: -0.58 },
  { season: 2026, round: 9, assetType: "constructor", short: "CAD", r7Points: -9, r8Points: -35, projectedPoints: -11.9, importedExpectedPriceChange: -0.60 },
  { season: 2026, round: 9, assetType: "constructor", short: "AST", r7Points: -36, r8Points: -11, projectedPoints: -13.2, importedExpectedPriceChange: -0.60 },
];

const teamConfigs = [
  {
    key: "base",
    title: "Base Team",
    label: "기본 팀",
    className: "base",
    icon: "●",
  },
  {
    key: "chip",
    title: "Limitless Team",
    label: "칩 사용 팀",
    className: "chip",
    icon: "▲",
  },
  {
    key: "transfer",
    title: "Transfer Options",
    label: "이적 옵션",
    className: "transfer",
    icon: "＋",
  },
];

const assetDatabase = {
  drivers: [
    { name: "George Russell", short: "RUS", constructor: "Mercedes" },
    { name: "Kimi Antonelli", short: "ANT", constructor: "Mercedes" },
    { name: "Lewis Hamilton", short: "HAM", constructor: "Ferrari" },
    { name: "Charles Leclerc", short: "LEC", constructor: "Ferrari" },
    { name: "Lando Norris", short: "NOR", constructor: "McLaren" },
    { name: "Oscar Piastri", short: "PIA", constructor: "McLaren" },
    { name: "Max Verstappen", short: "VER", constructor: "Red Bull Racing" },
    { name: "Isack Hadjar", short: "HAD", constructor: "Red Bull Racing" },
    { name: "Pierre Gasly", short: "GAS", constructor: "Alpine" },
    { name: "Franco Colapinto", short: "COL", constructor: "Alpine" },
    { name: "Liam Lawson", short: "LAW", constructor: "Racing Bulls" },
    { name: "Arvid Lindblad", short: "LIN", constructor: "Racing Bulls" },
    { name: "Esteban Ocon", short: "OCO", constructor: "Haas F1 Team" },
    { name: "Oliver Bearman", short: "BEA", constructor: "Haas F1 Team" },
    { name: "Carlos Sainz", short: "SAI", constructor: "Williams" },
    { name: "Alexander Albon", short: "ALB", constructor: "Williams" },
    { name: "Nico Hulkenberg", short: "HUL", constructor: "Audi" },
    { name: "Gabriel Bortoleto", short: "BOR", constructor: "Audi" },
    { name: "Fernando Alonso", short: "ALO", constructor: "Aston Martin" },
    { name: "Lance Stroll", short: "STR", constructor: "Aston Martin" },
    { name: "Sergio Perez", short: "PER", constructor: "Cadillac" },
    { name: "Valtteri Bottas", short: "BOT", constructor: "Cadillac" },
  ],
  constructors: [
    { name: "Mercedes", short: "MER", color: "#08cdb8" },
    { name: "Ferrari", short: "FER", color: "#f4083d" },
    { name: "McLaren", short: "MCL", color: "#ff8700" },
    { name: "Red Bull Racing", short: "RED", color: "#4f83ff" },
    { name: "Alpine", short: "ALP", color: "#ff5ca8" },
    { name: "Racing Bulls", short: "VRB", color: "#6592f4" },
    { name: "Haas F1 Team", short: "HAA", color: "#b8c1cc" },
    { name: "Williams", short: "WIL", color: "#2397ff" },
    { name: "Audi", short: "AUD", color: "#c9183a" },
    { name: "Aston Martin", short: "AST", color: "#00a77f" },
    { name: "Cadillac", short: "CAD", color: "#c9a24a" },
  ],
};

const driverMarketData = {
  ANT: { picked: 36, price: 25.3 },
  HAM: { picked: 20, price: 24.8 },
  RUS: { picked: 23, price: 28.1 },
  LEC: { picked: 26, price: 23.3 },
  VER: { picked: 17, price: 27.8 },
  PIA: { picked: 9, price: 24.8 },
  NOR: { picked: 8, price: 25.7 },
  GAS: { picked: 19, price: 13.0 },
  LAW: { picked: 32, price: 9.5 },
  COL: { picked: 20, price: 10.4 },
  OCO: { picked: 13, price: 10.3 },
  HAD: { picked: 31, price: 13.3 },
  SAI: { picked: 23, price: 10.8 },
  BEA: { picked: 52, price: 7.2 },
  LIN: { picked: 45, price: 6.8 },
  BOR: { picked: 34, price: 6.6 },
  PER: { picked: 18, price: 5.0 },
  ALB: { picked: 8, price: 7.0 },
  ALO: { picked: 7, price: 5.0 },
  BOT: { picked: 21, price: 3.0 },
  HUL: { picked: 35, price: 3.0 },
  STR: { picked: 3, price: 3.0 },
};

const constructorMarketData = {
  FER: { picked: 42, price: 26.0 },
  MER: { picked: 36, price: 32.0 },
  VRB: { picked: 33, price: 11.7 },
  HAA: { picked: 26, price: 10.8 },
  AUD: { picked: 20, price: 5.6 },
  WIL: { picked: 10, price: 13.8 },
  MCL: { picked: 10, price: 30.4 },
  CAD: { picked: 8, price: 4.2 },
  ALP: { picked: 8, price: 17.9 },
  RED: { picked: 7, price: 30.3 },
  AST: { picked: 2, price: 5.7 },
};

const defaultState = {
  id: null,
  setupName: "Silverstone MVP Setup",
  meta: {
    gpName: "Silverstone Grand Prix",
    sessionName: "Race Strategy",
    sessionDate: "2026-07-05",
    sessionTime: "19:00",
    roundName: "Round 12 / 24",
    trackName: "Silverstone / UK",
    eventNote: "스프린트 여부, 날씨, 세이프티카 확률을 입력하세요.",
  },
  racePreview: {
    notes: "",
  },
  fantasyRace: {
    activeRaceKey: "round-09-britishgp",
  },
  budget: {
    totalBudget: 118,
    remainingBudget: 0.3,
  },
  transfers: {
    freeTransfers: 3,
    plannedTransfers: 0,
  },
  chips: {
    chipT1: "사용 가능",
    chipT2: "사용 가능",
    chipT3: "사용 가능",
  },
  risks: {
    weatherRisk: "Medium",
    tyreRisk: "Low",
    dnfRisk: "Low",
    constructorRisk: "Low",
  },
  settings: {
    channelTitle: "깅겨울의 피트월",
    channelSubtitle: "Pitwall Strategy Lab",
    mainDecision: "Limitless 후보 점검",
  },
  teamBuilder: {
    drivers: [],
    constructors: [],
    teamName: "Team Builder",
    teamTag: "TB",
    budgetLimit: "",
    listType: "driver",
    search: "",
  },
  teams: {
    base: [
      asset("driver", "드라이버 A", 27.5, 42, 0, 0.1, "2X 후보", true),
      asset("driver", "드라이버 B", 24.1, 34, 0, 0.1, "상위권 안정"),
      asset("driver", "드라이버 C", 18.0, 26, 0, 0.2, "가성비"),
      asset("driver", "드라이버 D", 11.2, 18, 0, 0.0, "중위권"),
      asset("driver", "드라이버 E", 7.8, 12, 0, -0.1, "리스크"),
      asset("constructor", "컨스트럭터 A", 31.0, 38, 0, 0.1, "기본"),
      asset("constructor", "컨스트럭터 B", 17.6, 24, 0, 0.2, "예산"),
    ],
    chip: [
      asset("driver", "드라이버 A", 27.5, 48, 0, 0.1, "2X 후보", true),
      asset("driver", "드라이버 F", 25.0, 43, 0, 0.1, "상승세"),
      asset("driver", "드라이버 G", 23.4, 39, 0, 0.2, "퀄리 강점"),
      asset("driver", "드라이버 H", 21.1, 35, 0, 0.1, "상위 팀"),
      asset("driver", "드라이버 I", 19.3, 29, 0, 0.0, "보수적"),
      asset("constructor", "컨스트럭터 X", 33.8, 46, 0, 0.2, "최대치"),
      asset("constructor", "컨스트럭터 Y", 28.5, 37, 0, 0.1, "안정"),
    ],
    transfer: [
      asset("driver", "드라이버 X", 16.5, 25, 0, 0.3, "이적 후보"),
      asset("driver", "드라이버 Y", 13.2, 21, 0, 0.2, "예산 업"),
      asset("driver", "드라이버 Z", 9.6, 15, 0, 0.1, "단기"),
      asset("driver", "드라이버 W", 8.8, 13, 0, 0.0, "벤치 비교"),
      asset("driver", "드라이버 V", 7.2, 10, 0, -0.1, "주의"),
      asset("constructor", "컨스트럭터 M", 19.2, 28, 0, 0.2, "옵션"),
      asset("constructor", "컨스트럭터 N", 12.0, 18, 0, 0.1, "저가"),
    ],
  },
  fantasyTeams: [
    {
      key: "t1",
      tag: "T1",
      tagClass: "t1",
      name: "WinterKim",
      freeTransfers: "2 of 2",
      costCap: 0.3,
      note: "",
      drivers: [
        fantasyAsset("driver", "Kimi Antonelli", "Mercedes", 25.4, 0.1, "2026mercedesandant01front.avif", true, "teal"),
        fantasyAsset("driver", "Isack Hadjar", "Red Bull Racing", 12.7, 0.6, "2026redbullracingisahad01front.avif", false, "blue"),
        fantasyAsset("driver", "Arvid Lindblad", "Racing Bulls", 6.2, 0.6, "2026racingbullsarvlin01front.avif", false, "blue"),
        fantasyAsset("driver", "Gabriel Bortoleto", "Audi", 6.0, 0.2, "2026audigabbor01front.avif", false, "red"),
        fantasyAsset("driver", "Nico Hulkenberg", "Audi", 3.0, 0, "2026audinichul01front.avif", false, "red"),
      ],
      constructors: [
        fantasyAsset("constructor", "Mercedes", "Mercedes", 31.7, 0.3, "2026mercedescarright.avif", false, "teal"),
        fantasyAsset("constructor", "Ferrari", "Ferrari", 25.7, 0.3, "2026ferraricarright.avif", false, "red"),
      ],
    },
    {
      key: "t2",
      tag: "T2",
      tagClass: "t2",
      name: "LateWinter",
      freeTransfers: "3 of 3",
      costCap: 9.1,
      note: "",
      drivers: [
        fantasyAsset("driver", "Kimi Antonelli", "Mercedes", 25.4, 0.1, "2026mercedesandant01front.avif", true, "teal"),
        fantasyAsset("driver", "Lewis Hamilton", "Ferrari", 24.5, 0.3, "2026ferrarilewham01front.avif", false, "red"),
        fantasyAsset("driver", "Arvid Lindblad", "Racing Bulls", 6.2, 0.6, "2026racingbullsarvlin01front.avif", false, "blue"),
        fantasyAsset("driver", "Gabriel Bortoleto", "Audi", 6.0, 0.2, "2026audigabbor01front.avif", false, "red"),
        fantasyAsset("driver", "Nico Hulkenberg", "Audi", 3.0, 0, "2026audinichul01front.avif", false, "red"),
      ],
      constructors: [
        fantasyAsset("constructor", "Racing Bulls", "Racing Bulls", 11.1, 0.6, "2026racingbullscarright.avif", false, "blue"),
        fantasyAsset("constructor", "Ferrari", "Ferrari", 25.7, 0.3, "2026ferraricarright.avif", false, "red"),
      ],
    },
    {
      key: "t3",
      tag: "T3",
      tagClass: "t3",
      name: "LongWinter",
      freeTransfers: "2 of 2",
      costCap: 8.6,
      note: "",
      drivers: [
        fantasyAsset("driver", "Kimi Antonelli", "Mercedes", 25.4, 0.1, "2026mercedesandant01front.avif", true, "teal"),
        fantasyAsset("driver", "Isack Hadjar", "Red Bull Racing", 12.7, 0.6, "2026redbullracingisahad01front.avif", false, "blue"),
        fantasyAsset("driver", "Arvid Lindblad", "Racing Bulls", 6.2, 0.6, "2026racingbullsarvlin01front.avif", false, "blue"),
        fantasyAsset("driver", "Nico Hulkenberg", "Audi", 3.0, 0, "2026audinichul01front.avif", false, "red"),
        fantasyAsset("driver", "Gabriel Bortoleto", "Audi", 6.0, 0.2, "2026audigabbor01front.avif", false, "red"),
      ],
      constructors: [
        fantasyAsset("constructor", "Mercedes", "Mercedes", 31.7, 0.3, "2026mercedescarright.avif", false, "teal"),
        fantasyAsset("constructor", "Racing Bulls", "Racing Bulls", 11.1, 0.6, "2026racingbullscarright.avif", false, "blue"),
      ],
    },
  ],
};

let state = hydrateFantasyState(loadCurrentState());
let priceDatabase = loadPriceDatabase();
let priceHistoryViewMode = "price";
let priceHistorySelectedRaceKey = "";
let dataHistoryViewMode = "points";
let budgetBuilderState = loadBudgetBuilderState();
let teamHistoryState = loadTeamHistoryState();
let fantasyManagerSortMode = "price";
let fantasyAssetDragState = null;
let standaloneBuilderDragState = null;
let bestTeamState = { raceKey: "", mode: "ll", budgetLimit: 118, order: { drivers: [], constructors: [] } };
let bestTeamDragState = null;

syncFantasyDataSources();

const priceHistoryDriverRankOrder = [];
const priceHistoryConstructorRankOrder = [];

const simpleBindings = {
  setupName: ["setupName"],
  gpName: ["meta", "gpName"],
  sessionName: ["meta", "sessionName"],
  sessionDate: ["meta", "sessionDate"],
  sessionTime: ["meta", "sessionTime"],
  roundName: ["meta", "roundName"],
  trackName: ["meta", "trackName"],
  eventNote: ["meta", "eventNote"],
  dashboardRacePreviewNotes: ["racePreview", "notes"],
  totalBudget: ["budget", "totalBudget"],
  remainingBudget: ["budget", "remainingBudget"],
  freeTransfers: ["transfers", "freeTransfers"],
  plannedTransfers: ["transfers", "plannedTransfers"],
  chipT1: ["chips", "chipT1"],
  chipT2: ["chips", "chipT2"],
  chipT3: ["chips", "chipT3"],
  weatherRisk: ["risks", "weatherRisk"],
  tyreRisk: ["risks", "tyreRisk"],
  dnfRisk: ["risks", "dnfRisk"],
  constructorRisk: ["risks", "constructorRisk"],
  channelTitle: ["settings", "channelTitle"],
  channelSubtitle: ["settings", "channelSubtitle"],
  mainDecision: ["settings", "mainDecision"],
};

document.addEventListener("DOMContentLoaded", () => {
  ensureCalendarStored();
  renderAll(true);
  bindEvents();
  startCalendarClock();
});

function asset(role, name, price, expected, actual, priceChange, notes, captain = false) {
  return { role, name, price, expected, actual, priceChange, notes, captain };
}

function fantasyAsset(role, name, team, price, priceChange, image, captain = false, color = "blue") {
  const normalized = normalizeFantasyAsset({ role, name, team, price, priceChange, image, captain, color });
  return { ...normalized, price, priceChange, image, captain, color: normalized.color || color };
}

function normalizeFantasyAsset(item) {
  if (!item) return {};
  const databaseItem = item.role === "constructor"
    ? findConstructorAsset(item.name || item.team)
    : findDriverAsset(item.name, item.team);
  if (!databaseItem) return item;
  if (item.role === "constructor") {
    const marketRecord = constructorMarketData[databaseItem.short];
    return {
      ...item,
      name: databaseItem.name,
      short: databaseItem.short,
      price: nullableNumber(item.price, marketRecord?.price),
      color: databaseItem.color,
    };
  }
  const constructorAsset = findConstructorAsset(databaseItem.constructor);
  const marketRecord = driverMarketData[databaseItem.short];
  return {
    ...item,
    name: databaseItem.name,
    short: databaseItem.short,
    team: databaseItem.constructor || item.team,
    price: nullableNumber(item.price, marketRecord?.price),
    color: constructorAsset?.color || item.color,
  };
}

function findDriverAsset(name = "", team = "") {
  const target = normalizeLookup(name);
  const teamTarget = normalizeLookup(team);
  return assetDatabase.drivers.find((driver) => {
    const fullName = normalizeLookup(driver.name);
    const shortCode = normalizeLookup(driver.short);
    const surname = normalizeLookup(driver.name.split(" ").at(-1));
    const constructorName = normalizeLookup(driver.constructor);
    return (
      target === fullName ||
      target === shortCode ||
      target === surname ||
      target.includes(surname) ||
      (fullName.includes(target) && target.length > 2) ||
      (teamTarget && constructorName === teamTarget && target.includes(surname))
    );
  });
}

function findConstructorAsset(name = "") {
  const target = normalizeLookup(name);
  return assetDatabase.constructors.find((constructor) => {
    const fullName = normalizeLookup(constructor.name);
    const shortCode = normalizeLookup(constructor.short);
    return target === fullName || target === shortCode || fullName.includes(target);
  });
}

function normalizeLookup(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadCurrentState() {
  try {
    const saved = localStorage.getItem(CURRENT_KEY);
    if (saved) {
      return mergeState(JSON.parse(saved));
    }
  } catch (error) {
    console.warn("Failed to load current setup", error);
  }
  return clone(defaultState);
}

function loadPriceDatabase() {
  const fallback = createEmptyPriceDatabase();
  return {
    ...fallback,
    ...clone(FANTASY_PRICE_HISTORY || {}),
    races: clone(FANTASY_PRICE_HISTORY?.races || {}),
  };
}

function createEmptyPriceDatabase() {
  return {
    version: 1,
    season: 2026,
    activeRaceKey: getDefaultPriceRaceKey(),
    updatedAt: "",
    races: {},
  };
}

function loadBudgetBuilderState() {
  const fallback = createInitialBudgetBuilderState();
  try {
    const saved = JSON.parse(localStorage.getItem(BUDGET_BUILDER_STORAGE_KEY) || "null");
    if (!saved) return fallback;
    return {
      ...fallback,
      ...saved,
      rows: Array.isArray(saved.rows) ? saved.rows.map(normalizeBudgetBuilderRow) : fallback.rows,
      backups: Array.isArray(saved.backups) ? saved.backups : [],
      history: Array.isArray(saved.history) ? saved.history : [],
      filters: { ...fallback.filters, ...(saved.filters || {}) },
    };
  } catch (error) {
    console.warn("Failed to load budget builder state", error);
    return fallback;
  }
}

function createInitialBudgetBuilderState() {
  return {
    activeRound: 9,
    sortMode: "importedGain",
    filters: {
      assetType: "all",
      tier: "all",
      movement: "all",
    },
    sortKey: "currentPrice",
    sortDirection: "desc",
    viewType: "driver",
    rows: budgetBuilderR09Seed.map(normalizeBudgetBuilderRow),
    backups: [],
    history: [],
    updatedAt: new Date().toISOString(),
  };
}

function normalizeBudgetBuilderRow(row) {
  const normalizedType = row.assetType === "constructor" ? "constructor" : "driver";
  const normalizedShort = normalizeBudgetBuilderShort(normalizedType, row.short);
  const previousRace2Points = nullableNumber(row.previousRace2Points ?? row.r7Points, 0);
  const previousRace1Points = nullableNumber(row.previousRace1Points ?? row.r8Points, 0);
  const projectedCurrentRacePoints = nullableNumber(row.projectedCurrentRacePoints ?? row.projectedPoints, null);
  return {
    season: Number(row.season) || 2026,
    round: Number(row.round) || 9,
    assetType: normalizedType,
    short: normalizedShort,
    previousRace2Points,
    previousRace1Points,
    projectedCurrentRacePoints,
    r7Points: previousRace2Points,
    r8Points: previousRace1Points,
    projectedPoints: projectedCurrentRacePoints,
    importedExpectedPriceChange: nullableNumber(row.importedExpectedPriceChange, null),
    actualPoints: nullableNumber(row.actualPoints, null),
    actualPriceAfterRound: nullableNumber(row.actualPriceAfterRound, null),
    currentPrice: nullableNumber(row.currentPrice, null),
    previousPrice: nullableNumber(row.previousPrice ?? row.previousRoundPrice, null),
  };
}

function persistBudgetBuilderState() {
  try {
    budgetBuilderState.updatedAt = new Date().toISOString();
    localStorage.setItem(BUDGET_BUILDER_STORAGE_KEY, JSON.stringify(budgetBuilderState));
  } catch (error) {
    console.warn("Failed to persist budget builder state", error);
  }
}

function loadTeamHistoryState() {
  const fallback = { version: 1, records: [], selectedRaceKey: "", updatedAt: "" };
  try {
    const saved = JSON.parse(localStorage.getItem(TEAM_HISTORY_STORAGE_KEY) || "null");
    if (!saved) return fallback;
    return {
      ...fallback,
      ...saved,
      records: Array.isArray(saved.records) ? saved.records : [],
    };
  } catch (error) {
    console.warn("Failed to load team history", error);
    return fallback;
  }
}

function persistTeamHistoryState() {
  try {
    teamHistoryState.updatedAt = new Date().toISOString();
    localStorage.setItem(TEAM_HISTORY_STORAGE_KEY, JSON.stringify(teamHistoryState));
  } catch (error) {
    console.warn("Failed to persist team history", error);
  }
}

function mergeState(candidate) {
  const merged = clone(defaultState);
  return deepMerge(merged, candidate || {});
}

function deepMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (
      source[key] &&
      typeof source[key] === "object" &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === "object" &&
      !Array.isArray(target[key])
    ) {
      deepMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

function bindEvents() {
  document.querySelector(".tabbar").addEventListener("click", (event) => {
    const button = event.target.closest(".tab-button");
    if (!button) return;
    activateTab(button.dataset.tab);
  });

  document.getElementById("openCalendar")?.addEventListener("click", () => {
    activateTab("race-calendar");
  });

  for (const [id, path] of Object.entries(simpleBindings)) {
    const element = document.getElementById(id);
    if (!element) continue;
    const eventName = element.tagName === "SELECT" ? "change" : "input";
    element.addEventListener(eventName, () => {
      setByPath(state, path, readInputValue(element));
      if (id === "totalBudget") updateBudgetReadout();
      updateCalculatedViews();
      persistCurrent();
    });
  }

  const teamCards = document.getElementById("teamCards");
  if (teamCards) {
    teamCards.addEventListener("input", (event) => {
      const input = event.target.closest("input");
      const row = event.target.closest(".asset-row");
      if (!input || !row) return;
      const teamKey = row.dataset.team;
      const index = Number(row.dataset.index);
      const field = input.dataset.field;
      const value = field === "name" || field === "notes" ? input.value : toNumber(input.value);
      state.teams[teamKey][index][field] = value;
      updateCalculatedViews();
      persistCurrent();
    });

    teamCards.addEventListener("click", (event) => {
      const button = event.target.closest("[data-action='captain']");
      const row = event.target.closest(".asset-row");
      if (!button || !row) return;
      const teamKey = row.dataset.team;
      const index = Number(row.dataset.index);
      const nextValue = !state.teams[teamKey][index].captain;
      state.teams[teamKey].forEach((item) => {
        item.captain = false;
      });
      state.teams[teamKey][index].captain = nextValue;
      renderTeamCards();
      updateCalculatedViews();
      persistCurrent();
    });
  }

  const fantasyTeams = document.getElementById("fantasyTeams");
  if (fantasyTeams) {
    fantasyTeams.addEventListener("click", (event) => {
      const chipButton = event.target.closest("[data-action='toggle-fantasy-chip']");
      if (chipButton) {
        activateFantasyTeamChip(chipButton.dataset.teamKey, chipButton.dataset.chipCode);
        return;
      }
      const button = event.target.closest("[data-action='manage-fantasy-team']");
      if (!button) return;
      openFantasyTeamManager(button.dataset.teamKey);
    });
    fantasyTeams.addEventListener("dragstart", handleFantasyAssetDragStart);
    fantasyTeams.addEventListener("dragover", handleFantasyAssetDragOver);
    fantasyTeams.addEventListener("dragleave", handleFantasyAssetDragLeave);
    fantasyTeams.addEventListener("drop", handleFantasyAssetDrop);
    fantasyTeams.addEventListener("dragend", handleFantasyAssetDragEnd);
  }

  const teamBuilderPanel = document.getElementById("team-builder");
  if (teamBuilderPanel) {
    teamBuilderPanel.addEventListener("input", (event) => {
      const teamNameInput = event.target.closest("[data-builder-team-name]");
      if (teamNameInput) {
        getStandaloneTeamBuilderState().teamName = teamNameInput.value;
        persistCurrent();
        return;
      }

      const teamTagInput = event.target.closest("[data-builder-team-tag]");
      if (teamTagInput) {
        const tag = teamTagInput.value.replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase();
        teamTagInput.value = tag;
        getStandaloneTeamBuilderState().teamTag = tag;
        persistCurrent();
        return;
      }

      const budgetInput = event.target.closest("[data-builder-budget]");
      if (budgetInput) {
        getStandaloneTeamBuilderState().budgetLimit = budgetInput.value;
        renderStandaloneTeamBuilder();
        persistCurrent();
        return;
      }

      const searchInput = event.target.closest("[data-builder-search]");
      if (searchInput) {
        getStandaloneTeamBuilderState().search = searchInput.value;
        renderStandaloneTeamBuilder();
        persistCurrent();
      }
    });

    teamBuilderPanel.addEventListener("click", (event) => {
      const captureButton = event.target.closest("[data-builder-capture]");
      if (captureButton) {
        captureStandaloneTeamBuilderCard(captureButton);
        return;
      }

      const tabButton = event.target.closest("[data-builder-tab]");
      if (tabButton) {
        getStandaloneTeamBuilderState().listType = tabButton.dataset.builderTab;
        renderStandaloneTeamBuilder();
        persistCurrent();
        return;
      }

      const sortButton = event.target.closest("[data-builder-sort]");
      if (sortButton) {
        setStandaloneBuilderSort(sortButton.dataset.builderSort);
        return;
      }

      const removeButton = event.target.closest("[data-builder-remove]");
      if (removeButton) {
        removeStandaloneBuilderAsset(removeButton.dataset.assetType, removeButton.dataset.short);
        return;
      }

      const clearButton = event.target.closest("[data-builder-clear]");
      if (clearButton) {
        state.teamBuilder.drivers = [];
        state.teamBuilder.constructors = [];
        renderStandaloneTeamBuilder();
        persistCurrent();
        return;
      }

      const assetRow = event.target.closest("[data-builder-row]");
      if (assetRow) {
        if (assetRow.classList.contains("disabled")) return;
        toggleStandaloneBuilderAsset(assetRow.dataset.assetType, assetRow.dataset.short);
      }
    });
    teamBuilderPanel.addEventListener("dragstart", handleStandaloneBuilderDragStart);
    teamBuilderPanel.addEventListener("dragover", handleStandaloneBuilderDragOver);
    teamBuilderPanel.addEventListener("dragleave", handleStandaloneBuilderDragLeave);
    teamBuilderPanel.addEventListener("drop", handleStandaloneBuilderDrop);
    teamBuilderPanel.addEventListener("dragend", handleStandaloneBuilderDragEnd);
  }

  document.getElementById("saveSetup")?.addEventListener("click", saveSetup);
  document.getElementById("loadSetup")?.addEventListener("click", loadSelectedSetup);
  document.getElementById("deleteSetup")?.addEventListener("click", deleteSelectedSetup);
  document.getElementById("finishRace")?.addEventListener("click", finishCurrentRaceAndPrepareNext);
  document.getElementById("finishRaceDashboard")?.addEventListener("click", finishCurrentRaceAndPrepareNext);
  document.getElementById("resetSetup")?.addEventListener("click", () => {
    state = hydrateFantasyState(clone(defaultState));
    renderAll(true);
    persistCurrent();
    setSaveStatus("샘플 세팅을 복원했습니다.");
  });
  bindDataHistoryEvents();
  bindBudgetBuilderEvents();
  bindBestTeamEvents();
  bindTeamHistoryEvents();
}

function activateTab(tab) {
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === tab);
  });
  updateSecondaryTabs();
}

function renderAll(resetTeamCards = false) {
  syncInputsFromState();
  ensureBudgetBuilderSettingsActions();
  if (resetTeamCards) renderTeamCards();
  renderFantasyTeams();
  renderDataHistoryPanel();
  renderBestTeamPanel();
  renderBudgetBuilderDb();
  updateSavedSetupsSelect();
  updateCalculatedViews();
  updateSecondaryTabs();
}

function ensureBudgetBuilderSettingsActions() {
  if (document.getElementById("budgetSettingsActions")) return;
  const settingsShell = document.querySelector("#settings .section-shell");
  if (!settingsShell) return;
  const panel = document.createElement("section");
  panel.className = "settings-panel budget-settings-panel";
  panel.id = "budgetSettingsActions";
  panel.innerHTML = `
    <h3>Budget Builder DB</h3>
    <div class="budget-db-actions">
      <button type="button" data-budget-action="export-json">JSON export</button>
      <button type="button" data-budget-action="import-json">JSON import</button>
      <button type="button" data-budget-action="export-csv">CSV export</button>
      <button type="button" data-budget-action="import-csv">CSV import</button>
      <button type="button" data-budget-action="roll-forward">Roll forward</button>
      <button type="button" data-budget-action="reset-seed">Reset R09 seed</button>
      <input id="budgetJsonImportInput" type="file" accept="application/json,.json" hidden>
      <input id="budgetCsvImportInput" type="file" accept="text/csv,.csv" hidden>
    </div>
  `;
  settingsShell.append(panel);
}

function syncInputsFromState() {
  for (const [id, path] of Object.entries(simpleBindings)) {
    const element = document.getElementById(id);
    if (!element) continue;
    const value = getByPath(state, path);
    element.value = value ?? "";
  }
  updateBudgetReadout();
}

function ensureCalendarStored() {
  if (!F1_CALENDAR.length) return;
  try {
    localStorage.setItem(
      CALENDAR_STORAGE_KEY,
      JSON.stringify({
        season: 2026,
        savedAt: new Date().toISOString(),
        source: "https://www.formula1.com/en/racing/2026",
        note: "Official race weekend date ranges and session start times. Session timestamps are stored in UTC from the Formula 1 race detail pages.",
        events: F1_CALENDAR,
      })
    );
  } catch (error) {
    console.warn("Failed to persist F1 calendar", error);
  }
}

function startCalendarClock() {
  renderAutoSession();
  renderRaceCalendar();
  window.setInterval(() => {
    renderAutoSession();
    renderRaceCalendar();
  }, 1000);
}

function renderAutoSession() {
  const now = new Date();
  const target = getCalendarTarget(now);

  if (!target) {
    setText("autoGpName", "2026 season complete");
    setText("autoGpMeta", "공식 캘린더 종료");
    setText("autoSessionName", "No upcoming GP");
    setText("autoSessionDate", "--");
    setText("sessionCountdown", "00일 00시간 00분 00초");
    setText("countdownMode", "season complete");
    updateDashboardFantasyRaceLabels();
    return;
  }

  const { event, session, targetDate, mode } = target;
  const countdown = formatCountdown(targetDate.getTime() - now.getTime());
  const eventLabel = event.round ? `Round ${event.round} / 22` : "Testing";
  const sessionName = session ? session.name : mode === "live" ? "Race Weekend Live" : "Race Weekend Start";
  const countdownMode = mode === "live" ? "진행 중 · 종료까지" : "시작까지";
  const gpName = `${event.shortName} · ${formatCountryLabel(event.country)}`;
  const sessionDate = session ? formatSessionDateTime(session) : formatCalendarDateRange(event);

  setHtml("autoGpName", `${escapeHtml(event.shortName)} · ${escapeHtml(event.country)} ${renderFlagIcon(event.country)}`);
  setText("autoGpMeta", `${eventLabel} · ${event.location}`);
  setText("autoSessionName", sessionName);
  setText("autoSessionDate", sessionDate);
  setText("sessionCountdown", countdown);
  setText("countdownMode", countdownMode);
  updateDashboardFantasyRaceLabels();

  state.meta.gpName = gpName;
  state.meta.sessionName = sessionName;
  state.meta.sessionDate = session?.date || event.startDate;
  state.meta.sessionTime = session ? `${formatSessionTime(session)} UTC` : `${countdownMode} ${countdown}`;
  state.meta.roundName = eventLabel;
  state.meta.trackName = `${event.location} / ${formatCountryLabel(event.country)}`;
  syncAutoMetaInputs();
  renderPreviews(calculateModel());
}

function syncAutoMetaInputs() {
  ["roundName", "trackName"].forEach((id) => {
    const element = document.getElementById(id);
    if (!element) return;
    element.value = id === "roundName" ? state.meta.roundName : state.meta.trackName;
  });
}

function updateDashboardFantasyRaceLabels() {
  const option = getActiveFantasyRaceOption();
  if (!option?.event) {
    setText("dashboardRaceLabel", "Current race team");
    setText("dashboardRailRaceLabel", "Current Race");
    setText("dashboardRailSessionLabel", "Team setup mode");
    return;
  }
  const raceLabel = option.label;
  const event = option.event;
  setText("dashboardRaceLabel", `${raceLabel} · ${event.location}`);
  setText("dashboardRailRaceLabel", `${raceLabel} · ${event.location}`);
  setText("dashboardRailSessionLabel", `${event.officialName}`);
}

function getCalendarTarget(now = new Date()) {
  const sessionTargets = getSessionTargets();
  for (const target of sessionTargets) {
    if (now >= target.start && now <= target.end) {
      return { event: target.event, session: target.session, targetDate: target.end, mode: "live" };
    }
    if (now < target.start) {
      return { event: target.event, session: target.session, targetDate: target.start, mode: "upcoming" };
    }
  }

  return getWeekendTarget(now);
}

function renderRaceCalendar() {
  const container = document.getElementById("raceCalendarList");
  if (!container) return;

  const now = new Date();
  const target = getCalendarTarget(now);
  container.innerHTML = F1_CALENDAR.map((event) => {
    const status = getCalendarStatus(event, now, target);
    const roundLabel = event.round ? `R${String(event.round).padStart(2, "0")}` : "TEST";
    return `
      <article class="calendar-item ${status.className}">
        <div class="calendar-round">${escapeHtml(roundLabel)}</div>
        <div class="calendar-main">
          <div class="calendar-title-row">
            <h3>${escapeHtml(event.shortName)}</h3>
            <span class="calendar-status">${escapeHtml(status.label)}</span>
          </div>
          <p>${escapeHtml(event.officialName)}</p>
          <div class="calendar-meta">
            <span>${escapeHtml(formatCalendarDateRange(event))}</span>
            <span>${escapeHtml(event.location)} · ${escapeHtml(formatCountryLabel(event.country))} ${renderFlagIcon(event.country)}</span>
            ${event.sessions?.length ? `<span>${escapeHtml(event.sessions.length)} sessions · UTC</span>` : ""}
          </div>
          ${renderCalendarSessions(event)}
        </div>
      </article>
    `;
  }).join("");
}

function getCalendarStatus(event, now, target) {
  const sessions = getEventSessionWindows(event);
  if (sessions.some((session) => now >= session.start && now <= session.end)) return { label: "LIVE SESSION", className: "is-current" };
  if (target?.event?.shortName === event.shortName) return { label: "NEXT SESSION", className: "is-next" };
  const end = sessions.at(-1)?.end || parseCalendarDate(event.endDate, true);
  if (now > end) return { label: "DONE", className: "is-past" };
  return { label: "UPCOMING", className: "is-upcoming" };
}

function renderCalendarSessions(event) {
  if (!event.sessions?.length) return "";
  return `
    <div class="calendar-session-list">
      ${event.sessions
        .map((session) => `
          <div>
            <span>${escapeHtml(session.name)}</span>
            <strong>${escapeHtml(formatSessionCompact(session))}</strong>
          </div>
        `)
        .join("")}
    </div>
  `;
}

function getSessionTargets() {
  return F1_CALENDAR.filter((event) => event.type === "race")
    .flatMap((event) => getEventSessionWindows(event).map((sessionWindow) => ({ event, ...sessionWindow })))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

function getEventSessionWindows(event) {
  if (!event.sessions?.length) return [];
  return event.sessions
    .map((session) => {
      const start = new Date(session.startUtc);
      const end = session.endUtc ? new Date(session.endUtc) : new Date(start.getTime() + getDefaultSessionDuration(session) * 60000);
      return { session, start, end };
    })
    .filter((item) => !Number.isNaN(item.start.getTime()) && !Number.isNaN(item.end.getTime()))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

function getDefaultSessionDuration(session) {
  if (session.name === "Race") return 120;
  if (session.name === "Sprint Qualifying") return 44;
  return 60;
}

function getWeekendTarget(now) {
  const events = F1_CALENDAR.filter((event) => event.type === "race")
    .map((event) => ({
      ...event,
      start: parseCalendarDate(event.startDate),
      end: parseCalendarDate(event.endDate, true),
    }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  for (const event of events) {
    if (now >= event.start && now <= event.end) return { event, targetDate: event.end, mode: "live" };
    if (now < event.start) return { event, targetDate: event.start, mode: "upcoming" };
  }

  return null;
}

function parseCalendarDate(value, endOfDay = false) {
  return new Date(`${value}T${endOfDay ? "23:59:59" : "00:00:00"}Z`);
}

function formatCalendarDateRange(event) {
  const start = parseCalendarDate(event.startDate);
  const end = parseCalendarDate(event.endDate);
  const options = { timeZone: "UTC", month: "2-digit", day: "2-digit" };
  const startText = start.toLocaleDateString("ko-KR", options);
  const endText = end.toLocaleDateString("ko-KR", options);
  return `${startText} - ${endText}`;
}

function formatCountryLabel(country) {
  return country;
}

function renderFlagIcon(country) {
  const code = getCountryCode(country);
  if (!code) return "";
  return `<img class="flag-icon" src="/public/flags/${escapeAttr(code)}.svg" alt="${escapeAttr(country)} flag" title="${escapeAttr(country)}" decoding="async">`;
}

function getCountryCode(country) {
  const codes = {
    Australia: "australia",
    China: "china",
    Japan: "japan",
    "United States": "united-states",
    Canada: "canada",
    Monaco: "monaco",
    Spain: "spain",
    Austria: "austria",
    "Great Britain": "great-britain",
    Belgium: "belgium",
    Hungary: "hungary",
    Netherlands: "netherlands",
    Italy: "italy",
    Azerbaijan: "azerbaijan",
    Singapore: "singapore",
    Mexico: "mexico",
    Brazil: "brazil",
    Qatar: "qatar",
    "United Arab Emirates": "united-arab-emirates",
    Bahrain: "bahrain",
  };
  return codes[country] || "";
}

function formatSessionDateTime(session) {
  const date = new Date(session.startUtc);
  if (Number.isNaN(date.getTime())) return `${session.date} · ${formatSessionTime(session)} UTC`;
  return `${date.toLocaleDateString("ko-KR", { timeZone: "UTC", month: "2-digit", day: "2-digit" })} · ${formatSessionTime(session)} UTC`;
}

function formatSessionTime(session) {
  const start = new Date(session.startUtc);
  const end = session.endUtc ? new Date(session.endUtc) : null;
  const format = (date) => date.toLocaleTimeString("ko-KR", {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  if (Number.isNaN(start.getTime())) return "--:--";
  if (!end || Number.isNaN(end.getTime())) return format(start);
  return `${format(start)}-${format(end)}`;
}

function formatSessionCompact(session) {
  const date = new Date(session.startUtc);
  const dateText = Number.isNaN(date.getTime())
    ? session.date
    : date.toLocaleDateString("ko-KR", { timeZone: "UTC", month: "2-digit", day: "2-digit" });
  return `${dateText} ${formatSessionTime(session)}`;
}

function formatCountdown(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${padTime(days)}일 ${padTime(hours)}시간 ${padTime(minutes)}분 ${padTime(seconds)}초`;
}

function padTime(value) {
  return String(value).padStart(2, "0");
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function setHtml(id, value) {
  const element = document.getElementById(id);
  if (element) element.innerHTML = value;
}

function renderTeamCards() {
  const container = document.getElementById("teamCards");
  if (!container) return;
  container.innerHTML = teamConfigs
    .map((config) => renderTeamCard(config, state.teams[config.key]))
    .join("");
}

function renderFantasyTeams() {
  const container = document.getElementById("fantasyTeams");
  if (!container) return;
  container.innerHTML = (state.fantasyTeams || [])
    .map((team) => renderFantasyTeam(team))
    .join("");
}

function renderDataHistoryPanel() {
  const historyPanel = document.getElementById("history");
  if (!historyPanel) return;

  historyPanel.querySelectorAll("[data-history-view]").forEach((button) => {
    const isActive = button.dataset.historyView === dataHistoryViewMode;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  historyPanel.querySelectorAll("[data-history-panel]").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.historyPanel === dataHistoryViewMode);
  });

  if (dataHistoryViewMode === "price") {
    renderPriceDatabaseEditor();
  } else {
    renderPointsHistory();
  }
}

function renderPointsHistory() {
  const mount = document.getElementById("pointsHistoryMount");
  if (!mount) return;
  mount.innerHTML = `
    <div class="points-history-grid">
      ${renderPointsHistoryGroup("drivers", "Drivers", assetDatabase.drivers)}
      ${renderPointsHistoryGroup("constructors", "Constructors", assetDatabase.constructors)}
    </div>
  `;
  bindPointsHistoryRowInteractions(mount);
}

function renderPointsHistoryGroup(kind, title, assets) {
  const historyMap = kind === "drivers" ? FANTASY_POINTS_HISTORY.drivers : FANTASY_POINTS_HISTORY.constructors;
  return `
    <article class="points-history-card ${escapeAttr(kind)}">
      <header>
        <h4>${escapeHtml(title)}</h4>
      </header>
      <div class="points-history-list">
        ${assets.map((assetItem) => renderPointsHistoryRow(kind, assetItem, historyMap?.[assetItem.short] || [])).join("")}
      </div>
    </article>
  `;
}

function renderPointsHistoryRow(kind, assetItem, values) {
  const pointValues = Array.isArray(values) ? values : [];
  const assetColor = getAssetDisplayColor(kind, assetItem);
  const meta = kind === "drivers" ? assetItem.constructor : "Constructor";
  const total = pointValues.reduce((sum, value) => sum + Number(value || 0), 0);
  const average = pointValues.length ? total / pointValues.length : 0;
  const rounds = Array.isArray(FANTASY_POINTS_HISTORY.rounds) ? FANTASY_POINTS_HISTORY.rounds : [];
  const visibleStartIndex = Math.max(0, rounds.length - 5);
  const visibleRounds = rounds.slice(visibleStartIndex);

  return `
    <div class="points-history-row" role="button" tabindex="0" data-points-kind="${escapeAttr(kind)}" data-points-code="${escapeAttr(assetItem.short)}">
      <span class="price-db-code" style="--asset-color: ${escapeAttr(assetColor)}">${escapeHtml(assetItem.short)}</span>
      <span class="points-history-name">
        <strong>${escapeHtml(assetItem.name)}</strong>
        <small>${escapeHtml(meta)}</small>
      </span>
      <span class="points-history-summary">
        <b>TOT. ${escapeHtml(formatPlainPoint(total))}</b>
        <small>AVG ${escapeHtml(average.toFixed(1))}</small>
      </span>
      <span class="points-history-rounds">
        ${visibleRounds.map((round, offset) => renderPointsRoundCell(round, pointValues[visibleStartIndex + offset])).join("")}
      </span>
    </div>
  `;
}

function renderPointsRoundCell(round, value) {
  const hasValue = Number.isFinite(Number(value));
  const numericValue = hasValue ? Number(value) : 0;
  const stateClass = numericValue > 0 ? "positive" : numericValue < 0 ? "negative" : "neutral";
  return `
    <span class="points-round-cell ${stateClass}">
      <small>${escapeHtml(getPointsRoundLabel(round))}</small>
      <strong>${hasValue ? escapeHtml(formatCompactPoint(numericValue)) : "--"}</strong>
    </span>
  `;
}

function getPointsRoundLabel(round) {
  const roundNumber = Number(round?.round);
  if (Number.isFinite(roundNumber) && roundNumber > 0) return `R${String(roundNumber).padStart(2, "0")}`;
  return String(round?.label || "--").slice(0, 3).toUpperCase();
}

function formatCompactPoint(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "--";
  return numericValue > 0 ? `+${numericValue}` : `${numericValue}`;
}

function formatPlainPoint(value) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return "--";
  return `${numericValue}`;
}

function renderPriceDatabaseEditor() {
  const panel = ensurePriceDatabaseShell();
  if (!panel) return;

  const raceSelect = document.getElementById("priceRaceSelect");
  const grid = document.getElementById("priceDbGrid");
  if (!raceSelect || !grid) return;

  const raceOptions = getRaceOptions();
  if ((!priceHistorySelectedRaceKey || !raceOptions.some((race) => race.key === priceHistorySelectedRaceKey)) && raceOptions.length) {
    priceHistorySelectedRaceKey = getActivePriceRaceKey() || getDefaultPriceRaceKey() || raceOptions[0].key;
  }
  const activeRaceKey = priceHistorySelectedRaceKey || raceOptions[0]?.key || "";
  raceSelect.innerHTML = raceOptions
    .map((race) => `<option value="${escapeAttr(race.key)}">${escapeHtml(race.label)}</option>`)
    .join("");
  raceSelect.value = activeRaceKey;

  grid.innerHTML = `
    ${renderPriceAssetGroup("drivers", "Drivers", getSortedPriceAssets("drivers", assetDatabase.drivers, activeRaceKey), activeRaceKey)}
    ${renderPriceAssetGroup("constructors", "Constructors", getSortedPriceAssets("constructors", assetDatabase.constructors, activeRaceKey), activeRaceKey)}
  `;
  bindPointsHistoryRowInteractions(grid);
  document.querySelectorAll("[data-price-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.priceView === priceHistoryViewMode);
    button.setAttribute("aria-pressed", String(button.dataset.priceView === priceHistoryViewMode));
  });
}

function bindPointsHistoryRowInteractions(container) {
  container.querySelectorAll("[data-points-kind][data-points-code]").forEach((row) => {
    row.addEventListener("click", (event) => {
      event.stopPropagation();
      openPointsHistoryDialog(row.dataset.pointsKind, row.dataset.pointsCode);
    });
    row.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      openPointsHistoryDialog(row.dataset.pointsKind, row.dataset.pointsCode);
    });
  });
}

function ensurePriceDatabaseShell() {
  const historyShell = document.querySelector("#history .data-history-shell") || document.querySelector("#price-history .section-shell");
  if (!historyShell) return null;

  let panel = document.getElementById("manualPriceDatabase");
  if (panel) return panel;

  panel = document.createElement("section");
  panel.id = "manualPriceDatabase";
  panel.className = "manual-db-panel";
  panel.setAttribute("aria-label", "F1 Fantasy price history");
  panel.innerHTML = `
    <div class="manual-db-header">
      <div>
        <p>자동 연동 대신 레이스별 드라이버/컨스트럭터 가격을 직접 입력합니다.</p>
      </div>
      <div class="manual-db-actions">
        <label>
          <span>Race</span>
          <select id="priceRaceSelect"></select>
        </label>
        <div class="price-view-toggle" role="group" aria-label="Price history view mode">
          <button type="button" data-price-view="price" aria-pressed="true">Price</button>
          <button type="button" data-price-view="team" aria-pressed="false">Team</button>
          <button type="button" data-price-view="driver" aria-pressed="false">Driver</button>
        </div>
      </div>
    </div>
    <div class="manual-db-grid" id="priceDbGrid"></div>
  `;
  panel.querySelector(".manual-db-header > div:first-child")?.remove();
  const mount = document.getElementById("priceHistoryMount");
  (mount || historyShell).append(panel);
  return panel;
}

function renderPriceAssetGroup(kind, title, assets, raceKey) {
  return `
    <article class="price-db-card ${escapeAttr(kind)}">
      <header>
        <h4>${escapeHtml(title)}</h4>
      </header>
      <div class="price-db-list">
        ${assets.map((assetItem) => renderPriceAssetRow(kind, assetItem, raceKey)).join("")}
      </div>
    </article>
  `;
}

function renderPriceAssetRow(kind, assetItem, raceKey) {
  const record = getRacePriceRecord(raceKey, kind, assetItem.short);
  const currentValue = record.price ?? "";
  const meta = kind === "drivers" ? assetItem.constructor : "Constructor";
  const assetColor = getAssetDisplayColor(kind, assetItem);
  const priceText = currentValue === "" || currentValue === undefined ? "--" : formatMoney(currentValue);
  return `
    <div class="price-db-row" role="button" tabindex="0" data-points-kind="${escapeAttr(kind)}" data-points-code="${escapeAttr(assetItem.short)}">
      <span class="price-db-code" style="--asset-color: ${escapeAttr(assetColor)}">${escapeHtml(assetItem.short)}</span>
      <span class="price-db-name">
        <strong>${escapeHtml(assetItem.name)}</strong>
        <small>${escapeHtml(meta)}</small>
      </span>
      <span class="price-db-value">${escapeHtml(priceText)}</span>
    </div>
  `;
}

function getSortedPriceAssets(kind, assets, raceKey) {
  const indexedAssets = assets.map((assetItem, index) => ({ assetItem, index }));
  const priceFor = (assetItem) => getRacePriceRecord(raceKey, kind, assetItem.short).price;

  if (priceHistoryViewMode === "price") {
    return indexedAssets
      .sort((a, b) => {
        const aPrice = priceFor(a.assetItem);
        const bPrice = priceFor(b.assetItem);
        const aHasPrice = Number.isFinite(Number(aPrice));
        const bHasPrice = Number.isFinite(Number(bPrice));
        if (aHasPrice && bHasPrice && Number(bPrice) !== Number(aPrice)) return Number(bPrice) - Number(aPrice);
        if (aHasPrice !== bHasPrice) return aHasPrice ? -1 : 1;
        return a.index - b.index;
      })
      .map((item) => item.assetItem);
  }

  if (priceHistoryViewMode === "team") {
    return indexedAssets
      .sort((a, b) => getConstructorRankIndex(kind, a.assetItem) - getConstructorRankIndex(kind, b.assetItem) || a.index - b.index)
      .map((item) => item.assetItem);
  }

  if (priceHistoryViewMode === "driver") {
    return indexedAssets
      .sort((a, b) => getDriverRankIndex(kind, a.assetItem) - getDriverRankIndex(kind, b.assetItem) || a.index - b.index)
      .map((item) => item.assetItem);
  }

  return assets;
}

function getConstructorRankIndex(kind, assetItem) {
  const constructorName = kind === "drivers" ? assetItem.constructor : assetItem.name;
  const constructorAsset = findConstructorAsset(constructorName);
  const rankCode = constructorAsset?.short || assetItem.short;
  const liveRank = priceHistoryConstructorRankOrder.indexOf(rankCode);
  if (liveRank >= 0) return liveRank;
  const databaseRank = assetDatabase.constructors.findIndex((constructor) => constructor.short === rankCode);
  return databaseRank >= 0 ? databaseRank : 999;
}

function getDriverRankIndex(kind, assetItem) {
  if (kind === "constructors") return getConstructorRankIndex(kind, assetItem);
  const liveRank = priceHistoryDriverRankOrder.indexOf(assetItem.short);
  if (liveRank >= 0) return liveRank;
  const databaseRank = assetDatabase.drivers.findIndex((driver) => driver.short === assetItem.short);
  return databaseRank >= 0 ? databaseRank : 999;
}

function getAssetDisplayColor(kind, assetItem) {
  if (kind === "constructors") return assetItem.color || "#24e6d0";
  return findConstructorAsset(assetItem.constructor)?.color || "#24e6d0";
}

function bindDataHistoryEvents() {
  const historyPanel = document.getElementById("history");
  if (!historyPanel) return;

  historyPanel.addEventListener("change", (event) => {
    if (event.target.id !== "priceRaceSelect") return;
    priceHistorySelectedRaceKey = event.target.value;
    renderPriceDatabaseEditor();
  });

  historyPanel.addEventListener("click", (event) => {
    const historyButton = event.target.closest("[data-history-view]");
    if (historyButton) {
      dataHistoryViewMode = historyButton.dataset.historyView || "points";
      renderDataHistoryPanel();
      return;
    }

    const priceButton = event.target.closest("[data-price-view]");
    if (priceButton) {
      priceHistoryViewMode = priceButton.dataset.priceView || "price";
      renderPriceDatabaseEditor();
      return;
    }

    const pointsRow = event.target.closest("[data-points-kind][data-points-code]");
    if (!pointsRow) return;
    openPointsHistoryDialog(pointsRow.dataset.pointsKind, pointsRow.dataset.pointsCode);
  });

  historyPanel.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const pointsRow = event.target.closest("[data-points-kind][data-points-code]");
    if (!pointsRow) return;
    event.preventDefault();
    openPointsHistoryDialog(pointsRow.dataset.pointsKind, pointsRow.dataset.pointsCode);
  });
}

function openPointsHistoryDialog(kind, code) {
  const normalizedKind = kind === "constructors" ? "constructors" : "drivers";
  const assetItem = getPointsHistoryAsset(normalizedKind, code);
  if (!assetItem) return;

  const values = getPointsHistoryValues(normalizedKind, assetItem.short);
  const total = values.reduce((sum, value) => sum + Number(value || 0), 0);
  const average = values.length ? total / values.length : 0;
  const assetColor = getAssetDisplayColor(normalizedKind, assetItem);
  const meta = normalizedKind === "drivers" ? assetItem.constructor : "Constructor";
  const rounds = Array.isArray(FANTASY_POINTS_HISTORY.rounds) ? FANTASY_POINTS_HISTORY.rounds : [];

  document.querySelector(".points-history-backdrop")?.remove();
  const backdrop = document.createElement("div");
  backdrop.className = "points-history-backdrop";
  backdrop.innerHTML = `
    <section class="points-history-modal" role="dialog" aria-modal="true" aria-label="${escapeAttr(assetItem.name)} points history" style="--asset-color: ${escapeAttr(assetColor)}">
      <header>
        <div>
          <span class="price-db-code">${escapeHtml(assetItem.short)}</span>
          <div>
            <strong>${escapeHtml(assetItem.name)}</strong>
            <small>${escapeHtml(meta)}</small>
          </div>
        </div>
        <button type="button" data-action="close-points-history">Close</button>
      </header>
      <div class="points-history-modal-summary">
        <div><span>TOT.</span><strong>${escapeHtml(formatPlainPoint(total))}</strong></div>
        <div><span>AVG</span><strong>${escapeHtml(average.toFixed(1))}</strong></div>
        <div><span>ROUNDS</span><strong>${escapeHtml(String(values.length))}</strong></div>
      </div>
      <div class="points-history-modal-list">
        ${rounds.map((round, index) => renderPointsHistoryDialogRound(round, values[index])).join("")}
      </div>
    </section>
  `;
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop || event.target.closest("[data-action='close-points-history']")) {
      backdrop.remove();
    }
  });
  document.body.append(backdrop);
}

function getPointsHistoryAsset(kind, code) {
  const source = kind === "constructors" ? assetDatabase.constructors : assetDatabase.drivers;
  return source.find((assetItem) => assetItem.short === code);
}

function getPointsHistoryValues(kind, code) {
  const source = kind === "constructors" ? FANTASY_POINTS_HISTORY.constructors : FANTASY_POINTS_HISTORY.drivers;
  const values = source?.[code];
  return Array.isArray(values) ? values : [];
}

function renderPointsHistoryDialogRound(round, value) {
  const hasValue = Number.isFinite(Number(value));
  const numericValue = hasValue ? Number(value) : 0;
  const stateClass = numericValue > 0 ? "positive" : numericValue < 0 ? "negative" : "neutral";
  return `
    <div class="points-history-modal-round ${stateClass}">
      <span>${escapeHtml(getPointsRoundLabel(round))}</span>
      <strong>${hasValue ? escapeHtml(formatCompactPoint(numericValue)) : "--"}</strong>
    </div>
  `;
}

function bindBestTeamEvents() {
  const panel = document.getElementById("best-team");
  if (!panel) return;
  panel.addEventListener("change", (event) => {
    if (event.target.id === "bestTeamRaceSelect") {
      bestTeamState.raceKey = event.target.value;
      renderBestTeamPanel(true);
    }
  });
  panel.addEventListener("input", (event) => {
    if (event.target.id !== "bestTeamBudgetInput") return;
    bestTeamState.budgetLimit = event.target.value;
    renderBestTeamResultMount();
  });
  panel.addEventListener("click", (event) => {
    const modeButton = event.target.closest("[data-best-team-mode]");
    if (!modeButton) return;
    bestTeamState.mode = modeButton.dataset.bestTeamMode === "budget" ? "budget" : "ll";
    renderBestTeamModeControls();
    renderBestTeamResultMount();
  });
  panel.addEventListener("dragstart", handleBestTeamDragStart);
  panel.addEventListener("dragover", handleBestTeamDragOver);
  panel.addEventListener("dragleave", handleBestTeamDragLeave);
  panel.addEventListener("drop", handleBestTeamDrop);
  panel.addEventListener("dragend", handleBestTeamDragEnd);
}

function renderBestTeamPanel(force = false) {
  const mount = document.getElementById("bestTeamMount");
  if (!mount) return;
  const panel = document.getElementById("best-team");
  if (!force && mount.dataset.rendered === "true" && panel && !panel.classList.contains("active")) return;

  const raceOptions = getScoredBestTeamRaceOptions();
  if (!raceOptions.length) {
    mount.dataset.rendered = "true";
    mount.innerHTML = `
      <article class="simple-card best-team-empty">
        <h3>Best Team</h3>
        <p>No completed race points are available yet.</p>
      </article>
    `;
    return;
  }

  if (!bestTeamState.raceKey || !raceOptions.some((race) => race.key === bestTeamState.raceKey)) {
    bestTeamState.raceKey = raceOptions[raceOptions.length - 1].key;
  }

  const activeRace = raceOptions.find((race) => race.key === bestTeamState.raceKey) || raceOptions[raceOptions.length - 1];
  const hasPriceData = hasBestTeamPriceData(activeRace);

  mount.dataset.rendered = "true";
  mount.innerHTML = `
    <div class="best-team-controls">
      <label>
        <span>Race</span>
        <select id="bestTeamRaceSelect">
          ${raceOptions.map((race) => `<option value="${escapeAttr(race.key)}">${escapeHtml(race.label)}</option>`).join("")}
        </select>
      </label>
      <div class="best-team-mode-toggle" role="group" aria-label="Best team mode">
        <button type="button" data-best-team-mode="ll">LL</button>
        <button type="button" data-best-team-mode="budget">Budget</button>
      </div>
      <label class="best-team-budget-field">
        <span>Budget limit</span>
        <input id="bestTeamBudgetInput" type="number" min="0" step="0.1" value="${escapeAttr(bestTeamState.budgetLimit ?? "")}" placeholder="118.0">
      </label>
      <div class="best-team-note">
        <strong>${escapeHtml(activeRace.label)}</strong>
        <span>${hasPriceData ? "Price data available" : "No price data for budget-limited search"}</span>
      </div>
    </div>
    <div class="best-team-stage" id="bestTeamResultMount"></div>
  `;
  const select = document.getElementById("bestTeamRaceSelect");
  if (select) select.value = activeRace.key;
  renderBestTeamModeControls();
  renderBestTeamResultMount();
}

function renderBestTeamModeControls() {
  document.querySelectorAll("[data-best-team-mode]").forEach((button) => {
    const isActive = button.dataset.bestTeamMode === bestTeamState.mode;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  const budgetField = document.getElementById("bestTeamBudgetInput");
  if (budgetField) budgetField.disabled = bestTeamState.mode !== "budget";
}

function renderBestTeamResultMount() {
  const mount = document.getElementById("bestTeamResultMount");
  if (!mount) return;
  const context = getBestTeamContext();
  if (!context) {
    mount.innerHTML = renderBestTeamStageUnavailable("No completed race points are available yet.");
    return;
  }

  const { activeRace, hasPriceData, drivers, constructors } = context;
  const isBudgetMode = bestTeamState.mode === "budget";
  const budgetNumber = nullableNumber(bestTeamState.budgetLimit, null);
  const lineup = isBudgetMode && hasPriceData && budgetNumber !== null
    ? calculateBestTeamLineup(drivers, constructors, budgetNumber)
    : calculateBestTeamLineup(drivers, constructors, Infinity);

  if (isBudgetMode && !hasPriceData) {
    mount.innerHTML = renderBestTeamStageUnavailable("Budget mode needs race-time price data for this round.");
    return;
  }

  if (isBudgetMode && budgetNumber === null) {
    mount.innerHTML = renderBestTeamStageUnavailable("Enter a budget limit to search possible teams.");
    return;
  }

  if (!lineup) {
    mount.innerHTML = renderBestTeamStageUnavailable("No valid team can be built under this budget.");
    return;
  }

  const title = isBudgetMode ? `Budget Best ${formatMoney(budgetNumber)}` : "LL Best Team";
  const subtitle = isBudgetMode ? "Best possible team under selected cost cap" : "Limitless-style best team after race results";
  mount.innerHTML = `
    ${renderBestTeamVirtualCard(title, subtitle, lineup, activeRace)}
    ${renderBestTeamPointsPanel(lineup, isBudgetMode ? budgetNumber : Infinity)}
  `;
}

function getBestTeamContext() {
  const raceOptions = getScoredBestTeamRaceOptions();
  if (!raceOptions.length) return null;
  if (!bestTeamState.raceKey || !raceOptions.some((race) => race.key === bestTeamState.raceKey)) {
    bestTeamState.raceKey = raceOptions[raceOptions.length - 1].key;
  }
  const activeRace = raceOptions.find((race) => race.key === bestTeamState.raceKey) || raceOptions[raceOptions.length - 1];
  return {
    activeRace,
    hasPriceData: hasBestTeamPriceData(activeRace),
    drivers: getBestTeamAssetRows("drivers", activeRace),
    constructors: getBestTeamAssetRows("constructors", activeRace),
  };
}

function getScoredBestTeamRaceOptions() {
  const rounds = Array.isArray(FANTASY_POINTS_HISTORY.rounds) ? FANTASY_POINTS_HISTORY.rounds : [];
  const raceOptions = getRaceOptions();
  return rounds
    .map((round, index) => {
      const roundNumber = Number(round.round) || index + 1;
      const raceOption = raceOptions.find((race) => Number(race.event?.round) === roundNumber);
      const key = raceOption?.key || `points-round-${String(roundNumber).padStart(2, "0")}`;
      const label = raceOption?.label || getPointsRoundLabel(round);
      return { key, raceKey: raceOption?.key || key, label, round, roundNumber, index, event: raceOption?.event };
    })
    .filter((race) => isBestTeamRoundScored(race.index));
}

function isBestTeamRoundScored(roundIndex) {
  const driverCount = Object.values(FANTASY_POINTS_HISTORY.drivers || {})
    .filter((values) => Number.isFinite(Number(values?.[roundIndex]))).length;
  const constructorCount = Object.values(FANTASY_POINTS_HISTORY.constructors || {})
    .filter((values) => Number.isFinite(Number(values?.[roundIndex]))).length;
  return driverCount >= 5 && constructorCount >= 2;
}

function hasBestTeamPriceData(race) {
  const raceRecord = priceDatabase.races?.[race.raceKey];
  if (!raceRecord) return false;
  const driverPrices = Object.values(raceRecord.drivers || {}).filter((record) => Number.isFinite(Number(record.price))).length;
  const constructorPrices = Object.values(raceRecord.constructors || {}).filter((record) => Number.isFinite(Number(record.price))).length;
  return driverPrices >= 5 && constructorPrices >= 2;
}

function getBestTeamAssetRows(kind, race) {
  const source = kind === "constructors" ? assetDatabase.constructors : assetDatabase.drivers;
  const values = kind === "constructors" ? FANTASY_POINTS_HISTORY.constructors : FANTASY_POINTS_HISTORY.drivers;
  return source
    .map((assetItem) => {
      const points = nullableNumber(values?.[assetItem.short]?.[race.index], null);
      const price = nullableNumber(getRacePriceRecord(race.raceKey, kind, assetItem.short).price, null);
      return {
        ...assetItem,
        kind,
        role: kind === "constructors" ? "constructor" : "driver",
        points,
        price,
        priceChange: 0,
        image: kind === "constructors" ? constructorImageByShort[assetItem.short] : driverImageByShort[assetItem.short],
        color: getAssetDisplayColor(kind, assetItem),
        meta: kind === "constructors" ? "Constructor" : assetItem.constructor,
      };
    })
    .filter((assetItem) => assetItem.points !== null);
}

function calculateBestTeamLineup(drivers, constructors, budgetLimit = Infinity) {
  const driverRows = drivers.filter((asset) => Number.isFinite(Number(asset.points)));
  const constructorRows = constructors.filter((asset) => Number.isFinite(Number(asset.points)));
  if (driverRows.length < 5 || constructorRows.length < 2) return null;

  let best = null;
  for (let a = 0; a < driverRows.length - 4; a += 1) {
    for (let b = a + 1; b < driverRows.length - 3; b += 1) {
      for (let c = b + 1; c < driverRows.length - 2; c += 1) {
        for (let d = c + 1; d < driverRows.length - 1; d += 1) {
          for (let e = d + 1; e < driverRows.length; e += 1) {
            const driverTeam = [driverRows[a], driverRows[b], driverRows[c], driverRows[d], driverRows[e]];
            const driverScore = driverTeam.reduce((sum, asset) => sum + toNumber(asset.points), 0);
            const captain = driverTeam.reduce((bestAsset, asset) => toNumber(asset.points) > toNumber(bestAsset.points) ? asset : bestAsset, driverTeam[0]);
            const captainBonus = toNumber(captain.points);
            const driverCost = driverTeam.reduce((sum, asset) => sum + toNumber(asset.price), 0);

            for (let x = 0; x < constructorRows.length - 1; x += 1) {
              for (let y = x + 1; y < constructorRows.length; y += 1) {
                const constructorTeam = [constructorRows[x], constructorRows[y]];
                const constructorScore = constructorTeam.reduce((sum, asset) => sum + toNumber(asset.points), 0);
                const constructorCost = constructorTeam.reduce((sum, asset) => sum + toNumber(asset.price), 0);
                const cost = driverCost + constructorCost;
                if (Number.isFinite(budgetLimit) && cost > budgetLimit + 0.0001) continue;
                const score = driverScore + captainBonus + constructorScore;
                const candidate = { drivers: driverTeam, constructors: constructorTeam, captain, score, cost, driverScore, constructorScore, captainBonus };
                if (isBetterBestTeamCandidate(candidate, best)) best = candidate;
              }
            }
          }
        }
      }
    }
  }
  return best;
}

function isBetterBestTeamCandidate(candidate, currentBest) {
  if (!currentBest) return true;
  if (candidate.score !== currentBest.score) return candidate.score > currentBest.score;
  if (candidate.cost !== currentBest.cost) return candidate.cost < currentBest.cost;
  return candidate.captain.short < currentBest.captain.short;
}

function renderBestTeamVirtualCard(title, subtitle, lineup, activeRace) {
  const orderedDrivers = applyBestTeamDisplayOrder("drivers", lineup.drivers);
  const orderedConstructors = applyBestTeamDisplayOrder("constructors", lineup.constructors);
  const virtualTeam = {
    key: "best",
    tag: bestTeamState.mode === "budget" ? "BT" : "LL",
    tagClass: "builder",
    name: title,
    costCap: Number.isFinite(lineup.cost) ? lineup.cost : 0,
    drivers: orderedDrivers.map((asset) => createBestTeamFantasyAsset(asset, asset.short === lineup.captain.short, activeRace.raceKey)),
    constructors: orderedConstructors.map((asset) => createBestTeamFantasyAsset(asset, false, activeRace.raceKey)),
  };
  return `
    <article class="fantasy-team-card best-team-virtual-card">
      <header class="fantasy-team-header">
        <div class="fantasy-team-title">
          <span class="fantasy-team-tag ${escapeAttr(virtualTeam.tagClass)}">${escapeHtml(virtualTeam.tag)}</span>
          <h3>${escapeHtml(virtualTeam.name)}</h3>
        </div>
        <div class="fantasy-transfer-readout">
          <span>${escapeHtml(activeRace.label)}</span>
          <strong>${escapeHtml(formatPoints(lineup.score))}</strong>
        </div>
      </header>
      <section class="fantasy-roster">
        <div class="fantasy-driver-grid">
          ${virtualTeam.drivers.map((item, index) => renderBestTeamFantasyAsset(item, "drivers", index)).join("")}
        </div>
        <div class="fantasy-divider"></div>
        <div class="fantasy-constructor-grid">
          ${virtualTeam.constructors.map((item, index) => renderBestTeamFantasyAsset(item, "constructors", index)).join("")}
        </div>
      </section>
      <footer class="fantasy-team-footer">
        <div class="fantasy-team-footer-data">
          <div>
            <span>Total Cost</span>
            <strong>${escapeHtml(formatMoney(lineup.cost))}</strong>
          </div>
          <div>
            <span>2X Driver</span>
            <strong>${escapeHtml(lineup.captain.short)}</strong>
          </div>
        </div>
      </footer>
    </article>
  `;
}

function renderBestTeamFantasyAsset(item, group, index) {
  const html = renderFantasyAsset(item, item.role === "constructor" ? "constructor" : "", "", group, index);
  return html
    .replace("<article", `<article data-best-team-asset="true" data-best-team-group="${escapeAttr(group)}" data-best-team-index="${escapeAttr(index)}"`)
    .replace('draggable="false"', 'draggable="true"');
}

function createBestTeamFantasyAsset(asset, captain = false, marketRaceKey = "") {
  return {
    ...fantasyAsset(
    asset.role,
    asset.name,
    asset.meta,
    asset.price,
    asset.priceChange ?? 0,
    asset.image,
    captain,
    asset.color || "#24e6d0"
    ),
    // Best Team must use the selected completed race's market, not today's active market.
    marketRaceKey,
  };
}

function renderBestTeamPointsPanel(lineup, budgetLimit) {
  const rows = [
    ...applyBestTeamDisplayOrder("drivers", lineup.drivers)
      .map((asset) => ({ ...asset, captain: asset.short === lineup.captain.short })),
    ...applyBestTeamDisplayOrder("constructors", lineup.constructors)
      .map((asset) => ({ ...asset, captain: false })),
  ];
  return `
    <aside class="best-team-points-panel">
      <header>
        <div>
          <span>${bestTeamState.mode === "budget" ? "Budget mode" : "Limitless mode"}</span>
          <h3>Points Breakdown</h3>
        </div>
        <strong>${escapeHtml(formatPoints(lineup.score))}</strong>
      </header>
      <div class="best-team-points-summary">
        <div><span>Base</span><strong>${escapeHtml(formatPoints(lineup.driverScore + lineup.constructorScore))}</strong></div>
        <div><span>2X Bonus</span><strong>${escapeHtml(formatSignedPoints(lineup.captainBonus))}</strong></div>
        <div><span>Cost</span><strong>${escapeHtml(formatMoney(lineup.cost))}</strong></div>
        <div><span>Limit</span><strong>${Number.isFinite(budgetLimit) ? escapeHtml(formatMoney(budgetLimit)) : "Unlimited"}</strong></div>
      </div>
      <div class="best-team-points-list">
        ${rows.map((asset) => renderBestTeamPointsRow(asset)).join("")}
      </div>
    </aside>
  `;
}

function renderBestTeamPointsRow(asset) {
  const basePoints = toNumber(asset.points);
  const displayPoints = asset.captain ? basePoints * 2 : basePoints;
  return `
    <div class="best-team-points-row ${asset.captain ? "captain" : ""}" style="--asset-color: ${escapeAttr(asset.color || "#24e6d0")}">
      <span class="price-db-code">${escapeHtml(asset.short)}</span>
      <strong>${escapeHtml(asset.name)}</strong>
      <small>${escapeHtml(asset.captain ? `2X ${formatPoints(basePoints)} + ${formatPoints(basePoints)}` : asset.role === "constructor" ? "Constructor" : asset.meta || "")}</small>
      <em>${escapeHtml(formatPoints(displayPoints))}</em>
    </div>
  `;
}

function applyBestTeamDisplayOrder(group, assets) {
  const order = Array.isArray(bestTeamState.order?.[group]) ? bestTeamState.order[group] : [];
  if (!order.length) return assets;
  const indexByShort = new Map(order.map((short, index) => [short, index]));
  return assets
    .slice()
    .sort((a, b) => {
      const aIndex = indexByShort.has(a.short) ? indexByShort.get(a.short) : 999 + assets.indexOf(a);
      const bIndex = indexByShort.has(b.short) ? indexByShort.get(b.short) : 999 + assets.indexOf(b);
      return aIndex - bIndex;
    });
}

function syncBestTeamOrder(group, assets) {
  if (!bestTeamState.order || typeof bestTeamState.order !== "object") bestTeamState.order = { drivers: [], constructors: [] };
  const currentCodes = assets.map((asset) => asset.short);
  const existing = Array.isArray(bestTeamState.order[group]) ? bestTeamState.order[group] : [];
  bestTeamState.order[group] = [
    ...existing.filter((code) => currentCodes.includes(code)),
    ...currentCodes.filter((code) => !existing.includes(code)),
  ];
}

function handleBestTeamDragStart(event) {
  const asset = event.target.closest("[data-best-team-asset]");
  if (!asset) return;
  event.stopPropagation();
  bestTeamDragState = {
    group: asset.dataset.bestTeamGroup,
    index: Number(asset.dataset.bestTeamIndex),
  };
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("application/json", JSON.stringify(bestTeamDragState));
  asset.classList.add("dragging");
}

function handleBestTeamDragOver(event) {
  const asset = event.target.closest("[data-best-team-asset]");
  if (!asset || asset.classList.contains("dragging")) return;
  const source = readBestTeamDragData(event);
  if (!source || source.group !== asset.dataset.bestTeamGroup) return;
  event.preventDefault();
  asset.classList.add("drag-over");
}

function handleBestTeamDragLeave(event) {
  event.target.closest("[data-best-team-asset]")?.classList.remove("drag-over");
}

function handleBestTeamDrop(event) {
  const target = event.target.closest("[data-best-team-asset]");
  if (!target) return;
  const source = readBestTeamDragData(event);
  if (!source || source.group !== target.dataset.bestTeamGroup) return;
  event.preventDefault();
  document.querySelectorAll("[data-best-team-asset].drag-over").forEach((asset) => asset.classList.remove("drag-over"));
  reorderBestTeamDisplayAssets(source.group, source.index, Number(target.dataset.bestTeamIndex));
  bestTeamDragState = null;
}

function handleBestTeamDragEnd() {
  bestTeamDragState = null;
  document.querySelectorAll("[data-best-team-asset].dragging, [data-best-team-asset].drag-over").forEach((asset) => {
    asset.classList.remove("dragging", "drag-over");
  });
}

function readBestTeamDragData(event) {
  if (bestTeamDragState) return bestTeamDragState;
  try {
    return JSON.parse(event.dataTransfer.getData("application/json") || "null");
  } catch (error) {
    return null;
  }
}

function reorderBestTeamDisplayAssets(group, sourceIndex, targetIndex) {
  if (sourceIndex === targetIndex) return;
  const context = getBestTeamContext();
  if (!context) return;
  const isDrivers = group === "drivers";
  const assets = isDrivers ? context.drivers : context.constructors;
  const isBudgetMode = bestTeamState.mode === "budget";
  const budgetNumber = nullableNumber(bestTeamState.budgetLimit, null);
  const lineup = isBudgetMode && context.hasPriceData && budgetNumber !== null
    ? calculateBestTeamLineup(context.drivers, context.constructors, budgetNumber)
    : calculateBestTeamLineup(context.drivers, context.constructors, Infinity);
  if (!lineup) return;
  const currentAssets = isDrivers ? lineup.drivers : lineup.constructors;
  syncBestTeamOrder(group, currentAssets);
  const list = bestTeamState.order[group];
  if (!Array.isArray(list) || sourceIndex < 0 || targetIndex < 0 || sourceIndex >= list.length || targetIndex >= list.length) return;
  const [moved] = list.splice(sourceIndex, 1);
  list.splice(targetIndex, 0, moved);
  renderBestTeamResultMount();
}

function renderBestTeamStageUnavailable(message) {
  return `
    <article class="best-team-card unavailable best-team-stage-message">
      <header>
        <div>
          <span>Best Team</span>
          <h3>No lineup</h3>
        </div>
        <strong>--</strong>
      </header>
      <p>${escapeHtml(message)}</p>
    </article>
  `;
}

function renderBestTeamResultCard(title, subtitle, lineup, isLimitless) {
  if (!lineup) return renderBestTeamUnavailableCard(title, "No valid lineup can be formed for this round.");
  return `
    <article class="best-team-card ${isLimitless ? "limitless" : "budget"}">
      <header>
        <div>
          <span>${escapeHtml(subtitle)}</span>
          <h3>${escapeHtml(title)}</h3>
        </div>
        <strong>${escapeHtml(formatPoints(lineup.score))}</strong>
      </header>
      <div class="best-team-scoreline">
        <div><span>Cost</span><strong>${escapeHtml(lineup.cost ? formatMoney(lineup.cost) : "--")}</strong></div>
        <div><span>2X</span><strong>${escapeHtml(lineup.captain.short)} ${escapeHtml(formatSignedPoints(lineup.captainBonus))}</strong></div>
        <div><span>Base</span><strong>${escapeHtml(formatPoints(lineup.driverScore + lineup.constructorScore))}</strong></div>
      </div>
      <div class="best-team-roster">
        <section>
          <h4>Drivers</h4>
          ${lineup.drivers
            .slice()
            .sort((a, b) => toNumber(b.points) - toNumber(a.points))
            .map((asset) => renderBestTeamAssetRow(asset, asset.short === lineup.captain.short))
            .join("")}
        </section>
        <section>
          <h4>Constructors</h4>
          ${lineup.constructors
            .slice()
            .sort((a, b) => toNumber(b.points) - toNumber(a.points))
            .map((asset) => renderBestTeamAssetRow(asset, false))
            .join("")}
        </section>
      </div>
    </article>
  `;
}

function renderBestTeamAssetRow(asset, captain = false) {
  return `
    <div class="best-team-asset" style="--asset-color: ${escapeAttr(asset.color || "#24e6d0")}">
      <span class="price-db-code">${escapeHtml(asset.short)}</span>
      <strong>${escapeHtml(asset.name)}</strong>
      <small>${escapeHtml(captain ? "2X" : asset.meta || "")}</small>
      <em>${escapeHtml(formatPoints(asset.points))}</em>
      <b>${asset.price === null ? "--" : escapeHtml(formatMoney(asset.price))}</b>
    </div>
  `;
}

function renderBestTeamUnavailableCard(title, message) {
  return `
    <article class="best-team-card unavailable">
      <header>
        <div>
          <span>Unavailable</span>
          <h3>${escapeHtml(title)}</h3>
        </div>
        <strong>--</strong>
      </header>
      <p>${escapeHtml(message)}</p>
    </article>
  `;
}

function getRaceOptions() {
  const races = F1_CALENDAR.filter((event) => event.type === "race");
  return races.map((event) => ({
    key: getRaceKey(event),
    label: `R${String(event.round).padStart(2, "0")} ${event.shortName}`,
    event,
  }));
}

function getDefaultPriceRaceKey() {
  const target = getCalendarTarget(new Date());
  const pricedRaceKeys = Object.keys(FANTASY_PRICE_HISTORY?.races || {});
  if (target?.event?.type === "race") {
    const targetKey = getRaceKey(target.event);
    if (pricedRaceKeys.includes(targetKey)) return targetKey;
  }
  if (pricedRaceKeys.length) {
    const raceOptions = getRaceOptions();
    const orderedPricedKeys = raceOptions
      .map((race) => race.key)
      .filter((key) => pricedRaceKeys.includes(key));
    return orderedPricedKeys[orderedPricedKeys.length - 1] || pricedRaceKeys[pricedRaceKeys.length - 1];
  }
  if (target?.event?.type === "race") return getRaceKey(target.event);
  return getRaceOptions()[0]?.key || "";
}

function getActiveFantasyRaceKey() {
  const raceOptions = getRaceOptions();
  const activeKey = state.fantasyRace?.activeRaceKey;
  if (activeKey && raceOptions.some((race) => race.key === activeKey)) return activeKey;
  return "round-09-britishgp";
}

function getActivePriceRaceKey() {
  const pricedRaceKeys = Object.keys(priceDatabase?.races || FANTASY_PRICE_HISTORY?.races || {});
  const activeFantasyKey = getActiveFantasyRaceKey();
  if (activeFantasyKey && pricedRaceKeys.includes(activeFantasyKey)) return activeFantasyKey;
  const activePriceKey = priceDatabase?.activeRaceKey;
  if (activePriceKey && pricedRaceKeys.includes(activePriceKey)) return activePriceKey;
  const defaultPriceKey = getDefaultPriceRaceKey();
  if (defaultPriceKey && pricedRaceKeys.includes(defaultPriceKey)) return defaultPriceKey;
  return pricedRaceKeys[pricedRaceKeys.length - 1] || activeFantasyKey || "";
}

function getPreviousPriceRaceKey(activeRaceKey = getActivePriceRaceKey()) {
  const pricedRaceKeys = Object.keys(priceDatabase?.races || {});
  const raceOptions = getRaceOptions();
  const activeIndex = raceOptions.findIndex((race) => race.key === activeRaceKey);
  if (activeIndex > 0) {
    for (let index = activeIndex - 1; index >= 0; index -= 1) {
      if (pricedRaceKeys.includes(raceOptions[index].key)) return raceOptions[index].key;
    }
  }
  const pricedIndex = pricedRaceKeys.indexOf(activeRaceKey);
  return pricedIndex > 0 ? pricedRaceKeys[pricedIndex - 1] : "";
}

function getFantasyAssetMarketSnapshot(item) {
  const assetItem = normalizeFantasyAsset(item);
  const short = assetItem.short || inferFantasyShort(assetItem.name);
  const kind = assetItem.role === "constructor" ? "constructors" : "drivers";
  const requestedRaceKey = assetItem.marketRaceKey;
  const activeRaceKey = requestedRaceKey && priceDatabase.races?.[requestedRaceKey]
    ? requestedRaceKey
    : getActivePriceRaceKey();
  const previousRaceKey = getPreviousPriceRaceKey(activeRaceKey);
  const currentRecord = getRacePriceRecord(activeRaceKey, kind, short);
  const previousRecord = previousRaceKey ? getRacePriceRecord(previousRaceKey, kind, short) : {};
  const currentPrice = nullableNumber(currentRecord.price, nullableNumber(assetItem.price, null));
  const previousPrice = nullableNumber(previousRecord.price, null);
  const priceChange = currentPrice !== null && previousPrice !== null
    ? Math.round((currentPrice - previousPrice) * 10) / 10
    : toNumber(assetItem.priceChange);
  return {
    ...assetItem,
    price: currentPrice,
    priceChange,
    activePriceRaceKey: activeRaceKey,
    previousPriceRaceKey: previousRaceKey,
  };
}

function getActiveFantasyRaceOption() {
  const activeKey = getActiveFantasyRaceKey();
  return getRaceOptions().find((race) => race.key === activeKey);
}

function advanceActiveFantasyRace(record) {
  const raceOptions = getRaceOptions();
  const index = raceOptions.findIndex((race) => race.key === record.raceKey);
  const nextRace = index >= 0 ? raceOptions[index + 1] : null;
  if (!state.fantasyRace || typeof state.fantasyRace !== "object") state.fantasyRace = {};
  if (nextRace) state.fantasyRace.activeRaceKey = nextRace.key;
}

function getRaceKey(event) {
  return `round-${String(event.round).padStart(2, "0")}-${normalizeLookup(event.shortName || event.country)}`;
}

function getRacePriceRecord(raceKey, kind, code) {
  const raceRecord = priceDatabase.races[raceKey] || {};
  return raceRecord[kind]?.[code] || {};
}

function updatePriceDbStatus(message = "") {
  const status = document.getElementById("priceDbStatus");
  if (!status) return;
  status.textContent = message;
}

function getFilledPriceCount(raceKey, kind) {
  const raceRecord = priceDatabase.races[raceKey] || {};
  return Object.values(raceRecord[kind] || {}).filter((record) => record.price !== undefined && record.price !== "").length;
}

function renderFantasyTeam(team) {
  const transferDisplay = getFantasyTeamTransferDisplay(team);
  return `
    <article class="fantasy-team-card ${escapeAttr(team.key)}" data-fantasy-team-key="${escapeAttr(team.key)}">
      <header class="fantasy-team-header">
        <div class="fantasy-team-title">
          <span class="fantasy-team-tag ${escapeAttr(team.tagClass)}">${escapeHtml(team.tag)}</span>
          <h3>${escapeHtml(team.name)}</h3>
        </div>
        <div class="fantasy-transfer-readout">
          <span>${escapeHtml(transferDisplay.label)}</span>
          <strong class="${transferDisplay.additionalTransfers > 0 ? "negative" : ""}">${escapeHtml(transferDisplay.value)}</strong>
        </div>
      </header>
      <section class="fantasy-roster">
        <div class="fantasy-driver-grid">
          ${team.drivers.map((item, index) => renderFantasyAsset(item, "", team.key, "drivers", index)).join("")}
        </div>
        <div class="fantasy-divider"></div>
        <div class="fantasy-constructor-grid">
          ${team.constructors.map((item, index) => renderFantasyAsset(item, "constructor", team.key, "constructors", index)).join("")}
        </div>
      </section>
      <footer class="fantasy-team-footer">
        <div class="fantasy-team-footer-data">
          <div>
            <span>Cost Cap</span>
            <strong>${escapeHtml(getFantasyTeamActiveChip(team) === "LL" ? "Unlimited" : formatMoney(team.costCap))}</strong>
          </div>
          ${renderFantasyTeamChipGrid(team)}
        </div>
        <button type="button" class="manage-team-button" data-action="manage-fantasy-team" data-team-key="${escapeAttr(team.key)}">Manage Team</button>
      </footer>
      ${renderFantasyTeamInfo(team)}
    </article>
  `;
}

function renderFantasyTeamInfo(team) {
  const changes = getFantasyTeamAssetChanges(team);
  return `
    <section class="fantasy-team-info" aria-label="${escapeAttr(team.name)} team info">
      <div class="fantasy-team-budget-line">
        <span>Budget:</span>
        <strong>${escapeHtml(formatMoney(calculateFantasyTeamWorkingBudget(team)))}</strong>
      </div>
      <div class="fantasy-team-change-list">
        ${changes.length
          ? changes.map((change) => `<span>${escapeHtml(change)}</span>`).join("")
          : `<span>No asset changes</span>`}
      </div>
    </section>
  `;
}

function calculateFantasyTeamWorkingBudget(team) {
  const selectedTotal = [...(team.drivers || []), ...(team.constructors || [])]
    .map((item) => getFantasyAssetMarketSnapshot(item))
    .reduce((sum, item) => sum + toNumber(item.price), 0);
  const remaining = getFantasyTeamActiveChip(team) === "LL" ? 0 : toNumber(team.costCap);
  return selectedTotal + remaining;
}

function getFantasyTeamAssetChanges(team) {
  const baseline = getFantasyTeamBaselineCodes(team);
  const previousCodes = [...(baseline.drivers || []), ...(baseline.constructors || [])];
  const currentCodes = [
    ...(team.drivers || []).map((item) => normalizeFantasyAsset(item).short),
    ...(team.constructors || []).map((item) => normalizeFantasyAsset(item).short),
  ].filter(Boolean);

  const removed = previousCodes.filter((code) => !currentCodes.includes(code));
  const added = currentCodes.filter((code) => !previousCodes.includes(code));
  const pairCount = Math.max(removed.length, added.length);
  return Array.from({ length: pairCount }, (_, index) => {
    const from = removed[index];
    const to = added[index];
    if (from && to) return `${from} ▶ ${to}`;
    if (from) return `${from} ▶ --`;
    return `-- ▶ ${to}`;
  });
}

function renderFantasyAsset(item, layout = "", teamKey = "", group = "", index = 0) {
  const assetItem = getFantasyAssetMarketSnapshot(item);
  const imagePath = assetItem.role === "constructor"
    ? `/public/assets/constructors/${assetItem.image}`
    : `/public/assets/drivers/${assetItem.image}`;
  const delta = toNumber(assetItem.priceChange);
  const shortCode = assetItem.short || inferFantasyShort(assetItem.name);
  const arrow = formatFantasyArrow(delta);
  const fantasyColor = assetItem.color || "#24e6d0";
  const legacyColorClass = ["teal", "blue", "red"].includes(assetItem.color) ? ` color-${assetItem.color}` : "";
  const priceText = nullableNumber(assetItem.price, null) === null ? "--" : formatMoney(assetItem.price);
  return `
    <article class="fantasy-asset ${escapeAttr(assetItem.role)} ${escapeAttr(layout)}${escapeAttr(legacyColorClass)}" draggable="${teamKey ? "true" : "false"}" data-team-key="${escapeAttr(teamKey)}" data-asset-group="${escapeAttr(group)}" data-asset-index="${escapeAttr(index)}" style="--fantasy-color: ${escapeAttr(fantasyColor)}">
      <div class="fantasy-image-band">
        ${assetItem.captain ? `<span class="fantasy-captain">2X</span>` : ""}
        ${assetItem.tripleCaptain ? `<span class="fantasy-captain fantasy-triple">X3</span>` : ""}
        <img src="${escapeAttr(imagePath)}" alt="${escapeAttr(assetItem.name)}" decoding="async">
      </div>
      <div class="fantasy-asset-strip" title="${escapeAttr(assetItem.name)}">
        <span class="fantasy-code">${escapeHtml(shortCode)}</span>
        <strong>${escapeHtml(priceText)}</strong>
        <span class="fantasy-arrow ${escapeAttr(arrow.className)}">${escapeHtml(arrow.symbol)}</span>
      </div>
    </article>
  `;
}

function renderFantasyTeamChipGrid(team) {
  const chips = ensureFantasyTeamChips(team);
  const activeChip = getFantasyTeamActiveChip(team);
  return `
    <div class="fantasy-chip-grid" aria-label="${escapeAttr(team.name)} chip status">
      ${fantasyChipOrder.map((code) => {
        const definition = fantasyChipDefinitions[code];
        const status = chips[code] || {};
        const isUsed = Boolean(status.isUsed);
        const isActive = activeChip === code;
        const disabled = isUsed;
        const title = isUsed
          ? `${definition.name} used${status.usedGpName ? ` at ${status.usedGpName}` : ""}`
          : isActive
            ? `${definition.name} active for this race`
            : `${definition.name} available`;
        return `
          <button
            type="button"
            class="fantasy-chip-cell ${isUsed ? "used" : ""} ${isActive ? "active" : ""}"
            data-action="toggle-fantasy-chip"
            data-team-key="${escapeAttr(team.key)}"
            data-chip-code="${escapeAttr(code)}"
            title="${escapeAttr(title)}"
            ${disabled ? "disabled" : ""}
          >${escapeHtml(definition.label)}</button>
        `;
      }).join("")}
    </div>
  `;
}

function openFantasyTeamManager(teamKey) {
  const team = (state.fantasyTeams || []).find((item) => item.key === teamKey);
  if (!team) return;
  const draft = {
    teamKey,
    drivers: team.drivers.map((item) => normalizeFantasyAsset(item).short || inferFantasyShort(item.name)),
    constructors: team.constructors.map((item) => normalizeFantasyAsset(item).short || inferFantasyShort(item.name)),
    captain: team.drivers.find((item) => item.captain)?.short || normalizeFantasyAsset(team.drivers[0])?.short || "",
    tripleCaptain: team.drivers.find((item) => item.tripleCaptain)?.short || "",
  };
  renderFantasyTeamManager(team, draft);
}

function renderFantasyTeamManager(team, draft) {
  const scrollState = captureFantasyManagerScrollState();
  closeFantasyTeamManager();
  const modal = document.createElement("div");
  modal.className = "team-manager-backdrop";
  modal.innerHTML = buildFantasyTeamManagerHtml(team, draft);
  document.body.append(modal);
  bindFantasyTeamManagerModal(modal, team, draft);
  restoreFantasyManagerScrollState(scrollState);
}

function captureFantasyManagerScrollState() {
  const state = {};
  document.querySelectorAll("[data-manager-scroll-list]").forEach((list) => {
    state[list.dataset.managerScrollList] = list.scrollTop;
  });
  return state;
}

function restoreFantasyManagerScrollState(scrollState = {}) {
  requestAnimationFrame(() => {
    document.querySelectorAll("[data-manager-scroll-list]").forEach((list) => {
      const key = list.dataset.managerScrollList;
      if (Number.isFinite(scrollState[key])) list.scrollTop = scrollState[key];
    });
  });
}

function buildFantasyTeamManagerHtml(team, draft) {
  const summary = getFantasyDraftSummary(team, draft);
  const activeChip = getFantasyTeamActiveChip(team);
  const activeChipLabel = activeChip ? fantasyChipDefinitions[activeChip].label : "None";
  return `
    <section class="team-manager-modal" role="dialog" aria-modal="true" aria-label="Manage ${escapeAttr(team.name)}">
      <header class="team-manager-header">
        <div>
          <span>${escapeHtml(team.tag)} Team Builder</span>
          <h2>${escapeHtml(team.name)}</h2>
        </div>
        <button type="button" class="team-manager-close" data-manager-action="close">Close</button>
      </header>

      <div class="team-manager-stats">
        <div><span>Cost cap left</span><strong class="${summary.remainingBudget < 0 ? "negative" : ""}">${escapeHtml(formatBudgetValue(summary.remainingBudget))}</strong></div>
        <div><span>${escapeHtml(summary.transferLabel)}</span><strong class="${summary.additionalTransfers > 0 ? "negative" : ""}">${escapeHtml(summary.transferValue)}</strong></div>
        <div><span>${activeChip === "3X" ? "2X / X3" : "2X driver"}</span><strong>${escapeHtml(activeChip === "3X" ? `${draft.captain || "--"} / ${draft.tripleCaptain || "--"}` : draft.captain || "--")}</strong></div>
        <div><span>Active chip</span><strong>${escapeHtml(activeChipLabel)}</strong></div>
      </div>

      <p class="team-manager-rule">${escapeHtml(getFantasyManagerRuleText(team, summary))}</p>

      <div class="team-manager-sortbar">
        <span>Sort</span>
        <div class="price-view-toggle team-manager-sort-toggle" role="group" aria-label="Team manager sort mode">
          ${["price", "team", "driver"].map((mode) => `
            <button type="button" data-manager-sort="${escapeAttr(mode)}" class="${fantasyManagerSortMode === mode ? "active" : ""}" aria-pressed="${fantasyManagerSortMode === mode ? "true" : "false"}">${escapeHtml(mode)}</button>
          `).join("")}
        </div>
      </div>

      <div class="team-manager-grid">
        <section>
          <h3>Drivers <span>${escapeHtml(`${draft.drivers.length}/5`)}</span></h3>
          <div class="team-manager-list" data-manager-scroll-list="driver">
            ${getSortedFantasyManagerOptions("driver").map((asset) => renderFantasyManagerOption(asset, team, draft)).join("")}
          </div>
        </section>
        <section>
          <h3>Constructors <span>${escapeHtml(`${draft.constructors.length}/2`)}</span></h3>
          <div class="team-manager-list constructors" data-manager-scroll-list="constructor">
            ${getSortedFantasyManagerOptions("constructor").map((asset) => renderFantasyManagerOption(asset, team, draft)).join("")}
          </div>
        </section>
      </div>

      <footer class="team-manager-footer">
        <span class="${summary.canApply ? "positive" : "negative"}">${escapeHtml(summary.message)}</span>
        <div>
          <button type="button" class="ghost-button" data-manager-action="clear">Clear all</button>
          <button type="button" class="ghost-button" data-manager-action="previous">Previous race team</button>
          ${team.limitlessBaseSnapshot ? `<button type="button" class="ghost-button" data-manager-action="restore-limitless">Restore LL base</button>` : ""}
          <button type="button" class="ghost-button" data-manager-action="close">Cancel</button>
          <button type="button" class="primary-button" data-manager-action="apply" ${summary.canApply ? "" : "disabled"}>Apply Team</button>
        </div>
      </footer>
    </section>
  `;
}

function bindFantasyTeamManagerModal(modal, team, draft) {
  modal.addEventListener("click", (event) => {
    if (event.target === modal || event.target.closest("[data-manager-action='close']")) {
      closeFantasyTeamManager();
      return;
    }

    const optionButton = event.target.closest("[data-manager-option]");
    if (optionButton) {
      if (optionButton.disabled || optionButton.getAttribute("aria-disabled") === "true") return;
      toggleFantasyDraftAsset(draft, optionButton.dataset.assetType, optionButton.dataset.short);
      renderFantasyTeamManager(team, draft);
      return;
    }

    const sortButton = event.target.closest("[data-manager-sort]");
    if (sortButton) {
      fantasyManagerSortMode = sortButton.dataset.managerSort || "price";
      renderFantasyTeamManager(team, draft);
      return;
    }

    const captainButton = event.target.closest("[data-manager-captain]");
    if (captainButton) {
      draft.captain = captainButton.dataset.short;
      if (draft.tripleCaptain === draft.captain) draft.tripleCaptain = "";
      renderFantasyTeamManager(team, draft);
      return;
    }

    const tripleButton = event.target.closest("[data-manager-triple]");
    if (tripleButton) {
      const nextTriple = tripleButton.dataset.short;
      if (nextTriple !== draft.captain) draft.tripleCaptain = nextTriple;
      renderFantasyTeamManager(team, draft);
      return;
    }

    const applyButton = event.target.closest("[data-manager-action='apply']");
    if (applyButton) applyFantasyTeamDraft(team, draft);

    const clearButton = event.target.closest("[data-manager-action='clear']");
    if (clearButton) {
      draft.drivers = [];
      draft.constructors = [];
      draft.captain = "";
      draft.tripleCaptain = "";
      renderFantasyTeamManager(team, draft);
      return;
    }

    const previousButton = event.target.closest("[data-manager-action='previous']");
    if (previousButton) {
      const baseline = getFantasyTeamBaselineCodes(team);
      draft.drivers = baseline.drivers.slice();
      draft.constructors = baseline.constructors.slice();
      draft.captain = draft.drivers[0] || "";
      draft.tripleCaptain = "";
      renderFantasyTeamManager(team, draft);
      return;
    }

    const restoreLimitlessButton = event.target.closest("[data-manager-action='restore-limitless']");
    if (restoreLimitlessButton) {
      restoreFantasyTeamLimitlessBase(team);
    }
  });
}

function closeFantasyTeamManager() {
  document.querySelector(".team-manager-backdrop")?.remove();
}

function getTeamHistoryRecordRound(record) {
  const explicitRound = Number(record?.round);
  if (Number.isFinite(explicitRound) && explicitRound > 0) return explicitRound;
  const race = getRaceOptions().find((item) => item.key === record?.raceKey);
  return Number(race?.event?.round) || 0;
}

function getLatestTeamHistoryRecord() {
  return (teamHistoryState?.records || [])
    .filter((record) => getTeamHistoryRecordRound(record) > 0)
    .sort((a, b) => getTeamHistoryRecordRound(b) - getTeamHistoryRecordRound(a))[0] || null;
}

function getTeamHistoryBaseline(teamKey) {
  const activeRace = getActiveFantasyRaceOption();
  const activeRound = Number(activeRace?.event?.round) || 0;
  if (!activeRound) return null;

  const record = (teamHistoryState?.records || [])
    .filter((item) => getTeamHistoryRecordRound(item) < activeRound)
    .sort((a, b) => getTeamHistoryRecordRound(b) - getTeamHistoryRecordRound(a))[0];
  const teamRecord = record?.teams?.find((item) => item.teamKey === teamKey);
  if (!teamRecord) return null;

  const drivers = (teamRecord.drivers || []).map((asset) => asset.short).filter(Boolean);
  const constructors = (teamRecord.constructors || []).map((asset) => asset.short).filter(Boolean);
  if (!drivers.length || !constructors.length) return null;

  return {
    raceKey: record.raceKey,
    drivers,
    constructors,
    freeTransferAllowance: Number(teamRecord.nextRoundFreeTransferAllowance) || 2,
  };
}

function syncFantasyDataSources() {
  const raceOptions = getRaceOptions();
  const activeRaceKey = getActiveFantasyRaceKey();
  const activeIndex = raceOptions.findIndex((race) => race.key === activeRaceKey);
  const latestRecord = getLatestTeamHistoryRecord();
  const latestRound = getTeamHistoryRecordRound(latestRecord);

  // A completed Team History record advances the live dashboard to the next race on reload.
  if (latestRecord && activeIndex >= 0 && latestRound >= Number(raceOptions[activeIndex].event?.round)) {
    const nextRace = raceOptions[activeIndex + 1];
    if (nextRace) state.fantasyRace.activeRaceKey = nextRace.key;
  }

  const linkedRaceKey = getActiveFantasyRaceKey();
  if (priceDatabase.races?.[linkedRaceKey]) priceDatabase.activeRaceKey = linkedRaceKey;

  (state.fantasyTeams || []).forEach((team) => {
    const historyBaseline = getTeamHistoryBaseline(team.key);
    if (!historyBaseline) return;
    team.baselineDrivers = historyBaseline.drivers.slice();
    team.baselineConstructors = historyBaseline.constructors.slice();
    team.freeTransferAllowance = historyBaseline.freeTransferAllowance;
  });
}

function applyFantasyBaselineMemory(candidateState) {
  if (!candidateState?.fantasyTeams) return candidateState;
  candidateState.fantasyTeams.forEach((team) => {
    const baseline = previousRaceFantasyBaselines[team.key];
    if (!baseline) return;
    if (!Array.isArray(team.baselineDrivers)) team.baselineDrivers = baseline.drivers.slice();
    if (!Array.isArray(team.baselineConstructors)) team.baselineConstructors = baseline.constructors.slice();
    if (!Number.isFinite(Number(team.freeTransferAllowance))) team.freeTransferAllowance = baseline.freeTransferAllowance;
  });
  return candidateState;
}

function hydrateFantasyState(candidateState) {
  return applyFantasyChipMemory(applyFantasyBaselineMemory(candidateState));
}

function applyFantasyChipMemory(candidateState) {
  if (!candidateState?.fantasyTeams) return candidateState;
  candidateState.fantasyTeams.forEach((team) => {
    ensureFantasyTeamChips(team);
    if (!team.chips || typeof team.chips !== "object") team.chips = {};
    const usedSeed = initialFantasyChipUsage[team.key] || {};
    fantasyChipOrder.forEach((code) => {
      const seeded = usedSeed[code];
      if (!seeded) return;
      team.chips[code] = {
        ...(team.chips[code] || {}),
        isUsed: true,
        usedRound: team.chips[code]?.usedRound || seeded.usedRound,
        usedGpName: team.chips[code]?.usedGpName || seeded.usedGpName,
      };
    });
  });
  return candidateState;
}

function ensureFantasyTeamChips(team) {
  if (!team.chips || typeof team.chips !== "object" || Array.isArray(team.chips)) team.chips = {};
  fantasyChipOrder.forEach((code) => {
    const definition = fantasyChipDefinitions[code];
    team.chips[code] = {
      code,
      name: definition.name,
      isUsed: Boolean(team.chips[code]?.isUsed),
      isAvailable: true,
      unlockCondition: definition.unlockCondition,
      category: definition.category,
      usedRound: team.chips[code]?.usedRound,
      usedGpName: team.chips[code]?.usedGpName,
      plannedRound: team.chips[code]?.plannedRound,
      plannedGpName: team.chips[code]?.plannedGpName,
      expectedDelta: team.chips[code]?.expectedDelta,
      confidence: team.chips[code]?.confidence,
      notes: team.chips[code]?.notes,
    };
  });
  if (team.activeChip && !fantasyChipDefinitions[team.activeChip]) team.activeChip = "";
  return team.chips;
}

function getFantasyTeamActiveChip(team) {
  ensureFantasyTeamChips(team);
  return fantasyChipDefinitions[team.activeChip] ? team.activeChip : "";
}

function activateFantasyTeamChip(teamKey, chipCode) {
  const team = (state.fantasyTeams || []).find((item) => item.key === teamKey);
  if (!team || !fantasyChipDefinitions[chipCode]) return;
  const chips = ensureFantasyTeamChips(team);
  const status = chips[chipCode];
  const isCurrent = getFantasyTeamActiveChip(team) === chipCode;
  if (status.isUsed && !isCurrent) return;
  team.activeChip = isCurrent ? "" : chipCode;
  if (team.activeChip === "LL" && !team.limitlessBaseSnapshot) team.limitlessBaseSnapshot = captureFantasyTeamSnapshot(team);
  renderFantasyTeams();
  updateSecondaryTabs();
  persistCurrent();
  if (team.activeChip) openFantasyTeamManager(team.key);
}

function captureFantasyTeamSnapshot(team) {
  return {
    drivers: clone(team.drivers || []),
    constructors: clone(team.constructors || []),
    costCap: team.costCap,
    freeTransfers: team.freeTransfers,
    freeTransferAllowance: team.freeTransferAllowance,
    transfersUsed: team.transfersUsed,
    additionalTransfers: team.additionalTransfers,
    transferPenalty: team.transferPenalty,
  };
}

function markFantasyChipUsed(team, chipCode) {
  const chips = ensureFantasyTeamChips(team);
  if (!chips[chipCode]) return;
  chips[chipCode].isUsed = true;
  chips[chipCode].usedRound = chips[chipCode].usedRound || getCurrentFantasyRound();
  chips[chipCode].usedGpName = chips[chipCode].usedGpName || state.meta?.gpName || "Current GP";
}

function restoreFantasyTeamLimitlessBase(team) {
  const snapshot = team.limitlessBaseSnapshot;
  if (!snapshot) return;
  team.drivers = clone(snapshot.drivers || []);
  team.constructors = clone(snapshot.constructors || []);
  team.costCap = snapshot.costCap;
  team.freeTransfers = snapshot.freeTransfers;
  team.freeTransferAllowance = snapshot.freeTransferAllowance;
  team.transfersUsed = snapshot.transfersUsed;
  team.additionalTransfers = snapshot.additionalTransfers;
  team.transferPenalty = snapshot.transferPenalty;
  team.activeChip = "";
  team.limitlessBaseSnapshot = null;
  renderFantasyTeams();
  updateSecondaryTabs();
  persistCurrent();
  closeFantasyTeamManager();
}

function getCurrentFantasyRound() {
  const match = String(state.meta?.roundName || "").match(/round\s*(\d+)/i);
  if (match) return Number(match[1]);
  const target = getCalendarTarget(new Date());
  return Number(target?.event?.round) || undefined;
}

function getFantasyManagerRuleText(team, summary) {
  if (summary.activeChip === "LL") {
    return "Limitless active: this race can use unlimited transfers and no cost cap. The pre-chip lineup is stored for a later post-race restore.";
  }
  if (summary.activeChip === "WC") {
    return "Wildcard active: transfers are unlimited and permanent, but the normal cost cap still applies.";
  }
  if (summary.activeChip === "3X") {
    return "3X active: choose one normal 2X driver and one separate X3 driver. They cannot be the same driver.";
  }
  if (summary.activeChip === "AP") {
    return "Autopilot active: keep a normal 2X pick here; after scoring, the model treats the highest-scoring selected driver as the 2X target.";
  }
  if (summary.activeChip === "NN") {
    return "No Negative active: local modelling floors negative asset scores at zero for this race weekend.";
  }
  if (summary.activeChip === "FF") {
    return "Final Fix active: use this later after qualifying for one emergency driver change; budget constraints still apply.";
  }
  return "Pick exactly 5 drivers and 2 constructors. 2X can move between selected drivers without transfer cost before team lock. Transfers are counted by differences from the previous race team; extra transfers are -10 pts each.";
}

function handleFantasyAssetDragStart(event) {
  const asset = event.target.closest(".fantasy-asset");
  if (!asset || !asset.dataset.teamKey) return;
  event.stopPropagation();
  fantasyAssetDragState = {
    teamKey: asset.dataset.teamKey,
    group: asset.dataset.assetGroup,
    index: Number(asset.dataset.assetIndex),
  };
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("application/json", JSON.stringify(fantasyAssetDragState));
  asset.classList.add("dragging");
}

function handleFantasyAssetDragOver(event) {
  const asset = event.target.closest(".fantasy-asset");
  if (!asset || asset.classList.contains("dragging")) return;
  const source = readFantasyAssetDragData(event);
  if (!source || source.teamKey !== asset.dataset.teamKey || source.group !== asset.dataset.assetGroup) return;
  event.preventDefault();
  asset.classList.add("drag-over");
}

function handleFantasyAssetDragLeave(event) {
  event.target.closest(".fantasy-asset")?.classList.remove("drag-over");
}

function handleFantasyAssetDrop(event) {
  const target = event.target.closest(".fantasy-asset");
  if (!target) return;
  const source = readFantasyAssetDragData(event);
  if (!source || source.teamKey !== target.dataset.teamKey || source.group !== target.dataset.assetGroup) return;
  event.preventDefault();
  document.querySelectorAll(".fantasy-asset.drag-over").forEach((asset) => asset.classList.remove("drag-over"));
  reorderFantasyTeamAssets(source.teamKey, source.group, source.index, Number(target.dataset.assetIndex));
  fantasyAssetDragState = null;
}

function handleFantasyAssetDragEnd() {
  fantasyAssetDragState = null;
  document.querySelectorAll(".fantasy-asset.dragging, .fantasy-asset.drag-over").forEach((asset) => {
    asset.classList.remove("dragging", "drag-over");
  });
}

function readFantasyAssetDragData(event) {
  if (fantasyAssetDragState) return fantasyAssetDragState;
  try {
    return JSON.parse(event.dataTransfer.getData("application/json") || "null");
  } catch (error) {
    return null;
  }
}

function reorderFantasyTeamAssets(teamKey, group, sourceIndex, targetIndex) {
  if (sourceIndex === targetIndex) return;
  const team = (state.fantasyTeams || []).find((item) => item.key === teamKey);
  const list = team?.[group];
  if (!Array.isArray(list) || sourceIndex < 0 || targetIndex < 0 || sourceIndex >= list.length || targetIndex >= list.length) return;
  const [moved] = list.splice(sourceIndex, 1);
  list.splice(targetIndex, 0, moved);
  renderFantasyTeams();
  persistCurrent();
}

function toggleFantasyDraftAsset(draft, assetType, short) {
  const list = assetType === "driver" ? draft.drivers : draft.constructors;
  const max = assetType === "driver" ? 5 : 2;
  const index = list.indexOf(short);
  if (index >= 0) {
    list.splice(index, 1);
    if (assetType === "driver" && draft.captain === short) draft.captain = draft.drivers[0] || "";
    if (assetType === "driver" && draft.tripleCaptain === short) draft.tripleCaptain = "";
    return;
  }
  if (list.length >= max) return;
  list.push(short);
  if (assetType === "driver" && !draft.captain) draft.captain = short;
}

function applyFantasyTeamDraft(team, draft) {
  const summary = getFantasyDraftSummary(team, draft);
  if (!summary.canApply) return;
  ensureFantasyTeamBaseline(team);
  const activeChip = getFantasyTeamActiveChip(team);
  if (activeChip === "LL" && !team.limitlessBaseSnapshot) {
    team.limitlessBaseSnapshot = captureFantasyTeamSnapshot(team);
  }
  team.drivers = draft.drivers.map((short) => {
    const asset = createFantasyAssetFromOption("driver", short, draft.captain === short);
    asset.tripleCaptain = activeChip === "3X" && draft.tripleCaptain === short;
    return asset;
  });
  team.constructors = draft.constructors.map((short) => createFantasyAssetFromOption("constructor", short, false));
  if (Number.isFinite(summary.remainingBudget)) team.costCap = Number(summary.remainingBudget.toFixed(1));
  team.freeTransferAllowance = summary.freeTransferAllowance;
  team.transfersUsed = summary.transfersUsed;
  team.additionalTransfers = summary.additionalTransfers;
  team.transferPenalty = summary.transferPenalty;
  team.nextRoundFreeTransferAllowance = summary.nextRoundFreeTransferAllowance;
  team.freeTransfers = `${summary.freeTransferAllowance} of ${summary.freeTransferAllowance}`;
  if (activeChip) markFantasyChipUsed(team, activeChip);
  renderFantasyTeams();
  updateSecondaryTabs();
  persistCurrent();
  closeFantasyTeamManager();
}

function renderFantasyManagerOption(asset, team, draft) {
  const selected = asset.assetType === "driver" ? draft.drivers.includes(asset.short) : draft.constructors.includes(asset.short);
  const captain = asset.assetType === "driver" && draft.captain === asset.short;
  const tripleCaptain = asset.assetType === "driver" && draft.tripleCaptain === asset.short;
  const showTriple = asset.assetType === "driver" && selected && getFantasyTeamActiveChip(team) === "3X";
  const tripleDisabled = showTriple && captain;
  const disabledReason = getFantasyAssetDisabledReason(team, draft, asset, selected);
  const disabled = Boolean(disabledReason);
  return `
    <article class="manager-option ${selected ? "selected" : ""} ${disabled ? "disabled" : ""}" style="--asset-color: ${escapeAttr(asset.color)}" title="${escapeAttr(disabledReason || "")}">
      <button type="button" data-manager-option="true" data-asset-type="${escapeAttr(asset.assetType)}" data-short="${escapeAttr(asset.short)}" ${disabled ? "disabled aria-disabled=\"true\"" : ""}>
        <span class="price-db-code" style="--asset-color: ${escapeAttr(asset.color)}">${escapeHtml(asset.short)}</span>
        <strong>${escapeHtml(asset.name)}</strong>
        <small>${escapeHtml(asset.team)}</small>
        <span>${escapeHtml(formatMoney(asset.price))}</span>
      </button>
      ${disabled ? `<em>${escapeHtml(disabledReason)}</em>` : ""}
      ${asset.assetType === "driver" && selected ? `<button type="button" class="manager-captain ${captain ? "active" : ""}" data-manager-captain="true" data-short="${escapeAttr(asset.short)}">2X</button>` : ""}
      ${showTriple ? `<button type="button" class="manager-captain manager-triple ${tripleCaptain ? "active" : ""}" data-manager-triple="true" data-short="${escapeAttr(asset.short)}" ${tripleDisabled ? "disabled title=\"3X cannot use the same driver as 2X\"" : ""}>X3</button>` : ""}
    </article>
  `;
}

function getFantasyAssetDisabledReason(team, draft, asset, selected) {
  if (selected) return "";
  const list = asset.assetType === "driver" ? draft.drivers : draft.constructors;
  const max = asset.assetType === "driver" ? 5 : 2;
  if (list.length >= max) return "Slot full";
  const summary = getFantasyDraftSummary(team, draft);
  if (Number.isFinite(summary.budgetCap) && summary.selectedTotal + toNumber(asset.price) > summary.budgetCap + 0.0001) return "Not enough cost cap";
  return "";
}

function getFantasyDraftSummary(team, draft) {
  const activeChip = getFantasyTeamActiveChip(team);
  const unlimitedBudget = activeChip === "LL";
  const unlimitedTransfers = activeChip === "LL" || activeChip === "WC";
  const baseline = getFantasyTeamBaselineCodes(team);
  const selectedTotal = [...draft.drivers.map((short) => getFantasyAssetOption("driver", short)), ...draft.constructors.map((short) => getFantasyAssetOption("constructor", short))]
    .reduce((sum, asset) => sum + toNumber(asset?.price), 0);
  // Keep the draft budget on the same current-race market as the selectable assets.
  const originalTotal = [...team.drivers, ...team.constructors]
    .map((asset) => getFantasyAssetMarketSnapshot(asset))
    .reduce((sum, asset) => sum + toNumber(asset.price), 0);
  const budgetCap = unlimitedBudget ? Infinity : originalTotal + toNumber(team.costCap);
  const freeTransferAllowance = getFantasyFreeTransferAllowance(team);
  const driverTransfers = draft.drivers.filter((short) => !baseline.drivers.includes(short)).length;
  const constructorTransfers = draft.constructors.filter((short) => !baseline.constructors.includes(short)).length;
  const transfersUsed = driverTransfers + constructorTransfers;
  const freeTransfersUsed = unlimitedTransfers ? 0 : Math.min(transfersUsed, freeTransferAllowance);
  const freeTransfersRemaining = unlimitedTransfers ? freeTransferAllowance : Math.max(0, freeTransferAllowance - freeTransfersUsed);
  const additionalTransfers = unlimitedTransfers ? 0 : Math.max(0, transfersUsed - freeTransferAllowance);
  const transferPenalty = additionalTransfers * 10;
  const unusedFreeTransfers = freeTransfersRemaining;
  const nextRoundFreeTransferAllowance = ["LL", "WC", "FF"].includes(activeChip) ? 2 : unusedFreeTransfers >= 1 ? 3 : 2;
  const remainingBudget = budgetCap - selectedTotal;
  const hasRequiredBoosts = activeChip === "3X"
    ? draft.tripleCaptain && draft.drivers.includes(draft.tripleCaptain) && draft.tripleCaptain !== draft.captain
    : true;
  const isComplete = draft.drivers.length === 5 && draft.constructors.length === 2 && draft.captain && draft.drivers.includes(draft.captain) && hasRequiredBoosts;
  const canApply = isComplete && remainingBudget >= -0.0001;
  const message = !isComplete
    ? activeChip === "3X"
      ? "Select 5 drivers, 2 constructors, one 2X driver, and a separate X3 driver."
      : "Select 5 drivers, 2 constructors, and one 2X driver."
    : Number.isFinite(remainingBudget) && remainingBudget < 0
      ? "Over budget."
      : unlimitedBudget
        ? "Limitless active: no cost cap for this race."
        : unlimitedTransfers
          ? "Wildcard active: unlimited free transfers within cost cap."
          : additionalTransfers > 0
        ? `Ready with ${additionalTransfers} additional transfer${additionalTransfers === 1 ? "" : "s"} (${formatSignedPoints(-transferPenalty)}).`
        : "Ready to apply.";
  const transferLabel = unlimitedTransfers ? "Free Transfers" : additionalTransfers > 0 ? "Additional Transfers" : "Free Transfers";
  const transferValue = unlimitedTransfers
    ? "Unlimited"
    : additionalTransfers > 0
      ? `${additionalTransfers} (${formatSignedPoints(-transferPenalty)})`
      : `${freeTransfersRemaining} of ${freeTransferAllowance}`;
  return { selectedTotal, originalTotal, budgetCap, remainingBudget, freeTransferAllowance, freeTransfersUsed, freeTransfersRemaining, transfersUsed, additionalTransfers, transferPenalty, unusedFreeTransfers, nextRoundFreeTransferAllowance, transferLabel, transferValue, unlimitedBudget, unlimitedTransfers, activeChip, canApply, message };
}

function getFantasyAssetOptions(assetType) {
  const source = assetType === "driver" ? assetDatabase.drivers : assetDatabase.constructors;
  const activePriceRaceKey = getActivePriceRaceKey();
  return source.map((asset) => {
    const short = asset.short;
    const priceRecord = getRacePriceRecord(activePriceRaceKey, assetType === "driver" ? "drivers" : "constructors", short);
    const builderRow = getBudgetBuilderViewRows().find((row) => row.assetType === assetType && row.short === short);
    const marketRecord = assetType === "driver" ? driverMarketData[short] : constructorMarketData[short];
    const color = assetType === "driver" ? findConstructorAsset(asset.constructor)?.color : asset.color;
    return {
      assetType,
      short,
      name: asset.name,
      team: assetType === "driver" ? asset.constructor : asset.name,
      price: nullableNumber(priceRecord.price, marketRecord?.price ?? asset.price ?? 0),
      priceChange: builderRow?.importedExpectedPriceChange ?? builderRow?.localPredictedPriceChange ?? 0,
      image: assetType === "driver" ? driverImageByShort[short] : constructorImageByShort[short],
      color: color || "#24e6d0",
      picked: marketRecord?.picked ?? asset.picked,
    };
  });
}

function getSortedFantasyManagerOptions(assetType) {
  const options = getFantasyAssetOptions(assetType).map((asset, index) => ({ asset, index }));
  if (fantasyManagerSortMode === "price") {
    return options
      .sort((a, b) => toNumber(b.asset.price) - toNumber(a.asset.price) || a.index - b.index)
      .map((item) => item.asset);
  }

  if (fantasyManagerSortMode === "team") {
    return options
      .sort((a, b) => getFantasyManagerTeamRank(a.asset) - getFantasyManagerTeamRank(b.asset) || a.index - b.index)
      .map((item) => item.asset);
  }

  if (fantasyManagerSortMode === "driver") {
    return options
      .sort((a, b) => getFantasyManagerDriverRank(a.asset) - getFantasyManagerDriverRank(b.asset) || a.index - b.index)
      .map((item) => item.asset);
  }

  return options.map((item) => item.asset);
}

function getFantasyManagerTeamRank(asset) {
  const teamName = asset.assetType === "driver" ? asset.team : asset.name;
  const constructor = findConstructorAsset(teamName);
  const rank = assetDatabase.constructors.findIndex((item) => item.short === constructor?.short);
  return rank >= 0 ? rank : 999;
}

function getFantasyManagerDriverRank(asset) {
  if (asset.assetType === "constructor") return getFantasyManagerTeamRank(asset);
  const rank = assetDatabase.drivers.findIndex((driver) => driver.short === asset.short);
  return rank >= 0 ? rank : 999;
}

function getFantasyAssetOption(assetType, short) {
  return getFantasyAssetOptions(assetType).find((asset) => asset.short === short);
}

function createFantasyAssetFromOption(assetType, short, captain = false) {
  const option = getFantasyAssetOption(assetType, short);
  if (!option) return {};
  return fantasyAsset(assetType, option.name, option.team, option.price, option.priceChange, option.image, captain, option.color);
}

function getFantasyTeamTransferDisplay(team) {
  const activeChip = getFantasyTeamActiveChip(team);
  if (activeChip === "LL" || activeChip === "WC") {
    return {
      label: activeChip === "LL" ? "Limitless Transfers" : "Wildcard Transfers",
      value: "Unlimited",
      additionalTransfers: 0,
    };
  }
  const summary = getFantasyTeamCurrentTransferSummary(team);
  if (summary.additionalTransfers > 0) {
    return {
      label: "Additional Transfers",
      value: `${summary.additionalTransfers} (${formatSignedPoints(-summary.transferPenalty)})`,
      additionalTransfers: summary.additionalTransfers,
    };
  }
  return {
    label: "Free Transfers",
    value: `${summary.freeTransfersRemaining} of ${summary.freeTransferAllowance}`,
    additionalTransfers: 0,
  };
}

function getFantasyTeamCurrentTransferSummary(team) {
  const baseline = getFantasyTeamBaselineCodes(team);
  const currentDrivers = team.drivers.map((item) => normalizeFantasyAsset(item).short || inferFantasyShort(item.name));
  const currentConstructors = team.constructors.map((item) => normalizeFantasyAsset(item).short || inferFantasyShort(item.name));
  const freeTransferAllowance = getFantasyFreeTransferAllowance(team);
  const transfersUsed =
    currentDrivers.filter((short) => !baseline.drivers.includes(short)).length +
    currentConstructors.filter((short) => !baseline.constructors.includes(short)).length;
  const freeTransfersUsed = Math.min(transfersUsed, freeTransferAllowance);
  const freeTransfersRemaining = Math.max(0, freeTransferAllowance - freeTransfersUsed);
  const additionalTransfers = Math.max(0, transfersUsed - freeTransferAllowance);
  const transferPenalty = additionalTransfers * 10;
  const unusedFreeTransfers = freeTransfersRemaining;
  const nextRoundFreeTransferAllowance = unusedFreeTransfers >= 1 ? 3 : 2;
  return { freeTransferAllowance, transfersUsed, freeTransfersUsed, freeTransfersRemaining, additionalTransfers, transferPenalty, unusedFreeTransfers, nextRoundFreeTransferAllowance };
}

function ensureFantasyTeamBaseline(team) {
  if (Array.isArray(team.baselineDrivers) && Array.isArray(team.baselineConstructors)) return;
  team.baselineDrivers = team.drivers.map((item) => normalizeFantasyAsset(item).short || inferFantasyShort(item.name));
  team.baselineConstructors = team.constructors.map((item) => normalizeFantasyAsset(item).short || inferFantasyShort(item.name));
  team.freeTransferAllowance = getFantasyFreeTransferAllowance(team);
}

function getFantasyTeamBaselineCodes(team) {
  const historyBaseline = getTeamHistoryBaseline(team.key);
  if (historyBaseline) {
    return {
      drivers: historyBaseline.drivers,
      constructors: historyBaseline.constructors,
    };
  }
  return {
    drivers: Array.isArray(team.baselineDrivers)
      ? team.baselineDrivers
      : team.drivers.map((item) => normalizeFantasyAsset(item).short || inferFantasyShort(item.name)),
    constructors: Array.isArray(team.baselineConstructors)
      ? team.baselineConstructors
      : team.constructors.map((item) => normalizeFantasyAsset(item).short || inferFantasyShort(item.name)),
  };
}

function getFantasyFreeTransferAllowance(team) {
  const historyBaseline = getTeamHistoryBaseline(team.key);
  if (historyBaseline && Number.isFinite(Number(historyBaseline.freeTransferAllowance))) {
    return Number(historyBaseline.freeTransferAllowance);
  }
  if (Number.isFinite(Number(team.freeTransferAllowance)) && Number(team.freeTransferAllowance) > 0) return Number(team.freeTransferAllowance);
  const parsedTotal = parseFantasyTransferTotal(team.freeTransfers);
  return parsedTotal > 0 ? parsedTotal : 2;
}

function getNextRoundFreeTransferAllowance(team) {
  return getPostRaceFreeTransferAllowance(team);
}

function finishCurrentRaceAndPrepareNext() {
  const context = getTeamHistoryRaceContext();
  const confirmed = window.confirm(`${context.raceLabel} 팀 기록을 저장하고 다음 경기 준비 모드로 전환할까요?`);
  if (!confirmed) return;
  const record = buildTeamHistoryRecord(context);
  upsertTeamHistoryRecord(record);
  prepareFantasyTeamsForNextRace(record);
  advanceActiveFantasyRace(record);
  syncFantasyDataSources();
  persistTeamHistoryState();
  persistCurrent();
  renderFantasyTeams();
  updateSecondaryTabs();
  updateDashboardFantasyRaceLabels();
  setSaveStatus(`Race recorded: ${record.raceLabel}. Next race mode is ready.`);
  activateTab("team-history");
}

function getTeamHistoryRaceContext() {
  const raceKey = getActiveFantasyRaceKey();
  const raceOption = getRaceOptions().find((race) => race.key === raceKey);
  const event = raceOption?.event;
  const fallbackRound = getCurrentFantasyRound();
  const round = Number(event?.round) || fallbackRound || null;
  const raceLabel = raceOption?.label || state.meta?.gpName || "Current GP";
  const gpName = event?.officialName || event?.name || event?.shortName || state.meta?.gpName || raceLabel;
  return {
    season: Number(event?.season) || FANTASY_PRICE_HISTORY.season || 2026,
    raceKey: raceKey || `manual-${Date.now()}`,
    raceLabel,
    gpName,
    round,
    completedAt: new Date().toISOString(),
  };
}

function buildTeamHistoryRecord(context) {
  return {
    id: `team-history-${context.raceKey}`,
    ...context,
    recordedAt: new Date().toISOString(),
    teams: (state.fantasyTeams || []).map((team) => buildTeamHistoryTeamRecord(team)),
  };
}

function buildTeamHistoryTeamRecord(team) {
  const activeChip = getFantasyTeamActiveChip(team);
  const transferSummary = getFantasyTeamCurrentTransferSummary(team);
  const hasUnlimitedTransfers = activeChip === "LL" || activeChip === "WC";
  return {
    teamKey: team.key,
    tag: team.tag,
    name: team.name,
    note: team.note || "",
    costCap: getFantasyTeamActiveChip(team) === "LL" ? null : toNumber(team.costCap),
    activeChip: activeChip || "",
    freeTransferAllowance: transferSummary.freeTransferAllowance,
    transfersUsed: hasUnlimitedTransfers ? 0 : transferSummary.transfersUsed,
    freeTransfersRemaining: hasUnlimitedTransfers ? transferSummary.freeTransferAllowance : transferSummary.freeTransfersRemaining,
    additionalTransfers: hasUnlimitedTransfers ? 0 : transferSummary.additionalTransfers,
    transferPenalty: hasUnlimitedTransfers ? 0 : transferSummary.transferPenalty,
    nextRoundFreeTransferAllowance: getPostRaceFreeTransferAllowance(team, transferSummary),
    drivers: (team.drivers || []).map((asset) => serializeFantasyHistoryAsset(asset)),
    constructors: (team.constructors || []).map((asset) => serializeFantasyHistoryAsset(asset)),
  };
}

function serializeFantasyHistoryAsset(asset) {
  const normalized = getFantasyAssetMarketSnapshot(asset);
  return {
    role: normalized.role,
    short: normalized.short || inferFantasyShort(normalized.name),
    name: normalized.name,
    team: normalized.team,
    price: toNumber(normalized.price),
    priceChange: toNumber(normalized.priceChange),
    captain: Boolean(normalized.captain),
    tripleCaptain: Boolean(normalized.tripleCaptain),
  };
}

function upsertTeamHistoryRecord(record) {
  if (!teamHistoryState || typeof teamHistoryState !== "object") teamHistoryState = { version: 1, records: [] };
  if (!Array.isArray(teamHistoryState.records)) teamHistoryState.records = [];
  const index = teamHistoryState.records.findIndex((item) => item.raceKey === record.raceKey);
  if (index >= 0) {
    teamHistoryState.records[index] = record;
  } else {
    teamHistoryState.records.unshift(record);
  }
}

function prepareFantasyTeamsForNextRace(record) {
  const teamsByKey = new Map((record.teams || []).map((teamRecord) => [teamRecord.teamKey, teamRecord]));
  (state.fantasyTeams || []).forEach((team) => {
    const teamRecord = teamsByKey.get(team.key);
    const activeChip = getFantasyTeamActiveChip(team);
    const nextAllowance = teamRecord?.nextRoundFreeTransferAllowance || getPostRaceFreeTransferAllowance(team);

    if (activeChip) markFantasyChipUsed(team, activeChip);

    if (activeChip === "LL" && team.limitlessBaseSnapshot) {
      restoreFantasyTeamFromSnapshot(team.limitlessBaseSnapshot, team);
      team.limitlessBaseSnapshot = null;
    }

    clearRaceOnlyBoosts(team);
    team.activeChip = "";
    team.baselineDrivers = (team.drivers || []).map((asset) => normalizeFantasyAsset(asset).short || inferFantasyShort(asset.name));
    team.baselineConstructors = (team.constructors || []).map((asset) => normalizeFantasyAsset(asset).short || inferFantasyShort(asset.name));
    team.freeTransferAllowance = nextAllowance;
    team.freeTransfers = `${nextAllowance} of ${nextAllowance}`;
    team.transfersUsed = 0;
    team.additionalTransfers = 0;
    team.transferPenalty = 0;
    team.nextRoundFreeTransferAllowance = undefined;
  });
}

function getPostRaceFreeTransferAllowance(team, summary = getFantasyTeamCurrentTransferSummary(team)) {
  const activeChip = getFantasyTeamActiveChip(team);
  if (["LL", "WC", "FF"].includes(activeChip)) return 2;
  return summary.freeTransfersRemaining >= 1 ? 3 : 2;
}

function restoreFantasyTeamFromSnapshot(snapshot, team) {
  team.drivers = clone(snapshot.drivers || []);
  team.constructors = clone(snapshot.constructors || []);
  team.costCap = snapshot.costCap;
}

function clearRaceOnlyBoosts(team) {
  (team.drivers || []).forEach((asset) => {
    asset.tripleCaptain = false;
  });
}

function parseFantasyTransferRemaining(value) {
  const match = String(value || "").match(/(\d+)\s*of\s*(\d+)/i);
  return match ? Number(match[1]) : toNumber(value);
}

function parseFantasyTransferTotal(value) {
  const match = String(value || "").match(/(\d+)\s*of\s*(\d+)/i);
  return match ? Number(match[2]) : parseFantasyTransferRemaining(value);
}

function formatFantasyArrow(value) {
  const numeric = toNumber(value);
  if (numeric >= 0.3) return { symbol: "▴", className: "positive" };
  if (numeric > 0) return { symbol: "▵", className: "positive" };
  if (numeric <= -0.3) return { symbol: "▾", className: "negative" };
  if (numeric < 0) return { symbol: "▿", className: "negative" };
  return { symbol: "-", className: "neutral" };
}

function formatFantasyDelta(value) {
  const numeric = toNumber(value);
  if (numeric === 0) return "–";
  return `${numeric > 0 ? "⌃" : "⌄"} ${formatSignedMoney(numeric)}`;
}

function inferFantasyShort(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "--";
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return parts.at(-1).slice(0, 3).toUpperCase();
}

function formatFantasyName(name = "") {
  const cleanName = String(name).trim();
  const parts = cleanName.split(/\s+/).filter(Boolean);
  if (parts.length > 1) return `${parts[0][0]}. ${parts.at(-1)}`;
  if (cleanName.length <= 14) return cleanName;
  return `${cleanName.slice(0, 12)}...`;
}

function renderTeamCard(config, assets) {
  const totals = calculateTeamTotals(config.key);
  return `
    <article class="team-card ${config.className}" data-card-team="${escapeAttr(config.key)}">
      <header class="team-card-header">
        <div>
          <h3>${escapeHtml(config.icon)} ${escapeHtml(config.label)}</h3>
          <span>${escapeHtml(config.title)}</span>
        </div>
        <div class="card-total"><span>EXPECTED</span> ${formatPoints(totals.expected)}</div>
      </header>
      <div class="team-table header">
        <div>Role</div>
        <div>Asset</div>
        <div>2X</div>
        <div>Exp</div>
        <div>Act</div>
      </div>
      <div class="team-table">
        ${assets.map((item, index) => renderAssetRow(config.key, item, index)).join("")}
      </div>
      <footer class="team-footer">
        <div class="team-mini-stat"><span>Price Total</span><strong>${formatMoney(totals.price)}</strong></div>
        <div class="team-mini-stat"><span>Projected Change</span><strong>${formatSignedMoney(totals.priceChange)}</strong></div>
      </footer>
    </article>
  `;
}

function renderAssetRow(teamKey, item, index) {
  const roleLabel = item.role === "constructor" ? `C${constructorNumber(teamKey, index)}` : `D${driverNumber(teamKey, index)}`;
  const roleClass = item.role === "constructor" ? "constructor" : "driver";
  return `
    <div class="asset-row" data-team="${escapeAttr(teamKey)}" data-index="${index}">
      <div class="role-cell ${roleClass}">${escapeHtml(roleLabel)}</div>
      <div><input class="name-input" data-field="name" type="text" value="${escapeAttr(item.name)}"></div>
      <div><button class="captain-toggle ${item.captain ? "active" : ""}" type="button" data-action="captain" aria-pressed="${item.captain ? "true" : "false"}">2X</button></div>
      <div><input data-field="expected" type="number" step="1" value="${escapeAttr(item.expected)}"></div>
      <div><input data-field="actual" type="number" step="1" value="${escapeAttr(item.actual)}"></div>
      <div class="asset-detail-row">
        <label>
          <span>Price</span>
          <input data-field="price" type="number" step="0.1" value="${escapeAttr(item.price)}">
        </label>
        <label>
          <span>Δ$</span>
          <input data-field="priceChange" type="number" step="0.1" value="${escapeAttr(item.priceChange)}">
        </label>
        <label class="note-field">
          <span>Note</span>
          <input data-field="notes" type="text" value="${escapeAttr(item.notes)}">
        </label>
      </div>
    </div>
  `;
}

function driverNumber(teamKey, index) {
  return state.teams[teamKey].slice(0, index + 1).filter((item) => item.role === "driver").length;
}

function constructorNumber(teamKey, index) {
  return state.teams[teamKey].slice(0, index + 1).filter((item) => item.role === "constructor").length;
}

function updateCalculatedViews() {
  const model = calculateModel();
  renderDeltaSummary(model);
  renderRecommendation(model);
  renderRiskMeter(model);
  renderPreviews(model);
  updateSecondaryTabs(model);
}

function renderBudgetBuilderDb() {
  const container = document.getElementById("budgetPlaceholder");
  if (!container) return;

  const rows = applyBudgetBuilderFilters(getBudgetBuilderViewRows());
  const viewType = budgetBuilderState.viewType === "constructor" ? "constructor" : "driver";
  const visibleRows = sortBudgetBuilderRows(rows.filter((row) => row.assetType === viewType));

  container.innerHTML = `
    <section class="budget-db-panel">
      <div class="budget-db-topline">
        <div class="budget-view-tabs" role="group" aria-label="Budget builder asset type">
          <button type="button" class="${viewType === "driver" ? "active" : ""}" data-budget-view="driver">Drivers</button>
          <button type="button" class="${viewType === "constructor" ? "active" : ""}" data-budget-view="constructor">Constructors</button>
        </div>
        <div class="budget-filter-tabs" role="group" aria-label="Budget builder filters">
          ${renderBudgetFilterButton("tier", "all", "All tiers")}
          ${renderBudgetFilterButton("tier", "A", "Tier A")}
          ${renderBudgetFilterButton("tier", "B", "Tier B")}
          <span class="budget-local-badge">Local estimate</span>
        </div>
      </div>
      ${renderBudgetBuilderTable(viewType === "driver" ? "Drivers" : "Constructors", visibleRows)}
    </section>
  `;
}

function renderBudgetFilterButton(filterName, value, label) {
  const active = (budgetBuilderState.filters?.[filterName] || "all") === value;
  return `<button type="button" class="${active ? "active" : ""}" data-budget-filter="${escapeAttr(filterName)}" data-budget-filter-value="${escapeAttr(value)}">${escapeHtml(label)}</button>`;
}

function renderBudgetBuilderTable(title, rows) {
  return `
    <section class="budget-table-card">
      <header>
        <h3>${escapeHtml(title)}</h3>
        <span>R${escapeHtml(String(budgetBuilderState.activeRound).padStart(2, "0"))}</span>
      </header>
      <div class="budget-table-shell">
        <table class="budget-db-table">
          <thead>
            <tr>
              ${renderBudgetSortHeader("Short", "short")}
              ${renderBudgetSortHeader("Name", "name")}
              ${renderBudgetSortHeader("Constructor/team", "team")}
              ${renderBudgetSortHeader("Current price", "currentPrice")}
              ${renderBudgetSortHeader("Previous price", "previousPrice")}
              ${renderBudgetSortHeader("Prev race 2", "previousRace2Points")}
              ${renderBudgetSortHeader("Prev race 1", "previousRace1Points")}
              ${renderBudgetSortHeader("Tier", "tier")}
              ${renderBudgetSortHeader("Big drop", "bigDropUnderPoints")}
              ${renderBudgetSortHeader("Small drop", "smallDropZonePoints")}
              ${renderBudgetSortHeader("Hold", "holdPoints")}
              ${renderBudgetSortHeader("Small rise", "smallRisePoints")}
              ${renderBudgetSortHeader("Big rise", "bigRisePoints")}
            </tr>
          </thead>
          <tbody>
            ${rows.map(renderBudgetBuilderRow).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderBudgetSortHeader(label, key) {
  const active = budgetBuilderState.sortKey === key;
  const direction = budgetBuilderState.sortDirection === "asc" ? "asc" : "desc";
  const arrow = active ? direction === "asc" ? "▲" : "▼" : "";
  return `
    <th>
      <button type="button" class="${active ? "active" : ""}" data-budget-sort="${escapeAttr(key)}">
        <span>${escapeHtml(label)}</span>
        <em>${escapeHtml(arrow)}</em>
      </button>
    </th>
  `;
}

function bindBudgetBuilderEvents() {
  const panel = document.getElementById("budget-builder");
  if (!panel) return;

  panel.addEventListener("input", (event) => {
    const input = event.target.closest("[data-budget-field]");
    if (!input) return;
    const row = ensureBudgetBuilderRow(input.dataset.budgetKey);
    if (!row) return;
    const value = input.value === "" ? null : toNumber(input.value);
    row[input.dataset.budgetField] = value;
    if (input.dataset.budgetField === "previousRace2Points") row.r7Points = value;
    if (input.dataset.budgetField === "previousRace1Points") row.r8Points = value;
    if (input.dataset.budgetField === "projectedCurrentRacePoints") row.projectedPoints = value;
    persistBudgetBuilderState();
    renderBudgetBuilderDb();
  });

  panel.addEventListener("change", (event) => {
    if (event.target.id === "budgetJsonImportInput") importBudgetBuilderJson(event.target.files?.[0]);
    if (event.target.id === "budgetCsvImportInput") importBudgetBuilderCsv(event.target.files?.[0]);
    persistBudgetBuilderState();
    renderBudgetBuilderDb();
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "budgetJsonImportInput") importBudgetBuilderJson(event.target.files?.[0]);
    if (event.target.id === "budgetCsvImportInput") importBudgetBuilderCsv(event.target.files?.[0]);
  });

  document.addEventListener("click", (event) => {
    const budgetViewButton = event.target.closest("[data-budget-view]");
    if (budgetViewButton) {
      budgetBuilderState.viewType = budgetViewButton.dataset.budgetView === "constructor" ? "constructor" : "driver";
      persistBudgetBuilderState();
      renderBudgetBuilderDb();
      return;
    }

    const sortButton = event.target.closest("[data-budget-sort]");
    if (sortButton) {
      setBudgetBuilderSort(sortButton.dataset.budgetSort);
      return;
    }

    const filterButton = event.target.closest("[data-budget-filter]");
    if (filterButton) {
      const name = filterButton.dataset.budgetFilter;
      if (name) budgetBuilderState.filters[name] = filterButton.dataset.budgetFilterValue || "all";
      persistBudgetBuilderState();
      renderBudgetBuilderDb();
      return;
    }

    const button = event.target.closest("[data-budget-action]");
    if (!button) return;
    const action = button.dataset.budgetAction;
    if (action === "export-json") exportBudgetBuilderJson();
    if (action === "import-json") document.getElementById("budgetJsonImportInput")?.click();
    if (action === "export-csv") exportBudgetBuilderCsv();
    if (action === "import-csv") document.getElementById("budgetCsvImportInput")?.click();
    if (action === "reset-seed") resetBudgetBuilderSeed();
    if (action === "roll-forward") rollForwardToNextRound();
  });
}

function getBudgetBuilderViewRows() {
  const activeRows = budgetBuilderState.rows.filter((row) => row.round === budgetBuilderState.activeRound);
  const rowMap = new Map(activeRows.map((row) => [budgetKey(row.assetType, row.short), row]));
  const driverRows = assetDatabase.drivers.map((asset) => mergeBudgetBuilderAsset("driver", asset, rowMap));
  const constructorRows = assetDatabase.constructors.map((asset) => mergeBudgetBuilderAsset("constructor", asset, rowMap));
  return [...driverRows, ...constructorRows];
}

function mergeBudgetBuilderAsset(assetType, asset, rowMap) {
  const short = normalizeBudgetBuilderShort(assetType, asset.short);
  const key = budgetKey(assetType, short);
  const row = rowMap.get(key) || normalizeBudgetBuilderRow({ season: 2026, round: budgetBuilderState.activeRound, assetType, short });
  const currentPrice = getBudgetCurrentPrice(row, assetType, short);
  const previousPrice = getBudgetPreviousPrice(row, assetType, short);
  const displayRow = {
    ...row,
    key,
    assetType,
    short,
    name: asset.name,
    team: assetType === "driver" ? asset.constructor : asset.name,
    currentPrice,
    previousPrice,
    color: getAssetDisplayColor(assetType === "driver" ? "drivers" : "constructors", asset),
  };
  return enrichBudgetBuilderRow(displayRow);
}

function enrichBudgetBuilderRow(row) {
  const previousRace2Points = nullableNumber(row.previousRace2Points ?? row.r7Points, 0);
  const previousRace1Points = nullableNumber(row.previousRace1Points ?? row.r8Points, 0);
  const projectedCurrentRacePoints = row.projectedCurrentRacePoints ?? row.projectedPoints ?? 0;
  const thresholds = budgetModel.getBudgetThresholds({
    ...row,
    previousRace2Points,
    previousRace1Points,
  });
  const rollingPoints = getRollingPoints(previousRace2Points, previousRace1Points, projectedCurrentRacePoints);
  const rollingPPM = getRollingPpm(row.currentPrice, previousRace2Points, previousRace1Points, projectedCurrentRacePoints);
  const band = getPriceBand(rollingPPM);
  const tier = getAssetTier(row.currentPrice);
  const predictedPriceChange = getPredictedPriceChange(row.currentPrice, previousRace2Points, previousRace1Points, projectedCurrentRacePoints);
  const imported = row.importedExpectedPriceChange;
  const actualPriceChange = row.actualPriceAfterRound === null || row.actualPriceAfterRound === undefined
    ? null
    : row.actualPriceAfterRound - row.currentPrice;
  return {
    ...row,
    previousRace2Points,
    previousRace1Points,
    projectedCurrentRacePoints,
    r7Points: previousRace2Points,
    r8Points: previousRace1Points,
    projectedPoints: projectedCurrentRacePoints,
    rollingPoints,
    rollingPPM,
    rollingPpm: rollingPPM,
    band,
    tier: thresholds.tier,
    priceChangeFromPrevious: thresholds.priceChangeFromPrevious,
    bigDropUnderPoints: thresholds.bigDropUnderPoints,
    avoidBigDropPoints: thresholds.avoidBigDropPoints,
    smallDropZonePoints: thresholds.smallDropZonePoints,
    holdPoints: thresholds.holdPoints,
    smallRisePoints: thresholds.smallRisePoints,
    bigRisePoints: thresholds.bigRisePoints,
    thresholdLabels: thresholds.labels,
    predictedPriceChange,
    localPredictedPriceChange: predictedPriceChange,
    projectedPriceAfterRace: getProjectedPriceAfter(row.currentPrice, predictedPriceChange),
    projectedPriceAfterLocal: getProjectedPriceAfter(row.currentPrice, predictedPriceChange),
    projectedPriceAfterImported: imported === null || imported === undefined ? null : getProjectedPriceAfter(row.currentPrice, imported),
    pointsNeededForNextRise: getPointsNeededForNextRise(row.currentPrice, previousRace2Points, previousRace1Points),
    pointsNeededToAvoidDrop: getPointsNeededToAvoidDrop(row.currentPrice, previousRace2Points, previousRace1Points),
    actualPriceChange,
    predictionErrorLocal: actualPriceChange === null ? null : actualPriceChange - predictedPriceChange,
    predictionErrorImported: actualPriceChange === null || imported === null || imported === undefined ? null : actualPriceChange - imported,
  };
}

function renderBudgetBuilderRow(row) {
  const shortColor = row.color || "#24e6d0";
  return `
    <tr>
      <td><span class="price-db-code" style="--asset-color: ${escapeAttr(shortColor)}">${escapeHtml(row.short)}</span></td>
      <td>${escapeHtml(row.name)}</td>
      <td>${escapeHtml(row.team)}</td>
      ${renderBudgetInputCell(row, "currentPrice", row.currentPrice)}
      ${renderBudgetInputCell(row, "previousPrice", row.previousPrice)}
      ${renderBudgetInputCell(row, "previousRace2Points", row.previousRace2Points)}
      ${renderBudgetInputCell(row, "previousRace1Points", row.previousRace1Points)}
      <td>${escapeHtml(row.tier)}</td>
      ${renderThresholdCell(row.thresholdLabels.bigDrop, row.bigDropUnderPoints, { mode: "under" })}
      ${renderThresholdCell(row.thresholdLabels.smallDrop, row.smallDropZonePoints)}
      ${renderThresholdCell(row.thresholdLabels.hold, row.holdPoints)}
      ${renderThresholdCell(row.thresholdLabels.smallRise, row.smallRisePoints)}
      ${renderThresholdCell(row.thresholdLabels.bigRise, row.bigRisePoints)}
    </tr>
  `;
}

function renderThresholdCell(label, points, options = {}) {
  const already = toNumber(points) <= 0;
  const text = options.mode === "under"
    ? already ? "Safe" : `< ${Math.ceil(points)} pts`
    : already ? "Already" : `${Math.ceil(points)} pts`;
  return `
    <td>
      <span class="budget-threshold-cell ${already ? "already" : ""} ${options.mode === "under" ? "under" : ""}">
        <small>${escapeHtml(label)}</small>
        <strong>${escapeHtml(text)}</strong>
      </span>
    </td>
  `;
}

function renderBudgetInputCell(row, field, value) {
  if (field === "currentPrice") {
    const movement = getBudgetPriceMovementIcon(row);
    return `
      <td>
        <span class="budget-price-input-wrap">
          <input class="budget-cell-input" data-budget-key="${escapeAttr(row.key)}" data-budget-field="${escapeAttr(field)}" type="number" step="0.1" value="${escapeAttr(value ?? "")}">
          ${movement ? `<span class="budget-price-move ${escapeAttr(movement.className)}" title="${escapeAttr(movement.title)}">${escapeHtml(movement.symbol)}</span>` : ""}
        </span>
      </td>
    `;
  }
  return `
    <td>
      <input class="budget-cell-input" data-budget-key="${escapeAttr(row.key)}" data-budget-field="${escapeAttr(field)}" type="number" step="0.1" value="${escapeAttr(value ?? "")}">
    </td>
  `;
}

function getBudgetPriceMovementIcon(row) {
  const change = row.priceChangeFromPrevious;
  if (change === null || change === undefined || !Number.isFinite(Number(change)) || Math.abs(Number(change)) < 0.0001) return null;
  const bigThreshold = row.tier === "A" ? 0.3 : 0.6;
  const isRise = Number(change) > 0;
  const isBig = Math.abs(Number(change)) >= bigThreshold - 0.0001;
  return {
    symbol: isRise ? isBig ? "▴" : "▵" : isBig ? "▾" : "▿",
    className: `${isRise ? "rise" : "fall"} ${isBig ? "filled" : "outline"}`,
    title: `${isBig ? "Big" : "Small"} ${isRise ? "rise" : "drop"} ${formatSignedMoney(change)}`,
  };
}

function buildBudgetBuilderSummary(rows) {
  return [
    { title: "Best imported", rows: topBudgetRows(rows, (row) => row.importedExpectedPriceChange ?? -999, 3) },
    { title: "Best local", rows: topBudgetRows(rows, (row) => row.localPredictedPriceChange, 3) },
    { title: "Fall risks", rows: topBudgetRows(rows, (row) => -Math.min(row.importedExpectedPriceChange ?? row.localPredictedPriceChange, row.localPredictedPriceChange), 3) },
    { title: "Best Tier A", rows: topBudgetRows(rows.filter((row) => row.tier === "A"), (row) => row.importedExpectedPriceChange ?? row.localPredictedPriceChange, 3) },
    { title: "Best Tier B", rows: topBudgetRows(rows.filter((row) => row.tier === "B"), (row) => row.importedExpectedPriceChange ?? row.localPredictedPriceChange, 3) },
    { title: "Close to rise", rows: topBudgetRows(rows, (row) => -row.pointsNeededForNextRise, 3) },
    { title: "Avoid drop watch", rows: topBudgetRows(rows, (row) => -row.pointsNeededToAvoidDrop, 3) },
  ];
}

function renderBudgetSummaryCard(card) {
  return `
    <article class="budget-summary-card">
      <h3>${escapeHtml(card.title)}</h3>
      ${card.rows.map((row) => `
        <div>
          <span>${escapeHtml(row.short)}</span>
          <strong>${escapeHtml(formatSignedMoney(row.importedExpectedPriceChange ?? row.localPredictedPriceChange))}</strong>
          <small>${escapeHtml(row.band)} / ${escapeHtml(formatNumber(row.rollingPpm, 2))}</small>
        </div>
      `).join("")}
    </article>
  `;
}

function renderBudgetHistoryRows() {
  if (!budgetBuilderState.history.length) {
    return `<tr><td colspan="13">No rolled-forward history yet.</td></tr>`;
  }
  return budgetBuilderState.history
    .slice()
    .reverse()
    .map((item) => `
      <tr>
        <td>R${escapeHtml(item.round)}</td>
        <td>${escapeHtml(item.assetType)} ${escapeHtml(item.short)}</td>
        <td>${escapeHtml(formatMoney(item.currentPrice))}</td>
        <td>${escapeHtml(formatNumber(item.r7Points, 1))}</td>
        <td>${escapeHtml(formatNumber(item.r8Points, 1))}</td>
        <td>${escapeHtml(formatNumber(item.projectedPoints, 1))}</td>
        <td>${escapeHtml(formatNullableNumber(item.actualPoints, 1))}</td>
        <td>${escapeHtml(formatSignedMoney(item.localPredictedPriceChange))}</td>
        <td>${escapeHtml(formatNullableSignedMoney(item.importedExpectedPriceChange))}</td>
        <td>${escapeHtml(item.actualPriceAfterRound == null ? "--" : formatMoney(item.actualPriceAfterRound))}</td>
        <td>${escapeHtml(formatNullableSignedMoney(item.actualPriceChange))}</td>
        <td>${escapeHtml(formatNullableSignedMoney(item.predictionErrorLocal))}</td>
        <td>${escapeHtml(formatNullableSignedMoney(item.predictionErrorImported))}</td>
      </tr>
    `)
    .join("");
}

function applyBudgetBuilderFilters(rows) {
  return rows.filter((row) => {
    if (budgetBuilderState.filters.assetType !== "all" && row.assetType !== budgetBuilderState.filters.assetType) return false;
    if (budgetBuilderState.filters.tier !== "all" && row.tier !== budgetBuilderState.filters.tier) return false;
    return true;
  });
}

function sortBudgetBuilderRows(rows) {
  const key = getBudgetSortKey();
  const direction = budgetBuilderState.sortDirection === "asc" ? 1 : -1;
  return rows.slice().sort((a, b) => compareBudgetBuilderRows(a, b, key) * direction || a.short.localeCompare(b.short));
}

function getBudgetSortKey() {
  const available = new Set([
    "short",
    "name",
    "team",
    "currentPrice",
    "previousPrice",
    "previousRace2Points",
    "previousRace1Points",
    "tier",
    "bigDropUnderPoints",
    "avoidBigDropPoints",
    "smallDropZonePoints",
    "holdPoints",
    "smallRisePoints",
    "bigRisePoints",
  ]);
  return available.has(budgetBuilderState.sortKey) ? budgetBuilderState.sortKey : "currentPrice";
}

function compareBudgetBuilderRows(a, b, key) {
  const first = getBudgetSortValue(a, key);
  const second = getBudgetSortValue(b, key);
  if (typeof first === "string" || typeof second === "string") return String(first).localeCompare(String(second));
  return toNumber(first) - toNumber(second);
}

function getBudgetSortValue(row, key) {
  const value = row[key];
  if (value === null || value === undefined || value === "") return -999999;
  return value;
}

function setBudgetBuilderSort(key) {
  if (!key) return;
  if (budgetBuilderState.sortKey === key) {
    budgetBuilderState.sortDirection = budgetBuilderState.sortDirection === "asc" ? "desc" : "asc";
  } else {
    budgetBuilderState.sortKey = key;
    budgetBuilderState.sortDirection = getDefaultBudgetSortDirection(key);
  }
  persistBudgetBuilderState();
  renderBudgetBuilderDb();
}

function getDefaultBudgetSortDirection(key) {
  return ["short", "name", "team", "tier", "band"].includes(key) ? "asc" : "desc";
}

function topBudgetRows(rows, scorer, count) {
  return rows.slice().sort((a, b) => scorer(b) - scorer(a)).slice(0, count);
}

function ensureBudgetBuilderRow(key) {
  const [assetType, rawShort] = key.split(":");
  const short = normalizeBudgetBuilderShort(assetType, rawShort);
  const existing = budgetBuilderState.rows.find((row) => row.round === budgetBuilderState.activeRound && budgetKey(row.assetType, row.short) === budgetKey(assetType, short));
  if (existing) return existing;
  const row = normalizeBudgetBuilderRow({ season: 2026, round: budgetBuilderState.activeRound, assetType, short });
  budgetBuilderState.rows.push(row);
  return row;
}

function resetBudgetBuilderSeed() {
  budgetBuilderState = createInitialBudgetBuilderState();
  persistBudgetBuilderState();
  renderBudgetBuilderDb();
}

function rollForwardToNextRound() {
  const rows = getBudgetBuilderViewRows();
  const missing = rows.filter((row) => row.actualPoints === null || row.actualPoints === undefined || row.actualPriceAfterRound === null || row.actualPriceAfterRound === undefined);
  if (missing.length && !window.confirm(`${missing.length} assets are missing actual data. Roll forward partial data anyway?`)) return;

  const backup = clone(budgetBuilderState);
  const nextRound = budgetBuilderState.activeRound + 1;
  const historyItems = rows.map((row) => {
    const actualPriceChange = row.actualPriceAfterRound == null ? null : row.actualPriceAfterRound - row.currentPrice;
    return {
      round: row.round,
      assetType: row.assetType,
      short: row.short,
      currentPrice: row.currentPrice,
      previousRace2Points: row.previousRace2Points,
      previousRace1Points: row.previousRace1Points,
      projectedCurrentRacePoints: row.projectedCurrentRacePoints,
      r7Points: row.previousRace2Points,
      r8Points: row.previousRace1Points,
      projectedPoints: row.projectedCurrentRacePoints,
      actualPoints: row.actualPoints,
      predictedPriceChange: row.predictedPriceChange,
      localPredictedPriceChange: row.predictedPriceChange,
      importedExpectedPriceChange: row.importedExpectedPriceChange,
      actualPriceAfterRound: row.actualPriceAfterRound,
      actualPriceChange,
      predictionErrorLocal: actualPriceChange == null ? null : actualPriceChange - row.predictedPriceChange,
      predictionErrorImported: actualPriceChange == null || row.importedExpectedPriceChange == null ? null : actualPriceChange - row.importedExpectedPriceChange,
    };
  });

  const nextRows = rows.map((row) => {
    const rolled = budgetModel.rollForwardBudgetAsset({ ...row, round: row.round ?? budgetBuilderState.activeRound }, row.actualPoints, row.actualPriceAfterRound);
    return normalizeBudgetBuilderRow({
      ...rolled,
      season: row.season,
      round: nextRound,
      assetType: row.assetType,
      short: row.short,
      r7Points: rolled.previousRace2Points,
      r8Points: rolled.previousRace1Points,
      projectedPoints: rolled.projectedCurrentRacePoints,
      importedExpectedPriceChange: null,
      actualPoints: null,
      actualPriceAfterRound: null,
    });
  });

  budgetBuilderState.backups.unshift({ savedAt: new Date().toISOString(), state: backup });
  budgetBuilderState.history.push(...historyItems);
  budgetBuilderState.rows = budgetBuilderState.rows.filter((row) => row.round !== nextRound).concat(nextRows);
  budgetBuilderState.activeRound = nextRound;
  persistBudgetBuilderState();
  renderBudgetBuilderDb();
}

function exportBudgetBuilderJson() {
  downloadTextFile(`budget-builder-r${budgetBuilderState.activeRound}.json`, JSON.stringify(budgetBuilderState, null, 2), "application/json");
}

function importBudgetBuilderJson(file) {
  if (!file) return;
  readTextFile(file, (text) => {
    try {
      const data = JSON.parse(text);
      if (Array.isArray(data)) {
        budgetBuilderState.rows = mergeBudgetBuilderRows(budgetBuilderState.rows, data.map(normalizeBudgetBuilderRow));
      } else {
        budgetBuilderState = {
          ...createInitialBudgetBuilderState(),
          ...data,
          rows: Array.isArray(data.rows) ? data.rows.map(normalizeBudgetBuilderRow) : budgetBuilderState.rows,
          filters: { ...createInitialBudgetBuilderState().filters, ...(data.filters || {}) },
        };
      }
      persistBudgetBuilderState();
      renderBudgetBuilderDb();
    } catch (error) {
      window.alert("Invalid JSON import file.");
    }
  });
}

function exportBudgetBuilderCsv() {
  const rows = getBudgetBuilderViewRows();
  const header = "assetType,short,currentPrice,previousPrice,previousRace2Points,previousRace1Points";
  const body = rows.map((row) => [
    row.assetType,
    row.short,
    row.currentPrice ?? "",
    row.previousPrice ?? "",
    row.previousRace2Points,
    row.previousRace1Points,
  ].join(","));
  downloadTextFile(`budget-builder-r${budgetBuilderState.activeRound}.csv`, [header, ...body].join("\n"), "text/csv");
}

function importBudgetBuilderCsv(file) {
  if (!file) return;
  readTextFile(file, (text) => {
    const rows = parseBudgetBuilderCsv(text).map((row) => normalizeBudgetBuilderRow({
      ...row,
      season: 2026,
      round: budgetBuilderState.activeRound,
    }));
    budgetBuilderState.rows = mergeBudgetBuilderRows(budgetBuilderState.rows, rows);
    persistBudgetBuilderState();
    renderBudgetBuilderDb();
  });
}

function parseBudgetBuilderCsv(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((header) => header.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(",").map((value) => value.trim());
    return headers.reduce((row, header, index) => {
      row[header] = ["currentPrice", "previousPrice", "previousRoundPrice", "previousRace2Points", "previousRace1Points", "projectedCurrentRacePoints", "r7Points", "r8Points", "projectedPoints", "importedExpectedPriceChange"].includes(header)
        ? nullableNumber(values[index], null)
        : values[index];
      return row;
    }, {});
  });
}

function mergeBudgetBuilderRows(existingRows, incomingRows) {
  const map = new Map(existingRows.map((row) => [`${row.round}:${budgetKey(row.assetType, row.short)}`, row]));
  incomingRows.forEach((row) => {
    const key = `${row.round}:${budgetKey(row.assetType, row.short)}`;
    map.set(key, { ...(map.get(key) || {}), ...row });
  });
  return Array.from(map.values());
}

function getBudgetCurrentPrice(row, assetType, short) {
  if (row.currentPrice !== null && row.currentPrice !== undefined) return row.currentPrice;
  const raceRecord = priceDatabase.races[getActivePriceRaceKey()] || {};
  const priceRecord = assetType === "driver" ? raceRecord.drivers?.[short] : raceRecord.constructors?.[short];
  return nullableNumber(priceRecord?.price, row.currentPrice ?? 0) ?? 0;
}

function getBudgetPreviousPrice(row, assetType, short) {
  if (row.previousPrice !== null && row.previousPrice !== undefined) return row.previousPrice;
  const previousRaceKey = getPreviousPriceRaceKey(getActivePriceRaceKey());
  const raceRecord = previousRaceKey ? priceDatabase.races[previousRaceKey] || {} : {};
  const priceRecord = assetType === "driver" ? raceRecord.drivers?.[short] : raceRecord.constructors?.[short];
  return nullableNumber(priceRecord?.price, null);
}

function budgetKey(assetType, short) {
  return `${assetType}:${normalizeBudgetBuilderShort(assetType, short)}`;
}

function normalizeBudgetBuilderShort(assetType, short) {
  const normalized = String(short || "").trim().toUpperCase();
  if (assetType === "constructor") return budgetBuilderConstructorAliases[normalized] || normalized;
  return normalized;
}

// This is an unofficial local model based on observed F1 Fantasy Budget Builder behavior. It is not official F1 Fantasy logic.
function getAssetTier(currentPrice) {
  return budgetModel.getAssetTier(currentPrice);
}

function getRollingPoints(previousRace2Points, previousRace1Points, projectedCurrentRacePoints) {
  return budgetModel.getRollingPoints(previousRace2Points, previousRace1Points, projectedCurrentRacePoints);
}

function getRollingPpm(currentPrice, r7Points, r8Points, projectedPoints) {
  return budgetModel.getRollingPPM(currentPrice, r7Points, r8Points, projectedPoints);
}

function getPriceBand(rollingPpm) {
  return budgetModel.getPerformanceBand(rollingPpm);
}

function getPredictedPriceChange(currentPrice, r7Points, r8Points, projectedPoints) {
  return budgetModel.getPredictedPriceChange(currentPrice, r7Points, r8Points, projectedPoints);
}

function getProjectedPriceAfter(currentPrice, priceChange, minimumPrice = 3.0) {
  return budgetModel.getProjectedPriceAfterRace(currentPrice, priceChange, minimumPrice);
}

function getPointsNeededForBand(currentPrice, r7Points, r8Points, targetBand) {
  return budgetModel.getPointsNeededForBand(currentPrice, r7Points, r8Points, targetBand);
}

function getPointsNeededForNextRise(currentPrice, r7Points, r8Points) {
  return budgetModel.getPointsNeededForNextRise(currentPrice, r7Points, r8Points);
}

function getPointsNeededToAvoidDrop(currentPrice, r7Points, r8Points) {
  return budgetModel.getPointsNeededToAvoidDrop(currentPrice, r7Points, r8Points);
}

function getDisplayedExpectedPriceChange(asset) {
  return {
    importedLabel: asset.importedExpectedPriceChange === undefined ? "" : "Imported expected change",
    importedExpectedPriceChange: asset.importedExpectedPriceChange,
    predictedLabel: "Model change",
    predictedPriceChange: getPredictedPriceChange(
      asset.currentPrice,
      asset.previousRace2Points ?? asset.r7Points,
      asset.previousRace1Points ?? asset.r8Points,
      asset.projectedCurrentRacePoints ?? asset.projectedPoints
    ),
  };
}

function calculateModel() {
  const base = calculateTeamTotals("base");
  const chip = calculateTeamTotals("chip");
  const transfer = calculateTeamTotals("transfer");
  const transferPenalty = Math.max(0, toNumber(state.transfers.plannedTransfers) - toNumber(state.transfers.freeTransfers)) * 10;
  const riskAdjustment = calculateRiskAdjustment();
  const rawDelta = chip.expected - base.expected;
  const finalDelta = rawDelta - transferPenalty - riskAdjustment;
  const expectedBudgetDelta = chip.priceChange - base.priceChange;
  const confidence = calculateConfidence();
  const recommendation = getRecommendation(finalDelta, confidence);
  const reasons = buildReasons({ base, chip, transfer, rawDelta, transferPenalty, riskAdjustment, finalDelta, expectedBudgetDelta, confidence, recommendation });

  return {
    base,
    chip,
    transfer,
    rawDelta,
    transferPenalty,
    riskAdjustment,
    finalDelta,
    expectedBudgetDelta,
    confidence,
    recommendation,
    reasons,
  };
}

function calculateTeamTotals(teamKey) {
  const assets = state.teams[teamKey] || [];
  return assets.reduce(
    (totals, item) => {
      const multiplier = item.captain ? 2 : 1;
      totals.expected += toNumber(item.expected) * multiplier;
      totals.actual += toNumber(item.actual) * multiplier;
      totals.price += toNumber(item.price);
      totals.priceChange += toNumber(item.priceChange);
      return totals;
    },
    { expected: 0, actual: 0, price: 0, priceChange: 0 }
  );
}

function calculateRiskAdjustment() {
  const weights = {
    weatherRisk: { Low: 0, Medium: 8, High: 20 },
    tyreRisk: { Low: 0, Medium: 7, High: 15 },
    dnfRisk: { Low: 0, Medium: 8, High: 18 },
    constructorRisk: { Low: 0, Medium: 6, High: 14 },
  };
  return Object.entries(weights).reduce((sum, [key, values]) => {
    return sum + (values[state.risks[key]] ?? 0);
  }, 0);
}

function calculateConfidence() {
  const riskScore = { Low: 0, Medium: 12, High: 25 };
  const total =
    (riskScore[state.risks.weatherRisk] ?? 0) +
    (riskScore[state.risks.tyreRisk] ?? 0) +
    (riskScore[state.risks.dnfRisk] ?? 0) +
    (riskScore[state.risks.constructorRisk] ?? 0);
  return clamp(100 - total, 0, 100);
}

function getRecommendation(finalDelta, confidence) {
  const labels = ["Hold chip", "Conditional / wait for more data", "Strong chip candidate"];
  let level = finalDelta >= 100 ? 2 : finalDelta >= 70 ? 1 : 0;

  if (state.risks.weatherRisk === "High") {
    level = Math.max(0, level - 1);
  }

  const warnings = [];
  if (state.risks.weatherRisk === "High") warnings.push("날씨 리스크가 높아 추천 단계를 한 단계 낮췄습니다.");
  if (state.risks.tyreRisk === "High") warnings.push("타이어 스트레스 리스크가 높습니다.");
  if (state.risks.constructorRisk === "High" || confidence < 50) warnings.push("Wait for FP1/SQ confirmation");

  return {
    level,
    label: labels[level],
    warnings,
  };
}

function buildReasons(model) {
  const reasons = [
    `최종 보정 델타 ${formatSignedPoints(model.finalDelta)}`,
    `신뢰도 ${Math.round(model.confidence)} / 날씨 ${state.risks.weatherRisk}`,
    `예상 예산 변화 ${formatSignedMoney(model.expectedBudgetDelta)}`,
  ];
  if (state.risks.tyreRisk === "High") reasons[1] = "타이어 스트레스 High - 전략 보류 신호";
  if (state.risks.constructorRisk === "High") reasons[2] = "컨스트럭터 불확실성 High - FP1/SQ 확인";
  return reasons;
}

function renderDeltaSummary(model) {
  const rows = [
    ["Base team expected points", formatPoints(model.base.expected), ""],
    ["Limitless team expected points", formatPoints(model.chip.expected), ""],
    ["Transfer option expected points", formatPoints(model.transfer.expected), ""],
    ["Raw delta", formatSignedPoints(model.rawDelta), signedClass(model.rawDelta)],
    ["Transfer penalty", model.transferPenalty ? `-${formatPoints(model.transferPenalty)}` : "0 pts", model.transferPenalty ? "negative" : ""],
    ["Risk adjustment", model.riskAdjustment ? `-${formatPoints(model.riskAdjustment)}` : "0 pts", model.riskAdjustment ? "negative" : ""],
    ["Final adjusted delta", formatSignedPoints(model.finalDelta), `final ${signedClass(model.finalDelta)}`],
    ["Expected budget gain/loss", formatSignedMoney(model.expectedBudgetDelta), signedClass(model.expectedBudgetDelta)],
  ];

  document.getElementById("deltaSummary").innerHTML = rows
    .map(([label, value, className]) => `
      <div class="summary-row ${className}">
        <span>${escapeHtml(label)}</span>
        <strong>${escapeHtml(value)}</strong>
      </div>
    `)
    .join("");
}

function renderRecommendation(model) {
  const warningHtml = model.recommendation.warnings
    .map((warning) => `<span class="warning-line">${escapeHtml(warning)}</span>`)
    .join("");

  document.getElementById("recommendationBox").innerHTML = `
    <strong>${escapeHtml(model.recommendation.label)}</strong>
    <span>기준: 100+ strong, 70-99 conditional, 70 미만 hold. 날씨 High는 자동 하향.</span>
    ${warningHtml}
  `;
}

function renderRiskMeter(model) {
  const confidence = Math.round(model.confidence);
  document.getElementById("confidenceScore").textContent = `${confidence}`;
  document.getElementById("riskMeterFill").style.width = `${100 - confidence}%`;
}

function renderPreviews(model) {
  renderStreamPreview(model);
  renderShortsPreview(model);
}

function renderStreamPreview(model) {
  const stream = document.getElementById("streamPreview");
  stream.innerHTML = `
    <header class="stream-header">
      <div>
        <span>${escapeHtml(state.settings.channelSubtitle)}</span>
        <h3>${escapeHtml(state.settings.channelTitle)}</h3>
      </div>
      <span>${escapeHtml(state.meta.gpName)} · ${escapeHtml(state.meta.sessionName)}</span>
    </header>
    <section class="stream-body">
      ${renderPreviewTeam("Base Team", "base", model.base)}
      ${renderPreviewTeam("Limitless Team", "chip", model.chip)}
      ${renderPreviewTeam("Transfer Options", "transfer", model.transfer)}
      <article class="preview-card">
        <h4>Delta Summary</h4>
        <div class="preview-list">
          <div><span>Raw delta</span><strong>${escapeHtml(formatSignedPoints(model.rawDelta))}</strong></div>
          <div><span>Penalty</span><strong>-${escapeHtml(formatPoints(model.transferPenalty))}</strong></div>
          <div><span>Risk adj.</span><strong>-${escapeHtml(formatPoints(model.riskAdjustment))}</strong></div>
          <div><span>Budget</span><strong>${escapeHtml(formatSignedMoney(model.expectedBudgetDelta))}</strong></div>
        </div>
      </article>
    </section>
    <footer class="stream-footer">
      <div class="stream-reco">
        <strong>${escapeHtml(model.recommendation.label)}</strong>
        <span>${escapeHtml(model.reasons[0])} · ${escapeHtml(model.reasons[1])}</span>
      </div>
      <div class="stream-delta">
        <span>FINAL DELTA</span>
        <strong>${escapeHtml(formatSignedPoints(model.finalDelta))}</strong>
      </div>
    </footer>
  `;
}

function renderPreviewTeam(title, teamKey, totals) {
  const items = [...state.teams[teamKey]]
    .sort((a, b) => Number(Boolean(b.captain)) - Number(Boolean(a.captain)))
    .slice(0, 6);
  const className = teamKey === "chip" ? "chip-title" : "";
  return `
    <article class="preview-card ${className}">
      <h4>${escapeHtml(title)}</h4>
      <div class="preview-list">
        ${items
          .map((item) => `
            <div>
              <span>${escapeHtml(item.captain ? `2X ${item.name}` : item.name)}</span>
              <strong>${escapeHtml(formatPoints(toNumber(item.expected) * (item.captain ? 2 : 1)))}</strong>
            </div>
          `)
          .join("")}
        <div><span>Total</span><strong>${escapeHtml(formatPoints(totals.expected))}</strong></div>
      </div>
    </article>
  `;
}

function renderShortsPreview(model) {
  const shorts = document.getElementById("shortsPreview");
  shorts.innerHTML = `
    <header class="shorts-header">
      <div>
        <span>${escapeHtml(state.settings.channelSubtitle)}</span>
        <h3>${escapeHtml(state.meta.gpName)}</h3>
      </div>
      <span>${escapeHtml(state.meta.sessionTime)}</span>
    </header>
    <section class="shorts-decision">
      <span>Main Decision</span>
      <strong>${escapeHtml(state.settings.mainDecision)}</strong>
    </section>
    <section class="shorts-stats">
      <div class="shorts-stat"><span>Base score</span><strong>${escapeHtml(formatPoints(model.base.expected))}</strong></div>
      <div class="shorts-stat"><span>Chip score</span><strong>${escapeHtml(formatPoints(model.chip.expected))}</strong></div>
      <div class="shorts-stat"><span>Delta</span><strong>${escapeHtml(formatSignedPoints(model.finalDelta))}</strong></div>
      <div class="shorts-stat"><span>Reco</span><strong>${escapeHtml(shortLabel(model.recommendation.label))}</strong></div>
    </section>
    <section class="shorts-reasons">
      ${model.reasons.map((reason) => `<div>${escapeHtml(reason)}</div>`).join("")}
    </section>
  `;
}

function renderStandaloneTeamBuilder() {
  const container = document.getElementById("teamBuilderMirror");
  if (!container) return;
  const poolScrollTop = container.querySelector(".builder-pool-list")?.scrollTop || 0;
  const builder = getStandaloneTeamBuilderState();
  const selectedDrivers = builder.drivers.map((short) => getFantasyAssetOption("driver", short)).filter(Boolean);
  const selectedConstructors = builder.constructors.map((short) => getFantasyAssetOption("constructor", short)).filter(Boolean);
  const totalCost = [...selectedDrivers, ...selectedConstructors].reduce((sum, asset) => sum + toNumber(asset.price), 0);
  const budgetLimit = getStandaloneBudgetLimit();
  const remaining = budgetLimit === null ? null : budgetLimit - totalCost;
  const listType = builder.listType === "constructor" ? "constructor" : "driver";
  const poolRows = getStandaloneBuilderPoolRows(listType);

  container.innerHTML = `
    <section class="standalone-builder-layout">
      <article class="fantasy-team-card standalone-builder-card">
        <header class="fantasy-team-header">
          <div class="fantasy-team-title">
            <input class="fantasy-team-tag builder standalone-builder-tag-input" data-builder-team-tag aria-label="Team initials" type="text" maxlength="2" value="${escapeAttr(builder.teamTag)}">
            <input class="standalone-builder-team-name-input" data-builder-team-name aria-label="Team name" type="text" value="${escapeAttr(builder.teamName)}">
          </div>
          <div class="standalone-builder-header-actions">
            <button type="button" class="standalone-builder-capture" data-builder-capture="true" data-capture-exclude="true" title="Save the selected team card as a PNG">Capture</button>
            <div class="fantasy-transfer-readout">
              <span>Total Cost</span>
              <strong class="${remaining !== null && remaining < 0 ? "negative" : ""}">${escapeHtml(formatMoney(totalCost))}</strong>
            </div>
          </div>
        </header>
        <section class="fantasy-roster">
          <div class="fantasy-driver-grid">
            ${renderStandaloneBuilderSlots(selectedDrivers, "driver", 5)}
          </div>
          <div class="fantasy-divider"></div>
          <div class="fantasy-constructor-grid">
            ${renderStandaloneBuilderSlots(selectedConstructors, "constructor", 2)}
          </div>
        </section>
        <footer class="standalone-builder-footer">
          <label>
            <span>Budget limit</span>
            <input data-builder-budget type="number" step="0.1" placeholder="No cap" value="${escapeAttr(builder.budgetLimit ?? "")}">
          </label>
          <div>
            <span>${remaining === null ? "Open build" : "Remaining"}</span>
            <strong class="${remaining !== null && remaining < 0 ? "negative" : ""}">${escapeHtml(remaining === null ? "No cap" : formatMoney(remaining))}</strong>
          </div>
          <button type="button" class="ghost-button" data-builder-clear="true">Clear</button>
        </footer>
      </article>

      <aside class="builder-pool-panel">
        <header>
          <div class="builder-pool-tabs">
            <button type="button" class="${listType === "driver" ? "active" : ""}" data-builder-tab="driver">Drivers</button>
            <button type="button" class="${listType === "constructor" ? "active" : ""}" data-builder-tab="constructor">Constructors</button>
          </div>
          <label class="builder-search">
            <span>Search</span>
            <input data-builder-search type="search" placeholder="Search ${listType === "driver" ? "drivers" : "constructors"}" value="${escapeAttr(builder.search || "")}">
          </label>
        </header>
        <div class="builder-pool-heading">
          ${renderStandaloneBuilderSortButton("asset", "Asset", builder)}
          ${renderStandaloneBuilderSortButton("picked", "% Picked", builder)}
          ${renderStandaloneBuilderSortButton("points", "Season Pts", builder)}
          ${renderStandaloneBuilderSortButton("value", "Value", builder)}
          <span></span>
        </div>
        <div class="builder-pool-list">
          ${poolRows.map((asset) => renderStandaloneBuilderPoolRow(asset, listType, totalCost)).join("")}
        </div>
      </aside>
    </section>
  `;
  restoreStandaloneBuilderPoolScroll(poolScrollTop);
}

function restoreStandaloneBuilderPoolScroll(scrollTop = 0) {
  requestAnimationFrame(() => {
    const list = document.querySelector("#teamBuilderMirror .builder-pool-list");
    if (list) list.scrollTop = scrollTop;
  });
}

async function captureStandaloneTeamBuilderCard(button) {
  const card = document.querySelector("#teamBuilderMirror .standalone-builder-card");
  if (!card || button.disabled) return;

  if (button.dataset.captureUrl) {
    downloadPreparedTeamBuilderCapture(button);
    return;
  }

  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = "Saving";
  let capturePrepared = false;
  let captureTarget = null;

  try {
    if (typeof window.html2canvas !== "function") throw new Error("Capture renderer is unavailable");
    captureTarget = createTeamBuilderCaptureTarget(card);
    const canvas = await window.html2canvas(captureTarget, {
      backgroundColor: null,
      logging: false,
      scale: 2,
      useCORS: true,
      ignoreElements: (element) => element.hasAttribute("data-capture-exclude"),
      onclone: (captureDocument) => applyTeamBuilderCaptureStyles(captureTarget, captureDocument),
    });
    const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!pngBlob) throw new Error("PNG generation failed");
    button.dataset.captureUrl = URL.createObjectURL(pngBlob);
    button.textContent = "Download PNG";
    button.title = "Save the prepared team card PNG";
    capturePrepared = true;
  } catch (error) {
    console.error("Unable to capture Team Builder card", error);
    button.textContent = "Retry";
  } finally {
    captureTarget?.remove();
    button.disabled = false;
    if (!capturePrepared) {
      window.setTimeout(() => {
        button.textContent = originalLabel;
      }, 1200);
    }
  }
}

function createTeamBuilderCaptureTarget(card) {
  const bounds = card.getBoundingClientRect();
  const captureTarget = card.cloneNode(true);
  captureTarget.classList.add("standalone-builder-capture-target");
  captureTarget.querySelector(".standalone-builder-footer")?.remove();
  captureTarget.querySelectorAll("[data-capture-exclude]").forEach((element) => element.remove());
  captureTarget.setAttribute("aria-hidden", "true");
  captureTarget.style.position = "fixed";
  captureTarget.style.left = "-10000px";
  captureTarget.style.top = "0";
  captureTarget.style.width = `${Math.ceil(bounds.width)}px`;
  captureTarget.style.height = "auto";
  captureTarget.style.minHeight = "0";
  captureTarget.style.maxHeight = "none";
  captureTarget.style.alignSelf = "start";
  captureTarget.style.gridTemplateRows = "auto auto";
  captureTarget.style.pointerEvents = "none";
  document.body.append(captureTarget);
  return captureTarget;
}

function downloadPreparedTeamBuilderCapture(button) {
  const captureUrl = button.dataset.captureUrl;
  if (!captureUrl) return;
  const link = document.createElement("a");
  link.href = captureUrl;
  link.download = "pitwall-team-builder.png";
  document.body.append(link);
  link.click();
  link.remove();
  button.disabled = true;
  button.textContent = "Saved";
  window.setTimeout(() => {
    URL.revokeObjectURL(captureUrl);
    delete button.dataset.captureUrl;
    button.disabled = false;
    button.textContent = "Capture";
    button.title = "Save the selected team card as a PNG";
  }, 1200);
}

function applyTeamBuilderCaptureStyles(sourceCard, captureDocument) {
  const sourceAssets = [...sourceCard.querySelectorAll(".fantasy-asset")];
  const clonedAssets = [...captureDocument.querySelectorAll(".standalone-builder-capture-target .fantasy-asset")];
  clonedAssets.forEach((asset, index) => {
    const sourceAsset = sourceAssets[index];
    const color = rgbaFromHex(getComputedStyle(sourceAsset).getPropertyValue("--fantasy-color"), 0.22);
    const glow = rgbaFromHex(getComputedStyle(sourceAsset).getPropertyValue("--fantasy-color"), 0.34);
    const imageBand = asset.querySelector(".fantasy-image-band");
    const code = asset.querySelector(".fantasy-code");
    const image = asset.querySelector("img");
    if (imageBand) imageBand.style.background = `linear-gradient(135deg, ${color}, transparent 58%), rgba(2, 9, 14, 0.94)`;
    if (code) code.style.textShadow = `0 0 10px ${glow}`;
    if (image) {
      // html2canvas misreads the oversized in-app crop; preserve the photo aspect ratio in PNG output.
      image.style.width = "100%";
      image.style.height = "100%";
      image.style.objectFit = "cover";
      image.style.objectPosition = asset.classList.contains("driver") ? "center 12%" : "center";
    }
  });
}

function rgbaFromHex(color, alpha) {
  const value = String(color || "").trim().replace("#", "");
  const normalized = value.length === 3
    ? value.split("").map((digit) => digit + digit).join("")
    : value;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return `rgba(36, 230, 208, ${alpha})`;
  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function getStandaloneTeamBuilderState() {
  if (!state.teamBuilder || typeof state.teamBuilder !== "object") {
    state.teamBuilder = { drivers: [], constructors: [], budgetLimit: "", listType: "driver", search: "", sortKey: "value", sortDirection: "desc" };
  }
  if (!Array.isArray(state.teamBuilder.drivers)) state.teamBuilder.drivers = [];
  if (!Array.isArray(state.teamBuilder.constructors)) state.teamBuilder.constructors = [];
  if (typeof state.teamBuilder.teamName !== "string") state.teamBuilder.teamName = "Team Builder";
  if (typeof state.teamBuilder.teamTag !== "string") state.teamBuilder.teamTag = "TB";
  state.teamBuilder.teamTag = state.teamBuilder.teamTag.replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase() || "TB";
  if (!state.teamBuilder.listType) state.teamBuilder.listType = "driver";
  if (!["asset", "picked", "points", "value"].includes(state.teamBuilder.sortKey)) state.teamBuilder.sortKey = "value";
  if (!["asc", "desc"].includes(state.teamBuilder.sortDirection)) state.teamBuilder.sortDirection = "desc";
  return state.teamBuilder;
}

function renderStandaloneBuilderSortButton(key, label, builder) {
  const active = builder.sortKey === key;
  const indicator = active ? builder.sortDirection === "asc" ? "^" : "v" : "";
  return `
    <button type="button" class="${active ? "active" : ""}" data-builder-sort="${escapeAttr(key)}" aria-pressed="${active ? "true" : "false"}">
      <span>${escapeHtml(label)}</span>
      <small>${escapeHtml(indicator)}</small>
    </button>
  `;
}

function renderStandaloneBuilderSlots(selectedAssets, assetType, maxSlots) {
  const slots = selectedAssets.slice(0, maxSlots).map((asset, index) => renderStandaloneBuilderSelectedAsset(asset, assetType, index));
  while (slots.length < maxSlots) {
    slots.push(`
      <article class="fantasy-asset ${assetType} builder-empty-slot">
        <div class="fantasy-image-band"><span>${assetType === "driver" ? "DR" : "CT"}</span></div>
        <div class="fantasy-asset-strip"><span class="fantasy-code">EMPTY</span></div>
      </article>
    `);
  }
  return slots.join("");
}

function renderStandaloneBuilderSelectedAsset(asset, assetType, index) {
  const imagePath = getStandaloneBuilderSelectedImagePath(asset, assetType);
  const arrow = formatFantasyArrow(asset.priceChange);
  return `
    <article class="fantasy-asset ${escapeAttr(assetType)} standalone-selected-asset" draggable="true" data-builder-selected="true" data-asset-type="${escapeAttr(assetType)}" data-short="${escapeAttr(asset.short)}" data-builder-index="${escapeAttr(index)}" style="--fantasy-color: ${escapeAttr(asset.color || "#24e6d0")}">
      <button type="button" class="builder-remove-asset" data-builder-remove="true" data-asset-type="${escapeAttr(assetType)}" data-short="${escapeAttr(asset.short)}">×</button>
      <div class="fantasy-image-band">
        <img src="${escapeAttr(imagePath)}" alt="${escapeAttr(asset.name)}" decoding="async">
      </div>
      <div class="fantasy-asset-strip" title="${escapeAttr(asset.name)}">
        <span class="fantasy-code">${escapeHtml(asset.short)}</span>
        <strong>${escapeHtml(formatMoney(asset.price))}</strong>
        <span class="fantasy-arrow ${escapeAttr(arrow.className)}">${escapeHtml(arrow.symbol)}</span>
      </div>
    </article>
  `;
}

function getStandaloneBuilderPoolRows(assetType) {
  const builder = getStandaloneTeamBuilderState();
  const query = normalizeLookup(builder.search || "");
  return getFantasyAssetOptions(assetType)
    .filter((asset) => {
      if (!query) return true;
      return normalizeLookup(`${asset.short} ${asset.name} ${asset.team}`).includes(query);
    })
    .sort((a, b) => compareStandaloneBuilderAssets(a, b, assetType, builder));
}

function compareStandaloneBuilderAssets(a, b, assetType, builder) {
  const direction = builder.sortDirection === "asc" ? 1 : -1;
  const key = builder.sortKey || "value";
  if (key === "asset") {
    return a.short.localeCompare(b.short) * direction || a.name.localeCompare(b.name);
  }
  const aValue = getStandaloneBuilderSortValue(a, assetType, key);
  const bValue = getStandaloneBuilderSortValue(b, assetType, key);
  return (aValue - bValue) * direction || a.short.localeCompare(b.short);
}

function getStandaloneBuilderSortValue(asset, assetType, key) {
  if (key === "picked") return getStandaloneBuilderAssetMeta(asset, assetType).picked;
  if (key === "points") return getStandaloneBuilderAssetMeta(asset, assetType).seasonPoints;
  return toNumber(asset.price);
}

function setStandaloneBuilderSort(key) {
  const builder = getStandaloneTeamBuilderState();
  const nextKey = ["asset", "picked", "points", "value"].includes(key) ? key : "value";
  if (builder.sortKey === nextKey) {
    builder.sortDirection = builder.sortDirection === "asc" ? "desc" : "asc";
  } else {
    builder.sortKey = nextKey;
    builder.sortDirection = getDefaultStandaloneBuilderSortDirection(nextKey);
  }
  renderStandaloneTeamBuilder();
  persistCurrent();
}

function getDefaultStandaloneBuilderSortDirection(key) {
  return key === "asset" ? "asc" : "desc";
}

function renderStandaloneBuilderPoolRow(asset, assetType, currentTotal) {
  const builder = getStandaloneTeamBuilderState();
  const selected = assetType === "driver" ? builder.drivers.includes(asset.short) : builder.constructors.includes(asset.short);
  const disabledReason = getStandaloneBuilderDisabledReason(asset, assetType, currentTotal, selected);
  const disabled = Boolean(disabledReason);
  const imagePath = getStandaloneBuilderPoolImagePath(asset, assetType);
  const meta = getStandaloneBuilderAssetMeta(asset, assetType);
  const arrow = formatFantasyArrow(asset.priceChange);
  const statusLabel = disabled ? disabledReason : selected ? "Selected" : "Pick";
  return `
    <article class="builder-pool-row ${escapeAttr(assetType)} ${selected ? "selected" : ""} ${disabled ? "disabled" : ""}" data-builder-row="true" data-asset-type="${escapeAttr(assetType)}" data-short="${escapeAttr(asset.short)}" style="--asset-color: ${escapeAttr(asset.color || "#24e6d0")}" title="${escapeAttr(disabledReason || (selected ? "Click to remove" : "Click to add"))}">
      <div class="builder-pool-thumb">
        <img src="${escapeAttr(imagePath)}" alt="${escapeAttr(asset.name)}" decoding="async">
      </div>
      <div class="builder-pool-name">
        <span>${escapeHtml(assetType === "driver" ? asset.name.split(" ").slice(0, -1).join(" ") || asset.name : asset.name)}</span>
        <strong>${escapeHtml(assetType === "driver" ? asset.name.split(" ").at(-1) : asset.short)}</strong>
      </div>
      <strong>${escapeHtml(formatPercent(meta.picked))}</strong>
      <strong>${escapeHtml(formatPoints(meta.seasonPoints))}</strong>
      <div class="builder-pool-price">
        <strong>${escapeHtml(formatMoney(asset.price))}</strong>
        <span class="${escapeAttr(arrow.className)}">${escapeHtml(arrow.symbol)} ${escapeHtml(formatSignedMoney(asset.priceChange))}</span>
      </div>
      <button type="button" data-builder-asset="true" data-asset-type="${escapeAttr(assetType)}" data-short="${escapeAttr(asset.short)}" ${disabled ? "disabled" : ""} title="${escapeAttr(disabledReason || (selected ? "Remove" : "Add"))}">${selected ? "−" : "+"}</button>
    </article>
  `;
}

function renderStandaloneBuilderPoolRow(asset, assetType, currentTotal) {
  const builder = getStandaloneTeamBuilderState();
  const selected = assetType === "driver" ? builder.drivers.includes(asset.short) : builder.constructors.includes(asset.short);
  const disabledReason = getStandaloneBuilderDisabledReason(asset, assetType, currentTotal, selected);
  const disabled = Boolean(disabledReason);
  const imagePath = getStandaloneBuilderPoolImagePath(asset, assetType);
  const meta = getStandaloneBuilderAssetMeta(asset, assetType);
  const arrow = formatFantasyArrow(asset.priceChange);
  const statusLabel = disabled ? disabledReason : selected ? "Selected" : "Pick";
  return `
    <article class="builder-pool-row ${escapeAttr(assetType)} ${selected ? "selected" : ""} ${disabled ? "disabled" : ""}" data-builder-row="true" data-asset-type="${escapeAttr(assetType)}" data-short="${escapeAttr(asset.short)}" style="--asset-color: ${escapeAttr(asset.color || "#24e6d0")}" title="${escapeAttr(disabledReason || (selected ? "Click to remove" : "Click to add"))}">
      <div class="builder-pool-thumb">
        <img src="${escapeAttr(imagePath)}" alt="${escapeAttr(asset.name)}" decoding="async">
      </div>
      <div class="builder-pool-name">
        <span>${escapeHtml(assetType === "driver" ? asset.name.split(" ").slice(0, -1).join(" ") || asset.name : asset.name)}</span>
        <strong>${escapeHtml(assetType === "driver" ? asset.name.split(" ").at(-1) : asset.short)}</strong>
      </div>
      <strong>${escapeHtml(formatPercent(meta.picked))}</strong>
      <strong>${escapeHtml(formatPoints(meta.seasonPoints))}</strong>
      <div class="builder-pool-price">
        <strong>${escapeHtml(formatMoney(asset.price))}</strong>
        <span class="${escapeAttr(arrow.className)}">${escapeHtml(arrow.symbol)} ${escapeHtml(formatSignedMoney(asset.priceChange))}</span>
      </div>
      <span class="builder-row-status">${escapeHtml(statusLabel)}</span>
    </article>
  `;
}

function getStandaloneBuilderDisabledReason(asset, assetType, currentTotal, selected) {
  if (selected) return "";
  const builder = getStandaloneTeamBuilderState();
  const list = assetType === "driver" ? builder.drivers : builder.constructors;
  const max = assetType === "driver" ? 5 : 2;
  if (list.length >= max) return "Slot full";
  const budgetLimit = getStandaloneBudgetLimit();
  if (budgetLimit !== null && currentTotal + toNumber(asset.price) > budgetLimit + 0.0001) return "Over budget";
  return "";
}

function getStandaloneBuilderSelectedImagePath(asset, assetType) {
  const sourceImage = String(asset.image || "");
  const assetFolder = assetType === "constructor" ? "constructors" : "drivers";
  return `/public/assets/${assetFolder}/${sourceImage}`;
}

function getStandaloneBuilderPoolImagePath(asset, assetType) {
  const sourceImage = String(asset.image || "");
  const teamBuilderImage = assetType === "driver"
    ? sourceImage.replace("front.avif", "left.avif")
    : sourceImage;
  return `/public/assets/team-builder/${teamBuilderImage}`;
}

function getStandaloneBudgetLimit() {
  const value = nullableNumber(getStandaloneTeamBuilderState().budgetLimit, null);
  return value && value > 0 ? value : null;
}

function toggleStandaloneBuilderAsset(assetType, short) {
  const builder = getStandaloneTeamBuilderState();
  const list = assetType === "driver" ? builder.drivers : builder.constructors;
  const index = list.indexOf(short);
  if (index >= 0) {
    list.splice(index, 1);
  } else {
    const selectedTotal = [...builder.drivers.map((code) => getFantasyAssetOption("driver", code)), ...builder.constructors.map((code) => getFantasyAssetOption("constructor", code))]
      .reduce((sum, asset) => sum + toNumber(asset?.price), 0);
    const asset = getFantasyAssetOption(assetType, short);
    if (getStandaloneBuilderDisabledReason(asset, assetType, selectedTotal, false)) return;
    list.push(short);
  }
  renderStandaloneTeamBuilder();
  persistCurrent();
}

function removeStandaloneBuilderAsset(assetType, short) {
  const builder = getStandaloneTeamBuilderState();
  const list = assetType === "driver" ? builder.drivers : builder.constructors;
  const index = list.indexOf(short);
  if (index >= 0) list.splice(index, 1);
  renderStandaloneTeamBuilder();
  persistCurrent();
}

function handleStandaloneBuilderDragStart(event) {
  const asset = event.target.closest("[data-builder-selected]");
  if (!asset) return;
  event.stopPropagation();
  standaloneBuilderDragState = {
    assetType: asset.dataset.assetType,
    index: Number(asset.dataset.builderIndex),
  };
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("application/json", JSON.stringify(standaloneBuilderDragState));
  asset.classList.add("dragging");
}

function handleStandaloneBuilderDragOver(event) {
  const asset = event.target.closest("[data-builder-selected]");
  if (!asset || asset.classList.contains("dragging")) return;
  const source = readStandaloneBuilderDragData(event);
  if (!source || source.assetType !== asset.dataset.assetType) return;
  event.preventDefault();
  asset.classList.add("drag-over");
}

function handleStandaloneBuilderDragLeave(event) {
  event.target.closest("[data-builder-selected]")?.classList.remove("drag-over");
}

function handleStandaloneBuilderDrop(event) {
  const target = event.target.closest("[data-builder-selected]");
  if (!target) return;
  const source = readStandaloneBuilderDragData(event);
  if (!source || source.assetType !== target.dataset.assetType) return;
  event.preventDefault();
  document.querySelectorAll(".standalone-selected-asset.drag-over").forEach((asset) => asset.classList.remove("drag-over"));
  reorderStandaloneBuilderAssets(source.assetType, source.index, Number(target.dataset.builderIndex));
  standaloneBuilderDragState = null;
}

function handleStandaloneBuilderDragEnd() {
  standaloneBuilderDragState = null;
  document.querySelectorAll(".standalone-selected-asset.dragging, .standalone-selected-asset.drag-over").forEach((asset) => {
    asset.classList.remove("dragging", "drag-over");
  });
}

function readStandaloneBuilderDragData(event) {
  if (standaloneBuilderDragState) return standaloneBuilderDragState;
  try {
    return JSON.parse(event.dataTransfer.getData("application/json") || "null");
  } catch (error) {
    return null;
  }
}

function reorderStandaloneBuilderAssets(assetType, sourceIndex, targetIndex) {
  if (sourceIndex === targetIndex) return;
  const builder = getStandaloneTeamBuilderState();
  const list = assetType === "driver" ? builder.drivers : builder.constructors;
  if (!Array.isArray(list) || sourceIndex < 0 || targetIndex < 0 || sourceIndex >= list.length || targetIndex >= list.length) return;
  const [moved] = list.splice(sourceIndex, 1);
  list.splice(targetIndex, 0, moved);
  renderStandaloneTeamBuilder();
  persistCurrent();
}

function getStandaloneBuilderAssetMeta(asset, assetType) {
  const row = getBudgetBuilderViewRows().find((item) => item.assetType === assetType && item.short === asset.short);
  const marketRecord = assetType === "driver" ? driverMarketData[asset.short] : constructorMarketData[asset.short];
  const historyTotal = getFantasySeasonPointTotal(assetType, asset.short);
  const seed = asset.short.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return {
    picked: normalizePickedRate(marketRecord?.picked ?? asset.picked ?? ((seed % 34) + 4)),
    seasonPoints: historyTotal ?? Math.round(toNumber(row?.r7Points) + toNumber(row?.r8Points) + toNumber(row?.projectedPoints)),
  };
}

function normalizePickedRate(value) {
  const numeric = nullableNumber(value, null);
  if (numeric === null) return 0;
  return numeric > 1 ? numeric / 100 : numeric;
}

function getFantasySeasonPointTotal(assetType, short) {
  const source = assetType === "constructor" ? FANTASY_POINTS_HISTORY.constructors : FANTASY_POINTS_HISTORY.drivers;
  const values = source?.[short];
  if (!Array.isArray(values)) return null;
  return values.reduce((sum, value) => sum + toNumber(value), 0);
}

function formatPercent(value) {
  return `${(toNumber(value) * 100).toFixed(1)}%`;
}

function renderChipPlanner(model) {
  const teamCards = (state.fantasyTeams || []).map((team) => {
    const chips = ensureFantasyTeamChips(team);
    const activeChip = getFantasyTeamActiveChip(team);
    return `
      <article class="chip-planner-team">
        <header>
          <div>
            <span>${escapeHtml(team.tag)}</span>
            <h3>${escapeHtml(team.name)}</h3>
          </div>
          <strong>${escapeHtml(activeChip ? `${fantasyChipDefinitions[activeChip].label} active` : "No active chip")}</strong>
        </header>
        <div class="chip-planner-status">
          ${fantasyChipOrder.map((code) => {
            const definition = fantasyChipDefinitions[code];
            const chip = chips[code];
            const statusLabel = chip.isUsed ? "Already Used" : activeChip === code ? "Active" : "Available";
            return `
              <div class="${chip.isUsed ? "used" : ""} ${activeChip === code ? "active" : ""}">
                <span>${escapeHtml(definition.label)}</span>
                <strong>${escapeHtml(statusLabel)}</strong>
                <small>${escapeHtml(chip.usedGpName || definition.name)}</small>
              </div>
            `;
          }).join("")}
        </div>
      </article>
    `;
  }).join("");

  const educationCards = fantasyChipOrder.map((code) => {
    const definition = fantasyChipDefinitions[code];
    return `
      <article class="chip-education-card">
        <header>
          <span>${escapeHtml(definition.label)}</span>
          <h3>${escapeHtml(definition.name)}</h3>
        </header>
        <p>${escapeHtml(definition.description)}</p>
        <dl>
          <dt>Use</dt><dd>${escapeHtml(definition.strategicUse)}</dd>
          <dt>Risk</dt><dd>${escapeHtml(definition.riskNotes)}</dd>
        </dl>
      </article>
    `;
  }).join("");

  return `
    <section class="chip-planner-layout">
      <div class="chip-planner-teams">${teamCards}</div>
      <div class="chip-education-grid">${educationCards}</div>
      <article class="chip-warning-card">
        <strong>Rule check</strong>
        <span>Chip rules can change. This dashboard uses a local strategy model and should be checked against the official F1 Fantasy rules before lock.</span>
        <small>Current dashboard recommendation: ${escapeHtml(model.recommendation.label)}</small>
      </article>
    </section>
  `;
}

function updateSecondaryTabs(model = calculateModel()) {
  const standaloneTeamBuilder = document.getElementById("teamBuilderMirror");
  if (standaloneTeamBuilder) renderStandaloneTeamBuilder();
  const teamBuilder = null;
  if (teamBuilder) {
    teamBuilder.innerHTML = teamConfigs
      .map((config) => {
        const totals = calculateTeamTotals(config.key);
        return `
          <article class="simple-card">
            <h3>${escapeHtml(config.label)}</h3>
            <dl>
              <dt>예상 포인트</dt><dd>${escapeHtml(formatPoints(totals.expected))}</dd>
              <dt>현재/예상 가격 합계</dt><dd>${escapeHtml(formatMoney(totals.price))}</dd>
              <dt>예상 가격 변화</dt><dd>${escapeHtml(formatSignedMoney(totals.priceChange))}</dd>
            </dl>
          </article>
        `;
      })
      .join("");
  }

  const comparison = document.getElementById("comparisonReadout");
  if (comparison) {
    comparison.innerHTML = `
      <article class="simple-card">
        <h3>델타 계산</h3>
        <dl>
          <dt>Raw delta</dt><dd>${escapeHtml(formatSignedPoints(model.rawDelta))}</dd>
          <dt>Transfer penalty</dt><dd>-${escapeHtml(formatPoints(model.transferPenalty))}</dd>
          <dt>Risk adjustment</dt><dd>-${escapeHtml(formatPoints(model.riskAdjustment))}</dd>
          <dt>Final adjusted delta</dt><dd>${escapeHtml(formatSignedPoints(model.finalDelta))}</dd>
          <dt>Recommendation</dt><dd>${escapeHtml(model.recommendation.label)}</dd>
        </dl>
      </article>
    `;
  }

  const budget = document.getElementById("budgetPlaceholder");
  if (budget && false) {
    budget.innerHTML = `
      <article class="simple-card">
        <h3>MVP 예산 변화 요약</h3>
        <dl>
          <dt>Base projected change</dt><dd>${escapeHtml(formatSignedMoney(model.base.priceChange))}</dd>
          <dt>Limitless projected change</dt><dd>${escapeHtml(formatSignedMoney(model.chip.priceChange))}</dd>
          <dt>Transfer option projected change</dt><dd>${escapeHtml(formatSignedMoney(model.transfer.priceChange))}</dd>
          <dt>Next step</dt><dd>3-race rolling PPM table</dd>
        </dl>
      </article>
    `;
  }

  const planner = document.getElementById("chipPlanner");
  if (planner) {
    planner.innerHTML = `
      <article class="simple-card">
        <h3>현재 칩 판단</h3>
        <dl>
          <dt>T1</dt><dd>${escapeHtml(state.chips.chipT1)}</dd>
          <dt>T2</dt><dd>${escapeHtml(state.chips.chipT2)}</dd>
          <dt>T3</dt><dd>${escapeHtml(state.chips.chipT3)}</dd>
          <dt>추천</dt><dd>${escapeHtml(model.recommendation.label)}</dd>
        </dl>
      </article>
    `;
  }

  if (planner) planner.innerHTML = renderChipPlanner(model);

  renderTeamHistoryList();
  renderDataHistoryPanel();
  renderBestTeamPanel();
  renderRaceCalendar();
}

function saveSetup() {
  const setups = readSavedSetups();
  const now = new Date().toISOString();
  const setupName = state.setupName?.trim() || "Untitled Setup";
  let id = state.id;

  if (!id) {
    const existingByName = setups.find((setup) => setup.name === setupName);
    id = existingByName ? existingByName.id : createId();
  }

  state.id = id;
  const withoutCircular = clone(state);
  const existingIndex = setups.findIndex((setup) => setup.id === id);
  const record = { id, name: setupName, savedAt: now, state: withoutCircular };

  if (existingIndex >= 0) {
    setups[existingIndex] = record;
  } else {
    setups.unshift(record);
  }

  writeSavedSetups(setups);
  persistCurrent();
  updateSavedSetupsSelect(id);
  renderHistoryList();
  setSaveStatus(`저장 완료: ${setupName}`);
}

function loadSelectedSetup() {
  const select = document.getElementById("savedSetups");
  const id = select.value;
  const setup = readSavedSetups().find((item) => item.id === id);
  if (!setup) {
    setSaveStatus("불러올 세팅이 없습니다.");
    return;
  }
  state = hydrateFantasyState(mergeState(setup.state));
  renderAll(true);
  persistCurrent();
  setSaveStatus(`불러오기 완료: ${setup.name}`);
}

function deleteSelectedSetup() {
  const select = document.getElementById("savedSetups");
  const id = select.value;
  if (!id) {
    setSaveStatus("삭제할 세팅이 없습니다.");
    return;
  }
  const next = readSavedSetups().filter((setup) => setup.id !== id);
  writeSavedSetups(next);
  if (state.id === id) state.id = null;
  updateSavedSetupsSelect();
  renderHistoryList();
  persistCurrent();
  setSaveStatus("선택한 세팅을 삭제했습니다.");
}

function updateSavedSetupsSelect(selectedId = state.id) {
  const select = document.getElementById("savedSetups");
  const setups = readSavedSetups();
  if (!select) return;
  if (!setups.length) {
    select.innerHTML = `<option value="">저장된 세팅 없음</option>`;
    return;
  }
  select.innerHTML = setups
    .map((setup) => `<option value="${escapeAttr(setup.id)}">${escapeHtml(setup.name)} · ${escapeHtml(formatSavedDate(setup.savedAt))}</option>`)
    .join("");
  select.value = selectedId && setups.some((setup) => setup.id === selectedId) ? selectedId : setups[0].id;
}

function renderHistoryList() {
  const history = document.getElementById("historyList");
  if (!history) return;
  const setups = readSavedSetups();
  history.innerHTML = setups.length
    ? setups
        .map((setup) => `
          <div class="saved-item">
            <div>
              <strong>${escapeHtml(setup.name)}</strong>
              <span>${escapeHtml(setup.state?.meta?.gpName || "No GP")} · ${escapeHtml(formatSavedDate(setup.savedAt))}</span>
            </div>
            <span>${escapeHtml(setup.id === state.id ? "현재 로드됨" : "저장됨")}</span>
          </div>
        `)
        .join("")
    : `<div class="simple-card"><h3>아직 저장된 세팅이 없습니다.</h3><p>대시보드 오른쪽 저장 패널에서 localStorage에 저장할 수 있습니다.</p></div>`;
}

function renderTeamHistoryList() {
  const container = document.getElementById("teamHistoryList");
  if (!container) return;
  const records = Array.isArray(teamHistoryState.records) ? teamHistoryState.records : [];
  const selectedRaceKey = records.some((record) => record.raceKey === teamHistoryState.selectedRaceKey)
    ? teamHistoryState.selectedRaceKey
    : records[0]?.raceKey || "";
  if (selectedRaceKey !== teamHistoryState.selectedRaceKey) teamHistoryState.selectedRaceKey = selectedRaceKey;
  const visibleRecords = selectedRaceKey ? records.filter((record) => record.raceKey === selectedRaceKey) : records;
  container.innerHTML = records.length
    ? `
      <div class="team-history-controls">
        <label>
          <span>Race</span>
          <select data-team-history-race>
            ${records.map((record) => `
              <option value="${escapeAttr(record.raceKey)}" ${record.raceKey === selectedRaceKey ? "selected" : ""}>
                ${escapeHtml(record.raceLabel || record.gpName || record.raceKey)}
              </option>
            `).join("")}
          </select>
        </label>
      </div>
      ${visibleRecords.map(renderTeamHistoryRecord).join("")}
    `
    : `
      <article class="simple-card team-history-empty">
        <h3>No race history yet</h3>
        <p>Race-used teams will appear here after the dashboard records a completed GP.</p>
      </article>
    `;
}

function bindTeamHistoryEvents() {
  const container = document.getElementById("teamHistoryList");
  if (!container) return;
  container.addEventListener("change", (event) => {
    const select = event.target.closest("[data-team-history-race]");
    if (!select) return;
    teamHistoryState.selectedRaceKey = select.value;
    persistTeamHistoryState();
    renderTeamHistoryList();
  });
}

function renderTeamHistoryRecord(record) {
  return `
    <article class="team-history-record">
      <header>
        <div>
          <span>${escapeHtml(record.raceLabel || "Race")}</span>
          <h3>${escapeHtml(record.gpName || record.raceKey || "Recorded GP")}</h3>
        </div>
        <strong>${escapeHtml(formatSavedDate(record.recordedAt || record.completedAt))}</strong>
      </header>
      <div class="team-history-team-grid">
        ${(record.teams || []).map(renderTeamHistoryTeam).join("")}
      </div>
    </article>
  `;
}

function renderTeamHistoryTeam(teamRecord) {
  const chipLabel = teamRecord.activeChip ? fantasyChipDefinitions[teamRecord.activeChip]?.label || teamRecord.activeChip : "None";
  return `
    <section class="team-history-team">
      <header>
        <span class="fantasy-team-tag ${escapeAttr(teamRecord.teamKey || "")}">${escapeHtml(teamRecord.tag || teamRecord.teamKey || "T")}</span>
        <div>
          <strong>${escapeHtml(teamRecord.name || "Fantasy Team")}</strong>
          <small>Chip ${escapeHtml(chipLabel)} / FT next ${escapeHtml(String(teamRecord.nextRoundFreeTransferAllowance || 2))}</small>
        </div>
      </header>
      <dl>
        <dt>Transfers</dt><dd>${escapeHtml(formatTeamHistoryTransfer(teamRecord))}</dd>
        <dt>Penalty</dt><dd class="${teamRecord.transferPenalty ? "negative" : ""}">${escapeHtml(formatSignedPoints(-toNumber(teamRecord.transferPenalty)))}</dd>
        <dt>Cost Cap</dt><dd>${teamRecord.costCap === null ? "Unlimited" : escapeHtml(formatMoney(teamRecord.costCap))}</dd>
      </dl>
      <div class="team-history-assets">
        ${renderTeamHistoryAssetGroup("Drivers", teamRecord.drivers)}
        ${renderTeamHistoryAssetGroup("Constructors", teamRecord.constructors)}
      </div>
    </section>
  `;
}

function formatTeamHistoryTransfer(teamRecord) {
  if (teamRecord.activeChip === "LL" || teamRecord.activeChip === "WC") return "Unlimited";
  if (teamRecord.additionalTransfers > 0) return `${teamRecord.additionalTransfers} additional`;
  return `${teamRecord.freeTransfersRemaining} of ${teamRecord.freeTransferAllowance}`;
}

function renderTeamHistoryAssetGroup(title, assets = []) {
  return `
    <div class="team-history-asset-group">
      <span>${escapeHtml(title)}</span>
      ${assets.map((asset) => `
        <div class="team-history-asset-row">
          <strong>${escapeHtml(asset.short || "--")}</strong>
          <small>${escapeHtml(asset.captain ? "2X" : asset.tripleCaptain ? "X3" : "")}</small>
          <em>${escapeHtml(formatMoney(asset.price))}</em>
        </div>
      `).join("")}
    </div>
  `;
}

function readSavedSetups() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (error) {
    console.warn("Failed to read saved setups", error);
    return [];
  }
}

function writeSavedSetups(setups) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(setups));
}

function persistCurrent() {
  try {
    localStorage.setItem(CURRENT_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Failed to persist current setup", error);
  }
}

function setSaveStatus(message) {
  const status = document.getElementById("saveStatus");
  if (status) status.textContent = message;
}

function setByPath(target, path, value) {
  let cursor = target;
  for (let index = 0; index < path.length - 1; index += 1) {
    cursor = cursor[path[index]];
  }
  cursor[path[path.length - 1]] = value;
}

function getByPath(target, path) {
  return path.reduce((cursor, key) => (cursor ? cursor[key] : undefined), target);
}

function readInputValue(element) {
  if (element.type === "number") return toNumber(element.value);
  return element.value;
}

function updateBudgetReadout() {
  const budget = toNumber(state.budget.totalBudget);
  const readout = document.getElementById("budgetReadout");
  if (readout) readout.textContent = formatMoney(budget);
}

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nullableNumber(value, fallback = null) {
  if (value === "" || value === null || value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatNumber(value, digits = 1) {
  const numeric = nullableNumber(value, null);
  return numeric === null ? "--" : numeric.toFixed(digits);
}

function formatNullableNumber(value, digits = 1) {
  return value === null || value === undefined ? "--" : formatNumber(value, digits);
}

function formatNullableSignedMoney(value) {
  return value === null || value === undefined ? "--" : formatSignedMoney(value);
}

function renderOption(value, label, selectedValue) {
  return `<option value="${escapeAttr(value)}" ${value === selectedValue ? "selected" : ""}>${escapeHtml(label)}</option>`;
}

function readTextFile(file, callback) {
  const reader = new FileReader();
  reader.addEventListener("load", () => callback(String(reader.result || "")));
  reader.readAsText(file);
}

function downloadTextFile(filename, content, type = "text/plain") {
  const blob = new Blob([content], { type });
  downloadBlob(filename, blob);
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function signedClass(value) {
  if (value > 0) return "positive";
  if (value < 0) return "negative";
  return "";
}

function formatPoints(value) {
  return `${Math.round(toNumber(value))} pts`;
}

function formatSignedPoints(value) {
  const numeric = Math.round(toNumber(value));
  return `${numeric >= 0 ? "+" : ""}${numeric} pts`;
}

function formatMoney(value) {
  return `$${toNumber(value).toFixed(1)}M`;
}

function formatBudgetValue(value) {
  if (!Number.isFinite(value)) return "Unlimited";
  return formatMoney(value);
}

function formatSignedMoney(value) {
  const numeric = toNumber(value);
  return `${numeric >= 0 ? "+" : ""}$${numeric.toFixed(1)}M`;
}

function shortLabel(label) {
  if (label.startsWith("Strong")) return "Strong";
  if (label.startsWith("Conditional")) return "Wait";
  return "Hold";
}

function formatSavedDate(value) {
  if (!value) return "no date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "no date";
  return date.toLocaleString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `setup-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}
