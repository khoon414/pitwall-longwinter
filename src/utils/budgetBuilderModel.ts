export type PriceTier = "A" | "B";
export type PriceBand = "terrible" | "poor" | "good" | "great";

export type BudgetBuilderDisplayAsset = {
  currentPrice: number;
  r7Points: number;
  r8Points: number;
  projectedPoints: number;
  importedExpectedPriceChange?: number;
};

const BAND_THRESHOLDS = {
  poor: 0.6,
  good: 0.9,
  great: 1.2,
} as const;

const PRICE_DELTAS: Record<PriceTier, Record<PriceBand, number>> = {
  A: {
    terrible: -0.3,
    poor: -0.1,
    good: 0.1,
    great: 0.3,
  },
  B: {
    terrible: -0.6,
    poor: -0.2,
    good: 0.2,
    great: 0.6,
  },
};

// This is an unofficial local model based on observed F1 Fantasy Budget Builder behavior. It is not official F1 Fantasy logic.
export function getAssetTier(currentPrice: number): PriceTier {
  return currentPrice >= 18.5 ? "A" : "B";
}

export function getRollingPpm(
  currentPrice: number,
  r7Points: number,
  r8Points: number,
  projectedPoints: number
): number {
  if (!Number.isFinite(currentPrice) || currentPrice <= 0) return 0;
  return (r7Points + r8Points + projectedPoints) / (currentPrice * 3);
}

export function getPriceBand(rollingPpm: number): PriceBand {
  if (rollingPpm < BAND_THRESHOLDS.poor) return "terrible";
  if (rollingPpm < BAND_THRESHOLDS.good) return "poor";
  if (rollingPpm < BAND_THRESHOLDS.great) return "good";
  return "great";
}

export function getPredictedPriceChange(
  currentPrice: number,
  r7Points: number,
  r8Points: number,
  projectedPoints: number
): number {
  const tier = getAssetTier(currentPrice);
  const band = getPriceBand(getRollingPpm(currentPrice, r7Points, r8Points, projectedPoints));
  return PRICE_DELTAS[tier][band];
}

export function getProjectedPriceAfter(
  currentPrice: number,
  priceChange: number,
  minimumPrice = 3.0
): number {
  return Math.max(minimumPrice, currentPrice + priceChange);
}

export function getPointsNeededForBand(
  currentPrice: number,
  r7Points: number,
  r8Points: number,
  targetBand: "poor" | "good" | "great"
): number {
  const targetPpm = BAND_THRESHOLDS[targetBand];
  const requiredCurrentRoundPoints = targetPpm * currentPrice * 3 - r7Points - r8Points;
  return Math.max(0, requiredCurrentRoundPoints);
}

export function getPointsNeededForNextRise(
  currentPrice: number,
  r7Points: number,
  r8Points: number
): number {
  const rollingWithoutCurrent = getRollingPpm(currentPrice, r7Points, r8Points, 0);
  if (rollingWithoutCurrent < BAND_THRESHOLDS.poor) {
    return getPointsNeededForBand(currentPrice, r7Points, r8Points, "poor");
  }
  if (rollingWithoutCurrent < BAND_THRESHOLDS.good) {
    return getPointsNeededForBand(currentPrice, r7Points, r8Points, "good");
  }
  if (rollingWithoutCurrent < BAND_THRESHOLDS.great) {
    return getPointsNeededForBand(currentPrice, r7Points, r8Points, "great");
  }
  return 0;
}

export function getPointsNeededToAvoidDrop(
  currentPrice: number,
  r7Points: number,
  r8Points: number
): number {
  return getPointsNeededForBand(currentPrice, r7Points, r8Points, "good");
}

export function getDisplayedExpectedPriceChange(asset: BudgetBuilderDisplayAsset) {
  const predictedPriceChange = getPredictedPriceChange(
    asset.currentPrice,
    asset.r7Points,
    asset.r8Points,
    asset.projectedPoints
  );

  return {
    importedLabel: asset.importedExpectedPriceChange === undefined ? "" : "Imported expected change",
    importedExpectedPriceChange: asset.importedExpectedPriceChange,
    predictedLabel: "Local predicted change",
    predictedPriceChange,
  };
}
