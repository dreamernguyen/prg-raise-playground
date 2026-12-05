const fs = require('fs');
const path = require('path');

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MiB strict limit
const buildDir = path.resolve(__dirname, '..', 'build');

if (!fs.existsSync(buildDir)) {
  console.error('ERROR: build/ directory does not exist:', buildDir);
  process.exit(1);
}

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile()) {
      const stat = fs.statSync(full);
      files.push({
        rel: path.relative(buildDir, full).replace(/\\/g, '/'),
        size: stat.size
      });
    }
  }
}

walk(buildDir);
files.sort((a, b) => b.size - a.size);

const totalBytes = files.reduce((acc, f) => acc + f.size, 0);
const oversized = files.filter(f => f.size >= MAX_FILE_BYTES);

console.log(`Total files in build/: ${files.length}`);
console.log(`Total size: ${(totalBytes / (1024 * 1024)).toFixed(2)} MiB`);
console.log('Top 15 largest files:');
for (const f of files.slice(0, 15)) {
  console.log(`  ${(f.size / (1024 * 1024)).toFixed(3)} MiB  (${f.size} B)  ${f.rel}`);
}

const requiredFiles = ['index.html', '_headers'];
for (const req of requiredFiles) {
  if (!fs.existsSync(path.join(buildDir, req))) {
    console.error(`ERROR: Missing required build output file: ${req}`);
    process.exit(1);
  }
}

if (oversized.length > 0) {
  console.error(`ERROR: ${oversized.length} file(s) >= 5 MiB:`);
  for (const f of oversized) {
    console.error(`  ${f.rel}: ${f.size} bytes`);
  }
  process.exit(1);
}

console.log('PASS: All files in build/ are strictly < 5 MiB.');
