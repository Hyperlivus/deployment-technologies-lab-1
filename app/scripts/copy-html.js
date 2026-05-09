// Copies all *.html files from src/ to dist/, preserving directory structure.
// Runs after `tsc` as part of the build step.
const fs = require('fs');
const path = require('path');

const SRC  = path.join(__dirname, '..', 'src');
const DIST = path.join(__dirname, '..', 'dist');

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const srcPath  = path.join(dir, entry.name);
    const distPath = path.join(DIST, path.relative(SRC, srcPath));

    if (entry.isDirectory()) {
      fs.mkdirSync(distPath, { recursive: true });
      walk(srcPath);
    } else if (entry.name.endsWith('.html')) {
      fs.copyFileSync(srcPath, distPath);
    }
  }
}

walk(SRC);
console.log('HTML templates copied to dist/');
