// Karma configuration file, see link for more information
// https://karma-runner.github.io/1.0/config/configuration-file.html

// Random-order seed: JASMINE_SEED replays a failing order, otherwise a fresh one per run.
const jasmineSeed = process.env.JASMINE_SEED || String(Math.floor(Math.random() * 100000));
console.log('Jasmine random seed: ' + jasmineSeed + ' (replay with JASMINE_SEED=' + jasmineSeed + ')');

// BALANCE_REPORT runs block the browser for one seed batch, so every Karma quiet/disconnect/ping
// limit stretches to this one value (fu-140).
const balanceReport = !!process.env.BALANCE_REPORT;
const BALANCE_TIMEOUT_MS = 700000;

module.exports = function (config) {
  config.set({
    basePath: '',
    frameworks: ['jasmine', '@angular-devkit/build-angular'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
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
    logLevel: config.LOG_INFO,
    autoWatch: false,
    browsers: ['ChromeHeadless'],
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
