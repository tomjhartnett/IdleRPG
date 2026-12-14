// Karma configuration file, see link for more information
// https://karma-runner.github.io/1.0/config/configuration-file.html

// Random-order seed: JASMINE_SEED replays a failing order, otherwise a fresh one per run.
const jasmineSeed = process.env.JASMINE_SEED || String(Math.floor(Math.random() * 100000));
console.log('Jasmine random seed: ' + jasmineSeed + ' (replay with JASMINE_SEED=' + jasmineSeed + ')');

// BALANCE_REPORT runs block the browser for one seed batch, so every Karma quiet/disconnect/ping
// limit stretches to this one value (fu-140).
const balanceReport = !!process.env.BALANCE_REPORT;
const BALANCE_TIMEOUT_MS = 700000;

// fu-309: every headless Chrome gets a fixed 1366x768 window and muted audio, so layout specs
// never depend on the machine. The built-in ChromeHeadless launcher is wrapped to add the flags.
const FIXED_WINDOW_FLAGS = ['--window-size=1366,768', '--mute-audio'];
const chromeLauncher = require('karma-chrome-launcher');
const BuiltInChromeHeadless = chromeLauncher['launcher:ChromeHeadless'][1];
function FixedChromeHeadless(baseBrowserDecorator, args) {
  const flags = [...(args.flags || [])];
  FIXED_WINDOW_FLAGS.forEach((f) => { if (!flags.includes(f)) flags.push(f); });
  BuiltInChromeHeadless.call(this, baseBrowserDecorator, { ...args, flags });
}
FixedChromeHeadless.prototype = BuiltInChromeHeadless.prototype;
FixedChromeHeadless.$inject = ['baseBrowserDecorator', 'args'];

module.exports = function (config) {
  config.set({
    basePath: '',
    frameworks: ['jasmine', '@angular-devkit/build-angular'],
    plugins: [
      require('karma-jasmine'),
      chromeLauncher,
      { 'launcher:ChromeHeadless': ['type', FixedChromeHeadless] },
      require('karma-jasmine-html-reporter'),
      require('karma-coverage'),
      require('@angular-devkit/build-angular/plugins/karma')
    ],
    client: {
      jasmine: {
        // you can add configuration options for Jasmine here
        // the possible options are listed at https://jasmine.github.io/api/edge/Configuration.html
        // Random order stays on. The seed is printed at the start of every run and can be
        // replayed with JASMINE_SEED=<n> (TEST-6).
        random: true,
        seed: jasmineSeed
      },
      // BALANCE_REPORT=1 enables the printing balance-report.spec.ts (off by default, TEST-3)
      args: [
        ...(balanceReport ? ["--balance-report"] : []),
        ...(process.env.LATE_SEEDS ? ["--late-seeds=" + process.env.LATE_SEEDS] : []),
        ...(process.env.LATE_VARIANTS ? ["--late-variants=" + process.env.LATE_VARIANTS] : []),
        ...(process.env.LATE_POLICY ? ["--late-policy=" + process.env.LATE_POLICY] : [])
      ],
      clearContext: false // leave Jasmine Spec Runner output visible in browser
    },
    jasmineHtmlReporter: {
      suppressAll: true // removes the duplicated traces
    },
    coverageReporter: {
      check: { global: { statements: 83, branches: 72, functions: 80, lines: 85 } },
      dir: require('path').join(__dirname, './coverage/idle-rpg'),
      subdir: '.',
      reporters: [
        { type: 'html' },
        { type: 'text-summary' },
        { type: 'json-summary' }
      ]
    },
    reporters: ['progress', 'kjhtml'],
    port: 9876,
    colors: true,
    logLevel: process.env.KARMA_DEBUG ? config.LOG_DEBUG : config.LOG_INFO,
    autoWatch: false,
    // fu-309: fixed 1366x768 window, audio muted. A custom launcher cannot reuse the name
    // ChromeHeadless (its base lookup recurses), so the plugin above wraps the built-in one:
    // the gate's `--browsers=ChromeHeadless` gets the same flags as ChromeHeadless1366.
    customLaunchers: {
      ChromeHeadless1366: {
        base: 'ChromeHeadless',
        flags: FIXED_WINDOW_FLAGS
      }
    },
    browsers: ['ChromeHeadless1366'],
    singleRun: true,
    // Instrumented (--code-coverage) runs block the browser for long stretches (TEST-1)
    // fu-118: BALANCE_REPORT runs block the browser for one seed batch (up to ~560 s, inside the
    // 580 s per-call cap) without a ping; raise the quiet/disconnect/ping limits above that.
    // Normal runs keep the original values.
    browserNoActivityTimeout: balanceReport ? BALANCE_TIMEOUT_MS : 300000,
    browserDisconnectTimeout: balanceReport ? BALANCE_TIMEOUT_MS : 60000,
    browserDisconnectTolerance: 2,
    pingTimeout: balanceReport ? BALANCE_TIMEOUT_MS : 120000,
    captureTimeout: 180000,
    restartOnFileChange: false
  });
};
