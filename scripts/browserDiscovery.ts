import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ENV_BROWSER_VARS = [
  'EM_BROWSER_BIN',
  'CHROME_BIN',
  'PUPPETEER_EXECUTABLE_PATH',
  'EDGE_BIN',
] as const;

const WINDOWS_CANDIDATES = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
];

const LINUX_CANDIDATES = [
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
  '/snap/bin/chromium',
];

const MACOS_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
];

const PATH_BINARIES = [
  'google-chrome',
  'google-chrome-stable',
  'chromium',
  'chromium-browser',
  'microsoft-edge',
  'msedge',
  'chrome',
];

function isExecutableFile(filePath: string): boolean {
  try {
    if (!filePath || !fs.existsSync(filePath)) return false;
    const stat = fs.statSync(filePath);
    return stat.isFile();
  } catch {
    return false;
  }
}

function lookupOnPath(binaryName: string): string | null {
  const cmd = process.platform === 'win32' ? 'where' : 'which';
  const res = spawnSync(cmd, [binaryName], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  if (res.status !== 0 || !res.stdout) return null;
  const firstLine = res.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  if (firstLine && isExecutableFile(firstLine)) {
    return firstLine;
  }
  return null;
}

export function findBrowserExecutable(): string {
  for (const envKey of ENV_BROWSER_VARS) {
    const val = process.env[envKey]?.trim();
    if (val && isExecutableFile(val)) {
      return val;
    }
  }

  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA?.trim();
    const winCandidates = [
      ...WINDOWS_CANDIDATES,
      ...(localAppData
        ? [
            path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
            path.join(localAppData, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
          ]
        : []),
    ];
    for (const candidate of winCandidates) {
      if (isExecutableFile(candidate)) return candidate;
    }
  } else if (process.platform === 'darwin') {
    for (const candidate of MACOS_CANDIDATES) {
      if (isExecutableFile(candidate)) return candidate;
    }
  } else {
    for (const candidate of LINUX_CANDIDATES) {
      if (isExecutableFile(candidate)) return candidate;
    }
  }

  for (const binName of PATH_BINARIES) {
    const found = lookupOnPath(binName);
    if (found) return found;
  }

  throw new Error(
    'No supported headless Chromium/Chrome/Edge executable found. Set EM_BROWSER_BIN or CHROME_BIN.'
  );
}

export function buildHeadlessBrowserArgs(cdpPort: number, userDataDir: string): string[] {
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
  ];
  if (process.platform === 'linux') {
    args.push('--no-sandbox', '--disable-dev-shm-usage');
  }
  return args;
}
