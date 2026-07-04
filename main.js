const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, spawnSync, execSync } = require('child_process');
const Store = require('electron-store');

const store = new Store({
  defaults: {
    outputFolder: app.getPath('downloads'),
    mode: 'audio',
    format: 'mp3',
    quality: '320',
    videoFormat: 'mp4',
    resolution: '1080',
    embedThumbnail: true,
    embedMetadata: true,
    windowBounds: { width: 740, height: 860 },
    history: [],
    recordingsFolder: path.join(app.getPath('music'), 'AFK Recordings'),
    recordDeviceName: '',
    recordAutoConvert: true,
    recordFormat: 'mp3',
    recordQuality: '320',
    recordKeepWav: true
  }
});

const MAX_HISTORY = 300;
let mainWindow = null;
let activeProcess = null;
let activeRecordingProcess = null;
let recordingMeta = null;

// ---------------------------------------------------------------------------
// Binary detection — checks Homebrew dirs that Finder-launched apps may miss
// ---------------------------------------------------------------------------
const EXTRA_BIN_DIRS = ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'];

function buildSearchPath() {
  return `${process.env.PATH || ''}:${EXTRA_BIN_DIRS.join(':')}`;
}

function findBinary(name) {
  try {
    const r = execSync(`command -v ${name}`, {
      env: { ...process.env, PATH: buildSearchPath() }
    }).toString().trim();
    if (r) return r;
  } catch (e) {}
  for (const dir of EXTRA_BIN_DIRS) {
    const c = path.join(dir, name);
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function formatTimestamp(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}

// ---------------------------------------------------------------------------
// Window
// ---------------------------------------------------------------------------
function createWindow() {
  const bounds = store.get('windowBounds') || {};
  mainWindow = new BrowserWindow({
    width: bounds.width || 740,
    height: bounds.height || 860,
    x: bounds.x, y: bounds.y,
    minWidth: 660, minHeight: 720,
    backgroundColor: '#1c1c1e',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  mainWindow.loadFile('index.html');
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('close', () => { if (mainWindow) store.set('windowBounds', mainWindow.getBounds()); });
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
app.on('before-quit', () => {
  if (activeProcess) try { activeProcess.kill('SIGTERM'); } catch(e){}
  if (activeRecordingProcess) try { activeRecordingProcess.kill('SIGINT'); } catch(e){}
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function pushHistory(entries) {
  if (!entries.length) return;
  const cur = store.get('history') || [];
  store.set('history', [...entries, ...cur].slice(0, MAX_HISTORY));
}

function send(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed())
    mainWindow.webContents.send(channel, payload);
}

// ---------------------------------------------------------------------------
// IPC — settings / history / misc
// ---------------------------------------------------------------------------
ipcMain.handle('get-settings', () => store.store);
ipcMain.handle('save-settings', (e, p) => { store.set(p); return store.store; });
ipcMain.handle('get-history', () => store.get('history') || []);
ipcMain.handle('clear-history', () => { store.set('history', []); return []; });
ipcMain.handle('show-in-folder', (e, fp) => {
  if (fp && fs.existsSync(fp)) { shell.showItemInFolder(fp); return true; }
  return false;
});
ipcMain.handle('select-txt-file', async () => {
  const r = await dialog.showOpenDialog(mainWindow, {
    title: 'Select a .txt file', properties: ['openFile'], filters: [{ name: 'Text', extensions: ['txt'] }]
  });
  if (r.canceled || !r.filePaths.length) return null;
  return { filePath: r.filePaths[0], content: fs.readFileSync(r.filePaths[0], 'utf-8') };
});
ipcMain.handle('select-output-folder', async () => {
  const r = await dialog.showOpenDialog(mainWindow, { title: 'Choose output folder', properties: ['openDirectory','createDirectory'] });
  if (r.canceled || !r.filePaths.length) return null;
  store.set('outputFolder', r.filePaths[0]); return r.filePaths[0];
});
ipcMain.handle('select-recordings-folder', async () => {
  const r = await dialog.showOpenDialog(mainWindow, { title: 'Choose recordings folder', properties: ['openDirectory','createDirectory'] });
  if (r.canceled || !r.filePaths.length) return null;
  store.set('recordingsFolder', r.filePaths[0]); return r.filePaths[0];
});
ipcMain.handle('check-binaries', () => ({ ytdlp: findBinary('yt-dlp'), ffmpeg: findBinary('ffmpeg') }));
ipcMain.handle('open-folder', (e, folder) => {
  if (folder && fs.existsSync(folder)) { shell.openPath(folder); return true; } return false;
});
ipcMain.handle('open-external', (e, url) => shell.openExternal(url));

// ---------------------------------------------------------------------------
// IPC — Download (yt-dlp)
// ---------------------------------------------------------------------------
ipcMain.handle('stop-download', () => {
  if (activeProcess) { activeProcess.kill('SIGTERM'); activeProcess = null; return { ok: true }; }
  return { ok: false };
});

// Runs a single yt-dlp phase. Returns a promise that resolves with { success, failed }.
function runYtdlpPhase({ ytdlpPath, ffmpegPath, args, urls, total, phaseLabel, phaseOffset, totalWork }) {
  return new Promise((resolve) => {
    const child = spawn(ytdlpPath, args, { env: { ...process.env, PATH: buildSearchPath() } });
    activeProcess = child;

    let started = 0, failed = 0, currentEntry = null;
    const runEntries = [];

    const finalize = (status) => { if (currentEntry && currentEntry.status === 'downloading') currentEntry.status = status; };

    const handleChunk = (buf) => {
      const text = buf.toString();
      send('download-log', text);
      for (const line of text.split(/\r?\n/)) {
        const extractMatch = line.match(/^\[[\w:.\-]+\]\s+Extracting URL:\s+(\S+)/);
        if (extractMatch) {
          finalize('success'); started += 1;
          currentEntry = { url: extractMatch[1], file: null, fullPath: null, mode: phaseLabel, format: '', quality: '', status: 'downloading', time: new Date().toISOString() };
          runEntries.push(currentEntry);
          const pct = Math.min(99, Math.round(((phaseOffset + started - 1) / totalWork) * 100));
          send('download-progress', { percent: pct, status: `[${phaseLabel}] Downloading item ${Math.min(started, total)} of ${total}...` });
        }
        const destMatch = line.match(/\[(?:download|ExtractAudio|Merger)\]\s+(?:Destination|Merging formats into):?\s+"?(.+?)"?$/);
        if (destMatch && currentEntry) { currentEntry.fullPath = destMatch[1]; currentEntry.file = path.basename(destMatch[1]); }
        const alreadyMatch = line.match(/\[download\]\s+(.+?)\s+has already been downloaded/);
        if (alreadyMatch && currentEntry) { currentEntry.fullPath = alreadyMatch[1]; currentEntry.file = path.basename(alreadyMatch[1]); }
        const prgMatch = line.match(/\[download\]\s+(\d{1,3}\.\d)%/);
        if (prgMatch) {
          const ip = parseFloat(prgMatch[1]);
          const overall = ((phaseOffset + Math.max(started-1,0) + ip/100) / totalWork) * 100;
          send('download-progress', { percent: Math.min(99, Math.round(overall)), status: `[${phaseLabel}] Item ${Math.min(Math.max(started,1),total)} of ${total} (${ip.toFixed(0)}%)...` });
        }
        if (/^ERROR:/.test(line.trim())) { failed++; finalize('failed'); if(currentEntry) currentEntry.error = line.trim().slice(0,200); }
      }
    };

    child.stdout.on('data', handleChunk);
    child.stderr.on('data', handleChunk);
    child.on('close', () => { activeProcess = null; finalize('success'); pushHistory(runEntries.reverse()); resolve({ success: Math.max(total-failed,0), failed }); });
    child.on('error', (err) => { activeProcess = null; finalize('failed'); pushHistory(runEntries.reverse()); send('download-log', `\nProcess error: ${err.message}\n`); resolve({ success: 0, failed: total }); });
  });
}

ipcMain.handle('start-download', async (event, { rawText, options }) => {
  if (activeProcess) return { error: 'A download is already in progress.' };

  const ytdlpPath = findBinary('yt-dlp');
  const ffmpegPath = findBinary('ffmpeg');
  if (!ytdlpPath) return { error: 'yt-dlp was not found on this Mac.' };
  if (!ffmpegPath) return { error: 'ffmpeg was not found on this Mac.' };

  const urls = (rawText || '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  if (!urls.length) return { error: 'No links found.' };

  const outputFolder = options.outputFolder;
  if (!outputFolder || !fs.existsSync(outputFolder)) return { error: 'Please choose a valid output folder first.' };

  const tmpFile = path.join(os.tmpdir(), `afk-links-${Date.now()}.txt`);
  fs.writeFileSync(tmpFile, urls.join('\n'), 'utf-8');

  const cleanup = () => { try { fs.unlinkSync(tmpFile); } catch(e){} };
  const total = urls.length;
  const baseArgs = ['--newline','--no-mtime','--ignore-errors','--ffmpeg-location',ffmpegPath,'-P',outputFolder,'-o','%(title)s.%(ext)s','-a',tmpFile];
  if (options.embedThumbnail) baseArgs.push('--embed-thumbnail');
  if (options.embedMetadata) baseArgs.push('--embed-metadata');

  send('download-log', `Starting... ${total} URL${total>1?'s':''}, mode: ${options.mode}\n`);
  send('download-progress', { percent: 0, status: 'Preparing...' });

  let totalSuccess = 0, totalFailed = 0;

  if (options.mode === 'both') {
    // Phase 1 — Audio
    const audioArgs = ['-x','--audio-format', options.format, '--audio-quality', `${options.quality}K`, ...baseArgs];
    const r1 = await runYtdlpPhase({ ytdlpPath, ffmpegPath, args: audioArgs, urls, total, phaseLabel: 'Audio', phaseOffset: 0, totalWork: total * 2 });
    totalSuccess += r1.success; totalFailed += r1.failed;

    if (activeProcess === null) { // not stopped by user
      // Phase 2 — Video
      const resolution = options.resolution || 'best';
      const hf = resolution === 'best' ? '' : `[height<=${resolution}]`;
      const videoArgs = ['-f', `bestvideo${hf}+bestaudio/best${hf}`, '--merge-output-format', options.videoFormat, ...baseArgs];
      const r2 = await runYtdlpPhase({ ytdlpPath, ffmpegPath, args: videoArgs, urls, total, phaseLabel: 'Video', phaseOffset: total, totalWork: total * 2 });
      totalSuccess += r2.success; totalFailed += r2.failed;
    }
  } else if (options.mode === 'video') {
    const resolution = options.resolution || 'best';
    const hf = resolution === 'best' ? '' : `[height<=${resolution}]`;
    const args = ['-f', `bestvideo${hf}+bestaudio/best${hf}`, '--merge-output-format', options.format, ...baseArgs];
    const r = await runYtdlpPhase({ ytdlpPath, ffmpegPath, args, urls, total, phaseLabel: 'Video', phaseOffset: 0, totalWork: total });
    totalSuccess = r.success; totalFailed = r.failed;
  } else {
    // Audio only
    const args = ['-x','--audio-format', options.format, '--audio-quality', `${options.quality}K`, ...baseArgs];
    const r = await runYtdlpPhase({ ytdlpPath, ffmpegPath, args, urls, total, phaseLabel: 'Audio', phaseOffset: 0, totalWork: total });
    totalSuccess = r.success; totalFailed = r.failed;
  }

  cleanup();
  const allTotal = options.mode === 'both' ? total * 2 : total;
  send('download-progress', { percent: 100, status: totalFailed === 0 ? 'Done!' : 'Finished with some errors.' });
  send('download-complete', { total: allTotal, success: totalSuccess, failed: totalFailed, outputFolder });
  return { ok: true, total };
});

// ---------------------------------------------------------------------------
// IPC — Record System Audio (macOS / AVFoundation / BlackHole)
// ---------------------------------------------------------------------------

function parseAvfoundationAudioDevices(text) {
  const devices = [];
  let inAudio = false;
  for (const line of text.split('\n')) {
    if (/AVFoundation audio devices/i.test(line)) { inAudio = true; continue; }
    if (/AVFoundation video devices/i.test(line)) { inAudio = false; continue; }
    if (inAudio) {
      // Matches: [AVFoundation ...] [0] BlackHole 2ch
      const m = line.match(/\[(\d+)\]\s+(.+)$/);
      if (m) devices.push({ index: m[1], name: m[2].trim() });
    }
  }
  return devices;
}

ipcMain.handle('list-audio-devices', () => {
  const ffmpegPath = findBinary('ffmpeg');
  if (!ffmpegPath) return { devices: [], error: 'ffmpeg not found' };

  // -list_devices always exits non-zero; use spawnSync and read stderr
  const r = spawnSync(ffmpegPath, ['-f','avfoundation','-list_devices','true','-i','""'], {
    env: { ...process.env, PATH: buildSearchPath() },
    encoding: 'utf-8',
    shell: true // shell: true so the empty "" arg passes correctly on macOS
  });
  const text = `${r.stderr || ''}\n${r.stdout || ''}`;
  return { devices: parseAvfoundationAudioDevices(text) };
});

ipcMain.handle('start-recording', async (event, options) => {
  if (activeRecordingProcess) return { error: 'A recording is already in progress.' };

  const ffmpegPath = findBinary('ffmpeg');
  if (!ffmpegPath) return { error: 'ffmpeg was not found on this Mac.' };
  if (options.deviceIndex === undefined || options.deviceIndex === null || options.deviceIndex === '') return { error: 'No audio device selected.' };

  const folder = options.recordingsFolder;
  if (!folder) return { error: 'Please choose a recordings folder.' };
  try { fs.mkdirSync(folder, { recursive: true }); } catch(e) { return { error: `Cannot access folder: ${e.message}` }; }

  const now = new Date();
  const fileBase = `Meeting_${formatTimestamp(now)}`;
  const wavPath = path.join(folder, `${fileBase}.wav`);

  // AVFoundation audio-only input: ":INDEX"
  const args = [
    '-f','avfoundation',
    '-i', `:${options.deviceIndex}`,
    '-ar','48000',
    '-ac','2',
    '-c:a','pcm_s24le',
    '-y',
    wavPath
  ];

  const child = spawn(ffmpegPath, args, {
    env: { ...process.env, PATH: buildSearchPath() },
    stdio: ['pipe','pipe','pipe']
  });
  activeRecordingProcess = child;
  recordingMeta = { wavPath, fileBase, startTime: now, folder };

  child.stderr.on('data', (buf) => {
    const text = buf.toString();
    const tm = text.match(/time=(\d+):(\d+):(\d+\.\d+)/);
    let elapsedSeconds = null;
    if (tm) elapsedSeconds = parseInt(tm[1])*3600 + parseInt(tm[2])*60 + parseFloat(tm[3]);
    let sizeBytes = null;
    try { sizeBytes = fs.existsSync(wavPath) ? fs.statSync(wavPath).size : null; } catch(e){}
    send('recording-progress', { elapsedSeconds, sizeBytes });
  });

  child.on('error', (err) => { send('recording-log', `Recording error: ${err.message}\n`); });

  return { ok: true, wavPath };
});

ipcMain.handle('stop-recording', async (event, options) => {
  if (!activeRecordingProcess || !recordingMeta) return { error: 'No recording in progress.' };

  const child = activeRecordingProcess;
  const meta = recordingMeta;
  activeRecordingProcess = null;
  recordingMeta = null;

  const exitPromise = new Promise((resolve) => child.once('close', resolve));

  // SIGINT causes ffmpeg to finalize the WAV properly (better than SIGTERM or stdin 'q')
  try { child.kill('SIGINT'); } catch(e){}

  // Wait up to 6 s for clean exit
  await Promise.race([exitPromise, new Promise(r => setTimeout(r, 6000))]);
  if (child.exitCode === null) { try { child.kill('SIGKILL'); } catch(e){} await exitPromise; }

  // Small delay to ensure OS flushes the file
  await new Promise(r => setTimeout(r, 400));

  let wavSize = 0;
  try { wavSize = fs.existsSync(meta.wavPath) ? fs.statSync(meta.wavPath).size : 0; } catch(e){}
  if (wavSize < 2000) {
    return { error: 'Recording is empty. Check that BlackHole is selected and something was playing on your Mac.' };
  }

  const durationSeconds = (Date.now() - meta.startTime.getTime()) / 1000;
  let convertedPath = null, conversionError = null;

  if (options.autoConvert) {
    const ffmpegPath = findBinary('ffmpeg');
    const ext = options.format === 'aac' ? 'm4a' : options.format;
    convertedPath = path.join(meta.folder, `${meta.fileBase}.${ext}`);
    const convArgs = ['-y','-i',meta.wavPath];
    if (options.format === 'mp3') convArgs.push('-c:a','libmp3lame','-b:a',`${options.quality}k`);
    else if (options.format === 'aac') convArgs.push('-c:a','aac','-b:a',`${options.quality}k`);
    else if (options.format === 'flac') convArgs.push('-c:a','flac');
    convArgs.push(convertedPath);
    try {
      await new Promise((res, rej) => {
        const cv = spawn(ffmpegPath, convArgs, { env: { ...process.env, PATH: buildSearchPath() } });
        cv.on('close', c => c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)));
        cv.on('error', rej);
      });
    } catch(e) { conversionError = e.message; convertedPath = null; }
  }

  let wavKept = true;
  if (options.autoConvert && convertedPath && !options.keepWav) {
    try { fs.unlinkSync(meta.wavPath); wavKept = false; } catch(e){}
  }

  pushHistory([{
    url: null,
    file: path.basename(convertedPath || meta.wavPath),
    fullPath: convertedPath || meta.wavPath,
    mode: 'record',
    format: options.autoConvert && convertedPath ? options.format : 'wav',
    quality: options.format === 'flac' ? 'Lossless' : `${options.quality} kbps`,
    status: 'success',
    time: new Date().toISOString()
  }]);

  return { ok: true, wavPath: wavKept ? meta.wavPath : null, convertedPath, conversionError, durationSeconds, folder: meta.folder };
});
