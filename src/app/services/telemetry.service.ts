/**
 * Telemetry & Balance Harness (P0.3)
 *
 * Tracks key game metrics for balance monitoring and analysis.
 * Logs TTK, class pick-rate, DPS distribution, gold/hour, etc.
 */

export interface TelemetryMetric {
  timestamp: number;
  metricName: string;
  value: number;
  metadata?: Record<string, any>;
}

export interface BalanceThreshold {
  metricName: string;
  minValue?: number;
  maxValue?: number;
  targetValue?: number;
  tolerance: number; // Percentage deviation allowed (e.g., 0.10 for ±10%)
}

export interface BalanceAlert {
  timestamp: number;
  metricName: string;
  currentValue: number;
  expectedRange: { min: number; max: number };
  deviation: number; // Percentage deviation
  severity: 'warning' | 'critical';
}

/**
 * Telemetry Service
 * Collects and analyzes game metrics for balance monitoring
 */
export class TelemetryService {
  private metrics: TelemetryMetric[] = [];
  private thresholds: Map<string, BalanceThreshold> = new Map();
  private alerts: BalanceAlert[] = [];
  private enableLogging: boolean = true;
  private maxMetricsStored: number = 10000;

  // Privacy guard - no PII collection
  private readonly ALLOWED_METRICS = [
    'ttk', // Time to kill
    'class_pick', // Class selection
    'dps_contribution', // DPS by skill/source
    'gold_per_hour',
    'level_time',
    'death_count',
    'skill_usage',
    'item_rarity_drops',
    'prestige_count'
  ];

  constructor() {
    this.initializeDefaultThresholds();
  }

  /**
   * Log a metric
   */
  log(metricName: string, value: number, metadata?: Record<string, any>): void {
    if (!this.enableLogging) return;

    // Privacy guard - only allow whitelisted metrics
    if (!this.ALLOWED_METRICS.includes(metricName)) {
      console.warn(`Metric '${metricName}' not in whitelist, skipping`);
      return;
    }

    const metric: TelemetryMetric = {
      timestamp: Date.now(),
      metricName,
      value,
      metadata
    };

    this.metrics.push(metric);

    // Enforce storage limit
    if (this.metrics.length > this.maxMetricsStored) {
      this.metrics.shift(); // Remove oldest
    }

    // Check thresholds
    this.checkThreshold(metric);
  }

  /**
   * Set balance threshold for a metric
   */
  setThreshold(threshold: BalanceThreshold): void {
    this.thresholds.set(threshold.metricName, threshold);
  }

  /**
   * Get all metrics for a specific metric name
   */
  getMetrics(metricName: string, since?: number): TelemetryMetric[] {
    let filtered = this.metrics.filter(m => m.metricName === metricName);

    if (since) {
      filtered = filtered.filter(m => m.timestamp >= since);
    }

    return filtered;
  }

  /**
   * Get average value for a metric
   */
  getAverage(metricName: string, since?: number): number {
    const metrics = this.getMetrics(metricName, since);

    if (metrics.length === 0) return 0;

    const sum = metrics.reduce((acc, m) => acc + m.value, 0);
    return sum / metrics.length;
  }

  /**
   * Get all active alerts
   */
  getAlerts(severity?: 'warning' | 'critical'): BalanceAlert[] {
    if (severity) {
      return this.alerts.filter(a => a.severity === severity);
    }
    return [...this.alerts];
  }

  /**
   * Clear all metrics and alerts
   */
  clear(): void {
    this.metrics = [];
    this.alerts = [];
  }

  /**
   * Enable/disable logging
   */
  setLogging(enabled: boolean): void {
    this.enableLogging = enabled;
  }

  /**
   * Export metrics to JSON (for analysis)
   */
  exportMetrics(): string {
    return JSON.stringify({
      metrics: this.metrics,
      alerts: this.alerts,
      timestamp: Date.now()
    }, null, 2);
  }

  /**
   * Get DPS distribution across sources
   */
  getDPSDistribution(): Record<string, number> {
    const dpsMetrics = this.getMetrics('dps_contribution');
    const distribution: Record<string, number> = {};

    for (const metric of dpsMetrics) {
      const source = metric.metadata?.['source'] || 'unknown';
      distribution[source] = (distribution[source] || 0) + metric.value;
    }

    return distribution;
  }

  /**
   * Get class pick rates
   */
  getClassPickRates(): Record<string, number> {
    const pickMetrics = this.getMetrics('class_pick');
    const picks: Record<string, number> = {};

    for (const metric of pickMetrics) {
      const className = metric.metadata?.['class'] || 'unknown';
      picks[className] = (picks[className] || 0) + 1;
    }

    // Convert to percentages
    const total = Object.values(picks).reduce((a, b) => a + b, 0);
    const rates: Record<string, number> = {};

    for (const [className, count] of Object.entries(picks)) {
      rates[className] = total > 0 ? (count / total) * 100 : 0;
    }

    return rates;
  }

  /**
   * Check if metric violates threshold
   */
  private checkThreshold(metric: TelemetryMetric): void {
    const threshold = this.thresholds.get(metric.metricName);
    if (!threshold) return;

    let deviation = 0;
    let min = threshold.minValue ?? -Infinity;
    let max = threshold.maxValue ?? Infinity;

    // Calculate expected range based on target and tolerance
    if (threshold.targetValue !== undefined) {
      const delta = threshold.targetValue * threshold.tolerance;
      min = threshold.targetValue - delta;
      max = threshold.targetValue + delta;
    }

    // Check if value is out of range
    if (metric.value < min || metric.value > max) {
      if (threshold.targetValue !== undefined) {
        deviation = Math.abs((metric.value - threshold.targetValue) / threshold.targetValue);
      } else if (metric.value < min) {
        deviation = Math.abs((metric.value - min) / min);
      } else {
        deviation = Math.abs((metric.value - max) / max);
      }

      const alert: BalanceAlert = {
        timestamp: metric.timestamp,
        metricName: metric.metricName,
        currentValue: metric.value,
        expectedRange: { min, max },
        deviation,
        severity: deviation > threshold.tolerance * 2 ? 'critical' : 'warning'
      };

      this.alerts.push(alert);

      console.warn(`[Balance Alert] ${alert.severity.toUpperCase()}: ${metric.metricName} = ${metric.value}, expected [${min}, ${max}], deviation: ${(deviation * 100).toFixed(1)}%`);
    }
  }

  /**
   * Initialize default thresholds
   */
  private initializeDefaultThresholds(): void {
    // TTK should be reasonable (3-30 seconds)
    this.setThreshold({
      metricName: 'ttk',
      minValue: 3,
      maxValue: 30,
      tolerance: 0.5 // ±50%
    });

    // Gold per hour should be balanced
    this.setThreshold({
      metricName: 'gold_per_hour',
      targetValue: 1000,
      tolerance: 0.3 // ±30%
    });

    // Class picks should be roughly even (no class > 40%)
    this.setThreshold({
      metricName: 'class_pick',
      maxValue: 40,
      tolerance: 0.1 // ±10%
    });
  }
}

/**
 * Global telemetry instance
 */
export const telemetry = new TelemetryService();

