(function () {
  const Parser = window.UzVideoAI.Parser;
  const Renderer = window.UzVideoAI.Renderer;

  const canvas = document.getElementById('video-canvas');
  const ctx = canvas.getContext('2d');
  const promptInput = document.getElementById('prompt-input');
  const durationSelect = document.getElementById('duration-select');
  const ratioSelect = document.getElementById('ratio-select');
  const captionToggle = document.getElementById('caption-toggle');
  const audioToggle = document.getElementById('audio-toggle');
  const parsedTagsEl = document.getElementById('parsed-tags');
  const stageDimsEl = document.getElementById('stage-dims');
  const btnPreview = document.getElementById('btn-preview');
  const btnRender = document.getElementById('btn-render');
  const btnPlayPause = document.getElementById('btn-play-pause');
  const timelineSlider = document.getElementById('timeline-slider');
  const timeDisplay = document.getElementById('time-display');
  const renderStatus = document.getElementById('render-status');
  const statusText = document.getElementById('status-text');
  const statusPct = document.getElementById('status-pct');
  const progressFill = document.getElementById('progress-fill');
  const downloadBox = document.getElementById('download-box');
  const downloadLink = document.getElementById('download-link');
  const recordedWrap = document.getElementById('recorded-preview-wrap');
  const recordedVideo = document.getElementById('recorded-video');

  let currentScene = Parser.parsePrompt(promptInput.value);
  let durationSec = parseFloat(durationSelect.value) || 8;
  let currentTime = 0;
  let isPlaying = true;
  let isRecording = false;
  let lastNow = performance.now();
  let lastBlobUrl = null;

  function updateCanvasSize() {
    const r = ratioSelect.value;
    if (r === '9:16') {
      canvas.width = 720;
      canvas.height = 1280;
    } else if (r === '1:1') {
      canvas.width = 720;
      canvas.height = 720;
    } else {
      canvas.width = 1280;
      canvas.height = 720;
    }
    stageDimsEl.textContent = `${canvas.width} × ${canvas.height} • 30 FPS`;
  }

  function refreshSceneFromInput() {
    currentScene = Parser.parsePrompt(promptInput.value);
    durationSec = parseFloat(durationSelect.value) || 8;
    parsedTagsEl.innerHTML = currentScene.labels
      .map((lbl) => `<span class="tag">${lbl}</span>`)
      .join('');
    updateTimeLabel();
  }

  function updateTimeLabel() {
    timeDisplay.textContent = `${currentTime.toFixed(1)}s / ${durationSec.toFixed(1)}s`;
    timelineSlider.value = String(Math.floor((currentTime / durationSec) * 100));
  }

  function createAmbientAudioStream(duration) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const actx = new AudioCtx();
      const dest = actx.createMediaStreamDestination();
      const gain = actx.createGain();
      gain.gain.setValueAtTime(0.06, actx.currentTime);
      gain.connect(dest);

      const notes = currentScene.timeOfDay === 'night' ? [220, 261.6, 329.6] : [261.6, 329.6, 392.0, 523.2];
      notes.forEach((freq, idx) => {
        const osc = actx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, actx.currentTime);
        const g = actx.createGain();
        g.gain.setValueAtTime(0.25 / (idx + 1), actx.currentTime);
        osc.connect(g);
        g.connect(gain);
        osc.start();
        osc.stop(actx.currentTime + duration + 0.3);
      });
      return { actx, stream: dest.stream };
    } catch (e) {
      return null;
    }
  }

  function startVideoExport() {
    if (isRecording) return;
    refreshSceneFromInput();
    updateCanvasSize();

    if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      alert('Brauzeringiz MediaRecorder video yozishni qo‘llab-quvvatlamaydi.');
      return;
    }

    isRecording = true;
    isPlaying = true;
    currentTime = 0;
    btnRender.disabled = true;
    btnPreview.disabled = true;
    downloadBox.classList.add('hidden');
    renderStatus.classList.remove('hidden');
    statusText.textContent = 'HD video yozib olinmoqda...';
    statusPct.textContent = '0%';
    progressFill.style.width = '0%';

    const canvasStream = canvas.captureStream(30);
    let audioBundle = null;
    const tracks = [...canvasStream.getVideoTracks()];

    if (audioToggle.value === 'on') {
      audioBundle = createAmbientAudioStream(durationSec);
      if (audioBundle && audioBundle.stream) {
        audioBundle.stream.getAudioTracks().forEach((tr) => tracks.push(tr));
      }
    }

    const combinedStream = new MediaStream(tracks);
    const mimeCandidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const recorder = mimeType ? new MediaRecorder(combinedStream, { mimeType }) : new MediaRecorder(combinedStream);
    const chunks = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = () => {
      if (audioBundle && audioBundle.actx) {
        audioBundle.actx.close().catch(() => {});
      }
      const blob = new Blob(chunks, { type: 'video/webm' });
      if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
      lastBlobUrl = URL.createObjectURL(blob);

      const safeName = (currentScene.rawText || 'uzvideo-ai')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 32) || 'uzvideo-ai';

      downloadLink.href = lastBlobUrl;
      downloadLink.download = `${safeName}.webm`;
      downloadBox.classList.remove('hidden');

      recordedVideo.src = lastBlobUrl;
      recordedWrap.classList.remove('hidden');

      statusText.textContent = '✅ Video tayyor!';
      statusPct.textContent = '100%';
      progressFill.style.width = '100%';

      isRecording = false;
      btnRender.disabled = false;
      btnPreview.disabled = false;
    };

    recorder.start(250);

    const recordStart = performance.now();
    const recordDurationMs = durationSec * 1000;

    function tickRecord() {
      if (!isRecording) return;
      const elapsed = performance.now() - recordStart;
      const pct = Math.min(100, Math.floor((elapsed / recordDurationMs) * 100));
      currentTime = Math.min(durationSec, elapsed / 1000);
      statusPct.textContent = `${pct}%`;
      progressFill.style.width = `${pct}%`;
      updateTimeLabel();

      Renderer.renderFrame(ctx, canvas.width, canvas.height, currentTime, currentScene, captionToggle.value === 'on');

      if (elapsed >= recordDurationMs) {
        recorder.stop();
      } else {
        requestAnimationFrame(tickRecord);
      }
    }
    requestAnimationFrame(tickRecord);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;

    if (!isRecording) {
      if (isPlaying) {
        currentTime += dt;
        if (currentTime >= durationSec) currentTime = 0;
        updateTimeLabel();
      }
      Renderer.renderFrame(ctx, canvas.width, canvas.height, currentTime, currentScene, captionToggle.value === 'on');
    }

    requestAnimationFrame(loop);
  }

  // Event bindings
  promptInput.addEventListener('input', refreshSceneFromInput);
  durationSelect.addEventListener('change', refreshSceneFromInput);
  ratioSelect.addEventListener('change', updateCanvasSize);

  document.querySelectorAll('.qp-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      promptInput.value = btn.getAttribute('data-prompt');
      currentTime = 0;
      refreshSceneFromInput();
    });
  });

  btnPreview.addEventListener('click', () => {
    refreshSceneFromInput();
    currentTime = 0;
    isPlaying = true;
    btnPlayPause.textContent = '⏸️ Pauza';
  });

  btnRender.addEventListener('click', startVideoExport);

  btnPlayPause.addEventListener('click', () => {
    isPlaying = !isPlaying;
    btnPlayPause.textContent = isPlaying ? '⏸️ Pauza' : '▶️ O‘ynatish';
  });

  timelineSlider.addEventListener('input', (e) => {
    currentTime = (parseFloat(e.target.value) / 100) * durationSec;
    updateTimeLabel();
  });

  updateCanvasSize();
  refreshSceneFromInput();
  requestAnimationFrame(loop);
})();
