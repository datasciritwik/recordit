// ============================================
// RecordIt Studio — Main Application Script
// Uses window.__TAURI__ global (injected by withGlobalTauri)
// ============================================

// ============================================
// State
// ============================================
let currentMode = 'video'; // 'video' or 'audio'
let isRecording = false;
let timerInterval = null;
let recordingStartTime = null;
let recordingsCache = [];
let animFrameId = null;

// Teleprompter Engine State
const prompterState = {
  text: '',
  isPlaying: false,
  speed: 45, // pixels per second
  fontSize: 32, // pixels
  guideEnabled: true,
  isMirrored: false,
  useCountdown: true,
  syncWithRecord: true,
  isFloating: false,
  activeTab: 'library', // 'library' or 'prompter'
  isDisplaying: false,
  scrollPos: 0,
  lastFrameTime: null,
  rafId: null,
  countdownInterval: null,
  isCountingDown: false,
};

// ============================================
// Sample Script Templates
// ============================================
const SAMPLE_SCRIPTS = {
  product: `Welcome to RecordIt Studio Pro! 🎬

Today, I'm thrilled to introduce you to the fastest, most reliable way to capture studio-quality video and crystal-clear audio on your Mac.

Whether you're recording a quick product tutorial, presenting an important keynote, or utilizing your iPhone Continuity Camera for wireless 4K video, RecordIt gives you hardware-level control without subscriptions or cloud friction.

Key features include:
• Ultra-low latency camera & microphone capture
• Native macOS video enhancements & voice isolation
• Smooth auto-scrolling teleprompter with eye-line focus guide
• 100% private, local file management

Let's dive in and see how easy it is to start recording your next masterpiece!`,

  youtube: `Stop wasting hours retaking your videos! 🚀

In this video, I'm going to share the exact framework top creators use to speak fluently on camera on the very first take.

Here is the secret:
Most people try to memorize their entire script word-for-word. That creates anxiety and unnatural pauses.

Instead, follow this 3-step formula:
1. The Hook: Grab attention in the first 5 seconds.
2. The Core Value: Deliver 3 actionable insights.
3. The Call to Action: Give one clear next step.

Keep your eyes locked on the focus guide above, speak at a steady pace, and let the teleprompter do the heavy lifting.

If you find this helpful, hit like and let's get right into step one!`,

  keynote: `Good morning, everyone!

Today marks an exciting milestone as we unveil the future of our creator platform.

Over the past year, we asked creators around the world what was holding them back. The answer was universal: tools were getting more complex, more expensive, and slower.

We set out to build a streamlined experience that stays completely out of your way while delivering flawless performance.

Here is what we've achieved:
• Instant zero-lag hardware capture
• Seamless multi-device integration
• A distraction-free studio interface designed for professionals

Thank you for being part of this journey with us. Let's explore the demo!`,

  quick: `Hey team! Here is the 30-second weekly project update:

All milestone deliverables for Sprint 14 are complete and deployed to staging.
Performance benchmarks improved by 35%, and all integration tests are passing.

Next up: User acceptance testing begins tomorrow morning. Please test your assigned modules and report any findings by Thursday 5 PM.

Have a productive week ahead!`
};

// ============================================
// DOM Elements
// ============================================
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const elements = {
  appMain: $('.app-main'),
  cameraSelect: $('#camera-select'),
  micSelect: $('#mic-select'),
  cameraSection: $('#camera-section'),
  btnRecord: $('#btn-record'),
  btnStop: $('#btn-stop'),
  recordingIndicator: $('#recording-indicator'),
  recordingModeBadge: $('#recording-mode-badge'),
  recordingTimer: $('#recording-timer'),
  effectsList: $('#effects-list'),
  recordingsList: $('#recordings-list'),
  recordingsCount: $('#recordings-count'),
  folderPath: $('#folder-path'),
  btnChangeFolder: $('#btn-change-folder'),
  btnOpenFolder: $('#btn-open-folder'),
  projectSelect: $('#project-select'),
  btnNewProject: $('#btn-new-project'),
  searchInput: $('#search-input'),
  searchClear: $('#search-clear'),
  statusMessage: $('#status-message'),
  permissionsStatus: $('#permissions-status'),
  audioCanvas: $('#audio-canvas'),
  audioSignalState: $('#audio-signal-state'),
  chipCam: $('#chip-cam'),
  chipMic: $('#chip-mic'),
  chipPrompter: $('#chip-prompter'),

  // Tabs & Nav
  tabBtnLibrary: $('#tab-btn-library'),
  tabBtnPrompter: $('#tab-btn-prompter'),
  tabContentLibrary: $('#tab-content-library'),
  tabContentPrompter: $('#tab-content-prompter'),
  prompterQuickActions: $('#prompter-quick-actions'),
  btnFloatingPrompterToggle: $('#btn-floating-prompter-toggle'),
  floatingBtnText: $('#floating-btn-text'),
  prompterActiveBadge: $('#prompter-active-badge'),

  // Script Editor
  prompterEditorView: $('#prompter-editor-view'),
  prompterDisplayView: $('#prompter-display-view'),
  prompterTextarea: $('#prompter-textarea'),
  prompterWordCount: $('#prompter-word-count'),
  prompterCharCount: $('#prompter-char-count'),
  prompterEstTime: $('#prompter-est-time'),
  btnPrompterPaste: $('#btn-prompter-paste'),
  btnSamplesToggle: $('#btn-samples-toggle'),
  samplesDropdownMenu: $('#samples-dropdown-menu'),
  btnPrompterClear: $('#btn-prompter-clear'),
  prompterAutosaveStatus: $('#prompter-autosave-status'),

  // Settings
  prompterSpeedSlider: $('#prompter-speed-slider'),
  prompterSpeedLabel: $('#prompter-speed-label'),
  prompterFontSlider: $('#prompter-font-slider'),
  prompterFontLabel: $('#prompter-font-label'),
  prompterGuideToggle: $('#prompter-guide-toggle'),
  prompterMirrorToggle: $('#prompter-mirror-toggle'),
  prompterCountdownToggle: $('#prompter-countdown-toggle'),
  prompterSyncToggle: $('#prompter-sync-toggle'),
  btnLaunchPrompter: $('#btn-launch-prompter'),

  // Live Prompter & HUD
  prompterViewportWrapper: $('#prompter-viewport-wrapper'),
  prompterFocusGuide: $('#prompter-focus-guide'),
  prompterScroller: $('#prompter-scroller'),
  prompterText: $('#prompter-text'),
  prompterCountdownOverlay: $('#prompter-countdown-overlay'),
  countdownNumber: $('#countdown-number'),
  btnPrompterPlaypause: $('#btn-prompter-playpause'),
  btnPrompterRestart: $('#btn-prompter-restart'),
  btnHudSpeedDec: $('#btn-hud-speed-dec'),
  hudSpeedDisplay: $('#hud-speed-display'),
  btnHudSpeedInc: $('#btn-hud-speed-inc'),
  btnHudFontDec: $('#btn-hud-font-dec'),
  hudFontDisplay: $('#hud-font-display'),
  btnHudFontInc: $('#btn-hud-font-inc'),
  btnHudMirror: $('#btn-hud-mirror'),
  btnHudGuide: $('#btn-hud-guide'),
  prompterProgressBar: $('#prompter-progress-bar'),
  prompterHudTime: $('#prompter-hud-time'),
  btnPrompterReturnEdit: $('#btn-prompter-return-edit'),
};

