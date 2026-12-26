// =========================================================================
// KITSUNE // CINEMA PRO ENGINE
// Custom HUD Player + OP/ED Timeline + PiP + Night Filter + Sleep Timer
// Real WebRTC Watch Party + Streaming Shelves + Shimmer Skeletons
// Smart Evening Picker + Manual Watched Episodes + Shikimori Import + Ctrl+K
// =========================================================================

// -------------------------------------------------------------------------
// 1. CUSTOM CINEMA HUD VIDEO PLAYER (ANILIBRIA HLS)
// -------------------------------------------------------------------------
const VIDEO_COLOR_FILTERS = [
  { key: 'normal', label: 'Стандарт' },
  { key: 'warm_night', label: 'Тёплая ночь' },
  { key: 'oled_cinema', label: 'OLED-контраст' },
  { key: 'bright', label: 'Ярче' }
];

let isTimelineScrubbing = false;
let customHudIdleTimer = null;

function applyVideoColorFilter(filterKey, notify = false) {
  const found = VIDEO_COLOR_FILTERS.find(f => f.key === filterKey) || VIDEO_COLOR_FILTERS[0];
  state.siteSettings.videoFilter = found.key;
  persistSiteSettings();
  const video = document.getElementById('animeVideoElement');
  const extIframe = document.getElementById('externalDubIframe');
  [video, extIframe].forEach(el => {
    if (!el) return;
    if (found.key === 'normal') el.removeAttribute('data-vfilter');
    else el.setAttribute('data-vfilter', found.key);
  });
  const btn = document.getElementById('videoFilterHeaderBtn');
  if (btn) {
    btn.textContent = found.key === 'normal' ? 'Цвет' : found.label;
    btn.title = `Цветофильтр видео: ${found.label}`;
    btn.classList.toggle('border-amber-400/50', found.key === 'warm_night');
    btn.classList.toggle('text-amber-300', found.key === 'warm_night');
  }
  if (notify) triggerPlayerHud(`Цветофильтр: ${found.label}`);
}

function cycleVideoColorFilter() {
  const cur = state.siteSettings.videoFilter || 'normal';
  const idx = VIDEO_COLOR_FILTERS.findIndex(f => f.key === cur);
  const next = VIDEO_COLOR_FILTERS[(idx + 1) % VIDEO_COLOR_FILTERS.length];
  applyVideoColorFilter(next.key, true);
}

function syncCustomHudVisibility() {
  const hud = document.getElementById('customVideoControls');
  const kodikDock = document.getElementById('kodikCinemaDock');
  const isExt = state.activeVoiceSource !== 'anilibria';
  const activeExt = isExt && typeof getActiveExternalDub === 'function' ? getActiveExternalDub() : null;
  const isKodik = Boolean(isExt && (!activeExt || activeExt.playerType !== 'embed'));
  if (hud) hud.classList.toggle('hidden', isExt);
  if (kodikDock) kodikDock.classList.toggle('hidden', !isKodik);
  if (!isExt) hideKodikLoadingCurtain();
}

// -------------------------------------------------------------------------
// KITSUNE-STYLED KODIK WRAPPER (CURTAIN, URL CLEANER & SYNCED CINEMA DOCK)
// -------------------------------------------------------------------------
let kodikCurtainFailsafe = null;

