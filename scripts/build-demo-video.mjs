import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'demo-videos');
const NARRATION_AIFF = path.join(OUT_DIR, 'narration.aiff');
const FINAL_MP4 = path.join(OUT_DIR, 'vanisync-demo.mp4');

const SKIP_PLAYWRIGHT = process.argv.includes('--skip-playwright');

const NARRATION_SEGMENTS = [
  // 0:00 - 0:15
  'Welcome to VaniSync, our voice-driven agentic workflow prototype for Akshayapatra, built on Gemini Enterprise for Problem Statement 02. We start with a clean Dynamics 365 baseline.',
  // 0:15 - 0:35
  'At the store gate, staff speak incoming goods, even in Kannada, and VaniSync parses the delivery, updates D365 stock, generates GRN-2026-4103, speaks confirmation in English, and prepares the GRN slip.',
  // 0:35 - 0:52
  'Next, delivery staff log next-day school headcount and returned vessels for Route 4. Background recipe formulas immediately compute required ingredients and vessels, verify live stock, and create Production Order PO-8802 and Store Requisition REQ-3302.',
  // 0:52 - 1:12
  'Without anyone pressing a mic button, an event-driven cutoff alert fires, speaking verbal reminders aloud to store and route teams automatically.',
  // 1:12 - 1:25
  'Finally, VaniSync auto-generates formatted printable slips, including the GRN slip, store pick-list, and route vessel manifest, closing the loop from store to school.',
];

function resolveFfmpegBinary() {
  if (ffmpegPath && fs.existsSync(ffmpegPath)) {
    return ffmpegPath;
  }
  try {
    const sys = execFileSync('which', ['ffmpeg'], { encoding: 'utf8' }).trim();
    if (sys) return sys;
  } catch {
    // ignore
  }
  throw new Error('ffmpeg-static binary not found. Run: npm install -D ffmpeg-static');
}

function getAiffDurationSec(filePath) {
  try {
    const info = execFileSync('afinfo', [filePath], { encoding: 'utf8' });
    const match = info.match(/estimated duration:\s*([\d.]+)\s*sec/i);
    if (match) return Math.ceil(parseFloat(match[1]));
  } catch {
    // ignore
  }
  return 85;
}

function generateNarration() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const scriptWithPauses = NARRATION_SEGMENTS.join(' [[slnc 2200]] ');

  try {
    execFileSync('say', ['-v', 'Samantha', '-r', '175', '-o', NARRATION_AIFF, scriptWithPauses], {
      stdio: 'inherit',
    });
  } catch {
    console.warn('Voice "Samantha" not found, falling back to default macOS voice...');
    execFileSync('say', ['-r', '175', '-o', NARRATION_AIFF, scriptWithPauses], {
      stdio: 'inherit',
    });
  }

  const durationSec = getAiffDurationSec(NARRATION_AIFF);
  console.log(`Generated narration: ${NARRATION_AIFF} (~${durationSec}s)`);
  return durationSec;
}

async function isServerUp(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureDevServer() {
  if (await isServerUp('http://localhost:5173')) {
    console.log('Using running VaniSync server at http://localhost:5173');
    return null;
  }

  console.log('Starting VaniSync dev server (npm run dev)...');
  const child = spawn('npm', ['run', 'dev'], {
    cwd: ROOT,
    stdio: 'ignore',
    detached: true,
  });

  for (let i = 0; i < 40; i++) {
    if (await isServerUp('http://localhost:5173')) {
      console.log('VaniSync dev server is ready.');
      return child;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  try {
    process.kill(-child.pid);
  } catch {
    // ignore
  }
  throw new Error('Timed out waiting for http://localhost:5173');
}

function findNewestWebm(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return null;

  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.webm')) {
        results.push({ path: full, size: fs.statSync(full).size, mtime: fs.statSync(full).mtimeMs });
      }
    }
  };
  walk(dir);
  results.sort((a, b) => b.mtime - a.mtime);
  return results.find((r) => r.size > 0)?.path || results[0]?.path || null;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const ffmpegBin = resolveFfmpegBinary();

  const audioDurationSec =
    SKIP_PLAYWRIGHT && fs.existsSync(NARRATION_AIFF)
      ? getAiffDurationSec(NARRATION_AIFF)
      : generateNarration();
  const targetDuration = Math.max(audioDurationSec + 1, 85);

  if (!SKIP_PLAYWRIGHT) {
    const devChild = await ensureDevServer();
    try {
      console.log('Running Playwright demo walkthrough...');
      execFileSync('npx', ['playwright', 'test', 'scripts/demo-walkthrough.spec.ts'], {
        cwd: ROOT,
        stdio: 'inherit',
      });
    } finally {
      if (devChild?.pid) {
        try {
          process.kill(-devChild.pid);
        } catch {
          // ignore
        }
      }
    }
  } else {
    console.log('Skipping Playwright walkthrough (--skip-playwright)...');
  }

  const webmPath = findNewestWebm(path.join(ROOT, 'test-results'));
  if (!webmPath) {
    throw new Error('No .webm recording found in test-results/. Run without --skip-playwright first.');
  }
  console.log(`Found Playwright recording: ${webmPath}`);
  console.log(`Merging video + narration into ${FINAL_MP4} using ${ffmpegBin}...`);

  execFileSync(
    ffmpegBin,
    [
      '-y',
      '-i',
      webmPath,
      '-i',
      NARRATION_AIFF,
      '-vf',
      `tpad=stop_mode=clone:stop_duration=${targetDuration}`,
      '-t',
      String(targetDuration),
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-preset',
      'fast',
      '-crf',
      '22',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      FINAL_MP4,
    ],
    { stdio: 'inherit' }
  );

  console.log(`\nDone! Final narrated MP4 saved to:\n  ${FINAL_MP4}`);
}

main().catch((err) => {
  console.error('\nFailed to build demo video:', err.message);
  process.exit(1);
});
