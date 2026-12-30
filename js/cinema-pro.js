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
  { key: 'oled_cinema', label: 'OLED Кино' },
  { key: 'bright', label: 'Ярче' }
];

let isTimelineScrubbing = false;
let customHudIdleTimer = null;
let seekRippleTimers = { left: null, right: null };

function closeAllPlayerPopovers(exceptId = '') {
  ['playerOptionsPopover', 'upscalerPopover', 'cinemaSettingsPopover', 'sleepTimerMenu'].forEach(id => {
    if (id !== exceptId) document.getElementById(id)?.classList.add('hidden');
  });
}

function togglePlayerOptionsMenu(e) {
  if (e) e.stopPropagation();
  closeAllPlayerPopovers('playerOptionsPopover');
  document.getElementById('playerOptionsPopover')?.classList.toggle('hidden');
}

function toggleUpscalerPopover(e) {
  if (e) e.stopPropagation();
  closeAllPlayerPopovers('upscalerPopover');
  const pop = document.getElementById('upscalerPopover');
  if (pop) {
    pop.classList.toggle('hidden');
    if (!pop.classList.contains('hidden')) {
      revealCustomHudControls();
      if (window.KitsuneUpscaler) window.KitsuneUpscaler.renderOnce();
    }
  }
}

function toggleCinemaSettingsPopover(e) {
  if (e) e.stopPropagation();
  closeAllPlayerPopovers('cinemaSettingsPopover');
  const pop = document.getElementById('cinemaSettingsPopover');
  if (pop) {
    pop.classList.toggle('hidden');
    if (!pop.classList.contains('hidden')) {
      syncCinemaSettingsPopoverUI();
      revealCustomHudControls();
    }
  }
}

function selectCinemaQualityPill(q) {
  if (typeof selectPlayerQualityTier === 'function') {
    selectPlayerQualityTier(String(q));
    return;
  }
  const sel = document.getElementById('hlsQualitySelect');
  if (sel) sel.value = String(q);
  if (typeof changeHlsQuality === 'function') changeHlsQuality(String(q));
  syncCinemaSettingsPopoverUI();
}

function selectCinemaSpeedPill(rate) {
  const sel = document.getElementById('playbackSpeedSelect');
  if (sel) sel.value = String(rate);
  if (typeof changePlaybackSpeed === 'function') changePlaybackSpeed(String(rate));
  syncCinemaSettingsPopoverUI();
}

function syncCinemaSettingsPopoverUI() {
  const curQ = window.KitsuneUpscaler?.getActiveQualityTier?.()
    || document.getElementById('hlsQualitySelect')?.value
    || state.siteSettings.defaultQuality
    || '720';
  const curSpd = document.getElementById('playbackSpeedSelect')?.value || '1';
  const curFilter = state.siteSettings.videoFilter || 'normal';
  const tierInfo = window.KitsuneUpscaler?.qualityTiers?.[curQ];
  const chip = document.getElementById('hudQualityChipLabel');
  if (chip) chip.textContent = tierInfo ? tierInfo.shortLabel : `${curQ}p`;

  document.querySelectorAll('[data-quality-pill]').forEach(btn => {
    btn.classList.toggle('is-selected', btn.getAttribute('data-quality-pill') === String(curQ));
  });
  document.querySelectorAll('[data-quality-option]').forEach(btn => {
    btn.classList.toggle('is-selected', btn.getAttribute('data-quality-option') === String(curQ));
  });
  document.querySelectorAll('[data-speed-pill]').forEach(btn => {
    btn.classList.toggle('is-selected', parseFloat(btn.getAttribute('data-speed-pill')) === parseFloat(curSpd));
  });
  document.querySelectorAll('[data-vfilter-pill]').forEach(btn => {
    btn.classList.toggle('is-selected', btn.getAttribute('data-vfilter-pill') === curFilter);
  });

  const nightBtn = document.getElementById('hudSettingsNightAudioBtn');
  if (nightBtn) {
    const on = Boolean(state.siteSettings?.nightAudio);
    nightBtn.classList.toggle('is-selected', on);
    nightBtn.textContent = on ? 'Ночной звук: Вкл' : 'Ночной звук';
  }
  const ambiBtn = document.getElementById('hudSettingsAmbilightBtn');
  if (ambiBtn) {
    const on = state.siteSettings?.ambilight !== false;
    ambiBtn.classList.toggle('is-selected', on);
    ambiBtn.textContent = on ? 'Амбилайт: Вкл' : 'Амбилайт';
  }
}

function triggerPlayerSeekRipple(deltaSec) {
  const isRight = Number(deltaSec) >= 0;
  const el = document.getElementById(isRight ? 'playerSeekRippleRight' : 'playerSeekRippleLeft');
  const txt = document.getElementById(isRight ? 'playerSeekRightText' : 'playerSeekLeftText');
  if (!el) return;
  if (txt) txt.textContent = isRight ? `+${Math.abs(deltaSec)}с` : `-${Math.abs(deltaSec)}с`;
  el.classList.add('is-flashing');
  const key = isRight ? 'right' : 'left';
  clearTimeout(seekRippleTimers[key]);
  seekRippleTimers[key] = setTimeout(() => el.classList.remove('is-flashing'), 460);
}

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
    btn.textContent = `Цвет: ${found.label}`;
    btn.title = `Цветофильтр видео: ${found.label}`;
    btn.className = found.key !== 'normal'
      ? 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-xs text-amber-200 font-bold transition-colors cursor-pointer'
      : 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-white font-semibold transition-colors cursor-pointer';
  }
  syncCinemaSettingsPopoverUI();
  if (window.KitsuneUpscaler) window.KitsuneUpscaler.renderOnce();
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
  const isExt = !isNativeVideoVoiceSource();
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
  syncWatchPartyFromLocalAction(state.kodikPaused ? 'pause' : 'play');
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
  syncWatchPartyFromLocalAction('seek');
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
  syncWatchPartyFromLocalAction('seek');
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
  if (!hud || !isNativeVideoVoiceSource()) return;
  hud.classList.remove('hud-idle');
  clearTimeout(customHudIdleTimer);
  const video = document.getElementById('animeVideoElement');
  if (video && !video.paused && !isTimelineScrubbing) {
    customHudIdleTimer = setTimeout(() => {
      const anyPopoverOpen = ['sleepTimerMenu', 'upscalerPopover', 'cinemaSettingsPopover'].some(id => {
        const el = document.getElementById(id);
        return el && !el.classList.contains('hidden');
      });
      if (anyPopoverOpen) return;
      if (!video.paused && !isTimelineScrubbing) hud.classList.add('hud-idle');
    }, 2600);
  }
}

function syncCustomHudPlayState() {
  const video = document.getElementById('animeVideoElement');
  const btn = document.getElementById('hudPlayPauseBtn');
  const hud = document.getElementById('customVideoControls');
  const centerPlay = document.getElementById('playerCenterPlayEmblem');
  if (!video || !btn) return;
  const isNative = isNativeVideoVoiceSource();
  if (video.paused) {
    btn.innerHTML = `<svg class="w-4 h-4 fill-current translate-x-[0.5px]" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
    if (hud) {
      hud.classList.remove('hud-idle');
      hud.classList.add('hud-pinned');
    }
    if (centerPlay && isNative && video.readyState >= 1) centerPlay.classList.remove('hidden');
    if (typeof clearCinemaDim === 'function') clearCinemaDim();
  } else {
    btn.innerHTML = `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
    if (hud) hud.classList.remove('hud-pinned');
    if (centerPlay) centerPlay.classList.add('hidden');
    revealCustomHudControls();
    if (typeof scheduleCinemaDim === 'function') scheduleCinemaDim(1600);
  }
  syncWatchPartyFromLocalAction(video.paused ? 'pause' : 'play');
}

function toggleCustomVideoPlay() {
  const video = document.getElementById('animeVideoElement');
  if (!video || !isNativeVideoVoiceSource()) return;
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
  if (!video || !isNativeVideoVoiceSource()) return;
  const dur = video.duration || 9999;
  const target = Math.max(0, Math.min(dur, (video.currentTime || 0) + deltaSec));
  video.currentTime = target;
  syncCustomHudProgress();
  triggerPlayerSeekRipple(deltaSec);
  syncWatchPartyFromLocalAction('seek');
}

function handleCustomVideoSurfaceClick(e) {
  const video = document.getElementById('animeVideoElement');
  if (!video || !isNativeVideoVoiceSource()) return;
  const hud = document.getElementById('customVideoControls');
  if (hud && hud.contains(e.target)) return;
  revealFullscreenOverlay();
  revealCustomHudControls();
  toggleCustomVideoPlay();
}

function handleCustomVideoDoubleClick(e) {
  const video = document.getElementById('animeVideoElement');
  if (!video || !isNativeVideoVoiceSource()) return;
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
  if (!video || !isNativeVideoVoiceSource()) return;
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
  let chapterLabel = '';
  const op = state.activeEpisodeSkipData?.op;
  const ed = state.activeEpisodeSkipData?.ed;
  if (op && op.exact && sec >= op.start && sec <= op.stop) chapterLabel = 'Опенинг';
  else if (ed && ed.exact && sec >= ed.start && sec <= ed.stop) chapterLabel = 'Эндинг';

  if (window.KitsuneTimelinePreview) {
    window.KitsuneTimelinePreview.requestAt(sec, ratio, chapterLabel);
  } else {
    const timeEl = document.getElementById('timelinePreviewTime');
    if (timeEl) timeEl.textContent = `${formatClockTime(sec)}${chapterLabel ? ' · ' + chapterLabel : ''}`;
    tip.style.left = `${Math.max(8, Math.min(92, ratio * 100)).toFixed(1)}%`;
  }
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

function syncPiPButtonUI() {
  const inPip = Boolean(document.pictureInPictureElement);
  const hdr = document.getElementById('pipHeaderBtn');
  const hud = document.getElementById('hudPipBtn');
  if (hdr) {
    hdr.className = inPip
      ? 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs text-emerald-200 font-bold transition-colors cursor-pointer'
      : 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#1c1f2b] hover:bg-[#272b3b] border border-white/15 text-xs text-white font-semibold transition-colors cursor-pointer';
    hdr.textContent = inPip ? 'Картинка в картинке: Вкл' : 'Картинка в картинке (PiP)';
  }
  if (hud) hud.classList.toggle('text-emerald-300', inPip);
}

async function toggleVideoPiP() {
  const video = document.getElementById('animeVideoElement');
  if (!video || !isNativeVideoVoiceSource()) {
    if (typeof toggleKodikPiP === 'function' && !isNativeVideoVoiceSource()) {
      toggleKodikPiP();
      return;
    }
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
    syncPiPButtonUI();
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
  closeAllPlayerPopovers('sleepTimerMenu');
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
  if (!isNativeVideoVoiceSource()) {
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
// 3. REAL WEBRTC P2P WATCH PARTY (SPLIT-SCREEN SYNCED VIEWING + LIVE CHAT)
// -------------------------------------------------------------------------
const watchPartyState = {
  peer: null,
  conns: [],
  roomCode: '',
  isHost: false,
  applyingRemote: false,
  remoteLockUntil: 0,
  pendingRemoteTarget: null,
  heartbeatTimer: null,
  lastBroadcastTs: 0,
  members: new Map(),
  messages: [],
  unreadCount: 0
};

function lockWatchPartyRemote(ms = 900) {
  watchPartyState.applyingRemote = true;
  const until = Date.now() + ms;
  if (until > watchPartyState.remoteLockUntil) watchPartyState.remoteLockUntil = until;
}

function isWatchPartyRemoteLocked() {
  if (Date.now() < watchPartyState.remoteLockUntil) return true;
  watchPartyState.applyingRemote = false;
  return false;
}

function startWatchPartyHeartbeat() {
  stopWatchPartyHeartbeat();
  watchPartyState.heartbeatTimer = setInterval(() => {
    if (!watchPartyState.isHost || !watchPartyState.peer || !watchPartyState.roomCode) return;
    const openConns = watchPartyState.conns.filter(c => c.open);
    if (!openConns.length || !state.currentAnime) return;
    broadcastWatchPartyPacket({
      type: 'wp_heartbeat',
      sentAt: Date.now(),
      payload: getWatchPartyPlaybackSnapshot()
    });
  }, 3500);
}

function stopWatchPartyHeartbeat() {
  if (watchPartyState.heartbeatTimer) {
    clearInterval(watchPartyState.heartbeatTimer);
    watchPartyState.heartbeatTimer = null;
  }
}

function applyPendingWatchPartyTarget() {
  const target = watchPartyState.pendingRemoteTarget;
  if (!target) return;
  if (target.animeId && state.currentAnime?.id !== target.animeId) return;
  if (target.episode && Number(state.currentEpisode) !== Number(target.episode)) return;

  const isExt = !isNativeVideoVoiceSource();
  const video = document.getElementById('animeVideoElement');
  if (!isExt && (!video || video.readyState < 1)) return;
  if (isExt && !state.kodikVideoStarted && target.waitStart) return;

  watchPartyState.pendingRemoteTarget = null;
  lockWatchPartyRemote(1100);
  const latencySec = target.paused ? 0 : Math.min(4, Math.max(0, (Date.now() - (target.sentAt || Date.now())) / 1000));
  const exactSec = Math.max(0, (Number(target.time) || 0) + latencySec);

  if (isExt) {
    if (typeof seekKodikTo === 'function') seekKodikTo(exactSec, !target.paused);
    if (target.paused) sendKodikCommand('pause');
    else sendKodikCommand('play');
  } else if (video) {
    try {
      if (Math.abs((video.currentTime || 0) - exactSec) > 1.2) video.currentTime = exactSec;
    } catch (e) {}
    if (target.paused) {
      if (!video.paused) video.pause();
    } else if (video.paused) {
      video.play().catch(() => {
        showToast('Watch Party: нажми Play на видео для синхронизации со звуком');
      });
    }
  }
}

function forceWatchPartySyncNow() {
  const openConns = watchPartyState.conns.filter(c => c.open);
  if (!openConns.length) {
    showToast('В комнате пока нет подключённых друзей');
    return;
  }
  if (watchPartyState.isHost) {
    const snap = getWatchPartyPlaybackSnapshot();
    broadcastWatchPartyPacket({ type: 'wp_sync_full', action: snap.paused ? 'pause' : 'play', sentAt: Date.now(), payload: snap });
    appendWatchPartyChatEntry({ kind: 'sys', text: `Синхронизация отправлена всем (${formatClockTime(snap.time)})`, ts: Date.now() });
    showToast('Время и серия синхронизированы у всех');
  } else {
    broadcastWatchPartyPacket({ type: 'wp_request_sync', sender: getMySocialNickname() });
    showToast('Запрашиваем точное время у хоста...');
  }
}

function renderAvatarInnerHtml(avatarSrc, nickname = 'Г', sizeCls = 'text-xs') {
  if (avatarSrc && (avatarSrc.startsWith('data:image') || avatarSrc.startsWith('http') || avatarSrc.startsWith('assets/'))) {
    return `<img src="${escapeHtml(avatarSrc)}" alt="" class="w-full h-full object-cover" />`;
  }
  const initial = String(nickname || 'K').trim().charAt(0).toUpperCase() || 'K';
  return `<span class="font-display font-bold ${sizeCls} text-white select-none">${escapeHtml(initial)}</span>`;
}

let _cachedP2pAvatarSrc = '';
let _cachedP2pAvatarCompact = '';
function getCompactAvatarForP2p() {
  const raw = state.customAvatar || state.user?.avatar || '';
  if (!raw) return '';
  if (raw === _cachedP2pAvatarSrc && _cachedP2pAvatarCompact) return _cachedP2pAvatarCompact;
  if (raw.length <= 22000) {
    _cachedP2pAvatarSrc = raw;
    _cachedP2pAvatarCompact = raw;
    return raw;
  }
  // Synchronously trigger background resize for next packet, return empty if oversized
  try {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 96; c.height = 96;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, 96, 96);
      _cachedP2pAvatarSrc = raw;
      _cachedP2pAvatarCompact = c.toDataURL('image/jpeg', 0.72);
    };
    img.src = raw;
  } catch (e) {}
  return _cachedP2pAvatarCompact || '';
}

function getMySocialNickname() {
  return (state.user?.name || localStorage.getItem('kitsune_social_nick') || '').trim() || 'Гость';
}

function toggleWatchPartyBar(forceOpen = null) {
  const bar = document.getElementById('watchPartyBar');
  const modal = document.getElementById('playerModal');
  if (!bar) return;
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : bar.classList.contains('hidden');
  bar.classList.toggle('hidden', !willOpen);
  if (modal) modal.classList.toggle('wp-split-active', willOpen);
  if (willOpen) {
    watchPartyState.unreadCount = 0;
    syncWatchPartyInviteFriendsSelect();
    renderWatchPartyMembersRow();
    updateWatchPartyUI();
  }
}

function syncWatchPartyInviteFriendsSelect() {
  const sel = document.getElementById('watchPartyInviteFriendSelect');
  if (!sel) return;
  const friends = getNormalizedFriendsList();
  if (!friends.length) {
    sel.classList.add('hidden');
    return;
  }
  sel.classList.remove('hidden');
  sel.innerHTML = `<option value="">+ Позвать друга из списка (${friends.length})...</option>` +
    friends.map(f => {
      const online = isSocialFriendOnline(f.nickKey);
      return `<option value="${escapeHtml(f.nickname)}">${online ? '● ' : ''}${escapeHtml(f.nickname)}${online ? ' (в сети)' : ''}</option>`;
    }).join('');
}

function renderWatchPartyMembersRow() {
  const row = document.getElementById('watchPartyMembersRow');
  if (!row) return;
  const active = Boolean(watchPartyState.peer && watchPartyState.roomCode);
  if (!active) {
    row.classList.add('hidden');
    row.innerHTML = '';
    return;
  }
  const myNick = getMySocialNickname();
  const myAv = getCompactAvatarForP2p() || state.customAvatar || state.user?.avatar || '';
  const list = [{ id: 'self', name: `${myNick} (Ты)`, avatar: myAv, isHost: watchPartyState.isHost }];
  watchPartyState.members.forEach((m, id) => {
    list.push({ id, name: m.name || 'Друг', avatar: m.avatar || '', isHost: Boolean(m.isHost) });
  });
  row.classList.remove('hidden');
  row.innerHTML = list.map(m => `
    <span class="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[11px] font-semibold text-zinc-200 max-w-[155px]">
      <span class="w-5 h-5 rounded-full bg-brand-600/80 overflow-hidden shrink-0 flex items-center justify-center">${renderAvatarInnerHtml(m.avatar, m.name, 'text-[9px]')}</span>
      <span class="truncate">${escapeHtml(m.name)}</span>
    </span>
  `).join('');
}

function appendWatchPartyChatEntry(entry) {
  watchPartyState.messages.push(entry);
  if (watchPartyState.messages.length > 120) watchPartyState.messages.shift();
  const box = document.getElementById('watchPartyChatMessages');
  if (!box) return;

  const formatHm = (ts) => {
    try {
      return new Date(ts || Date.now()).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  };

  box.innerHTML = watchPartyState.messages.map(m => {
    if (m.kind === 'sys') {
      return `<div class="text-center text-[10px] text-zinc-400 py-0.5 px-2 rounded-lg bg-white/[0.03]">${escapeHtml(m.text)}</div>`;
    }
    const isSelf = Boolean(m.isSelf);
    return `
      <div class="flex items-start gap-2 ${isSelf ? 'flex-row-reverse' : ''}">
        <div class="w-7 h-7 rounded-lg bg-brand-600/75 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center mt-0.5">
          ${renderAvatarInnerHtml(m.avatar, m.sender, 'text-[10px]')}
        </div>
        <div class="min-w-0 max-w-[80%] ${isSelf ? 'items-end text-right' : 'items-start text-left'} flex flex-col">
          <div class="flex items-center gap-1.5 text-[10px] text-zinc-400 mb-0.5">
            <span class="font-bold ${isSelf ? 'text-emerald-300' : 'text-zinc-200'} truncate max-w-[120px]">${escapeHtml(m.sender || 'Друг')}</span>
            <span class="tabular-nums opacity-70">${formatHm(m.ts)}</span>
          </div>
          <div class="px-3 py-1.5 rounded-2xl text-xs leading-snug break-words ${isSelf ? 'bg-emerald-600/25 border border-emerald-400/35 text-white rounded-tr-sm' : 'bg-[#171923] border border-white/[0.09] text-zinc-100 rounded-tl-sm'}">
            ${escapeHtml(m.text)}
          </div>
        </div>
      </div>
    `;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function spawnWatchPartyFloatingReaction(emoji, sender) {
  const layer = document.getElementById('watchPartyReactionsLayer');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = 'wp-floating-reaction';
  el.style.right = `${14 + Math.round(Math.random() * 68)}px`;
  el.innerHTML = `<span class="text-base leading-none">${escapeHtml(emoji)}</span><span class="text-[11px] text-zinc-200">${escapeHtml(sender || '')}</span>`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function updateWatchPartyUI(statusMsg) {
  const dot = document.getElementById('watchPartyDot');
  const badge = document.getElementById('watchPartyPeersBadge');
  const syncBtn = document.getElementById('watchPartySyncNowBtn');
  const leaveBtn = document.getElementById('watchPartyLeaveBtn');
  const hdrBtn = document.getElementById('watchPartyHeaderBtn');
  const statusEl = document.getElementById('watchPartyStatusText');
  const active = Boolean(watchPartyState.peer && watchPartyState.roomCode);
  const peersCount = watchPartyState.conns.filter(c => c.open).length + (active ? 1 : 0);

  if (dot) dot.className = active ? 'w-2 h-2 rounded-full bg-emerald-400 shrink-0' : 'w-2 h-2 rounded-full bg-zinc-400 shrink-0';
  if (badge) {
    badge.classList.toggle('hidden', !active);
    badge.textContent = `${peersCount} в комнате`;
  }
  if (syncBtn) syncBtn.classList.toggle('hidden', !(active && peersCount > 1));
  if (leaveBtn) leaveBtn.classList.toggle('hidden', !active);
  if (hdrBtn) {
    hdrBtn.className = active
      ? 'px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/60 text-xs text-white font-bold transition-colors cursor-pointer whitespace-nowrap shadow-sm'
      : 'px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-xs text-emerald-200 font-bold transition-colors cursor-pointer whitespace-nowrap';
    const unread = watchPartyState.unreadCount > 0 ? ` · +${watchPartyState.unreadCount}` : '';
    hdrBtn.textContent = active ? `Watch Party (${peersCount})${unread}` : 'Watch Party';
  }
  if (statusEl && statusMsg) statusEl.textContent = statusMsg;
  renderWatchPartyMembersRow();
}

function getWatchPartyPlaybackSnapshot() {
  const isExt = !isNativeVideoVoiceSource();
  const video = document.getElementById('animeVideoElement');
  return {
    anime: state.currentAnime ? {
      id: state.currentAnime.id,
      releaseId: state.currentAnime.releaseId,
      malId: state.currentAnime.malId,
      yaniId: state.currentAnime.yaniId,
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
    sender: getMySocialNickname()
  };
}

function broadcastWatchPartyPacket(packet, excludeConn = null) {
  watchPartyState.conns.forEach(c => {
    if (c !== excludeConn && c.open) {
      try { c.send(packet); } catch (e) {}
    }
  });
}

function wireWatchPartyConnection(conn) {
  watchPartyState.conns.push(conn);
  conn.on('open', () => {
    // Exchange real avatar & nickname immediately
    try {
      conn.send({
        type: 'wp_hello',
        peerId: watchPartyState.peer?.id || '',
        name: getMySocialNickname(),
        avatar: getCompactAvatarForP2p(),
        isHost: watchPartyState.isHost
      });
    } catch (e) {}

    updateWatchPartyUI(`Подключён участник · синхронизация и чат активны`);
    if (watchPartyState.isHost) {
      const snap = getWatchPartyPlaybackSnapshot();
      conn.send({ type: 'wp_sync_full', action: snap.paused ? 'pause' : 'play', sentAt: Date.now(), payload: snap });
      startWatchPartyHeartbeat();
    } else {
      conn.send({ type: 'wp_request_sync', sender: getMySocialNickname() });
    }
  });
  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    handleIncomingWatchPartyMessage(msg, conn);
  });
  conn.on('close', () => {
    const gone = watchPartyState.members.get(conn.peer);
    watchPartyState.members.delete(conn.peer);
    watchPartyState.conns = watchPartyState.conns.filter(c => c !== conn);
    appendWatchPartyChatEntry({ kind: 'sys', text: `${gone?.name || 'Участник'} вышел из комнаты`, ts: Date.now() });
    updateWatchPartyUI('Участник покинул комнату');
  });
}

function createWatchPartyRoom(onReady = null) {
  if (typeof window.Peer === 'undefined') {
    showToast('P2P-модуль ещё загружается, попробуй через секунду');
    return;
  }
  toggleWatchPartyBar(true);
  leaveWatchPartyRoom(false);
  const roomId = 'wp-' + Math.random().toString(36).slice(2, 8);
  updateWatchPartyUI('Создаём комнату Watch Party...');
  const peer = new window.Peer(roomId);
  watchPartyState.peer = peer;
  watchPartyState.isHost = true;
  watchPartyState.messages = [];

  peer.on('open', (id) => {
    const code = `WP:${id}`;
    watchPartyState.roomCode = code;
    const inp = document.getElementById('watchPartyCodeInput');
    if (inp) inp.value = code;
    appendWatchPartyChatEntry({ kind: 'sys', text: `Комната ${code} открыта. Отправь код другу или позови из списка!`, ts: Date.now() });
    updateWatchPartyUI(`Комната ${code} открыта · ждём друзей`);
    try { navigator.clipboard.writeText(code); } catch (e) {}
    showToast(`Комната ${code} создана и скопирована!`);
    if (typeof onReady === 'function') onReady(code);
  });
  peer.on('connection', wireWatchPartyConnection);
  peer.on('error', () => {
    updateWatchPartyUI('Ошибка P2P-подключения. Попробуй создать комнату ещё раз.');
  });
}

function joinWatchPartyRoom(explicitCode = '') {
  const raw = (explicitCode || document.getElementById('watchPartyCodeInput')?.value || '').trim();
  const targetId = raw.replace(/^WP:/i, '').trim();
  if (!targetId) {
    showToast('Вставь код комнаты друга (например WP:wp-abc123)');
    return;
  }
  if (typeof window.Peer === 'undefined') {
    showToast('P2P-модуль недоступен');
    return;
  }
  toggleWatchPartyBar(true);
  leaveWatchPartyRoom(false);
  const inp = document.getElementById('watchPartyCodeInput');
  if (inp) inp.value = `WP:${targetId}`;
  updateWatchPartyUI(`Подключаемся к комнате WP:${targetId}...`);
  const peer = new window.Peer();
  watchPartyState.peer = peer;
  watchPartyState.isHost = false;
  watchPartyState.roomCode = `WP:${targetId}`;
  watchPartyState.messages = [];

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
  stopWatchPartyHeartbeat();
  watchPartyState.pendingRemoteTarget = null;
  watchPartyState.remoteLockUntil = 0;
  watchPartyState.applyingRemote = false;
  watchPartyState.conns.forEach(c => { try { c.close(); } catch (e) {} });
  watchPartyState.conns = [];
  watchPartyState.members.clear();
  if (watchPartyState.peer) {
    try { watchPartyState.peer.destroy(); } catch (e) {}
    watchPartyState.peer = null;
  }
  watchPartyState.roomCode = '';
  watchPartyState.isHost = false;
  watchPartyState.unreadCount = 0;
  updateWatchPartyUI('Создай комнату или вставь код друга для синхронного просмотра и чата.');
  if (notify) showToast('Ты вышел из Watch Party');
}

function handleWatchPartyChatSubmit(e) {
  if (e) e.preventDefault();
  const inp = document.getElementById('watchPartyChatInput');
  const text = (inp?.value || '').trim();
  if (!text) return;
  if (inp) inp.value = '';

  const sender = getMySocialNickname();
  const avatar = getCompactAvatarForP2p() || state.customAvatar || state.user?.avatar || '';
  const ts = Date.now();
  appendWatchPartyChatEntry({ kind: 'chat', sender, avatar, text, ts, isSelf: true });
  broadcastWatchPartyPacket({ type: 'wp_chat', sender, avatar: getCompactAvatarForP2p(), text, ts });
}

function sendWatchPartyReaction(emoji) {
  const sender = getMySocialNickname();
  spawnWatchPartyFloatingReaction(emoji, sender);
  appendWatchPartyChatEntry({ kind: 'sys', text: `${sender} отправил(а) реакцию ${emoji}`, ts: Date.now() });
  broadcastWatchPartyPacket({ type: 'wp_reaction', sender, emoji, ts: Date.now() });
}

function inviteFriendToActiveWatchParty(friendNick) {
  const sendInvite = (roomCode) => {
    const animeTitle = state.currentAnime ? getAnimeDisplayTitle(state.currentAnime) : 'аниме';
    sendDirectMessageToFriend(friendNick, `Зову смотреть вместе: «${animeTitle}» (Серия ${state.currentEpisode || 1})`, {
      wpInvite: {
        roomCode,
        anime: getWatchPartyPlaybackSnapshot().anime,
        episode: state.currentEpisode || 1
      }
    });
    showToast(`Приглашение в Watch Party отправлено @${friendNick}`);
  };
  if (watchPartyState.roomCode && watchPartyState.peer) {
    sendInvite(watchPartyState.roomCode);
  } else {
    createWatchPartyRoom((code) => sendInvite(code));
  }
}

function syncWatchPartyFromLocalAction(actionType) {
  if (isWatchPartyRemoteLocked()) return;
  const openConns = watchPartyState.conns.filter(c => c.open);
  if (!openConns.length) return;
  const now = Date.now();
  if (actionType === 'seek' && now - watchPartyState.lastBroadcastTs < 280) return;
  watchPartyState.lastBroadcastTs = now;
  const snap = getWatchPartyPlaybackSnapshot();
  broadcastWatchPartyPacket({ type: 'wp_action', action: actionType, sentAt: now, payload: snap });
}

function handleIncomingWatchPartyMessage(msg, fromConn) {
  // Relay if host has multiple guests (except direct sync requests)
  if (watchPartyState.isHost && msg.type !== 'wp_request_sync' && msg.type !== 'wp_heartbeat') {
    broadcastWatchPartyPacket(msg, fromConn);
  }

  if (msg.type === 'wp_request_sync') {
    if (watchPartyState.isHost && fromConn && fromConn.open) {
      const snap = getWatchPartyPlaybackSnapshot();
      fromConn.send({ type: 'wp_sync_full', action: snap.paused ? 'pause' : 'play', sentAt: Date.now(), payload: snap });
    }
    return;
  }

  if (msg.type === 'wp_hello') {
    watchPartyState.members.set(fromConn.peer, {
      name: msg.name || 'Друг',
      avatar: msg.avatar || '',
      isHost: Boolean(msg.isHost)
    });
    appendWatchPartyChatEntry({ kind: 'sys', text: `${msg.name || 'Друг'} присоединился к просмотру`, ts: Date.now() });
    updateWatchPartyUI(`В комнате с тобой: ${msg.name || 'Друг'}`);
    return;
  }

  if (msg.type === 'wp_chat') {
    appendWatchPartyChatEntry({
      kind: 'chat',
      sender: msg.sender || 'Друг',
      avatar: msg.avatar || '',
      text: String(msg.text || '').slice(0, 400),
      ts: msg.ts || Date.now(),
      isSelf: false
    });
    const bar = document.getElementById('watchPartyBar');
    if (bar && bar.classList.contains('hidden')) {
      watchPartyState.unreadCount++;
      updateWatchPartyUI();
      showToast(`💬 ${msg.sender || 'Друг'}: ${String(msg.text || '').slice(0, 48)}`);
    }
    return;
  }

  if (msg.type === 'wp_reaction') {
    spawnWatchPartyFloatingReaction(msg.emoji || '🔥', msg.sender || 'Друг');
    appendWatchPartyChatEntry({ kind: 'sys', text: `${msg.sender || 'Друг'} отреагировал(а) ${msg.emoji || '🔥'}`, ts: Date.now() });
    return;
  }

  const payload = msg.payload || {};
  const isHeartbeat = msg.type === 'wp_heartbeat';
  if (isHeartbeat && watchPartyState.isHost) return;

  const latencySec = payload.paused ? 0 : Math.min(3.5, Math.max(0, (Date.now() - (msg.sentAt || Date.now())) / 1000));
  const targetSec = Number.isFinite(payload.time) ? Math.max(0, payload.time + latencySec) : 0;
  const who = payload.sender || 'Друг';

  if (payload.anime && (!state.currentAnime || state.currentAnime.id !== payload.anime.id)) {
    if (isHeartbeat) return;
    lockWatchPartyRemote(3500);
    watchPartyState.pendingRemoteTarget = {
      animeId: payload.anime.id,
      episode: payload.episode || 1,
      time: payload.time || 0,
      paused: Boolean(payload.paused),
      sentAt: msg.sentAt || Date.now()
    };
    openAnimePlayer(payload.anime, payload.episode || 1, Math.floor(targetSec));
    toggleWatchPartyBar(true);
    appendWatchPartyChatEntry({ kind: 'sys', text: `${who} открыл «${payload.anime.title}» (Серия ${payload.episode || 1})`, ts: Date.now() });
    updateWatchPartyUI(`${who} открыл «${payload.anime.title}» (Серия ${payload.episode || 1})`);
    return;
  }

  if (payload.episode && Number(payload.episode) !== Number(state.currentEpisode)) {
    lockWatchPartyRemote(2800);
    watchPartyState.pendingRemoteTarget = {
      animeId: state.currentAnime?.id || '',
      episode: Number(payload.episode),
      time: payload.time || 0,
      paused: Boolean(payload.paused),
      sentAt: msg.sentAt || Date.now()
    };
    selectEpisode(Number(payload.episode), Math.floor(targetSec), true);
    if (!isHeartbeat) {
      appendWatchPartyChatEntry({ kind: 'sys', text: `${who} переключил на Серию ${payload.episode}`, ts: Date.now() });
      updateWatchPartyUI(`${who} переключил на Серию ${payload.episode}`);
    }
    return;
  }

  const isExt = !isNativeVideoVoiceSource();
  const video = document.getElementById('animeVideoElement');

  if (isHeartbeat) {
    // Gentle silent drift correction (> 2.2s) or play/pause mismatch fix
    if (isExt) {
      const drift = Math.abs((state.kodikCurrentTime || 0) - targetSec);
      if (state.kodikVideoStarted && drift > 2.4 && typeof seekKodikTo === 'function') {
        lockWatchPartyRemote(950);
        seekKodikTo(targetSec, !payload.paused);
      }
      if (state.kodikVideoStarted && Boolean(state.kodikPaused) !== Boolean(payload.paused)) {
        lockWatchPartyRemote(850);
        sendKodikCommand(payload.paused ? 'pause' : 'play');
      }
    } else if (video && video.readyState >= 1) {
      const drift = Math.abs((video.currentTime || 0) - targetSec);
      if (drift > 2.2) {
        lockWatchPartyRemote(950);
        try { video.currentTime = targetSec; } catch (e) {}
      }
      if (Boolean(video.paused) !== Boolean(payload.paused)) {
        lockWatchPartyRemote(850);
        if (payload.paused) video.pause();
        else video.play().catch(() => {});
      }
    }
    return;
  }

  lockWatchPartyRemote(1100);
  if (isExt) {
    if (Number.isFinite(targetSec) && Math.abs((state.kodikCurrentTime || 0) - targetSec) > 1.5) {
      if (typeof seekKodikTo === 'function') seekKodikTo(targetSec, !payload.paused);
      else sendKodikCommand('seek', { seconds: Math.round(targetSec) });
    }
    if (msg.action === 'pause' || payload.paused) sendKodikCommand('pause');
    else if (msg.action === 'play' || !payload.paused) sendKodikCommand('play');
  } else if (video) {
    if (video.readyState < 1) {
      watchPartyState.pendingRemoteTarget = {
        animeId: state.currentAnime?.id || '',
        episode: Number(state.currentEpisode) || 1,
        time: payload.time || 0,
        paused: Boolean(payload.paused),
        sentAt: msg.sentAt || Date.now()
      };
    } else {
      if (Number.isFinite(targetSec) && Math.abs((video.currentTime || 0) - targetSec) > 1.2) {
        try { video.currentTime = targetSec; } catch (e) {}
      }
      if (msg.action === 'pause' || payload.paused) {
        if (!video.paused) video.pause();
      } else if (msg.action === 'play' || !payload.paused) {
        if (video.paused) {
          video.play().catch(() => {
            showToast('Нажми Play на плеере — браузер ждёт твой клик для синхронизации');
          });
        }
      }
    }
  }
  const actMap = { play: 'нажал Play ▶', pause: 'поставил паузу ⏸', seek: `перемотал на ${formatClockTime(targetSec)}` };
  const label = `${who} ${actMap[msg.action] || 'синхронизировал просмотр'}`;
  appendWatchPartyChatEntry({ kind: 'sys', text: label, ts: Date.now() });
  updateWatchPartyUI(label);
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
  const aid = state.currentAnime.id;
  const markedArr = Array.isArray(state.watchedEpisodes?.[aid])
    ? state.watchedEpisodes[aid].filter(n => n <= total)
    : [];
  const hist = state.watchHistory?.[aid];
  const histEp = Number(hist?.episode) || 0;
  const completedCount = Math.max(markedArr.length, histEp > 1 ? Math.min(total, histEp - 1) : 0);
  const rawAvg = Number(state.currentAnime.avgDuration) || 24;
  const avgMin = (rawAvg >= 1 && rawAvg <= 180) ? rawAvg : 24;
  const curWatchedMin = (hist && histEp > completedCount && histEp <= total)
    ? Math.min(avgMin, Math.floor((Number(hist.time) || 0) / 60))
    : 0;

  const leftEps = Math.max(0, total - completedCount);
  const leftMins = Math.max(0, leftEps * avgMin - curWatchedMin);
  const hrs = Math.floor(leftMins / 60);
  const mins = leftMins % 60;
  const timeFmt = hrs > 0 ? `${hrs} ч${mins > 0 ? ' ' + mins + ' мин' : ''}` : `${Math.max(1, mins)} мин`;

  if (total <= 1) {
    el.textContent = completedCount >= 1 ? 'Просмотрено ✓' : `Длительность ~${avgMin} мин`;
    return;
  }
  if (leftEps === 0) {
    el.textContent = `Сезон просмотрен (${total}/${total}) ✓`;
  } else if (completedCount > 0 || curWatchedMin > 0) {
    el.textContent = `Просмотрено ${completedCount}/${total} · Осталось ${leftEps} эп. (~${timeFmt})`;
  } else {
    el.textContent = `Весь сезон: ${total} эп. (~${timeFmt})`;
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
// LUXURY TACTILE LOGO SIGNATURE + SUBTLE 5-CLICK KITSUNEBI AMBIENT SECRET
// -------------------------------------------------------------------------
const kitsuneLogoFxState = {
  clicks: 0,
  resetTimer: null,
  ambientActive: false,
  audioCtx: null
};

function playKitsuneLuxuryChime(isAwaken = false) {
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!kitsuneLogoFxState.audioCtx) kitsuneLogoFxState.audioCtx = new AudioCtx();
    const ctx = kitsuneLogoFxState.audioCtx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;

    // Whisper-soft crystalline glass harmonic (Leica / PS5 luxury tactility)
    const freqs = isAwaken ? [587.33, 880.0, 1174.66] : [987.77, 1479.98];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + idx * (isAwaken ? 0.055 : 0.02);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);
      const peak = isAwaken ? (idx === 0 ? 0.028 : 0.018) : (idx === 0 ? 0.015 : 0.008);
      const tail = isAwaken ? 0.65 : 0.24;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + tail);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + tail + 0.03);
    });
  } catch (e) {}
}

function spawnKitsuneLuxuryMotes(originEl, isSecretPulse = false) {
  if (!originEl) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = originEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  // Dual concentric hairline moonlight rings
  const outer = document.createElement('span');
  outer.className = `kitsune-ripple-ring${isSecretPulse ? ' is-crimson' : ''}`;
  outer.style.left = `${cx}px`;
  outer.style.top = `${cy}px`;
  document.body.appendChild(outer);
  setTimeout(() => outer.remove(), isSecretPulse ? 880 : 660);

  const inner = document.createElement('span');
  inner.className = 'kitsune-ripple-ring is-inner';
  inner.style.left = `${cx}px`;
  inner.style.top = `${cy}px`;
  document.body.appendChild(inner);
  setTimeout(() => inner.remove(), 600);

  // Whisper-fine drifting frost & crimson starlight motes
  const count = isSecretPulse ? 14 : 6;
  for (let i = 0; i < count; i++) {
    const mote = document.createElement('span');
    const isCrimson = isSecretPulse ? (i % 2 === 0) : (i === 1 || i === 4);
    mote.className = `kitsune-spark-orb ${isCrimson ? 'is-kitsunebi' : 'is-ice'}`;
    const angle = (-16 + (i / Math.max(1, count - 1)) * 130 + (Math.random() * 14 - 7)) * (Math.PI / 180);
    const dist = isSecretPulse ? (48 + Math.random() * 88) : (26 + Math.random() * 38);
    const size = isSecretPulse ? (3 + Math.round(Math.random() * 2.5)) : (2.5 + Math.round(Math.random() * 1.5));
    const dur = isSecretPulse ? (760 + Math.round(Math.random() * 260)) : (560 + Math.round(Math.random() * 180));

    mote.style.left = `${cx - size / 2}px`;
    mote.style.top = `${cy - size / 2}px`;
    mote.style.setProperty('--kx', `${Math.round(Math.cos(angle) * dist)}px`);
    mote.style.setProperty('--ky', `${Math.round(Math.sin(angle) * dist)}px`);
    mote.style.setProperty('--ks', `${size}px`);
    mote.style.setProperty('--kd', `${dur}ms`);
    document.body.appendChild(mote);
    setTimeout(() => mote.remove(), dur + 60);
  }
}

function triggerHeaderBeamAndGlint() {
  const sheen = document.getElementById('headerLogoSheen');
  const wordmarkSvg = document.getElementById('headerKitsuneWordmarkSvg');
  const title = document.getElementById('headerBrandTitle');
  const slash = document.querySelector('.header-brand-slash');
  const beam = document.getElementById('headerClickBeam');

  if (sheen) {
    sheen.classList.remove('is-sweeping');
    void sheen.offsetWidth;
    sheen.classList.add('is-sweeping');
  }
  if (wordmarkSvg && !wordmarkSvg.classList.contains('hidden')) {
    wordmarkSvg.classList.remove('is-waving');
    void wordmarkSvg.getBoundingClientRect();
    wordmarkSvg.classList.add('is-waving');
  }
  if (title && !title.classList.contains('hidden')) {
    title.classList.remove('is-glinting');
    void title.offsetWidth;
    title.classList.add('is-glinting');
  }
  if (beam) {
    beam.classList.remove('is-sweeping');
    void beam.offsetWidth;
    beam.classList.add('is-sweeping');
  }
  if (slash) {
    slash.classList.add('is-pulsed');
    setTimeout(() => slash.classList.remove('is-pulsed'), 420);
  }
}

function handleHeaderLogoClick(e) {
  if (e) e.preventDefault();
  const logoBox = document.getElementById('headerLogoBox');

  if (state.activePage !== 'home') {
    navigateTo('home');
  } else if (window.scrollY > 40) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  kitsuneLogoFxState.clicks += 1;
  clearTimeout(kitsuneLogoFxState.resetTimer);
  kitsuneLogoFxState.resetTimer = setTimeout(() => {
    kitsuneLogoFxState.clicks = 0;
  }, 2200);

  const isSecretFifth = kitsuneLogoFxState.clicks >= 5;
  if (isSecretFifth) {
    kitsuneLogoFxState.clicks = 0;
    clearTimeout(kitsuneLogoFxState.resetTimer);
  }

  if (logoBox) {
    logoBox.classList.remove('logo-luxury-press', 'logo-luxury-awaken');
    void logoBox.offsetWidth;
    logoBox.classList.add(isSecretFifth ? 'logo-luxury-awaken' : 'logo-luxury-press');
    spawnKitsuneLuxuryMotes(logoBox, isSecretFifth);
  }
  triggerHeaderBeamAndGlint();
  playKitsuneLuxuryChime(isSecretFifth);

  if (isSecretFifth) {
    // Whisper-luxury full-edge crimson-moonlight wash + subtle Kitsunebi ambient embers toggle (zero popups!)
    const wash = document.createElement('div');
    wash.className = 'kitsune-edge-aura-wash';
    document.body.appendChild(wash);
    setTimeout(() => wash.remove(), 1000);
    toggleKitsunebiAmbientMode();
  }
}

function toggleKitsunebiAmbientMode() {
  kitsuneLogoFxState.ambientActive = !kitsuneLogoFxState.ambientActive;
  let layer = document.getElementById('kitsunebiAmbientLayer');
  if (kitsuneLogoFxState.ambientActive) {
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'kitsunebiAmbientLayer';
      layer.setAttribute('aria-hidden', 'true');
      const palette = [
        ['#fb7185', 'rgba(244,63,94,0.75)'],
        ['#bae6fd', 'rgba(186,230,253,0.72)'],
        ['#fde68a', 'rgba(251,191,36,0.65)']
      ];
      layer.innerHTML = Array.from({ length: 12 }, (_, i) => {
        const [c1, c2] = palette[i % palette.length];
        const left = Math.round(5 + (i * 8.1 + Math.random() * 4) % 90);
        const w = 5 + (i % 3) * 2;
        const dur = (10 + (i % 5) * 2.4).toFixed(1);
        const del = (-(i * 1.1)).toFixed(1);
        const drift = (i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 8);
        return `<span class="kitsunebi-ambient-wisp" style="left:${left}%;--kw:${w}px;--kc1:${c1};--kc2:${c2};--kdur:${dur}s;--kdel:${del}s;--kdrift:${drift}px"></span>`;
      }).join('');
      document.body.appendChild(layer);
    }
    showToast('Огни Кицунэби: Вкл');
  } else if (layer) {
    layer.remove();
    showToast('Огни Кицунэби: Выкл');
  }
}

