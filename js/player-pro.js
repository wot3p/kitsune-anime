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

  // =======================================================================
  // 5. AUTOMATIC CLOUD SYNC ACROSS DEVICES (PRIVATE GITHUB GIST)
  // =======================================================================
  const CLOUD_SYNC_STORAGE_KEY = 'kitsune_cloud_sync_cfg_v1';
  const CLOUD_SYNC_FILENAME = 'kitsune-anime-sync.json';
  const cloudSyncState = {
    token: '',
    gistId: '',
    login: '',
    lastSyncedAt: 0,
    lastPullTs: 0,
    pushTimer: null,
    dirty: false,
    busy: false,
    applyingCloud: false
  };

  function loadCloudSyncConfig() {
    try {
      const raw = JSON.parse(localStorage.getItem(CLOUD_SYNC_STORAGE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        cloudSyncState.token = String(raw.token || '').trim();
        cloudSyncState.gistId = String(raw.gistId || '').trim();
        cloudSyncState.login = String(raw.login || '').trim();
        cloudSyncState.lastSyncedAt = Number(raw.lastSyncedAt) || 0;
      }
    } catch (e) {}
  }

  function saveCloudSyncConfig() {
    try {
      if (!cloudSyncState.token) {
        localStorage.removeItem(CLOUD_SYNC_STORAGE_KEY);
      } else {
        localStorage.setItem(CLOUD_SYNC_STORAGE_KEY, JSON.stringify({
          token: cloudSyncState.token,
          gistId: cloudSyncState.gistId,
          login: cloudSyncState.login,
          lastSyncedAt: cloudSyncState.lastSyncedAt
        }));
      }
    } catch (e) {}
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
    const dot = document.getElementById('cloudSyncStatusDot');
    const badge = document.getElementById('cloudSyncStatusBadge');
    const setupRow = document.getElementById('cloudSyncSetupBox');
    const activeRow = document.getElementById('cloudSyncActiveBox');
    const metaEl = document.getElementById('cloudSyncMetaText');
    const msgEl = document.getElementById('cloudSyncFeedbackText');
    const connected = Boolean(cloudSyncState.token && cloudSyncState.gistId);

    if (setupRow) setupRow.classList.toggle('hidden', connected);
    if (activeRow) activeRow.classList.toggle('hidden', !connected);

    if (dot) {
      dot.className = cloudSyncState.busy
        ? 'w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0'
        : (connected
          ? 'w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] shrink-0'
          : 'w-2 h-2 rounded-full bg-zinc-500 shrink-0');
    }

    if (badge) {
      if (cloudSyncState.busy) {
        badge.textContent = 'Синхронизация...';
        badge.className = 'px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[10px] font-mono font-bold text-amber-200';
      } else if (connected) {
        const clk = formatSyncClock(cloudSyncState.lastSyncedAt);
        badge.textContent = clk ? `Активно · ${clk}` : 'Активно';
        badge.className = 'px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono font-bold text-emerald-200';
      } else {
        badge.textContent = 'Отключено';
        badge.className = 'px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-mono font-semibold text-zinc-400';
      }
    }

    if (metaEl && connected) {
      const who = cloudSyncState.login ? `@${cloudSyncState.login}` : 'GitHub Gist';
      const clk = formatSyncClock(cloudSyncState.lastSyncedAt);
      metaEl.textContent = `Приватный Gist (${who})${clk ? ` · обновлено в ${clk}` : ''} · авто-синхронизация включена`;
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

  async function ghGistFetch(path, opts = {}) {
    const res = await fetch(`https://api.github.com${path}`, Object.assign({}, opts, {
      headers: Object.assign({
        'Authorization': `Bearer ${cloudSyncState.token}`,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }, opts.headers || {})
    }));
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const j = await res.json();
        if (j?.message) msg = j.message;
      } catch (e) {}
      throw new Error(msg);
    }
    return res.json();
  }

  // Conflict-free smart merge between cloud backup and current local state
  function mergeCloudPayloadWithLocal(cloud) {
    const appState = getAppState();
    if (!appState || !cloud || typeof cloud !== 'object') return;
    const local = typeof window.buildFullKitsuneBackupPayload === 'function'
      ? window.buildFullKitsuneBackupPayload(true)
      : {};

    const merged = Object.assign({}, local);

    // 1. User & accountsDb (prefer cloud user if local is guest)
    if (cloud.user && !local.user) merged.user = cloud.user;
    merged.accountsDb = Object.assign({}, local.accountsDb || {}, cloud.accountsDb || {});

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

    // 6. Tier list, Showcase, Friends, Avatar, Settings (take cloud when cloud is newer)
    const cloudTs = Number(cloud.syncedAt) || Date.parse(cloud.exportedAt || '') || 0;
    if (cloudTs > cloudSyncState.lastSyncedAt) {
      if (cloud.siteSettings) merged.siteSettings = Object.assign({}, local.siteSettings || {}, cloud.siteSettings);
      if (cloud.tierList) merged.tierList = cloud.tierList;
      if (Array.isArray(cloud.collectionShowcase) && cloud.collectionShowcase.length) merged.collectionShowcase = cloud.collectionShowcase;
      if (Array.isArray(cloud.friendsList) && cloud.friendsList.length) {
        const fmap = new Map();
        [...(local.friendsList || []), ...cloud.friendsList].forEach(f => {
          if (f && (f.nick || f.id)) fmap.set(String(f.nick || f.id).toLowerCase(), f);
        });
        merged.friendsList = Array.from(fmap.values());
      }
      if (cloud.customAvatar && !local.customAvatar) merged.customAvatar = cloud.customAvatar;
      if (cloud.socialNick && !local.socialNick) merged.socialNick = cloud.socialNick;
    }

    cloudSyncState.applyingCloud = true;
    try {
      if (typeof window.applyFullKitsuneBackupPayload === 'function') {
        window.applyFullKitsuneBackupPayload(merged, '');
      }
    } finally {
      cloudSyncState.applyingCloud = false;
    }
  }

  async function pushToCloudGist(silent = true, keepalive = false) {
    if (!cloudSyncState.token || !cloudSyncState.gistId || cloudSyncState.applyingCloud) return false;
    if (typeof window.buildFullKitsuneBackupPayload !== 'function') return false;

    const payload = window.buildFullKitsuneBackupPayload(true);
    payload.syncedAt = Date.now();
    const body = JSON.stringify({
      description: 'KITSUNE // ANIME — Приватная авто-синхронизация профиля',
      files: {
        [CLOUD_SYNC_FILENAME]: {
          content: JSON.stringify(payload)
        }
      }
    });

    if (keepalive) {
      try {
        fetch(`https://api.github.com/gists/${encodeURIComponent(cloudSyncState.gistId)}`, {
          method: 'PATCH',
          keepalive: true,
          headers: {
            'Authorization': `Bearer ${cloudSyncState.token}`,
            'Accept': 'application/vnd.github+json',
            'Content-Type': 'application/json'
          },
          body
        }).catch(() => {});
      } catch (e) {}
      return true;
    }

    cloudSyncState.busy = true;
    cloudSyncState.dirty = false;
    updateCloudSyncUI();
    try {
      await ghGistFetch(`/gists/${encodeURIComponent(cloudSyncState.gistId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body
      });
      cloudSyncState.lastSyncedAt = payload.syncedAt;
      saveCloudSyncConfig();
      cloudSyncState.busy = false;
      updateCloudSyncUI(silent ? '' : 'Профиль сохранён в облако ✓');
      return true;
    } catch (err) {
      cloudSyncState.busy = false;
      updateCloudSyncUI(silent ? '' : `Ошибка отправки: ${err.message}`, true);
      return false;
    }
  }

  async function pullFromCloudGist(silent = true) {
    if (!cloudSyncState.token || !cloudSyncState.gistId) return false;
    cloudSyncState.busy = true;
    updateCloudSyncUI();
    try {
      const gist = await ghGistFetch(`/gists/${encodeURIComponent(cloudSyncState.gistId)}`);
      const file = gist?.files?.[CLOUD_SYNC_FILENAME];
      let content = file?.content || '';
      if (file?.truncated && file?.raw_url) {
        const rawRes = await fetch(file.raw_url);
        content = await rawRes.text();
      }
      cloudSyncState.lastPullTs = Date.now();
      if (content) {
        const parsed = JSON.parse(content);
        const remoteTs = Number(parsed?.syncedAt) || Date.parse(parsed?.exportedAt || '') || 0;
        if (!silent || remoteTs > cloudSyncState.lastSyncedAt) {
          mergeCloudPayloadWithLocal(parsed);
          cloudSyncState.lastSyncedAt = Math.max(cloudSyncState.lastSyncedAt, remoteTs, Date.now());
          saveCloudSyncConfig();
          if (!silent && typeof window.showToast === 'function') {
            window.showToast('Облачная синхронизация выполнена ✓');
          }
        }
      }
      cloudSyncState.busy = false;
      updateCloudSyncUI(silent ? '' : 'Синхронизировано с облаком ✓');
      return true;
    } catch (err) {
      cloudSyncState.busy = false;
      updateCloudSyncUI(silent ? '' : `Ошибка загрузки: ${err.message}`, true);
      return false;
    }
  }

  async function connectCloudSyncWithToken() {
    const inp = document.getElementById('cloudSyncTokenInput');
    const token = (inp?.value || '').trim();
    if (!token || token.length < 15) {
      updateCloudSyncUI('Вставь GitHub токен с правом gist (начинается с ghp_ или github_pat_).', true);
      return;
    }

    cloudSyncState.token = token;
    cloudSyncState.busy = true;
    updateCloudSyncUI('Проверяем токен и ищем приватное облако KITSUNE...');

    try {
      // 1. Validate token & get username (fine-grained tokens may skip /user, so fall back cleanly)
      try {
        const u = await ghGistFetch('/user');
        cloudSyncState.login = u?.login || '';
      } catch (e) {
        cloudSyncState.login = '';
      }

      // 2. Auto-discover existing private KITSUNE sync gist across devices
      const gists = await ghGistFetch('/gists?per_page=50');
      const existing = Array.isArray(gists)
        ? gists.find(g => g?.files && g.files[CLOUD_SYNC_FILENAME])
        : null;

      if (existing?.id) {
        cloudSyncState.gistId = existing.id;
        saveCloudSyncConfig();
        if (inp) inp.value = '';
        await pullFromCloudGist(false);
        await pushToCloudGist(true);
        if (typeof window.showToast === 'function') {
          window.showToast('Облако KITSUNE подключено! Профиль синхронизирован ✓');
        }
      } else {
        // 3. Create new private (secret) Gist for first device
        const payload = typeof window.buildFullKitsuneBackupPayload === 'function'
          ? window.buildFullKitsuneBackupPayload(true)
          : {};
        payload.syncedAt = Date.now();
        const created = await ghGistFetch('/gists', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            description: 'KITSUNE // ANIME — Приватная авто-синхронизация профиля',
            public: false,
            files: {
              [CLOUD_SYNC_FILENAME]: {
                content: JSON.stringify(payload)
              }
            }
          })
        });
        cloudSyncState.gistId = created.id;
        cloudSyncState.lastSyncedAt = payload.syncedAt;
        saveCloudSyncConfig();
        if (inp) inp.value = '';
        cloudSyncState.busy = false;
        updateCloudSyncUI('Приватное облако создано! Вставь этот же токен на втором ПК или телефоне.');
        if (typeof window.showToast === 'function') {
          window.showToast('Облачная авто-синхронизация включена ✓');
        }
      }
    } catch (err) {
      cloudSyncState.token = '';
      cloudSyncState.gistId = '';
      cloudSyncState.busy = false;
      updateCloudSyncUI(`Не удалось подключить токен: ${err.message}. Проверь право gist.`, true);
    }
  }

  async function syncCloudNowManual() {
    if (!cloudSyncState.token || !cloudSyncState.gistId) return;
    await pullFromCloudGist(false);
    await pushToCloudGist(false);
  }

  function disconnectCloudSync() {
    clearTimeout(cloudSyncState.pushTimer);
    cloudSyncState.token = '';
    cloudSyncState.gistId = '';
    cloudSyncState.login = '';
    cloudSyncState.lastSyncedAt = 0;
    cloudSyncState.dirty = false;
    saveCloudSyncConfig();
    updateCloudSyncUI('Облачная синхронизация отключена (локальные данные сохранены).');
    if (typeof window.showToast === 'function') {
      window.showToast('Облачная синхронизация отключена');
    }
  }

  function scheduleCloudSyncPush() {
    if (!cloudSyncState.token || !cloudSyncState.gistId || cloudSyncState.applyingCloud) return;
    cloudSyncState.dirty = true;
    clearTimeout(cloudSyncState.pushTimer);
    cloudSyncState.pushTimer = setTimeout(() => {
      pushToCloudGist(true);
    }, 4500);
  }

  function initCloudSync() {
    loadCloudSyncConfig();
    updateCloudSyncUI();
    if (cloudSyncState.token && cloudSyncState.gistId) {
      setTimeout(() => pullFromCloudGist(true), 1200);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (!cloudSyncState.token || !cloudSyncState.gistId) return;
    if (document.visibilityState === 'visible') {
      if (Date.now() - cloudSyncState.lastPullTs > 25000) {
        pullFromCloudGist(true);
      }
    } else if (cloudSyncState.dirty) {
      clearTimeout(cloudSyncState.pushTimer);
      cloudSyncState.dirty = false;
      pushToCloudGist(true, true);
    }
  });

  window.addEventListener('pagehide', () => {
    if (cloudSyncState.dirty && cloudSyncState.token && cloudSyncState.gistId) {
      clearTimeout(cloudSyncState.pushTimer);
      cloudSyncState.dirty = false;
      pushToCloudGist(true, true);
    }
  });

  window.KitsuneCloudSync = {
    init: initCloudSync,
    schedulePush: scheduleCloudSyncPush,
    syncNow: syncCloudNowManual,
    connect: connectCloudSyncWithToken,
    disconnect: disconnectCloudSync
  };
  window.connectCloudSyncWithToken = connectCloudSyncWithToken;
  window.syncCloudNowManual = syncCloudNowManual;
  window.disconnectCloudSync = disconnectCloudSync;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(bindAdaptiveFpsTracker, 120);
      bindMediaSessionVideoEvents();
      initCloudSync();
    });
  } else {
    setTimeout(bindAdaptiveFpsTracker, 120);
    bindMediaSessionVideoEvents();
    initCloudSync();
  }
})();
