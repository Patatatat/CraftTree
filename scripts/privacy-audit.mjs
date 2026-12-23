import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SKIP_DIRS = new Set(['.git', 'node_modules', '_site', 'dist', 'build']);
const BINARY_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.woff', '.woff2', '.pdf', '.zip']);

const CHECKS = [
  {
    category: 'Windows personal path',
    regex: /[A-Za-z]:\\Users\\[A-Za-z0-9._-]+/g,
  },
  {
    category: 'POSIX personal path',
    regex: /\/(?:Users|home)\/[A-Za-z0-9._-]+\//g,
  },
  {
    category: 'Personal email address',
    regex: /[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com|example\.com)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  },
  {
    category: 'GitHub token pattern',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  },
  {
    category: 'API key or cloud credential',
    regex: /\b(?:AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9]{20,})\b/g,
  },
  {
    category: 'Private key header',
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
  },
  {
    category: 'Private network IPv4 address',
    regex: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})\b/g,
  },
  {
    category: 'Database connection string',
    regex: /\b(?:mongodb\+srv|postgres(?:ql)?|mysql|redis):\/\/[^\s'"`]+:[^\s'"`]+@/gi,
  },
];

const SELF_RELATIVE_PATH = path.relative(ROOT, __filename).split(path.sep).join('/');

async function walk(dir, results = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await walk(path.join(dir, entry.name), results);
    } else if (entry.isFile()) {
      const fullPath = path.join(dir, entry.name);
      const ext = path.extname(entry.name).toLowerCase();
      if (BINARY_EXTENSIONS.has(ext)) continue;
      results.push(fullPath);
    }
  }
  return results;
}

async function run() {
  const files = await walk(ROOT);
  const findings = [];

  for (const file of files) {
    const rel = path.relative(ROOT, file).split(path.sep).join('/');
    if (rel === SELF_RELATIVE_PATH) continue;

    let content;
    try {
      content = await fs.readFile(file, 'utf8');
    } catch {
      continue;
    }

    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const check of CHECKS) {
        check.regex.lastIndex = 0;
        if (check.regex.test(line)) {
          // Never print matched values to stdout/logs.
          findings.push({ file: rel, line: i + 1, category: check.category });
        }
      }
    }
  }

  console.log(`Scanned ${files.length} files.`);
  if (findings.length > 0) {
    console.error(`Privacy audit FAILED with ${findings.length} finding(s):`);
    for (const f of findings) {
      console.error(`  - ${f.file}:${f.line} [${f.category}]`);
    }
    process.exit(1);
  }

  console.log('Privacy audit PASSED: no sensitive patterns detected.');
}

run().catch((err) => {
  console.error('Privacy audit error:', err?.message || 'Unknown error');
  process.exit(1);
});
