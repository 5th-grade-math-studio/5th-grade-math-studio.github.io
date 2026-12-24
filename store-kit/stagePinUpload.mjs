import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const COVERS_DIR = path.join(__dirname, 'out', 'covers');

const [pinFilename, destUploadsDir] = process.argv.slice(2);

if (!pinFilename || !destUploadsDir) {
  console.error('Usage: node store-kit/stagePinUpload.mjs <pinFilename.png> <destUploadsDir>');
  process.exit(1);
}

if (!/^[a-z0-9_-]+\.png$/i.test(pinFilename)) {
  console.error(`Invalid pin filename: ${pinFilename}`);
  process.exit(1);
}

const srcPath = path.join(COVERS_DIR, pinFilename);
if (!fs.existsSync(srcPath)) {
  console.error(`Pin PNG not found: ${srcPath}`);
  process.exit(1);
}

const resolvedDestDir = path.resolve(destUploadsDir);
fs.mkdirSync(resolvedDestDir, { recursive: true });
const destPath = path.join(resolvedDestDir, pinFilename);
fs.copyFileSync(srcPath, destPath);
const size = fs.statSync(destPath).size;
console.log(`Staged ${pinFilename} -> ${destPath} (${size} bytes)`);
