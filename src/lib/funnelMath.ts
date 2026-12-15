import { SalesFunnelStage } from '../types';

export interface ComputedFunnelStageMetrics {
  /** Parsed numeric volume from stage.value, or null if non-numeric / empty */
  numericValue: number | null;
  /** Conversion rate relative to the previous stage (0–100+, null for first stage or invalid) */
  stepRate: number | null;
  /** Cumulative rate relative to the first (top) stage (0–100+, 100 for stage 0 when numeric) */
  topRate: number | null;
  /** Formatted primary percentage label (step rate for stages > 0, 100% for top stage) */
  autoConversionLabel: string | null;
  /** Formatted cumulative percentage label from top stage (e.g. "0,96% do topo") */
  autoTopShareLabel: string | null;
  /** Whether the displayed percentage comes from automatic calculation */
  isAutoCalculated: boolean;
  /** Final percentage label to display (auto-calculated if available, else manual conversion) */
  displayConversion: string;
  /** Normalized proportional ratio (0..1) relative to max stage volume in the funnel */
  relativeRatio: number;
  /** Top trapezoid width in SVG units */
  topWidth: number;
  /** Bottom trapezoid width in SVG units */
  bottomWidth: number;
}

export interface ComputedFunnelSummary {
  hasNumericData: boolean;
  maxVolume: number;
  topVolume: number | null;
  bottomVolume: number | null;
  overallRate: number | null;
  overallRateLabel: string | null;
  bottleneckStageName: string | null;
  bottleneckStepRate: number | null;
  bottleneckStepRateLabel: string | null;
  stages: ComputedFunnelStageMetrics[];
}

/**
 * Parses marketing volume strings in Brazilian Portuguese or international formats.
 * Examples:
 * - "10.000 visitantes" -> 10000
 * - "1.800 leads" -> 1800
 * - "10,5k" / "10.5k" -> 10500
 * - "1,2M" / "1,2 mi" -> 1200000
 * - "2,5 mil" -> 2500
 * - "96 vendas" -> 96
 */
export function parseFunnelNumber(raw?: string): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Match first numeric token with optional multiplier suffix (k, mil, m, mi, b)
  const match = trimmed.match(
    /(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(mil|mi|m|k|b)?\b/i
  );
  if (!match) return null;

  let numStr = match[1];
  const suffix = (match[2] ?? '').toLowerCase();

  // Distinguish Brazilian thousands dots ("10.000", "1.250.000") from decimal dots ("10.5k")
  const hasComma = numStr.includes(',');
  const hasDot = numStr.includes('.');

  if (hasComma && hasDot) {
    // e.g., "1.250,50" -> dots are thousands, comma is decimal
    numStr = numStr.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    // e.g., "10,5" -> comma is decimal
    numStr = numStr.replace(',', '.');
  } else if (hasDot) {
    // e.g., "10.000" or "1.200.000" -> if every dot group has exactly 3 digits, treat as thousands
    if (/^\d{1,3}(\.\d{3})+$/.test(numStr)) {
      numStr = numStr.replace(/\./g, '');
    }
  }

  const base = Number.parseFloat(numStr);
  if (!Number.isFinite(base) || base < 0) return null;

  let multiplier = 1;
  if (suffix === 'k' || suffix === 'mil') {
    multiplier = 1_000;
  } else if (suffix === 'm' || suffix === 'mi') {
    multiplier = 1_000_000;
  } else if (suffix === 'b') {
    multiplier = 1_000_000_000;
  }

  return base * multiplier;
}

/**
 * Formats a percentage in clean Brazilian Portuguese with adaptive precision.
 */
