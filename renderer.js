// ─────────────────────────────────────────────────────────────────────────────
// Element references
// ─────────────────────────────────────────────────────────────────────────────
const urlInput = document.getElementById('urlInput');
const dropzone = document.getElementById('dropzone');
const urlCount = document.getElementById('urlCount');
const selectTxtBtn = document.getElementById('selectTxtBtn');

const modeRadios = document.querySelectorAll('input[name="mode"]');
const formatAudioRadios = document.querySelectorAll('input[name="format-audio"]');
const formatVideoRadios = document.querySelectorAll('input[name="format-video"]');
const qualityAudioRadios = document.querySelectorAll('input[name="quality-audio"]');
const resolutionRadios = document.querySelectorAll('input[name="resolution"]');

const audioSettingsGroup = document.getElementById('audioSettingsGroup');
const videoSettingsGroup = document.getElementById('videoSettingsGroup');
const settingsDivider = document.getElementById('settingsDivider');
const audioQualityCol = document.getElementById('audioQualityCol');
const audioQualityGroup = document.getElementById('audioQualityGroup');
const flacNote = document.getElementById('flacNote');

const embedThumbnail = document.getElementById('embedThumbnail');
const embedMetadata = document.getElementById('embedMetadata');
const chooseFolderBtn = document.getElementById('chooseFolderBtn');
const outputFolderPath = document.getElementById('outputFolderPath');

const progressBarFill = document.getElementById('progressBarFill');
const progressPercent = document.getElementById('progressPercent');
const statusText = document.getElementById('statusText');
const stopwatchEl = document.getElementById('stopwatch');
const logBox = document.getElementById('logBox');
const downloadBtn = document.getElementById('downloadBtn');
const stopBtn = document.getElementById('stopBtn');

const binaryWarning = document.getElementById('binaryWarning');
const binaryWarningTitle = document.getElementById('binaryWarningTitle');
const binaryWarningBody = document.getElementById('binaryWarningBody');
const copyInstallCmd = document.getElementById('copyInstallCmd');
const recheckBinaries = document.getElementById('recheckBinaries');

// Tabs
const tabDownloadBtn = document.getElementById('tabDownloadBtn');
const tabRecordBtn = document.getElementById('tabRecordBtn');
const downloadView = document.getElementById('downloadView');
const recordView = document.getElementById('recordView');

// Record elements
const blackholeWarning = document.getElementById('blackholeWarning');
const audioDeviceSelect = document.getElementById('audioDeviceSelect');
const rescanDevicesBtn = document.getElementById('rescanDevicesBtn');
const openSetupGuideBtn = document.getElementById('openSetupGuideBtn');
const openSetupGuideBtnInline = document.getElementById('openSetupGuideBtnInline');
const chooseRecordingsFolderBtn = document.getElementById('chooseRecordingsFolderBtn');
const recordingsFolderPath = document.getElementById('recordingsFolderPath');
const recordAutoConvert = document.getElementById('recordAutoConvert');
const recordFormatGroup = document.getElementById('recordFormatGroup');
const recordQualityGroup = document.getElementById('recordQualityGroup');
const recordFormatRadios = document.querySelectorAll('input[name="record-format"]');
const recordQualityRadios = document.querySelectorAll('input[name="record-quality"]');
const recordKeepWav = document.getElementById('recordKeepWav');
const recordDot = document.getElementById('recordDot');
const recordStatusText = document.getElementById('recordStatusText');
const recordTimer = document.getElementById('recordTimer');
const recordFileSize = document.getElementById('recordFileSize');
const recordBtn = document.getElementById('recordBtn');
const stopRecordBtn = document.getElementById('stopRecordBtn');