// ============================================
// Tauri API accessor
// ============================================
function getTauriInvoke() {
  if (window.__TAURI_INTERNALS__ && window.__TAURI_INTERNALS__.invoke) {
    return window.__TAURI_INTERNALS__.invoke;
  }
  if (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) {
    return window.__TAURI__.core.invoke;
  }
  if (window.__TAURI__ && window.__TAURI__.invoke) {
    return window.__TAURI__.invoke;
  }
  return null;
}

// ============================================
// Initialization
// ============================================
document.addEventListener('DOMContentLoaded', async () => {
  const invoke = getTauriInvoke();
  if (!invoke) {
    setStatus('ERROR: Tauri API not found. withGlobalTauri must be enabled.', true);
    document.body.innerHTML = '<div style="padding:40px;color:#ff3b5c;font-family:sans-serif;"><h2>Tauri API Not Found</h2><p>Please launch via Tauri app wrapper.</p></div>';
    return;
  }

  window.__recordit_invoke = invoke;

  setupEventListeners();
  initAudioVisualizer();
  initTeleprompter();

  try {
    await requestPermissions();
    await loadDevices();
    await loadEffects();
    await loadRecordings();
    await loadFolder();
    await loadProjects();
    // Effects (Background, Portrait, Studio Light...) are changed from the macOS menu-bar
    // Video Effects dropdown; poll so the panel reflects those changes live.
    setInterval(() => { if (!document.hidden) loadEffects(); }, 2000);
  } catch (err) {
    console.error('Init error:', err);
    setStatus('Initialization error: ' + err, true);
  }
});

function invoke(cmd, args) {
  const fn = window.__recordit_invoke;
  if (!fn) {
    console.error('invoke called before Tauri ready');
    return Promise.reject('Tauri not ready');
  }
  return fn(cmd, args);
}

// ============================================
// Event Listeners
// ============================================
function setupEventListeners() {
  if (elements.projectSelect) {
    elements.projectSelect.addEventListener('change', (e) => selectProject(e.target.value));
  }
  if (elements.btnNewProject) {
    elements.btnNewProject.addEventListener('click', createProject);
  }

  // Mode toggle
  $$('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentMode = btn.dataset.mode;
      
      elements.cameraSection.style.display = currentMode === 'audio' ? 'none' : 'flex';
      const effectsSec = $('#effects-section');
      if (effectsSec) {
        effectsSec.style.display = currentMode === 'audio' ? 'none' : 'flex';
      }
      
      elements.recordingModeBadge.textContent = currentMode === 'video' ? 'REC VIDEO' : 'REC AUDIO';
      setStatus(currentMode === 'video' ? 'Video + Audio mode selected' : 'Audio only mode selected');
    });
  });

  // Record / Stop buttons
  elements.btnRecord.addEventListener('click', startRecording);
  elements.btnStop.addEventListener('click', stopRecording);

  // Search input filter
  if (elements.searchInput) {
    elements.searchInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase();
      elements.searchClear.style.display = q ? 'block' : 'none';
      renderRecordingsList(recordingsCache.filter(r => r.name.toLowerCase().includes(q)));
    });

    elements.searchClear.addEventListener('click', () => {
      elements.searchInput.value = '';
      elements.searchClear.style.display = 'none';
      renderRecordingsList(recordingsCache);
    });
  }

  // Camera / Mic dropdowns
  elements.cameraSelect.addEventListener('change', async (e) => {
    if (e.target.value) {
      try {
        await invoke('select_camera', { deviceId: e.target.value });
        setStatus(`Camera switched to: ${e.target.options[e.target.selectedIndex].text}`);
      } catch (err) {
        setStatus(`Error selecting camera: ${err}`, true);
      }
    }
  });

  elements.micSelect.addEventListener('change', async (e) => {
    if (e.target.value) {
      try {
        await invoke('select_microphone', { deviceId: e.target.value });
        setStatus(`Microphone switched to: ${e.target.options[e.target.selectedIndex].text}`);
      } catch (err) {
        setStatus(`Error selecting mic: ${err}`, true);
      }
    }
  });

  // Mic mode buttons
  $$('.mic-mode-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      $$('.mic-mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      try {
        await invoke('toggle_effect', { name: `micMode_${btn.dataset.mode}`, enabled: true });
        setStatus(`Mic mode set to: ${btn.textContent}`);
      } catch (err) {
        setStatus(`Error setting mic mode: ${err}`, true);
      }
    });
  });

  // Folder management
  elements.btnChangeFolder.addEventListener('click', changeFolder);
  elements.btnOpenFolder.addEventListener('click', openFolder);

  // Right Panel Navigation Tabs
  elements.tabBtnLibrary.addEventListener('click', () => switchTab('library'));
  elements.tabBtnPrompter.addEventListener('click', () => switchTab('prompter'));

  // Floating Prompter Toggle Button
  if (elements.btnFloatingPrompterToggle) {
    elements.btnFloatingPrompterToggle.addEventListener('click', toggleFloatingPrompter);
  }

  // Health chip prompter click to navigate to Prompter
  if (elements.chipPrompter) {
    elements.chipPrompter.addEventListener('click', () => {
      switchTab('prompter');
    });
  }

  // Global Keyboard Shortcuts
  document.addEventListener('keydown', handleGlobalKeyShortcuts);
}