// -------------------------------------------------------------------------
// 6. SMART EVENING PICKER ("ЧТО ПОСМОТРЕТЬ ВЕЧЕРОМ?")
// -------------------------------------------------------------------------
const eveningPickerState = {
  preset: 'one_night', // 'planned' | 'top85' | 'one_night' | 'hit' | 'custom'
  len: 'short',
  status: 'completed',
  mood: 'any',
  hideSeen: true,
  lastPickIds: []
};

function syncEveningPresetUI() {
  const plannedCount = Object.values(state.myList || {}).filter(x => x && x.userStatus === 'planned').length;
  const badge = document.getElementById('evPlannedCountBadge');
  if (badge) badge.textContent = String(plannedCount);

  document.querySelectorAll('[data-ev-preset]').forEach(btn => {
    const active = btn.getAttribute('data-ev-preset') === eveningPickerState.preset;
    btn.setAttribute('data-active', active ? 'true' : 'false');
  });

  const statusLabel = document.getElementById('omikujiTopStatus');
  if (statusLabel) {
    const map = {
      planned: `Из «В планах» · ${plannedCount} в списке`,
      top85: 'Топ 8.5+ · Проверенные шедевры',
      one_night: 'На один вечер · короткое или фильм',
      hit: 'Случайный хит · сюрприз на вечер',
      custom: 'Свои фильтры · быстрый подбор'
    };
    statusLabel.textContent = map[eveningPickerState.preset] || 'Быстрый подбор на вечер';
  }
}

function toggleSmartEveningPopover(e) {
  if (e) e.stopPropagation();
  const card = document.getElementById('omikujiPopoverCard');
  if (!card) return;
  const willOpen = card.classList.contains('hidden');
  document.getElementById('themeMiniMenuDropdown')?.classList.add('hidden');
  closeHeaderMiniMenu();
  card.classList.toggle('hidden');
  if (willOpen) {
    syncEveningPresetUI();
    runSmartEveningPicker(eveningPickerState.preset === 'hit');
  }
}

function setEveningPreset(preset) {
  eveningPickerState.preset = preset;
  eveningPickerState.lastPickIds = [];
  syncEveningPresetUI();
  runSmartEveningPicker(preset === 'hit' || preset === 'planned');
}

function toggleEveningHideSeen(checked) {
  eveningPickerState.hideSeen = Boolean(checked);
  runSmartEveningPicker(false);
}

function setEveningFilter(type, value) {
  eveningPickerState[type] = value;
  eveningPickerState.preset = 'custom';
  eveningPickerState.lastPickIds = [];
  const attr = type === 'len' ? 'data-ev-len' : type === 'status' ? 'data-ev-status' : 'data-ev-mood';
  document.querySelectorAll(`[${attr}]`).forEach(btn => {
    const active = btn.getAttribute(attr) === value;
    btn.className = active
      ? 'ev-chip px-2 py-0.5 rounded-md bg-brand-600 text-white text-[11px] font-bold cursor-pointer'
      : 'ev-chip px-2 py-0.5 rounded-md bg-white/[0.06] text-zinc-300 text-[11px] font-semibold cursor-pointer';
  });
  syncEveningPresetUI();
  runSmartEveningPicker(false);
}

function toggleEveningCardBookmark(e, animeId) {
  if (e) e.stopPropagation();
  const anime = getAnimeById(animeId);
  if (!anime) return;
  const cur = state.myList[anime.id]?.userStatus || '';
  if (!cur) {
    state.myList[anime.id] = { ...anime, userStatus: 'planned', addedAt: Date.now() };
    showToast(`Добавлено в «В планах»: ${getAnimeDisplayTitle(anime)}`);
  } else {
    delete state.myList[anime.id];
    showToast('Удалено из списка');
  }
  saveUserScopedData();
  syncMyListBadge();
  syncEveningPresetUI();
  const btn = e?.currentTarget;
  if (btn) {
    const nowIn = Boolean(state.myList[anime.id]);
    btn.title = nowIn ? 'Убрать из списка' : 'В «В планах»';
    btn.className = `shrink-0 w-7 h-7 rounded-lg inline-flex items-center justify-center border transition-colors cursor-pointer ${nowIn ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' : 'bg-white/[0.05] hover:bg-white/[0.14] border-white/[0.10] text-zinc-300 hover:text-white'}`;
    btn.innerHTML = nowIn
      ? '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
      : '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    if (nowIn) {
      if (typeof triggerElementPulse === 'function') triggerElementPulse(btn, 'anim-tactile-pop');
      if (typeof spawnLuxuryMicroBurst === 'function') spawnLuxuryMicroBurst(btn, 'emerald');
    }
  }
}

