const fs = require('fs');
const path = require('path');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const src = path.join(__dirname, '..', 'node_modules', 'monaco-editor', 'min', 'vs');
const dest = path.join(__dirname, '..', 'public', 'monaco', 'vs');

if (fs.existsSync(src)) {
  console.log('Copying Monaco editor files to public/monaco/vs...');
  copyDir(src, dest);
  console.log('Monaco files copied successfully!');
} else {
  console.error('Error: monaco-editor package not found in node_modules.');
  process.exit(1);
}