export function formatFunnelPercent(pct: number): string {
  if (!Number.isFinite(pct) || pct < 0) return '0%';
  if (pct === 0) return '0%';
  if (pct >= 100) {
    const rounded = Math.round(pct * 10) / 10;
    return `${rounded.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
  }
  if (pct >= 1) {
    const rounded = Math.round(pct * 10) / 10;
    return `${rounded.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
  }
  // Sub-1% conversion (e.g. 0,96% or 0,08%) keeps 2 decimal digits so it never rounds to 0%
  const rounded = Math.round(pct * 100) / 100;
  if (rounded === 0) return '<0,01%';
  return `${rounded.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
}

/**
 * Computes automatic percentages and proportional trapezoid widths for all stages
 * in a Sales Funnel diagram.
 */
export function computeSalesFunnelMetrics(
  stages: SalesFunnelStage[],
  geometry: {
    maxTopWidth: number;
    minProportionalWidth: number;
    fallbackMinBottomWidth: number;
  }
): ComputedFunnelSummary {
  const { maxTopWidth, minProportionalWidth, fallbackMinBottomWidth } = geometry;
  const count = stages.length;

  if (count === 0) {
    return {
      hasNumericData: false,
      maxVolume: 0,
      topVolume: null,
      bottomVolume: null,
      overallRate: null,
      overallRateLabel: null,
      bottleneckStageName: null,
      bottleneckStepRate: null,
      bottleneckStepRateLabel: null,
      stages: [],
    };
  }

  const parsedValues = stages.map((st) => parseFunnelNumber(st.value));
  const positiveValues = parsedValues.filter((v): v is number => v !== null && v > 0);
  const hasNumericData = positiveValues.length > 0;
  const maxVolume = hasNumericData ? Math.max(...positiveValues) : 0;

  // Compute proportional ratio (0..1) for every stage
  const rawRatios: number[] = parsedValues.map((val, idx) => {
    if (!hasNumericData) {
      return count === 1 ? 1 : 1 - (idx / count) * 0.62;
    }
    if (val !== null) {
      return Math.max(0, Math.min(1, val / maxVolume));
    }
    // Interpolate smoothly if an intermediate stage doesn't have a number yet
    let prevRatio: number | null = null;
    for (let p = idx - 1; p >= 0; p--) {
      if (parsedValues[p] !== null) {
        prevRatio = Math.max(0, Math.min(1, parsedValues[p]! / maxVolume));
        break;
      }
    }
    let nextRatio: number | null = null;
    for (let n = idx + 1; n < count; n++) {
      if (parsedValues[n] !== null) {
        nextRatio = Math.max(0, Math.min(1, parsedValues[n]! / maxVolume));
        break;
      }
    }
    if (prevRatio !== null && nextRatio !== null) return (prevRatio + nextRatio) / 2;
    if (prevRatio !== null) return Math.max(0.12, prevRatio * 0.65);
    if (nextRatio !== null) return Math.min(1, nextRatio * 1.35);
    return Math.max(0.2, 1 - idx / count);
  });

  // Perceptually calibrated power scale so large marketing funnels (e.g. 10.000 -> 96)
  // show unmistakable proportional drop-offs while keeping small stages legible.
  const ratioToWidth = (ratio: number): number => {
    const clamped = Math.max(0, Math.min(1, ratio));
    const curved = clamped === 0 ? 0 : Math.pow(clamped, 0.48);
    return minProportionalWidth + (maxTopWidth - minProportionalWidth) * curved;
  };

  const stageTopWidths = rawRatios.map((r, idx) => {
    if (!hasNumericData) {
      const tTop = idx / count;
      return maxTopWidth - (maxTopWidth - fallbackMinBottomWidth) * tTop;
    }
    return ratioToWidth(r);
  });

  const topVolume = parsedValues[0];
  let bottleneckStageName: string | null = null;
  let bottleneckStepRate: number | null = null;

  const computedStages: ComputedFunnelStageMetrics[] = stages.map((st, idx) => {
    const numericValue = parsedValues[idx];
    const prevValue = idx > 0 ? parsedValues[idx - 1] : null;

    let stepRate: number | null = null;
    let topRate: number | null = null;

    if (idx === 0) {
      if (numericValue !== null && numericValue > 0) {
        topRate = 100;
      }
    } else {
      if (numericValue !== null && prevValue !== null && prevValue > 0) {
        stepRate = (numericValue / prevValue) * 100;
        if (bottleneckStepRate === null || stepRate < bottleneckStepRate) {
          bottleneckStepRate = stepRate;
          bottleneckStageName = st.name?.trim() || `Etapa ${idx + 1}`;
        }
      }
      if (numericValue !== null && topVolume !== null && topVolume > 0) {
        topRate = (numericValue / topVolume) * 100;
      }
    }

    const autoConversionLabel =
      idx === 0
        ? topRate !== null
          ? '100%'
          : null
        : stepRate !== null
          ? formatFunnelPercent(stepRate)
          : topRate !== null
            ? formatFunnelPercent(topRate)
            : null;

    const autoTopShareLabel =
      idx >= 2 && topRate !== null ? formatFunnelPercent(topRate) : null;

    const isAutoCalculated = autoConversionLabel !== null;
    const displayConversion = isAutoCalculated
      ? autoConversionLabel
      : (st.conversion ?? '').trim();

    const topWidth = stageTopWidths[idx];
    let bottomWidth: number;
    if (!hasNumericData) {
      const tBot = (idx + 1) / count;
      bottomWidth =
        idx === count - 1
          ? Math.max(fallbackMinBottomWidth, topWidth - 22)
          : maxTopWidth - (maxTopWidth - fallbackMinBottomWidth) * tBot;
    } else if (idx < count - 1) {
      // Connect smoothly to the next stage's proportional top width
      bottomWidth = stageTopWidths[idx + 1];
    } else {
      // Last stage tapers gently to finish the funnel silhouette cleanly
      bottomWidth = Math.max(minProportionalWidth * 0.84, topWidth * 0.86);
    }

    return {
      numericValue,
      stepRate,
      topRate,
      autoConversionLabel,
      autoTopShareLabel,
      isAutoCalculated,
      displayConversion,
      relativeRatio: rawRatios[idx],
      topWidth,
      bottomWidth,
    };
  });

  const lastValue = parsedValues[count - 1];
  const overallRate =
    count >= 2 && topVolume !== null && topVolume > 0 && lastValue !== null
      ? (lastValue / topVolume) * 100
      : null;

  return {
    hasNumericData,
    maxVolume,
    topVolume,
    bottomVolume: count >= 2 ? lastValue : null,
    overallRate,
    overallRateLabel: overallRate !== null ? formatFunnelPercent(overallRate) : null,
    bottleneckStageName,
    bottleneckStepRate,
    bottleneckStepRateLabel:
      bottleneckStepRate !== null ? formatFunnelPercent(bottleneckStepRate) : null,
    stages: computedStages,
  };
}

/**
 * Updates each stage's stored `conversion` field whenever numeric volumes allow
 * automatic calculation, while preserving manual `conversion` strings on
 * non-numeric conceptual stages.
 */
export function syncFunnelStagesConversions(stages: SalesFunnelStage[]): SalesFunnelStage[] {
  const summary = computeSalesFunnelMetrics(stages, {
    maxTopWidth: 344,
    minProportionalWidth: 56,
    fallbackMinBottomWidth: 148,
  });
  return stages.map((st, idx) => {
    const m = summary.stages[idx];
    if (m?.isAutoCalculated && m.autoConversionLabel) {
      return { ...st, conversion: m.autoConversionLabel };
    }
    return st;
  });
}
