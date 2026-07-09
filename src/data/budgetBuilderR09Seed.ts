export type AssetType = "driver" | "constructor";

export type BudgetBuilderFields = {
  season: number;
  round: number;
  assetType: AssetType;
  short: string;

  r7Points: number;
  r8Points: number;
  projectedPoints: number;

  importedExpectedPriceChange?: number;

  actualPoints?: number;
  actualPriceAfterRound?: number;
};

export const constructorShortAliases: Record<string, string> = {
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

export const budgetBuilderCsvColumns = [
  "assetType",
  "short",
  "r7Points",
  "r8Points",
  "projectedPoints",
  "importedExpectedPriceChange",
] as const;

export const budgetBuilderR09Seed: BudgetBuilderFields[] = [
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
