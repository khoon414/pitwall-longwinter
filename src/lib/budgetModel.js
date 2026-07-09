(function (global) {
  const BAND_MINIMUM_PPM = {
    poor: 0.6,
    good: 0.9,
    great: 1.2,
  };

  const PRICE_DELTAS = {
    A: { terrible: -0.3, poor: -0.1, good: 0.1, great: 0.3 },
    B: { terrible: -0.6, poor: -0.2, good: 0.2, great: 0.6 },
  };

  function toFiniteNumber(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function getAssetTier(currentPrice) {
    return toFiniteNumber(currentPrice) >= 18.5 ? "A" : "B";
  }

  function getRollingPoints(previousRace2Points, previousRace1Points, projectedCurrentRacePoints) {
    return (
      toFiniteNumber(previousRace2Points) +
      toFiniteNumber(previousRace1Points) +
      toFiniteNumber(projectedCurrentRacePoints)
    );
  }

  function getRollingPPM(currentPrice, previousRace2Points, previousRace1Points, projectedCurrentRacePoints) {
    const price = toFiniteNumber(currentPrice);
    if (price <= 0) return 0;
    return getRollingPoints(previousRace2Points, previousRace1Points, projectedCurrentRacePoints) / (price * 3);
  }

  function getPerformanceBand(rollingPPM) {
    const ppm = toFiniteNumber(rollingPPM);
    if (ppm < BAND_MINIMUM_PPM.poor) return "terrible";
    if (ppm < BAND_MINIMUM_PPM.good) return "poor";
    if (ppm < BAND_MINIMUM_PPM.great) return "good";
    return "great";
  }

  function getPredictedPriceChange(currentPrice, previousRace2Points, previousRace1Points, projectedCurrentRacePoints) {
    const tier = getAssetTier(currentPrice);
    const band = getPerformanceBand(getRollingPPM(currentPrice, previousRace2Points, previousRace1Points, projectedCurrentRacePoints));
    return PRICE_DELTAS[tier][band];
  }

  function getProjectedPriceAfterRace(currentPrice, predictedPriceChange, minimumPrice = 3.0) {
    return Math.max(toFiniteNumber(minimumPrice, 3.0), toFiniteNumber(currentPrice) + toFiniteNumber(predictedPriceChange));
  }

  function getPointsNeededForBand(currentPrice, previousRace2Points, previousRace1Points, targetBand) {
    const targetPPM = BAND_MINIMUM_PPM[targetBand];
    if (!Number.isFinite(targetPPM)) return 0;
    const requiredCurrentRacePoints =
      targetPPM * toFiniteNumber(currentPrice) * 3 -
      toFiniteNumber(previousRace2Points) -
      toFiniteNumber(previousRace1Points);
    return Math.max(0, requiredCurrentRacePoints);
  }

  function getPointsNeededForNextRise(currentPrice, previousRace2Points, previousRace1Points) {
    const currentBand = getPerformanceBand(getRollingPPM(currentPrice, previousRace2Points, previousRace1Points, 0));
    if (currentBand === "terrible" || currentBand === "poor") {
      return getPointsNeededForBand(currentPrice, previousRace2Points, previousRace1Points, "good");
    }
    if (currentBand === "good") {
      return getPointsNeededForBand(currentPrice, previousRace2Points, previousRace1Points, "great");
    }
    return 0;
  }

  function getPointsNeededToAvoidDrop(currentPrice, previousRace2Points, previousRace1Points) {
    return getPointsNeededForBand(currentPrice, previousRace2Points, previousRace1Points, "good");
  }

  function getRequiredPointsForPPM(currentPrice, previousRace2Points, previousRace1Points, targetPPM) {
    const requiredCurrentRacePoints =
      toFiniteNumber(targetPPM) * toFiniteNumber(currentPrice) * 3 -
      toFiniteNumber(previousRace2Points) -
      toFiniteNumber(previousRace1Points);
    return Math.max(0, Math.ceil(requiredCurrentRacePoints));
  }

  function getBudgetThresholds(asset) {
    const currentPrice = toFiniteNumber(asset.currentPrice);
    const previousPrice = asset.previousPrice ?? asset.previousRoundPrice;
    const tier = getAssetTier(currentPrice);
    const isTierA = tier === "A";
    const previousRace2Points = toFiniteNumber(asset.previousRace2Points ?? asset.r7Points);
    const previousRace1Points = toFiniteNumber(asset.previousRace1Points ?? asset.r8Points);

    return {
      tier,
      priceChangeFromPrevious: previousPrice == null || previousPrice === ""
        ? null
        : currentPrice - toFiniteNumber(previousPrice),
      bigDropUnderPoints: getRequiredPointsForPPM(currentPrice, previousRace2Points, previousRace1Points, 0.6),
      avoidBigDropPoints: getRequiredPointsForPPM(currentPrice, previousRace2Points, previousRace1Points, 0.6),
      smallDropZonePoints: getRequiredPointsForPPM(currentPrice, previousRace2Points, previousRace1Points, 0.6),
      holdPoints: getRequiredPointsForPPM(currentPrice, previousRace2Points, previousRace1Points, 0.9),
      smallRisePoints: getRequiredPointsForPPM(currentPrice, previousRace2Points, previousRace1Points, 1.0),
      bigRisePoints: getRequiredPointsForPPM(currentPrice, previousRace2Points, previousRace1Points, 1.2),
      labels: {
        bigDrop: isTierA ? "-0.3M" : "-0.6M",
        smallDrop: isTierA ? "-0.1M" : "-0.2M",
        hold: "Hold",
        smallRise: isTierA ? "+0.1M" : "+0.2M",
        bigRise: isTierA ? "+0.3M" : "+0.6M",
      },
    };
  }

  function rollForwardBudgetAsset(asset, actualCurrentRacePoints, actualPriceAfterRace) {
    return {
      ...asset,
      round: Number.isFinite(Number(asset.round)) ? Number(asset.round) + 1 : asset.round,
      previousRace2Points: toFiniteNumber(asset.previousRace1Points),
      previousRace1Points: actualCurrentRacePoints == null ? null : toFiniteNumber(actualCurrentRacePoints),
      projectedCurrentRacePoints: null,
      currentPrice: actualPriceAfterRace == null ? toFiniteNumber(asset.currentPrice) : toFiniteNumber(actualPriceAfterRace),
      predictedPriceChange: null,
      projectedPriceAfterRace: null,
      actualPoints: null,
      actualPriceAfterRound: null,
    };
  }

  function runBudgetModelValidation() {
    const cases = [
      { currentPrice: 20, previousRace2Points: 20, previousRace1Points: 20, projectedCurrentRacePoints: 20, tier: "A", band: "good", change: 0.1, ppm: 1 },
      { currentPrice: 20, previousRace2Points: 30, previousRace1Points: 30, projectedCurrentRacePoints: 30, tier: "A", band: "great", change: 0.3, ppm: 1.5 },
      { currentPrice: 10, previousRace2Points: 5, previousRace1Points: 5, projectedCurrentRacePoints: 5, tier: "B", band: "terrible", change: -0.6, ppm: 0.5 },
      { currentPrice: 10, previousRace2Points: 15, previousRace1Points: 15, projectedCurrentRacePoints: 15, tier: "B", band: "great", change: 0.6, ppm: 1.5 },
    ];

    return cases.map((item) => {
      const rollingPPM = getRollingPPM(item.currentPrice, item.previousRace2Points, item.previousRace1Points, item.projectedCurrentRacePoints);
      const result = {
        tier: getAssetTier(item.currentPrice),
        band: getPerformanceBand(rollingPPM),
        change: getPredictedPriceChange(item.currentPrice, item.previousRace2Points, item.previousRace1Points, item.projectedCurrentRacePoints),
        ppm: rollingPPM,
      };
      return {
        passed:
          result.tier === item.tier &&
          result.band === item.band &&
          Math.abs(result.change - item.change) < 0.00001 &&
          Math.abs(result.ppm - item.ppm) < 0.00001,
        expected: item,
        result,
      };
    });
  }

  const api = {
    BAND_MINIMUM_PPM,
    PRICE_DELTAS,
    getAssetTier,
    getRollingPoints,
    getRollingPPM,
    getRollingPpm: getRollingPPM,
    getPerformanceBand,
    getPriceBand: getPerformanceBand,
    getPredictedPriceChange,
    getProjectedPriceAfterRace,
    getProjectedPriceAfter: getProjectedPriceAfterRace,
    getPointsNeededForBand,
    getPointsNeededForNextRise,
    getPointsNeededToAvoidDrop,
    getRequiredPointsForPPM,
    getBudgetThresholds,
    rollForwardBudgetAsset,
    runBudgetModelValidation,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.PitwallBudgetModel = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
