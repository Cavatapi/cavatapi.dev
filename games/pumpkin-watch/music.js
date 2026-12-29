// Keep the exact case: production serves resources from a case-sensitive JAR.
export const MUSIC_TRACKS = Object.freeze({
  title: './Music/Pumpkinwatch_Title.mp3',
  calm: './Music/pumpkinwatch-night-calm.mp3',
  intense: './Music/pumpkinwatch_night-intense.mp3',
  boss: './Music/pumpkinwatch_boss-fight.mp3',
  boss2: './Music/pumpkin_watch-boss-phase-2.mp3',
  shop: './Music/pumpkinwatch_shop.mp3',
});
export const MUSIC_SETTINGS = Object.freeze({
  volume: .45, sceneFade: 2, nightFade: 3, intenseFade: 1, resolveFade: .6, nightCue: 1.46,
  rise: 1.2, fall: 3.5, enterIntense: .58, leaveIntense: .30,
  enterHold: 1.5, leaveHold: 5, minimumHold: 8, finalSeconds: 30,
});
const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
const nightTrack = id => id === 'calm' || id === 'intense';
const bossTrack = id => id === 'boss' || id === 'boss2';
const combatEffects = new Set(['shot', 'sweep', 'splash', 'poof', 'wake', 'grave', 'spores', 'vine', 'aggro']);

export function musicScene(state) {
  if (!state || state.phase === 'lobby' || state.phase === 'dusk' && !state.wave) return 'title';
  if (state.phase === 'wave') return state.encounter?(state.encounter?.phase>=2?'boss2':'boss'):'night';
  return 'shop'; // One uninterrupted theme for resolve, results, and the candy shop.
}

// This measures what this client can see, independently of server game rules.
export class ActionIntensity {
  constructor() { this.reset(); }
  reset(key = '') {
    this.key = key; this.value = 0; this.raw = 0; this.intense = false; this.locked = false;
    this.highFor = 0; this.lowFor = 0; this.heldFor = MUSIC_SETTINGS.minimumHold;
    this.damage = 0; this.health = new Map(); this.snapshot = null;
  }
  update(state, camera, dt, connected = true) {
    const key = `${state?.code}:${state?.run}:${state?.wave}:${state?.phase}`;
    if (key !== this.key) this.reset(key);
    if (state?.phase !== 'wave') return false;
    // This also catches the server shortening the night after its score target is met.
    if (Number.isFinite(state.time) && state.time <= MUSIC_SETTINGS.finalSeconds && !(state.spawnDelay > 0)) this.locked = true;
    dt = clamp(dt, 0, .5);
    const visible = p => p && Math.abs(p.x - camera.x) <= camera.viewWidth / 2 + 40
      && Math.abs(p.y - camera.y) <= camera.viewHeight / 2 + 40;
    this.damage *= Math.exp(-dt / 3);
    if (state !== this.snapshot) {
      const health = new Map();
      const sample = (id, p) => {
        const previous = this.health.get(id);
        if (connected && visible(p) && previous != null && p.hp < previous)
          this.damage += (previous - Math.max(0, p.hp)) / (p.maxHp || 100) * 2;
        health.set(id, p.hp);
      };
      for (const p of state.players || []) if (p.connected) sample(`p:${p.id}`, p);
      for (const b of state.structures || []) sample(`b:${b.name}`, b);
      this.health = health; this.snapshot = state; this.damage = Math.min(.5, this.damage);
    }
    let enemies = 0, bosses = 0, shots = 0, effects = 0;
    if (connected && !(state.spawnDelay > 0)) {
      for (const e of state.enemies || []) if (e.hp > 0 && visible(e)) {
        enemies += e.boss ? 4 : e.armored ? 1.5 : 1;
        if (e.boss) bosses++;
      }
      for (const p of state.projectiles || []) if (visible(p)) shots++;
      for (const e of state.effects || []) if (combatEffects.has(e.type)
        && (visible(e) || visible({x: e.tx, y: e.ty}))) effects++;
    }
    this.raw = connected && !(state.spawnDelay > 0)
      ? clamp(Math.min(.65, enemies * .045) + Math.min(.18, shots * .012)
        + Math.min(.25, effects * .035) + (bosses ? .4 : 0) + this.damage) : 0;
    const tuning = MUSIC_SETTINGS;
    this.value += (this.raw - this.value) * (1 - Math.exp(-dt / (this.raw > this.value ? tuning.rise : tuning.fall)));
    this.heldFor += dt;
    this.highFor = this.value >= tuning.enterIntense ? this.highFor + dt : 0;
    this.lowFor = this.value <= tuning.leaveIntense ? this.lowFor + dt : 0;
    if (!this.locked && this.heldFor >= tuning.minimumHold && ((!this.intense && this.highFor >= tuning.enterHold)
      || (this.intense && this.lowFor >= tuning.leaveHold))) {
      this.intense = !this.intense; this.heldFor = this.highFor = this.lowFor = 0;
    }
    return this.intense;
  }
}

