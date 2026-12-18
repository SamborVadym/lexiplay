// GitHub Pages serves 404.html for any unknown path. Copying index.html there lets the router
// open /sokeeable/word-builder directly (a link or a page reload) instead of showing a GitHub 404.
import { copyFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