async function runSmartEveningPicker(shuffle = false) {
  const box = document.getElementById('smartEveningResults');
  if (!box) return;
  syncEveningPresetUI();
  box.innerHTML = `<div class="py-5 text-center text-xs text-zinc-400">Подбираем 3 варианта...</div>`;

  const preset = eveningPickerState.preset || 'one_night';
  const moodKeywords = {
    action: ['экшен', 'боевик', 'сёнен', 'приключения', 'самураи', 'боевые'],
    fantasy: ['фэнтези', 'магия', 'исэкай', 'сверхъестественное'],
    thriller: ['триллер', 'детектив', 'психолог', 'фантастика', 'мистика', 'тайна'],
    drama: ['драма', 'трагедия', 'психолог', 'исторический'],
    comedy: ['комедия', 'пародия', 'школа'],
    cozy: ['романтика', 'повседневность', 'комедия', 'музыка']
  };

  let list = [];
  let tagLabel = '';

  if (preset === 'planned') {
    list = Object.values(state.myList || {}).filter(item => item && item.userStatus === 'planned');
    tagLabel = 'В твоих планах';
    if (!list.length) {
      box.innerHTML = `
        <div class="py-5 px-3 text-center space-y-2.5 rounded-xl bg-white/[0.025] border border-white/[0.07]">
          <div class="text-xs font-semibold text-zinc-200">Список «В планах» пока пуст</div>
          <div class="text-[11px] text-zinc-400">Добавляй тайтлы кнопкой «+» на карточках, или попробуй подборку шедевров прямо сейчас.</div>
          <button type="button" onclick="setEveningPreset('top85')" class="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-xs font-bold text-white cursor-pointer">Показать Топ 8.5+</button>
        </div>
      `;
      return;
    }
  } else {
    const pool = [...state.catalog, ...FALLBACK_CATALOG];
    const uniqueMap = new Map();
    pool.forEach(a => { if (a?.id) uniqueMap.set(a.id, a); });

    if (preset === 'top85' || preset === 'hit' || (preset === 'custom' && eveningPickerState.status === 'completed')) {
      const yExtra = await fetchYaniJson('/anime?limit=35&status=released&sort=top', 4500);
      (Array.isArray(yExtra) ? yExtra : []).map(normalizeYaniAnime).forEach(a => {
        if (a?.id) uniqueMap.set(a.id, a);
      });
    } else if (preset === 'one_night') {
      const [yMov, yRel] = await Promise.all([
        fetchYaniJson('/anime?limit=20&types=movie&sort=top', 4000),
        fetchYaniJson('/anime?limit=30&status=released&sort=top', 4000)
      ]);
      [...(Array.isArray(yMov) ? yMov : []), ...(Array.isArray(yRel) ? yRel : [])].map(normalizeYaniAnime).forEach(a => {
        if (a?.id) uniqueMap.set(a.id, a);
      });
    } else if (preset === 'custom' && eveningPickerState.len === 'movie') {
      const yMov = await fetchYaniJson('/anime?limit=30&types=movie&sort=top', 4500);
      (Array.isArray(yMov) ? yMov : []).map(normalizeYaniAnime).forEach(a => {
        if (a?.id) uniqueMap.set(a.id, a);
      });
    }

    const seenIds = new Set();
    const seenMalIds = new Set();
    if (eveningPickerState.hideSeen) {
      Object.values(state.myList || {}).forEach(item => {
        if (item && (item.userStatus === 'completed' || item.userStatus === 'watching')) {
          seenIds.add(item.id);
          if (item.malId) seenMalIds.add(Number(item.malId));
        }
      });
      Object.values(state.watchHistory || {}).forEach(h => {
        if (h?.anime?.id) seenIds.add(h.anime.id);
        if (h?.anime?.malId) seenMalIds.add(Number(h.anime.malId));
      });
    }

    const allCandidates = Array.from(uniqueMap.values()).filter(a => {
      if (!a || a.isAnnouncement) return false;
      if (eveningPickerState.hideSeen && (seenIds.has(a.id) || (a.malId && seenMalIds.has(Number(a.malId))))) return false;
      return true;
    });

    if (preset === 'top85') {
      list = allCandidates.filter(a => (parseFloat(a.rating) || 0) >= 8.5);
      if (list.length < 3) list = allCandidates.filter(a => (parseFloat(a.rating) || 0) >= 8.0);
      tagLabel = 'Топ-рейтинг';
    } else if (preset === 'one_night') {
      list = allCandidates.filter(a => {
        if (a.isOngoing) return false;
        const eps = Number(a.episodes) || 0;
        const isMovie = /фильм|movie|п\/ф/i.test(`${a.type || ''} ${a.title || ''}`) || eps === 1;
        return isMovie || (eps > 0 && eps <= 13);
      });
      tagLabel = 'На 1 вечер';
    } else if (preset === 'hit') {
      list = allCandidates.filter(a => (parseFloat(a.rating) || 0) >= 7.6 || a.poster !== POSTER_FALLBACK_SVG);
      tagLabel = 'Хит';
    } else {
      list = allCandidates.filter(a => {
        if (eveningPickerState.status === 'completed' && a.isOngoing) return false;
        const eps = Number(a.episodes) || 0;
        const isMovie = /фильм|movie|п\/ф/i.test(`${a.type || ''} ${a.title || ''}`) || eps === 1;
        if (eveningPickerState.len === 'movie' && !isMovie) return false;
        if (eveningPickerState.len === 'short' && (eps > 13 || isMovie)) return false;
        if (eveningPickerState.len === 'mid' && (eps < 14 || eps > 26)) return false;
        if (eveningPickerState.len === 'long' && eps < 27) return false;
        if (eveningPickerState.mood !== 'any') {
          const kws = moodKeywords[eveningPickerState.mood] || [];
          const gs = (a.genres || []).join(' ').toLowerCase();
          if (!kws.some(k => gs.includes(k))) return false;
        }
        return true;
      });
      tagLabel = 'Подбор';
    }
  }

  if (!list.length) {
    box.innerHTML = `<div class="py-5 text-center text-xs text-zinc-400">Под такие фильтры нет совпадений — попробуй другой пресет или сними «Без просмотренных».</div>`;
    return;
  }

  list.sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0));

  const shouldShuffle = shuffle || preset === 'hit';
  if (shouldShuffle && list.length > 3) {
    const prevSet = new Set(eveningPickerState.lastPickIds || []);
    let poolForShuffle = list.slice(0, Math.min(30, list.length));
    const freshOnly = poolForShuffle.filter(a => !prevSet.has(a.id));
    if (freshOnly.length >= 3) poolForShuffle = freshOnly;
    for (let i = poolForShuffle.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [poolForShuffle[i], poolForShuffle[j]] = [poolForShuffle[j], poolForShuffle[i]];
    }
    list = poolForShuffle;
  }

  const picks = list.slice(0, 3);
  eveningPickerState.lastPickIds = picks.map(a => a.id);

  box.innerHTML = picks.map(a => {
    registerAnime(a);
    const safeId = escapeHtml(a.id);
    const isMov = /фильм|movie|п\/ф/i.test(`${a.type || ''} ${a.title || ''}`) || Number(a.episodes) === 1;
    const lenLabel = isMov ? 'Фильм' : (a.episodes ? `${a.episodes} эп.` : '');
    const inList = Boolean(state.myList?.[a.id]);
    return `
      <div onclick="document.getElementById('omikujiPopoverCard').classList.add('hidden'); openAnimeById('${safeId}');" class="ev-result-card group">
        <img src="${escapeHtml(a.poster || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-11 h-[62px] rounded-lg object-cover shrink-0 bg-dark-800" />
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-xs font-bold text-white truncate group-hover:text-brand-300 transition-colors">${escapeHtml(getAnimeDisplayTitle(a))}</div>
          <div class="flex items-center gap-1.5 text-[11px] tabular-nums">
            ${a.rating ? `<span class="text-amber-300 font-bold">★ ${escapeHtml(a.rating)}</span>` : ''}
            ${lenLabel ? `<span class="text-zinc-300">${lenLabel}</span>` : ''}
            ${a.year ? `<span class="text-zinc-500">· ${a.year}</span>` : ''}
          </div>
          <div class="flex items-center gap-1.5 text-[10px] text-zinc-400 truncate">
            ${tagLabel ? `<span class="px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300 font-semibold shrink-0">${escapeHtml(tagLabel)}</span>` : ''}
            <span class="truncate">${escapeHtml((a.genres || []).slice(0, 2).join(', '))}</span>
          </div>
        </div>
        <button
          type="button"
          onclick="toggleEveningCardBookmark(event, '${safeId}')"
          title="${inList ? 'Убрать из списка' : 'В «В планах»'}"
          class="shrink-0 w-7 h-7 rounded-lg inline-flex items-center justify-center border transition-colors cursor-pointer ${inList ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300' : 'bg-white/[0.05] hover:bg-white/[0.14] border-white/[0.10] text-zinc-300 hover:text-white'}"
        >
          ${inList
            ? '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
            : '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>'}
        </button>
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
// 8. SPOTLIGHT SEARCH & COMMAND PALETTE (CTRL + K / APPLE TV + RAYCAST)
// -------------------------------------------------------------------------
let cmdPaletteItems = [];
let cmdPaletteIdx = 0;
let cmdPaletteSearchTimer = null;
let cmdPaletteFilter = 'all';

function openCommandPalette(initialQuery = '') {
  const modal = document.getElementById('commandPaletteModal');
  const inp = document.getElementById('cmdPaletteInput');
  if (!modal) return;
  document.getElementById('liveSearchDropdown')?.classList.add('hidden');
  cmdPaletteFilter = 'all';
  syncSpotlightFilterPills();
  modal.classList.remove('hidden');
  const initVal = String(initialQuery || '').trim();
  if (inp) {
    inp.value = initVal;
    setTimeout(() => { inp.focus(); inp.setSelectionRange(initVal.length, initVal.length); }, 18);
  }
  handleCommandPaletteInput(initVal);
}

function closeCommandPalette() {
  animateCloseModal('commandPaletteModal');
}

function syncSpotlightFilterPills() {
  document.querySelectorAll('#commandPaletteModal [data-spot-filter]').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.spotFilter === cmdPaletteFilter);
  });
}

function setCommandPaletteFilter(filter) {
  cmdPaletteFilter = filter || 'all';
  syncSpotlightFilterPills();
  const inp = document.getElementById('cmdPaletteInput');
  handleCommandPaletteInput(inp ? inp.value : '');
  if (inp) inp.focus();
}

function getStaticCommandActions() {
  const actions = [
    { kind: 'actions', group: 'Навигация', title: 'Каталог аниме', sub: 'Главная витрина, топ-10 и фильтры', badge: 'Главная', run: () => navigateTo('home') },
    { kind: 'actions', group: 'Навигация', title: 'Календарь выходов', sub: 'Актуальное расписание онгоингов AniLibria', badge: 'Онгоинги', run: () => navigateTo('calendar') },
    { kind: 'actions', group: 'Навигация', title: 'Сезонный гид премьер', sub: 'Зима, Весна, Лето, Осень по годам', badge: 'Сезоны', run: () => navigateTo('seasons') },
    { kind: 'actions', group: 'Навигация', title: 'Мой список аниме', sub: 'Смотрю, В планах, Просмотрено', badge: 'Список', run: () => { navigateTo('home'); switchFeedTab('mylist'); } },
    { kind: 'actions', group: 'Навигация', title: 'Что посмотреть на вечер', sub: 'Быстрый подбор 3 тайтлов за 2 клика', badge: 'Подбор', run: () => { navigateTo('home'); setTimeout(() => { const btn = document.getElementById('kitsuneOmikujiBtn'); if (btn) btn.click(); }, 60); } },
    { kind: 'actions', group: 'Навигация', title: 'Профиль и облако KITSUNE', sub: 'Статистика, коллекция и авто-синхронизация', badge: 'Профиль', run: () => navigateTo('profile') },
    { kind: 'actions', group: 'Навигация', title: 'Подбор ИИ по вайбу', sub: 'Поиск по тропам и исключениям', badge: 'ИИ', run: () => navigateTo('ai') },
    { kind: 'actions', group: 'Навигация', title: 'Персональный Тир-лист', sub: 'Ранги S / A / B / C с экспортом в PNG', badge: 'Тир-лист', run: () => navigateTo('tierlist') },
    { kind: 'actions', group: 'Навигация', title: 'Студия дизайна и плеера', sub: 'Темы, авто-скип ОП, радио, озвучка по умолчанию', badge: 'Студия', run: () => navigateTo('settings') },
    { kind: 'actions', group: 'Действия', title: 'Импорт списка с Shikimori / AniList / MAL', sub: 'Перенести просмотренное за 1 клик', run: () => { navigateTo('profile'); switchProfileTab('auth'); const d = document.getElementById('profileAdvancedToolsDetails'); if (d) d.open = true; } },
    { kind: 'actions', group: 'Действия', title: 'Включить / выключить живое радио', sub: 'Nightwave Plaza / LISTEN.moe', run: () => toggleLofiRadio() },
    { kind: 'actions', group: 'Действия', title: 'Снег поверх всех тем (вкл/выкл)', sub: 'Плавный 60 FPS снег на любой теме', dot: '#e2e8f0', run: () => toggleGlobalSnowOverlay() },
    { kind: 'actions', group: 'Действия', title: 'Фоновый HD-трейлер на главном баннере', sub: 'Включить или отключить беззвучный трейлер', run: () => { if (typeof toggleHeroAutoTrailer === 'function') toggleHeroAutoTrailer(); } },
    { kind: 'actions', group: 'Действия', title: 'Приглушать свет в зале (Cinema Dim)', sub: 'Переключить режим затемнения в плеере (L)', run: () => { if (typeof updatePlayerPreference === 'function') { updatePlayerPreference('cinemaDim', !(state.siteSettings.cinemaDim !== false)); syncSettingsUI(); } } },
    { kind: 'actions', group: 'Действия', title: 'Озвучка по умолчанию: AniDUB', sub: 'Автовыбор AniDUB в плеере', run: () => { updatePlayerPreference('preferredVoice', 'anidub'); syncSettingsUI(); } },
    { kind: 'actions', group: 'Действия', title: 'Озвучка по умолчанию: AniLibria HLS', sub: 'Прямой поток 1080p с Амбилайтом', run: () => { updatePlayerPreference('preferredVoice', 'anilibria'); syncSettingsUI(); } },
    { kind: 'actions', group: 'Действия', title: 'Вечерний лаунж', sub: 'Тёплая атмосфера заката', run: () => activateEveningVibePreset() }
  ];

  Object.entries(DESIGN_THEMES || {}).forEach(([key, t]) => {
    actions.push({
      kind: 'themes',
      group: 'Темы оформления',
      title: `Тема: ${t.name}`,
      sub: t.desc || t.short,
      dot: t.dot,
      run: () => applySeasonTheme(key, true)
    });
  });

  return actions;
}

function spotlightToggleQuickList(e, animeId) {
  if (e) e.stopPropagation();
  const anime = animeRegistry.get(animeId);
  if (!anime) return;
  const cur = state.myList?.[animeId];
  if (cur) {
    delete state.myList[animeId];
    showToast(`Убрано из списка: ${getAnimeDisplayTitle(anime)}`);
  } else {
    state.myList[animeId] = { ...anime, userStatus: 'planned', addedAt: Date.now() };
    showToast(`В планах: ${getAnimeDisplayTitle(anime)}`);
  }
  saveUserScopedData();
  syncMyListBadge();
  const btn = e?.currentTarget;
  if (btn) {
    const inList = Boolean(state.myList?.[animeId]);
    btn.textContent = inList ? '✓ В списке' : '+ Список';
    btn.className = inList
      ? 'px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold cursor-pointer shrink-0'
      : 'px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-zinc-200 text-[11px] font-semibold cursor-pointer shrink-0';
    if (inList) {
      if (typeof triggerElementPulse === 'function') triggerElementPulse(btn, 'anim-tactile-pop');
      if (typeof spawnLuxuryMicroBurst === 'function') spawnLuxuryMicroBurst(btn, 'emerald');
    }
  }
}

function applySpotlightRecent(term) {
  const inp = document.getElementById('cmdPaletteInput');
  if (!inp) return;
  inp.value = term;
  inp.focus();
  handleCommandPaletteInput(term);
}

function removeSpotlightRecent(e, idx) {
  if (e) e.stopPropagation();
  const list = loadRecentSearches();
  list.splice(idx, 1);
  state.recentSearches = list;
  try { localStorage.setItem('kitsune_recent_searches', JSON.stringify(list)); } catch (err) {}
  handleCommandPaletteInput('');
}

function renderSpotlightEmptyHome(actions) {
  const box = document.getElementById('cmdPaletteResults');
  const hint = document.getElementById('cmdPaletteCountHint');
  if (!box) return;
  if (hint) hint.textContent = 'Полная база · AniLibria + AniDUB';

  const recents = loadRecentSearches();
  const trending = (state.heroSlides?.length ? state.heroSlides : state.catalog).slice(0, 4);
  let html = '';

  if (cmdPaletteFilter === 'all' || cmdPaletteFilter === 'anime') {
    if (recents.length) {
      html += `
        <div class="px-1.5 pb-2 space-y-2">
          <div class="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 font-bold">
            <span>Недавние запросы</span>
            <button type="button" onclick="state.recentSearches=[]; localStorage.setItem('kitsune_recent_searches','[]'); handleCommandPaletteInput('');" class="text-zinc-500 hover:text-zinc-200 cursor-pointer">Очистить</button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${recents.map((term, idx) => {
              const safeJs = escapeHtml(term).replace(/'/g, "\\'");
              return `
                <span onclick="applySpotlightRecent('${safeJs}')" class="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-xs font-medium text-zinc-200 cursor-pointer transition-colors">
                  <span>${escapeHtml(term)}</span>
                  <button type="button" onclick="removeSpotlightRecent(event, ${idx})" aria-label="Удалить" class="w-4 h-4 rounded-full hover:bg-white/15 text-zinc-400 hover:text-white flex items-center justify-center text-[10px] cursor-pointer">×</button>
                </span>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (trending.length) {
      html += `
        <div class="px-1.5 pb-2.5 space-y-2">
          <div class="text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-500 font-bold">В тренде сейчас</div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            ${trending.map(a => {
              registerAnime(a);
              const safeId = escapeHtml(a.id);
              return `
                <div onclick="closeCommandPalette(); openAnimeById('${safeId}');" class="spotlight-trending-card group">
                  <div class="relative aspect-[16/10] bg-dark-900 overflow-hidden">
                    <img src="${escapeHtml(a.poster || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" decoding="async" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div class="absolute inset-0 bg-gradient-to-t from-[#101015] via-black/25 to-transparent"></div>
                    ${a.rating ? `<span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/80 text-amber-300 text-[10px] font-bold tabular-nums">★ ${escapeHtml(a.rating)}</span>` : ''}
                  </div>
                  <div class="p-2.5 pt-1.5 space-y-0.5">
                    <div class="text-xs font-display font-bold text-zinc-100 group-hover:text-white truncate">${escapeHtml(getAnimeDisplayTitle(a))}</div>
                    <div class="text-[10px] text-zinc-400 tabular-nums truncate">${a.year || ''}${a.episodes ? ` · ${a.episodes} эп.` : ''}</div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }
  }

  const navItems = cmdPaletteFilter === 'anime' ? [] : actions;
  cmdPaletteItems = navItems;
  cmdPaletteIdx = 0;

  if (navItems.length) {
    let lastGroup = '';
    html += navItems.map((item, idx) => {
      const header = item.group !== lastGroup
        ? `<div class="px-2.5 pt-2 pb-1 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-zinc-500">${escapeHtml(item.group)}</div>`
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
          ${item.dot
            ? `<span class="w-3.5 h-3.5 rounded-full shrink-0 ml-1 ring-2 ring-white/10" style="background:${escapeHtml(item.dot)}"></span>`
            : `<span class="w-7 h-7 rounded-lg bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-brand-400 text-xs font-bold shrink-0">→</span>`}
          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold text-zinc-100 truncate">${escapeHtml(item.title)}</div>
            <div class="text-[11px] text-zinc-400 truncate">${escapeHtml(item.sub || '')}</div>
          </div>
          ${item.badge ? `<span class="px-2 py-0.5 rounded-md bg-white/[0.05] text-[10px] font-mono text-zinc-400 shrink-0">${escapeHtml(item.badge)}</span>` : ''}
        </button>
      `;
    }).join('');
  }

  box.innerHTML = html || `<div class="py-10 text-center text-xs text-zinc-400">Начни вводить название аниме...</div>`;
}

function renderCommandPaletteList(items, opts = {}) {
  cmdPaletteItems = items;
  cmdPaletteIdx = 0;
  const box = document.getElementById('cmdPaletteResults');
  const hint = document.getElementById('cmdPaletteCountHint');
  if (!box) return;

  if (hint) {
    hint.textContent = opts.loading
      ? 'Ищем по полной базе...'
      : (items.length ? `Найдено: ${items.length}` : 'Ничего не найдено');
  }

  const layoutBanner = opts.layoutFixFrom
    ? `<div class="mb-2 px-3.5 py-2 rounded-xl bg-amber-500/12 border border-amber-400/25 flex items-center justify-between text-xs text-amber-200">
         <span>Исправлена раскладка: <span class="line-through opacity-70">${escapeHtml(opts.layoutFixFrom)}</span> → <strong class="text-white">${escapeHtml(opts.effectiveQ)}</strong></span>
       </div>`
    : '';

  if (!items.length) {
    box.innerHTML = `${layoutBanner}${opts.loading
      ? `<div class="py-10 flex items-center justify-center gap-3 text-xs text-zinc-300"><div class="w-4 h-4 rounded-full border-2 border-brand-500 border-t-transparent animate-spin"></div><span>Ищем «${escapeHtml(opts.effectiveQ || '')}» по всей базе аниме...</span></div>`
      : `<div class="py-10 text-center space-y-1"><div class="text-sm font-display font-bold text-white">Ничего не найдено</div><div class="text-xs text-zinc-400">Попробуй часть названия на русском или английском</div></div>`}`;
    return;
  }

  let lastGroup = '';
  const rowsHtml = items.map((item, idx) => {
    const header = item.group !== lastGroup
      ? `<div class="px-2.5 pt-2 pb-1 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-zinc-500">${escapeHtml(item.group)}</div>`
      : '';
    lastGroup = item.group;

    if (item.anime) {
      const a = item.anime;
      const safeId = escapeHtml(a.id);
      const inList = Boolean(state.myList?.[a.id]);
      const isFav = typeof isAnimeFavorite === 'function' ? isAnimeFavorite(a.id) : false;
      const statusBadge = a.isOngoing
        ? `<span class="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">Онгоинг</span>`
        : '';
      const highlighted = typeof highlightSearchMatch === 'function' && opts.effectiveQ
        ? highlightSearchMatch(item.title, opts.effectiveQ)
        : escapeHtml(item.title);
      return `
        ${header}
        <div
          role="button"
          tabindex="0"
          data-cmd-idx="${idx}"
          data-selected="${idx === 0}"
          onmouseenter="setCommandPaletteSelected(${idx})"
          onclick="executeCommandPaletteItem(${idx})"
          class="cmd-item group w-full flex items-center gap-3.5 px-3 py-2.5 rounded-2xl border border-transparent text-left transition-colors cursor-pointer"
        >
          <img src="${escapeHtml(a.poster || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" decoding="async" class="w-11 h-[62px] rounded-xl object-cover shrink-0 bg-dark-800 shadow-md" />
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center gap-2 min-w-0">
              <div class="font-display font-bold text-[13.5px] text-white truncate">${highlighted}</div>
              ${statusBadge}
            </div>
            <div class="text-xs text-zinc-400 tabular-nums truncate">
              ${a.rating ? `<span class="text-amber-300 font-bold">★ ${escapeHtml(a.rating)}</span> · ` : ''}${a.year || ''}${a.type ? ` · ${escapeHtml(a.type)}` : ''}${a.episodes ? ` · ${a.episodes} эп.` : ''}
            </div>
            ${a.genres?.length ? `<div class="text-[11px] text-zinc-500 truncate">${escapeHtml(a.genres.slice(0, 3).join(' · '))}</div>` : ''}
          </div>
          <div class="hidden sm:flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="spotlightToggleQuickList(event, '${safeId}')" class="${inList ? 'px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold' : 'px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-zinc-200 text-[11px] font-semibold'} cursor-pointer shrink-0">${inList ? '✓ В списке' : '+ Список'}</button>
            <button type="button" data-fav-btn="${safeId}" onclick="toggleFavoriteById(event, '${safeId}')" class="w-7 h-7 rounded-lg ${isFav ? 'bg-rose-600/80 text-white' : 'bg-white/[0.06] hover:bg-white/[0.14] text-zinc-300'} flex items-center justify-center cursor-pointer shrink-0">${isFav ? HEART_SVG_FILLED : HEART_SVG_OUTLINE}</button>
          </div>
        </div>
      `;
    }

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
        ${item.dot
          ? `<span class="w-3.5 h-3.5 rounded-full shrink-0 ml-1 ring-2 ring-white/10" style="background:${escapeHtml(item.dot)}"></span>`
          : `<span class="w-7 h-7 rounded-lg bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-brand-400 text-xs font-bold shrink-0">→</span>`}
        <div class="min-w-0 flex-1">
          <div class="text-xs font-bold text-white truncate">${escapeHtml(item.title)}</div>
          <div class="text-[11px] text-zinc-400 truncate">${escapeHtml(item.sub || '')}</div>
        </div>
      </button>
    `;
  }).join('');

  box.innerHTML = layoutBanner + rowsHtml;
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
  if (item.searchTerm) addRecentSearch(item.searchTerm);
  closeCommandPalette();
  item.run();
}

function handleCommandPaletteKeydown(e) {
  if (e.key === 'Tab') {
    e.preventDefault();
    const order = ['all', 'anime', 'actions', 'themes'];
    const next = order[(order.indexOf(cmdPaletteFilter) + 1) % order.length];
    setCommandPaletteFilter(next);
  } else if (e.key === 'ArrowDown') {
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
  const raw = String(rawQuery || '').trim();
  const clearBtn = document.getElementById('cmdPaletteClearBtn');
  if (clearBtn) clearBtn.classList.toggle('hidden', !raw);

  const allActions = getStaticCommandActions();
  const filterActionsByTab = (list) => {
    if (cmdPaletteFilter === 'anime') return [];
    if (cmdPaletteFilter === 'actions') return list.filter(a => a.kind === 'actions');
    if (cmdPaletteFilter === 'themes') return list.filter(a => a.kind === 'themes');
    return list;
  };

  if (!raw) {
    clearTimeout(cmdPaletteSearchTimer);
    const defaultList = cmdPaletteFilter === 'themes'
      ? filterActionsByTab(allActions).slice(0, 14)
      : filterActionsByTab(allActions).slice(0, 8);
    renderSpotlightEmptyHome(defaultList);
    return;
  }

  const layoutInfo = typeof getLayoutCorrectedQuery === 'function' ? getLayoutCorrectedQuery(raw) : null;
  let effectiveQ = (layoutInfo && layoutInfo.looksObviouslyMistyped) ? layoutInfo.converted : raw;
  let usedLayoutFix = Boolean(layoutInfo && layoutInfo.looksObviouslyMistyped);
  const qLower = effectiveQ.toLowerCase();

  const matchedActions = filterActionsByTab(allActions)
    .filter(a => a.title.toLowerCase().includes(qLower) || (a.sub || '').toLowerCase().includes(qLower))
    .slice(0, cmdPaletteFilter === 'all' ? 5 : 14);

  const toAnimeItem = (a, groupName, term) => {
    registerAnime(a);
    return {
      kind: 'anime',
      group: groupName,
      title: getAnimeDisplayTitle(a),
      anime: a,
      searchTerm: term,
      run: () => openAnimePlayer(a)
    };
  };

  const allowAnime = cmdPaletteFilter === 'all' || cmdPaletteFilter === 'anime';
  const localAnime = allowAnime
    ? Array.from(animeRegistry.values())
        .filter(a => `${a.title || ''} ${a.altTitle || ''} ${(a.genres || []).join(' ')}`.toLowerCase().includes(qLower))
        .slice(0, 6)
        .map(a => toAnimeItem(a, 'Аниме', effectiveQ))
    : [];

  renderCommandPaletteList([...localAnime, ...matchedActions], {
    effectiveQ,
    layoutFixFrom: usedLayoutFix ? raw : '',
    loading: allowAnime && raw.length >= 2 && localAnime.length === 0
  });

  clearTimeout(cmdPaletteSearchTimer);
  if (allowAnime && raw.length >= 2) {
    cmdPaletteSearchTimer = setTimeout(async () => {
      const inp = document.getElementById('cmdPaletteInput');
      if (!inp || inp.value.trim() !== raw) return;

      const fetchBoth = async (term) => {
        const [yRaw, alRaw] = await Promise.all([
          fetchYaniJson(`/anime?q=${encodeURIComponent(term)}&limit=10`, 5000),
          fetchAniLibriaJson(`/app/search/releases?query=${encodeURIComponent(term)}`, 4500)
        ]);
        const yaniList = Array.isArray(yRaw) ? yRaw.map(normalizeYaniAnime).filter(Boolean) : [];
        const alList = (Array.isArray(alRaw) ? alRaw : (alRaw?.data || [])).slice(0, 6).map(normalizeRelease).filter(Boolean);
        const merged = [];
        const seen = new Set();
        [...yaniList, ...alList].forEach(item => {
          if (item && !seen.has(item.id)) {
            seen.add(item.id);
            merged.push(item);
          }
        });
        return merged;
      };

      let merged = await fetchBoth(effectiveQ);
      if (!merged.length && layoutInfo && !usedLayoutFix && layoutInfo.converted) {
        effectiveQ = layoutInfo.converted;
        usedLayoutFix = true;
        merged = await fetchBoth(effectiveQ);
      }

      if (inp.value.trim() !== raw) return;
      const remoteItems = merged.slice(0, 8).map(a => toAnimeItem(a, 'Аниме · Полная база', effectiveQ));
      const finalAnime = remoteItems.length ? remoteItems : localAnime;
      renderCommandPaletteList([...finalAnime, ...matchedActions], {
        effectiveQ,
        layoutFixFrom: usedLayoutFix ? raw : '',
        loading: false
      });
    }, 220);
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
  const upPop = document.getElementById('upscalerPopover');
  const upHudBtn = document.getElementById('hudUpscaleBtn');
  const upTopBtn = document.getElementById('topUpscaleBtn');
  if (upPop && !upPop.contains(e.target) && (!upHudBtn || !upHudBtn.contains(e.target)) && (!upTopBtn || !upTopBtn.contains(e.target))) {
    upPop.classList.add('hidden');
  }
  const setPop = document.getElementById('cinemaSettingsPopover');
  const setBtn = document.getElementById('hudSettingsBtn');
  if (setPop && !setPop.contains(e.target) && (!setBtn || !setBtn.contains(e.target))) {
    setPop.classList.add('hidden');
  }
  const framePop = document.getElementById('avatarFramePopover');
  const frameBtn = document.getElementById('avatarFrameMenuBtn');
  if (framePop && !framePop.contains(e.target) && (!frameBtn || !frameBtn.contains(e.target))) {
    framePop.classList.add('hidden');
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
  syncCinemaSettingsPopoverUI();
  if (window.KitsuneUpscaler) window.KitsuneUpscaler.init();
  updateProfileStatsUI();
  loadHomeStreamingShelves();
});

// =========================================================================
// 9. KEYBOARD LAYOUT AUTO-FIX & RECENT SEARCH HISTORY
// =========================================================================
const EN_TO_RU_KEYMAP = {
  q:'й',w:'ц',e:'у',r:'к',t:'е',y:'н',u:'г',i:'ш',o:'щ',p:'з','[':'х',']':'ъ',
  a:'ф',s:'ы',d:'в',f:'а',g:'п',h:'р',j:'о',k:'л',l:'д',';':'ж',"'":'э',
  z:'я',x:'ч',c:'с',v:'м',b:'и',n:'т',m:'ь',',':'б','.':'ю','`':'ё'
};

function convertQwertyToRussian(input) {
  const s = String(input || '');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const low = ch.toLowerCase();
    const mapped = EN_TO_RU_KEYMAP[low];
    if (mapped) out += (ch === low ? mapped : mapped.toUpperCase());
    else out += ch;
  }
  return out;
}

function getLayoutCorrectedQuery(raw) {
  const q = String(raw || '').trim();
  if (q.length < 3) return null;
  // Trigger when query contains Latin chars & no Cyrillic, and looks like mistyped Russian (consonant clusters or `;[]',.` or converted has Russian vowels)
  if (/[а-яё]/i.test(q) || !/[a-z]/i.test(q)) return null;
  const converted = convertQwertyToRussian(q);
  if (!converted || converted === q) return null;
  const hasCyrVowels = /[аеёиоуыэюя]/i.test(converted);
  if (!hasCyrVowels) return null;
  // Common real English/Romaji anime words should still be searched directly; return converted as smart fallback/companion!
  const looksObviouslyMistyped = /[;\[\]'`,]/.test(q)
    || /[bcdfghjklmnpqrstvwxz]{4,}/i.test(q)
    || /^(yfhe|ahbh|vfu|xthy|gkj|gjl|dfr|lkj|rfk|rkb|fnfr|lfy|cthb|ckbp|rjh|djk|cnb|ght|pfd|dtx|jdy|gjc)/i.test(q);
  return { converted, looksObviouslyMistyped };
}

function loadRecentSearches() {
  if (!Array.isArray(state.recentSearches)) {
    state.recentSearches = safeJsonParse(localStorage.getItem('kitsune_recent_searches'), []);
  }
  return state.recentSearches;
}

function addRecentSearch(query) {
  const clean = String(query || '').trim();
  if (clean.length < 2) return;
  const list = loadRecentSearches().filter(x => x.toLowerCase() !== clean.toLowerCase());
  list.unshift(clean);
  state.recentSearches = list.slice(0, 5);
  try { localStorage.setItem('kitsune_recent_searches', JSON.stringify(state.recentSearches)); } catch (e) {}
}

function removeRecentSearch(e, idx) {
  if (e) e.stopPropagation();
  const list = loadRecentSearches();
  list.splice(idx, 1);
  state.recentSearches = list;
  try { localStorage.setItem('kitsune_recent_searches', JSON.stringify(list)); } catch (err) {}
  renderEmptySearchSuggestions();
}

function clearRecentSearches(e) {
  if (e) e.stopPropagation();
  state.recentSearches = [];
  try { localStorage.setItem('kitsune_recent_searches', '[]'); } catch (err) {}
  renderEmptySearchSuggestions();
}

function applyRecentSearchQuery(q) {
  const inp = document.getElementById('searchInput');
  if (!inp) return;
  unlockSearchInput(inp);
  inp.value = q;
  inp.dataset.userTyped = '1';
  inp.focus();
  handleSearchInput(q);
}

function renderEmptySearchSuggestions() {
  const dd = document.getElementById('liveSearchDropdown');
  if (!dd) return;
  const recents = loadRecentSearches();
  const trending = (state.heroSlides?.length ? state.heroSlides : state.catalog).slice(0, 4);

  let html = '';
  if (recents.length) {
    html += `
      <div class="p-3 bg-[#121217] border-b border-white/[0.07] space-y-2">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-bold uppercase tracking-wider text-zinc-400">Недавние запросы</span>
          <button type="button" onclick="clearRecentSearches(event)" class="text-zinc-500 hover:text-zinc-200 font-semibold cursor-pointer">Очистить</button>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${recents.map((term, idx) => {
            const safeJs = escapeHtml(term).replace(/'/g, "\\'");
            return `
              <span onclick="applyRecentSearchQuery('${safeJs}')" class="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-xs font-medium text-zinc-200 cursor-pointer transition-colors">
                <span>${escapeHtml(term)}</span>
                <button type="button" onclick="removeRecentSearch(event, ${idx})" aria-label="Удалить" class="w-4 h-4 rounded hover:bg-white/15 text-zinc-400 hover:text-white flex items-center justify-center text-[10px] cursor-pointer">×</button>
              </span>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  if (trending.length) {
    html += `
      <div class="p-2.5 bg-[#0e0e13] space-y-1.5">
        <div class="px-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">Сейчас смотрят</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          ${trending.map(a => {
            registerAnime(a);
            const safeId = escapeHtml(a.id);
            return `
              <div onclick="openAnimeById('${safeId}'); document.getElementById('liveSearchDropdown').classList.add('hidden');" class="flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/[0.06] cursor-pointer transition-colors group">
                <img src="${escapeHtml(a.poster || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-9 h-12 rounded-lg object-cover shrink-0 bg-dark-800" />
                <div class="min-w-0 flex-1">
                  <div class="text-xs font-bold text-zinc-100 group-hover:text-white truncate">${escapeHtml(getAnimeDisplayTitle(a))}</div>
                  <div class="text-[11px] text-zinc-400 tabular-nums mt-0.5">${a.rating ? '★ ' + escapeHtml(a.rating) + ' · ' : ''}${a.year || ''}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  if (!html) {
    dd.classList.add('hidden');
    return;
  }
  dd.innerHTML = html;
  dd.classList.remove('hidden');
}

function handleSearchFocus(val) {
  const q = String(val || '').trim();
  if (q) handleSearchInput(q);
  else renderEmptySearchSuggestions();
}

// =========================================================================
// 10. CANONICAL ANIME FILLER DATABASE & EPISODE FILTER
// =========================================================================
const ANIME_FILLER_RANGES = {
  // Naruto (MAL 20)
  20: [[26,26],[97,97],[101,106],[136,140],[143,219]],
  // Naruto Shippuden (MAL 1735)
  1735: [[57,71],[91,112],[144,151],[170,171],[176,196],[223,242],[257,260],[271,271],[279,281],[284,295],[303,320],[347,361],[376,377],[388,390],[394,413],[416,416],[422,423],[427,450],[464,468],[480,483]],
  // Bleach (MAL 269)
  269: [[33,33],[50,50],[64,108],[128,137],[147,149],[168,189],[204,205],[213,214],[227,265],[287,287],[298,299],[303,305],[311,341],[355,355]],
  // One Piece (MAL 21)
  21: [[54,60],[98,99],[102,102],[131,143],[196,206],[220,225],[279,283],[291,292],[303,303],[317,319],[326,335],[382,384],[406,407],[426,429],[457,458],[492,492],[542,542],[575,578],[590,590],[626,628],[747,750],[780,782],[807,807],[881,881],[895,896],[907,907],[1029,1030]],
  // Black Clover (MAL 34572)
  34572: [[29,29],[66,66],[68,68],[82,82],[102,102],[123,125],[130,157]],
  // Boruto (MAL 34566)
  34566: [[16,17],[40,41],[48,50],[67,69],[96,97],[112,119],[138,140],[152,156],[231,273]],
  // Fairy Tail (MAL 6702)
  6702: [[9,9],[19,19],[50,50],[69,75],[125,150]],
  // Dragon Ball Z (MAL 813)
  813: [[9,16],[39,44],[108,117],[124,125],[170,171],[174,174],[195,199],[202,203],[274,274],[288,288]],
  // Gintama (MAL 918)
  918: [[1,2],[50,50],[57,57],[75,75],[106,106],[114,114],[124,125],[135,135],[137,137],[150,150],[155,155],[164,164],[166,166],[171,171],[173,174],[176,176]],
  // Soul Eater (MAL 3588)
  3588: [[37,51]]
};
const _fillerSetCache = new Map();

function getAnimeFillerSet(anime) {
  if (!anime) return new Set();
  const malId = Number(anime.malId) || 0;
  if (malId && _fillerSetCache.has(malId)) return _fillerSetCache.get(malId);
  const set = new Set();
  const ranges = ANIME_FILLER_RANGES[malId];
  if (Array.isArray(ranges)) {
    ranges.forEach(([a, b]) => {
      for (let i = a; i <= b; i++) set.add(i);
    });
  }
  if (malId) _fillerSetCache.set(malId, set);
  return set;
}

function toggleHideFillers() {
  state.hideFillers = !state.hideFillers;
  state.episodeRangePage = 0;
  renderEpisodesRibbon(getCurrentTotalEpisodes(), state.currentEpisode, true);
  showToast(state.hideFillers ? 'Филлеры скрыты — показан только канон' : 'Показаны все серии (включая филлеры)');
}

// =========================================================================
// 11. ADAPTIVE RESTRAINED ANIME TINT (APPLE MUSIC / LETTERBOXD STYLE)
// =========================================================================
function applyModalAnimeTint(hexColor) {
  const box = document.getElementById('playerCinemaBox');
  const modal = document.getElementById('playerModal');
  if (!box) return;
  if (!hexColor || !/^#[0-9a-f]{3,6}$/i.test(hexColor)) {
    clearModalAnimeTint();
    return;
  }
  const { r, g, b } = hexToRgbObj(hexColor);
  // Gently desaturate & clamp luminance so the tint stays editorial obsidian (never garish neon)
  const avg = (r + g + b) / 3;
  const nr = String(Math.max(40, Math.min(220, Math.round(avg + (r - avg) * 0.68))));
  const ng = String(Math.max(40, Math.min(220, Math.round(avg + (g - avg) * 0.68))));
  const nb = String(Math.max(40, Math.min(220, Math.round(avg + (b - avg) * 0.68))));
  [box, modal].forEach(el => {
    if (!el) return;
    el.style.setProperty('--anime-tint-r', nr);
    el.style.setProperty('--anime-tint-g', ng);
    el.style.setProperty('--anime-tint-b', nb);
  });
  box.classList.add('has-anime-tint');
}

function clearModalAnimeTint() {
  const box = document.getElementById('playerCinemaBox');
  const modal = document.getElementById('playerModal');
  if (box) box.classList.remove('has-anime-tint');
  if (modal) {
    modal.style.removeProperty('--anime-tint-r');
    modal.style.removeProperty('--anime-tint-g');
    modal.style.removeProperty('--anime-tint-b');
  }
}

function syncCinemaSideWings() {
  // Side decorative wings intentionally removed — clean velvet-dark cinema backdrop only.
}

// =========================================================================
// 12. REAL OP / ED OST PLAYER (ANISONGDB API + DIRECT MP3 / WEBM)
// =========================================================================
const animeThemesCache = new Map();
const ANISONG_CDN_BASE = 'https://eudist.animemusicquiz.com/';
let activeOstKey = '';

function stopModalOstPlayback() {
  activeOstKey = '';
  const audio = document.getElementById('modalOstAudio');
  const video = document.getElementById('modalOstVideo');
  const vidWrap = document.getElementById('modalOstVideoWrap');
  const stopBtn = document.getElementById('modalOstStopBtn');
  if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
  if (video) { video.pause(); video.removeAttribute('src'); video.load(); }
  if (vidWrap) vidWrap.classList.add('hidden');
  if (stopBtn) stopBtn.classList.add('hidden');
  document.querySelectorAll('.ost-track-row').forEach(el => {
    el.classList.remove('is-playing');
    const ic = el.querySelector('.ost-play-icon');
    if (ic) ic.textContent = '▶';
  });
}

function playModalOstTrack(key, audioFile, videoFile, mode = 'audio') {
  const fullKey = `${key}:${mode}`;
  if (activeOstKey === fullKey) {
    stopModalOstPlayback();
    return;
  }
  stopModalOstPlayback();

  // Pause main episode video so audio tracks never overlap
  const mainVid = document.getElementById('animeVideoElement');
  if (mainVid && !mainVid.paused) mainVid.pause();
  if (!isNativeVideoVoiceSource() && !state.kodikPaused && typeof sendKodikCommand === 'function') {
    sendKodikCommand('pause');
  }
  if (state.radioActive && typeof toggleLofiRadio === 'function') toggleLofiRadio();

  const stopBtn = document.getElementById('modalOstStopBtn');
  if (stopBtn) stopBtn.classList.remove('hidden');

  if (mode === 'video' && videoFile) {
    const vidWrap = document.getElementById('modalOstVideoWrap');
    const video = document.getElementById('modalOstVideo');
    if (vidWrap && video) {
      vidWrap.classList.remove('hidden');
      video.src = `${ANISONG_CDN_BASE}${encodeURIComponent(videoFile)}`;
      video.play().catch(() => {});
      video.onended = stopModalOstPlayback;
    }
  } else if (audioFile) {
    const audio = document.getElementById('modalOstAudio');
    if (audio) {
      audio.src = `${ANISONG_CDN_BASE}${encodeURIComponent(audioFile)}`;
      audio.volume = 0.72;
      audio.play().catch(() => showToast('Не удалось воспроизвести аудиодорожку'));
      audio.onended = stopModalOstPlayback;
    }
  }

  activeOstKey = fullKey;
  const row = document.querySelector(`[data-ost-row="${CSS.escape(key)}"]`);
  if (row) {
    row.classList.add('is-playing');
    const ic = row.querySelector('.ost-play-icon');
    if (ic) ic.textContent = '■';
  }
}

async function loadModalAnimeThemes(anime) {
  const sec = document.getElementById('modalThemesSection');
  const listEl = document.getElementById('modalThemesList');
  const countEl = document.getElementById('modalThemesCount');
  if (!sec || !listEl || !anime?.malId) return;

  const malId = Number(anime.malId);
  if (!Number.isFinite(malId) || malId <= 0) return;

  let songs = animeThemesCache.get(malId);
  if (songs === undefined) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6500);
    try {
      const res = await fetch('https://anisongdb.com/api/mal_ids_request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mal_ids: [malId],
          and_logic: false,
          ignore_duplicate: true,
          opening_filter: true,
          ending_filter: true,
          insert_filter: false
        }),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const raw = await res.json();
        songs = Array.isArray(raw) ? raw : [];
      } else {
        songs = [];
      }
    } catch (e) {
      clearTimeout(timer);
      songs = [];
    }
    animeThemesCache.set(malId, songs);
  }

  if (state.currentAnime?.id !== anime.id) return;
  if (!Array.isArray(songs) || !songs.length) {
    sec.classList.add('hidden');
    return;
  }

  // Deduplicate & sort OP1, OP2, ..., ED1, ED2...
  const unique = [];
  const seen = new Set();
  songs.forEach(s => {
    const name = String(s?.songName || '').trim();
    const artist = String(s?.songArtist || '').trim();
    const type = String(s?.songType || '').trim();
    if (!name) return;
    const sig = `${type.toLowerCase()}|${name.toLowerCase()}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    const isOp = /^opening/i.test(type);
    const numMatch = type.match(/\d+/);
    const ord = numMatch ? Number(numMatch[0]) : 99;
    unique.push({
      key: `ost_${malId}_${unique.length}`,
      isOp,
      tag: (isOp ? 'OP' : 'ED') + (numMatch ? numMatch[0] : ''),
      ord,
      name,
      artist,
      audio: s.audio || '',
      video: s.MQ || s.HQ || ''
    });
  });

  unique.sort((a, b) => {
    if (a.isOp !== b.isOp) return a.isOp ? -1 : 1;
    return a.ord - b.ord;
  });

  const shown = unique.slice(0, 8);
  if (!shown.length) {
    sec.classList.add('hidden');
    return;
  }

  if (countEl) countEl.textContent = `${shown.length} трек${shown.length === 1 ? '' : shown.length < 5 ? 'а' : 'ов'}`;
  listEl.innerHTML = shown.map(t => {
    const safeKey = escapeHtml(t.key);
    const safeAudio = escapeHtml(t.audio).replace(/'/g, "\\'");
    const safeVideo = escapeHtml(t.video).replace(/'/g, "\\'");
    return `
      <div data-ost-row="${safeKey}" class="ost-track-row flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-dark-800/80 border border-white/[0.07] transition-colors">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <span class="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 ${t.isOp ? 'bg-amber-400/15 text-amber-300 border border-amber-400/30' : 'bg-sky-400/15 text-sky-300 border border-sky-400/30'}">${escapeHtml(t.tag)}</span>
          <div class="min-w-0 flex-1">
            <div class="text-xs font-bold text-zinc-100 truncate">${escapeHtml(t.name)}</div>
            <div class="text-[11px] text-zinc-400 truncate">${escapeHtml(t.artist || 'Неизвестный исполнитель')}</div>
          </div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          ${t.audio ? `<button type="button" onclick="playModalOstTrack('${safeKey}','${safeAudio}','${safeVideo}','audio')" title="Слушать трек" class="h-7 px-2.5 rounded-lg bg-white/[0.08] hover:bg-brand-600 text-zinc-100 text-[11px] font-bold transition-colors cursor-pointer"><span class="ost-play-icon">▶</span> MP3</button>` : ''}
          ${t.video ? `<button type="button" onclick="playModalOstTrack('${safeKey}','${safeAudio}','${safeVideo}','video')" title="Смотреть чистый клип" class="h-7 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.14] border border-white/10 text-zinc-300 text-[11px] font-semibold transition-colors cursor-pointer">Клип</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
  sec.classList.remove('hidden');
}

// =========================================================================
// 13. CHARACTERS & SEIYUU STRIP + CLICKABLE STUDIO SPOTLIGHT
// =========================================================================
function renderModalCharacters(edges) {
  const sec = document.getElementById('modalCharactersSection');
  const track = document.getElementById('modalCharactersTrack');
  if (!sec || !track) return;
  if (!Array.isArray(edges) || !edges.length) {
    sec.classList.add('hidden');
    return;
  }
  track.innerHTML = edges.slice(0, 10).map(e => {
    const ch = e?.node;
    if (!ch) return '';
    const va = Array.isArray(e.voiceActors) && e.voiceActors[0] ? e.voiceActors[0] : null;
    const isMain = e.role === 'MAIN';
    return `
      <div class="character-pill-card">
        <img src="${escapeHtml(ch.image?.medium || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" loading="lazy" decoding="async" class="w-11 h-14 rounded-lg object-cover shrink-0 bg-dark-900" />
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-xs font-bold text-white truncate">${escapeHtml(ch.name?.full || '')}</div>
          <div class="text-[10px] font-semibold ${isMain ? 'text-brand-300' : 'text-zinc-500'}">${isMain ? 'Главный герой' : 'Второстепенный'}</div>
          ${va ? `<div class="text-[10px] text-zinc-400 truncate" title="Сэйю (JP)">🎙 ${escapeHtml(va.name?.full || '')}</div>` : ''}
        </div>
      </div>
    `;
  }).join('');
  sec.classList.remove('hidden');
}

function scrollCharactersTrack(dir) {
  const el = document.getElementById('modalCharactersTrack');
  if (!el) return;
  el.scrollBy({ left: dir * 440, behavior: 'smooth' });
}

async function openStudioSpotlight(studioName) {
  const name = String(studioName || '').trim();
  if (!name || name === '—') return;
  closePlayerModal();
  navigateTo('home');
  showToast(`Загружаем лучшие работы студии ${name}...`);

  const gql = `query ($search: String) {
    Studio(search: $search) {
      id name
      media(sort: POPULARITY_DESC, perPage: 20, isMain: true) {
        nodes {
          id idMal averageScore seasonYear episodes format status
          title { romaji english }
          coverImage { extraLarge large }
          bannerImage
          genres
          description(asHtml: false)
        }
      }
    }
  }`;

  const data = await fetchAniListGraphQL(gql, { search: name }, `studio_spot_${name.toLowerCase()}`);
  const st = data?.Studio;
  const nodes = st?.media?.nodes;
  if (!Array.isArray(nodes) || !nodes.length) {
    showToast(`Не удалось найти тайтлы студии ${name}`);
    return;
  }

  const mapped = nodes
    .filter(m => m && m.format !== 'MUSIC')
    .map(m => registerAnime({
      id: `almal_${m.idMal || m.id}`,
      malId: m.idMal || null,
      title: m.title?.english || m.title?.romaji || 'Anime',
      altTitle: m.title?.romaji || m.title?.english || '',
      year: m.seasonYear || '',
      type: m.format === 'MOVIE' ? 'Фильм' : m.format === 'OVA' ? 'OVA' : 'ТВ',
      episodes: m.episodes || 0,
      rating: m.averageScore ? (m.averageScore / 10).toFixed(1) : '',
      ratingSource: m.averageScore ? 'AL' : '',
      isOngoing: m.status === 'RELEASING',
      genres: (m.genres || []).slice(0, 3),
      poster: m.coverImage?.extraLarge || m.coverImage?.large || POSTER_FALLBACK_SVG,
      backgroundCover: m.bannerImage || '',
      desc: String(m.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    }));

  state.activeStudioFilter = { name: st.name || name, items: mapped };
  const banner = document.getElementById('studioFilterBanner');
  const titleEl = document.getElementById('studioFilterTitle');
  const countEl = document.getElementById('studioFilterCount');
  if (titleEl) titleEl.textContent = st.name || name;
  if (countEl) countEl.textContent = `· ${mapped.length} релизов`;
  if (banner) banner.classList.remove('hidden');

  const grid = document.getElementById('animeCatalogGrid');
  if (grid) {
    const sTierIds = new Set((state.tierList.S || []).map(x => x.id));
    grid.innerHTML = mapped.map((a, i) => buildAnimeCardHtml(a, i, sTierIds)).join('');
  }
  document.getElementById('infiniteScrollSentinel')?.classList.add('hidden');
  document.getElementById('studioFilterBanner')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function clearStudioSpotlight() {
  state.activeStudioFilter = null;
  document.getElementById('studioFilterBanner')?.classList.add('hidden');
  document.getElementById('infiniteScrollSentinel')?.classList.toggle('hidden', state.feedTab === 'mylist');
  renderCatalogGrid();
}

// =========================================================================
// 14. SMART UNSEEN SIMILAR FILTER WITH MATCH PERCENTAGE
// =========================================================================
function isAniListMediaSeenByUser(media) {
  if (!media) return false;
  const malId = Number(media.idMal) || 0;
  const tNorms = [media.title?.romaji, media.title?.english].map(normalizeTitleForMatch).filter(Boolean);

  const checkObj = (a) => {
    if (!a) return false;
    if (malId && Number(a.malId) === malId) return true;
    const aRu = normalizeTitleForMatch(a.title);
    const aEn = normalizeTitleForMatch(a.altTitle);
    return tNorms.some(t => t && (t === aRu || t === aEn));
  };

  for (const a of Object.values(state.myList || {})) {
    if ((a.userStatus === 'completed' || a.userStatus === 'watching') && checkObj(a)) return true;
  }
  for (const h of Object.values(state.watchHistory || {})) {
    if (checkObj(h?.anime)) return true;
  }
  return false;
}

function toggleSimilarHideSeen() {
  state.similarHideSeen = !(state.similarHideSeen !== false);
  renderFilteredModalSimilar();
}

function renderFilteredModalSimilar() {
  const grid = document.getElementById('modalSimilarGrid');
  const lbl = document.getElementById('modalSimilarSourceLbl');
  const btn = document.getElementById('similarHideSeenBtn');
  const recNodes = state.currentSimilarRecs || [];
  if (!grid || !recNodes.length) return;

  const allRecs = recNodes.map(n => n?.mediaRecommendation).filter(Boolean);
  if (!allRecs.length) return;

  const hideSeen = state.similarHideSeen !== false;
  const seenCount = allRecs.filter(isAniListMediaSeenByUser).length;
  const filtered = hideSeen ? allRecs.filter(m => !isAniListMediaSeenByUser(m)) : allRecs;
  const list = (filtered.length ? filtered : allRecs).slice(0, 4);

  if (btn) {
    if (seenCount > 0) {
      btn.classList.remove('hidden');
      btn.textContent = hideSeen ? `Скрыто просмотренных: ${seenCount}` : `Показаны все (${seenCount} просм.)`;
    } else {
      btn.classList.add('hidden');
    }
  }
  if (lbl) lbl.textContent = 'Рекомендации AniList';

  const curGenres = new Set((state.currentAnime?.genres || []).map(g => g.toLowerCase()));
  grid.innerHTML = list.map(m => {
    const title = m.title?.english || m.title?.romaji || 'Anime';
    const safeTitleJs = escapeHtml(title).replace(/'/g, "\\'");
    const score = m.averageScore ? (m.averageScore / 10).toFixed(1) : '';
    const matchPct = Math.min(98, Math.max(72, Math.round((Number(m.averageScore) || 78) * 0.85 + Math.min(18, (m.genres || []).length * 4))));
    return `
      <div
        onclick="openAnimeBySearchQuery('${safeTitleJs}')"
        class="p-2.5 rounded-2xl bg-dark-800/80 hover:bg-dark-800 border border-white/10 hover:border-brand-500/50 transition-colors cursor-pointer flex items-center gap-3 group"
      >
        <img src="${escapeHtml(m.coverImage?.extraLarge || m.coverImage?.large || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" decoding="async" class="w-12 h-16 rounded-lg object-cover shrink-0" />
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-xs font-bold text-white line-clamp-2 group-hover:text-brand-300 leading-tight">${escapeHtml(title)}</div>
          <div class="text-[11px] text-amber-300 font-semibold tabular-nums">${score ? '★ ' + score : ''} ${m.startDate?.year || ''}</div>
          <div class="text-[10px] text-emerald-400/90 font-semibold tabular-nums">${matchPct}% совпадение</div>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// 15. SEASONAL GUIDE MAGAZINE PAGE (#page-seasons)
// =========================================================================
const SEASON_NAMES_RU = { WINTER: 'Зима', SPRING: 'Весна', SUMMER: 'Лето', FALL: 'Осень' };

function getDefaultSeasonChoice() {
  const d = new Date();
  const m = d.getMonth() + 1;
  const season = m <= 3 ? 'WINTER' : m <= 6 ? 'SPRING' : m <= 9 ? 'SUMMER' : 'FALL';
  return { season, year: Math.min(2026, d.getFullYear()) };
}

function selectSeasonGuideSeason(season) {
  if (!state.seasonGuide) state.seasonGuide = { ...getDefaultSeasonChoice(), filter: 'all', items: [] };
  state.seasonGuide.season = season;
  loadSeasonGuidePage();
}

function selectSeasonGuideYear(year) {
  if (!state.seasonGuide) state.seasonGuide = { ...getDefaultSeasonChoice(), filter: 'all', items: [] };
  state.seasonGuide.year = Number(year) || 2026;
  loadSeasonGuidePage();
}

function selectSeasonGuideFilter(filterKey) {
  if (!state.seasonGuide) state.seasonGuide = { ...getDefaultSeasonChoice(), filter: 'all', items: [] };
  state.seasonGuide.filter = filterKey;
  renderSeasonGuideGrid();
}

function syncSeasonGuideControls() {
  const sg = state.seasonGuide || getDefaultSeasonChoice();
  const heading = document.getElementById('seasonGuideHeading');
  if (heading) heading.textContent = `Сезонный гид · ${SEASON_NAMES_RU[sg.season] || sg.season} ${sg.year}`;
  const yrSel = document.getElementById('seasonGuideYearSelect');
  if (yrSel) yrSel.value = String(sg.year);

  document.querySelectorAll('.sg-season-btn').forEach(btn => {
    const active = btn.getAttribute('data-sg-season') === sg.season;
    btn.className = active
      ? 'sg-season-btn px-3.5 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold cursor-pointer'
      : 'sg-season-btn px-3.5 py-1.5 rounded-xl text-zinc-400 hover:text-white text-xs font-semibold cursor-pointer';
  });
  document.querySelectorAll('.sg-filter-btn').forEach(btn => {
    const active = btn.getAttribute('data-sg-filter') === (sg.filter || 'all');
    btn.className = active
      ? 'sg-filter-btn px-3 py-1.5 rounded-xl bg-white/[0.12] border border-white/20 text-white text-xs font-bold cursor-pointer'
      : 'sg-filter-btn px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-semibold cursor-pointer';
  });
}

const ANILIST_GENRE_RU = {
  Action: 'Экшен',
  Adventure: 'Приключения',
  Comedy: 'Комедия',
  Drama: 'Драма',
  Ecchi: 'Этти',
  Fantasy: 'Фэнтези',
  Horror: 'Ужасы',
  'Mahou Shoujo': 'Махо-сёдзё',
  Mecha: 'Меха',
  Music: 'Музыка',
  Mystery: 'Детектив',
  Psychological: 'Психологическое',
  Romance: 'Романтика',
  'Sci-Fi': 'Фантастика',
  'Slice of Life': 'Повседневность',
  Sports: 'Спорт',
  Supernatural: 'Сверхъестественное',
  Thriller: 'Триллер'
};

function translateAniListGenreRu(g) {
  const key = String(g || '').trim();
  return ANILIST_GENRE_RU[key] || key;
}

function findLocalRussianTitleByMalId(malId) {
  const idNum = Number(malId);
  if (!idNum) return null;
  for (const item of animeRegistry.values()) {
    if (item && Number(item.malId) === idNum && item.title && /[а-яё]/i.test(item.title)) {
      return item;
    }
  }
  return null;
}

const SEASON_GUIDE_MEM_CACHE = new Map();
const SEASON_GUIDE_YEAR_INFLIGHT = new Map();
let seasonGuideReqSeq = 0;

function readSeasonGuideSessionCache(season, year) {
  const key = `${season}_${year}`;
  if (SEASON_GUIDE_MEM_CACHE.has(key)) return SEASON_GUIDE_MEM_CACHE.get(key);
  try {
    const raw = JSON.parse(sessionStorage.getItem(`kitsune_sg_v3_${key}`) || 'null');
    if (raw && Array.isArray(raw.items) && raw.items.length && (Date.now() - (raw.ts || 0) < 30 * 60 * 1000)) {
      const hydrated = raw.items.map(a => registerAnime(a));
      SEASON_GUIDE_MEM_CACHE.set(key, hydrated);
      return hydrated;
    }
  } catch (e) {}
  return null;
}

function writeSeasonGuideSessionCache(season, year, items) {
  const key = `${season}_${year}`;
  SEASON_GUIDE_MEM_CACHE.set(key, items);
  try {
    sessionStorage.setItem(`kitsune_sg_v3_${key}`, JSON.stringify({ ts: Date.now(), items }));
  } catch (e) {}
}

function normalizeSeasonGuideMedia(media, year) {
  if (!Array.isArray(media)) return [];
  return media.map(m => {
    const hasPrequel = (m.relations?.edges || []).some(e => e?.relationType === 'PREQUEL');
    const isMovie = m.format === 'MOVIE';
    if (m.idMal && m.nextAiringEpisode?.airingAt) {
      airingCountdownCache.set(Number(m.idMal), {
        episode: m.nextAiringEpisode.episode,
        airingAt: m.nextAiringEpisode.airingAt,
        fetchedAt: Date.now()
      });
    }
    const localRu = m.idMal ? findLocalRussianTitleByMalId(m.idMal) : null;
    const enTitle = m.title?.english || m.title?.romaji || 'Anime';
    return registerAnime({
      id: localRu?.id || `sg_${m.idMal || m.id}`,
      malId: m.idMal || null,
      title: localRu?.title || enTitle,
      titleEn: enTitle,
      altTitle: m.title?.romaji || m.title?.english || '',
      year: m.startDate?.year || year,
      type: isMovie ? 'Фильм' : m.format === 'OVA' ? 'OVA' : 'ТВ',
      episodes: m.episodes || localRu?.episodes || 0,
      rating: m.averageScore ? (m.averageScore / 10).toFixed(1) : (localRu?.rating || ''),
      ratingSource: m.averageScore ? 'AL' : (localRu?.ratingSource || ''),
      isOngoing: m.status === 'RELEASING',
      isAnnouncement: m.status === 'NOT_YET_RELEASED',
      genres: (m.genres || []).slice(0, 3).map(translateAniListGenreRu),
      poster: m.coverImage?.large || m.coverImage?.extraLarge || localRu?.poster || POSTER_FALLBACK_SVG,
      backgroundCover: localRu?.backgroundCover || '',
      desc: localRu?.desc || '',
      studioName: m.studios?.nodes?.[0]?.name || '',
      seasonKind: isMovie ? 'movie' : hasPrequel ? 'sequel' : 'new'
    });
  });
}

// Fetch ALL 4 seasons of a year in ONE lean batched AniList GraphQL request so switching Зима/Весна/Лето/Осень is 0ms instant!
function fetchFullYearSeasonsBatched(year) {
  const y = Number(year) || 2026;
  if (SEASON_GUIDE_YEAR_INFLIGHT.has(y)) return SEASON_GUIDE_YEAR_INFLIGHT.get(y);

  const fields = `id idMal averageScore episodes format status title{romaji english} coverImage{large} genres studios(isMain:true){nodes{name}} startDate{year} nextAiringEpisode{episode airingAt} relations{edges{relationType}}`;
  const gql = `query ($y: Int) {
    WINTER: Page(perPage: 28) { media(season: WINTER, seasonYear: $y, type: ANIME, sort: POPULARITY_DESC) { ${fields} } }
    SPRING: Page(perPage: 28) { media(season: SPRING, seasonYear: $y, type: ANIME, sort: POPULARITY_DESC) { ${fields} } }
    SUMMER: Page(perPage: 28) { media(season: SUMMER, seasonYear: $y, type: ANIME, sort: POPULARITY_DESC) { ${fields} } }
    FALL: Page(perPage: 28) { media(season: FALL, seasonYear: $y, type: ANIME, sort: POPULARITY_DESC) { ${fields} } }
  }`;

  const prom = (async () => {
    const data = await fetchAniListGraphQL(gql, { y }, `sg_year_batch_${y}`);
    if (data && typeof data === 'object') {
      ['WINTER', 'SPRING', 'SUMMER', 'FALL'].forEach(s => {
        const list = normalizeSeasonGuideMedia(data[s]?.media, y);
        if (list.length) writeSeasonGuideSessionCache(s, y, list);
      });
      return true;
    }
    return false;
  })().finally(() => {
    SEASON_GUIDE_YEAR_INFLIGHT.delete(y);
  });

  SEASON_GUIDE_YEAR_INFLIGHT.set(y, prom);
  return prom;
}

async function loadSeasonGuidePage() {
  if (!state.seasonGuide) state.seasonGuide = { ...getDefaultSeasonChoice(), filter: 'all', items: [] };
  syncSeasonGuideControls();

  const grid = document.getElementById('seasonGuideGrid');
  const statusEl = document.getElementById('seasonGuideStatus');
  if (!grid) return;

  const { season, year } = state.seasonGuide;
  const reqId = ++seasonGuideReqSeq;

  // 1. Instant 0ms hit from memory or sessionStorage cache (ZERO skeleton flash, ZERO redundant DOM rebuild!)
  const cached = readSeasonGuideSessionCache(season, year);
  if (cached && cached.length) {
    state.seasonGuide.items = cached;
    if (statusEl) {
      statusEl.textContent = `${SEASON_NAMES_RU[season]} ${year} · Реальные данные AniList (клик сразу открывает просмотр)`;
    }
    const desiredRenderKey = `${season}_${year}_${state.seasonGuide.filter || 'all'}`;
    if (grid.dataset.renderedSgKey !== desiredRenderKey || !grid.children.length) {
      renderSeasonGuideGrid();
    }
    // Quietly make sure sibling seasons of this year are warm too
    const allWarm = ['WINTER', 'SPRING', 'SUMMER', 'FALL'].every(s => readSeasonGuideSessionCache(s, year));
    if (!allWarm) fetchFullYearSeasonsBatched(year);
    return;
  }

  // 2. Show skeletons only on real cold network fetch
  if (statusEl) statusEl.textContent = `Загружаем премьеры сезона ${SEASON_NAMES_RU[season]} ${year}...`;
  grid.innerHTML = Array.from({ length: 10 }, () => `
    <div class="rounded-2xl overflow-hidden bg-dark-900/90 border border-white/[0.06]">
      <div class="skeleton-box aspect-[2/3] w-full"></div>
      <div class="p-3.5 space-y-2"><div class="skeleton-box h-3.5 w-4/5 rounded-md"></div><div class="skeleton-box h-2.5 w-1/2 rounded-md"></div></div>
    </div>
  `).join('');

  // Fetch all 4 seasons of this year in ONE lean request (faster + warms all 3 sibling seasons immediately!)
  await fetchFullYearSeasonsBatched(year);
  if (reqId !== seasonGuideReqSeq) return; // User already switched again -> ignore stale response

  let items = readSeasonGuideSessionCache(season, year);

  // 3. Fast Yani.tv fallback if AniList is rate-limited / unreachable
  if (!items || !items.length) {
    const yRaw = await fetchYaniJson(`/anime?limit=28&sort=top&from_year=${encodeURIComponent(year)}&to_year=${encodeURIComponent(year)}`, 5000);
    if (reqId !== seasonGuideReqSeq) return;
    const yNorm = (Array.isArray(yRaw) ? yRaw : []).map(normalizeYaniAnime).filter(Boolean).map(a => {
      a.seasonKind = a.type === 'Фильм' ? 'movie' : 'new';
      return a;
    });
    if (yNorm.length) {
      items = yNorm;
      writeSeasonGuideSessionCache(season, year, items);
    }
  }

  if (!items || !items.length) {
    if (statusEl) statusEl.textContent = `Нет данных за сезон ${SEASON_NAMES_RU[season]} ${year}.`;
    grid.innerHTML = `<div class="col-span-full py-12 text-center text-xs text-zinc-400">Ничего не найдено за этот сезон.</div>`;
    return;
  }

  state.seasonGuide.items = items;
  if (statusEl) {
    statusEl.textContent = `${SEASON_NAMES_RU[season]} ${year} · Реальные данные (клик сразу открывает просмотр с русскими озвучками)`;
  }
  renderSeasonGuideGrid();
}

function renderSeasonGuideGrid() {
  syncSeasonGuideControls();
  const grid = document.getElementById('seasonGuideGrid');
  const counter = document.getElementById('seasonGuideCounter');
  if (!grid || !state.seasonGuide) return;

  const filter = state.seasonGuide.filter || 'all';
  grid.dataset.renderedSgKey = `${state.seasonGuide.season}_${state.seasonGuide.year}_${filter}`;
  const items = (state.seasonGuide.items || []).filter(a => filter === 'all' || a.seasonKind === filter);
  if (counter) counter.textContent = `Показано: ${items.length}`;

  if (!items.length) {
    grid.innerHTML = `<div class="col-span-full py-12 text-center text-xs text-zinc-400">В этой категории сезона премьер нет.</div>`;
    return;
  }

  grid.innerHTML = items.map(a => {
    const localRu = a.malId ? findLocalRussianTitleByMalId(a.malId) : null;
    const displayTitle = localRu?.title || a.title;
    const ruGenres = (a.genres || []).slice(0, 2).map(translateAniListGenreRu);
    const safeTitle = escapeHtml(a.altTitle || a.titleEn || displayTitle).replace(/'/g, "\\'");
    const kindLabel = a.seasonKind === 'movie' ? 'Фильм' : a.seasonKind === 'sequel' ? 'Продолжение' : 'Новинка';
    const kindCls = a.seasonKind === 'sequel'
      ? 'bg-[#090a0e]/90 border-amber-400/55 text-amber-300 shadow-[0_2px_10px_rgba(0,0,0,0.65)]'
      : a.seasonKind === 'movie'
      ? 'bg-[#090a0e]/90 border-sky-400/55 text-sky-300 shadow-[0_2px_10px_rgba(0,0,0,0.65)]'
      : 'bg-[#090a0e]/90 border-emerald-400/55 text-emerald-300 shadow-[0_2px_10px_rgba(0,0,0,0.65)]';
    return `
      <article
        onclick="openSeasonGuideAnime('${escapeHtml(a.id)}', '${safeTitle}')"
        onmouseenter="scheduleCardQuickPeek(event, '${escapeHtml(a.id)}')"
        onmouseleave="cancelCardQuickPeek()"
        class="anime-card group cursor-pointer"
      >
        <div class="card-surface">
          <div class="card-poster-wrap relative aspect-[2/3] bg-dark-800 overflow-hidden">
            <img src="${escapeHtml(a.poster)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="${escapeHtml(displayTitle)}" loading="lazy" decoding="async" class="card-poster-img w-full h-full object-cover" />
            <div class="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/90 via-black/35 to-transparent"></div>
            <span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-wide ${kindCls}">${kindLabel}</span>
            ${a.rating ? `<span class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-[#090a0e]/90 border border-white/10 text-amber-300 text-[11px] font-bold tabular-nums shadow-[0_2px_10px_rgba(0,0,0,0.65)]">★ ${escapeHtml(a.rating)}</span>` : ''}
            <div class="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between text-[11px] font-medium text-zinc-200 tabular-nums">
              <span class="truncate">${escapeHtml(a.studioName || a.type)}</span>
              ${a.isOngoing && a.malId ? `<span data-airing-mal="${a.malId}" class="airing-countdown-inline inline-flex items-center gap-1 text-emerald-300 font-bold shrink-0"><span class="airing-pulse-dot w-1.5 h-1.5 rounded-full bg-emerald-400"></span><span class="airing-countdown-text">${escapeHtml(formatAiringCountdown(getCachedAiringEntry(a.malId), false))}</span></span>` : (a.episodes ? `<span>${a.episodes} эп.</span>` : '')}
            </div>
          </div>
          <div class="p-3.5 space-y-1">
            <h3 class="font-display font-bold text-[13px] text-white line-clamp-2 group-hover:text-brand-300 transition-colors leading-snug">${escapeHtml(displayTitle)}</h3>
            <div class="text-[11px] text-zinc-400 truncate">${escapeHtml(ruGenres.join(' · '))}</div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

async function openSeasonGuideAnime(id, queryTitle) {
  const anime = getAnimeById(id);
  if (anime && (anime.isAnnouncement || anime.yaniId || anime.anilibriaId)) {
    openAnimePlayer(anime);
    return;
  }
  if (anime?.malId) {
    // Instant match if already hydrated in local animeRegistry
    const existingLocal = Array.from(animeRegistry.values()).find(x =>
      x && x.id !== anime.id && Number(x.malId) === Number(anime.malId) && (x.anilibriaId || x.yaniId)
    );
    if (existingLocal) {
      openAnimePlayer(existingLocal);
      return;
    }
    showToast(`Открываем «${anime.title}»...`);
    const yRaw = await fetchYaniJson(`/anime?q=${encodeURIComponent(queryTitle)}&limit=6`, 3000);
    const yList = Array.isArray(yRaw) ? yRaw.map(normalizeYaniAnime).filter(Boolean) : [];
    const exact = yList.find(x => Number(x.malId) === Number(anime.malId)) || yList[0];
    if (exact) {
      openAnimePlayer(Object.assign({}, anime, exact, { backgroundCover: anime.backgroundCover || exact.backgroundCover }));
      return;
    }
  }
  if (anime) openAnimePlayer(anime);
  else openAnimeBySearchQuery(queryTitle);
}

// =========================================================================
// 16. DESKTOP QUICK-PEEK HOVER POPOVER (SINGLE REUSABLE GPU CARD)
// =========================================================================
let quickPeekOpenTimer = null;
let quickPeekHideTimer = null;
let quickPeekActiveId = '';

function scheduleCardQuickPeek(e, animeId) {
  if (!animeId || window.innerWidth < 1024 || document.body.classList.contains('player-open')) return;
  if (window.matchMedia && window.matchMedia('(hover: none)').matches) return;
  const cardEl = e?.currentTarget;
  if (!cardEl) return;

  clearTimeout(quickPeekHideTimer);
  clearTimeout(quickPeekOpenTimer);
  quickPeekOpenTimer = setTimeout(() => {
    if (document.body.classList.contains('player-open') || document.body.classList.contains('is-scrolling')) return;
    const anime = getAnimeById(animeId);
    const pop = document.getElementById('cardQuickPeekPopover');
    if (!anime || !pop) return;

    const rect = cardEl.getBoundingClientRect();
    if (rect.width === 0 || rect.bottom < 0 || rect.top > window.innerHeight) return;

    quickPeekActiveId = animeId;
    const hist = state.watchHistory[anime.id];
    const safeId = escapeHtml(anime.id);
    const ctaText = hist ? `Продолжить · Серия ${hist.episode}` : 'Смотреть с 1-й серии';
    const cover = anime.backgroundCover || anime.posterFull || anime.poster || POSTER_FALLBACK_SVG;
    const hasWide = Boolean(anime.backgroundCover);

    pop.innerHTML = `
      <div class="relative aspect-video bg-dark-800 overflow-hidden">
        <img src="${escapeHtml(cover)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-full h-full object-cover ${hasWide ? 'object-center' : 'object-[50%_20%]'}" />
        <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111116] via-[#111116]/35 to-transparent"></div>
        ${anime.rating ? `<span class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/85 text-amber-300 text-[11px] font-bold tabular-nums">★ ${escapeHtml(anime.rating)}</span>` : ''}
        <span class="absolute bottom-2 left-3 text-[11px] font-semibold text-zinc-300 tabular-nums">${[anime.year, anime.type, anime.episodes ? anime.episodes + ' эп.' : ''].filter(Boolean).join(' · ')}</span>
      </div>
      <div class="p-3.5 space-y-2.5">
        <div class="font-display font-bold text-sm text-white leading-snug line-clamp-2">${escapeHtml(getAnimeDisplayTitle(anime))}</div>
        ${(anime.genres && anime.genres.length) ? `<div class="flex flex-wrap gap-1">${anime.genres.slice(0, 3).map(g => `<span class="px-2 py-0.5 rounded-md bg-white/[0.06] border border-white/[0.08] text-[10px] font-semibold text-zinc-300">${escapeHtml(g)}</span>`).join('')}</div>` : ''}
        <p class="text-[11px] text-zinc-400 leading-relaxed line-clamp-3">${escapeHtml(anime.desc || 'Открой карточку, чтобы выбрать озвучку, посмотреть трейлер и хронологию.')}</p>
        <div class="flex items-center gap-2 pt-1">
          <button type="button" onclick="hideCardQuickPeek(true); openAnimeById('${safeId}', ${hist ? Number(hist.episode) : 'null'}, ${hist ? Number(hist.time) || 0 : 0})" class="flex-1 py-2 px-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-colors cursor-pointer">${ctaText}</button>
        </div>
      </div>
    `;

    const popW = 312;
    const popH = 330;
    const margin = 12;
    // Prefer right side of hovered card, flip left if near right edge
    let left = rect.right + 10;
    if (left + popW > window.innerWidth - margin) {
      left = Math.max(margin, rect.left - popW - 10);
    }
    let top = rect.top + (rect.height - popH) * 0.2;
    top = Math.max(66, Math.min(window.innerHeight - popH - margin, top));

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
    pop.setAttribute('aria-hidden', 'false');
    pop.classList.add('is-open');
  }, 580);
}

function keepCardQuickPeekOpen() {
  clearTimeout(quickPeekHideTimer);
}

function cancelCardQuickPeek() {
  clearTimeout(quickPeekOpenTimer);
  quickPeekHideTimer = setTimeout(() => hideCardQuickPeek(true), 160);
}

function hideCardQuickPeek(immediate = false) {
  clearTimeout(quickPeekOpenTimer);
  clearTimeout(quickPeekHideTimer);
  const doHide = () => {
    quickPeekActiveId = '';
    const pop = document.getElementById('cardQuickPeekPopover');
    if (pop) {
      pop.classList.remove('is-open');
      pop.setAttribute('aria-hidden', 'true');
    }
  };
  if (immediate) doHide();
  else quickPeekHideTimer = setTimeout(doHide, 120);
}

window.addEventListener('scroll', () => {
  if (quickPeekActiveId) hideCardQuickPeek(true);
}, { passive: true });

// =========================================================================
// 17. REAL P2P FRIENDS BY NICKNAME, LIVE AVATARS & 1-ON-1 DM MESSENGER
// =========================================================================
const CYR_TRANSLIT_MAP = {
  а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',
  н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sch',
  ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'
};

function nickToSocialPeerId(rawNick) {
  const clean = String(rawNick || '').trim().replace(/^@+/, '').toLowerCase();
  if (!clean) return '';
  let slug = '';
  let hash = 5381;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    hash = ((hash << 5) + hash) ^ ch.charCodeAt(0);
    if (CYR_TRANSLIT_MAP[ch] !== undefined) slug += CYR_TRANSLIT_MAP[ch];
    else if (/[a-z0-9]/.test(ch)) slug += ch;
    else slug += '-';
  }
  slug = slug.replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 18) || 'user';
  const hex = (hash >>> 0).toString(16).slice(0, 5);
  return `kitsune-u-${slug}-${hex}`;
}

const socialP2p = {
  peer: null,
  myPeerId: '',
  ready: false,
  conns: new Map(),      // nickKey -> DataConnection
  liveProfiles: new Map(), // nickKey -> { nickname, avatar, frame, rank, watchingNow, online, collectionCount, favoritesCount, showcase }
  activeDmNickKey: '',
  dmChats: {},           // nickKey -> [{ id, sender, isSelf, text, ts, avatar, delivered, wpInvite, animeCard }]
  unreadByNick: {},      // nickKey -> number
  outboundQueue: {}      // nickKey -> [packets]
};

function getDmStorageKey() {
  return `${getStoragePrefix()}_dm_chats`;
}

function loadSocialDmChats() {
  socialP2p.dmChats = safeJsonParse(localStorage.getItem(getDmStorageKey()), {});
}

function saveSocialDmChats() {
  try { localStorage.setItem(getDmStorageKey(), JSON.stringify(socialP2p.dmChats)); } catch (e) {}
}

function isSocialFriendOnline(nickKey) {
  const conn = socialP2p.conns.get(nickKey);
  return Boolean(conn && conn.open);
}

function getNormalizedFriendsList() {
  const seen = new Set();
  const res = [];
  (state.friendsList || []).forEach(entry => {
    const rawNick = typeof entry === 'string' ? entry : (entry?.nickname || entry?.name || '');
    const cleanNick = String(rawNick || '').trim().replace(/^@+/, '');
    if (!cleanNick) return;
    const nk = normalizeNickKey(cleanNick);
    if (seen.has(nk)) return;
    seen.add(nk);

    const localAcc = findUserByNicknameOrEmail(cleanNick) || (entry?.email ? findUserByNicknameOrEmail(entry.email) : null);
    const live = socialP2p.liveProfiles.get(nk);
    const storedObj = (typeof entry === 'object' && entry) ? entry : {};

    res.push({
      nickname: live?.nickname || localAcc?.nickname || cleanNick,
      nickKey: nk,
      email: localAcc?.email || storedObj.email || '',
      avatar: live?.avatar || localAcc?.avatar || storedObj.avatar || '',
      avatarEmoji: localAcc?.avatarEmoji || cleanNick.charAt(0).toUpperCase(),
      frame: live?.frame || localAcc?.frame || storedObj.frame || '',
      rank: live?.rank || localAcc?.rank || storedObj.rank || 'Участник KITSUNE',
      watchingNow: live?.watchingNow || null,
      bio: live?.bio || localAcc?.bio || storedObj.bio || '',
      showcase: live?.showcase || localAcc?.showcase || storedObj.showcase || [],
      collection: live?.collection || localAcc?.collection || storedObj.collection || [],
      favorites: live?.favorites || localAcc?.favorites || storedObj.favorites || [],
      collectionCount: live?.collectionCount ?? localAcc?.collection?.length ?? storedObj.collectionCount ?? 0,
      favoritesCount: live?.favoritesCount ?? localAcc?.favorites?.length ?? storedObj.favoritesCount ?? 0,
      online: isSocialFriendOnline(nk)
    });
  });
  return res;
}

function compactAnimeListForP2p(items, limit = 40) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, limit).filter(a => a && a.id).map(a => ({
    id: a.id,
    title: a.title || '',
    titleEn: a.titleEn || '',
    poster: a.poster || '',
    rating: a.rating || '',
    year: a.year || '',
    type: a.type || '',
    genres: Array.isArray(a.genres) ? a.genres.slice(0, 3) : []
  }));
}

function upsertFriendRecord(profileData) {
  const cleanNick = String(profileData?.nickname || '').trim().replace(/^@+/, '');
  if (!cleanNick) return null;
  const nk = normalizeNickKey(cleanNick);
  if (!Array.isArray(state.friendsList)) state.friendsList = [];

  const idx = state.friendsList.findIndex(f => normalizeNickKey(typeof f === 'string' ? f : f?.nickname) === nk);
  const existing = idx >= 0 && typeof state.friendsList[idx] === 'object' ? state.friendsList[idx] : {};
  const merged = Object.assign({}, existing, {
    nickname: cleanNick,
    nickKey: nk,
    avatar: profileData.avatar || existing.avatar || '',
    frame: profileData.frame ?? existing.frame ?? '',
    rank: profileData.rank || existing.rank || 'Участник KITSUNE',
    bio: profileData.bio || existing.bio || '',
    collectionCount: profileData.collectionCount ?? existing.collectionCount ?? 0,
    favoritesCount: profileData.favoritesCount ?? existing.favoritesCount ?? 0,
    showcase: Array.isArray(profileData.showcase) && profileData.showcase.length ? compactAnimeListForP2p(profileData.showcase, 3) : (existing.showcase || []),
    collection: Array.isArray(profileData.collection) && profileData.collection.length ? compactAnimeListForP2p(profileData.collection, 40) : (existing.collection || []),
    favorites: Array.isArray(profileData.favorites) && profileData.favorites.length ? compactAnimeListForP2p(profileData.favorites, 40) : (existing.favorites || [])
  });
  if (idx >= 0) state.friendsList[idx] = merged;
  else state.friendsList.push(merged);
  saveUserScopedData();
  syncFriendsCountBadge();
  return merged;
}

function getSelfSocialHelloPacket() {
  const nick = getMySocialNickname();
  const completed = typeof getCompletedCollectionItems === 'function' ? getCompletedCollectionItems() : [];
  const favItems = Object.values(state.favorites || {});
  return {
    type: 'social_hello',
    nickname: nick,
    nickKey: normalizeNickKey(nick),
    avatar: getCompactAvatarForP2p(),
    frame: state.siteSettings?.avatarFrame || '',
    rank: document.getElementById('profileRankBadge')?.textContent || 'Киноман',
    bio: state.user?.bio || '',
    collectionCount: completed.length,
    favoritesCount: favItems.length,
    showcase: compactAnimeListForP2p(state.collectionShowcase || [], 3),
    collection: compactAnimeListForP2p(completed, 40),
    favorites: compactAnimeListForP2p(favItems, 40),
    watchingNow: state.currentAnime && document.body.classList.contains('player-open')
      ? { id: state.currentAnime.id, title: getAnimeDisplayTitle(state.currentAnime), episode: state.currentEpisode || 1 }
      : null
  };
}

function syncSocialSelfCardUI() {
  const nick = getMySocialNickname();
  const avSlot = document.getElementById('socialSelfAvatarSlot');
  const nickLbl = document.getElementById('socialSelfNickLabel');
  const inp = document.getElementById('quickSocialNickInput');
  const dot = document.getElementById('socialP2pStatusDot');
  const stTxt = document.getElementById('socialP2pStatusText');

  const myAv = state.customAvatar || state.user?.avatar || '';
  if (avSlot) avSlot.innerHTML = renderAvatarInnerHtml(myAv, nick, 'text-base');
  if (nickLbl) nickLbl.textContent = `@${nick}`;
  if (inp && document.activeElement !== inp && nick !== 'Гость') inp.value = nick;

  if (dot && stTxt) {
    if (socialP2p.ready) {
      dot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-400';
      stTxt.textContent = `В сети · @${nick}`;
    } else if (nick === 'Гость') {
      dot.className = 'w-1.5 h-1.5 rounded-full bg-amber-400';
      stTxt.textContent = 'Задай ник, чтобы друзья нашли тебя';
    } else {
      dot.className = 'w-1.5 h-1.5 rounded-full bg-zinc-400';
      stTxt.textContent = 'Подключение к P2P...';
    }
  }

  syncFriendsUnreadBadges();
}

function syncFriendsUnreadBadges() {
  const totalUnread = Object.values(socialP2p.unreadByNick || {}).reduce((s, n) => s + (Number(n) || 0), 0);
  const badge = document.getElementById('friendsUnreadBadge');
  if (badge) {
    badge.classList.toggle('hidden', totalUnread <= 0);
    badge.textContent = String(totalUnread);
  }
}

function saveQuickSocialNickname() {
  const inp = document.getElementById('quickSocialNickInput');
  const nick = String(inp?.value || '').trim().replace(/^@+/, '');
  if (nick.length < 2) {
    showToast('Введи никнейм минимум из 2 символов');
    return;
  }
  localStorage.setItem('kitsune_social_nick', nick);
  if (state.user) {
    state.user.name = nick;
    localStorage.setItem('kitsune_user', JSON.stringify(state.user));
    if (state.user.email && state.accountsDb[state.user.email]) {
      state.accountsDb[state.user.email].name = nick;
      localStorage.setItem('kitsune_accounts_db', JSON.stringify(state.accountsDb));
    }
  }
  syncProfileUI();
  initSocialMessengerPeer(true);
  showToast(`Твой ник для друзей: @${nick}`);
}

function copyMySocialNickname() {
  const nick = getMySocialNickname();
  if (nick === 'Гость') {
    showToast('Сначала задай свой ник в поле слева');
    document.getElementById('quickSocialNickInput')?.focus();
    return;
  }
  try { navigator.clipboard.writeText(nick); } catch (e) {}
  showToast(`Ник «${nick}» скопирован — отправь другу!`);
}

function wireSocialDataConnection(conn, expectedNick = '') {
  let peerNickKey = expectedNick ? normalizeNickKey(expectedNick) : '';

  conn.on('open', () => {
    try { conn.send(getSelfSocialHelloPacket()); } catch (e) {}
    if (peerNickKey) {
      socialP2p.conns.set(peerNickKey, conn);
      flushQueuedDmsFor(peerNickKey);
      renderFriendsTabEnhanced();
    }
  });

  conn.on('data', (msg) => {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'social_hello') {
      const nick = String(msg.nickname || expectedNick || 'Друг').trim().replace(/^@+/, '');
      peerNickKey = normalizeNickKey(nick);
      socialP2p.conns.set(peerNickKey, conn);
      socialP2p.liveProfiles.set(peerNickKey, {
        nickname: nick,
        avatar: msg.avatar || '',
        frame: msg.frame || '',
        rank: msg.rank || 'Участник KITSUNE',
        bio: msg.bio || '',
        watchingNow: msg.watchingNow || null,
        collectionCount: msg.collectionCount || (Array.isArray(msg.collection) ? msg.collection.length : 0),
        favoritesCount: msg.favoritesCount || (Array.isArray(msg.favorites) ? msg.favorites.length : 0),
        showcase: Array.isArray(msg.showcase) ? msg.showcase : [],
        collection: Array.isArray(msg.collection) ? msg.collection : [],
        favorites: Array.isArray(msg.favorites) ? msg.favorites : [],
        online: true
      });
      // Update stored avatar/profile if already in friends list
      const inFriends = (state.friendsList || []).some(f => normalizeNickKey(typeof f === 'string' ? f : f?.nickname) === peerNickKey);
      if (inFriends) upsertFriendRecord(socialP2p.liveProfiles.get(peerNickKey));
      flushQueuedDmsFor(peerNickKey);
      renderFriendsTabEnhanced();
      if (socialP2p.activeDmNickKey === peerNickKey) renderActiveFriendDmHeader();
      // Live-refresh public profile modal if currently viewing this friend
      const pubModal = document.getElementById('publicProfileModal');
      if (pubModal && !pubModal.classList.contains('hidden') && state.viewingPublicUser && normalizeNickKey(state.viewingPublicUser.nickname) === peerNickKey) {
        openFriendProfileOrInvite(nick);
      }
      syncWatchPartyInviteFriendsSelect();
      return;
    }

    if (msg.type === 'dm_message') {
      const fromNick = String(msg.sender || expectedNick || 'Друг').trim().replace(/^@+/, '');
      const nk = normalizeNickKey(fromNick);
      peerNickKey = nk;
      socialP2p.conns.set(nk, conn);
      if (msg.avatar) {
        const prev = socialP2p.liveProfiles.get(nk) || { nickname: fromNick };
        socialP2p.liveProfiles.set(nk, Object.assign({}, prev, { nickname: fromNick, avatar: msg.avatar, online: true }));
      }
      // Ensure sender is in friends list so user can reply immediately
      upsertFriendRecord({ nickname: fromNick, avatar: msg.avatar || '' });

      if (!Array.isArray(socialP2p.dmChats[nk])) socialP2p.dmChats[nk] = [];
      socialP2p.dmChats[nk].push({
        id: msg.id || `m_${Date.now()}`,
        sender: fromNick,
        isSelf: false,
        text: String(msg.text || '').slice(0, 600),
        ts: msg.ts || Date.now(),
        avatar: msg.avatar || '',
        wpInvite: msg.wpInvite || null,
        animeCard: msg.animeCard || null
      });
      if (socialP2p.dmChats[nk].length > 120) socialP2p.dmChats[nk].shift();
      saveSocialDmChats();

      const dmOpen = socialP2p.activeDmNickKey === nk && state.activePage === 'profile' && !document.getElementById('friendDmPanel')?.classList.contains('hidden');
      if (dmOpen) {
        renderActiveFriendDmMessages();
      } else {
        socialP2p.unreadByNick[nk] = (socialP2p.unreadByNick[nk] || 0) + 1;
        syncFriendsUnreadBadges();
        showToast(msg.wpInvite
          ? `🎬 @${fromNick} зовёт в Watch Party! Открой Профиль → Друзья`
          : `💬 @${fromNick}: ${String(msg.text || '').slice(0, 52)}`);
      }
      renderFriendsTabEnhanced();
    }
  });

  conn.on('close', () => {
    if (peerNickKey && socialP2p.conns.get(peerNickKey) === conn) {
      socialP2p.conns.delete(peerNickKey);
      renderFriendsTabEnhanced();
      if (socialP2p.activeDmNickKey === peerNickKey) renderActiveFriendDmHeader();
    }
  });
}

function flushQueuedDmsFor(nickKey) {
  const conn = socialP2p.conns.get(nickKey);
  const queue = socialP2p.outboundQueue[nickKey];
  if (!conn || !conn.open || !Array.isArray(queue) || !queue.length) return;
  while (queue.length) {
    const pkt = queue.shift();
    try { conn.send(pkt); } catch (e) { break; }
  }
}

function connectToFriendByNickP2p(nickname, onConnected = null) {
  const clean = String(nickname || '').trim().replace(/^@+/, '');
  if (!clean || !socialP2p.peer || !socialP2p.ready) return null;
  const nk = normalizeNickKey(clean);
  if (nk === normalizeNickKey(getMySocialNickname())) return null;
  const existing = socialP2p.conns.get(nk);
  if (existing && existing.open) {
    if (typeof onConnected === 'function') onConnected(existing);
    return existing;
  }
  const targetPeerId = nickToSocialPeerId(clean);
  if (!targetPeerId || targetPeerId === socialP2p.myPeerId) return null;
  try {
    const conn = socialP2p.peer.connect(targetPeerId, { reliable: true });
    wireSocialDataConnection(conn, clean);
    if (typeof onConnected === 'function') {
      conn.on('open', () => onConnected(conn));
    }
    return conn;
  } catch (e) {
    return null;
  }
}

function reconnectAllFriendsP2p() {
  if (!socialP2p.ready) {
    initSocialMessengerPeer(true);
    return;
  }
  const friends = getNormalizedFriendsList();
  friends.forEach(f => connectToFriendByNickP2p(f.nickname));
  showToast('Обновляем онлайн-статусы и аватары друзей...');
}

function initSocialMessengerPeer(forceRestart = false) {
  loadSocialDmChats();
  const nick = getMySocialNickname();
  syncSocialSelfCardUI();
  if (nick === 'Гость' || typeof window.Peer === 'undefined') return;
  const targetId = nickToSocialPeerId(nick);
  if (!forceRestart && socialP2p.peer && socialP2p.myPeerId === targetId && !socialP2p.peer.destroyed) return;

  if (socialP2p.peer) {
    try { socialP2p.peer.destroy(); } catch (e) {}
    socialP2p.peer = null;
    socialP2p.ready = false;
    socialP2p.conns.clear();
  }

  socialP2p.myPeerId = targetId;
  try {
    const peer = new window.Peer(targetId);
    socialP2p.peer = peer;
    peer.on('open', () => {
      socialP2p.ready = true;
      syncSocialSelfCardUI();
      getNormalizedFriendsList().forEach(f => connectToFriendByNickP2p(f.nickname));
    });
    peer.on('connection', (conn) => wireSocialDataConnection(conn));
    peer.on('error', (err) => {
      if (err && err.type === 'unavailable-id') {
        // Fallback random ID if same nick is already open in another tab
        socialP2p.ready = false;
        try { peer.destroy(); } catch (e) {}
        const fallbackPeer = new window.Peer();
        socialP2p.peer = fallbackPeer;
        fallbackPeer.on('open', () => {
          socialP2p.ready = true;
          syncSocialSelfCardUI();
          getNormalizedFriendsList().forEach(f => connectToFriendByNickP2p(f.nickname));
        });
        fallbackPeer.on('connection', (conn) => wireSocialDataConnection(conn));
      }
    });
  } catch (e) {}
}

function broadcastSocialStatusUpdate() {
  if (!socialP2p.ready) return;
  const pkt = getSelfSocialHelloPacket();
  socialP2p.conns.forEach(c => {
    if (c && c.open) {
      try { c.send(pkt); } catch (e) {}
    }
  });
}

async function addFriendByNicknameUniversal() {
  const inp = document.getElementById('friendNicknameSearchInput');
  const btn = document.getElementById('addFriendSubmitBtn');
  const raw = String(inp?.value || '').trim().replace(/^@+/, '');
  if (!raw) { inp?.focus(); return; }

  const myNk = normalizeNickKey(getMySocialNickname());
  const targetNk = normalizeNickKey(raw);
  if (myNk && targetNk === myNk) {
    showToast('Это твой собственный никнейм!');
    return;
  }

  // 1. Local account match
  const localAcc = findUserByNicknameOrEmail(raw);
  if (localAcc) {
    upsertFriendRecord({
      nickname: localAcc.nickname,
      avatar: localAcc.avatar || '',
      frame: localAcc.frame || '',
      rank: localAcc.rank || 'Участник KITSUNE',
      collectionCount: localAcc.collection?.length || 0,
      favoritesCount: localAcc.favorites?.length || 0,
      showcase: localAcc.showcase || []
    });
    if (inp) inp.value = '';
    renderFriendsTabEnhanced();
    openFriendDmChat(localAcc.nickname);
    showToast(`@${localAcc.nickname} добавлен в друзья!`);
    return;
  }

  // 2. Live cross-device P2P lookup by nickname (pulls real avatar if online, still adds cleanly if offline!)
  if (btn) { btn.disabled = true; btn.textContent = 'Ищем в сети...'; }
  if (!socialP2p.ready && typeof window.Peer !== 'undefined') {
    if (getMySocialNickname() === 'Гость') {
      const autoNick = 'Kitsune' + Math.floor(100 + Math.random() * 899);
      localStorage.setItem('kitsune_social_nick', autoNick);
    }
    initSocialMessengerPeer(false);
  }

  upsertFriendRecord({ nickname: raw });
  if (socialP2p.ready) {
    connectToFriendByNickP2p(raw);
  } else {
    setTimeout(() => connectToFriendByNickP2p(raw), 1400);
  }

  await new Promise(r => setTimeout(r, 900));
  if (btn) { btn.disabled = false; btn.textContent = 'Найти и добавить'; }
  if (inp) inp.value = '';
  renderFriendsTabEnhanced();
  openFriendDmChat(raw);
  showToast(isSocialFriendOnline(targetNk)
    ? `@${raw} найден в сети и добавлен в друзья!`
    : `@${raw} добавлен в друзья — аватар и чат синхронизируются, как только друг откроет сайт!`);
}

function removeFriendByNickKey(nickKey) {
  state.friendsList = (state.friendsList || []).filter(f => normalizeNickKey(typeof f === 'string' ? f : f?.nickname) !== nickKey);
  saveUserScopedData();
  syncFriendsCountBadge();
  if (socialP2p.activeDmNickKey === nickKey) closeFriendDmChat();
  renderFriendsTabEnhanced();
  showToast('Удалено из друзей');
}

function renderFriendsTabEnhanced() {
  syncFriendsCountBadge();
  syncSocialSelfCardUI();
  const inp = document.getElementById('squadRoomUrlInput');
  if (inp && state.squadRoomCode && !inp.value) inp.value = state.squadRoomCode;
  if (typeof renderSquadActivityFeed === 'function') renderSquadActivityFeed(state.squadFeed || []);
  if (typeof renderFriendSearchResults === 'function') {
    renderFriendSearchResults(document.getElementById('friendNicknameSearchInput')?.value || '');
  }
  renderMyFriendsGridEnhanced();
}

function renderMyFriendsGridEnhanced() {
  const grid = document.getElementById('myFriendsGrid');
  const listCol = document.getElementById('myFriendsListCol');
  const dmPanel = document.getElementById('friendDmPanel');
  const dmVisible = Boolean(dmPanel && !dmPanel.classList.contains('hidden'));
  if (!grid) return;

  if (listCol) {
    listCol.className = dmVisible ? 'lg:col-span-5 space-y-3' : 'lg:col-span-12 space-y-3';
  }
  grid.className = dmVisible
    ? 'grid grid-cols-1 gap-3'
    : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5';

  const friends = getNormalizedFriendsList();
  const cnt = document.getElementById('myFriendsListCounter');
  if (cnt) cnt.textContent = String(friends.length);

  if (!friends.length) {
    grid.innerHTML = `<div class="col-span-full py-8 px-4 text-center text-xs text-zinc-400 bg-dark-800/40 rounded-2xl border border-dashed border-white/15">Список друзей пока пуст. Введи никнейм друга выше — он появится здесь со своей аватаркой и чатом.</div>`;
    return;
  }

  grid.innerHTML = friends.map(u => {
    const safeN = escapeHtml(u.nickname).replace(/'/g, "\\'");
    const safeNk = escapeHtml(u.nickKey).replace(/'/g, "\\'");
    const unread = socialP2p.unreadByNick[u.nickKey] || 0;
    const isChatActive = dmVisible && socialP2p.activeDmNickKey === u.nickKey;
    const statusLine = u.watchingNow
      ? `Смотрит: ${u.watchingNow.title} · С${u.watchingNow.episode}`
      : (u.online ? 'В сети · P2P чат активен' : 'Офлайн · сообщения дойдут при входе');

    return `
      <div class="p-3.5 rounded-2xl bg-dark-800 border ${isChatActive ? 'border-brand-500 bg-white/[0.04]' : 'border-white/10 hover:border-white/20'} transition-colors flex flex-col justify-between gap-3">
        <div class="flex items-start justify-between gap-2">
          <div onclick="openFriendDmChat('${safeN}')" class="flex items-center gap-3 min-w-0 cursor-pointer flex-1 group">
            <div class="relative w-11 h-11 rounded-xl bg-brand-600/80 text-white flex items-center justify-center shrink-0 overflow-hidden border border-white/15 ${escapeHtml(u.frame)}">
              ${renderAvatarInnerHtml(u.avatar, u.nickname, 'text-base')}
              <span class="absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#18181c] ${u.online ? 'bg-emerald-400' : 'bg-zinc-500'}"></span>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-display font-bold text-sm text-white truncate group-hover:text-brand-300">@${escapeHtml(u.nickname)}</span>
                ${unread > 0 ? `<span class="px-1.5 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-bold tabular-nums">${unread}</span>` : ''}
              </div>
              <div class="text-[11px] ${u.online ? 'text-emerald-300' : 'text-zinc-400'} truncate mt-0.5">${escapeHtml(statusLine)}</div>
            </div>
          </div>
          <button type="button" onclick="removeFriendByNickKey('${safeNk}')" title="Удалить из друзей" class="w-7 h-7 rounded-lg bg-white/5 hover:bg-rose-500/20 text-xs text-zinc-400 hover:text-rose-300 flex items-center justify-center shrink-0 cursor-pointer">✕</button>
        </div>
        <div class="flex items-center gap-2 pt-2 border-t border-white/[0.08]">
          <button type="button" onclick="openFriendDmChat('${safeN}')" class="flex-1 py-1.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-colors cursor-pointer">
            Написать${unread > 0 ? ` (${unread})` : ''}
          </button>
          <button type="button" onclick="openFriendProfileOrInvite('${safeN}')" class="py-1.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.13] border border-white/10 text-zinc-200 text-xs font-semibold transition-colors cursor-pointer">
            Профиль
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function openFriendProfileOrInvite(nickname) {
  const clean = String(nickname || '').trim().replace(/^@+/, '');
  if (!clean) return;
  const localAcc = findUserByNicknameOrEmail(clean);
  if (localAcc) {
    openPublicProfileByNickname(localAcc.nickname);
    return;
  }

  const nk = normalizeNickKey(clean);
  const f = getNormalizedFriendsList().find(x => x.nickKey === nk) || socialP2p.liveProfiles.get(nk) || {
    nickname: clean,
    nickKey: nk,
    avatar: '',
    avatarEmoji: clean.charAt(0).toUpperCase(),
    frame: '',
    rank: 'Участник KITSUNE',
    bio: '',
    watchingNow: null,
    showcase: [],
    collection: [],
    favorites: [],
    collectionCount: 0,
    favoritesCount: 0,
    online: false
  };

  if (!f.online) {
    connectToFriendByNickP2p(f.nickname);
  }

  const statusBio = f.watchingNow
    ? `В сети · сейчас смотрит «${f.watchingNow.title}» (Серия ${f.watchingNow.episode})`
    : (f.online
      ? (f.bio || 'В сети · P2P профиль синхронизирован')
      : (f.bio || 'Офлайн · данные обновятся автоматически, когда друг зайдёт на сайт'));

  const userObj = {
    nickname: f.nickname,
    nickKey: nk,
    email: f.email || '',
    avatar: f.avatar || '',
    avatarEmoji: f.avatarEmoji || f.nickname.charAt(0).toUpperCase(),
    frame: f.frame || '',
    rank: f.rank || 'Участник KITSUNE',
    bio: statusBio,
    showcase: Array.isArray(f.showcase) ? f.showcase : [],
    collection: Array.isArray(f.collection) ? f.collection : [],
    favorites: Array.isArray(f.favorites) ? f.favorites : [],
    collectionCount: f.collectionCount ?? (Array.isArray(f.collection) ? f.collection.length : 0),
    favoritesCount: f.favoritesCount ?? (Array.isArray(f.favorites) ? f.favorites.length : 0),
    notes: {},
    isSelf: false,
    isRemoteFriend: true,
    online: Boolean(f.online)
  };

  if (typeof openPublicProfileWithObject === 'function') {
    openPublicProfileWithObject(userObj);
  }
}

function openActiveDmFriendProfile() {
  const nk = socialP2p.activeDmNickKey;
  if (!nk) return;
  const friend = getNormalizedFriendsList().find(f => f.nickKey === nk);
  if (friend) openFriendProfileOrInvite(friend.nickname);
}

function openFriendDmChat(nickname) {
  const clean = String(nickname || '').trim().replace(/^@+/, '');
  if (!clean) return;
  const nk = normalizeNickKey(clean);
  socialP2p.activeDmNickKey = nk;
  socialP2p.unreadByNick[nk] = 0;
  syncFriendsUnreadBadges();

  const panel = document.getElementById('friendDmPanel');
  if (panel) panel.classList.remove('hidden');

  connectToFriendByNickP2p(clean);
  renderMyFriendsGridEnhanced();
  renderActiveFriendDmHeader();
  renderActiveFriendDmMessages();
  setTimeout(() => document.getElementById('friendDmInput')?.focus(), 40);
}

function closeFriendDmChat() {
  socialP2p.activeDmNickKey = '';
  document.getElementById('friendDmPanel')?.classList.add('hidden');
  renderMyFriendsGridEnhanced();
}

function renderActiveFriendDmHeader() {
  const nk = socialP2p.activeDmNickKey;
  if (!nk) return;
  const friend = getNormalizedFriendsList().find(f => f.nickKey === nk);
  if (!friend) return;
  const av = document.getElementById('dmHeaderAvatar');
  const nick = document.getElementById('dmHeaderNick');
  const st = document.getElementById('dmHeaderStatus');
  if (av) av.innerHTML = renderAvatarInnerHtml(friend.avatar, friend.nickname, 'text-xs');
  if (nick) nick.textContent = `@${friend.nickname}`;
  if (st) {
    st.textContent = friend.watchingNow
      ? `В сети · смотрит «${friend.watchingNow.title}» (Серия ${friend.watchingNow.episode})`
      : (friend.online ? 'В сети · сообщения доставляются мгновенно' : 'Офлайн · сообщения сохранятся и дойдут при входе');
    st.className = friend.online ? 'text-[11px] text-emerald-300 truncate' : 'text-[11px] text-zinc-400 truncate';
  }
}

function renderActiveFriendDmMessages() {
  const nk = socialP2p.activeDmNickKey;
  const box = document.getElementById('friendDmMessages');
  if (!nk || !box) return;
  const friend = getNormalizedFriendsList().find(f => f.nickKey === nk);
  const msgs = socialP2p.dmChats[nk] || [];
  if (!msgs.length) {
    box.innerHTML = `<div class="h-full flex flex-col items-center justify-center text-center text-xs text-zinc-500 py-10 space-y-1">
      <div class="text-zinc-300 font-semibold">Начни переписку с @${escapeHtml(friend?.nickname || '')}</div>
      <div>Можно переписываться, делиться аниме и в 1 клик звать в Watch Party.</div>
    </div>`;
    return;
  }

  const formatHm = (ts) => {
    try { return new Date(ts || Date.now()).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
  };
  const myAv = state.customAvatar || state.user?.avatar || '';
  const myNick = getMySocialNickname();

  box.innerHTML = msgs.map(m => {
    const isSelf = Boolean(m.isSelf);
    const av = isSelf ? myAv : (m.avatar || friend?.avatar || '');
    const sender = isSelf ? myNick : (m.sender || friend?.nickname || 'Друг');

    let extraCard = '';
    if (m.wpInvite?.roomCode) {
      const safeCode = escapeHtml(m.wpInvite.roomCode).replace(/'/g, "\\'");
      const safeTitle = escapeHtml(m.wpInvite.anime?.title || 'Аниме');
      const aid = m.wpInvite.anime?.id ? escapeHtml(m.wpInvite.anime.id) : '';
      if (m.wpInvite.anime) registerAnime(m.wpInvite.anime);
      extraCard = `
        <div class="mt-2 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 space-y-2 text-left">
          <div class="text-[11px] font-bold text-emerald-200">🎬 Watch Party · ${safeTitle} (Серия ${Number(m.wpInvite.episode) || 1})</div>
          <button type="button" onclick="acceptWatchPartyInvite('${safeCode}', '${aid}', ${Number(m.wpInvite.episode) || 1})" class="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer">
            Войти в комнату и смотреть вместе
          </button>
        </div>
      `;
    } else if (m.animeCard?.title) {
      registerAnime(m.animeCard);
      const safeAid = escapeHtml(m.animeCard.id);
      extraCard = `
        <div onclick="openAnimeById('${safeAid}')" class="mt-2 p-2 rounded-xl bg-black/40 border border-white/15 hover:border-brand-400 flex items-center gap-2.5 cursor-pointer text-left">
          <img src="${escapeHtml(m.animeCard.poster || POSTER_FALLBACK_SVG)}" onerror="this.src='${POSTER_FALLBACK_SVG}'" alt="" class="w-9 h-12 rounded-md object-cover shrink-0" />
          <div class="min-w-0">
            <div class="text-[11px] font-bold text-white truncate">${escapeHtml(m.animeCard.title)}</div>
            <div class="text-[10px] text-brand-300 font-semibold">Открыть аниме →</div>
          </div>
        </div>
      `;
    }

    return `
      <div class="flex items-start gap-2.5 ${isSelf ? 'flex-row-reverse' : ''}">
        <div class="w-8 h-8 rounded-xl bg-brand-600/80 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center mt-0.5">
          ${renderAvatarInnerHtml(av, sender, 'text-[11px]')}
        </div>
        <div class="min-w-0 max-w-[78%] flex flex-col ${isSelf ? 'items-end text-right' : 'items-start text-left'}">
          <div class="flex items-center gap-1.5 text-[10px] text-zinc-400 mb-0.5">
            <span class="font-bold text-zinc-200">${escapeHtml(sender)}</span>
            <span class="tabular-nums opacity-70">${formatHm(m.ts)}</span>
          </div>
          <div class="px-3.5 py-2 rounded-2xl text-xs leading-snug break-words ${isSelf ? 'bg-brand-600/25 border border-brand-500/40 text-white rounded-tr-sm' : 'bg-[#171822] border border-white/10 text-zinc-100 rounded-tl-sm'}">
            <div>${escapeHtml(m.text)}</div>
            ${extraCard}
          </div>
        </div>
      </div>
    `;
  }).join('');
  box.scrollTop = box.scrollHeight;
}

function sendDirectMessageToFriend(targetNick, text, extra = {}) {
  const clean = String(targetNick || '').trim().replace(/^@+/, '');
  const msgText = String(text || '').trim();
  if (!clean || !msgText) return;
  const nk = normalizeNickKey(clean);
  if (!Array.isArray(socialP2p.dmChats[nk])) socialP2p.dmChats[nk] = [];

  const msgObj = {
    id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sender: getMySocialNickname(),
    isSelf: true,
    text: msgText,
    ts: Date.now(),
    avatar: getCompactAvatarForP2p(),
    wpInvite: extra.wpInvite || null,
    animeCard: extra.animeCard || null
  };

  socialP2p.dmChats[nk].push(msgObj);
  if (socialP2p.dmChats[nk].length > 120) socialP2p.dmChats[nk].shift();
  saveSocialDmChats();

  const pkt = Object.assign({ type: 'dm_message' }, msgObj);
  const conn = socialP2p.conns.get(nk);
  if (conn && conn.open) {
    try { conn.send(pkt); } catch (e) {}
  } else {
    if (!Array.isArray(socialP2p.outboundQueue[nk])) socialP2p.outboundQueue[nk] = [];
    socialP2p.outboundQueue[nk].push(pkt);
    connectToFriendByNickP2p(clean);
  }

  if (socialP2p.activeDmNickKey === nk) renderActiveFriendDmMessages();
}

function handleFriendDmSubmit(e) {
  if (e) e.preventDefault();
  const inp = document.getElementById('friendDmInput');
  const text = (inp?.value || '').trim();
  if (!text || !socialP2p.activeDmNickKey) return;
  const friend = getNormalizedFriendsList().find(f => f.nickKey === socialP2p.activeDmNickKey);
  if (!friend) return;
  if (inp) inp.value = '';
  sendDirectMessageToFriend(friend.nickname, text);
}

function sendFriendDmQuickEmoji(emoji) {
  if (!socialP2p.activeDmNickKey) return;
  const friend = getNormalizedFriendsList().find(f => f.nickKey === socialP2p.activeDmNickKey);
  if (friend) sendDirectMessageToFriend(friend.nickname, emoji);
}

function shareCurrentAnimeInDm() {
  if (!socialP2p.activeDmNickKey) return;
  const friend = getNormalizedFriendsList().find(f => f.nickKey === socialP2p.activeDmNickKey);
  if (!friend) return;
  const target = state.currentAnime || state.heroAnime || state.catalog[0];
  if (!target) { showToast('Сначала открой любое аниме'); return; }
  sendDirectMessageToFriend(friend.nickname, `Советую посмотреть «${getAnimeDisplayTitle(target)}»!`, {
    animeCard: { id: target.id, title: getAnimeDisplayTitle(target), poster: target.poster, year: target.year, malId: target.malId, yaniId: target.yaniId, releaseId: target.releaseId }
  });
}

function inviteActiveDmFriendToWatchParty() {
  if (!socialP2p.activeDmNickKey) return;
  const friend = getNormalizedFriendsList().find(f => f.nickKey === socialP2p.activeDmNickKey);
  if (!friend) return;
  const target = state.currentAnime || state.heroAnime || state.catalog[0];
  if (!target) return;
  openAnimePlayer(target);
  toggleWatchPartyBar(true);
  setTimeout(() => inviteFriendToActiveWatchParty(friend.nickname), 220);
}

function acceptWatchPartyInvite(roomCode, animeId, epNum = 1) {
  const anime = animeId ? getAnimeById(animeId) : (state.heroAnime || state.catalog[0]);
  if (anime) openAnimePlayer(anime, epNum, 0);
  toggleWatchPartyBar(true);
  setTimeout(() => joinWatchPartyRoom(roomCode), 250);
}

// Start background P2P social node after DOM & PeerJS load
window.addEventListener('DOMContentLoaded', () => {
  loadSocialDmChats();
  setTimeout(() => initSocialMessengerPeer(false), 1200);
  const v = document.getElementById('animeVideoElement');
  if (v) {
    v.addEventListener('enterpictureinpicture', syncPiPButtonUI);
    v.addEventListener('leavepictureinpicture', syncPiPButtonUI);
    v.addEventListener('play', () => {
      if (state.siteSettings?.nightAudio) ensureNightAudioGraph(true);
    });
  }
  syncNightAudioUI();
  syncPiPButtonUI();
});

// =========================================================================
// 18. CINEMA UTILITY SUITE v2026.20:
//     Night Audio Compressor, Clean Frame Screenshot, Timestamp Moments,
//     Preferred Studio Pin, +New Episodes Badge, AniList Import, Spoiler Comments
// =========================================================================

// --- 18A. NIGHT AUDIO MODE (WEB AUDIO API DYNAMIC COMPRESSOR) ---
const nightAudioGraph = {
  ctx: null,
  source: null,
  compressor: null,
  voiceBoost: null,
  wetGain: null,
  dryGain: null,
  failed: false
};

function ensureNightAudioGraph(enabled) {
  const video = document.getElementById('animeVideoElement');
  if (!video || nightAudioGraph.failed) return false;
  try {
    if (!nightAudioGraph.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(video);
      const dryGain = ctx.createGain();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-28, ctx.currentTime);
      compressor.knee.setValueAtTime(24, ctx.currentTime);
      compressor.ratio.setValueAtTime(9, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.22, ctx.currentTime);

      const voiceBoost = ctx.createBiquadFilter();
      voiceBoost.type = 'peaking';
      voiceBoost.frequency.setValueAtTime(2600, ctx.currentTime);
      voiceBoost.Q.setValueAtTime(1.1, ctx.currentTime);
      voiceBoost.gain.setValueAtTime(2.6, ctx.currentTime);

      const wetGain = ctx.createGain();

      source.connect(dryGain);
      dryGain.connect(ctx.destination);

      source.connect(compressor);
      compressor.connect(voiceBoost);
      voiceBoost.connect(wetGain);
      wetGain.connect(ctx.destination);

      nightAudioGraph.ctx = ctx;
      nightAudioGraph.source = source;
      nightAudioGraph.compressor = compressor;
      nightAudioGraph.voiceBoost = voiceBoost;
      nightAudioGraph.wetGain = wetGain;
      nightAudioGraph.dryGain = dryGain;
    }

    const ctx = nightAudioGraph.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    nightAudioGraph.dryGain.gain.setTargetAtTime(enabled ? 0.0 : 1.0, now, 0.03);
    nightAudioGraph.wetGain.gain.setTargetAtTime(enabled ? 1.32 : 0.0, now, 0.03);
    return true;
  } catch (e) {
    nightAudioGraph.failed = true;
    return false;
  }
}

function syncNightAudioUI() {
  const on = Boolean(state.siteSettings?.nightAudio);
  const btn = document.getElementById('nightAudioHeaderBtn');
  const chk = document.getElementById('settingNightAudio');
  if (btn) {
    btn.className = on
      ? 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-xs text-emerald-200 font-bold transition-colors cursor-pointer'
      : 'w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-emerald-500/20 border border-white/10 text-xs text-white font-semibold transition-colors cursor-pointer';
    btn.textContent = on ? 'Ночной звук: Вкл' : 'Ночной звук: Выкл';
  }
  if (chk) chk.checked = on;
  syncCinemaSettingsPopoverUI();
}

function toggleNightAudioMode(forceVal) {
  const next = typeof forceVal === 'boolean' ? forceVal : !Boolean(state.siteSettings?.nightAudio);
  state.siteSettings.nightAudio = next;
  persistSiteSettings();
  syncNightAudioUI();

  if (!isNativeVideoVoiceSource() && next) {
    showToast('Ночной звук сохранён (компрессия работает на потоках AniLibria HLS)');
    return;
  }
  if (next || nightAudioGraph.ctx) {
    const ok = ensureNightAudioGraph(next);
    if (!ok && next) {
      showToast('Браузер ограничил Web Audio на этом потоке');
      return;
    }
  }
  if (typeof triggerPlayerHud === 'function') {
    triggerPlayerHud(next ? 'Ночной звук: Вкл (ровная громкость)' : 'Ночной звук: Выкл');
  }
  showToast(next ? 'Ночной режим звука включён: диалоги чётче, пики мягче' : 'Ночной режим звука выключен');
}

// --- 18B. PIN CURRENT STUDIO AS GLOBAL DEFAULT ---
function pinCurrentVoiceAsDefault() {
  if (state.activeVoiceSource === 'anilibria') {
    updatePlayerPreference('preferredVoice', 'anilibria');
    const sel = document.getElementById('settingPreferredVoice');
    if (sel) sel.value = 'anilibria';
    showToast('AniLibria HLS закреплена как озвучка по умолчанию');
    return;
  }
  const activeExt = typeof getActiveExternalDub === 'function' ? getActiveExternalDub() : null;
  if (!activeExt) return;
  const lbl = String(activeExt.label || '').toLowerCase();
  let mapped = 'anidub';
  if (/anidub|анидаб/i.test(lbl)) mapped = 'anidub';
  else if (/shiza|шиза/i.test(lbl)) mapped = 'shiza';
  else if (/dream\s*cast|дрим\s*каст/i.test(lbl)) mapped = 'dreamcast';
  else if (/studio\s*band|студийная\s*банда|студия\s*банда/i.test(lbl)) mapped = 'studioband';
  else if (/anistar|анистар/i.test(lbl)) mapped = 'anistar';
  else if (activeExt.isSubtitle || /субтитр|sub/i.test(lbl)) mapped = 'subtitles';
  else {
    showToast(`Озвучка «${activeExt.label}» запомнена для этого аниме`);
    return;
  }
  updatePlayerPreference('preferredVoice', mapped);
  const sel = document.getElementById('settingPreferredVoice');
  if (sel) sel.value = mapped;
  showToast(`Озвучка по умолчанию: ${activeExt.label}`);
}

// --- 18C. CLEAN VIDEO FRAME SCREENSHOT (PNG, SUPPORTS UPSCALED WEBGL OUTPUT) ---
function captureCleanVideoScreenshot() {
  const video = document.getElementById('animeVideoElement');
  if (!video || !isNativeVideoVoiceSource()) {
    showToast('Чистый скриншот кадра доступен в плеере AniLibria HLS');
    return;
  }
  if (!video.videoWidth || !video.videoHeight) {
    showToast('Сначала дождись загрузки видеокадра');
    return;
  }
  try {
    let dataUrl = '';
    let outW = video.videoWidth;
    let outH = video.videoHeight;
    let upscaledTag = '';

    const upscaledFrame = window.KitsuneUpscaler?.captureFrame?.();
    if (upscaledFrame && upscaledFrame.dataUrl) {
      dataUrl = upscaledFrame.dataUrl;
      outW = upscaledFrame.width;
      outH = upscaledFrame.height;
      upscaledTag = ' · GPU';
    } else {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/png');
    }

    const a = document.createElement('a');
    const titleSlug = String(state.currentAnime?.title || 'anime')
      .toLowerCase()
      .replace(/[^a-z0-9а-яё]+/gi, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 32) || 'anime';
    const ep = Number(state.currentEpisode) || 1;
    const sec = Math.floor(video.currentTime || 0);
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    a.href = dataUrl;
    a.download = `kitsune_${titleSlug}_ep${ep}_${mm}-${ss}${upscaledTag ? '_gpu' : ''}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (typeof triggerPlayerHud === 'function') triggerPlayerHud(`Скриншот ${outW}×${outH}${upscaledTag}`);
    showToast(`Чистый кадр сохранён (${outW}×${outH} PNG${upscaledTag})`);
  } catch (e) {
    showToast('Сервер потока ограничил захват кадра (CORS)');
  }
}

// --- 18D. TIMESTAMP MOMENT BOOKMARKS (SAVE, JUMP, SHARE TO CHAT/DM) ---
function getActivePlayerCurrentSeconds() {
  if (isNativeVideoVoiceSource()) {
    const v = document.getElementById('animeVideoElement');
    return Math.max(0, Math.floor(v?.currentTime || 0));
  }
  return Math.max(0, Math.floor(state.kodikCurrentTime || 0));
}

function toggleMomentBookmarkComposer() {
  const row = document.getElementById('momentComposerRow');
  const stamp = document.getElementById('momentComposerStamp');
  const inp = document.getElementById('momentNoteInput');
  if (!row || !state.currentAnime) return;
  const willShow = row.classList.contains('hidden');
  row.classList.toggle('hidden');
  if (willShow) {
    const ep = Number(state.currentEpisode) || 1;
    const sec = getActivePlayerCurrentSeconds();
    if (stamp) {
      stamp.textContent = `Эп. ${ep} · ${formatClockTime(sec)}`;
      stamp.dataset.ep = String(ep);
      stamp.dataset.sec = String(sec);
    }
    if (inp) {
      inp.value = '';
      setTimeout(() => inp.focus(), 40);
    }
  }
}

function saveCurrentMomentBookmark() {
  if (!state.currentAnime?.id) return;
  const stamp = document.getElementById('momentComposerStamp');
  const inp = document.getElementById('momentNoteInput');
  const ep = Number(stamp?.dataset.ep) || Number(state.currentEpisode) || 1;
  const sec = stamp?.dataset.sec !== undefined ? Number(stamp.dataset.sec) : getActivePlayerCurrentSeconds();
  const note = (inp?.value || '').trim() || 'Любимый момент';

  if (!state.momentBookmarks || typeof state.momentBookmarks !== 'object') state.momentBookmarks = {};
  const aid = state.currentAnime.id;
  if (!Array.isArray(state.momentBookmarks[aid])) state.momentBookmarks[aid] = [];
  state.momentBookmarks[aid].unshift({
    id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ep,
    time: Math.max(0, Math.floor(sec || 0)),
    note,
    createdAt: Date.now()
  });
  state.momentBookmarks[aid] = state.momentBookmarks[aid].slice(0, 24);
  saveUserScopedData();
  document.getElementById('momentComposerRow')?.classList.add('hidden');
  renderMomentBookmarksStrip();
  showToast(`Момент сохранён: Эп. ${ep} · ${formatClockTime(sec)}`);
}

function renderMomentBookmarksStrip() {
  const strip = document.getElementById('playerMomentsStrip');
  if (!strip) return;
  const aid = state.currentAnime?.id;
  const list = aid && Array.isArray(state.momentBookmarks?.[aid]) ? state.momentBookmarks[aid] : [];
  if (!list.length) {
    strip.classList.add('hidden');
    strip.innerHTML = '';
    return;
  }
  strip.classList.remove('hidden');
  strip.innerHTML = `
    <span class="text-[11px] font-semibold text-zinc-400 mr-0.5">Метки:</span>
    ${list.map(m => {
      const safeId = escapeHtml(m.id);
      return `
        <div class="moment-chip">
          <button type="button" onclick="jumpToMomentBookmark(${Number(m.ep) || 1}, ${Number(m.time) || 0})" class="inline-flex items-center gap-1.5 cursor-pointer text-left">
            <span class="font-mono font-bold text-amber-300 tabular-nums">Эп.${Number(m.ep) || 1} · ${formatClockTime(m.time)}</span>
            <span class="max-w-[160px] truncate text-zinc-200">${escapeHtml(m.note)}</span>
          </button>
          <button type="button" onclick="shareMomentBookmark('${safeId}')" title="Поделиться моментом в чат или скопировать" class="text-zinc-400 hover:text-emerald-300 cursor-pointer px-0.5">↗</button>
          <button type="button" onclick="deleteMomentBookmark('${safeId}')" title="Удалить метку" class="text-zinc-500 hover:text-rose-400 cursor-pointer">×</button>
        </div>
      `;
    }).join('')}
  `;
}

function jumpToMomentBookmark(ep, sec) {
  const targetEp = Math.max(1, Number(ep) || 1);
  const targetSec = Math.max(0, Number(sec) || 0);
  if (Number(state.currentEpisode) !== targetEp) {
    selectEpisode(targetEp, targetSec, false);
  } else if (isNativeVideoVoiceSource()) {
    const v = document.getElementById('animeVideoElement');
    if (v) {
      v.currentTime = targetSec;
      v.play().catch(() => {});
    }
  } else if (typeof seekKodikTo === 'function') {
    seekKodikTo(targetSec, true);
  }
  if (typeof triggerPlayerHud === 'function') triggerPlayerHud(`Эп. ${targetEp} · ${formatClockTime(targetSec)}`);
}

function shareMomentBookmark(momentId) {
  const aid = state.currentAnime?.id;
  const list = aid ? (state.momentBookmarks?.[aid] || []) : [];
  const m = list.find(x => x.id === momentId);
  if (!m || !state.currentAnime) return;
  const label = `⏱ ${getAnimeDisplayTitle(state.currentAnime)} — Эп. ${m.ep}, ${formatClockTime(m.time)}: «${m.note}»`;
  const wpBar = document.getElementById('watchPartyBar');
  if (wpBar && !wpBar.classList.contains('hidden') && typeof watchPartyState !== 'undefined' && (watchPartyState.peer || watchPartyState.roomCode)) {
    const inp = document.getElementById('watchPartyChatInput');
    if (inp) {
      inp.value = label;
      if (typeof handleWatchPartyChatSubmit === 'function') handleWatchPartyChatSubmit();
      showToast('Таймкод отправлен в чат Watch Party');
      return;
    }
  }
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(label).then(() => showToast('Таймкод скопирован — можно отправить другу')).catch(() => showToast(label));
  } else {
    showToast(label);
  }
}

function deleteMomentBookmark(momentId) {
  const aid = state.currentAnime?.id;
  if (!aid || !Array.isArray(state.momentBookmarks?.[aid])) return;
  state.momentBookmarks[aid] = state.momentBookmarks[aid].filter(x => x.id !== momentId);
  saveUserScopedData();
  renderMomentBookmarksStrip();
}

// --- 18E. "+N НОВАЯ СЕРИЯ" BADGE ENGINE ---
function pluralizeNewEpisodesRu(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'новая серия';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'новые серии';
  return 'новых серий';
}

function getNewEpisodesBadgeInfo(anime, explicitWatchedEp = 0) {
  if (!anime || !anime.id) return null;
  const listRec = state.myList?.[anime.id];
  if (listRec && listRec.userStatus === 'completed') return null;

  const histRec = state.watchHistory?.[anime.id];
  const watchedArr = Array.isArray(state.watchedEpisodes?.[anime.id]) ? state.watchedEpisodes[anime.id] : [];
  const maxWatchedArr = watchedArr.length ? Math.max(...watchedArr.map(Number).filter(Number.isFinite), 0) : 0;
  const userEp = Math.max(Number(explicitWatchedEp) || 0, Number(histRec?.episode) || 0, maxWatchedArr);
  if (userEp <= 0) return null;

  const reg = typeof getAnimeById === 'function' ? getAnimeById(anime.id) : null;
  const isOngoing = Boolean(anime.isOngoing || reg?.isOngoing);
  if (!isOngoing) return null;

  let releasedEps = Math.max(Number(anime.episodes) || 0, Number(reg?.episodes) || 0);
  if (anime.malId && typeof getCachedAiringEntry === 'function') {
    const air = getCachedAiringEntry(anime.malId);
    if (air && Number(air.episode) > 1) {
      releasedEps = Math.max(releasedEps, Number(air.episode) - 1);
    }
  }
  const diff = releasedEps - userEp;
  if (diff <= 0) return null;
  return {
    count: diff,
    shortLabel: `+${diff} нов.`,
    fullLabel: `+${diff} ${pluralizeNewEpisodesRu(diff)}`
  };
}

let newEpsCheckInFlight = false;
let newEpsLastCheckedAt = 0;

function getFollowedNewEpisodesList() {
  const candidates = new Map();

  // 1. Watching titles in My List (primary)
  Object.values(state.myList || {}).forEach(item => {
    if (!item || !item.id || item.userStatus === 'completed') return;
    if (item.userStatus === 'watching') {
      candidates.set(item.id, item);
    }
  });

  // 2. Actively watched titles in watchHistory (even if user forgot to mark "watching")
  Object.entries(state.watchHistory || {}).forEach(([aid, h]) => {
    if (!h?.anime?.id || candidates.has(aid)) return;
    const listRec = state.myList?.[aid];
    if (listRec && listRec.userStatus === 'completed') return;
    if (h.anime.isOngoing || listRec?.userStatus === 'watching') {
      candidates.set(aid, h.anime);
    }
  });

  const out = [];
  candidates.forEach(anime => {
    const info = getNewEpisodesBadgeInfo(anime);
    if (info && info.count > 0) {
      registerAnime(anime);
      out.push({ anime, info });
    }
  });

  out.sort((a, b) => {
    const ta = Number(state.watchHistory?.[a.anime.id]?.updatedAt || a.anime.addedAt || 0);
    const tb = Number(state.watchHistory?.[b.anime.id]?.updatedAt || b.anime.addedAt || 0);
    return tb - ta || b.info.count - a.info.count;
  });
  return out;
}

function syncNewEpisodesHeaderBadge() {
  const items = getFollowedNewEpisodesList();
  const totalNew = items.reduce((acc, x) => acc + (x.info?.count || 0), 0);

  const headerPill = document.getElementById('headerNewEpsPill');
  const headerText = document.getElementById('headerNewEpsText');
  const mobileDot = document.getElementById('mobileNewEpsDot');
  const subBtn = document.getElementById('myListNewEpsSubBtn');
  const subCount = document.getElementById('myListNewEpsSubCount');

  if (headerPill) {
    headerPill.classList.toggle('hidden', totalNew <= 0);
    if (totalNew > 0) {
      const previewTitles = items.slice(0, 3)
        .map(x => `${getAnimeDisplayTitle(x.anime)} (${x.info.fullLabel})`)
        .join(' · ');
      headerPill.title = `Вышли новые серии: ${previewTitles}${items.length > 3 ? ` и ещё ${items.length - 3}` : ''}`;
    }
  }
  if (headerText && totalNew > 0) {
    headerText.textContent = totalNew > 99 ? '+99' : `+${totalNew}`;
  }
  if (mobileDot) {
    mobileDot.classList.toggle('hidden', totalNew <= 0);
  }
  if (subBtn) {
    subBtn.classList.toggle('hidden', items.length <= 0);
  }
  if (subCount) {
    subCount.textContent = String(items.length);
  }
  if (typeof positionTopNavSlider === 'function') {
    requestAnimationFrame(() => positionTopNavSlider(document.querySelector('#topNavTrack .top-nav-pill.nav-active')));
  }
}

function openNewEpisodesFilter(e) {
  if (e) e.stopPropagation();
  navigateTo('home');
  switchFeedTab('mylist');
  setMyListSubfilter('new_eps');
}

async function checkNewEpisodesForMyList(force = false) {
  if (newEpsCheckInFlight) return;
  const now = Date.now();
  if (!force && now - newEpsLastCheckedAt < 15 * 60 * 1000) {
    syncNewEpisodesHeaderBadge();
    return;
  }

  const followed = [];
  const seenIds = new Set();
  Object.values(state.myList || {}).forEach(item => {
    if (item?.id && item.userStatus === 'watching' && !seenIds.has(item.id)) {
      seenIds.add(item.id);
      followed.push(item);
    }
  });
  Object.entries(state.watchHistory || {}).forEach(([aid, h]) => {
    if (h?.anime?.id && !seenIds.has(aid) && state.myList?.[aid]?.userStatus !== 'completed' && h.anime.isOngoing) {
      seenIds.add(aid);
      followed.push(h.anime);
    }
  });

  if (!followed.length) {
    syncNewEpisodesHeaderBadge();
    return;
  }

  newEpsCheckInFlight = true;
  newEpsLastCheckedAt = now;
  try {
    let updatedAny = false;

    // 1. Single lightweight request to AniLibria latest releases covers almost all active ongoings
    const latestRaw = await fetchAniLibriaJson('/anime/releases/latest?limit=25', 5000);
    const latestArr = Array.isArray(latestRaw) ? latestRaw : (latestRaw?.data || []);
    const latestByAlId = new Map();
    const latestByNormTitle = new Map();
    latestArr.forEach(r => {
      const norm = typeof normalizeRelease === 'function' ? normalizeRelease(r) : null;
      if (!norm) return;
      if (norm.anilibriaId) latestByAlId.set(String(norm.anilibriaId), norm);
      if (norm.title) latestByNormTitle.set(norm.title.toLowerCase().trim(), norm);
    });

    const needDirectFetch = [];
    followed.forEach(item => {
      const match = (item.anilibriaId && latestByAlId.get(String(item.anilibriaId)))
        || (item.title && latestByNormTitle.get(item.title.toLowerCase().trim()));
      if (match && Number(match.episodes) > Number(item.episodes || 0)) {
        item.episodes = match.episodes;
        if (state.myList?.[item.id]) state.myList[item.id].episodes = match.episodes;
        if (state.watchHistory?.[item.id]?.anime) state.watchHistory[item.id].anime.episodes = match.episodes;
        registerAnime(item);
        updatedAny = true;
      } else if (item.anilibriaId && item.isOngoing && !match) {
        needDirectFetch.push(item);
      }
    });

    // 2. Targeted check for up to 5 remaining ongoing watching titles not in top-25 latest
    if (needDirectFetch.length) {
      await Promise.all(needDirectFetch.slice(0, 5).map(async (item) => {
        const rel = await fetchAniLibriaJson(`/anime/releases/${encodeURIComponent(item.anilibriaId)}`, 4500);
        const epCount = Array.isArray(rel?.episodes)
          ? rel.episodes.length
          : (Number(rel?.latest_episode?.ordinal) || Number(rel?.episodes_total) || 0);
        if (epCount > Number(item.episodes || 0)) {
          item.episodes = epCount;
          if (state.myList?.[item.id]) state.myList[item.id].episodes = epCount;
          if (state.watchHistory?.[item.id]?.anime) state.watchHistory[item.id].anime.episodes = epCount;
          registerAnime(item);
          updatedAny = true;
        }
      }));
    }

    // 3. Also refresh AniList airing counts for followed items with malId
    if (typeof fetchAiringCountdownsForAnimes === 'function') {
      await fetchAiringCountdownsForAnimes(followed.slice(0, 12));
    }

    if (updatedAny) {
      saveUserScopedData();
      if (state.feedTab === 'mylist') renderCatalogGrid();
      renderContinueWatching();
    }
    syncNewEpisodesHeaderBadge();
  } catch (e) {
    syncNewEpisodesHeaderBadge();
  } finally {
    newEpsCheckInFlight = false;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    syncNewEpisodesHeaderBadge();
    checkNewEpisodesForMyList(false);
  }, 2400);
});

// --- 18F. REAL ANILIST LIST IMPORT BY USERNAME (GRAPHQL, NO PASSWORD) ---
async function importAniListUserList() {
  const inp = document.getElementById('anilistNicknameInput');
  const statusEl = document.getElementById('shikiImportStatus');
  const btn = document.getElementById('anilistImportBtn');
  const nick = (inp?.value || '').trim().replace(/^@+/, '');
  if (!nick) {
    showToast('Введи никнейм пользователя на AniList');
    return;
  }

  if (btn) btn.disabled = true;
  if (statusEl) {
    statusEl.classList.remove('hidden');
    statusEl.textContent = `Загружаем публичный список @${nick} с AniList...`;
  }

  try {
    const query = `
      query ($userName: String) {
        MediaListCollection(userName: $userName, type: ANIME) {
          lists {
            status
            entries {
              status
              progress
              score(format: POINT_10)
              media {
                id
                idMal
                title { romaji english native }
                episodes
                seasonYear
                format
                status
                averageScore
                genres
                coverImage { large extraLarge }
              }
            }
          }
        }
      }
    `;
    const res = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables: { userName: nick } })
    });
    const json = await res.json();
    if (!res.ok || json.errors) {
      throw new Error(json.errors?.[0]?.message || 'Профиль не найден или список скрыт');
    }
    const lists = json.data?.MediaListCollection?.lists || [];
    const statusMap = {
      CURRENT: 'watching',
      REPEATING: 'watching',
      PLANNING: 'planned',
      PAUSED: 'planned',
      COMPLETED: 'completed'
    };

    let imported = 0;
    lists.forEach(lst => {
      (lst.entries || []).forEach(entry => {
        const mapped = statusMap[entry.status || lst.status];
        const m = entry.media;
        if (!mapped || !m) return;
        const malId = Number(m.idMal) || null;
        const existingByMal = malId ? Array.from(animeRegistry.values()).find(x => Number(x.malId) === malId) : null;
        const itemId = existingByMal ? existingByMal.id : `al_imp_${malId || m.id}`;
        const poster = m.coverImage?.large || m.coverImage?.extraLarge || POSTER_FALLBACK_SVG;
        const animeObj = registerAnime(Object.assign({
          id: itemId,
          releaseId: existingByMal?.releaseId || null,
          malId,
          title: existingByMal?.title || m.title?.english || m.title?.romaji || 'Без названия',
          altTitle: m.title?.romaji || m.title?.native || '',
          year: m.seasonYear || existingByMal?.year || null,
          type: (m.format || 'TV').toUpperCase(),
          episodes: m.episodes || existingByMal?.episodes || null,
          rating: m.averageScore ? (m.averageScore / 10).toFixed(1) : (existingByMal?.rating || ''),
          ratingSource: 'AniList',
          genres: existingByMal?.genres || (m.genres || []).slice(0, 3),
          poster: existingByMal?.poster || poster,
          desc: existingByMal?.desc || '',
          isOngoing: m.status === 'RELEASING'
        }, existingByMal || {}));

        state.myList[animeObj.id] = { ...animeObj, userStatus: mapped, addedAt: Date.now() };
        const prog = Number(entry.progress) || 0;
        if (prog > 0) {
          const epsArr = [];
          for (let e = 1; e <= Math.min(prog, 1500); e++) epsArr.push(e);
          state.watchedEpisodes[animeObj.id] = epsArr;
        }
        imported++;
      });
    });

    saveUserScopedData();
    syncMyListBadge();
    renderUserCollection();
    renderCatalogGrid();
    renderContinueWatching();
    if (statusEl) statusEl.textContent = `Импортировано с AniList (@${nick}): ${imported} тайтлов с прогрессом серий.`;
    showToast(`AniList: импортировано ${imported} тайтлов`);
  } catch (err) {
    if (statusEl) statusEl.textContent = `Ошибка AniList: ${err.message || 'не удалось загрузить список'}`;
    showToast('Не удалось загрузить список AniList');
  } finally {
    if (btn) btn.disabled = false;
  }
}

// --- 18G. SPOILER MARKUP (||спойлер||) & EPISODE COMMENTS ---
function formatSpoilerMarkupHtml(rawText) {
  const safe = escapeHtml(String(rawText || ''));
  return safe
    .replace(/\|\|([\s\S]+?)\|\|/g, '<span class="kitsune-spoiler" title="Спойлер — нажми, чтобы открыть" onclick="event.stopPropagation(); this.classList.toggle(\'revealed\')">$1</span>')
    .replace(/~!([\s\S]+?)!~/g, '<span class="kitsune-spoiler" title="Спойлер — нажми, чтобы открыть" onclick="event.stopPropagation(); this.classList.toggle(\'revealed\')">$1</span>')
    .replace(/\[spoiler\]([\s\S]+?)\[\/spoiler\]/gi, '<span class="kitsune-spoiler" title="Спойлер — нажми, чтобы открыть" onclick="event.stopPropagation(); this.classList.toggle(\'revealed\')">$1</span>');
}

function syncEpisodeCommentsSelect(totalEps, currentEp) {
  const sel = document.getElementById('episodeCommentEpSelect');
  if (!sel) return;
  const cur = Math.max(1, Number(currentEp) || 1);
  const maxEp = Math.max(cur, Math.min(200, Number(totalEps) || cur));
  const prevVal = sel.value;
  let opts = `<option value="0">Без привязки к серии</option><option value="${cur}">К текущей (Серия ${cur})</option>`;
  for (let i = 1; i <= maxEp; i++) {
    if (i === cur) continue;
    opts += `<option value="${i}">Серия ${i}</option>`;
  }
  sel.innerHTML = opts;
  if (prevVal && sel.querySelector(`option[value="${prevVal}"]`)) {
    sel.value = prevVal;
  } else {
    sel.value = String(cur);
  }
}

function wrapCommentSelectionWithSpoiler() {
  const inp = document.getElementById('episodeCommentInput');
  if (!inp) return;
  const start = inp.selectionStart ?? inp.value.length;
  const end = inp.selectionEnd ?? inp.value.length;
  const selected = inp.value.slice(start, end) || 'спойлер';
  const before = inp.value.slice(0, start);
  const after = inp.value.slice(end);
  inp.value = `${before}||${selected}||${after}`;
  inp.focus();
  const selStart = before.length + 2;
  inp.setSelectionRange(selStart, selStart + selected.length);
}

function handleEpisodeCommentSubmit(e) {
  if (e) e.preventDefault();
  const inp = document.getElementById('episodeCommentInput');
  const sel = document.getElementById('episodeCommentEpSelect');
  const text = (inp?.value || '').trim();
  if (!text || !state.currentAnime?.id) return;

  const epTag = Number(sel?.value) || 0;
  const aid = state.currentAnime.id;
  if (!state.episodeComments || typeof state.episodeComments !== 'object') state.episodeComments = {};
  if (!Array.isArray(state.episodeComments[aid])) state.episodeComments[aid] = [];

  state.episodeComments[aid].unshift({
    id: `ec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    author: typeof getMySocialNickname === 'function' ? getMySocialNickname() : (state.user?.name || 'Гость'),
    avatar: state.customAvatar || '',
    ep: epTag,
    text,
    ts: Date.now()
  });
  state.episodeComments[aid] = state.episodeComments[aid].slice(0, 60);
  saveUserScopedData();
  if (inp) inp.value = '';
  renderEpisodeSpoilerComments();
  showToast('Комментарий добавлен');
}

function renderEpisodeSpoilerComments() {
  const box = document.getElementById('episodeCommentsList');
  if (!box) return;
  const aid = state.currentAnime?.id;
  const list = aid && Array.isArray(state.episodeComments?.[aid]) ? state.episodeComments[aid] : [];
  if (!list.length) {
    box.innerHTML = `<div class="text-[11px] text-zinc-500">Пока нет твоих заметок к сериям. Прячь сюжетные повороты в <code class="text-amber-300">||спойлер||</code>.</div>`;
    return;
  }

  const hideFuture = document.getElementById('hideFutureEpCommentsChk')?.checked !== false;
  const watchedArr = Array.isArray(state.watchedEpisodes?.[aid]) ? state.watchedEpisodes[aid] : [];
  const maxWatched = Math.max(Number(state.currentEpisode) || 1, ...(watchedArr.map(Number).filter(Number.isFinite)));

  box.innerHTML = list.map(c => {
    const isFutureEp = hideFuture && Number(c.ep) > maxWatched;
    const safeId = escapeHtml(c.id);
    const timeStr = new Date(c.ts || Date.now()).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' });
    const bodyHtml = isFutureEp
      ? `<span class="kitsune-spoiler" title="Спойлер к серии ${Number(c.ep)} — нажми, чтобы открыть" onclick="this.classList.toggle('revealed')">${escapeHtml(c.text.replace(/\|\|/g, ''))}</span>`
      : formatSpoilerMarkupHtml(c.text);

    return `
      <div class="p-3 rounded-xl bg-dark-900/90 border ${isFutureEp ? 'border-amber-400/25' : 'border-white/[0.07]'} space-y-1.5">
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <div class="flex items-center gap-2 min-w-0">
            <span class="font-bold text-white truncate">${escapeHtml(c.author || 'Зритель')}</span>
            ${Number(c.ep) > 0 ? `<span class="px-1.5 py-0.5 rounded bg-white/[0.06] text-amber-300 font-mono text-[10px] font-bold">Серия ${Number(c.ep)}</span>` : ''}
            ${isFutureEp ? `<span class="text-[10px] text-amber-300/80">скрыто (дальше эп. ${maxWatched})</span>` : ''}
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="text-zinc-500 tabular-nums">${timeStr}</span>
            <button type="button" onclick="deleteEpisodeComment('${safeId}')" title="Удалить" class="text-zinc-500 hover:text-rose-400 cursor-pointer">×</button>
          </div>
        </div>
        <p class="text-xs text-zinc-200 leading-relaxed break-words">${bodyHtml}</p>
      </div>
    `;
  }).join('');
}

function deleteEpisodeComment(commentId) {
  const aid = state.currentAnime?.id;
  if (!aid || !Array.isArray(state.episodeComments?.[aid])) return;
  state.episodeComments[aid] = state.episodeComments[aid].filter(x => x.id !== commentId);
  saveUserScopedData();
  renderEpisodeSpoilerComments();
}

// =========================================================================
// 19. CINEMA & APP SUITE v2026.21:
//     PWA Install & Service Worker, Video Aspect Zoom (Fit/Fill),
//     Original Source Material (Manga/LN), Profile Taste Analytics
// =========================================================================

// --- 19A. PWA REGISTRATION & INSTALL PROMPT ---
let deferredPwaInstallPrompt = null;

function isRunningAsInstalledPwa() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  } catch (e) {
    return false;
  }
}

function syncPwaInstallButtonsUI() {
  const installed = isRunningAsInstalledPwa();
  const menuBtn = document.getElementById('pwaInstallMenuBtn');
  const menuLbl = document.getElementById('pwaInstallMenuLabel');
  const setBtn = document.getElementById('settingsPwaInstallBtn');
  const setLbl = document.getElementById('settingsPwaInstallLabel');
  if (installed) {
    if (menuLbl) menuLbl.textContent = 'Приложение установлено ✓';
    if (setLbl) setLbl.textContent = 'Установлено ✓';
    if (menuBtn) menuBtn.classList.add('opacity-75');
    if (setBtn) setBtn.classList.add('opacity-75');
  } else {
    if (menuLbl) menuLbl.textContent = 'Установить как приложение';
    if (setLbl) setLbl.textContent = 'Скачать приложение';
    if (menuBtn) menuBtn.classList.remove('opacity-75', 'hidden');
    if (setBtn) setBtn.classList.remove('opacity-75', 'hidden');
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPwaInstallPrompt = e;
  syncPwaInstallButtonsUI();
});

window.addEventListener('appinstalled', () => {
  deferredPwaInstallPrompt = null;
  syncPwaInstallButtonsUI();
  showToast('KITSUNE // ANIME установлено как приложение!');
});

async function triggerPwaAppInstall() {
  if (typeof closeHeaderMiniMenu === 'function') closeHeaderMiniMenu();
  if (isRunningAsInstalledPwa()) {
    showToast('KITSUNE уже запущено как приложение ✓');
    return;
  }
  if (!deferredPwaInstallPrompt) {
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
    if (isIos) {
      showToast('На iPhone: нажми «Поделиться» (↑) в Safari → «На экран „Домой“»');
    } else {
      showToast('Нажми значок установки (⊕) в правой части адресной строки браузера');
    }
    return;
  }
  try {
    deferredPwaInstallPrompt.prompt();
    const res = await deferredPwaInstallPrompt.userChoice;
    if (res?.outcome === 'accepted') {
      syncPwaInstallButtonsUI();
    }
    deferredPwaInstallPrompt = null;
  } catch (e) {}
}

window.addEventListener('DOMContentLoaded', syncPwaInstallButtonsUI);

window.addEventListener('load', () => {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});

// --- 19B. VIDEO ASPECT ZOOM (FIT vs FILL — NO BLACK BARS) ---
function applyVideoAspectZoom(isFill, showFeedback = false) {
  const video = document.getElementById('animeVideoElement');
  const btn = document.getElementById('hudZoomBtn');
  const lbl = document.getElementById('hudZoomBtnLabel');
  if (video) {
    video.classList.toggle('object-cover', Boolean(isFill));
    video.classList.toggle('object-contain', !Boolean(isFill));
  }
  if (lbl) lbl.textContent = isFill ? 'Во весь кадр' : 'По экрану';
  if (btn) btn.classList.toggle('text-brand-300', Boolean(isFill));
  if (window.KitsuneUpscaler) window.KitsuneUpscaler.renderOnce();
  if (showFeedback && typeof triggerPlayerHud === 'function') {
    triggerPlayerHud(isFill ? 'Масштаб: Без чёрных полос (Fill)' : 'Масштаб: По размеру (Fit)');
  }
}

function toggleVideoAspectZoom() {
  const nextFill = state.siteSettings?.videoZoom !== 'fill';
  state.siteSettings.videoZoom = nextFill ? 'fill' : 'fit';
  persistSiteSettings();
  applyVideoAspectZoom(nextFill, true);
}

// --- 19C. ORIGINAL SOURCE MATERIAL (MANGA / LIGHT NOVEL) ---
function renderModalSourceMaterial(media) {
  const bar = document.getElementById('modalSourceMaterialBar');
  if (!bar) return;
  if (!media) {
    bar.classList.add('hidden');
    return;
  }

  const edges = media.relations?.edges || [];
  const wantFmt = media.source === 'LIGHT_NOVEL' || media.source === 'NOVEL' ? 'NOVEL' : (media.source === 'MANGA' ? 'MANGA' : '');
  const scoreSourceEdge = (e) => {
    const n = e?.node;
    if (!n) return -1;
    let s = 0;
    if (e.relationType === 'SOURCE') s += 100;
    else if (e.relationType === 'ADAPTATION' && n.type === 'MANGA') s += 40;
    else return -1;
    if (wantFmt && n.format === wantFmt) s += 30;
    if (n.format === 'MANGA') s += 10;
    if (n.status === 'RELEASING') s += 8;
    s += Math.min(20, (Number(n.volumes) || 0) / 5);
    return s;
  };
  const sourceEdge = [...edges]
    .map(e => ({ e, sc: scoreSourceEdge(e) }))
    .filter(x => x.sc > 0)
    .sort((a, b) => b.sc - a.sc)[0]?.e || null;

  const sourceLabels = {
    MANGA: 'Манга',
    LIGHT_NOVEL: 'Ранобэ',
    WEB_NOVEL: 'Веб-новелла',
    NOVEL: 'Новелла',
    ORIGINAL: 'Оригинальный сценарий',
    VIDEO_GAME: 'Видеоигра',
    VISUAL_NOVEL: 'Визуальная новелла',
    GAME: 'Игра',
    OTHER: 'Другой источник'
  };
  const statusLabels = {
    RELEASING: 'Выходит',
    FINISHED: 'Завершена',
    HIATUS: 'На паузе',
    CANCELLED: 'Отменена',
    NOT_YET_RELEASED: 'Анонс'
  };

  if (sourceEdge && sourceEdge.node) {
    const n = sourceEdge.node;
    const fmt = n.format === 'NOVEL' ? 'Ранобэ' : (n.format === 'ONE_SHOT' ? 'Ваншот' : 'Манга');
    const title = n.title?.english || n.title?.romaji || 'Первоисточник';
    const meta = [];
    if (n.status && statusLabels[n.status]) meta.push(statusLabels[n.status]);
    if (Number(n.volumes) > 0) meta.push(`${n.volumes} т.`);
    if (Number(n.chapters) > 0) meta.push(`${n.chapters} гл.`);
    const linkHtml = n.siteUrl
      ? `<a href="${escapeHtml(n.siteUrl)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-[11px] font-semibold text-zinc-200 hover:text-white transition-colors shrink-0">AniList ↗</a>`
      : '';

    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div class="flex flex-wrap items-center gap-2 min-w-0">
        <span class="px-2 py-0.5 rounded-md bg-brand-600/20 border border-brand-500/35 text-[10px] font-bold uppercase tracking-wider text-brand-300 shrink-0">${escapeHtml(fmt)}</span>
        <span class="text-xs font-semibold text-white truncate max-w-[320px]">${escapeHtml(title)}</span>
        ${meta.length ? `<span class="text-[11px] text-zinc-400 tabular-nums">· ${escapeHtml(meta.join(' · '))}</span>` : ''}
      </div>
      ${linkHtml}
    `;
    return;
  }

  if (media.source && sourceLabels[media.source]) {
    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div class="flex items-center gap-2 text-xs">
        <span class="px-2 py-0.5 rounded-md bg-white/[0.07] border border-white/10 text-[10px] font-bold uppercase tracking-wider text-zinc-300">Первоисточник</span>
        <span class="font-semibold text-zinc-200">${escapeHtml(sourceLabels[media.source])}</span>
      </div>
    `;
    return;
  }

  bar.classList.add('hidden');
}

// --- 19D. PROFILE TASTE ANALYTICS (WRAPPED-STYLE, ZERO GACHA) ---
function renderProfileTasteAnalytics() {
  const card = document.getElementById('profileTasteAnalyticsCard');
  if (!card) return;

  const uniqueMap = new Map();
  Object.values(state.myList || {}).forEach(a => { if (a?.id) uniqueMap.set(a.id, a); });
  Object.values(state.favorites || {}).forEach(a => { if (a?.id && !uniqueMap.has(a.id)) uniqueMap.set(a.id, a); });
  Object.values(state.watchHistory || {}).forEach(h => { if (h?.anime?.id && !uniqueMap.has(h.anime.id)) uniqueMap.set(h.anime.id, h.anime); });
  ['S', 'A', 'B', 'C'].forEach(k => {
    (state.tierList?.[k] || []).forEach(a => { if (a?.id && !uniqueMap.has(a.id)) uniqueMap.set(a.id, a); });
  });

  const items = Array.from(uniqueMap.values());
  if (!items.length) {
    card.classList.add('hidden');
    return;
  }
  card.classList.remove('hidden');

  const sampleLbl = document.getElementById('tasteAnalyticsSampleLabel');
  if (sampleLbl) sampleLbl.textContent = `На основе ${items.length} тайтлов`;

  // Top 3 genres
  const genreCounts = new Map();
  const studioCounts = new Map();
  const typeCounts = new Map();
  let yearSum = 0;
  let yearN = 0;
  let scoreSum = 0;
  let scoreN = 0;

  items.forEach(a => {
    (a.genres || []).forEach(g => {
      const clean = String(g || '').trim();
      if (!clean || /^(shikimori|anilist|anilibria)$/i.test(clean)) return;
      genreCounts.set(clean, (genreCounts.get(clean) || 0) + 1);
    });
    const reg = typeof getAnimeById === 'function' ? getAnimeById(a.id) : null;
    const st = a.studio || reg?.studio || '';
    if (st && st !== '—' && st !== 'Загрузка...') {
      studioCounts.set(st, (studioCounts.get(st) || 0) + 1);
    }
    const tp = String(a.type || 'ТВ').trim();
    if (tp) typeCounts.set(tp, (typeCounts.get(tp) || 0) + 1);

    const yr = Number(a.year);
    if (yr >= 1970 && yr <= 2030) { yearSum += yr; yearN++; }
    const rt = parseFloat(a.rating);
    if (Number.isFinite(rt) && rt > 0 && rt <= 10) { scoreSum += rt; scoreN++; }
  });

  const topGenres = Array.from(genreCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const topGenreTotal = topGenres.reduce((s, x) => s + x[1], 0) || 1;
  const barsEl = document.getElementById('tasteTopGenresBars');
  if (barsEl) {
    if (topGenres.length) {
      barsEl.innerHTML = topGenres.map(([g, cnt], i) => {
        const pct = Math.max(12, Math.round((cnt / topGenreTotal) * 100));
        const barColor = i === 0 ? 'bg-brand-500' : i === 1 ? 'bg-amber-400/85' : 'bg-sky-400/80';
        return `
          <div class="space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-zinc-200">${escapeHtml(g)}</span>
              <span class="text-[11px] text-zinc-400 tabular-nums">${cnt} · ${pct}%</span>
            </div>
            <div class="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
              <div class="h-full ${barColor} rounded-full" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }).join('');
    } else {
      barsEl.innerHTML = `<div class="text-xs text-zinc-400">Добавь ещё пару тайтлов, чтобы сформировать профиль жанров.</div>`;
    }
  }

  const eraEl = document.getElementById('tasteEraValue');
  const eraSub = document.getElementById('tasteEraSub');
  if (eraEl) {
    if (yearN > 0) {
      const avgY = Math.round(yearSum / yearN);
      eraEl.textContent = `~${avgY}`;
      if (eraSub) {
        eraSub.textContent = avgY >= 2022 ? 'Новая волна' : avgY >= 2016 ? 'Современная эра' : avgY >= 2008 ? 'Золотые 2010-е' : 'Классика';
      }
    } else {
      eraEl.textContent = '—';
      if (eraSub) eraSub.textContent = '';
    }
  }

  const avgEl = document.getElementById('tasteAvgRating');
  if (avgEl) {
    avgEl.textContent = scoreN > 0 ? `★ ${(scoreSum / scoreN).toFixed(2)}` : '—';
  }

  const stEl = document.getElementById('tasteTopStudio');
  const stSub = document.getElementById('tasteTopStudioSub');
  const topStudio = Array.from(studioCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  const topType = Array.from(typeCounts.entries()).sort((a, b) => b[1] - a[1])[0];
  if (stEl) {
    if (topStudio) {
      stEl.textContent = topStudio[0];
      if (stSub) stSub.textContent = `Студия · ${topStudio[1]} тайтл.`;
    } else if (topType) {
      stEl.textContent = topType[0];
      if (stSub) stSub.textContent = `Формат · ${topType[1]} тайтл.`;
    } else {
      stEl.textContent = '—';
    }
  }
}

// =========================================================================
// 20. LUXURY CINEMA VISUAL SUITE v2026.25:
//     Adaptive Hero Ambient Halo, Top-10 Outlined Shelf, Profile Cinema Banner
// =========================================================================
function applyHeroAmbientHalo(anime) {
  const halo = document.getElementById('heroAmbientHalo');
  if (!halo || !anime) return;
  const hex = anime.themeColor || '';
  if (hex && /^#[0-9a-f]{3,6}$/i.test(hex) && typeof hexToRgbObj === 'function') {
    const { r, g, b } = hexToRgbObj(hex);
    const avg = (r + g + b) / 3;
    const nr = Math.max(48, Math.min(215, Math.round(avg + (r - avg) * 0.62)));
    const ng = Math.max(48, Math.min(215, Math.round(avg + (g - avg) * 0.62)));
    const nb = Math.max(48, Math.min(215, Math.round(avg + (b - avg) * 0.62)));
    halo.style.setProperty('--hero-tint-r', String(nr));
    halo.style.setProperty('--hero-tint-g', String(ng));
    halo.style.setProperty('--hero-tint-b', String(nb));
  } else {
    // Subtle restrained cinema palette fallback based on genre
    const g = (anime.genres || []).join(' ').toLowerCase();
    let rgb = [185, 78, 72];
    if (/фэнтези|магия|фантастика/i.test(g)) rgb = [92, 134, 198];
    else if (/романтика|повседневность|драма/i.test(g)) rgb = [194, 136, 98];
    else if (/приключения|комедия/i.test(g)) rgb = [196, 152, 86];
    halo.style.setProperty('--hero-tint-r', String(rgb[0]));
    halo.style.setProperty('--hero-tint-g', String(rgb[1]));
    halo.style.setProperty('--hero-tint-b', String(rgb[2]));
  }
  document.body.classList.add('hero-halo-ready');
}

const top10ShelfState = {
  mode: 'now', // 'now' | 'all_time' | 'year'
  yearKey: 'now',
  cache: new Map(),
  reqSeq: 0
};

function syncTop10ShelfControlsUI() {
  const titleEl = document.getElementById('shelfTop10Title');
  const subEl = document.getElementById('shelfTop10Subtitle');
  const yrSel = document.getElementById('top10YearSelect');

  document.querySelectorAll('#shelfTop10Section [data-top10-mode]').forEach(btn => {
    const m = btn.dataset.top10Mode;
    const active = (top10ShelfState.mode === m) || (m === 'now' && top10ShelfState.mode === 'year');
    btn.classList.toggle('is-active', active);
  });
  if (yrSel) {
    yrSel.value = top10ShelfState.mode === 'year' ? top10ShelfState.yearKey : 'now';
    yrSel.classList.toggle('is-year-active', top10ShelfState.mode === 'year');
  }
  if (titleEl) {
    if (top10ShelfState.mode === 'all_time') {
      titleEl.textContent = 'Топ-10 за всё время';
    } else if (top10ShelfState.mode === 'year') {
      const label = top10ShelfState.yearKey === 'classic' ? 'до 2015' : top10ShelfState.yearKey;
      titleEl.textContent = `Топ-10 · ${label}`;
    } else {
      titleEl.textContent = 'Топ-10 сейчас';
    }
  }
  if (subEl) {
    if (top10ShelfState.mode === 'all_time') subEl.textContent = 'Легенды с наивысшим рейтингом';
    else if (top10ShelfState.mode === 'year') subEl.textContent = 'Лучшие тайтлы выбранного года';
    else subEl.textContent = 'Высокий рейтинг зрителей';
  }
}

function renderTop10CardsIntoTrack(ranked) {
  const sec = document.getElementById('shelfTop10Section');
  const track = document.getElementById('shelfTop10Track');
  if (!sec || !track) return;

  if (!ranked || ranked.length === 0) {
    track.innerHTML = `<div class="py-10 px-4 text-xs text-zinc-400">Не удалось загрузить подборку за выбранный период.</div>`;
    return;
  }

  sec.classList.remove('hidden');
  track.scrollLeft = 0;
  track.innerHTML = ranked.slice(0, 10).map((anime, idx) => {
    registerAnime(anime);
    const rank = idx + 1;
    const safeId = escapeHtml(anime.id);
    const title = escapeHtml(getAnimeDisplayTitle(anime));
    return `
      <article
        data-rank="${rank}"
        onclick="openAnimeById('${safeId}')"
        onmouseenter="if(typeof scheduleCardQuickPeek==='function') scheduleCardQuickPeek(event, '${safeId}')"
        onmouseleave="if(typeof cancelCardQuickPeek==='function') cancelCardQuickPeek()"
        class="top10-card group"
      >
        <span class="top10-rank-num" aria-hidden="true">${rank}</span>
        <div class="top10-poster-box">
          <div class="relative aspect-[2/3] bg-dark-800 overflow-hidden">
            <img
              src="${escapeHtml(anime.poster)}"
              onerror="this.src='${POSTER_FALLBACK_SVG}'"
              alt="${title}"
              loading="${idx < 6 ? 'eager' : 'lazy'}"
              decoding="async"
              class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <div class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/90 via-black/35 to-transparent"></div>
            ${anime.rating ? `<span class="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/85 text-amber-300 text-[10px] font-bold tabular-nums">★ ${escapeHtml(anime.rating)}</span>` : ''}
            <div class="absolute bottom-2 inset-x-2">
              <div class="font-display font-bold text-xs text-white line-clamp-1 group-hover:text-brand-300">${title}</div>
              <div class="text-[10px] text-zinc-300 tabular-nums">${anime.year || ''}${anime.episodes ? ' · ' + anime.episodes + ' эп.' : ''}</div>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function renderTop10Skeletons() {
  const track = document.getElementById('shelfTop10Track');
  if (!track) return;
  track.innerHTML = Array.from({ length: 8 }, (_, idx) => `
    <div class="top10-card pointer-events-none">
      <span class="top10-rank-num opacity-35" aria-hidden="true">${idx + 1}</span>
      <div class="top10-poster-box">
        <div class="skeleton-box aspect-[2/3] w-full rounded-xl"></div>
      </div>
    </div>
  `).join('');
}

async function fetchTop10RemoteList(cacheKey, apiPath) {
  if (top10ShelfState.cache.has(cacheKey)) return top10ShelfState.cache.get(cacheKey);
  try {
    const ss = JSON.parse(sessionStorage.getItem(`kitsune_top10_${cacheKey}`) || 'null');
    if (ss && Array.isArray(ss.items) && ss.items.length && (Date.now() - (ss.ts || 0) < 30 * 60 * 1000)) {
      const hydrated = ss.items.map(a => registerAnime(a));
      top10ShelfState.cache.set(cacheKey, hydrated);
      return hydrated;
    }
  } catch (e) {}

  const raw = await fetchYaniJson(apiPath, 5500);
  const currentYear = new Date().getFullYear();
  const seen = new Set();
  const list = (Array.isArray(raw) ? raw : [])
    .map(normalizeYaniAnime)
    .filter(a => {
      if (!a || !a.id || a.isAnnouncement) return false;
      if (!a.poster || a.poster === POSTER_FALLBACK_SVG) return false;
      if (a.year && Number(a.year) > currentYear) return false;
      const k = a.alias ? `al:${a.alias}` : a.id;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0))
    .slice(0, 10);

  if (list.length) {
    top10ShelfState.cache.set(cacheKey, list);
    try { sessionStorage.setItem(`kitsune_top10_${cacheKey}`, JSON.stringify({ ts: Date.now(), items: list })); } catch (e) {}
  }
  return list;
}

async function setTop10ShelfMode(mode) {
  top10ShelfState.mode = mode === 'all_time' ? 'all_time' : 'now';
  if (top10ShelfState.mode === 'now') top10ShelfState.yearKey = 'now';
  syncTop10ShelfControlsUI();

  if (top10ShelfState.mode === 'now') {
    renderTop10HomeShelf(true);
    return;
  }

  const reqId = ++top10ShelfState.reqSeq;
  const cached = top10ShelfState.cache.get('all_time');
  if (cached) {
    renderTop10CardsIntoTrack(cached);
    return;
  }
  renderTop10Skeletons();
  const items = await fetchTop10RemoteList('all_time', '/anime?limit=24&sort=top');
  if (reqId !== top10ShelfState.reqSeq) return;
  renderTop10CardsIntoTrack(items);
}

async function setTop10ShelfYear(yearVal) {
  const val = String(yearVal || 'now');
  if (val === 'now') {
    setTop10ShelfMode('now');
    return;
  }
  top10ShelfState.mode = 'year';
  top10ShelfState.yearKey = val;
  syncTop10ShelfControlsUI();

  const reqId = ++top10ShelfState.reqSeq;
  const cacheKey = `yr_${val}`;
  const cached = top10ShelfState.cache.get(cacheKey);
  if (cached) {
    renderTop10CardsIntoTrack(cached);
    return;
  }

  renderTop10Skeletons();
  let fromY = val;
  let toY = val;
  if (val === '2015-2017') { fromY = '2015'; toY = '2017'; }
  else if (val === 'classic') { fromY = '1980'; toY = '2014'; }

  const items = await fetchTop10RemoteList(
    cacheKey,
    `/anime?limit=22&sort=top&from_year=${encodeURIComponent(fromY)}&to_year=${encodeURIComponent(toY)}`
  );
  if (reqId !== top10ShelfState.reqSeq) return;
  renderTop10CardsIntoTrack(items);
}

function renderTop10HomeShelf(forceNow = false) {
  const sec = document.getElementById('shelfTop10Section');
  const track = document.getElementById('shelfTop10Track');
  if (!sec || !track) return;

  // Preserve user's active All-Time or Year selection when background catalog updates fire
  if (!forceNow && top10ShelfState.mode !== 'now') {
    syncTop10ShelfControlsUI();
    return;
  }

  syncTop10ShelfControlsUI();

  const uniqueMap = new Map();
  [...(state.catalog || []), ...(typeof FALLBACK_CATALOG !== 'undefined' ? FALLBACK_CATALOG : [])].forEach(a => {
    if (!a || !a.id || a.isAnnouncement) return;
    if (!a.poster || a.poster === POSTER_FALLBACK_SVG) return;
    const key = a.alias ? `al:${a.alias}` : a.id;
    if (!uniqueMap.has(key)) uniqueMap.set(key, a);
  });

  const ranked = Array.from(uniqueMap.values())
    .sort((a, b) => {
      const ra = parseFloat(a.rating) || 0;
      const rb = parseFloat(b.rating) || 0;
      if (rb !== ra) return rb - ra;
      return (b.year || 0) - (a.year || 0);
    })
    .slice(0, 10);

  if (ranked.length < 5) {
    sec.classList.add('hidden');
    return;
  }
  renderTop10CardsIntoTrack(ranked);
}

function syncProfileBackdropArt() {
  const img = document.getElementById('profileBackdropArt');
  if (!img) return;
  const topShowcase = (state.collectionShowcase || []).find(a => a && (a.backgroundCover || a.posterFull || a.poster));
  const latestHist = Object.values(state.watchHistory || {})
    .filter(h => h?.anime && (h.anime.backgroundCover || h.anime.posterFull || h.anime.poster))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0]?.anime;
  const topFav = Object.values(state.favorites || {}).find(a => a && (a.backgroundCover || a.posterFull || a.poster));
  const pick = topShowcase || latestHist || topFav || state.heroAnime || null;
  const art = pick ? (pick.backgroundCover || pick.posterFull || pick.poster || '') : '';
  if (art && art !== POSTER_FALLBACK_SVG) {
    img.src = art;
    img.classList.remove('hidden');
  } else {
    img.classList.add('hidden');
  }
}

// =========================================================================
// 21. INSTANT DEVICE ACCOUNT TRANSFER (6-CHAR P2P CODE + SAME-PHONE KEY)
// =========================================================================
const accountTransferState = {
  senderPeer: null,
  receiverPeer: null,
  code: '',
  timeoutTimer: null
};

function generateShortTransferCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function stopAccountTransferSender(hideBox = true) {
  if (accountTransferState.senderPeer) {
    try { accountTransferState.senderPeer.destroy(); } catch (e) {}
    accountTransferState.senderPeer = null;
  }
  accountTransferState.code = '';
  if (hideBox) document.getElementById('xferSenderCodeBox')?.classList.add('hidden');
}

function startAccountTransferSender() {
  if (typeof window.Peer === 'undefined') {
    showToast('P2P-модуль ещё загружается, попробуй через секунду');
    return;
  }
  stopAccountTransferSender(false);
  const code = generateShortTransferCode();
  const peerId = `kitsune-xfer-${code.toLowerCase()}`;
  const box = document.getElementById('xferSenderCodeBox');
  const codeEl = document.getElementById('xferSenderCodeValue');
  const stEl = document.getElementById('xferSenderStatus');
  if (box) box.classList.remove('hidden');
  if (codeEl) codeEl.textContent = code;
  if (stEl) stEl.textContent = 'Открываем защищённый P2P-канал...';

  const peer = new window.Peer(peerId);
  accountTransferState.senderPeer = peer;
  accountTransferState.code = code;

  peer.on('open', () => {
    if (stEl) stEl.textContent = 'Канал готов! Введи этот код на телефоне (не закрывай эту вкладку).';
    try { navigator.clipboard.writeText(code); } catch (e) {}
    showToast(`Код переноса ${code} создан и скопирован`);
  });

  peer.on('connection', (conn) => {
    if (stEl) stEl.textContent = 'Устройство подключилось — передаём аккаунт и списки...';
    conn.on('open', () => {
      try {
        const payload = buildFullKitsuneBackupPayload(false);
        conn.send({ type: 'kitsune_xfer_payload', payload });
      } catch (err) {
        if (stEl) stEl.textContent = 'Ошибка подготовки данных профиля.';
      }
    });
    conn.on('data', (msg) => {
      if (msg && msg.type === 'kitsune_xfer_ack') {
        if (stEl) stEl.textContent = 'Готово! Профиль и все списки успешно перенесены на второе устройство ✓';
        showToast('Аккаунт успешно передан на второе устройство!');
        setTimeout(() => stopAccountTransferSender(false), 1800);
      }
    });
  });

  peer.on('error', () => {
    if (stEl) stEl.textContent = 'Ошибка P2P-соединения. Нажми «Получить 6-значный код» ещё раз или используй «Ключ в буфер».';
  });
}

function copyAccountTransferCode() {
  const code = accountTransferState.code || document.getElementById('xferSenderCodeValue')?.textContent || '';
  if (!code || code.includes('-')) return;
  try {
    navigator.clipboard.writeText(code);
    showToast(`Код ${code} скопирован`);
  } catch (e) {}
}

function bytesToBase64Url(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function encodeTransferKeyString(payload) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      writer.write(jsonBytes);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return 'KTS1:' + bytesToBase64Url(new Uint8Array(buf));
    } catch (e) {}
  }
  return 'KTS0:' + bytesToBase64Url(jsonBytes);
}

async function decodeTransferKeyString(raw) {
  const clean = String(raw || '').trim();
  if (clean.startsWith('KTS1:') && typeof DecompressionStream !== 'undefined') {
    const gzBytes = base64UrlToBytes(clean.slice(5));
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    writer.write(gzBytes);
    writer.close();
    const txt = await new Response(ds.readable).text();
    return JSON.parse(txt);
  }
  if (clean.startsWith('KTS0:')) {
    const rawBytes = base64UrlToBytes(clean.slice(5));
    const txt = new TextDecoder().decode(rawBytes);
    return JSON.parse(txt);
  }
  throw new Error('Неизвестный формат ключа переноса');
}

async function copySameDeviceTransferKey() {
  try {
    const payload = buildFullKitsuneBackupPayload(true);
    const keyStr = await encodeTransferKeyString(payload);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(keyStr);
      showToast('Ключ переноса скопирован! Открой приложение и вставь его в поле входа.');
    } else {
      window.prompt('Скопируй этот ключ и вставь в приложении:', keyStr);
    }
    const stEl = document.getElementById('xferSenderStatus');
    const box = document.getElementById('xferSenderCodeBox');
    if (box && stEl) {
      box.classList.remove('hidden');
      const codeEl = document.getElementById('xferSenderCodeValue');
      if (codeEl && !accountTransferState.code) codeEl.textContent = 'KTS1...';
      stEl.textContent = 'Ключ скопирован в буфер! Теперь открой установленное приложение и вставь его в поле справа.';
    }
  } catch (err) {
    showToast('Не удалось сформировать ключ переноса');
  }
}

async function receiveAccountTransferByCode() {
  const inp = document.getElementById('accountTransferCodeInput');
  const stEl = document.getElementById('xferReceiveStatus');
  const btn = document.getElementById('xferReceiveBtn');
  const raw = (inp?.value || '').trim();
  if (!raw) {
    showToast('Введи 6-значный код или вставь ключ KTS1:...');
    return;
  }

  // Mode 1: Same-phone clipboard key (KTS1:... / KTS0:...)
  if (/^KTS[01]:/i.test(raw)) {
    try {
      const normalized = raw.slice(0, 5).toUpperCase() + raw.slice(5);
      const data = await decodeTransferKeyString(normalized);
      const name = data.user?.name || data.socialNick || 'Гость';
      applyFullKitsuneBackupPayload(data, `Аккаунт ${name} перенесён! С возвращением!`);
      if (inp) inp.value = '';
      if (stEl) stEl.textContent = `Профиль «${name}» успешно перенесён!`;
      document.getElementById('authLoginHintBox')?.classList.add('hidden');
    } catch (err) {
      if (stEl) stEl.textContent = 'Ключ повреждён или скопирован не полностью. Попробуй скопировать его заново.';
      showToast('Неверный ключ переноса');
    }
    return;
  }

  // Mode 2: Live 6-character P2P code (PC <-> Phone)
  const cleanCode = raw.replace(/[^a-z0-9]/gi, '').toUpperCase();
  if (cleanCode.length !== 6) {
    if (stEl) stEl.textContent = 'Код переноса должен состоять из 6 букв/цифр (или начни с KTS1:... для переноса с того же телефона).';
    showToast('Введи 6-значный код переноса');
    return;
  }
  if (typeof window.Peer === 'undefined') {
    showToast('P2P-модуль ещё загружается, попробуй через секунду');
    return;
  }

  if (accountTransferState.receiverPeer) {
    try { accountTransferState.receiverPeer.destroy(); } catch (e) {}
    accountTransferState.receiverPeer = null;
  }
  clearTimeout(accountTransferState.timeoutTimer);
  if (btn) btn.disabled = true;
  if (stEl) stEl.textContent = `Подключаемся к коду ${cleanCode}...`;

  const peer = new window.Peer();
  accountTransferState.receiverPeer = peer;

  const finish = (errMsg = '') => {
    clearTimeout(accountTransferState.timeoutTimer);
    if (btn) btn.disabled = false;
    if (errMsg && stEl) stEl.textContent = errMsg;
    setTimeout(() => {
      try { peer.destroy(); } catch (e) {}
      if (accountTransferState.receiverPeer === peer) accountTransferState.receiverPeer = null;
    }, 800);
  };

  accountTransferState.timeoutTimer = setTimeout(() => {
    finish('Не удалось подключиться за 12 сек. Убедись, что на первом устройстве открыта вкладка с кодом, или используй «Ключ в буфер».');
  }, 12000);

  peer.on('open', () => {
    const conn = peer.connect(`kitsune-xfer-${cleanCode.toLowerCase()}`, { reliable: true });
    conn.on('data', (msg) => {
      if (!msg || msg.type !== 'kitsune_xfer_payload' || !msg.payload) return;
      try {
        const name = msg.payload.user?.name || msg.payload.socialNick || 'Гость';
        applyFullKitsuneBackupPayload(msg.payload, `Аккаунт ${name} перенесён! С возвращением!`);
        try { conn.send({ type: 'kitsune_xfer_ack' }); } catch (e) {}
        if (inp) inp.value = '';
        if (stEl) stEl.textContent = `Профиль «${name}» успешно перенесён с другого устройства ✓`;
        document.getElementById('authLoginHintBox')?.classList.add('hidden');
        finish();
      } catch (err) {
        finish('Ошибка при чтении полученных данных профиля.');
      }
    });
    conn.on('error', () => {
      finish('Не удалось соединиться с кодом. Проверь 6 символов.');
    });
  });

  peer.on('error', () => {
    finish('Код не найден — возможно, вкладка на первом устройстве уже закрыта.');
  });
}
