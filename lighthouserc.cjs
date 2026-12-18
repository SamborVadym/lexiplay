// Lighthouse CI: speed, SEO, accessibility and best practice on the built app. Run with `npm run lighthouse` (after `npm run build`).
module.exports = {
  ci: {
    collect: {
      startServerCommand: 'node node_modules/vite/bin/vite.js preview --base /sokeeable/ --port 4174 --strictPort',
      startServerReadyPattern: 'Local',
      url: ['http://localhost:4174/sokeeable/', 'http://localhost:4174/sokeeable/word-builder', 'http://localhost:4174/sokeeable/stats'],
      numberOfRuns: 1,
      settings: { chromeFlags: '--no-sandbox --headless=new --no-proxy-server' },
    },
    assert: {
      assertions: {
        'categories:performance': ['warn', { minScore: 0.8 }],
        'categories:seo': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
        'categories:accessibility': ['warn', { minScore: 0.9 }],
        'largest-contentful-paint': ['warn', { maxNumericValue: 2500 }],
        'total-byte-weight': ['warn', { maxNumericValue: 700000 }],
        'resource-summary:script:size': ['warn', { maxNumericValue: 450000 }],
      },
    },
    upload: { target: 'filesystem', outputDir: '.lighthouseci' },
  },
};