// Long tracks stay in streaming media elements rather than decoded PCM buffers.
// Android can use the native player without a Web Audio device/clock. Safari
// keeps gain nodes because it does not support setting media-element volume.
export class MusicDirector {
  constructor({createMedia = () => new Audio(), onError = () => {},
    native = false, clock = () => performance.now() / 1000,
    primeAll = !/Android/i.test(globalThis.navigator?.userAgent || '')} = {}) {
    this.createMedia = createMedia; this.onError = onError; this.primeAll = !native && primeAll;
    this.native = native; this.clock = clock; this.attached = false;
    this.intensity = new ActionIntensity(); this.tracks = new Map();
    this.enabled = false; this.visible = true; this.active = true; this.scene = 'title'; this.target = 'title';
    this.mixTarget = null; this.fade = null; this.lastTime = null; this.disposed = false;
    this.nightKey = null; this.nightChoice = null; this.lockedTarget = null;
    this.bossWaiting = false;
  }
  attach(context) {
    if (this.attached) return;
    this.context = context; this.attached = true;
    if (!this.native) {
      this.master = context.createGain(); this.master.gain.value = MUSIC_SETTINGS.volume;
      this.master.connect(context.destination);
    }
    for (const [id, url] of Object.entries(MUSIC_TRACKS)) {
      const media = this.createMedia(); media.preload = 'none'; media.loop = true; media.src = url;
      let gain, source;
      if (this.native) media.volume = 0;
      else {
        gain = context.createGain(); gain.gain.value = 0;
        source = context.createMediaElementSource(media); source.connect(gain); gain.connect(this.master);
      }
      const track = {id, media, source, gain, level: 0, pending: null, requested: false, unlocked: false, blocked: false, failed: false, restart: true};
      media.addEventListener('error', () => this.fail(track));
      this.tracks.set(id, track);
    }
  }
  audioTime() { return this.native ? this.clock() : this.context.currentTime; }
  level(track) { return this.native ? track.level : track.gain.gain.value; }
  mixNative(time) {
    if (!this.native || !this.fade) return;
    const progress = time >= this.fade.startedAt + this.fade.duration ? 1 : clamp((time - this.fade.startedAt) / this.fade.duration);
    for (const track of this.tracks.values()) {
      const from = this.fade.from.get(track.id), to = track.id === this.mixTarget ? 1 : 0;
      track.level = this.fadeValue(from, to, progress, this.fade.resolving);
      track.media.volume = MUSIC_SETTINGS.volume * track.level;
    }
  }
  fadeValue(from, to, progress, resolving) {
    return resolving ? to ? from + (1 - from) * progress : from * (1 - progress) ** 2
      : Math.sqrt(Math.max(0, from ** 2 + (to - from ** 2) * progress));
  }
  fail(track) {
    if (this.disposed || track.failed) return;
    track.failed = true;
    this.onError(`Could not play ${MUSIC_TRACKS[track.id].split('./').pop()}. Toggle Sound to retry.`);
  }
  wanted(track) {
    return !this.bossWaiting && (track.id === this.target || track.id === this.mixTarget || this.level(track) > 0);
  }
  pause(track) {
    // Invalidate the old promise before pausing; its rejection may arrive after
    // another Sound gesture has already started a new playback request.
    track.pending = null; track.requested = false;
    if (!track.media.paused) track.media.pause();
  }
  retire(track) {
    this.pause(track); track.restart = true;
  }
  play(track) {
    if (this.disposed || !this.enabled || !this.active || track.requested || track.blocked || track.failed || !track.media.paused) return;
    const request = track.pending = Symbol(); track.requested = true;
    // Called directly from the Sound gesture when priming, before any await.
    let playing;
    try {
      // Retired tracks start a new musical phrase. Muting preserves their position.
      if (track.restart) { track.media.currentTime = 0; track.restart = false; }
      playing = track.media.play();
    } catch (error) { playing = Promise.reject(error); }
    Promise.resolve(playing).then(() => {
      if (track.pending !== request) return;
      track.pending = null; track.unlocked = true;
      if (!this.wanted(track)) this.retire(track);
      else if (this.disposed || !this.enabled || !this.active) this.pause(track);
    }, error => {
      if (track.pending !== request) return;
      track.pending = null;
      if (this.disposed) return;
      // An OS/browser interruption is not a failed asset. Wait for a gesture
      // instead of fighting audio focus with another play() every update.
      if (error?.name === 'NotAllowedError' || error?.name === 'AbortError') track.blocked = true;
      else this.fail(track);
    });
  }
  // Safari needs per-element priming. Android Chrome grants playback after the
  // site gesture, so avoid starting/stopping three unused streams on that tap.
  unlock() {
    if (!this.attached || !this.enabled || !this.active || this.disposed) return;
    if (!this.native && this.context.state !== 'running') this.context.resume().catch(() => {});
    if(this.bossWaiting||this.clock()<(this.nightBridgeUntil||0))return;
    for (const track of this.tracks.values()) {
      track.blocked = false;
      if (track.media.paused && !track.pending) track.requested = false;
      if (this.primeAll && !track.unlocked || this.wanted(track)) this.play(track);
    }
  }
  setEnabled(enabled) {
    if (this.disposed) return;
    this.enabled = enabled;
    if (!enabled) this.silence();
    else {
      for (const track of this.tracks.values()) if (track.failed) {
        track.failed = false; track.media.load();
      }
      this.unlock();
    }
  }
  setVisible(visible) {
    this.visible = visible;
    // Native fades need JS to apply volume. Finish before background timers are
    // throttled; the media itself keeps playing independently of those timers.
    if (!visible && this.native && this.fade) {
      this.mixNative(this.fade.startedAt + this.fade.duration); this.fade = null;
    }
    // Tab switches/minimizing must not interrupt playback or an in-progress fade.
    if (visible) this.unlock();
  }
  setPageActive(active) {
    this.active = active; this.lastTime = null;
    // Leaving the document is different from keeping it open in the background.
    if (active) this.unlock();
    else this.silence();
  }
  silence() {
    this.fade = null; this.mixTarget = null;
    for (const track of this.tracks.values()) {
      if (this.native) { track.level = 0; track.media.volume = 0; }
      else {
        track.gain.gain.cancelScheduledValues(this.context.currentTime);
        track.gain.gain.setValueAtTime(0, this.context.currentTime);
      }
      this.pause(track);
    }
  }
  beginNightTransition(playCue,trackId='calm') {
    // The night cue bridges title/shop and combat. Retire the old song now,
    // preload the night song during the cue, then start it from the beginning.
    this.silence();
    this.target=trackId;this.nightEntry=true;
    this.bossWaiting=trackId==='boss';
    this.nightBridgeUntil=this.clock()+(!bossTrack(trackId)&&playCue()?MUSIC_SETTINGS.nightCue:0);
    const incoming=this.tracks.get(trackId);
    if(incoming){incoming.restart=true;incoming.media.preload='auto';}
  }
  startFade() {
    const time = this.audioTime();
    const resolving = (nightTrack(this.mixTarget)||bossTrack(this.mixTarget)) && this.target === 'shop';
    const duration = this.target==='boss2'&&this.mixTarget==='boss' ? .6 : this.nightEntry && (this.scene === 'night'||bossTrack(this.scene)) ? .6 : resolving ? MUSIC_SETTINGS.resolveFade
      : this.mixTarget === 'calm' && this.target === 'intense' ? MUSIC_SETTINGS.intenseFade
      : nightTrack(this.mixTarget) && nightTrack(this.target) ? MUSIC_SETTINGS.nightFade : MUSIC_SETTINGS.sceneFade;
    this.fade = {startedAt: time, duration}; this.mixTarget = this.target;
    this.nightEntry=false;
    if (this.scene === 'night') this.nightChoice = this.target;
    if (this.native) {
      this.fade.resolving = resolving;
      this.fade.from = new Map([...this.tracks.values()].map(t => [t.id, t.level]));
      if (!this.visible) { this.mixNative(time + duration); this.fade = null; }
      return;
    }
    // Schedule the whole envelope once. Background timer delays cannot stretch it.
    // Short linear segments also let us cancel/reverse a fade at its current gain.
    const steps = Math.ceil(duration * 60);
    for (const track of this.tracks.values()) {
      const gain = track.gain.gain, from = gain.value, to = track.id === this.mixTarget ? 1 : 0;
      gain.cancelScheduledValues(time); gain.setValueAtTime(from, time);
      for (let step = 1; step <= steps; step++) {
        const progress = step / steps;
        // Resolve drops the night steeply; other transitions keep equal power.
        const value = this.fadeValue(from, to, progress, resolving);
        gain.linearRampToValueAtTime(value, time + duration * progress);
      }
    }
  }
  update(state, camera, now, connected = true) {
    if (this.disposed) return;
    const dt = this.lastTime == null ? .1 : clamp((now - this.lastTime) / 1000, 0, .5);
    this.lastTime = now;
    this.scene = musicScene(state);
    // Follow the server's hole-opening event, including paused rooms and reconnects.
    this.bossWaiting = this.scene==='boss' && (!state.encounter || state.encounter.stage==='emerging' && !state.encounter.erupted);
    const nightKey = this.scene === 'night' ? `${state.code}:${state.run}:${state.wave}` : null;
    if (nightKey !== this.nightKey) {
      this.nightKey = nightKey; this.nightChoice = nightTrack(this.mixTarget) ? this.mixTarget : null; this.lockedTarget = null;
    }
    const intense = this.intensity.update(state, camera, dt, connected);
    if (this.scene === 'night' && state.wave === 1) this.lockedTarget = 'calm';
    else if (this.scene === 'night' && state.zombieWave) this.lockedTarget = 'intense';
    else if (this.intensity.locked && !this.lockedTarget) {
      // Lock the music already fading/playing, not an incoming stream still loading.
      // An existing fade may finish, but no new night transition starts after this.
      this.lockedTarget = this.nightChoice || (nightTrack(this.target) ? this.target : intense ? 'intense' : 'calm');
    }
    this.target = this.scene === 'night' ? this.lockedTarget || (intense ? 'intense' : 'calm') : this.scene;
    if(this.scene!=='night'&&!bossTrack(this.scene)){this.nightBridgeUntil=0;this.nightEntry=false;}
    if (!this.attached || !this.enabled || !this.active) return;
    if(this.bossWaiting){this.silence();return;}
    if(this.clock()<(this.nightBridgeUntil||0))return;
    const time = this.audioTime();
    this.mixNative(time);
    if (this.fade && time >= this.fade.startedAt + this.fade.duration) this.fade = null;
    if (this.tracks.get(this.target).failed && this.scene === 'night' && !this.lockedTarget) {
      const alternate = this.target === 'calm' ? 'intense' : 'calm';
      if (!this.tracks.get(alternate).failed) this.target = alternate;
    }
    for (const track of this.tracks.values()) if (this.wanted(track)) this.play(track);
    const incoming = this.tracks.get(this.target);
    // Keep the outgoing music until the incoming stream can actually play.
    if (!incoming.media.paused && !incoming.pending && !incoming.media.seeking && incoming.media.readyState >= 3
      && !incoming.failed && this.mixTarget !== this.target) {
      this.startFade();
    }
    for (const track of this.tracks.values()) if (!this.wanted(track) && !track.pending) this.retire(track);
  }
  status() {
    return {backend: this.native ? 'media' : 'web-audio', enabled: this.enabled, visible: this.visible, active: this.active, scene: this.scene, target: this.target, locked: bossTrack(this.scene)||!!this.lockedTarget,
      intensity: this.intensity.value, rawIntensity: this.intensity.raw, intense: this.intensity.intense,
      tracks: [...this.tracks.values()].map(t => ({id: t.id, playing: !t.media.paused, gain: this.level(t),
        time: t.media.currentTime, ready: t.media.readyState, loop: t.media.loop, failed: t.failed, blocked: t.blocked}))};
  }
  dispose() {
    this.disposed = true; this.silence();
    for (const track of this.tracks.values()) {
      track.media.removeAttribute('src'); track.media.load(); track.source?.disconnect(); track.gain?.disconnect();
    }
    this.master?.disconnect();
  }
}
