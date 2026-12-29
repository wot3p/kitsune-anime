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

    const ed = appState?.activeEpisodeSkipData?.ed;
    const inExactEd = Boolean(ed && ed.exact && curTime >= ed.start && curTime < Math.max(ed.stop, duration - 0.5));
    const rem = duration - curTime;
    const inFinalTail = rem > 0.5 && rem <= 18 && curTime > 60;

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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(bindAdaptiveFpsTracker, 120);
      bindMediaSessionVideoEvents();
    });
  } else {
    setTimeout(bindAdaptiveFpsTracker, 120);
    bindMediaSessionVideoEvents();
  }
})();
