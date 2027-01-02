// =========================================================================
// KITSUNE // PLAYER PRO SUITE (v2026.30)
// 1. Netflix-style "Up Next" Ending Overlay Card with live countdown & preview
// 2. Live Timeline Hover Thumbnail Preview (lazy 480p HLS background extractor)
// 3. Precision Frame-by-Frame Stepping (, / . and Shift for ±5 frames)
// =========================================================================

(function () {
  'use strict';

  function getAppState() {
    return typeof state !== 'undefined' ? state : (window.state || null);
  }
  function getPosterFallback() {
    return typeof POSTER_FALLBACK_SVG !== 'undefined' ? POSTER_FALLBACK_SVG : '';
  }

  // =======================================================================
  // 1. NETFLIX-STYLE "UP NEXT" ENDING OVERLAY
  // =======================================================================
  const nextEpState = {
    visible: false,
    dismissedKey: '',
    countdownActive: false,
    countdownTotalMs: 10000,
    countdownRemainingMs: 10000,
    lastTickTs: 0,
    rafId: 0,
    renderedTargetEp: -1,
    renderedAnimeId: ''
  };

  function getNextEpisodeMeta(nextEpNum) {
    const appState = getAppState();
    const anime = appState?.currentAnime;
    const eps = appState?.anilibriaEpisodes || [];
    const epObj = eps.find(e => Number(e.ordinal) === Number(nextEpNum)) || eps[nextEpNum - 1] || null;

    const previewPath = epObj?.preview?.optimized?.preview
      || epObj?.preview?.preview
      || epObj?.preview?.optimized?.src
      || epObj?.preview?.src
      || epObj?.preview?.optimized?.thumbnail
      || epObj?.preview?.thumbnail
      || '';

    let thumbUrl = '';
    if (epObj?.previewUrl) thumbUrl = epObj.previewUrl;
    else if (previewPath && typeof window.resolveAniLibriaAssetUrl === 'function') {
      thumbUrl = window.resolveAniLibriaAssetUrl(previewPath);
    } else {
      thumbUrl = anime?.backgroundCover || anime?.posterFull || anime?.poster || '';
    }

    const epTitle = epObj?.name ? String(epObj.name).trim() : `Серия ${nextEpNum}`;
    const durSec = Number(epObj?.duration) || ((Number(anime?.avgDuration) || 24) * 60);
    return {
      epNum: nextEpNum,
      title: epTitle,
      animeTitle: typeof window.getAnimeDisplayTitle === 'function' ? window.getAnimeDisplayTitle(anime) : (anime?.title || ''),
      thumbUrl,
      durationStr: typeof window.formatClockTime === 'function' ? window.formatClockTime(durSec) : ''
    };
  }

  function stopNextEpCountdown() {
    nextEpState.countdownActive = false;
    if (nextEpState.rafId) {
      cancelAnimationFrame(nextEpState.rafId);
      nextEpState.rafId = 0;
    }
  }

  function hideNextEpOverlay() {
    stopNextEpCountdown();
    nextEpState.visible = false;
    const card = document.getElementById('nextEpCinemaCard');
    if (card) card.classList.add('next-ep-hidden');
  }

  function resetNextEpOverlay() {
    hideNextEpOverlay();
    nextEpState.dismissedKey = '';
    nextEpState.renderedTargetEp = -1;
    nextEpState.renderedAnimeId = '';
  }

  function dismissNextEpOverlay(e) {
    if (e) e.stopPropagation();
    const appState = getAppState();
    const aid = appState?.currentAnime?.id || '';
    const ep = Number(appState?.currentEpisode) || 1;
    nextEpState.dismissedKey = `${aid}:${ep}`;
    hideNextEpOverlay();
    if (typeof window.triggerPlayerHud === 'function') {
      window.triggerPlayerHud('Остаёмся на титрах');
    }
  }

  function playNextEpNow(e) {
    if (e) e.stopPropagation();
    const appState = getAppState();
    const curEp = Number(appState?.currentEpisode) || 1;
    const total = typeof window.getCurrentTotalEpisodes === 'function' ? window.getCurrentTotalEpisodes() : curEp;
    if (curEp >= total) {
      hideNextEpOverlay();
      return;
    }
    hideNextEpOverlay();
    if (typeof window.selectEpisode === 'function') {
      window.selectEpisode(curEp + 1, 0);
    }
    if (typeof window.triggerPlayerHud === 'function') {
      window.triggerPlayerHud(`Серия ${curEp + 1}`);
    }
  }

  function startNextEpCountdown(initialSec) {
    const appState = getAppState();
    const autoOn = appState?.siteSettings?.autoNextEp !== false;
    const bar = document.getElementById('nextEpCountdownBar');
    const lbl = document.getElementById('nextEpWatchNowLabel');
    if (!autoOn) {
      stopNextEpCountdown();
      if (bar) bar.style.transform = 'scaleX(0)';
      if (lbl) lbl.textContent = 'Смотреть сейчас';
      return;
    }
    if (nextEpState.countdownActive) return;

    const totalMs = Math.max(4000, Math.min(12000, Math.round(initialSec * 1000)));
    nextEpState.countdownTotalMs = totalMs;
    nextEpState.countdownRemainingMs = totalMs;
    nextEpState.countdownActive = true;
    nextEpState.lastTickTs = performance.now();

    const step = (now) => {
      if (!nextEpState.countdownActive || !nextEpState.visible) return;
      const curState = getAppState();
      const isExt = typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource();
      const video = document.getElementById('animeVideoElement');
      const paused = isExt ? Boolean(curState?.kodikPaused) : Boolean(!video || video.paused);

      const dt = Math.min(250, Math.max(0, now - nextEpState.lastTickTs));
      nextEpState.lastTickTs = now;

      if (!paused) {
        nextEpState.countdownRemainingMs = Math.max(0, nextEpState.countdownRemainingMs - dt);
      }

      const ratio = 1 - (nextEpState.countdownRemainingMs / Math.max(1, nextEpState.countdownTotalMs));
      const secLeft = Math.max(1, Math.ceil(nextEpState.countdownRemainingMs / 1000));
      if (bar) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio)).toFixed(4)})`;
      if (lbl) lbl.textContent = paused ? 'Смотреть сейчас' : `Следующая через ${secLeft}с`;

      if (nextEpState.countdownRemainingMs <= 0) {
        playNextEpNow();
        return;
      }
      nextEpState.rafId = requestAnimationFrame(step);
    };
    nextEpState.rafId = requestAnimationFrame(step);
  }

  function showNextEpOverlay(nextEpNum, remainingSec) {
    const card = document.getElementById('nextEpCinemaCard');
    if (!card) return;
    const appState = getAppState();
    const aid = appState?.currentAnime?.id || '';
    if (nextEpState.renderedAnimeId !== aid || nextEpState.renderedTargetEp !== nextEpNum) {
      const meta = getNextEpisodeMeta(nextEpNum);
      const img = document.getElementById('nextEpThumbImg');
      const badge = document.getElementById('nextEpNumberBadge');
      const durEl = document.getElementById('nextEpDurationBadge');
      const titleEl = document.getElementById('nextEpTitleText');
      const subEl = document.getElementById('nextEpAnimeSubtitle');

      if (img) {
        img.src = meta.thumbUrl || getPosterFallback();
        img.onerror = () => {
          img.src = appState?.currentAnime?.poster || getPosterFallback();
        };
      }
      if (badge) badge.textContent = `СЛЕДУЮЩАЯ · ЭП. ${meta.epNum}`;
      if (durEl) {
        durEl.textContent = meta.durationStr;
        durEl.classList.toggle('hidden', !meta.durationStr);
      }
      if (titleEl) titleEl.textContent = meta.title;
      if (subEl) subEl.textContent = meta.animeTitle;

      nextEpState.renderedAnimeId = aid;
      nextEpState.renderedTargetEp = nextEpNum;
    }

    if (!nextEpState.visible) {
      nextEpState.visible = true;
      card.classList.remove('next-ep-hidden');
      const countdownSec = Math.min(10, Math.max(5, Math.floor(remainingSec || 10)));
      startNextEpCountdown(countdownSec);
    }
  }

  function tickNextEpOverlay(curTime, duration, paused) {
    const appState = getAppState();
    const anime = appState?.currentAnime;
    if (!anime || !document.body.classList.contains('player-open')) {
      if (nextEpState.visible) hideNextEpOverlay();
      return false;
    }
    const curEp = Number(appState?.currentEpisode) || 1;
    const total = typeof window.getCurrentTotalEpisodes === 'function' ? window.getCurrentTotalEpisodes() : curEp;
    if (curEp >= total || !duration || duration < 90) {
      if (nextEpState.visible) hideNextEpOverlay();
      return false;
    }

    const epKey = `${anime.id}:${curEp}`;
    if (nextEpState.dismissedKey === epKey) {
      if (nextEpState.visible) hideNextEpOverlay();
      return false;
    }

    const op = appState?.activeEpisodeSkipData?.op;
    const inOp = Boolean(op && curTime >= op.start && curTime < op.stop);
    if (inOp || curTime < duration * 0.68) {
      if (nextEpState.visible) hideNextEpOverlay();
      return false;
    }

    const ed = appState?.activeEpisodeSkipData?.ed;
    const rem = duration - curTime;
    // Only trust an ending timestamp if it truly sits in the final third of the episode (never on an opening or mid-episode!)
    const validEnding = Boolean(
      ed && ed.exact &&
      ed.start >= duration * 0.65 &&
      (duration - ed.start) <= 240
    );
    const inExactEd = Boolean(validEnding && curTime >= ed.start && curTime < Math.max(ed.stop, duration - 0.5) && rem <= 240);
    const inFinalTail = rem > 0.5 && rem <= 18 && curTime >= Math.max(60, duration * 0.75);

    if (inExactEd || inFinalTail) {
      showNextEpOverlay(curEp + 1, Math.min(rem, 10));
      return true;
    }

    if (nextEpState.visible) {
      hideNextEpOverlay();
    }
    return false;
  }

  // =======================================================================
  // 2. LIVE TIMELINE HOVER THUMBNAIL PREVIEW (LAZY 480p HLS EXTRACTOR)
  // =======================================================================
  const previewState = {
    video: null,
    hls: null,
    srcUrl: '',
    started: false,
    ready: false,
    seeking: false,
    pendingSec: null,
    lastSeekTs: 0,
    debounceTimer: null,
    cache: new Map(), // bucketSec (every 3s) -> ImageBitmap or HTMLCanvasElement
    lastDrawnBucket: -1,
    corsBlocked: false
  };

  function ensurePreviewVideoEl() {
    if (previewState.video) return previewState.video;
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.crossOrigin = 'anonymous';
    v.preload = 'none';
    // Keep inside visible viewport at 0.001 opacity so Chrome never throttles hardware frame decoding!
    v.style.cssText = 'position:absolute;left:0;top:0;width:160px;height:90px;opacity:0.001;pointer-events:none;z-index:0;';
    const host = document.getElementById('playerVideoContainer') || document.body;
    host.appendChild(v);

    v.addEventListener('seeked', () => {
      previewState.seeking = false;
      capturePreviewFrame(v);
      // If user moved cursor while we were seeking, jump to latest target immediately
      if (previewState.pendingSec !== null) {
        const nextSec = previewState.pendingSec;
        previewState.pendingSec = null;
        performPreviewSeek(nextSec);
      }
    });

    v.addEventListener('loadedmetadata', () => {
      previewState.ready = true;
      if (previewState.pendingSec !== null) {
        const nextSec = previewState.pendingSec;
        previewState.pendingSec = null;
        performPreviewSeek(nextSec);
      }
    });

    previewState.video = v;
    return v;
  }

  function destroyTimelinePreview() {
    clearTimeout(previewState.debounceTimer);
    previewState.debounceTimer = null;
    if (previewState.hls) {
      try { previewState.hls.destroy(); } catch (e) {}
      previewState.hls = null;
    }
    if (previewState.video) {
      try {
        previewState.video.pause();
        previewState.video.removeAttribute('src');
        previewState.video.load();
      } catch (e) {}
    }
    previewState.srcUrl = '';
    previewState.started = false;
    previewState.ready = false;
    previewState.seeking = false;
    previewState.pendingSec = null;
    previewState.lastDrawnBucket = -1;
    previewState.corsBlocked = false;
    previewState.cache.clear();
  }

  function bindTimelinePreviewSource(epObj, fallbackUrl) {
    destroyTimelinePreview();
    // Pick lightest 480p stream for instant low-bandwidth thumbnail extraction!
    const url = epObj?.hls_480 || epObj?.hls_720 || fallbackUrl || '';
    previewState.srcUrl = url;
  }

  function startPreviewHlsIfNeeded(initialSec) {
    if (previewState.started || !previewState.srcUrl || previewState.corsBlocked) return;
    previewState.started = true;
    const v = ensurePreviewVideoEl();
    const url = previewState.srcUrl;

    if (window.Hls && window.Hls.isSupported() && url.includes('.m3u8')) {
      const hls = new window.Hls({
        autoStartLoad: true,
        startPosition: Math.max(0, initialSec || 0),
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 2,
        maxMaxBufferLength: 4,
        maxBufferSize: 4 * 1000 * 1000,
        backBufferLength: 2
      });
      previewState.hls = hls;
      hls.loadSource(url);
      hls.attachMedia(v);
      hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        previewState.ready = true;
        if (previewState.pendingSec !== null) {
          const next = previewState.pendingSec;
          previewState.pendingSec = null;
          performPreviewSeek(next);
        }
      });
      hls.on(window.Hls.Events.ERROR, (_, data) => {
        if (data?.fatal) {
          try { hls.destroy(); } catch (e) {}
          previewState.hls = null;
        }
      });
    } else if (v.canPlayType('application/vnd.apple.mpegurl')) {
      v.src = url;
      v.load();
    }
  }

  function drawCanvasToPreview(sourceCanvasOrImg) {
    const out = document.getElementById('timelinePreviewCanvas');
    const loader = document.getElementById('timelinePreviewLoader');
    if (!out) return;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    try {
      ctx.drawImage(sourceCanvasOrImg, 0, 0, out.width, out.height);
      if (loader) loader.classList.add('hidden');
    } catch (e) {}
  }

  function capturePreviewFrame(v) {
    if (!v || v.readyState < 2 || !v.videoWidth || !v.videoHeight) return;
    const bucket = Math.round((v.currentTime || 0) / 3) * 3;
    try {
      const snap = document.createElement('canvas');
      snap.width = 160;
      snap.height = 90;
      const sctx = snap.getContext('2d');
      sctx.drawImage(v, 0, 0, 160, 90);
      // Verify CORS read access once
      if (previewState.cache.size === 0) {
        sctx.getImageData(0, 0, 1, 1);
      }
      if (previewState.cache.size >= 90) {
        const firstKey = previewState.cache.keys().next().value;
        previewState.cache.delete(firstKey);
      }
      previewState.cache.set(bucket, snap);
      previewState.lastDrawnBucket = bucket;
      drawCanvasToPreview(snap);
    } catch (err) {
      previewState.corsBlocked = true;
      const box = document.getElementById('timelinePreviewMediaWrap');
      if (box) box.classList.add('hidden');
    }
  }

  function performPreviewSeek(targetSec) {
    const v = previewState.video;
    if (!v || previewState.corsBlocked) return;
    if (!previewState.ready || !Number.isFinite(v.duration) || v.duration <= 0) {
      previewState.pendingSec = targetSec;
      return;
    }
    const clamped = Math.max(0.2, Math.min(Math.max(0.2, v.duration - 0.3), targetSec));
    if (previewState.seeking) {
      previewState.pendingSec = clamped;
      return;
    }
    previewState.seeking = true;
    previewState.lastSeekTs = performance.now();
    try {
      if (typeof v.fastSeek === 'function') v.fastSeek(clamped);
      else v.currentTime = clamped;
    } catch (e) {
      previewState.seeking = false;
    }
  }

  function findNearestCachedBucket(bucket, maxDistSec = 15) {
    let best = null;
    let bestDist = maxDistSec + 1;
    previewState.cache.forEach((canvas, key) => {
      const d = Math.abs(key - bucket);
      if (d < bestDist) {
        bestDist = d;
        best = { key, canvas };
      }
    });
    return best;
  }

  function requestTimelinePreviewAt(targetSec, ratio, chapterLabel = '') {
    const wrap = document.getElementById('timelinePreviewMediaWrap');
    const loader = document.getElementById('timelinePreviewLoader');
    const timeEl = document.getElementById('timelinePreviewTime');
    const chapEl = document.getElementById('timelinePreviewChapter');
    const deltaEl = document.getElementById('timelinePreviewDelta');
    const tip = document.getElementById('timelineHoverTooltip');
    const track = document.getElementById('videoTimelineTrack');
    const mainVideo = document.getElementById('animeVideoElement');

    if (timeEl && typeof window.formatClockTime === 'function') {
      timeEl.textContent = window.formatClockTime(targetSec);
    }
    if (chapEl) {
      if (chapterLabel) {
        chapEl.textContent = chapterLabel;
        chapEl.className = chapterLabel === 'Опенинг'
          ? 'absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-amber-400/90 text-black text-[9px] font-extrabold uppercase tracking-wider shadow'
          : 'absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-sky-400/90 text-black text-[9px] font-extrabold uppercase tracking-wider shadow';
      } else {
        chapEl.className = 'hidden';
      }
    }
    if (deltaEl && mainVideo && typeof window.formatClockTime === 'function') {
      const diff = Math.round(targetSec - (mainVideo.currentTime || 0));
      if (Math.abs(diff) >= 2) {
        deltaEl.textContent = `${diff > 0 ? '+' : '-'}${window.formatClockTime(Math.abs(diff))}`;
        deltaEl.classList.remove('hidden');
      } else {
        deltaEl.classList.add('hidden');
      }
    }

    // Clamp tooltip horizontally inside the timeline track so 160px card never overflows!
    if (tip && track) {
      const tw = track.clientWidth || 600;
      const halfCard = 86; // ~172px card half width
      const minPct = Math.min(48, (halfCard / tw) * 100);
      const maxPct = Math.max(52, 100 - minPct);
      const clampedPct = Math.max(minPct, Math.min(maxPct, ratio * 100));
      tip.style.left = `${clampedPct.toFixed(2)}%`;
    }

    const canLivePreview = Boolean(previewState.srcUrl && !previewState.corsBlocked && (!window.isNativeVideoVoiceSource || window.isNativeVideoVoiceSource()));
    if (wrap) wrap.classList.toggle('hidden', !canLivePreview);
    if (!canLivePreview) return;

    const bucket = Math.round(targetSec / 3) * 3;
    const exact = previewState.cache.get(bucket);
    if (exact) {
      if (previewState.lastDrawnBucket !== bucket) {
        previewState.lastDrawnBucket = bucket;
        drawCanvasToPreview(exact);
      }
      if (loader) loader.classList.add('hidden');
      return;
    }

    // Show nearest cached frame immediately (or current main video frame if close) while seeking
    const near = findNearestCachedBucket(bucket, 18);
    if (near) {
      drawCanvasToPreview(near.canvas);
    } else if (mainVideo && mainVideo.readyState >= 2 && Math.abs((mainVideo.currentTime || 0) - targetSec) < 8) {
      drawCanvasToPreview(mainVideo);
    }
    if (loader) loader.classList.remove('hidden');

    startPreviewHlsIfNeeded(bucket);

    // Throttle seeks cleanly so sweeping cursor fast across timeline never clogs HLS
    const now = performance.now();
    clearTimeout(previewState.debounceTimer);
    if (now - previewState.lastSeekTs > 150 && !previewState.seeking) {
      performPreviewSeek(bucket);
    } else {
      previewState.debounceTimer = setTimeout(() => performPreviewSeek(bucket), 120);
    }
  }

  // =======================================================================
  // 3. PRECISION FRAME-BY-FRAME STEPPING (, / . and Shift for ±5 frames)
  // =======================================================================
  const frameStepState = {
    fps: 23.976,
    lastMediaTime: -1,
    samples: [],
    rvfcBound: false
  };

  function bindAdaptiveFpsTracker() {
    const video = document.getElementById('animeVideoElement');
    if (!video || frameStepState.rvfcBound || typeof video.requestVideoFrameCallback !== 'function') return;
    frameStepState.rvfcBound = true;

    const track = (_, meta) => {
      if (video && !video.paused && meta && typeof meta.mediaTime === 'number') {
        if (frameStepState.lastMediaTime >= 0) {
          const dt = meta.mediaTime - frameStepState.lastMediaTime;
          if (dt > 0.012 && dt < 0.06) {
            frameStepState.samples.push(1 / dt);
            if (frameStepState.samples.length > 24) frameStepState.samples.shift();
            if (frameStepState.samples.length >= 6) {
              const sorted = [...frameStepState.samples].sort((a, b) => a - b);
              const med = sorted[Math.floor(sorted.length / 2)];
              // Snap to standard broadcast/anime rates for exact frame alignment
              if (Math.abs(med - 23.976) < 0.8) frameStepState.fps = 23.976;
              else if (Math.abs(med - 25) < 0.8) frameStepState.fps = 25;
              else if (Math.abs(med - 29.97) < 0.9) frameStepState.fps = 29.97;
              else if (Math.abs(med - 60) < 2.0) frameStepState.fps = 60;
              else frameStepState.fps = Math.round(med * 100) / 100;
            }
          }
        }
        frameStepState.lastMediaTime = meta.mediaTime;
      } else {
        frameStepState.lastMediaTime = -1;
      }
      if (frameStepState.rvfcBound) {
        video.requestVideoFrameCallback(track);
      }
    };
    video.requestVideoFrameCallback(track);
  }

  function formatFrameTimecode(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const wholeS = Math.floor(s % 60);
    const ms = Math.floor((s - Math.floor(s)) * 1000);
    return `${String(m).padStart(2, '0')}:${String(wholeS).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
  }

  function stepVideoFrame(frameDelta = 1) {
    const video = document.getElementById('animeVideoElement');
    if (!video || (typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource())) {
      if (typeof window.showToast === 'function') {
        window.showToast('Покадровая перемотка доступна на потоке AniLibria HLS');
      }
      return;
    }
    if (!Number.isFinite(video.duration) || video.duration <= 0) return;

    bindAdaptiveFpsTracker();
    if (!video.paused) {
      video.pause();
    }

    const frameDur = 1 / (frameStepState.fps || 23.976);
    const target = Math.max(0, Math.min(video.duration - 0.001, (video.currentTime || 0) + frameDelta * frameDur));
    video.currentTime = target;

    if (typeof window.syncCustomHudProgress === 'function') window.syncCustomHudProgress();
    if (typeof window.revealCustomHudControls === 'function') window.revealCustomHudControls();

    const sign = frameDelta > 0 ? '+' : '';
    const fpsLbl = frameStepState.fps === 23.976 ? '24fps' : `${Math.round(frameStepState.fps)}fps`;
    if (typeof window.triggerPlayerHud === 'function') {
      window.triggerPlayerHud(`Кадр ${sign}${frameDelta} · ${formatFrameTimecode(target)} (${fpsLbl})`);
    }
  }

  // Expose clean global API
  window.KitsuneNextEpOverlay = {
    tick: tickNextEpOverlay,
    hide: hideNextEpOverlay,
    reset: resetNextEpOverlay,
    dismiss: dismissNextEpOverlay,
    playNow: playNextEpNow,
    isVisible: () => nextEpState.visible
  };

  window.KitsuneTimelinePreview = {
    bindSource: bindTimelinePreviewSource,
    requestAt: requestTimelinePreviewAt,
    destroy: destroyTimelinePreview
  };

  window.KitsuneFrameStepper = {
    step: stepVideoFrame,
    bind: bindAdaptiveFpsTracker,
    getFps: () => frameStepState.fps
  };

  window.playNextEpFromOverlay = playNextEpNow;
  window.dismissNextEpOverlay = dismissNextEpOverlay;
  window.stepVideoFrame = stepVideoFrame;

  // =======================================================================
  // 4. MEDIA SESSION API (Windows / Headphones / Lock-Screen Hardware Controls)
  // =======================================================================
  let mediaSessionHandlersBound = false;

  function bindMediaSessionHandlers() {
    if (mediaSessionHandlersBound || !('mediaSession' in navigator)) return;
    mediaSessionHandlersBound = true;
    const ms = navigator.mediaSession;
    const safeSet = (action, fn) => {
      try { ms.setActionHandler(action, fn); } catch (e) {}
    };

    safeSet('play', () => {
      if (typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource()) {
        if (typeof window.sendKodikCommand === 'function') window.sendKodikCommand('play');
      } else {
        document.getElementById('animeVideoElement')?.play().catch(() => {});
      }
    });
    safeSet('pause', () => {
      if (typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource()) {
        if (typeof window.sendKodikCommand === 'function') window.sendKodikCommand('pause');
      } else {
        document.getElementById('animeVideoElement')?.pause();
      }
    });
    safeSet('previoustrack', () => {
      if (typeof window.stepEpisode === 'function') window.stepEpisode(-1);
    });
    safeSet('nexttrack', () => {
      if (typeof window.stepEpisode === 'function') window.stepEpisode(1);
    });
    safeSet('seekbackward', (details) => {
      const offset = Math.abs(Number(details?.seekOffset) || 10);
      if (typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource()) {
        if (typeof window.seekKodikBy === 'function') window.seekKodikBy(-offset);
      } else if (typeof window.seekCustomVideoBy === 'function') {
        window.seekCustomVideoBy(-offset);
      }
    });
    safeSet('seekforward', (details) => {
      const offset = Math.abs(Number(details?.seekOffset) || 10);
      if (typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource()) {
        if (typeof window.seekKodikBy === 'function') window.seekKodikBy(offset);
      } else if (typeof window.seekCustomVideoBy === 'function') {
        window.seekCustomVideoBy(offset);
      }
    });
    safeSet('seekto', (details) => {
      if (!details || !Number.isFinite(details.seekTime)) return;
      if (typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource()) {
        if (typeof window.seekKodikTo === 'function') window.seekKodikTo(details.seekTime, false);
      } else {
        const v = document.getElementById('animeVideoElement');
        if (v && Number.isFinite(v.duration)) {
          v.currentTime = Math.max(0, Math.min(v.duration, details.seekTime));
          syncMediaSessionPosition();
        }
      }
    });
  }

  function syncMediaSessionMetadata() {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    const appState = getAppState();
    const anime = appState?.currentAnime;
    if (!anime) return;

    bindMediaSessionHandlers();
    const ep = Number(appState.currentEpisode) || 1;
    const titleBase = typeof window.getAnimeDisplayTitle === 'function'
      ? window.getAnimeDisplayTitle(anime)
      : (anime.title || 'KITSUNE // ANIME');
    const activeExt = typeof window.getActiveExternalDub === 'function' ? window.getActiveExternalDub() : null;
    const studio = activeExt ? activeExt.label : 'AniLibria HLS';
    const poster = anime.posterFull || anime.poster || '';

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${titleBase} · Серия ${ep}`,
        artist: studio,
        album: 'KITSUNE // ANIME',
        artwork: poster ? [
          { src: poster, sizes: '256x384', type: 'image/webp' },
          { src: poster, sizes: '512x768', type: 'image/jpeg' }
        ] : []
      });
    } catch (e) {}
    syncMediaSessionPosition();
  }

  function syncMediaSessionPosition() {
    if (!('mediaSession' in navigator)) return;
    const appState = getAppState();
    const isExt = typeof window.isNativeVideoVoiceSource === 'function' && !window.isNativeVideoVoiceSource();
    const video = document.getElementById('animeVideoElement');
    const paused = isExt ? Boolean(appState?.kodikPaused) : Boolean(!video || video.paused);
    try {
      navigator.mediaSession.playbackState = paused ? 'paused' : 'playing';
      if (typeof navigator.mediaSession.setPositionState === 'function') {
        const dur = isExt ? Number(appState?.kodikDuration) : Number(video?.duration);
        const pos = isExt ? Number(appState?.kodikCurrentTime) : Number(video?.currentTime);
        const rate = isExt ? (Number(appState?.kodikSpeed) || 1) : (Number(video?.playbackRate) || 1);
        if (Number.isFinite(dur) && dur > 0 && Number.isFinite(pos) && pos >= 0) {
          navigator.mediaSession.setPositionState({
            duration: dur,
            playbackRate: Math.max(0.25, Math.min(4, rate)),
            position: Math.min(dur, pos)
          });
        }
      }
    } catch (e) {}
  }

  function clearMediaSession() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = 'none';
      navigator.mediaSession.metadata = null;
    } catch (e) {}
  }

  function bindMediaSessionVideoEvents() {
    const v = document.getElementById('animeVideoElement');
    if (!v || v._kitsuneMsBound) return;
    v._kitsuneMsBound = true;
    ['play', 'pause', 'seeked', 'ratechange', 'loadedmetadata'].forEach((evt) => {
      v.addEventListener(evt, () => {
        if (document.body.classList.contains('player-open')) {
          syncMediaSessionPosition();
        }
      });
    });
  }

  window.KitsuneMediaSession = {
    sync: syncMediaSessionMetadata,
    syncPosition: syncMediaSessionPosition,
    clear: clearMediaSession
  };

  // =======================================================================
  // 5. AUTOMATIC CLOUD SYNC ACROSS DEVICES (SUPABASE AUTH + POSTGRES RLS)
  // =======================================================================
  const SUPABASE_URL = 'https://skuyxopsmoaeocqxnqoa.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mlA7L_m3if2QB6Vv-fkJcg_d9i4i7zP';
  const CLOUD_SYNC_META_KEY = 'kitsune_cloud_sync_meta_v2';

  const cloudSyncState = {
    client: null,
    session: null,
    user: null,
    pendingConfirmEmail: '',
    lastSyncedAt: 0,
    lastPullTs: 0,
    pushTimer: null,
    dirty: false,
    busy: false,
    applyingCloud: false,
    authFlowInProgress: false,
    authListenerBound: false
  };

  function getSupabaseClient() {
    if (cloudSyncState.client) return cloudSyncState.client;
    if (window.supabase && typeof window.supabase.createClient === 'function') {
      cloudSyncState.client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
      bindSupabaseAuthListener(cloudSyncState.client);
    }
    return cloudSyncState.client;
  }

  function loadCloudSyncMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(CLOUD_SYNC_META_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        cloudSyncState.lastSyncedAt = Number(raw.lastSyncedAt) || 0;
        cloudSyncState.pendingConfirmEmail = String(raw.pendingConfirmEmail || '');
      }
    } catch (e) {}
  }

  function saveCloudSyncMeta() {
    try {
      localStorage.setItem(CLOUD_SYNC_META_KEY, JSON.stringify({
        lastSyncedAt: cloudSyncState.lastSyncedAt,
        pendingConfirmEmail: cloudSyncState.pendingConfirmEmail
      }));
    } catch (e) {}
  }

  function getEmailRedirectUrl() {
    try {
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        return `${window.location.origin}${window.location.pathname}`;
      }
    } catch (e) {}
    return 'https://wot3p.github.io/kitsune-anime/';
  }

  function translateSupabaseAuthError(err) {
    const raw = String(err?.message || err || '').toLowerCase();
    if (raw.includes('invalid login credentials')) {
      return 'Неверный Email или пароль.';
    }
    if (raw.includes('email not confirmed')) {
      return 'Подтверди Email по ссылке из письма (проверь папку «Спам»), а затем попробуй войти снова.';
    }
    if (raw.includes('user already registered') || raw.includes('already been registered')) {
      return 'Этот Email уже зарегистрирован. Переключись на вкладку «Вход» и введи свой пароль.';
    }
    if (raw.includes('password should be at least') || raw.includes('weak password')) {
      return 'Пароль слишком короткий — нужно минимум 6 символов.';
    }
    if (raw.includes('invalid email') || raw.includes('unable to validate email')) {
      return 'Укажи корректный адрес Email.';
    }
    if (raw.includes('rate limit') || raw.includes('too many requests') || raw.includes('for security purposes')) {
      return 'Слишком много попыток подряд — подожди минуту и попробуй снова.';
    }
    if (raw.includes('failed to fetch') || raw.includes('network')) {
      return 'Нет связи с сервером облака. Проверь интернет и попробуй ещё раз.';
    }
    return err?.message || 'Ошибка облачной синхронизации.';
  }

  function formatSyncClock(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  }

  function updateCloudSyncUI(statusMsg = '', isError = false) {
    const appState = getAppState();
    const localUser = appState?.user || null;
    const cloudUser = cloudSyncState.user || null;
    const connected = Boolean(cloudUser && cloudSyncState.session?.access_token);
    const hasLocalOnly = Boolean(!connected && localUser?.email);

    const dot = document.getElementById('cloudSyncStatusDot');
    const badge = document.getElementById('cloudSyncStatusBadge');
    const guestBox = document.getElementById('cloudSyncGuestBox');
    const migrateBox = document.getElementById('cloudSyncMigrateBox');
    const migrateEmailEl = document.getElementById('cloudSyncMigrateEmail');
    const activeBox = document.getElementById('cloudSyncActiveBox');
    const metaEl = document.getElementById('cloudSyncMetaText');
    const resendRow = document.getElementById('cloudSyncResendRow');
    const msgEl = document.getElementById('cloudSyncFeedbackText');
    const outBarText = document.getElementById('loggedOutBarText');

    if (guestBox) guestBox.classList.toggle('hidden', connected || hasLocalOnly);
    if (migrateBox) migrateBox.classList.toggle('hidden', !hasLocalOnly);
    if (migrateEmailEl && hasLocalOnly) migrateEmailEl.textContent = localUser.email;
    if (activeBox) activeBox.classList.toggle('hidden', !connected);
    if (resendRow) resendRow.classList.toggle('hidden', connected || !cloudSyncState.pendingConfirmEmail);

    if (outBarText) {
      outBarText.textContent = connected
        ? `Облачный профиль активен (${cloudUser.email}) — списки и прогресс синхронизируются автоматически`
        : 'Списки, история и настройки привязаны к локальному профилю — привяжи его к облаку ниже';
    }

    if (dot) {
      dot.className = cloudSyncState.busy
        ? 'w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0'
        : (connected
          ? 'w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] shrink-0'
          : (hasLocalOnly
            ? 'w-2 h-2 rounded-full bg-amber-400 shrink-0'
            : 'w-2 h-2 rounded-full bg-zinc-500 shrink-0'));
    }

    if (badge) {
      if (cloudSyncState.busy) {
        badge.textContent = 'Синхронизация...';
        badge.className = 'px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[10px] font-mono font-bold text-amber-200 shrink-0';
      } else if (connected) {
        const clk = formatSyncClock(cloudSyncState.lastSyncedAt);
        badge.textContent = clk ? `Облако · ${clk}` : 'Облако активно';
        badge.className = 'px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono font-bold text-emerald-200 shrink-0';
      } else if (hasLocalOnly) {
        badge.textContent = 'Локальный профиль';
        badge.className = 'px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[10px] font-mono font-bold text-amber-200 shrink-0';
      } else {
        badge.textContent = 'Не подключено';
        badge.className = 'px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-mono font-semibold text-zinc-400 shrink-0';
      }
    }

    if (metaEl && connected) {
      const clk = formatSyncClock(cloudSyncState.lastSyncedAt);
      metaEl.textContent = `Подключён ${cloudUser.email}${clk ? ` · обновлено в ${clk}` : ''} · авто-синхронизация включена`;
    }

    if (msgEl) {
      if (statusMsg) {
        msgEl.textContent = statusMsg;
        msgEl.className = isError ? 'text-[11px] text-rose-300' : 'text-[11px] text-emerald-300/90';
        msgEl.classList.remove('hidden');
      } else {
        msgEl.classList.add('hidden');
      }
    }
  }

  function buildCloudSafePayload() {
    if (typeof window.buildFullKitsuneBackupPayload !== 'function') return null;
    // IMPORTANT: pass compactForClipboard = false so full-res 256x256 customAvatar is NEVER stripped!
    const payload = window.buildFullKitsuneBackupPayload(false);
    if (!payload || typeof payload !== 'object') return null;
    // Never upload local SHA-256 password database to cloud
    delete payload.accountsDb;
    payload.syncedAt = Date.now();
    // Guard against exceeding the 2 MB JSONB safety constraint
    try {
      const rawLen = JSON.stringify(payload).length;
      if (rawLen > 1600000 && payload.customAvatar) {
        if (typeof window.getCompactAvatarForP2p === 'function') {
          payload.customAvatar = window.getCompactAvatarForP2p() || '';
        } else {
          payload.customAvatar = '';
        }
      }
    } catch (e) {}
    return payload;
  }

  // Non-destructive, zero-reset smart merge between incoming payload (cloud or pre-auth guest snapshot) and current local state
  function mergeCloudPayloadWithLocal(cloud) {
    const appState = getAppState();
    if (!appState || !cloud || typeof cloud !== 'object') return;
    const local = typeof window.buildFullKitsuneBackupPayload === 'function'
      ? window.buildFullKitsuneBackupPayload(false)
      : {};

    const merged = Object.assign({}, local);

    // 1. Preserve current active user identity & merge best available avatar (NEVER wipe a real avatar with "")
    const localAvatar = (local.customAvatar || local.user?.avatar || '').trim();
    const cloudAvatar = (cloud.customAvatar || cloud.user?.avatar || '').trim();
    const cloudTs = Number(cloud.syncedAt) || Date.parse(cloud.exportedAt || '') || 0;
    const cloudIsNewer = cloudTs > cloudSyncState.lastSyncedAt;
    const resolvedAvatar = (cloudAvatar && (!localAvatar || cloudIsNewer)) ? cloudAvatar : (localAvatar || cloudAvatar);

    if (local.user) {
      merged.user = Object.assign({}, local.user, resolvedAvatar ? { avatar: resolvedAvatar } : {});
    } else if (cloud.user) {
      merged.user = Object.assign({}, cloud.user, resolvedAvatar ? { avatar: resolvedAvatar } : {});
    }
    merged.customAvatar = resolvedAvatar;
    merged.accountsDb = Object.assign({}, local.accountsDb || {});
    if (merged.user?.email && resolvedAvatar) {
      const em = merged.user.email.toLowerCase();
      if (merged.accountsDb[em]) {
        merged.accountsDb[em] = Object.assign({}, merged.accountsDb[em], { avatar: resolvedAvatar });
      }
    }

    // 2. Watch History: keep whichever record has the newer updatedAt per anime
    const mergedHist = Object.assign({}, local.watchHistory || {});
    Object.entries(cloud.watchHistory || {}).forEach(([aid, rec]) => {
      if (!rec) return;
      const cur = mergedHist[aid];
      if (!cur || (Number(rec.updatedAt) || 0) >= (Number(cur.updatedAt) || 0)) {
        mergedHist[aid] = rec;
      }
    });
    merged.watchHistory = mergedHist;

    // 3. Watched episodes: union both sets per anime so progress is never lost
    const mergedEps = Object.assign({}, local.watchedEpisodes || {});
    Object.entries(cloud.watchedEpisodes || {}).forEach(([aid, arr]) => {
      if (!Array.isArray(arr)) return;
      const curArr = Array.isArray(mergedEps[aid]) ? mergedEps[aid] : [];
      mergedEps[aid] = Array.from(new Set([...curArr, ...arr])).sort((a, b) => a - b);
    });
    merged.watchedEpisodes = mergedEps;

    // 4. MyList, Favorites, DubMemory, Notes: merge by newer timestamp / union
    const mergeByTime = (locObj, cldObj) => {
      const out = Object.assign({}, locObj || {});
      Object.entries(cldObj || {}).forEach(([k, v]) => {
        if (!v) return;
        const cur = out[k];
        const ct = Number(v.addedAt || v.savedAt || v.updatedAt || 0);
        const lt = Number(cur?.addedAt || cur?.savedAt || cur?.updatedAt || 0);
        if (!cur || ct >= lt) out[k] = v;
      });
      return out;
    };
    merged.myList = mergeByTime(local.myList, cloud.myList);
    merged.favorites = mergeByTime(local.favorites, cloud.favorites);
    merged.animeDubMemory = mergeByTime(local.animeDubMemory, cloud.animeDubMemory);
    merged.collectionNotes = Object.assign({}, local.collectionNotes || {}, cloud.collectionNotes || {});

    // 5. Moment Bookmarks & Episode Comments: deduplicate by id
    const mergeListById = (locMap, cldMap, limit) => {
      const out = Object.assign({}, locMap || {});
      Object.entries(cldMap || {}).forEach(([aid, list]) => {
        if (!Array.isArray(list)) return;
        const seen = new Map();
        [...(Array.isArray(out[aid]) ? out[aid] : []), ...list].forEach(item => {
          if (item && item.id && !seen.has(item.id)) seen.set(item.id, item);
        });
        out[aid] = Array.from(seen.values())
          .sort((a, b) => (Number(b.createdAt || b.ts || 0) - Number(a.createdAt || a.ts || 0)))
          .slice(0, limit);
      });
      return out;
    };
    merged.momentBookmarks = mergeListById(local.momentBookmarks, cloud.momentBookmarks, 24);
    merged.episodeComments = mergeListById(local.episodeComments, cloud.episodeComments, 60);

    // 6. Tier List: NON-DESTRUCTIVE union per tier (never wipe local tier list with empty cloud tiers!)
    const mergedTier = { S: [], A: [], B: [], C: [] };
    ['S', 'A', 'B', 'C'].forEach(rank => {
      const seen = new Map();
      [...(local.tierList?.[rank] || []), ...(cloud.tierList?.[rank] || [])].forEach(item => {
        if (item && item.id && !seen.has(item.id)) seen.set(item.id, item);
      });
      mergedTier[rank] = Array.from(seen.values());
    });
    merged.tierList = mergedTier;

    // 7. Showcase: union up to 3 items (never wipe local showcase with empty cloud array!)
    const showcaseSeen = new Map();
    const primaryShowcase = cloudIsNewer ? [...(cloud.collectionShowcase || []), ...(local.collectionShowcase || [])] : [...(local.collectionShowcase || []), ...(cloud.collectionShowcase || [])];
    primaryShowcase.forEach(item => {
      const key = typeof item === 'object' ? item?.id : item;
      if (key && !showcaseSeen.has(key)) showcaseSeen.set(key, item);
    });
    merged.collectionShowcase = Array.from(showcaseSeen.values()).slice(0, 3);

    // 8. Friends: union by nickname/id
    if (Array.isArray(cloud.friendsList) && cloud.friendsList.length) {
      const fmap = new Map();
      [...(local.friendsList || []), ...cloud.friendsList].forEach(f => {
        if (f && (f.nick || f.id)) fmap.set(String(f.nick || f.id).toLowerCase(), f);
      });
      merged.friendsList = Array.from(fmap.values());
    }

    // 9. Site Settings: never reset customized local theme/avatarFrame with empty defaults from a fresh cloud row
    if (cloud.siteSettings && typeof cloud.siteSettings === 'object') {
      const locS = local.siteSettings || {};
      const cldS = cloud.siteSettings || {};
      if (cloudIsNewer) {
        const nextS = Object.assign({}, locS, cldS);
        if (!cldS.avatarFrame && locS.avatarFrame) nextS.avatarFrame = locS.avatarFrame;
        if ((!cldS.seasonTheme || cldS.seasonTheme === 'default') && locS.seasonTheme && locS.seasonTheme !== 'default') {
          nextS.seasonTheme = locS.seasonTheme;
        }
        merged.siteSettings = nextS;
      } else {
        merged.siteSettings = Object.assign({}, cldS, locS);
      }
    }

    if (cloud.socialNick && !local.socialNick) merged.socialNick = cloud.socialNick;

    cloudSyncState.applyingCloud = true;
    try {
      if (typeof window.applyFullKitsuneBackupPayload === 'function') {
        window.applyFullKitsuneBackupPayload(merged, '');
      }
    } finally {
      cloudSyncState.applyingCloud = false;
    }
  }

  async function pushToCloud(silent = true, keepalive = false) {
    const sb = getSupabaseClient();
    const user = cloudSyncState.user;
    const accessToken = cloudSyncState.session?.access_token;
    if (!sb || !user?.id || !accessToken || cloudSyncState.applyingCloud) return false;

    const payload = buildCloudSafePayload();
    if (!payload) return false;

    const appState = getAppState();
    const nickname = String(appState?.user?.name || user.user_metadata?.nickname || user.email?.split('@')[0] || 'Kitsune');
    const row = {
      user_id: user.id,
      nickname,
      payload,
      synced_at: payload.syncedAt,
      updated_at: new Date().toISOString()
    };

    if (keepalive) {
      try {
        fetch(`${SUPABASE_URL}/rest/v1/kitsune_profiles?on_conflict=user_id`, {
          method: 'POST',
          keepalive: true,
          headers: {
            'apikey': SUPABASE_PUBLISHABLE_KEY,
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
            'Prefer': 'resolution=merge-duplicates,return=minimal'
          },
          body: JSON.stringify(row)
        }).catch(() => {});
      } catch (e) {}
      return true;
    }

    cloudSyncState.busy = true;
    cloudSyncState.dirty = false;
    updateCloudSyncUI();
    try {
      const { error } = await sb
        .from('kitsune_profiles')
        .upsert(row, { onConflict: 'user_id' });
      if (error) throw error;
      cloudSyncState.lastSyncedAt = payload.syncedAt;
      saveCloudSyncMeta();
      cloudSyncState.busy = false;
      updateCloudSyncUI(silent ? '' : 'Профиль сохранён в облако ✓');
      return true;
    } catch (err) {
      cloudSyncState.busy = false;
      updateCloudSyncUI(silent ? '' : `Ошибка отправки: ${translateSupabaseAuthError(err)}`, true);
      return false;
    }
  }

  async function pullFromCloud(silent = true, forceMerge = false) {
    const sb = getSupabaseClient();
    const user = cloudSyncState.user;
    if (!sb || !user?.id) return false;

    cloudSyncState.busy = true;
    updateCloudSyncUI();
    try {
      const { data, error } = await sb
        .from('kitsune_profiles')
        .select('nickname, payload, synced_at')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      cloudSyncState.lastPullTs = Date.now();

      if (data && data.payload && typeof data.payload === 'object' && Object.keys(data.payload).length > 0) {
        const remoteTs = Number(data.synced_at || data.payload.syncedAt) || 0;
        if (forceMerge || !silent || remoteTs > cloudSyncState.lastSyncedAt) {
          mergeCloudPayloadWithLocal(data.payload);
          cloudSyncState.lastSyncedAt = Math.max(cloudSyncState.lastSyncedAt, remoteTs, Date.now());
          saveCloudSyncMeta();
          if (!silent && typeof window.showToast === 'function') {
            window.showToast('Облачная синхронизация выполнена ✓');
          }
        }
        cloudSyncState.busy = false;
        updateCloudSyncUI(silent ? '' : 'Синхронизировано с облаком ✓');
        return true;
      }

      // First login for a brand-new cloud user: upload existing local profile immediately!
      cloudSyncState.busy = false;
      await pushToCloud(silent);
      return true;
    } catch (err) {
      cloudSyncState.busy = false;
      updateCloudSyncUI(silent ? '' : `Ошибка загрузки: ${translateSupabaseAuthError(err)}`, true);
      return false;
    }
  }

  function ensureLocalUserSyncedFromSession(session) {
    const appState = getAppState();
    const u = session?.user;
    if (!appState || !u?.email) return;
    const email = u.email.toLowerCase();
    const nick = String(u.user_metadata?.nickname || appState.accountsDb?.[email]?.name || email.split('@')[0]);
    if (!appState.user || appState.user.email !== email) {
      const wasGuest = !appState.user?.email;
      const guestSnapshot = (wasGuest && typeof window.buildFullKitsuneBackupPayload === 'function')
        ? window.buildFullKitsuneBackupPayload(false)
        : null;
      const savedAv = appState.accountsDb?.[email]?.avatar
        || localStorage.getItem(`kitsune_acc_${email}_avatar`)
        || guestSnapshot?.customAvatar
        || appState.customAvatar
        || '';

      appState.user = { name: nick, email, avatar: savedAv };
      localStorage.setItem('kitsune_user', JSON.stringify(appState.user));
      appState.accountsDb[email] = Object.assign({}, appState.accountsDb[email] || {}, {
        name: nick,
        email,
        passHash: appState.accountsDb[email]?.passHash || 'cloud:supabase',
        avatar: savedAv,
        createdAt: appState.accountsDb[email]?.createdAt || Date.now()
      });
      localStorage.setItem('kitsune_accounts_db', JSON.stringify(appState.accountsDb));
      if (typeof window.loadUserScopedData === 'function') window.loadUserScopedData();
      // Never drop guest lists, history, avatar or settings when activating cloud session!
      if (guestSnapshot) {
        mergeCloudPayloadWithLocal(guestSnapshot);
      }
      if (typeof window.syncProfileUI === 'function') window.syncProfileUI();
    }
  }

  function bindSupabaseAuthListener(sb) {
    if (!sb || cloudSyncState.authListenerBound) return;
    cloudSyncState.authListenerBound = true;
    sb.auth.onAuthStateChange((event, session) => {
      cloudSyncState.session = session || null;
      cloudSyncState.user = session?.user || null;

      if (session?.user) {
        cloudSyncState.pendingConfirmEmail = '';
        saveCloudSyncMeta();
        if (!cloudSyncState.authFlowInProgress) {
          ensureLocalUserSyncedFromSession(session);
          if (event === 'SIGNED_IN') {
            // Clean auth hash/query after email confirmation redirect
            if (window.location.hash && window.location.hash.includes('access_token=')) {
              try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
            }
            setTimeout(() => {
              pullFromCloud(true, true).then(() => pushToCloud(true));
            }, 250);
          }
        }
      }
      updateCloudSyncUI();
    });
  }

  async function cloudRegister(email, password, nickname) {
    const sb = getSupabaseClient();
    if (!sb) return { offline: true };
    cloudSyncState.authFlowInProgress = true;
    try {
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: {
          data: { nickname: nickname || email.split('@')[0] },
          emailRedirectTo: getEmailRedirectUrl()
        }
      });
      if (error) {
        return { error: translateSupabaseAuthError(error), shortError: 'Ошибка регистрации' };
      }
      if (data?.session) {
        cloudSyncState.session = data.session;
        cloudSyncState.user = data.user || data.session.user;
        cloudSyncState.pendingConfirmEmail = '';
        saveCloudSyncMeta();
        updateCloudSyncUI('Облачный аккаунт создан и подключён ✓');
        return { connected: true, user: cloudSyncState.user };
      }
      // Supabase returns empty identities array if email is already registered with email confirmation enabled
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          error: 'Этот Email уже зарегистрирован. Переключись на вкладку «Вход» и введи свой пароль.',
          shortError: 'Email уже зарегистрирован'
        };
      }
      cloudSyncState.pendingConfirmEmail = email;
      saveCloudSyncMeta();
      updateCloudSyncUI(`Подтверди Email (${email}) по ссылке из письма — после этого облако заработает автоматически.`);
      return { needsConfirmation: true, user: data?.user || null };
    } catch (err) {
      return { error: translateSupabaseAuthError(err), shortError: 'Нет связи с облаком' };
    } finally {
      setTimeout(() => { cloudSyncState.authFlowInProgress = false; }, 120);
    }
  }

  async function cloudLogin(email, password) {
    const sb = getSupabaseClient();
    if (!sb) return { offline: true };
    cloudSyncState.authFlowInProgress = true;
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        const msg = String(error.message || '').toLowerCase();
        if (msg.includes('email not confirmed')) {
          cloudSyncState.pendingConfirmEmail = email;
          saveCloudSyncMeta();
          updateCloudSyncUI('Email ещё не подтверждён — перейди по ссылке из письма.', true);
          return { needsConfirmation: true, error: translateSupabaseAuthError(error) };
        }
        return { error: translateSupabaseAuthError(error), invalidCredentials: msg.includes('invalid login credentials') };
      }
      cloudSyncState.session = data.session;
      cloudSyncState.user = data.user || data.session?.user || null;
      cloudSyncState.pendingConfirmEmail = '';
      saveCloudSyncMeta();
      updateCloudSyncUI('Облако подключено ✓');
      return {
        connected: true,
        user: cloudSyncState.user,
        nickname: cloudSyncState.user?.user_metadata?.nickname || ''
      };
    } catch (err) {
      return { error: translateSupabaseAuthError(err) };
    } finally {
      setTimeout(() => { cloudSyncState.authFlowInProgress = false; }, 120);
    }
  }

  async function pullAndMergeAfterAuth() {
    await pullFromCloud(true, true);
    await pushToCloud(true);
    updateCloudSyncUI('Профиль синхронизирован с облаком ✓');
  }

  async function migrateLocalAccountToCloud() {
    const appState = getAppState();
    const localUser = appState?.user;
    if (!localUser?.email) return;

    const passInp = document.getElementById('cloudSyncMigratePassInput');
    const btn = document.getElementById('cloudSyncMigrateBtn');
    const pass = passInp?.value || '';
    if (pass.length < 6) {
      updateCloudSyncUI('Введи пароль не короче 6 символов для привязки к облаку.', true);
      return;
    }

    const email = localUser.email.trim().toLowerCase();
    const nickname = localUser.name || email.split('@')[0];
    if (btn) { btn.disabled = true; btn.textContent = 'Подключаем...'; }
    cloudSyncState.busy = true;
    updateCloudSyncUI('Привязываем твой локальный профиль к облаку...');

    let finalMsg = '';
    let finalErr = false;
    try {
      // 1. First try signing in (in case this email already connected cloud on another device)
      const loginRes = await cloudLogin(email, pass);
      if (loginRes.connected) {
        if (passInp) passInp.value = '';
        await pullAndMergeAfterAuth();
        finalMsg = 'Профиль объединён и привязан к облаку без потери данных ✓';
        if (typeof window.showToast === 'function') window.showToast('Аккаунт привязан к облаку ✓');
        return;
      }
      if (loginRes.needsConfirmation) {
        finalMsg = loginRes.error;
        finalErr = true;
        return;
      }

      // 2. Not in cloud yet -> register new cloud account & upload all local lists/history!
      const regRes = await cloudRegister(email, pass, nickname);
      if (regRes.connected) {
        if (passInp) passInp.value = '';
        await pushToCloud(false);
        finalMsg = 'Готово! Все твои списки и история теперь в облаке KITSUNE ✓';
        if (typeof window.showToast === 'function') window.showToast('Профиль перенесён в облако ✓');
      } else if (regRes.needsConfirmation) {
        if (passInp) passInp.value = '';
        finalMsg = `Письмо отправлено на ${email}. Подтверди его — и все локальные списки сразу загрузятся в облако!`;
        if (typeof window.showToast === 'function') window.showToast('Проверь почту для завершения привязки');
      } else {
        finalMsg = regRes.error || 'Не удалось привязать профиль к облаку.';
        finalErr = true;
      }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Привязать к облаку'; }
      cloudSyncState.busy = false;
      updateCloudSyncUI(finalMsg, finalErr);
    }
  }

  async function resendCloudConfirmEmail() {
    const sb = getSupabaseClient();
    const email = cloudSyncState.pendingConfirmEmail || getAppState()?.user?.email || '';
    if (!sb || !email) return;
    try {
      const { error } = await sb.auth.resend({
        type: 'signup',
        email,
        options: { emailRedirectTo: getEmailRedirectUrl() }
      });
      if (error) throw error;
      updateCloudSyncUI(`Письмо отправлено повторно на ${email} ✓`);
      if (typeof window.showToast === 'function') window.showToast('Письмо отправлено повторно ✓');
    } catch (err) {
      updateCloudSyncUI(translateSupabaseAuthError(err), true);
    }
  }

  async function syncCloudNowManual() {
    if (!cloudSyncState.user?.id) return;
    await pullFromCloud(false, true);
    await pushToCloud(false);
  }

  async function cloudSignOut() {
    clearTimeout(cloudSyncState.pushTimer);
    cloudSyncState.dirty = false;
    cloudSyncState.session = null;
    cloudSyncState.user = null;
    cloudSyncState.pendingConfirmEmail = '';
    saveCloudSyncMeta();
    const sb = getSupabaseClient();
    if (sb) {
      try { await sb.auth.signOut(); } catch (e) {}
    }
    updateCloudSyncUI();
  }

  function scheduleCloudSyncPush() {
    if (!cloudSyncState.user?.id || !cloudSyncState.session?.access_token || cloudSyncState.applyingCloud) return;
    cloudSyncState.dirty = true;
    clearTimeout(cloudSyncState.pushTimer);
    cloudSyncState.pushTimer = setTimeout(() => {
      pushToCloud(true);
    }, 4000);
  }

  async function initCloudSync() {
    loadCloudSyncMeta();
    const sb = getSupabaseClient();
    if (!sb) {
      updateCloudSyncUI();
      return;
    }
    try {
      const { data } = await sb.auth.getSession();
      if (data?.session?.user) {
        cloudSyncState.session = data.session;
        cloudSyncState.user = data.session.user;
        cloudSyncState.pendingConfirmEmail = '';
        saveCloudSyncMeta();
        ensureLocalUserSyncedFromSession(data.session);
        updateCloudSyncUI();
        setTimeout(() => pullFromCloud(true, false), 900);
      } else {
        updateCloudSyncUI();
      }
    } catch (e) {
      updateCloudSyncUI();
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!cloudSyncState.user?.id) return;
    if (document.visibilityState === 'visible') {
      if (Date.now() - cloudSyncState.lastPullTs > 25000) {
        pullFromCloud(true, false);
      }
    } else if (cloudSyncState.dirty) {
      clearTimeout(cloudSyncState.pushTimer);
      cloudSyncState.dirty = false;
      pushToCloud(true, true);
    }
  });

  window.addEventListener('pagehide', () => {
    if (cloudSyncState.dirty && cloudSyncState.user?.id) {
      clearTimeout(cloudSyncState.pushTimer);
      cloudSyncState.dirty = false;
      pushToCloud(true, true);
    }
  });

  window.KitsuneCloudSync = {
    init: initCloudSync,
    register: cloudRegister,
    login: cloudLogin,
    signOut: cloudSignOut,
    pullAndMergeAfterAuth,
    mergeSnapshotIntoCurrent: mergeCloudPayloadWithLocal,
    pushNow: pushToCloud,
    schedulePush: scheduleCloudSyncPush,
    syncNow: syncCloudNowManual,
    migrateLocal: migrateLocalAccountToCloud,
    refreshUI: updateCloudSyncUI
  };
  window.migrateLocalAccountToCloud = migrateLocalAccountToCloud;
  window.resendCloudConfirmEmail = resendCloudConfirmEmail;
  window.syncCloudNowManual = syncCloudNowManual;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(bindAdaptiveFpsTracker, 120);
      bindMediaSessionVideoEvents();
      initCloudSync();
    });
  } else {
    setTimeout(bindAdaptiveFpsTracker, 120);
    bindMediaSessionVideoEvents();
    if (window.supabase) initCloudSync();
    else window.addEventListener('load', initCloudSync, { once: true });
  }
})();
