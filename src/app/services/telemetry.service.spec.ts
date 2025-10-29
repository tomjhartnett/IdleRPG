import { TelemetryService, BalanceThreshold } from './telemetry.service';

describe('Telemetry & Balance Harness (P0.3)', () => {
  let telemetry: TelemetryService;

  beforeEach(() => {
    telemetry = new TelemetryService();
  });

  describe('Metric Emission', () => {
    it('should log metrics', () => {
      telemetry.log('ttk', 15);

      const metrics = telemetry.getMetrics('ttk');
      expect(metrics.length).toBe(1);
      expect(metrics[0].value).toBe(15);
    });

    it('should include timestamp with metrics', () => {
      const before = Date.now();
      telemetry.log('gold_per_hour', 1000);
      const after = Date.now();

      const metrics = telemetry.getMetrics('gold_per_hour');
      expect(metrics[0].timestamp).toBeGreaterThanOrEqual(before);
      expect(metrics[0].timestamp).toBeLessThanOrEqual(after);
    });

    it('should include metadata with metrics', () => {
      telemetry.log('dps_contribution', 500, { source: 'skill:fireball', class: 'mage' });

      const metrics = telemetry.getMetrics('dps_contribution');
      expect(metrics[0].metadata?.['source']).toBe('skill:fireball');
      expect(metrics[0].metadata?.['class']).toBe('mage');
    });

    it('should track multiple metrics of same type', () => {
      telemetry.log('ttk', 10);
      telemetry.log('ttk', 15);
      telemetry.log('ttk', 12);

      const metrics = telemetry.getMetrics('ttk');
      expect(metrics.length).toBe(3);
    });

    it('should enforce storage limit', () => {
      const service = new TelemetryService();
      // Default limit is 10000

      for (let i = 0; i < 10005; i++) {
        service.log('ttk', i);
      }

      const metrics = service.getMetrics('ttk');
      expect(metrics.length).toBeLessThanOrEqual(10000);
    });
  });

  describe('Privacy Guards', () => {
    it('should only allow whitelisted metrics', () => {
      const spyConsole = spyOn(console, 'warn');

      telemetry.log('personal_info', 123); // Not whitelisted

      expect(spyConsole).toHaveBeenCalledWith(jasmine.stringContaining('not in whitelist'));
      expect(telemetry.getMetrics('personal_info').length).toBe(0);
    });

    it('should allow all standard game metrics', () => {
      const allowedMetrics = [
        'ttk',
        'class_pick',
        'dps_contribution',
        'gold_per_hour',
        'level_time',
        'death_count',
        'skill_usage',
        'item_rarity_drops',
        'prestige_count'
      ];

      for (const metric of allowedMetrics) {
        telemetry.log(metric, 100);
      }

      for (const metric of allowedMetrics) {
        expect(telemetry.getMetrics(metric).length).toBe(1);
      }
    });
  });

  describe('Threshold Alerts', () => {
    it('should create alert when metric exceeds threshold', () => {
      telemetry.setThreshold({
        metricName: 'ttk',
        minValue: 5,
        maxValue: 20,
        tolerance: 0.1
      });

      telemetry.log('ttk', 30); // Exceeds max

      const alerts = telemetry.getAlerts();
      expect(alerts.length).toBe(1);
      expect(alerts[0].metricName).toBe('ttk');
      expect(alerts[0].currentValue).toBe(30);
    });

    it('should create alert when metric below threshold', () => {
      telemetry.setThreshold({
        metricName: 'gold_per_hour',
        minValue: 500,
        maxValue: 1500,
        tolerance: 0.1
      });

      telemetry.log('gold_per_hour', 200); // Below min

      const alerts = telemetry.getAlerts();
      expect(alerts.length).toBe(1);
    });

    it('should calculate deviation correctly', () => {
      telemetry.setThreshold({
        metricName: 'ttk',
        targetValue: 10,
        tolerance: 0.1 // ±10%
      });

      telemetry.log('ttk', 15); // 50% above target

      const alerts = telemetry.getAlerts();
      expect(alerts[0].deviation).toBeCloseTo(0.5, 2);
    });

    it('should mark severe deviations as critical', () => {
      telemetry.setThreshold({
        metricName: 'ttk',
        targetValue: 10,
        tolerance: 0.1 // ±10%
      });

      telemetry.log('ttk', 30); // 200% above target (> 2x tolerance)

      const alerts = telemetry.getAlerts();
      expect(alerts[0].severity).toBe('critical');
    });

    it('should mark moderate deviations as warning', () => {
      telemetry.setThreshold({
        metricName: 'ttk',
        targetValue: 10,
        tolerance: 0.1 // ±10%
      });

      telemetry.log('ttk', 12); // 20% above target (< 2x tolerance)

      const alerts = telemetry.getAlerts();
      expect(alerts[0].severity).toBe('warning');
    });

    it('should not alert when value is within threshold', () => {
      telemetry.setThreshold({
        metricName: 'ttk',
        targetValue: 10,
        tolerance: 0.1 // ±10%
      });

      telemetry.log('ttk', 10); // Exact target
      telemetry.log('ttk', 10.5); // Within tolerance

      expect(telemetry.getAlerts().length).toBe(0);
    });

    it('should filter alerts by severity', () => {
      telemetry.setThreshold({
        metricName: 'ttk',
        targetValue: 10,
        tolerance: 0.1
      });

      telemetry.log('ttk', 12); // Warning
      telemetry.log('ttk', 30); // Critical

      const warnings = telemetry.getAlerts('warning');
      const critical = telemetry.getAlerts('critical');

      expect(warnings.length).toBe(1);
      expect(critical.length).toBe(1);
    });
  });

  describe('Metric Querying', () => {
    it('should filter metrics by time range', () => {
      const now = Date.now();

      telemetry.log('ttk', 10);

      // Set cutoff to be after first but before next logs
      // Add small delay to ensure different timestamps
      const cutoff = now + 50;

      // Mock timestamp for next logs to be after cutoff
      jasmine.clock().install();
      jasmine.clock().mockDate(new Date(cutoff + 100));

      telemetry.log('ttk', 15);
      telemetry.log('ttk', 20);

      const recent = telemetry.getMetrics('ttk', cutoff);
      expect(recent.length).toBe(2);

      jasmine.clock().uninstall();
    });

    it('should calculate average correctly', () => {
      telemetry.log('ttk', 10);
      telemetry.log('ttk', 20);
      telemetry.log('ttk', 15);

      const avg = telemetry.getAverage('ttk');
      expect(avg).toBe(15);
    });

    it('should return 0 average for missing metrics', () => {
      const avg = telemetry.getAverage('nonexistent');
      expect(avg).toBe(0);
    });
  });

  describe('DPS Distribution', () => {
    it('should track DPS by source', () => {
      telemetry.log('dps_contribution', 100, { source: 'skill:fireball' });
      telemetry.log('dps_contribution', 50, { source: 'skill:frost' });
      telemetry.log('dps_contribution', 150, { source: 'skill:fireball' });

      const dist = telemetry.getDPSDistribution();

      expect(dist['skill:fireball']).toBe(250);
      expect(dist['skill:frost']).toBe(50);
    });

    it('should handle missing source metadata', () => {
      telemetry.log('dps_contribution', 100);

      const dist = telemetry.getDPSDistribution();

      expect(dist['unknown']).toBe(100);
    });
  });

  describe('Class Pick Rates', () => {
    it('should calculate class pick percentages', () => {
      telemetry.log('class_pick', 1, { class: 'warrior' });
      telemetry.log('class_pick', 1, { class: 'mage' });
      telemetry.log('class_pick', 1, { class: 'warrior' });
      telemetry.log('class_pick', 1, { class: 'rogue' });

      const rates = telemetry.getClassPickRates();

      expect(rates['warrior']).toBe(50); // 2/4 = 50%
      expect(rates['mage']).toBe(25); // 1/4 = 25%
      expect(rates['rogue']).toBe(25); // 1/4 = 25%
    });

    it('should handle zero picks', () => {
      const rates = telemetry.getClassPickRates();

      expect(Object.keys(rates).length).toBe(0);
    });
  });

  describe('Logging Control', () => {
    it('should respect logging enabled/disabled state', () => {
      telemetry.setLogging(false);
      telemetry.log('ttk', 15);

      expect(telemetry.getMetrics('ttk').length).toBe(0);

      telemetry.setLogging(true);
      telemetry.log('ttk', 20);

      expect(telemetry.getMetrics('ttk').length).toBe(1);
    });
  });

  describe('Clear & Reset', () => {
    it('should clear all metrics and alerts', () => {
      telemetry.log('ttk', 10);
      telemetry.log('gold_per_hour', 1000);

      telemetry.setThreshold({
        metricName: 'ttk',
        maxValue: 5,
        tolerance: 0.1
      });
      telemetry.log('ttk', 20); // Creates alert

      telemetry.clear();

      expect(telemetry.getMetrics('ttk').length).toBe(0);
      expect(telemetry.getAlerts().length).toBe(0);
    });
  });

  describe('Export', () => {
    it('should export metrics to JSON', () => {
      telemetry.log('ttk', 15);
      telemetry.log('gold_per_hour', 1000);

      const exported = telemetry.exportMetrics();
      const parsed = JSON.parse(exported);

      expect(parsed.metrics.length).toBe(2);
      expect(parsed.timestamp).toBeDefined();
    });

    it('should include alerts in export', () => {
      telemetry.setThreshold({
        metricName: 'ttk',
        maxValue: 10,
        tolerance: 0.1
      });
      telemetry.log('ttk', 20);

      const exported = telemetry.exportMetrics();
      const parsed = JSON.parse(exported);

      expect(parsed.alerts.length).toBe(1);
    });
  });

  describe('Default Thresholds', () => {
    it('should have default TTK threshold', () => {
      telemetry.log('ttk', 100); // Way too high

      const alerts = telemetry.getAlerts();
      expect(alerts.length).toBeGreaterThan(0);
    });

    it('should have default gold_per_hour threshold', () => {
      telemetry.log('gold_per_hour', 10); // Way too low

      const alerts = telemetry.getAlerts();
      expect(alerts.length).toBeGreaterThan(0);
    });

    it('should have default class_pick threshold', () => {
      telemetry.log('class_pick', 50); // One class too dominant

      const alerts = telemetry.getAlerts();
      expect(alerts.length).toBeGreaterThan(0);
    });
  });

  describe('Balance Monitoring Scenarios', () => {
    it('should detect when one class dominates DPS', () => {
      telemetry.log('dps_contribution', 800, { source: 'class:warrior' });
      telemetry.log('dps_contribution', 100, { source: 'class:mage' });
      telemetry.log('dps_contribution', 100, { source: 'class:rogue' });

      const dist = telemetry.getDPSDistribution();
      const total = Object.values(dist).reduce((a, b) => a + b, 0);
      const warriorPercent = (dist['class:warrior'] / total) * 100;

      expect(warriorPercent).toBeGreaterThan(50); // Warrior dominates
    });

    it('should detect TTK outliers', () => {
      const threshold: BalanceThreshold = {
        metricName: 'ttk',
        targetValue: 10,
        tolerance: 0.1 // ±10% = [9, 11]
      };
      telemetry.setThreshold(threshold);

      telemetry.log('ttk', 10); // OK
      telemetry.log('ttk', 9.5); // OK
      telemetry.log('ttk', 5); // Too fast
      telemetry.log('ttk', 20); // Too slow

      const alerts = telemetry.getAlerts();
      expect(alerts.length).toBe(2);
    });

    it('should track gold inflation over time', () => {
      const baseline = 1000;

      for (let hour = 0; hour < 10; hour++) {
        const goldRate = baseline * (1 + hour * 0.1); // 10% increase per hour
        telemetry.log('gold_per_hour', goldRate);
      }

      const avg = telemetry.getAverage('gold_per_hour');
      expect(avg).toBeGreaterThan(baseline); // Inflation detected
    });
  });
});