// ============================================
// Permissions Check
// ============================================
async function requestPermissions() {
  try {
    const resultStr = await invoke('request_permissions');
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;
    if (data && data.success) {
      elements.permissionsStatus.textContent = 'Permissions: Granted';
      if (elements.chipCam) elements.chipCam.classList.remove('off');
      if (elements.chipMic) elements.chipMic.classList.remove('off');
    } else {
      elements.permissionsStatus.textContent = 'Permissions needed';
    }
  } catch (err) {
    elements.permissionsStatus.textContent = 'Permissions error';
    console.error('Permission error:', err);
  }
}

// ============================================
// Devices
// ============================================
async function loadDevices() {
  try {
    const resultStr = await invoke('list_devices');
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;

    if (!data || !data.success) {
      setStatus('Failed to load devices: ' + ((data && data.error) || 'Unknown'), true);
      elements.cameraSelect.innerHTML = '<option value="">Error loading cameras</option>';
      elements.micSelect.innerHTML = '<option value="">Error loading microphones</option>';
      return;
    }

    const devices = data.data || [];
    const cameras = devices.filter(d => d.type === 'video');
    const mics = devices.filter(d => d.type === 'audio');

    // Cameras
    elements.cameraSelect.innerHTML = '';
    if (cameras.length === 0) {
      elements.cameraSelect.innerHTML = '<option value="">No camera available</option>';
      if (elements.chipCam) elements.chipCam.classList.add('off');
    } else {
      cameras.forEach(cam => {
        const opt = document.createElement('option');
        opt.value = cam.id;
        opt.textContent = cam.name + (cam.deviceType === 'continuity' ? ' (iPhone)' : '');
        elements.cameraSelect.appendChild(opt);
      });
      if (elements.chipCam) elements.chipCam.classList.remove('off');
    }

    // Mics
    elements.micSelect.innerHTML = '';
    if (mics.length === 0) {
      elements.micSelect.innerHTML = '<option value="">No microphone available</option>';
      if (elements.chipMic) elements.chipMic.classList.add('off');
    } else {
      mics.forEach(mic => {
        const opt = document.createElement('option');
        opt.value = mic.id;
        opt.textContent = mic.name;
        elements.micSelect.appendChild(opt);
      });
      if (elements.chipMic) elements.chipMic.classList.remove('off');
    }

    setStatus(`Devices loaded: ${cameras.length} camera(s), ${mics.length} mic(s)`);
  } catch (err) {
    setStatus('Error loading devices: ' + err, true);
  }
}

// ============================================
// Recording Controls
// ============================================
async function startRecording() {
  try {
    elements.btnRecord.disabled = true;
    elements.btnStop.disabled = false;
    setStatus('Initializing recording stream...');

    const resultStr = await invoke('start_recording', { mode: currentMode });
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;

    if (data && data.success) {
      isRecording = true;
      elements.recordingIndicator.classList.add('recording');
      elements.recordingIndicator.parentElement.classList.add('is-recording');
      if (elements.audioSignalState) {
        elements.audioSignalState.textContent = 'LIVE';
        elements.audioSignalState.classList.add('active');
      }

      recordingStartTime = Date.now();
      timerInterval = setInterval(updateTimer, 1000);
      setStatus(`Recording started (${currentMode.toUpperCase()})`);

      // Teleprompter recording sync
      if (prompterState.syncWithRecord && prompterState.text.trim().length > 0) {
        if (!prompterState.isDisplaying) {
          launchPrompter();
        } else if (!prompterState.isPlaying && !prompterState.isCountingDown) {
          startCountdownAndPlay();
        }
      }
    } else {
      elements.btnRecord.disabled = false;
      elements.btnStop.disabled = true;
      setStatus('Failed to start: ' + ((data && data.error) || 'Unknown error'), true);
    }
  } catch (err) {
    elements.btnRecord.disabled = false;
    elements.btnStop.disabled = true;
    setStatus('Recording error: ' + err, true);
    console.error('Record error:', err);
  }
}

async function stopRecording() {
  try {
    elements.btnStop.disabled = true;
    setStatus('Finalizing recording file...');

    const resultStr = await invoke('stop_recording');
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;

    isRecording = false;
    elements.recordingIndicator.classList.remove('recording');
    elements.recordingIndicator.parentElement.classList.remove('is-recording');
    if (elements.audioSignalState) {
      elements.audioSignalState.textContent = 'IDLE';
      elements.audioSignalState.classList.remove('active');
    }

    elements.btnRecord.disabled = false;
    clearInterval(timerInterval);
    elements.recordingTimer.textContent = '00:00:00';

    // Teleprompter recording sync: pause when recording stops
    if (prompterState.syncWithRecord && prompterState.isDisplaying && prompterState.isPlaying) {
      pausePrompterScroll();
    }

    if (data && data.success) {
      setStatus('Recording saved successfully!');
      await loadRecordings();
    } else {
      setStatus('Stop error: ' + ((data && data.error) || 'Unknown'), true);
    }
  } catch (err) {
    elements.btnRecord.disabled = false;
    elements.recordingIndicator.classList.remove('recording');
    clearInterval(timerInterval);
    setStatus('Stop error: ' + err, true);
  }
}

function updateTimer() {
  if (!recordingStartTime) return;
  const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
  const h = String(Math.floor(elapsed / 3600)).padStart(2, '0');
  const m = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const s = String(elapsed % 60).padStart(2, '0');
  elements.recordingTimer.textContent = `${h}:${m}:${s}`;
}