// Modals
const completeModal = document.getElementById('completeModal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalEmoji = document.getElementById('modalEmoji');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalOpenFolderBtn = document.getElementById('modalOpenFolderBtn');
const infoBtn = document.getElementById('infoBtn');
const aboutModal = document.getElementById('aboutModal');
const aboutCloseBtn = document.getElementById('aboutCloseBtn');
const emailLink = document.getElementById('emailLink');
const donateBtn = document.getElementById('donateBtn');
const supportModal = document.getElementById('supportModal');
const supportNoBtn = document.getElementById('supportNoBtn');
const supportYesBtn = document.getElementById('supportYesBtn');
const DONATE_URL = 'https://naneurodonate.netlify.app/';
const historyBtn = document.getElementById('historyBtn');
const historyModal = document.getElementById('historyModal');
const historyList = document.getElementById('historyList');
const historyCloseBtn = document.getElementById('historyCloseBtn');
const historyCloseBtnTop = document.getElementById('historyCloseBtnTop');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const helpBtn = document.getElementById('helpBtn');
const helpModal = document.getElementById('helpModal');
const helpCloseBtn = document.getElementById('helpCloseBtn');
const helpCloseBtnTop = document.getElementById('helpCloseBtnTop');
const setupGuideModal = document.getElementById('setupGuideModal');
const setupGuideCloseBtn = document.getElementById('setupGuideCloseBtn');
const setupGuideCloseBtnTop = document.getElementById('setupGuideCloseBtnTop');
const copyBlackholeCmd = document.getElementById('copyBlackholeCmd');

let currentOutputFolder = '';
let currentRecordingsFolder = '';
let lastInstallCommand = '';
let downloadStartTime = null;
let stopwatchInterval = null;

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function setRadio(radios, value) { radios.forEach(r => { r.checked = r.value === String(value); }); }
function getRadio(radios) { for (const r of radios) if (r.checked) return r.value; return null; }
function persist(p) { window.afk.saveSettings(p); }

function formatElapsed(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const pad = n => String(n).padStart(2, '0');
  if (h > 0) return `${pad(h)}:${pad(m % 60)}:${pad(s % 60)}`;
  return `${pad(m)}:${pad(s % 60)}`;
}

function formatElapsedFriendly(ms) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} second${s !== 1 ? 's' : ''}`;
  const m = Math.floor(s / 60); const rs = s % 60;
  if (m < 60) return rs > 0 ? `${m}m ${rs}s` : `${m} minute${m !== 1 ? 's' : ''}`;
  const h = Math.floor(m / 60); const rm = m % 60;
  return rm > 0 ? `${h}h ${rm}m` : `${h} hour${h !== 1 ? 's' : ''}`;
}

function startStopwatch() {
  downloadStartTime = Date.now();
  stopwatchEl.textContent = '00:00';
  stopwatchInterval = setInterval(() => {
    stopwatchEl.textContent = formatElapsed(Date.now() - downloadStartTime);
  }, 1000);
}

function stopStopwatch() {
  clearInterval(stopwatchInterval);
  stopwatchInterval = null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Settings
// ─────────────────────────────────────────────────────────────────────────────
async function loadSettings() {
  const s = await window.afk.getSettings();
  setRadio(modeRadios, s.mode || 'audio');
  setRadio(formatAudioRadios, s.format || 'mp3');
  setRadio(formatVideoRadios, s.videoFormat || 'mp4');
  setRadio(qualityAudioRadios, s.quality || '320');
  setRadio(resolutionRadios, s.resolution || '1080');
  embedThumbnail.checked = !!s.embedThumbnail;
  embedMetadata.checked = !!s.embedMetadata;
  if (s.outputFolder) { currentOutputFolder = s.outputFolder; outputFolderPath.textContent = s.outputFolder; }
  applyMode(s.mode || 'audio');
  applyAudioFormat(s.format || 'mp3');

  recordAutoConvert.checked = s.recordAutoConvert !== false;
  setRadio(recordFormatRadios, s.recordFormat || 'mp3');
  setRadio(recordQualityRadios, s.recordQuality || '320');
  recordKeepWav.checked = s.recordKeepWav !== false;
  if (s.recordingsFolder) { currentRecordingsFolder = s.recordingsFolder; recordingsFolderPath.textContent = s.recordingsFolder; }
  applyRecordConvertVisibility();
  applyRecordFormatVisibility();
}

// ─────────────────────────────────────────────────────────────────────────────
// Mode / format visibility
// ─────────────────────────────────────────────────────────────────────────────
function applyMode(mode) {
  const isAudio = mode === 'audio';
  const isVideo = mode === 'video';
  const isBoth  = mode === 'both';

  audioSettingsGroup.classList.toggle('hidden', isVideo);
  videoSettingsGroup.classList.toggle('hidden', isAudio);
  settingsDivider.classList.toggle('hidden', !isBoth);
}

function applyAudioFormat(format) {
  const isFlac = format === 'flac';
  audioQualityGroup.classList.toggle('hidden', isFlac);
  flacNote.classList.toggle('hidden', !isFlac);
}

modeRadios.forEach(r => r.addEventListener('change', () => {
  const mode = getRadio(modeRadios);
  applyMode(mode);
  persist({ mode });
}));

formatAudioRadios.forEach(r => r.addEventListener('change', () => {
  const fmt = getRadio(formatAudioRadios);
  applyAudioFormat(fmt);
  persist({ format: fmt });
}));

formatVideoRadios.forEach(r => r.addEventListener('change', () => persist({ videoFormat: getRadio(formatVideoRadios) })));
qualityAudioRadios.forEach(r => r.addEventListener('change', () => persist({ quality: getRadio(qualityAudioRadios) })));
resolutionRadios.forEach(r => r.addEventListener('change', () => persist({ resolution: getRadio(resolutionRadios) })));
embedThumbnail.addEventListener('change', () => persist({ embedThumbnail: embedThumbnail.checked }));
embedMetadata.addEventListener('change', () => persist({ embedMetadata: embedMetadata.checked }));

// ─────────────────────────────────────────────────────────────────────────────
// Tab switching
// ─────────────────────────────────────────────────────────────────────────────
function switchTab(tab) {
  const isRecord = tab === 'record';
  tabDownloadBtn.classList.toggle('active', !isRecord);
  tabRecordBtn.classList.toggle('active', isRecord);
  downloadView.classList.toggle('hidden', isRecord);
  recordView.classList.toggle('hidden', !isRecord);
}
tabDownloadBtn.addEventListener('click', () => switchTab('download'));
tabRecordBtn.addEventListener('click', () => switchTab('record'));

// ─────────────────────────────────────────────────────────────────────────────
// URL input
// ─────────────────────────────────────────────────────────────────────────────
function countUrls() {
  const lines = urlInput.value.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  urlCount.textContent = `${lines.length} link${lines.length === 1 ? '' : 's'} found`;
  return lines.length;
}
urlInput.addEventListener('input', countUrls);

['dragenter','dragover'].forEach(evt => dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.add('drag-over'); }));
['dragleave','drop'].forEach(evt => dropzone.addEventListener(evt, e => { e.preventDefault(); dropzone.classList.remove('drag-over'); }));
dropzone.addEventListener('drop', e => {
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) return;
  if (!file.name.toLowerCase().endsWith('.txt')) { appendLog(`Ignored "${file.name}" — drop a .txt file.\n`); return; }
  const reader = new FileReader();
  reader.onload = () => { urlInput.value = reader.result; countUrls(); };
  reader.readAsText(file);
});

selectTxtBtn.addEventListener('click', async () => {
  const r = await window.afk.selectTxtFile();
  if (r) { urlInput.value = r.content; countUrls(); }
});

chooseFolderBtn.addEventListener('click', async () => {
  const f = await window.afk.selectOutputFolder();
  if (f) { currentOutputFolder = f; outputFolderPath.textContent = f; }
});

// ─────────────────────────────────────────────────────────────────────────────
// Binary detection
// ─────────────────────────────────────────────────────────────────────────────
async function checkBinaries() {
  const { ytdlp, ffmpeg } = await window.afk.checkBinaries();
  const missing = [];
  if (!ytdlp) missing.push('yt-dlp');
  if (!ffmpeg) missing.push('ffmpeg');
  if (!missing.length) { binaryWarning.classList.add('hidden'); downloadBtn.disabled = false; return true; }
  lastInstallCommand = `brew install ${missing.join(' ')}`;
  binaryWarningTitle.textContent = `${missing.join(' and ')} not found`;
  binaryWarningBody.textContent = `Install with Homebrew, then click Re-check: ${lastInstallCommand}`;
  binaryWarning.classList.remove('hidden');
  downloadBtn.disabled = true;
  return false;
}
copyInstallCmd.addEventListener('click', async () => {
  if (!lastInstallCommand) return;
  await navigator.clipboard.writeText(lastInstallCommand);
  copyInstallCmd.textContent = 'Copied!';
  setTimeout(() => { copyInstallCmd.textContent = 'Copy install command'; }, 1500);
});
recheckBinaries.addEventListener('click', checkBinaries);

// ─────────────────────────────────────────────────────────────────────────────
// Download
// ─────────────────────────────────────────────────────────────────────────────
function appendLog(text) { logBox.textContent += text; logBox.scrollTop = logBox.scrollHeight; }
function setProgress(percent, status) {
  const c = Math.max(0, Math.min(100, percent));
  progressBarFill.style.width = `${c}%`;
  progressPercent.textContent = `${c}%`;
  if (status) statusText.textContent = status;
}
function setRunningState(running) {
  downloadBtn.disabled = running;
  stopBtn.disabled = !running;
  selectTxtBtn.disabled = running;
  chooseFolderBtn.disabled = running;
}

downloadBtn.addEventListener('click', async () => {
  if (!countUrls()) { appendLog('No links to download.\n'); return; }
  if (!currentOutputFolder) { appendLog('Please choose an output folder first.\n'); return; }

  logBox.textContent = '';
  setProgress(0, 'Starting…');
  setRunningState(true);
  startStopwatch();

  const mode = getRadio(modeRadios);
  const isVideo = mode === 'video';
  const isBoth  = mode === 'both';

  const options = {
    outputFolder: currentOutputFolder,
    mode,
    format: (isVideo || isBoth) ? getRadio(formatAudioRadios) : getRadio(formatAudioRadios),
    videoFormat: getRadio(formatVideoRadios),
    quality: getRadio(qualityAudioRadios),
    resolution: getRadio(resolutionRadios),
    embedThumbnail: embedThumbnail.checked,
    embedMetadata: embedMetadata.checked
  };
  if (isVideo) options.format = getRadio(formatVideoRadios);

  const result = await window.afk.startDownload({ rawText: urlInput.value, options });
  if (result && result.error) {
    appendLog(`Error: ${result.error}\n`);
    setProgress(0, 'Idle');
    setRunningState(false);
    stopStopwatch();
    stopwatchEl.textContent = '00:00';
  }
});

stopBtn.addEventListener('click', async () => {
  await window.afk.stopDownload();
  appendLog('\nStopped by user.\n');
  setProgress(0, 'Stopped');
  setRunningState(false);
  stopStopwatch();
  stopwatchEl.textContent = '00:00';
});

window.afk.onLog(data => appendLog(data));
window.afk.onProgress(({ percent, status }) => setProgress(percent, status));
window.afk.onComplete(({ total, success, failed, outputFolder }) => {
  stopStopwatch();
  setRunningState(false);

  const elapsed = downloadStartTime ? Date.now() - downloadStartTime : 0;
  const timeStr = formatElapsedFriendly(elapsed);
  stopwatchEl.textContent = formatElapsed(elapsed);

  const celebrations = ['🎉','🎊','✨','🔥','🎶','🎵'];
  const emoji = failed === 0 ? celebrations[Math.floor(Math.random() * celebrations.length)] : '⚠️';
  modalEmoji.textContent = emoji;
  modalTitle.textContent = failed === 0 ? 'Download complete!' : 'Finished with errors';
  modalBody.textContent = failed > 0
    ? `${success} of ${total} succeeded, ${failed} failed — check the log for details. Time: ${timeStr}.`
    : `All ${total} item${total === 1 ? '' : 's'} downloaded in ${timeStr}. Files are in your folder.`;
  completeModal.dataset.folder = outputFolder || currentOutputFolder;
  completeModal.classList.remove('hidden');
});

modalCloseBtn.addEventListener('click', () => { completeModal.classList.add('hidden'); maybeShowSupportPrompt(); });
modalOpenFolderBtn.addEventListener('click', () => {
  window.afk.openFolder(completeModal.dataset.folder || currentOutputFolder);
  completeModal.classList.add('hidden');
  maybeShowSupportPrompt();
});

async function maybeShowSupportPrompt() {
  try {
    const s = await window.afk.getSettings();
    if (s.donatePromptShown) return;
    const history = await window.afk.getHistory();
    const successCount = (history || []).filter(h => h.status === 'success').length;
    if (successCount >= 3) {
      supportModal.classList.remove('hidden');
      persist({ donatePromptShown: true });
    }
  } catch (e) {}
}

// ─────────────────────────────────────────────────────────────────────────────
// History
// ─────────────────────────────────────────────────────────────────────────────
function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
  } catch(e) { return ''; }
}

function renderHistory(entries) {
  historyList.innerHTML = '';
  if (!entries || !entries.length) { historyList.innerHTML = '<p class="muted history-empty">No downloads yet.</p>'; return; }
  for (const entry of entries) {
    const row = document.createElement('div');
    row.className = `history-item${entry.fullPath ? '' : ' no-file'}`;
    const dot = document.createElement('div');
    dot.className = `history-status-dot ${entry.status === 'failed' ? 'failed' : 'success'}`;
    const details = document.createElement('div');
    details.className = 'history-details';
    const title = document.createElement('div');
    title.className = 'history-title';
    title.textContent = entry.file || entry.url || 'Unknown item';
    const meta = document.createElement('div');
    meta.className = 'history-meta';
    const modeLabel = entry.mode === 'video' ? 'Video' : entry.mode === 'record' ? 'Recording' : entry.mode === 'both' ? 'Audio+Video' : 'Audio';
    meta.textContent = `${modeLabel} · ${(entry.format || '').toUpperCase()} · ${entry.quality || ''} · ${fmtDate(entry.time)}`;
    details.appendChild(title); details.appendChild(meta);
    row.appendChild(dot); row.appendChild(details);
    if (entry.fullPath) {
      row.title = 'Click to reveal in Finder';
      row.addEventListener('click', () => window.afk.showInFolder(entry.fullPath));
    }
    historyList.appendChild(row);
  }
}

async function openHistory() {
  renderHistory(await window.afk.getHistory());
  historyModal.classList.remove('hidden');
}
historyBtn.addEventListener('click', openHistory);
historyCloseBtn.addEventListener('click', () => historyModal.classList.add('hidden'));
historyCloseBtnTop.addEventListener('click', () => historyModal.classList.add('hidden'));
clearHistoryBtn.addEventListener('click', async () => renderHistory(await window.afk.clearHistory()));

// ─────────────────────────────────────────────────────────────────────────────
// About / Help
// ─────────────────────────────────────────────────────────────────────────────
infoBtn.addEventListener('click', () => aboutModal.classList.remove('hidden'));
aboutCloseBtn.addEventListener('click', () => aboutModal.classList.add('hidden'));
emailLink.addEventListener('click', e => { e.preventDefault(); window.afk.openExternal('mailto:arinkaze21@gmail.com'); });
donateBtn.addEventListener('click', () => window.afk.openExternal(DONATE_URL));
supportNoBtn.addEventListener('click', () => supportModal.classList.add('hidden'));
supportYesBtn.addEventListener('click', () => { window.afk.openExternal(DONATE_URL); supportModal.classList.add('hidden'); });

helpBtn.addEventListener('click', () => helpModal.classList.remove('hidden'));
helpCloseBtn.addEventListener('click', () => helpModal.classList.add('hidden'));
helpCloseBtnTop.addEventListener('click', () => helpModal.classList.add('hidden'));

// ─────────────────────────────────────────────────────────────────────────────
// Setup guide
// ─────────────────────────────────────────────────────────────────────────────
function openSetupGuide() { setupGuideModal.classList.remove('hidden'); }
openSetupGuideBtn.addEventListener('click', openSetupGuide);
openSetupGuideBtnInline.addEventListener('click', openSetupGuide);
setupGuideCloseBtn.addEventListener('click', () => setupGuideModal.classList.add('hidden'));
setupGuideCloseBtnTop.addEventListener('click', () => setupGuideModal.classList.add('hidden'));
copyBlackholeCmd.addEventListener('click', async () => {
  await navigator.clipboard.writeText('brew install blackhole-2ch');
  copyBlackholeCmd.textContent = 'Copied!';
  setTimeout(() => { copyBlackholeCmd.textContent = 'Copy'; }, 1500);
});

// ─────────────────────────────────────────────────────────────────────────────
// Record System Audio
// ─────────────────────────────────────────────────────────────────────────────
function applyRecordConvertVisibility() {
  const on = recordAutoConvert.checked;
  recordFormatGroup.classList.toggle('hidden', !on);
  if (on) applyRecordFormatVisibility();
  else recordQualityGroup.classList.add('hidden');
}
function applyRecordFormatVisibility() {
  const fmt = getRadio(recordFormatRadios);
  recordQualityGroup.classList.toggle('hidden', !recordAutoConvert.checked || fmt === 'flac');
}
recordAutoConvert.addEventListener('change', () => { applyRecordConvertVisibility(); persist({ recordAutoConvert: recordAutoConvert.checked }); });
recordFormatRadios.forEach(r => r.addEventListener('change', () => { applyRecordFormatVisibility(); persist({ recordFormat: getRadio(recordFormatRadios) }); }));
recordQualityRadios.forEach(r => r.addEventListener('change', () => persist({ recordQuality: getRadio(recordQualityRadios) })));
recordKeepWav.addEventListener('change', () => persist({ recordKeepWav: recordKeepWav.checked }));

chooseRecordingsFolderBtn.addEventListener('click', async () => {
  const f = await window.afk.selectRecordingsFolder();
  if (f) { currentRecordingsFolder = f; recordingsFolderPath.textContent = f; }
});

async function loadAudioDevices() {
  const { devices, error } = await window.afk.listAudioDevices();
  audioDeviceSelect.innerHTML = '';
  if (error || !devices || !devices.length) { blackholeWarning.classList.remove('hidden'); return; }

  const s = await window.afk.getSettings();
  const preferred = s.recordDeviceName || '';
  devices.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.index; opt.textContent = d.name;
    audioDeviceSelect.appendChild(opt);
  });

  const hasBlackHole = devices.some(d => /blackhole/i.test(d.name));
  blackholeWarning.classList.toggle('hidden', hasBlackHole);

  let sel = devices.find(d => d.name === preferred)
         || devices.find(d => /blackhole/i.test(d.name))
         || devices[0];
  if (sel) audioDeviceSelect.value = sel.index;
}

audioDeviceSelect.addEventListener('change', () => {
  const opt = audioDeviceSelect.options[audioDeviceSelect.selectedIndex];
  if (opt) persist({ recordDeviceName: opt.textContent });
});
rescanDevicesBtn.addEventListener('click', loadAudioDevices);

function setRecordingUI(active) {
  recordBtn.disabled = active;
  stopRecordBtn.disabled = !active;
  audioDeviceSelect.disabled = active;
  chooseRecordingsFolderBtn.disabled = active;
  recordDot.classList.toggle('active', active);
  recordStatusText.textContent = active ? 'Recording…' : 'Idle';
  if (!active) { recordTimer.textContent = '00:00:00'; recordFileSize.textContent = '0 MB'; }
}

function formatBytes(bytes) {
  if (!bytes) return '0 MB';
  const mb = bytes / 1048576;
  return mb < 1024 ? `${mb.toFixed(1)} MB` : `${(mb/1024).toFixed(2)} GB`;
}
function fmtSeconds(s) {
  if (s == null) return '00:00:00';
  const t = Math.floor(s);
  const p = n => String(n).padStart(2,'0');
  return `${p(Math.floor(t/3600))}:${p(Math.floor((t%3600)/60))}:${p(t%60)}`;
}

recordBtn.addEventListener('click', async () => {
  if (!currentRecordingsFolder) { recordStatusText.textContent = 'Choose a recordings folder first.'; return; }
  if (!audioDeviceSelect.value) { recordStatusText.textContent = 'Select an audio input device first.'; return; }
  const result = await window.afk.startRecording({ deviceIndex: audioDeviceSelect.value, recordingsFolder: currentRecordingsFolder });
  if (result && result.error) { recordStatusText.textContent = result.error; return; }
  setRecordingUI(true);
});

stopRecordBtn.addEventListener('click', async () => {
  recordStatusText.textContent = 'Finalizing — please wait…';
  stopRecordBtn.disabled = true;
  const result = await window.afk.stopRecording({
    autoConvert: recordAutoConvert.checked,
    format: getRadio(recordFormatRadios),
    quality: getRadio(recordQualityRadios),
    keepWav: recordKeepWav.checked
  });
  setRecordingUI(false);
  if (result && result.error) { recordStatusText.textContent = result.error; return; }
  const saved = result.convertedPath || result.wavPath;
  const dur = fmtSeconds(result.durationSeconds);
  let body = `Saved as ${saved ? saved.split('/').pop() : 'file'} · Duration ${dur}.`;
  if (result.conversionError) body += ' (Conversion failed — original WAV was kept.)';
  modalEmoji.textContent = '🎙';
  modalTitle.textContent = 'Recording saved!';
  modalBody.textContent = body;
  completeModal.dataset.folder = result.folder;
  completeModal.classList.remove('hidden');
});

window.afk.onRecordingProgress(({ elapsedSeconds, sizeBytes }) => {
  if (elapsedSeconds != null) recordTimer.textContent = fmtSeconds(elapsedSeconds);
  if (sizeBytes != null) recordFileSize.textContent = formatBytes(sizeBytes);
});
window.afk.onRecordingLog(text => { recordStatusText.textContent = text.trim().slice(0, 120); });

// ─────────────────────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────────────────────
(async function init() {
  await loadSettings();
  countUrls();
  await checkBinaries();
  await loadAudioDevices();
})();