function _formatKodikSkipClock(sec) {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function decorateKodikUrl(rawUrl, resumeSec = 0, skipData = null) {
  if (!rawUrl) return '';
  try {
    const u = new URL(rawUrl.startsWith('//') ? 'https:' + rawUrl : rawUrl);
    u.searchParams.set('translations', 'false');
    u.searchParams.set('only_episode', 'true');
    u.searchParams.set('only_season', 'true');
    // IMPORTANT: Kodik's `skip_button` param takes timecodes like "0:00-1:30,21:20-24:00".
    // Never pass skip_button=false (it wipes out Kodik's native fullscreen skip button!).
    // Inject exact AniSkip / Yani / AniLibria OP/ED timecodes when known, otherwise keep Kodik's built-in skips.
    const ranges = [];
    if (skipData?.op?.exact && skipData.op.stop > skipData.op.start + 10) {
      ranges.push(`${_formatKodikSkipClock(skipData.op.start)}-${_formatKodikSkipClock(skipData.op.stop)}`);
    }
    if (skipData?.ed?.exact && skipData.ed.stop > skipData.ed.start + 10) {
      ranges.push(`${_formatKodikSkipClock(skipData.ed.start)}-${_formatKodikSkipClock(skipData.ed.stop)}`);
    }
    if (ranges.length && skipData?.op?.exact) {
      u.searchParams.set('skip_button', ranges.join(','));
    } else {
      u.searchParams.delete('skip_button');
    }
    if (Number(resumeSec) > 5) {
      u.searchParams.set('start_from', String(Math.floor(resumeSec)));
    }
    return u.toString();
  } catch (e) {
    return rawUrl;
  }
}

function showKodikLoadingCurtain(label = 'Подключаем озвучку...') {
  const cur = document.getElementById('kodikLoadingCurtain');
  const txt = document.getElementById('kodikCurtainText');
  if (!cur) return;
  if (txt) txt.textContent = label;
  cur.classList.remove('hidden', 'opacity-0');
  clearTimeout(kodikCurtainFailsafe);
  kodikCurtainFailsafe = setTimeout(hideKodikLoadingCurtain, 2800);
}

function hideKodikLoadingCurtain() {
  clearTimeout(kodikCurtainFailsafe);
  const cur = document.getElementById('kodikLoadingCurtain');
  if (!cur || cur.classList.contains('hidden')) return;
  cur.classList.add('opacity-0');
  setTimeout(() => cur.classList.add('hidden'), 280);
}

function syncKodikDockPlayState() {
  const btn = document.getElementById('kodikPlayPauseBtn');
  if (!btn) return;
  btn.innerHTML = state.kodikPaused
    ? `<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>`
    : `<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
}

function syncKodikDockProgress() {
  const cur = Number(state.kodikCurrentTime) || 0;
  const dur = Number(state.kodikDuration) || 0;
  const ratio = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
  const bar = document.getElementById('kodikPlayedBar');
  const thumb = document.getElementById('kodikScrubThumb');
  const curEl = document.getElementById('kodikTimeCurrent');
  const durEl = document.getElementById('kodikTimeDuration');
  const remEl = document.getElementById('kodikTimeRemaining');
  const segEl = document.getElementById('kodikSegmentPill');
  if (bar) bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  if (thumb) thumb.style.left = `${(ratio * 100).toFixed(2)}%`;
  if (curEl) curEl.textContent = formatClockTime(cur);
  if (durEl) durEl.textContent = dur > 0 ? formatClockTime(dur) : '--:--';
  if (remEl) remEl.textContent = dur > 0 ? `(-${formatClockTime(Math.max(0, dur - cur))})` : '';
  if (segEl) {
    const op = state.activeEpisodeSkipData?.op;
    const ed = state.activeEpisodeSkipData?.ed;
    if (op && op.exact && cur >= op.start && cur < op.stop) {
      segEl.textContent = 'Опенинг';
      segEl.className = 'hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-sans text-[10px] font-bold ml-1';
    } else if (ed && ed.exact && cur >= ed.start && cur < ed.stop) {
      segEl.textContent = 'Эндинг';
      segEl.className = 'hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-300 font-sans text-[10px] font-bold ml-1';
    } else {
      segEl.className = 'hidden';
    }
  }
  if (dur > 180 && ratio >= 0.85 && state.currentAnime) {
    markEpisodeWatched(state.currentAnime.id, state.currentEpisode, true);
  }
}

function syncKodikDockSegments() {
  const opBar = document.getElementById('kodikOpSegment');
  const edBar = document.getElementById('kodikEdSegment');
  const legend = document.getElementById('kodikSegLegend');
  if (!opBar || !edBar) return;
  const dur = Number(state.kodikDuration) || ((Number(state.currentAnime?.avgDuration) || 24) * 60);
  const op = state.activeEpisodeSkipData?.op;
  const ed = state.activeEpisodeSkipData?.ed;
  let any = false;

  if (op && op.exact && dur > 30) {
    const l = Math.max(0, Math.min(100, (op.start / dur) * 100));
    const w = Math.max(0.8, Math.min(100 - l, ((op.stop - op.start) / dur) * 100));
    opBar.style.left = `${l.toFixed(2)}%`;
    opBar.style.width = `${w.toFixed(2)}%`;
    opBar.classList.remove('hidden');
    any = true;
  } else opBar.classList.add('hidden');

  if (ed && ed.exact && dur > 30) {
    const l = Math.max(0, Math.min(100, (ed.start / dur) * 100));
    const w = Math.max(0.8, Math.min(100 - l, ((ed.stop - ed.start) / dur) * 100));
    edBar.style.left = `${l.toFixed(2)}%`;
    edBar.style.width = `${w.toFixed(2)}%`;
    edBar.classList.remove('hidden');
    any = true;
  } else edBar.classList.add('hidden');

  if (legend) legend.classList.toggle('hidden', !any);
}

function toggleKodikPlayPause() {
  if (state.kodikPaused) {
    sendKodikCommand('play');
    state.kodikPaused = false;
  } else {
    sendKodikCommand('pause');
    state.kodikPaused = true;
  }
  syncKodikDockPlayState();
}

function syncKodikDockSkipButton() {
  const btn = document.getElementById('kodikSkipOpBtn');
  const lbl = document.getElementById('kodikSkipOpLabel');
  if (!btn || !lbl) return;

  const cur = Number(state.kodikCurrentTime) || 0;
  const dur = Number(state.kodikDuration) || ((Number(state.currentAnime?.avgDuration) || 24) * 60);
  const op = state.activeEpisodeSkipData?.op;
  const seg = typeof getActiveSegmentForTime === 'function' ? getActiveSegmentForTime(cur, dur) : null;
  const activeExt = typeof getActiveExternalDub === 'function' ? getActiveExternalDub() : null;
  const total = Math.max(state.currentAnime?.episodes || 1, state.anilibriaEpisodes.length || 1, activeExt?.episodes?.size || 0);

  if (seg && seg.type === 'op') {
    lbl.textContent = seg.exact ? `Пропустить ОП → ${formatClockTime(seg.stop)}` : 'Пропустить ОП (+85с)';
    btn.className = 'inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-[11px] font-extrabold transition-colors cursor-pointer shadow-md shadow-amber-400/25 tabular-nums';
  } else if (seg && seg.type === 'ed') {
    lbl.textContent = state.currentEpisode < total ? `След. серия (${state.currentEpisode + 1})` : 'Пропустить ЭД';
    btn.className = 'inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-[11px] font-bold transition-colors cursor-pointer shadow-md shadow-brand-600/25 tabular-nums';
  } else {
    lbl.textContent = (op && op.exact) ? `Скип ОП · ${formatClockTime(op.stop)}` : 'Скип ОП (+85с)';
    btn.className = 'inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-white/[0.08] hover:bg-brand-600 border border-white/10 hover:border-brand-400 text-zinc-100 text-[11px] font-bold transition-colors cursor-pointer tabular-nums';
  }
}

function cycleKodikSpeed() {
  const steps = [1, 1.25, 1.5, 1.75, 2, 0.75];
  const cur = Number(state.kodikSpeed) || 1;
  const next = steps[(steps.indexOf(cur) + 1) % steps.length];
  state.kodikSpeed = next;
  sendKodikCommand('speed', { speed: next });
  const btn = document.getElementById('kodikSpeedBtn');
  if (btn) btn.textContent = `${next}x`;
  triggerPlayerHud(`Скорость: ${next}x`);
}

function toggleKodikPiP() {
  if (!state.kodikVideoStarted) {
    showToast('Сначала запусти воспроизведение серии');
    return;
  }
  sendKodikCommand(state.kodikPipActive ? 'exit_pip' : 'enter_pip');
}

function seekKodikBy(delta) {
  const dur = Number(state.kodikDuration) || ((Number(state.currentAnime?.avgDuration) || 24) * 60);
  const target = Math.max(0, Math.min(dur, Math.round((state.kodikCurrentTime || 0) + delta)));
  if (typeof seekKodikTo === 'function') seekKodikTo(target);
  else {
    state.kodikCurrentTime = target;
    sendKodikCommand('seek', { seconds: target });
    syncKodikDockProgress();
  }
  triggerPlayerHud(delta > 0 ? `+${delta} сек` : `${delta} сек`);
}

function handleKodikTimelineClick(e) {
  const track = document.getElementById('kodikTimelineTrack');
  if (!track) return;
  const dur = Number(state.kodikDuration) || ((Number(state.currentAnime?.avgDuration) || 24) * 60);
  const rect = track.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
  const target = Math.round(ratio * dur);
  if (typeof seekKodikTo === 'function') seekKodikTo(target);
  else {
    state.kodikCurrentTime = target;
    sendKodikCommand('seek', { seconds: target });
    syncKodikDockProgress();
  }
  triggerPlayerHud(`Перемотка: ${formatClockTime(target)}`);
}

function updateKodikTimelineHover(e) {
  const track = document.getElementById('kodikTimelineTrack');
  const tip = document.getElementById('kodikHoverTooltip');
  if (!track || !tip) return;
  const dur = Number(state.kodikDuration) || ((Number(state.currentAnime?.avgDuration) || 24) * 60);
  const rect = track.getBoundingClientRect();
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
  const sec = ratio * dur;
  let suffix = '';
  const op = state.activeEpisodeSkipData?.op;
  const ed = state.activeEpisodeSkipData?.ed;
  if (op && op.exact && sec >= op.start && sec <= op.stop) suffix = ' · Опенинг';
  else if (ed && ed.exact && sec >= ed.start && sec <= ed.stop) suffix = ' · Эндинг';
  tip.textContent = `${formatClockTime(sec)}${suffix}`;
  tip.style.left = `${Math.max(8, Math.min(92, ratio * 100)).toFixed(1)}%`;
  tip.classList.remove('hidden');
}

function hideKodikTimelineHover() {
  document.getElementById('kodikHoverTooltip')?.classList.add('hidden');
}

function revealCustomHudControls() {
  const hud = document.getElementById('customVideoControls');
  if (!hud || state.activeVoiceSource !== 'anilibria') return;
  hud.classList.remove('hud-idle');
  clearTimeout(customHudIdleTimer);
  const video = document.getElementById('animeVideoElement');
  if (video && !video.paused && !isTimelineScrubbing) {
    customHudIdleTimer = setTimeout(() => {
      const menu = document.getElementById('sleepTimerMenu');
      if (menu && !menu.classList.contains('hidden')) return;
      if (!video.paused && !isTimelineScrubbing) hud.classList.add('hud-idle');
    }, 2400);
  }
}

function syncCustomHudPlayState() {
  const video = document.getElementById('animeVideoElement');
  const btn = document.getElementById('hudPlayPauseBtn');
  const hud = document.getElementById('customVideoControls');
  if (!video || !btn) return;
  if (video.paused) {
    btn.innerHTML = `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
    if (hud) {
      hud.classList.remove('hud-idle');
      hud.classList.add('hud-pinned');
    }
    if (typeof clearCinemaDim === 'function') clearCinemaDim();
  } else {
    btn.innerHTML = `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
    if (hud) hud.classList.remove('hud-pinned');
    revealCustomHudControls();
    if (typeof scheduleCinemaDim === 'function') scheduleCinemaDim(1600);
  }
  syncWatchPartyFromLocalAction(video.paused ? 'pause' : 'play');
}

function toggleCustomVideoPlay() {
  const video = document.getElementById('animeVideoElement');
  if (!video || state.activeVoiceSource !== 'anilibria') return;
  if (video.paused) {
    video.play().catch(() => {});
    triggerPlayerHud('Воспроизведение');
  } else {
    video.pause();
    triggerPlayerHud('Пауза');
  }
}

function seekCustomVideoBy(deltaSec) {
  const video = document.getElementById('animeVideoElement');
  if (!video || state.activeVoiceSource !== 'anilibria') return;
  const dur = video.duration || 9999;
  const target = Math.max(0, Math.min(dur, (video.currentTime || 0) + deltaSec));
  video.currentTime = target;
  syncCustomHudProgress();
  triggerPlayerHud(deltaSec > 0 ? `+${deltaSec} сек` : `${deltaSec} сек`);
  syncWatchPartyFromLocalAction('seek');
}

function handleCustomVideoSurfaceClick(e) {
  const video = document.getElementById('animeVideoElement');
  if (!video || state.activeVoiceSource !== 'anilibria') return;
  const hud = document.getElementById('customVideoControls');
  if (hud && hud.contains(e.target)) return;
  revealFullscreenOverlay();
  revealCustomHudControls();
  toggleCustomVideoPlay();
}

function handleCustomVideoDoubleClick(e) {
  const video = document.getElementById('animeVideoElement');
  if (!video || state.activeVoiceSource !== 'anilibria') return;
  const rect = video.getBoundingClientRect();
  const relX = (e.clientX - rect.left) / (rect.width || 1);
  if (relX < 0.34) {
    seekCustomVideoBy(-10);
  } else if (relX > 0.66) {
    seekCustomVideoBy(10);
  } else {
    togglePlayerFullscreen();
  }
}

function syncCustomHudProgress() {
  const video = document.getElementById('animeVideoElement');
  if (!video || state.activeVoiceSource !== 'anilibria') return;
  const cur = video.currentTime || 0;
  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  const ratio = dur ? Math.max(0, Math.min(1, cur / dur)) : 0;

  const played = document.getElementById('videoPlayedBar');
  const thumb = document.getElementById('videoScrubThumb');
  const curEl = document.getElementById('hudTimeCurrent');
  const durEl = document.getElementById('hudTimeDuration');
  const remEl = document.getElementById('hudTimeRemaining');
  const segEl = document.getElementById('hudSegmentBadge');
  if (played) played.style.transform = `scaleX(${ratio.toFixed(4)})`;
  if (thumb) thumb.style.left = `${(ratio * 100).toFixed(2)}%`;
  if (curEl) curEl.textContent = formatClockTime(cur);
  if (durEl) durEl.textContent = dur ? formatClockTime(dur) : '--:--';
  if (remEl) remEl.textContent = dur > 0 ? `(-${formatClockTime(Math.max(0, dur - cur))})` : '';
  if (segEl) {
    const op = state.activeEpisodeSkipData?.op;
    const ed = state.activeEpisodeSkipData?.ed;
    if (op && op.exact && cur >= op.start && cur < op.stop) {
      segEl.textContent = 'Опенинг';
      segEl.className = 'hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 font-sans text-[10px] font-bold';
    } else if (ed && ed.exact && cur >= ed.start && cur < ed.stop) {
      segEl.textContent = 'Эндинг';
      segEl.className = 'hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-sky-400/20 text-sky-300 font-sans text-[10px] font-bold';
    } else {
      segEl.className = 'hidden';
    }
  }

  // Auto-mark episode watched past 85% completion
  if (dur > 180 && ratio >= 0.85 && state.currentAnime) {
    markEpisodeWatched(state.currentAnime.id, state.currentEpisode, true);
  }
}

function syncCustomHudBuffered() {
  const video = document.getElementById('animeVideoElement');
  const bar = document.getElementById('videoBufferedBar');
  if (!video || !bar || !video.duration || !video.buffered.length) return;
  try {
    const end = video.buffered.end(video.buffered.length - 1);
    const ratio = Math.max(0, Math.min(1, end / video.duration));
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  } catch (e) {}
}

function syncTimelineSkipSegments() {
  const video = document.getElementById('animeVideoElement');
  const opBar = document.getElementById('timelineOpSegment');
  const edBar = document.getElementById('timelineEdSegment');
  const legend = document.getElementById('hudTimelineSegmentLegend');
  if (!opBar || !edBar) return;

  const epObj = state.anilibriaEpisodes.find(e => e.ordinal === state.currentEpisode) || state.anilibriaEpisodes[state.currentEpisode - 1];
  const dur = (video && Number.isFinite(video.duration) && video.duration > 30)
    ? video.duration
    : (Number(epObj?.duration) || 0);

  const op = state.activeEpisodeSkipData?.op;
  const ed = state.activeEpisodeSkipData?.ed;
  let anyVisible = false;

  if (op && op.exact && dur > 30) {
    const leftPct = Math.max(0, Math.min(100, (op.start / dur) * 100));
    const widthPct = Math.max(0.6, Math.min(100 - leftPct, ((op.stop - op.start) / dur) * 100));
    opBar.style.left = `${leftPct.toFixed(2)}%`;
    opBar.style.width = `${widthPct.toFixed(2)}%`;
    opBar.classList.remove('hidden');
    anyVisible = true;
  } else {
    opBar.classList.add('hidden');
  }

  if (ed && ed.exact && dur > 30) {
    const leftPct = Math.max(0, Math.min(100, (ed.start / dur) * 100));
    const widthPct = Math.max(0.6, Math.min(100 - leftPct, ((ed.stop - ed.start) / dur) * 100));
    edBar.style.left = `${leftPct.toFixed(2)}%`;
    edBar.style.width = `${widthPct.toFixed(2)}%`;
    edBar.classList.remove('hidden');
    anyVisible = true;
  } else {
    edBar.classList.add('hidden');
  }

  if (legend) legend.classList.toggle('hidden', !anyVisible);
}

function getTimelineRatioFromEvent(e) {
  const track = document.getElementById('videoTimelineTrack');
  if (!track) return 0;
  const rect = track.getBoundingClientRect();
  return Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
}

function updateTimelineHover(e) {
  const video = document.getElementById('animeVideoElement');
  const tip = document.getElementById('timelineHoverTooltip');
  if (!video || !tip) return;
  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  if (!dur) return;
  const ratio = getTimelineRatioFromEvent(e);
  const sec = ratio * dur;
  let suffix = '';
  const op = state.activeEpisodeSkipData?.op;
  const ed = state.activeEpisodeSkipData?.ed;
  if (op && op.exact && sec >= op.start && sec <= op.stop) suffix = ' · Опенинг';
  else if (ed && ed.exact && sec >= ed.start && sec <= ed.stop) suffix = ' · Эндинг';

  tip.textContent = `${formatClockTime(sec)}${suffix}`;
  tip.style.left = `${Math.max(8, Math.min(92, ratio * 100)).toFixed(1)}%`;
  tip.classList.remove('hidden');

  if (isTimelineScrubbing) {
    video.currentTime = sec;
    syncCustomHudProgress();
  }
}

function hideTimelineHover() {
  if (isTimelineScrubbing) return;
  document.getElementById('timelineHoverTooltip')?.classList.add('hidden');
}

function startTimelineScrub(e) {
  const video = document.getElementById('animeVideoElement');
  if (!video || !video.duration) return;
  isTimelineScrubbing = true;
  const seekAt = (ev) => {
    const ratio = getTimelineRatioFromEvent(ev);
    video.currentTime = ratio * video.duration;
    syncCustomHudProgress();
    updateTimelineHover(ev);
  };
  seekAt(e);

  const onMove = (ev) => seekAt(ev);
  const onUp = () => {
    isTimelineScrubbing = false;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    document.getElementById('timelineHoverTooltip')?.classList.add('hidden');
    syncWatchPartyFromLocalAction('seek');
    revealCustomHudControls();
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}

function setCustomVideoVolume(val) {
  const num = Math.max(0, Math.min(100, Number(val) || 0));
  state.siteSettings.videoVolume = num;
  persistSiteSettings();
  const video = document.getElementById('animeVideoElement');
  if (video) {
    video.volume = num / 100;
    video.muted = num === 0;
  }
  syncVolumeIconUI();
}

function toggleCustomVideoMute() {
  const video = document.getElementById('animeVideoElement');
  if (!video) return;
  video.muted = !video.muted;
  if (!video.muted && video.volume === 0) video.volume = 0.7;
  const sl = document.getElementById('hudVolumeSlider');
  if (sl) sl.value = video.muted ? '0' : String(Math.round(video.volume * 100));
  syncVolumeIconUI();
}

function syncVolumeIconUI() {
  const video = document.getElementById('animeVideoElement');
  const btn = document.getElementById('hudMuteBtn');
  if (!video || !btn) return;
  const muted = video.muted || video.volume === 0;
  btn.innerHTML = muted
    ? `<svg class="w-4 h-4 text-rose-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
    : `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
}

async function toggleVideoPiP() {
  const video = document.getElementById('animeVideoElement');
  if (!video || state.activeVoiceSource !== 'anilibria') {
    showToast('Картинка в картинке доступна для потока AniLibria HLS');
    return;
  }
  if (!document.pictureInPictureEnabled) {
    showToast('Браузер не поддерживает Picture-in-Picture');
    return;
  }
  try {
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
      triggerPlayerHud('PiP выключен');
    } else {
      await video.requestPictureInPicture();
      triggerPlayerHud('Картинка в картинке');
    }
  } catch (e) {
    showToast('Сначала запусти воспроизведение серии');
  }
}

// -------------------------------------------------------------------------
// 2. SLEEP TIMER WITH SMOOTH AUDIO FADE-OUT
// -------------------------------------------------------------------------
const sleepTimerState = {
  mode: 'off',
  episodesLeft: 0,
  endTs: 0,
  ticker: null
};

function toggleSleepTimerMenu(e) {
  if (e) e.stopPropagation();
  document.getElementById('sleepTimerMenu')?.classList.toggle('hidden');
}

function updateSleepTimerBadge() {
  const badge = document.getElementById('sleepTimerHeaderBadge');
  const btn = document.getElementById('hudSleepBtn');
  if (!badge) return;
  if (sleepTimerState.mode === 'off') {
    badge.classList.add('hidden');
    if (btn) btn.classList.remove('text-amber-300');
    return;
  }
  if (btn) btn.classList.add('text-amber-300');
  badge.classList.remove('hidden');
  if (sleepTimerState.episodesLeft > 0) {
    badge.textContent = sleepTimerState.episodesLeft === 1 ? 'Сон: после серии' : `Сон: через ${sleepTimerState.episodesLeft} сер.`;
  } else if (sleepTimerState.endTs > 0) {
    const leftSec = Math.max(0, Math.ceil((sleepTimerState.endTs - Date.now()) / 1000));
    badge.textContent = `Сон: ${formatClockTime(leftSec)}`;
  }
}

function triggerSleepFadeAndPause() {
  const video = document.getElementById('animeVideoElement');
  setSleepTimer('off', false);
  if (state.activeVoiceSource !== 'anilibria') {
    sendKodikCommand('pause');
    showToast('Таймер сна: воспроизведение остановлено');
    return;
  }
  if (!video || video.paused) {
    showToast('Таймер сна завершён');
    return;
  }
  const origVol = video.volume;
  let step = 0;
  const steps = 16;
  const fade = setInterval(() => {
    step++;
    video.volume = Math.max(0, origVol * (1 - step / steps));
    if (step >= steps) {
      clearInterval(fade);
      video.pause();
      video.volume = origVol;
      triggerPlayerHud('Таймер сна · Пауза');
      showToast('Таймер сна: мягкая пауза. Спокойной ночи!');
    }
  }, 450);
}

function setSleepTimer(mode, notify = true) {
  clearInterval(sleepTimerState.ticker);
  sleepTimerState.ticker = null;
  sleepTimerState.mode = mode;
  sleepTimerState.episodesLeft = 0;
  sleepTimerState.endTs = 0;
  document.getElementById('sleepTimerMenu')?.classList.add('hidden');

  if (mode === 'ep1') sleepTimerState.episodesLeft = 1;
  else if (mode === 'ep2') sleepTimerState.episodesLeft = 2;
  else if (mode === '15m' || mode === '30m' || mode === '60m') {
    const mins = parseInt(mode, 10);
    sleepTimerState.endTs = Date.now() + mins * 60 * 1000;
    sleepTimerState.ticker = setInterval(() => {
      updateSleepTimerBadge();
      if (Date.now() >= sleepTimerState.endTs) {
        triggerSleepFadeAndPause();
      }
    }, 1000);
  }

  updateSleepTimerBadge();
  if (notify) {
    const labels = {
      off: 'Таймер сна выключен',
      ep1: 'Таймер сна: пауза в конце этой серии',
      ep2: 'Таймер сна: пауза через 2 серии',
      '15m': 'Таймер сна: 15 минут',
      '30m': 'Таймер сна: 30 минут',
      '60m': 'Таймер сна: 60 минут'
    };
    showToast(labels[mode] || 'Таймер сна обновлён');
  }
}

function handleCustomVideoEnded() {
  if (state.currentAnime) {
    markEpisodeWatched(state.currentAnime.id, state.currentEpisode, true);
  }
  if (sleepTimerState.episodesLeft > 0) {
    sleepTimerState.episodesLeft--;
    if (sleepTimerState.episodesLeft <= 0) {
      setSleepTimer('off', false);
      triggerPlayerHud('Таймер сна · Серия завершена');
      showToast('Таймер сна: воспроизведение остановлено по окончании серии');
      return;
    }
    updateSleepTimerBadge();
  }
  handleEpisodeEnded();
}

// -------------------------------------------------------------------------
// 3. REAL WEBRTC P2P WATCH PARTY (SYNCHRONIZED VIEWING)
// -------------------------------------------------------------------------
const watchPartyState = {
  peer: null,
  conns: [],
  roomCode: '',
  isHost: false,
  applyingRemote: false,
  lastBroadcastTs: 0
};

function toggleWatchPartyBar() {
  const bar = document.getElementById('watchPartyBar');
  if (!bar) return;
  bar.classList.toggle('hidden');
}

function updateWatchPartyUI(statusMsg) {
  const dot = document.getElementById('watchPartyDot');
  const badge = document.getElementById('watchPartyPeersBadge');
  const leaveBtn = document.getElementById('watchPartyLeaveBtn');
  const hdrBtn = document.getElementById('watchPartyHeaderBtn');
  const statusEl = document.getElementById('watchPartyStatusText');
  const active = Boolean(watchPartyState.peer && watchPartyState.roomCode);
  const peersCount = watchPartyState.conns.filter(c => c.open).length + (active ? 1 : 0);

  if (dot) dot.className = active ? 'w-2 h-2 rounded-full bg-emerald-400' : 'w-2 h-2 rounded-full bg-zinc-400';
  if (badge) {
    badge.classList.toggle('hidden', !active);
    badge.textContent = `В комнате: ${peersCount}`;
  }
  if (leaveBtn) leaveBtn.classList.toggle('hidden', !active);
  if (hdrBtn) {
    hdrBtn.classList.toggle('bg-emerald-500/20', active);
    hdrBtn.classList.toggle('border-emerald-400/50', active);
    hdrBtn.classList.toggle('text-emerald-300', active);
    hdrBtn.textContent = active ? `Watch Party (${peersCount})` : 'Watch Party';
  }
  if (statusEl && statusMsg) statusEl.textContent = statusMsg;
}

function getWatchPartyPlaybackSnapshot() {
  const isExt = state.activeVoiceSource !== 'anilibria';
  const video = document.getElementById('animeVideoElement');
  return {
    anime: state.currentAnime ? {
      id: state.currentAnime.id,
      releaseId: state.currentAnime.releaseId,
      malId: state.currentAnime.malId,
      alias: state.currentAnime.alias,
      title: state.currentAnime.title,
      altTitle: state.currentAnime.altTitle,
      year: state.currentAnime.year,
      poster: state.currentAnime.poster,
      episodes: state.currentAnime.episodes
    } : null,
    episode: state.currentEpisode || 1,
    time: isExt ? (state.kodikCurrentTime || 0) : (video?.currentTime || 0),
    paused: isExt ? state.kodikPaused : Boolean(video?.paused),
    sender: state.user?.name || 'Друг'
  };
}

function wireWatchPartyConnection(conn) {
  watchPartyState.conns.push(conn);
  conn.on('open', () => {
    updateWatchPartyUI(`Подключён участник · синхронизация активна`);
    if (watchPartyState.isHost) {
      conn.send({ type: 'wp_sync_full', payload: getWatchPartyPlaybackSnapshot() });
    }
  });
  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    handleIncomingWatchPartyMessage(msg, conn);
  });
  conn.on('close', () => {
    watchPartyState.conns = watchPartyState.conns.filter(c => c !== conn);
    updateWatchPartyUI('Участник покинул комнату');
  });
}

function createWatchPartyRoom() {
  if (typeof window.Peer === 'undefined') {
    showToast('P2P-модуль ещё загружается, попробуй через секунду');
    return;
  }
  leaveWatchPartyRoom(false);
  const roomId = 'wp-' + Math.random().toString(36).slice(2, 8);
  updateWatchPartyUI('Создаём комнату Watch Party...');
  const peer = new window.Peer(roomId);
  watchPartyState.peer = peer;
  watchPartyState.isHost = true;

  peer.on('open', (id) => {
    const code = `WP:${id}`;
    watchPartyState.roomCode = code;
    const inp = document.getElementById('watchPartyCodeInput');
    if (inp) inp.value = code;
    updateWatchPartyUI(`Комната открыта (${code}). Отправь код другу — вы будете смотреть синхронно!`);
    try { navigator.clipboard.writeText(code); } catch (e) {}
    showToast(`Комната ${code} создана и скопирована!`);
  });
  peer.on('connection', wireWatchPartyConnection);
  peer.on('error', () => {
    updateWatchPartyUI('Ошибка P2P-подключения. Попробуй создать комнату ещё раз.');
  });
}

function joinWatchPartyRoom() {
  const raw = (document.getElementById('watchPartyCodeInput')?.value || '').trim();
  const targetId = raw.replace(/^WP:/i, '').trim();
  if (!targetId) {
    showToast('Вставь код комнаты друга (например WP:wp-abc123)');
    return;
  }
  if (typeof window.Peer === 'undefined') {
    showToast('P2P-модуль недоступен');
    return;
  }
  leaveWatchPartyRoom(false);
  updateWatchPartyUI(`Подключаемся к комнате WP:${targetId}...`);
  const peer = new window.Peer();
  watchPartyState.peer = peer;
  watchPartyState.isHost = false;
  watchPartyState.roomCode = `WP:${targetId}`;

  peer.on('open', () => {
    const conn = peer.connect(targetId);
    wireWatchPartyConnection(conn);
  });
  peer.on('error', () => {
    updateWatchPartyUI('Не удалось найти комнату — проверь код у друга.');
  });
}

function copyWatchPartyCode() {
  const code = document.getElementById('watchPartyCodeInput')?.value || watchPartyState.roomCode;
  if (!code) { showToast('Сначала создай комнату Watch Party'); return; }
  try { navigator.clipboard.writeText(code); showToast(`Код ${code} скопирован`); } catch (e) {}
}

function leaveWatchPartyRoom(notify = true) {
  watchPartyState.conns.forEach(c => { try { c.close(); } catch (e) {} });
  watchPartyState.conns = [];
  if (watchPartyState.peer) {
    try { watchPartyState.peer.destroy(); } catch (e) {}
    watchPartyState.peer = null;
  }
  watchPartyState.roomCode = '';
  watchPartyState.isHost = false;
  updateWatchPartyUI('Синхронизирует Play, Pause, перемотку и смену серий напрямую между друзьями (WebRTC).');
  if (notify) showToast('Ты вышел из Watch Party');
}

function syncWatchPartyFromLocalAction(actionType) {
  if (watchPartyState.applyingRemote) return;
  const openConns = watchPartyState.conns.filter(c => c.open);
  if (!openConns.length) return;
  const now = Date.now();
  if (actionType === 'seek' && now - watchPartyState.lastBroadcastTs < 250) return;
  watchPartyState.lastBroadcastTs = now;
  const snap = getWatchPartyPlaybackSnapshot();
  openConns.forEach(c => {
    try { c.send({ type: 'wp_action', action: actionType, payload: snap }); } catch (e) {}
  });
}

function handleIncomingWatchPartyMessage(msg, fromConn) {
  const payload = msg.payload || {};
  // Relay if host has multiple guests
  if (watchPartyState.isHost) {
    watchPartyState.conns.forEach(c => {
      if (c !== fromConn && c.open) {
        try { c.send(msg); } catch (e) {}
      }
    });
  }

  watchPartyState.applyingRemote = true;
  setTimeout(() => { watchPartyState.applyingRemote = false; }, 650);

  const who = payload.sender || 'Друг';
  if (payload.anime && (!state.currentAnime || state.currentAnime.id !== payload.anime.id)) {
    openAnimePlayer(payload.anime, payload.episode || 1, Math.floor(payload.time || 0));
    updateWatchPartyUI(`${who} открыл «${payload.anime.title}» (Серия ${payload.episode || 1})`);
    return;
  }
  if (payload.episode && payload.episode !== state.currentEpisode) {
    selectEpisode(payload.episode, Math.floor(payload.time || 0), true);
    updateWatchPartyUI(`${who} переключил на Серию ${payload.episode}`);
    return;
  }

  const isExt = state.activeVoiceSource !== 'anilibria';
  const video = document.getElementById('animeVideoElement');
  if (isExt) {
    if (Number.isFinite(payload.time) && Math.abs((state.kodikCurrentTime || 0) - payload.time) > 2.2) {
      sendKodikCommand('seek', { seconds: Math.round(payload.time) });
    }
    if (msg.action === 'pause' || payload.paused) sendKodikCommand('pause');
    else if (msg.action === 'play') sendKodikCommand('play');
  } else if (video) {
    if (Number.isFinite(payload.time) && Math.abs((video.currentTime || 0) - payload.time) > 1.8) {
      try { video.currentTime = payload.time; } catch (e) {}
    }
    if (msg.action === 'pause' || payload.paused) {
      if (!video.paused) video.pause();
    } else if (msg.action === 'play' || !payload.paused) {
      if (video.paused) video.play().catch(() => {});
    }
  }
  const actMap = { play: 'нажал Play', pause: 'поставил паузу', seek: `перемотал на ${formatClockTime(payload.time)}` };
  updateWatchPartyUI(`${who} ${actMap[msg.action] || 'синхронизировал просмотр'}`);
}

// -------------------------------------------------------------------------
// 4. MANUAL EPISODE WATCHED CHECKMARKS & WATCH TIME STATS
// -------------------------------------------------------------------------
function isEpisodeMarkedWatched(animeId, epNum) {
  const arr = state.watchedEpisodes?.[animeId];
  return Array.isArray(arr) && arr.includes(Number(epNum));
}

function markEpisodeWatched(animeId, epNum, silent = false) {
  if (!animeId || !epNum) return;
  if (!state.watchedEpisodes) state.watchedEpisodes = {};
  const list = Array.isArray(state.watchedEpisodes[animeId]) ? state.watchedEpisodes[animeId] : [];
  const n = Number(epNum);
  if (!list.includes(n)) {
    list.push(n);
    list.sort((a, b) => a - b);
    state.watchedEpisodes[animeId] = list;
    saveUserScopedData();
    if (state.currentAnime?.id === animeId) {
      updateEpisodesProgressReadout();
    }
    if (!silent) showToast(`Серия ${n} отмечена как просмотренная`);
  }
}

function toggleEpisodeWatched(animeId, epNum) {
  if (!animeId || !epNum) return;
  if (!state.watchedEpisodes) state.watchedEpisodes = {};
  const list = Array.isArray(state.watchedEpisodes[animeId]) ? [...state.watchedEpisodes[animeId]] : [];
  const n = Number(epNum);
  const idx = list.indexOf(n);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(n);
  list.sort((a, b) => a - b);
  state.watchedEpisodes[animeId] = list;
  saveUserScopedData();
  renderEpisodesRibbon(getCurrentTotalEpisodes(), state.currentEpisode);
  updateEpisodesProgressReadout();
}

function toggleEpisodeMarkMode() {
  state.episodeMarkMode = !state.episodeMarkMode;
  const btn = document.getElementById('epMarkModeBtn');
  if (btn) {
    btn.className = state.episodeMarkMode
      ? 'px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[11px] font-bold transition-colors cursor-pointer'
      : 'px-2.5 py-1 rounded-lg bg-dark-800 hover:bg-white/10 border border-white/10 text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer';
    btn.textContent = state.episodeMarkMode ? 'Готово (отметка)' : 'Отметить серии';
  }
  if (state.episodeMarkMode) showToast('Кликай по сериям, чтобы отметить или снять просмотр');
  renderEpisodesRibbon(getCurrentTotalEpisodes(), state.currentEpisode);
}

function updateEpisodesProgressReadout() {
  const el = document.getElementById('episodesProgressReadout');
  if (!el || !state.currentAnime) return;
  const total = getCurrentTotalEpisodes();
  const marked = Array.isArray(state.watchedEpisodes?.[state.currentAnime.id])
    ? state.watchedEpisodes[state.currentAnime.id].filter(n => n <= total).length
    : 0;
  const rawAvg = Number(state.currentAnime.avgDuration) || 24;
  const avgMin = (rawAvg >= 1 && rawAvg <= 180) ? rawAvg : 24;
  const leftEps = Math.max(0, total - marked);
  const leftMins = leftEps * avgMin;
  const hrs = Math.floor(leftMins / 60);
  const mins = leftMins % 60;
  if (marked === 0) {
    el.textContent = total > 1 ? `Всего ~${Math.round((total * avgMin) / 60 * 10) / 10} ч` : '';
  } else if (leftEps === 0) {
    el.textContent = `Просмотрено все ${total} из ${total} эп.`;
  } else {
    el.textContent = `Просмотрено ${marked}/${total} · Осталось ~${hrs ? hrs + ' ч ' : ''}${mins} мин`;
  }
}

function computeTotalWatchHours() {
  let totalMinutes = 0;
  const countedIds = new Set();

  // 1. Explicitly marked watched episodes
  Object.entries(state.watchedEpisodes || {}).forEach(([id, eps]) => {
    if (!Array.isArray(eps) || !eps.length) return;
    countedIds.add(id);
    const anime = getAnimeById(id);
    const rawDur = Number(anime?.avgDuration) || 24;
    const dur = (rawDur >= 1 && rawDur <= 180) ? rawDur : 24;
    totalMinutes += eps.length * dur;
  });

  // 2. Completed titles in MyList not already counted via episodes
  Object.values(state.myList || {}).forEach(a => {
    if (a?.userStatus === 'completed' && !countedIds.has(a.id)) {
      countedIds.add(a.id);
      const rawDur = Number(a.avgDuration) || 24;
      const dur = (rawDur >= 1 && rawDur <= 180) ? rawDur : 24;
      totalMinutes += (Number(a.episodes) || 12) * dur;
    }
  });

  // 3. Watch history seconds for non-counted titles
  Object.values(state.watchHistory || {}).forEach(h => {
    if (h?.anime?.id && !countedIds.has(h.anime.id)) {
      const ep = Math.max(0, (Number(h.episode) || 1) - 1);
      totalMinutes += ep * 24 + Math.round((Number(h.time) || 0) / 60);
    }
  });

  const hours = totalMinutes / 60;
  if (hours < 1) return `${totalMinutes} мин`;
  return `${hours.toFixed(hours >= 100 ? 0 : 1)} ч`;
}

// -------------------------------------------------------------------------
// 5. STREAMING SHELVES ON HOME & SHIMMER SKELETONS
// -------------------------------------------------------------------------
function renderCatalogSkeletons(count = 10) {
  const grid = document.getElementById('animeCatalogGrid');
  if (!grid) return;
  let html = '';
  for (let i = 0; i < count; i++) {
    html += `
      <div class="rounded-2xl overflow-hidden bg-dark-900/90 border border-white/[0.06]">
        <div class="skeleton-box aspect-[2/3] w-full"></div>
        <div class="p-3.5 space-y-2">
          <div class="skeleton-box h-3.5 w-4/5 rounded-md"></div>
          <div class="skeleton-box h-2.5 w-1/2 rounded-md"></div>
        </div>
      </div>
    `;
  }
  grid.innerHTML = html;
}

function scrollShelfTrack(trackId, dir) {
  const el = document.getElementById(trackId);
  if (!el) return;
  el.scrollBy({ left: dir * Math.max(380, el.clientWidth * 0.72), behavior: 'smooth' });
}

function renderShelfTrack(trackId, items, badgeFn = null) {
  const track = document.getElementById(trackId);
  if (!track || !items.length) return;
  track.innerHTML = items.map(anime => {
    registerAnime(anime);
    const safeId = escapeHtml(anime.id);
    const title = escapeHtml(getAnimeDisplayTitle(anime));
    const badge = badgeFn ? badgeFn(anime) : '';
    const isFreshOngoing = Boolean(anime.isOngoing && !isClassicRedubRelease(anime) && anime.malId);
    const airingEntry = isFreshOngoing && typeof getCachedAiringEntry === 'function' ? getCachedAiringEntry(anime.malId) : null;
    const airingCompact = airingEntry && typeof formatAiringCountdown === 'function' ? formatAiringCountdown(airingEntry, false) : '';
    const shelfBadgeHtml = isFreshOngoing
      ? `<div class="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 text-[11px] font-semibold truncate">
           <span data-airing-mal="${anime.malId}" class="airing-countdown-inline inline-flex items-center gap-1 text-emerald-300 font-bold tabular-nums truncate">
             <span class="airing-pulse-dot w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
             <span class="airing-countdown-text truncate">${escapeHtml(airingCompact || badge || 'Онгоинг')}</span>
           </span>
         </div>`
      : (badge ? `<div class="absolute bottom-2 left-2 right-2 text-[11px] font-semibold text-emerald-300 truncate">${escapeHtml(badge)}</div>` : '');
    return `
      <article onclick="openAnimeById('${safeId}')" class="shelf-card anime-card group cursor-pointer">
        <div class="card-surface">
          <div class="card-poster-wrap relative aspect-[2/3] bg-dark-800 overflow-hidden">
            <img src="${escapeHtml(anime.poster || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="${title}" loading="lazy" decoding="async" class="card-poster-img w-full h-full object-cover" />
            <div class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/25 to-transparent"></div>
            ${anime.rating ? `<div class="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/85 text-amber-300 text-[11px] font-bold tabular-nums shadow">★ ${escapeHtml(anime.rating)}</div>` : ''}
            ${shelfBadgeHtml}
          </div>
          <div class="p-2.5 space-y-0.5">
            <h3 class="font-display font-bold text-xs text-white line-clamp-1 group-hover:text-brand-300 transition-colors">${title}</h3>
            <div class="text-[11px] text-zinc-400 truncate tabular-nums">${[anime.year, anime.episodes ? anime.episodes + ' эп.' : ''].filter(Boolean).join(' · ')}</div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

async function loadHomeStreamingShelves() {
  // Shelf 1: Today's fresh ongoing releases from real AniLibria schedule
  try {
    const sched = state.scheduleWeekData || await fetchAniLibriaJson('/anime/schedule/week', 5500);
    if (Array.isArray(sched) && sched.length) {
      state.scheduleWeekData = sched;
      const todayIso = getCurrentIsoWeekday();
      const todayItems = sched
        .filter(e => e?.release && Number(e.release.publish_day?.value) === todayIso)
        .map(e => ({ anime: normalizeRelease(e.release), ep: e.published_release_episode?.ordinal || e.next_release_episode_number, isToday: true }))
        .filter(x => x.anime && !isClassicRedubRelease(x.anime));

      const seenIds = new Set(todayItems.map(x => x.anime.id));
      const recentExtra = sched
        .filter(e => e?.release && e.published_release_episode)
        .map(e => ({ anime: normalizeRelease(e.release), ep: e.published_release_episode?.ordinal, isToday: false }))
        .filter(x => x.anime && !isClassicRedubRelease(x.anime) && !seenIds.has(x.anime.id));

      const combined = [...todayItems, ...recentExtra].slice(0, 10);

      if (combined.length) {
        const metaMap = new Map(combined.map(x => [x.anime.id, x]));
        const sub = document.getElementById('shelfTodaySubtitle');
        if (sub) sub.textContent = todayItems.length ? `${WEEKDAYS_META[todayIso - 1].name} и свежие серии недели` : 'Свежие серии этой недели';
        renderShelfTrack('shelfTodayTrack', combined.map(x => x.anime), (a) => {
          const m = metaMap.get(a.id);
          if (!m) return 'Новая серия';
          return m.isToday
            ? (m.ep ? `Сегодня · Серия ${m.ep}` : 'Сегодня')
            : (m.ep ? `Серия ${m.ep}` : 'На этой неделе');
        });
        document.getElementById('shelfTodaySection')?.classList.remove('hidden');
        if (typeof fetchAiringCountdownsForAnimes === 'function') {
          fetchAiringCountdownsForAnimes(combined.map(x => x.anime));
        }
      }
    }
  } catch (e) {}

  // Shelf 2: Completed masterpieces across the FULL 15 000+ anime database
  try {
    const yTop = await fetchYaniJson('/anime?limit=18&status=released&sort=top', 5500);
    let items = Array.isArray(yTop)
      ? yTop.map(normalizeYaniAnime).filter(a => a && !a.isOngoing && !a.isAnnouncement && a.poster !== POSTER_FALLBACK_SVG).slice(0, 12)
      : [];
    if (!items.length) {
      const completedRaw = await fetchAniLibriaJson('/anime/catalog/releases?page=1&limit=20&f[publish_statuses]=IS_NOT_ONGOING&f[sorting]=RATING_DESC', 5500);
      items = (Array.isArray(completedRaw?.data) ? completedRaw.data : [])
        .map(normalizeRelease)
        .filter(a => a && !a.isOngoing && a.poster !== POSTER_FALLBACK_SVG)
        .slice(0, 12);
    }
    if (items.length) {
      renderShelfTrack('shelfCompletedTrack', items, (a) => a.episodes ? `${a.episodes} эп. · Завершён` : 'Завершён');
      document.getElementById('shelfCompletedSection')?.classList.remove('hidden');
    }
  } catch (e) {}
}

// -------------------------------------------------------------------------
// 6. SMART EVENING PICKER ("ЧТО ПОСМОТРЕТЬ СЕГОДНЯ?")
// -------------------------------------------------------------------------
const eveningPickerState = { len: 'short', status: 'completed', mood: 'any' };

function toggleSmartEveningPopover(e) {
  if (e) e.stopPropagation();
  const card = document.getElementById('omikujiPopoverCard');
  if (!card) return;
  const willOpen = card.classList.contains('hidden');
  document.getElementById('themeMiniMenuDropdown')?.classList.add('hidden');
  closeHeaderMiniMenu();
  card.classList.toggle('hidden');
  if (willOpen) runSmartEveningPicker(false);
}

function setEveningFilter(type, value) {
  eveningPickerState[type] = value;
  const attr = type === 'len' ? 'data-ev-len' : type === 'status' ? 'data-ev-status' : 'data-ev-mood';
  document.querySelectorAll(`[${attr}]`).forEach(btn => {
    const active = btn.getAttribute(attr) === value;
    btn.className = active
      ? 'ev-chip px-2.5 py-1 rounded-lg bg-brand-600 text-white text-[11px] font-bold cursor-pointer'
      : 'ev-chip px-2.5 py-1 rounded-lg bg-white/[0.06] text-zinc-300 text-[11px] font-semibold cursor-pointer';
  });
  runSmartEveningPicker(false);
}

async function runSmartEveningPicker(shuffle = false) {
  const box = document.getElementById('smartEveningResults');
  if (!box) return;
  box.innerHTML = `<div class="py-4 text-center text-xs text-zinc-400">Подбираем реальные тайтлы...</div>`;

  const moodKeywords = {
    action: ['экшен', 'боевик', 'сёнен', 'приключения'],
    fantasy: ['фэнтези', 'магия', 'исэкай'],
    thriller: ['триллер', 'детектив', 'психолог', 'фантастика'],
    cozy: ['романтика', 'повседневность', 'комедия', 'драма']
  };

  const pool = [...state.catalog, ...FALLBACK_CATALOG];
  const uniqueMap = new Map();
  pool.forEach(a => { if (a?.id) uniqueMap.set(a.id, a); });

  if (eveningPickerState.status === 'completed') {
    const yExtra = await fetchYaniJson('/anime?limit=30&status=released&sort=top', 4500);
    (Array.isArray(yExtra) ? yExtra : []).map(normalizeYaniAnime).forEach(a => {
      if (a?.id) uniqueMap.set(a.id, a);
    });
  }

  let list = Array.from(uniqueMap.values()).filter(a => {
    if (eveningPickerState.status === 'completed' && a.isOngoing) return false;
    const eps = Number(a.episodes) || 0;
    if (eveningPickerState.len === 'short' && eps > 13) return false;
    if (eveningPickerState.len === 'mid' && (eps < 14 || eps > 26)) return false;
    if (eveningPickerState.mood !== 'any') {
      const kws = moodKeywords[eveningPickerState.mood] || [];
      const gs = (a.genres || []).join(' ').toLowerCase();
      if (!kws.some(k => gs.includes(k))) return false;
    }
    return true;
  });

  if (!list.length) {
    box.innerHTML = `<div class="py-4 text-center text-xs text-zinc-400">Под такие строгие фильтры сейчас нет совпадений — попробуй «Любой вайб» или «Любая длина».</div>`;
    return;
  }

  list.sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0));
  if (shuffle && list.length > 3) {
    const topSlice = list.slice(0, Math.min(18, list.length));
    for (let i = topSlice.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [topSlice[i], topSlice[j]] = [topSlice[j], topSlice[i]];
    }
    list = topSlice;
  }

  const picks = list.slice(0, 3);
  box.innerHTML = picks.map(a => {
    registerAnime(a);
    const safeId = escapeHtml(a.id);
    return `
      <div onclick="document.getElementById('omikujiPopoverCard').classList.add('hidden'); openAnimeById('${safeId}');" class="p-2 rounded-xl bg-dark-800 hover:bg-dark-700 border border-white/10 hover:border-brand-500/50 flex items-center gap-3 cursor-pointer transition-colors group">
        <img src="${escapeHtml(a.poster || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-10 h-14 rounded-lg object-cover shrink-0" />
        <div class="min-w-0 flex-1">
          <div class="text-xs font-bold text-white truncate group-hover:text-brand-300">${escapeHtml(getAnimeDisplayTitle(a))}</div>
          <div class="text-[11px] text-amber-300 font-semibold tabular-nums mt-0.5">${a.rating ? '★ ' + escapeHtml(a.rating) + ' · ' : ''}${a.episodes ? a.episodes + ' эп.' : ''}${a.year ? ' · ' + a.year : ''}</div>
          <div class="text-[11px] text-zinc-400 truncate">${escapeHtml((a.genres || []).slice(0, 2).join(', '))}</div>
        </div>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------------------
// 7. REAL SHIKIMORI & MAL XML LIST IMPORT
// -------------------------------------------------------------------------
async function importShikimoriUserList() {
  const inp = document.getElementById('shikiNicknameInput');
  const statusEl = document.getElementById('shikiImportStatus');
  const btn = document.getElementById('shikiImportBtn');
  const nick = (inp?.value || '').trim();
  if (!nick) {
    showToast('Введи никнейм пользователя на Shikimori');
    return;
  }

  if (btn) btn.disabled = true;
  if (statusEl) {
    statusEl.classList.remove('hidden');
    statusEl.textContent = `Ищем профиль «${nick}» на Shikimori...`;
  }

  try {
    const uRes = await fetch(`https://shikimori.io/api/users/${encodeURIComponent(nick)}`, {
      headers: { Accept: 'application/json' }
    });
    if (!uRes.ok) throw new Error(uRes.status === 404 ? 'Пользователь не найден на Shikimori' : `HTTP ${uRes.status}`);
    const userObj = await uRes.json();
    if (!userObj?.id) throw new Error('Некорректный ответ Shikimori');

    if (statusEl) statusEl.textContent = `Профиль найден (@${userObj.nickname}). Загружаем список аниме...`;

    const rRes = await fetch(`https://shikimori.io/api/users/${encodeURIComponent(userObj.id)}/anime_rates?limit=200`, {
      headers: { Accept: 'application/json' }
    });
    if (!rRes.ok) throw new Error('Список скрыт настройками приватности или недоступен');
    const rates = await rRes.json();
    if (!Array.isArray(rates) || !rates.length) {
      if (statusEl) statusEl.textContent = 'Список аниме у этого профиля пуст.';
      if (btn) btn.disabled = false;
      return;
    }

    const statusMap = {
      watching: 'watching',
      rewatching: 'watching',
      planned: 'planned',
      on_hold: 'planned',
      completed: 'completed'
    };

    let imported = 0;
    rates.forEach(rate => {
      const mapped = statusMap[rate.status];
      const a = rate.anime;
      if (!mapped || !a) return;
      const malId = Number(a.id) || null;
      const existingByMal = malId ? Array.from(animeRegistry.values()).find(x => Number(x.malId) === malId) : null;
      const itemId = existingByMal ? existingByMal.id : `shiki_${a.id}`;
      const poster = a.image?.original ? `https://shikimori.io${a.image.original}` : POSTER_FALLBACK_SVG;
      const year = a.aired_on ? parseInt(String(a.aired_on).slice(0, 4), 10) : null;

      const animeObj = registerAnime(Object.assign({
        id: itemId,
        releaseId: existingByMal?.releaseId || null,
        malId,
        title: a.russian || a.name || 'Без названия',
        altTitle: a.name || '',
        year,
        type: (a.kind || 'tv').toUpperCase(),
        episodes: a.episodes || a.episodes_aired || null,
        rating: a.score && Number(a.score) > 0 ? Number(a.score).toFixed(2) : '',
        ratingSource: 'Shiki',
        shikiRating: Number(a.score) || 0,
        genres: existingByMal?.genres || ['Shikimori'],
        poster: existingByMal?.poster || poster,
        desc: existingByMal?.desc || '',
        isOngoing: a.status === 'ongoing'
      }, existingByMal || {}));

      state.myList[animeObj.id] = { ...animeObj, userStatus: mapped, addedAt: Date.now() };
      if (Number(rate.episodes) > 0) {
        const epsArr = [];
        for (let i = 1; i <= Number(rate.episodes); i++) epsArr.push(i);
        state.watchedEpisodes[animeObj.id] = epsArr;
      }
      imported++;
    });

    saveUserScopedData();
    syncMyListBadge();
    renderUserCollection();
    renderCatalogGrid();

    if (statusEl) statusEl.textContent = `Успешно импортировано ${imported} тайтлов из профиля @${userObj.nickname}!`;
    showToast(`Импортировано ${imported} аниме с Shikimori!`);
  } catch (err) {
    if (statusEl) statusEl.textContent = `Ошибка импорта: ${err.message}`;
    showToast(`Не удалось импортировать с Shikimori: ${err.message}`);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function importMalXmlList(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parser = new DOMParser();
      const xml = parser.parseFromString(String(reader.result || ''), 'text/xml');
      const nodes = Array.from(xml.querySelectorAll('anime'));
      if (!nodes.length) throw new Error('В XML не найдены теги <anime>');

      const stMap = {
        Watching: 'watching',
        Completed: 'completed',
        'Plan to Watch': 'planned',
        'On-Hold': 'planned'
      };
      let imported = 0;
      nodes.forEach(node => {
        const rawSt = node.querySelector('my_status')?.textContent?.trim() || '';
        const mapped = stMap[rawSt];
        if (!mapped) return;
        const malId = Number(node.querySelector('series_animedb_id')?.textContent) || null;
        const title = node.querySelector('series_title')?.textContent?.trim() || 'Без названия';
        const epsTotal = Number(node.querySelector('series_episodes')?.textContent) || null;
        const epsWatched = Number(node.querySelector('my_watched_episodes')?.textContent) || 0;
        const existing = malId ? Array.from(animeRegistry.values()).find(x => Number(x.malId) === malId) : null;
        const id = existing ? existing.id : `mal_${malId || imported}`;

        const animeObj = registerAnime(Object.assign({
          id,
          releaseId: existing?.releaseId || null,
          malId,
          title,
          altTitle: title,
          episodes: epsTotal,
          poster: existing?.poster || POSTER_FALLBACK_SVG,
          genres: existing?.genres || ['MAL']
        }, existing || {}));

        state.myList[animeObj.id] = { ...animeObj, userStatus: mapped, addedAt: Date.now() };
        if (epsWatched > 0) {
          state.watchedEpisodes[animeObj.id] = Array.from({ length: epsWatched }, (_, i) => i + 1);
        }
        imported++;
      });

      saveUserScopedData();
      syncMyListBadge();
      renderUserCollection();
      renderCatalogGrid();
      const statusEl = document.getElementById('shikiImportStatus');
      if (statusEl) {
        statusEl.classList.remove('hidden');
        statusEl.textContent = `Импортировано ${imported} тайтлов из XML-файла!`;
      }
      showToast(`Импортировано ${imported} тайтлов из MAL XML`);
    } catch (e) {
      showToast(`Ошибка разбора XML: ${e.message}`);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// -------------------------------------------------------------------------
// 8. COMMAND PALETTE (CTRL + K / CMD + K)
// -------------------------------------------------------------------------
let cmdPaletteItems = [];
let cmdPaletteIdx = 0;
let cmdPaletteSearchTimer = null;

function openCommandPalette() {
  const modal = document.getElementById('commandPaletteModal');
  const inp = document.getElementById('cmdPaletteInput');
  if (!modal) return;
  modal.classList.remove('hidden');
  if (inp) {
    inp.value = '';
    setTimeout(() => inp.focus(), 20);
  }
  handleCommandPaletteInput('');
}

function closeCommandPalette() {
  animateCloseModal('commandPaletteModal');
}

function getStaticCommandActions() {
  const actions = [
    { group: 'Навигация', title: 'Каталог аниме', sub: 'Главная витрина и фильтры', run: () => navigateTo('home') },
    { group: 'Навигация', title: 'Календарь выходов', sub: 'Актуальное расписание онгоингов AniLibria', run: () => navigateTo('calendar') },
    { group: 'Навигация', title: 'Мой список аниме', sub: 'Смотрю, В планах, Просмотрено', run: () => { navigateTo('home'); switchFeedTab('mylist'); } },
    { group: 'Навигация', title: 'Подбор ИИ по вайбу', sub: 'Поиск по тропам и исключениям', run: () => navigateTo('ai') },
    { group: 'Навигация', title: 'Персональный Тир-лист', sub: 'Ранги S / A / B / C с экспортом в PNG', run: () => navigateTo('tierlist') },
    { group: 'Навигация', title: 'Студия дизайна и плеера', sub: '52 темы, авто-скип ОП, радио, озвучка по умолчанию', run: () => navigateTo('settings') },
    { group: 'Действия', title: 'Снег поверх всех тем и поиска (вкл/выкл)', sub: 'Плавный 60 FPS снег на любой теме', dot: '#e2e8f0', run: () => toggleGlobalSnowOverlay() },
    { group: 'Действия', title: 'Фоновый HD-трейлер на главном баннере (вкл/выкл)', sub: 'Беззвучный трейлер на фоне Hero-премьеры', run: () => { if (typeof toggleHeroAutoTrailer === 'function') toggleHeroAutoTrailer(); } },
    { group: 'Действия', title: 'Приглушать свет в зале при просмотре (вкл/выкл)', sub: 'Режим Cinema Dim в плеере (клавиша L)', run: () => { if (typeof updatePlayerPreference === 'function') { updatePlayerPreference('cinemaDim', !(state.siteSettings.cinemaDim !== false)); syncSettingsUI(); } } },
    { group: 'Действия', title: 'Импорт списка с Shikimori / MAL', sub: 'Перенести просмотренное за 1 клик', run: () => { navigateTo('profile'); switchProfileTab('auth'); } },
    { group: 'Действия', title: 'Включить / выключить живое радио', sub: 'Nightwave Plaza / LISTEN.moe', run: () => toggleLofiRadio() },
    { group: 'Действия', title: 'Озвучка по умолчанию: AniDUB', sub: 'Автовыбор AniDUB в плеере', run: () => { updatePlayerPreference('preferredVoice', 'anidub'); syncSettingsUI(); } },
    { group: 'Действия', title: 'Озвучка по умолчанию: AniLibria HLS', sub: 'Прямой поток 1080p с Амбилайтом', run: () => { updatePlayerPreference('preferredVoice', 'anilibria'); syncSettingsUI(); } },
    { group: 'Действия', title: 'Включить вечерний лаунж', sub: 'Тёплая атмосфера заката', run: () => activateEveningVibePreset() }
  ];

  Object.entries(DESIGN_THEMES || {}).forEach(([key, t]) => {
    actions.push({
      group: 'Темы оформления',
      title: `Тема: ${t.name}`,
      sub: t.desc || t.short,
      dot: t.dot,
      run: () => applySeasonTheme(key, true)
    });
  });

  return actions;
}

function renderCommandPaletteList(items) {
  cmdPaletteItems = items;
  cmdPaletteIdx = 0;
  const box = document.getElementById('cmdPaletteResults');
  if (!box) return;
  if (!items.length) {
    box.innerHTML = `<div class="py-8 text-center text-xs text-zinc-400">Ничего не найдено</div>`;
    return;
  }

  let lastGroup = '';
  box.innerHTML = items.map((item, idx) => {
    const header = item.group !== lastGroup
      ? `<div class="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">${escapeHtml(item.group)}</div>`
      : '';
    lastGroup = item.group;
    return `
      ${header}
      <button
        type="button"
        data-cmd-idx="${idx}"
        data-selected="${idx === 0}"
        onmouseenter="setCommandPaletteSelected(${idx})"
        onclick="executeCommandPaletteItem(${idx})"
        class="cmd-item w-full flex items-center gap-3 px-3 py-2 rounded-xl border border-transparent text-left transition-colors cursor-pointer"
      >
        ${item.poster
          ? `<img src="${escapeHtml(item.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-8 h-11 rounded-md object-cover shrink-0" />`
          : item.dot
            ? `<span class="w-3 h-3 rounded-full shrink-0 ml-1" style="background:${escapeHtml(item.dot)}"></span>`
            : `<span class="w-7 h-7 rounded-lg bg-white/[0.06] flex items-center justify-center text-brand-400 text-xs font-bold shrink-0">→</span>`}
        <div class="min-w-0 flex-1">
          <div class="text-xs font-bold text-white truncate">${escapeHtml(item.title)}</div>
          <div class="text-[11px] text-zinc-400 truncate">${escapeHtml(item.sub || '')}</div>
        </div>
      </button>
    `;
  }).join('');
}

function setCommandPaletteSelected(idx) {
  cmdPaletteIdx = Math.max(0, Math.min(cmdPaletteItems.length - 1, idx));
  document.querySelectorAll('#cmdPaletteResults .cmd-item').forEach((el, i) => {
    const sel = i === cmdPaletteIdx;
    el.setAttribute('data-selected', sel ? 'true' : 'false');
    if (sel) el.scrollIntoView({ block: 'nearest' });
  });
}

function executeCommandPaletteItem(idx) {
  const item = cmdPaletteItems[idx];
  if (!item) return;
  closeCommandPalette();
  item.run();
}

function handleCommandPaletteKeydown(e) {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    setCommandPaletteSelected((cmdPaletteIdx + 1) % Math.max(1, cmdPaletteItems.length));
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    setCommandPaletteSelected((cmdPaletteIdx - 1 + cmdPaletteItems.length) % Math.max(1, cmdPaletteItems.length));
  } else if (e.key === 'Enter') {
    e.preventDefault();
    executeCommandPaletteItem(cmdPaletteIdx);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeCommandPalette();
  }
}

function handleCommandPaletteInput(rawQuery) {
  const q = String(rawQuery || '').trim().toLowerCase();
  const allActions = getStaticCommandActions();
  const matchedActions = q
    ? allActions.filter(a => a.title.toLowerCase().includes(q) || (a.sub || '').toLowerCase().includes(q)).slice(0, 8)
    : allActions.slice(0, 9);

  // Instant local anime matches
  const localAnime = q
    ? Array.from(animeRegistry.values())
        .filter(a => (a.title || '').toLowerCase().includes(q) || (a.altTitle || '').toLowerCase().includes(q))
        .slice(0, 5)
        .map(a => ({
          group: 'Аниме',
          title: getAnimeDisplayTitle(a),
          sub: [a.year, a.rating ? '★ ' + a.rating : '', (a.genres || []).slice(0, 2).join(', ')].filter(Boolean).join(' · '),
          poster: a.poster,
          run: () => openAnimePlayer(a)
        }))
    : [];

  renderCommandPaletteList([...localAnime, ...matchedActions]);

  clearTimeout(cmdPaletteSearchTimer);
  if (q.length >= 2) {
    cmdPaletteSearchTimer = setTimeout(async () => {
      const inp = document.getElementById('cmdPaletteInput');
      if (!inp || inp.value.trim().toLowerCase() !== q) return;
      const yRaw = await fetchYaniJson(`/anime?q=${encodeURIComponent(q)}&limit=8`, 4500);
      const found = (Array.isArray(yRaw) ? yRaw : [])
        .map(normalizeYaniAnime)
        .filter(Boolean)
        .slice(0, 6)
        .map(a => ({
          group: 'Аниме (Полная база)',
          title: getAnimeDisplayTitle(a),
          sub: [a.year, a.rating ? '★ ' + a.rating : '', (a.genres || []).slice(0, 2).join(', ')].filter(Boolean).join(' · '),
          poster: a.poster,
          run: () => openAnimePlayer(a)
        }));
      if (inp.value.trim().toLowerCase() === q) {
        renderCommandPaletteList([...found, ...matchedActions]);
      }
    }, 240);
  }
}

// Global Ctrl+K / Cmd+K shortcut + click-outside Sleep Timer menu
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const modal = document.getElementById('commandPaletteModal');
    if (modal && !modal.classList.contains('hidden')) closeCommandPalette();
    else openCommandPalette();
  }
});

document.addEventListener('click', (e) => {
  const sleepMenu = document.getElementById('sleepTimerMenu');
  const sleepBtn = document.getElementById('hudSleepBtn');
  if (sleepMenu && !sleepMenu.contains(e.target) && sleepBtn && !sleepBtn.contains(e.target)) {
    sleepMenu.classList.add('hidden');
  }
});

// Initialize Cinema Pro features after DOM ready
window.addEventListener('DOMContentLoaded', () => {
  applyVideoColorFilter(state.siteSettings.videoFilter || 'normal', false);
  const vol = state.siteSettings.videoVolume ?? 100;
  const video = document.getElementById('animeVideoElement');
  const volSlider = document.getElementById('hudVolumeSlider');
  if (video) video.volume = Math.max(0, Math.min(1, vol / 100));
  if (volSlider) volSlider.value = String(vol);
  syncVolumeIconUI();
  updateProfileStatsUI();
  loadHomeStreamingShelves();
});