// ============================================
// Camera Effects
// ============================================
let lastEffectsSig = null;
async function loadEffects() {
  try {
    const resultStr = await invoke('get_effects');
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;

    if (!data || !data.success) {
      elements.effectsList.innerHTML = '<p class="empty-desc" style="padding:10px;text-align:center;">Effects unavailable</p>';
      return;
    }

    const effects = data.data || [];
    // Skip re-rendering when nothing changed (this runs on a timer to catch menu-bar changes).
    const sig = JSON.stringify(effects);
    if (sig === lastEffectsSig) return;
    lastEffectsSig = sig;
    if (effects.length === 0) {
      elements.effectsList.innerHTML = '<p class="empty-desc" style="padding:10px;text-align:center;">No hardware effects found</p>';
      return;
    }

    elements.effectsList.innerHTML = '';
    effects.forEach(effect => {
      const item = document.createElement('div');
      item.className = 'effect-item' + (effect.supported ? '' : ' unsupported');
      item.innerHTML = `
        <span class="effect-name">${effect.name}</span>
        <label class="toggle">
          <input type="checkbox"
            ${effect.enabled ? 'checked' : ''}
            ${!effect.canToggle ? 'disabled' : ''}
            data-effect="${effect.id}">
          <span class="toggle-slider"></span>
        </label>
      `;
      elements.effectsList.appendChild(item);

      const checkbox = item.querySelector('input');
      if (effect.canToggle && checkbox) {
        checkbox.addEventListener('change', async (e) => {
          try {
            await invoke('toggle_effect', { name: effect.id, enabled: e.target.checked });
            setStatus(`${effect.name}: ${e.target.checked ? 'Enabled' : 'Disabled'}`);
          } catch (err) {
            e.target.checked = !e.target.checked;
            setStatus(`Error toggling ${effect.name}: ${err}`, true);
          }
        });
      }
    });
  } catch (err) {
    elements.effectsList.innerHTML = '<p class="empty-desc" style="padding:10px;text-align:center;">Effects unavailable</p>';
  }
}

// ============================================
// Recordings List
// ============================================
async function loadRecordings() {
  try {
    const resultStr = await invoke('list_recordings');
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;

    if (!data || !data.success || !data.data) {
      recordingsCache = [];
      renderRecordingsList([]);
      return;
    }

    recordingsCache = data.data;
    const filterQuery = elements.searchInput ? elements.searchInput.value.toLowerCase() : '';
    const filtered = filterQuery ? recordingsCache.filter(r => r.name.toLowerCase().includes(filterQuery)) : recordingsCache;
    renderRecordingsList(filtered);
  } catch (err) {
    elements.recordingsList.innerHTML = '<p class="empty-desc" style="padding:20px;text-align:center;">Error loading recordings</p>';
  }
}

function renderRecordingsList(list) {
  elements.recordingsCount.textContent = `${list.length} item${list.length === 1 ? '' : 's'}`;

  if (!list || list.length === 0) {
    elements.recordingsList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="2" y="2" width="20" height="20" rx="5"/>
            <path d="M10 9l5 3-5 3V9z"/>
          </svg>
        </div>
        <p class="empty-title">${elements.searchInput && elements.searchInput.value ? 'No matching recordings' : 'No recordings yet'}</p>
        <p class="empty-desc">${elements.searchInput && elements.searchInput.value ? 'Try clearing your search query' : 'Hit "Start Recording" to create your first video or audio clip.'}</p>
      </div>
    `;
    return;
  }

  elements.recordingsList.innerHTML = '';
  list.forEach(rec => {
    const item = document.createElement('div');
    item.className = 'recording-card';
    const size = formatFileSize(rec.size || 0);
    const date = rec.modified ? new Date(rec.modified).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    const ext = (rec.name || '').split('.').pop().toLowerCase();
    const isVideoFormat = ['mp4', 'mov', 'mkv', 'webm'].includes(ext);

    item.innerHTML = `
      <div class="recording-left">
        <div class="file-icon-badge ${isVideoFormat ? 'video' : 'audio'}">
          ${isVideoFormat ? 
            `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>` : 
            `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>`
          }
        </div>
        <div class="recording-info">
          <div class="recording-name" title="${rec.name}">${rec.name}</div>
          <div class="recording-meta">
            <span class="format-tag">${ext.toUpperCase()}</span>
            <span>·</span>
            <span>${size}</span>
            <span>·</span>
            <span>${date}</span>
          </div>
        </div>
      </div>
      <div class="recording-actions">
        <button class="action-btn play-btn" title="Open / Play">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        </button>
        <button class="action-btn rename-btn" title="Rename File">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
        </button>
        <button class="action-btn reveal-btn" title="Reveal in Finder">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
        </button>
        <button class="action-btn delete-btn" title="Delete Clip">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    `;

    // Action handlers
    item.querySelector('.play-btn').addEventListener('click', async () => {
      try {
        await invoke('open_recording', { path: rec.path });
      } catch (err) {
        setStatus('Open error: ' + err, true);
      }
    });

    item.querySelector('.rename-btn').addEventListener('click', () => {
      startRename(item, rec);
    });

    item.querySelector('.reveal-btn').addEventListener('click', async () => {
      try {
        await invoke('reveal_in_finder', { path: rec.path });
      } catch (err) {
        setStatus('Reveal error: ' + err, true);
      }
    });

    item.querySelector('.delete-btn').addEventListener('click', async () => {
      if (confirm(`Delete "${rec.name}"?`)) {
        try {
          await invoke('delete_recording', { path: rec.path });
          setStatus(`Deleted ${rec.name}`);
          await loadRecordings();
        } catch (err) {
          setStatus('Delete error: ' + err, true);
        }
      }
    });

    elements.recordingsList.appendChild(item);
  });
}

function startRename(item, rec) {
  const nameEl = item.querySelector('.recording-name');
  const nameWithoutExt = rec.name.replace(/\.[^.]+$/, '');
  const originalName = nameEl.textContent;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'rename-input';
  input.value = nameWithoutExt;
  nameEl.replaceWith(input);
  input.focus();
  input.select();

  const finishRename = async () => {
    const newName = input.value.trim();
    if (newName && newName !== nameWithoutExt) {
      try {
        await invoke('rename_recording', { oldPath: rec.path, newName: newName });
        setStatus(`Renamed clip to ${newName}`);
        await loadRecordings();
      } catch (err) {
        setStatus('Rename error: ' + err, true);
        restoreOriginal();
      }
    } else {
      restoreOriginal();
    }
  };

  const restoreOriginal = () => {
    const newNameEl = document.createElement('div');
    newNameEl.className = 'recording-name';
    newNameEl.textContent = originalName;
    newNameEl.title = originalName;
    input.replaceWith(newNameEl);
  };

  input.addEventListener('blur', finishRename);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
    if (e.key === 'Escape') { input.value = nameWithoutExt; input.blur(); }
  });
}

// ============================================
// Projects
// ============================================
async function loadProjects() {
  try {
    const resultStr = await invoke('list_projects');
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;
    if (!data || !data.success || !elements.projectSelect) return;
    const { projects, active } = data.data;
    elements.projectSelect.innerHTML = '';
    const def = document.createElement('option');
    def.value = '';
    def.textContent = 'Default folder';
    elements.projectSelect.appendChild(def);
    projects.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      elements.projectSelect.appendChild(opt);
    });
    elements.projectSelect.value = active || '';
  } catch (err) {
    console.error('Projects error:', err);
  }
}

async function selectProject(name) {
  try {
    const resultStr = await invoke('set_active_project', { name });
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;
    if (data && data.success) {
      elements.folderPath.textContent = data.data.replace(/^\/Users\/[^/]+/, '~');
      elements.folderPath.title = data.data;
    }
    setStatus(name ? `Recording into project: ${name}` : 'Recording into default folder');
    await loadRecordings();
  } catch (err) {
    setStatus('Project error: ' + err, true);
  }
}

async function createProject() {
  const name = prompt('New project name:');
  if (!name || !name.trim()) return;
  try {
    await invoke('create_project', { name });
    await loadProjects();
    await selectProject(elements.projectSelect.value);
  } catch (err) {
    setStatus('Create project error: ' + err, true);
  }
}

// ============================================
// Folder Management
// ============================================
async function loadFolder() {
  try {
    const resultStr = await invoke('get_recordings_folder');
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;
    if (data && data.success) {
      const path = data.data;
      elements.folderPath.textContent = path.replace(/^\/Users\/[^/]+/, '~');
      elements.folderPath.title = path;
    }
  } catch (err) {
    console.error('Folder error:', err);
  }
}

async function changeFolder() {
  try {
    const path = prompt('Enter new recordings directory path:');
    if (path) {
      await invoke('set_recordings_folder', { path: path });
      setStatus('Recordings directory updated');
      await loadFolder();
      await loadProjects();
      await loadRecordings();
    }
  } catch (err) {
    setStatus('Folder change error: ' + err, true);
  }
}

async function openFolder() {
  try {
    const resultStr = await invoke('get_recordings_folder');
    const data = typeof resultStr === 'string' ? JSON.parse(resultStr) : resultStr;
    if (data && data.success) {
      await invoke('reveal_in_finder', { path: data.data });
    }
  } catch (err) {
    setStatus('Open folder error: ' + err, true);
  }
}

// ============================================
// Audio Spectrum Visualizer Canvas
// ============================================
function initAudioVisualizer() {
  const canvas = elements.audioCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const barCount = 32;
  const bars = new Array(barCount).fill(4);

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const width = canvas.width;
    const height = canvas.height;
    const barWidth = (width / barCount) - 3;

    for (let i = 0; i < barCount; i++) {
      if (isRecording) {
        // Active recording waveform signal
        const target = Math.random() * (height - 8) + 6;
        bars[i] += (target - bars[i]) * 0.25;
      } else {
        // Ambient low amplitude signal
        const target = Math.sin(Date.now() * 0.003 + i * 0.2) * 4 + 6;
        bars[i] += (target - bars[i]) * 0.1;
      }

      const barHeight = Math.max(3, bars[i]);
      const x = i * (barWidth + 3);
      const y = (height - barHeight) / 2;

      // Gradient color based on recording status
      const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
      if (isRecording) {
        gradient.addColorStop(0, '#ff3b5c');
        gradient.addColorStop(1, '#8b5cf6');
      } else {
        gradient.addColorStop(0, '#3b82f6');
        gradient.addColorStop(1, '#10b981');
      }

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth, barHeight, 2);
      ctx.fill();
    }

    animFrameId = requestAnimationFrame(draw);
  }

  draw();
}

// ============================================
// Helper Utilities
// ============================================
function setStatus(message, isError = false) {
  elements.statusMessage.textContent = message;
  elements.statusMessage.style.color = isError ? 'var(--accent-red)' : 'var(--text-muted)';
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function formatTimeSec(sec) {
  if (isNaN(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ============================================
// Teleprompter Studio Engine & Controller
// ============================================
function initTeleprompter() {
  loadPrompterSettings();

  // If no script text saved, pre-populate with default product launch script
  if (!prompterState.text) {
    prompterState.text = SAMPLE_SCRIPTS.product;
  }
  
  if (elements.prompterTextarea) {
    elements.prompterTextarea.value = prompterState.text;
  }

  updateScriptStats();

  // Textarea input event
  if (elements.prompterTextarea) {
    elements.prompterTextarea.addEventListener('input', handleScriptTextChange);
  }

  // Paste from clipboard
  if (elements.btnPrompterPaste) {
    elements.btnPrompterPaste.addEventListener('click', async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          elements.prompterTextarea.value = text;
          handleScriptTextChange();
          setStatus('Script pasted from clipboard');
        } else {
          setStatus('Clipboard is empty');
        }
      } catch (err) {
        const fallback = prompt('Paste your script text here:');
        if (fallback !== null && fallback.trim()) {
          elements.prompterTextarea.value = fallback;
          handleScriptTextChange();
          setStatus('Script updated');
        }
      }
    });
  }

  // Clear script
  if (elements.btnPrompterClear) {
    elements.btnPrompterClear.addEventListener('click', () => {
      if (elements.prompterTextarea.value && confirm('Clear current script text?')) {
        elements.prompterTextarea.value = '';
        handleScriptTextChange();
        setStatus('Script cleared');
      }
    });
  }

  // Sample Scripts Dropdown Toggle
  if (elements.btnSamplesToggle && elements.samplesDropdownMenu) {
    elements.btnSamplesToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      elements.samplesDropdownMenu.classList.toggle('show');
    });

    // Close dropdown on click outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.sample-scripts-dropdown')) {
        elements.samplesDropdownMenu.classList.remove('show');
      }
    });

    // Handle sample selections
    elements.samplesDropdownMenu.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const sampleKey = item.dataset.sample;
        if (SAMPLE_SCRIPTS[sampleKey]) {
          elements.prompterTextarea.value = SAMPLE_SCRIPTS[sampleKey];
          handleScriptTextChange();
          elements.samplesDropdownMenu.classList.remove('show');
          setStatus(`Loaded sample: ${item.textContent.trim()}`);
        }
      });
    });
  }

  // Settings Sliders & Toggles
  if (elements.prompterSpeedSlider) {
    elements.prompterSpeedSlider.addEventListener('input', (e) => {
      setPrompterSpeed(Number(e.target.value));
    });
  }

  if (elements.prompterFontSlider) {
    elements.prompterFontSlider.addEventListener('input', (e) => {
      setPrompterFontSize(Number(e.target.value));
    });
  }

  if (elements.prompterGuideToggle) {
    elements.prompterGuideToggle.addEventListener('change', (e) => {
      togglePrompterGuide(e.target.checked);
    });
  }

  if (elements.prompterMirrorToggle) {
    elements.prompterMirrorToggle.addEventListener('change', (e) => {
      togglePrompterMirror(e.target.checked);
    });
  }

  if (elements.prompterCountdownToggle) {
    elements.prompterCountdownToggle.addEventListener('change', (e) => {
      prompterState.useCountdown = e.target.checked;
      savePrompterSettings();
    });
  }

  if (elements.prompterSyncToggle) {
    elements.prompterSyncToggle.addEventListener('change', (e) => {
      prompterState.syncWithRecord = e.target.checked;
      savePrompterSettings();
      if (elements.chipPrompter) {
        elements.chipPrompter.classList.toggle('off', !prompterState.syncWithRecord);
      }
    });
  }

  // Launch Prompter Action
  if (elements.btnLaunchPrompter) {
    elements.btnLaunchPrompter.addEventListener('click', launchPrompter);
  }

  // Prompter HUD Controls
  if (elements.btnPrompterPlaypause) {
    elements.btnPrompterPlaypause.addEventListener('click', togglePrompterPlayPause);
  }

  if (elements.btnPrompterRestart) {
    elements.btnPrompterRestart.addEventListener('click', restartPrompter);
  }

  if (elements.btnHudSpeedDec) {
    elements.btnHudSpeedDec.addEventListener('click', () => setPrompterSpeed(prompterState.speed - 5));
  }

  if (elements.btnHudSpeedInc) {
    elements.btnHudSpeedInc.addEventListener('click', () => setPrompterSpeed(prompterState.speed + 5));
  }

  if (elements.btnHudFontDec) {
    elements.btnHudFontDec.addEventListener('click', () => setPrompterFontSize(prompterState.fontSize - 2));
  }

  if (elements.btnHudFontInc) {
    elements.btnHudFontInc.addEventListener('click', () => setPrompterFontSize(prompterState.fontSize + 2));
  }

  if (elements.btnHudMirror) {
    elements.btnHudMirror.addEventListener('click', () => togglePrompterMirror(!prompterState.isMirrored));
  }

  if (elements.btnHudGuide) {
    elements.btnHudGuide.addEventListener('click', () => togglePrompterGuide(!prompterState.guideEnabled));
  }

  if (elements.btnPrompterReturnEdit) {
    elements.btnPrompterReturnEdit.addEventListener('click', returnToEditor);
  }

  // Manual scroll sync on viewport
  if (elements.prompterScroller) {
    elements.prompterScroller.addEventListener('scroll', handleManualScroll);
  }
}

function handleScriptTextChange() {
  if (!elements.prompterTextarea) return;
  prompterState.text = elements.prompterTextarea.value;
  updateScriptStats();
  savePrompterSettings();

  if (elements.prompterAutosaveStatus) {
    elements.prompterAutosaveStatus.textContent = 'Saving...';
    setTimeout(() => {
      if (elements.prompterAutosaveStatus) {
        elements.prompterAutosaveStatus.textContent = 'Auto-saved';
      }
    }, 400);
  }
}

function updateScriptStats() {
  const text = prompterState.text || '';
  const words = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  const chars = text.length;
  // Estimated reading duration based on ~140 WPM average speaking pace
  const estSeconds = Math.round((words / 140) * 60);

  if (elements.prompterWordCount) elements.prompterWordCount.textContent = words.toLocaleString();
  if (elements.prompterCharCount) elements.prompterCharCount.textContent = chars.toLocaleString();
  if (elements.prompterEstTime) elements.prompterEstTime.textContent = formatTimeSec(estSeconds);
}

function loadPrompterSettings() {
  try {
    const savedText = localStorage.getItem('recordit_prompter_text');
    if (savedText !== null) prompterState.text = savedText;

    const savedSpeed = localStorage.getItem('recordit_prompter_speed');
    if (savedSpeed !== null) prompterState.speed = Number(savedSpeed);

    const savedFont = localStorage.getItem('recordit_prompter_font');
    if (savedFont !== null) prompterState.fontSize = Number(savedFont);

    const savedGuide = localStorage.getItem('recordit_prompter_guide');
    if (savedGuide !== null) prompterState.guideEnabled = savedGuide === 'true';

    const savedMirror = localStorage.getItem('recordit_prompter_mirror');
    if (savedMirror !== null) prompterState.isMirrored = savedMirror === 'true';

    const savedCountdown = localStorage.getItem('recordit_prompter_countdown');
    if (savedCountdown !== null) prompterState.useCountdown = savedCountdown === 'true';

    const savedSync = localStorage.getItem('recordit_prompter_sync');
    if (savedSync !== null) prompterState.syncWithRecord = savedSync === 'true';

    // Apply loaded UI values
    if (elements.prompterSpeedSlider) elements.prompterSpeedSlider.value = prompterState.speed;
    if (elements.prompterSpeedLabel) elements.prompterSpeedLabel.textContent = `${prompterState.speed} px/s`;
    if (elements.hudSpeedDisplay) elements.hudSpeedDisplay.textContent = prompterState.speed;

    if (elements.prompterFontSlider) elements.prompterFontSlider.value = prompterState.fontSize;
    if (elements.prompterFontLabel) elements.prompterFontLabel.textContent = `${prompterState.fontSize} px`;
    if (elements.hudFontDisplay) elements.hudFontDisplay.textContent = prompterState.fontSize;

    if (elements.prompterGuideToggle) elements.prompterGuideToggle.checked = prompterState.guideEnabled;
    if (elements.btnHudGuide) elements.btnHudGuide.classList.toggle('active', prompterState.guideEnabled);
    if (elements.prompterFocusGuide) elements.prompterFocusGuide.classList.toggle('hidden', !prompterState.guideEnabled);

    if (elements.prompterMirrorToggle) elements.prompterMirrorToggle.checked = prompterState.isMirrored;
    if (elements.btnHudMirror) elements.btnHudMirror.classList.toggle('active', prompterState.isMirrored);

    if (elements.prompterCountdownToggle) elements.prompterCountdownToggle.checked = prompterState.useCountdown;
    if (elements.prompterSyncToggle) elements.prompterSyncToggle.checked = prompterState.syncWithRecord;
  } catch (err) {
    console.error('Failed to load prompter settings:', err);
  }
}

function savePrompterSettings() {
  try {
    localStorage.setItem('recordit_prompter_text', prompterState.text);
    localStorage.setItem('recordit_prompter_speed', String(prompterState.speed));
    localStorage.setItem('recordit_prompter_font', String(prompterState.fontSize));
    localStorage.setItem('recordit_prompter_guide', String(prompterState.guideEnabled));
    localStorage.setItem('recordit_prompter_mirror', String(prompterState.isMirrored));
    localStorage.setItem('recordit_prompter_countdown', String(prompterState.useCountdown));
    localStorage.setItem('recordit_prompter_sync', String(prompterState.syncWithRecord));
  } catch (err) {
    console.error('Failed to save prompter settings:', err);
  }
}

function switchTab(tabName) {
  prompterState.activeTab = tabName;
  const isLibrary = tabName === 'library';

  elements.tabBtnLibrary.classList.toggle('active', isLibrary);
  elements.tabBtnPrompter.classList.toggle('active', !isLibrary);

  elements.tabContentLibrary.classList.toggle('active', isLibrary);
  elements.tabContentPrompter.classList.toggle('active', !isLibrary);

  if (elements.prompterQuickActions) {
    elements.prompterQuickActions.style.display = isLibrary ? 'none' : 'flex';
  }
}

function launchPrompter() {
  if (prompterState.activeTab !== 'prompter') {
    switchTab('prompter');
  }

  const text = elements.prompterTextarea ? elements.prompterTextarea.value.trim() : prompterState.text;
  if (!text) {
    setStatus('Please paste or enter script text first', true);
    return;
  }

  prompterState.text = text;
  prompterState.isDisplaying = true;

  // Set prompter text content
  if (elements.prompterText) {
    elements.prompterText.textContent = text;
    elements.prompterText.style.fontSize = `${prompterState.fontSize}px`;
    elements.prompterText.classList.toggle('mirrored', prompterState.isMirrored);
  }

  // Switch display container visibility
  if (elements.prompterEditorView) elements.prompterEditorView.style.display = 'none';
  if (elements.prompterDisplayView) elements.prompterDisplayView.style.display = 'flex';

  // Reset scroll
  if (elements.prompterScroller) {
    elements.prompterScroller.scrollTop = 0;
  }
  prompterState.scrollPos = 0;

  if (elements.chipPrompter) {
    elements.chipPrompter.classList.remove('off');
  }

  if (prompterState.useCountdown) {
    startCountdownAndPlay();
  } else {
    startPrompterScroll();
  }
}

function startCountdownAndPlay() {
  pausePrompterScroll();
  prompterState.isCountingDown = true;

  if (!elements.prompterCountdownOverlay || !elements.countdownNumber) {
    startPrompterScroll();
    return;
  }

  elements.prompterCountdownOverlay.style.display = 'flex';
  let count = 3;
  elements.countdownNumber.textContent = count;

  clearInterval(prompterState.countdownInterval);
  prompterState.countdownInterval = setInterval(() => {
    count--;
    if (count > 0) {
      elements.countdownNumber.textContent = count;
    } else {
      clearInterval(prompterState.countdownInterval);
      elements.prompterCountdownOverlay.style.display = 'none';
      prompterState.isCountingDown = false;
      startPrompterScroll();
    }
  }, 900);
}

function startPrompterScroll() {
  if (prompterState.isCountingDown) return;
  prompterState.isPlaying = true;

  // Update HUD play/pause icon
  if (elements.btnPrompterPlaypause) {
    elements.btnPrompterPlaypause.querySelector('.play-icon').style.display = 'none';
    elements.btnPrompterPlaypause.querySelector('.pause-icon').style.display = 'block';
  }

  if (elements.prompterActiveBadge) {
    elements.prompterActiveBadge.style.display = 'inline-block';
  }

  prompterState.lastFrameTime = performance.now();
  if (prompterState.rafId) cancelAnimationFrame(prompterState.rafId);
  prompterState.rafId = requestAnimationFrame(prompterStep);
  setStatus('Teleprompter running');
}

function prompterStep(now) {
  if (!prompterState.isPlaying || !elements.prompterScroller) return;

  const dt = (now - (prompterState.lastFrameTime || now)) / 1000;
  prompterState.lastFrameTime = now;

  // Guard against extreme delta spikes on tab backgrounding
  const clampedDt = Math.min(0.06, Math.max(0.001, dt));

  prompterState.scrollPos += prompterState.speed * clampedDt;
  elements.prompterScroller.scrollTop = prompterState.scrollPos;

  // Calculate max scroll and progress
  const maxScroll = elements.prompterScroller.scrollHeight - elements.prompterScroller.clientHeight;

  if (maxScroll > 0) {
    const progress = Math.min(100, Math.max(0, (prompterState.scrollPos / maxScroll) * 100));
    if (elements.prompterProgressBar) {
      elements.prompterProgressBar.style.width = `${progress}%`;
    }

    // Time calculations
    const totalEstSec = Math.max(1, Math.round(maxScroll / prompterState.speed));
    const elapsedSec = Math.min(totalEstSec, Math.round(prompterState.scrollPos / prompterState.speed));
    if (elements.prompterHudTime) {
      elements.prompterHudTime.textContent = `${formatTimeSec(elapsedSec)} / ${formatTimeSec(totalEstSec)}`;
    }

    // Finished reaching end of script
    if (prompterState.scrollPos >= maxScroll) {
      pausePrompterScroll();
      setStatus('Teleprompter completed');
      return;
    }
  }

  prompterState.rafId = requestAnimationFrame(prompterStep);
}

function pausePrompterScroll() {
  prompterState.isPlaying = false;
  if (prompterState.rafId) {
    cancelAnimationFrame(prompterState.rafId);
    prompterState.rafId = null;
  }

  if (elements.btnPrompterPlaypause) {
    elements.btnPrompterPlaypause.querySelector('.play-icon').style.display = 'block';
    elements.btnPrompterPlaypause.querySelector('.pause-icon').style.display = 'none';
  }

  if (elements.prompterActiveBadge && !isRecording) {
    elements.prompterActiveBadge.style.display = 'none';
  }
}

function togglePrompterPlayPause() {
  if (!prompterState.isDisplaying) {
    launchPrompter();
    return;
  }

  if (prompterState.isPlaying) {
    pausePrompterScroll();
    setStatus('Teleprompter paused');
  } else {
    startPrompterScroll();
  }
}

function restartPrompter() {
  pausePrompterScroll();
  clearInterval(prompterState.countdownInterval);
  if (elements.prompterCountdownOverlay) {
    elements.prompterCountdownOverlay.style.display = 'none';
  }
  prompterState.isCountingDown = false;

  if (elements.prompterScroller) {
    elements.prompterScroller.scrollTop = 0;
  }
  prompterState.scrollPos = 0;

  if (elements.prompterProgressBar) {
    elements.prompterProgressBar.style.width = '0%';
  }

  if (prompterState.useCountdown) {
    startCountdownAndPlay();
  } else {
    startPrompterScroll();
  }
  setStatus('Teleprompter restarted');
}

function returnToEditor() {
  pausePrompterScroll();
  clearInterval(prompterState.countdownInterval);
  if (elements.prompterCountdownOverlay) {
    elements.prompterCountdownOverlay.style.display = 'none';
  }
  prompterState.isCountingDown = false;
  prompterState.isDisplaying = false;

  if (elements.prompterEditorView) elements.prompterEditorView.style.display = 'flex';
  if (elements.prompterDisplayView) elements.prompterDisplayView.style.display = 'none';

  if (prompterState.isFloating) {
    toggleFloatingPrompter();
  }

  setStatus('Script editor active');
}

function handleManualScroll() {
  if (!elements.prompterScroller) return;
  // If user scrolls manually, sync scrollPos
  prompterState.scrollPos = elements.prompterScroller.scrollTop;

  const maxScroll = elements.prompterScroller.scrollHeight - elements.prompterScroller.clientHeight;
  if (maxScroll > 0) {
    const progress = Math.min(100, Math.max(0, (prompterState.scrollPos / maxScroll) * 100));
    if (elements.prompterProgressBar) {
      elements.prompterProgressBar.style.width = `${progress}%`;
    }
  }
}

function setPrompterSpeed(speed) {
  const clamped = Math.max(10, Math.min(150, speed));
  prompterState.speed = clamped;

  if (elements.prompterSpeedSlider) elements.prompterSpeedSlider.value = clamped;
  if (elements.prompterSpeedLabel) elements.prompterSpeedLabel.textContent = `${clamped} px/s`;
  if (elements.hudSpeedDisplay) elements.hudSpeedDisplay.textContent = clamped;

  savePrompterSettings();
}

function setPrompterFontSize(fontSize) {
  const clamped = Math.max(18, Math.min(56, fontSize));
  prompterState.fontSize = clamped;

  if (elements.prompterFontSlider) elements.prompterFontSlider.value = clamped;
  if (elements.prompterFontLabel) elements.prompterFontLabel.textContent = `${clamped} px`;
  if (elements.hudFontDisplay) elements.hudFontDisplay.textContent = clamped;

  if (elements.prompterText) {
    elements.prompterText.style.fontSize = `${clamped}px`;
  }

  savePrompterSettings();
}

function togglePrompterGuide(enabled) {
  prompterState.guideEnabled = enabled;

  if (elements.prompterGuideToggle) elements.prompterGuideToggle.checked = enabled;
  if (elements.btnHudGuide) elements.btnHudGuide.classList.toggle('active', enabled);
  if (elements.prompterFocusGuide) elements.prompterFocusGuide.classList.toggle('hidden', !enabled);

  savePrompterSettings();
}

function togglePrompterMirror(enabled) {
  prompterState.isMirrored = enabled;

  if (elements.prompterMirrorToggle) elements.prompterMirrorToggle.checked = enabled;
  if (elements.btnHudMirror) elements.btnHudMirror.classList.toggle('active', enabled);
  if (elements.prompterText) elements.prompterText.classList.toggle('mirrored', enabled);

  savePrompterSettings();
}

function toggleFloatingPrompter() {
  prompterState.isFloating = !prompterState.isFloating;
  elements.appMain.classList.toggle('has-floating-prompter', prompterState.isFloating);

  if (elements.floatingBtnText) {
    elements.floatingBtnText.textContent = prompterState.isFloating ? 'Dock Prompter' : 'Eye-Level Overlay';
  }

  if (prompterState.isFloating && !prompterState.isDisplaying) {
    launchPrompter();
  }
}

function handleGlobalKeyShortcuts(e) {
  // Ignore shortcuts when user is actively writing in input or textarea
  const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
  if (activeTag === 'textarea' || activeTag === 'input' || document.activeElement.isContentEditable) {
    return;
  }

  if (e.code === 'Space') {
    if (prompterState.isDisplaying || prompterState.activeTab === 'prompter') {
      e.preventDefault();
      togglePrompterPlayPause();
    }
  } else if (e.code === 'ArrowUp') {
    if (prompterState.isDisplaying) {
      e.preventDefault();
      setPrompterSpeed(prompterState.speed + 5);
    }
  } else if (e.code === 'ArrowDown') {
    if (prompterState.isDisplaying) {
      e.preventDefault();
      setPrompterSpeed(prompterState.speed - 5);
    }
  } else if (e.code === 'ArrowRight') {
    if (prompterState.isDisplaying) {
      e.preventDefault();
      setPrompterFontSize(prompterState.fontSize + 2);
    }
  } else if (e.code === 'ArrowLeft') {
    if (prompterState.isDisplaying) {
      e.preventDefault();
      setPrompterFontSize(prompterState.fontSize - 2);
    }
  } else if (e.code === 'KeyR') {
    if (prompterState.isDisplaying) {
      e.preventDefault();
      restartPrompter();
    }
  } else if (e.code === 'KeyM') {
    if (prompterState.isDisplaying) {
      e.preventDefault();
      togglePrompterMirror(!prompterState.isMirrored);
    }
  } else if (e.code === 'Escape') {
    if (prompterState.isDisplaying) {
      e.preventDefault();
      returnToEditor();
    }
  }
}

