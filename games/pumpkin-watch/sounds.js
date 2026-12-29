// Approved round-four samples. The softer mix inside each WAV is intentional.
export const SOUND_IDS = Object.freeze(('corn cannon cannon-hit spores vine bramble flower lantern candle hammer ecto aggro grave throw burst sweep hurt down respawn plant plant-lost repair building-hit building-lost skeleton bat ghost boss danger seed magnet purchase upgrade denied deal magic click join ready night clear score candy over').split(' '));
const settings = Object.freeze({
  corn: [.16, 2], cannon: [.18, 2], 'cannon-hit': [.15, 2], spores: [.3, 2], vine: [.24, 2],
  bramble: [.18, 2], flower: [.25, 2], hammer: [.4, 2], seed: [.15, 2, .7], magnet: [.28, 1, .7],
  score: [2, 1], danger: [8, 1], click: [.06, 2], denied: [.3, 1]
});
const important = new Set(['hurt', 'down', 'respawn', 'building-lost', 'boss', 'danger', 'night', 'clear', 'score', 'candy', 'over']);

export class SoundEffects {
  constructor({fetchAudio = url => fetch(url), onError = () => {}, native = false,
    createMedia = () => new Audio(), clock = () => performance.now() / 1000} = {}) {
    this.fetchAudio = fetchAudio; this.onError = onError; this.enabled = false; this.visible = true; this.active = true;
    this.native = native; this.createMedia = createMedia; this.clock = clock; this.attached = false; this.nativeBlocked = false;
    this.buffers = new Map(); this.voices = new Set(); this.last = new Map(); this.played = {}; this.recent = [];
    this.loading = null; this.failed = new Set();
  }
  attach(context) {
    if (this.attached) return this.load();
    this.context = context; this.attached = true;
    if (this.native) return this.load();
    this.master = context.createGain(); this.master.gain.value = 0;
    // Leave headroom when many plants fire together, without normalizing quiet cues upward.
    this.limiter = context.createDynamicsCompressor();
    this.limiter.threshold.value = -12; this.limiter.knee.value = 6; this.limiter.ratio.value = 8;
    this.limiter.attack.value = .004; this.limiter.release.value = .16;
    this.master.connect(this.limiter); this.limiter.connect(context.destination);
    return this.load();
  }
  load() {
    if (!this.attached) return Promise.resolve();
    if (this.loading) return this.loading;
    const queue = SOUND_IDS.filter(id => !this.buffers.has(id) || this.failed.has(id));
    this.loading = Promise.all(Array.from({length: Math.min(6, queue.length)}, async () => {
      while (queue.length) {
        const id = queue.shift();
        try {
          const response = await this.fetchAudio(`./sounds/${id}.wav`);
          if (!response.ok) throw new Error('Sound request failed');
          const bytes = await response.arrayBuffer();
          const buffer = this.native ? {url: URL.createObjectURL(new Blob([bytes], {type: 'audio/wav'})), pool: []}
            : await this.context.decodeAudioData(bytes);
          if (this.native && this.buffers.has(id)) {
            for (const voice of [...this.voices]) if (voice.id === id) this.retire(voice);
            const old = this.buffers.get(id);
            for (const media of old.pool) { media.removeAttribute('src'); media.load(); }
            URL.revokeObjectURL(old.url);
          }
          this.buffers.set(id, buffer); this.failed.delete(id);
        } catch { this.failed.add(id); }
      }
    })).then(() => {
      if (this.failed.size) this.onError('Some sound effects could not load. Toggle Sound to retry.');
    }).finally(() => { this.loading = null; });
    return this.loading;
  }
  setEnabled(value) {
    this.enabled = !!value;
    if (this.master) this.master.gain.setValueAtTime(value ? .65 : 0, this.context.currentTime);
    if (!value) this.stop();
    else this.load();
  }
  setVisible(value) { this.visible = !!value; if (!value) this.stop(); }
  setPageActive(value) { this.active = !!value; if (!value) this.stop(); }
  unlock() {
    if (this.native) { this.nativeBlocked = false; return; }
    if (this.enabled && this.context && this.context.state !== 'running') this.context.resume().catch(() => {});
  }
  retire(voice) {
    if (!this.voices.delete(voice)) return;
    if (voice.media) { voice.media.onended = null; voice.media.onerror = null; voice.media.pause(); return; }
    voice.source.onended = null;
    try { voice.source.stop(); } catch {}
    voice.source.disconnect(); voice.gain.disconnect(); voice.pan?.disconnect();
  }
  stop() { for (const voice of [...this.voices]) this.retire(voice); this.last.clear(); }
  play(id, {gain = 1, pan = 0, priority = important.has(id) ? 2 : 0} = {}) {
    const context = this.context, buffer = this.buffers.get(id);
    if (!this.enabled || !this.visible || !this.active || !buffer || this.failed.has(id)
      || (this.native ? this.nativeBlocked : context.state !== 'running')) return false;
    const now = this.native ? this.clock() : context.currentTime, [gap, maxVoices, cueGain = 1] = settings[id] || [.12, 2];
    gain = Math.max(0, Math.min(1, gain)) * cueGain;
    if (now - (this.last.get(id) ?? -Infinity) < gap) return false;
    const active = [...this.voices];
    if (active.filter(v => v.id === id).length >= maxVoices) return false;
    if (priority === 0 && active.filter(v => v.priority === 0).length >= 6) return false;
    if (active.length >= 10) {
      const replace = active.find(v => v.priority < priority);
      if (!replace) return false;
      this.retire(replace);
    }
    if (this.native) return this.playNative(id, buffer, gain, priority, now);
    const source = context.createBufferSource(), volume = context.createGain();
    source.buffer = buffer; volume.gain.value = Math.max(0, Math.min(1, gain));
    const panner = context.createStereoPanner?.();
    source.connect(volume);
    if (panner) { panner.pan.value = Math.max(-.65, Math.min(.65, pan)); volume.connect(panner); panner.connect(this.master); }
    else volume.connect(this.master);
    const voice = {id, source, gain: volume, pan: panner, priority};
    source.onended = () => this.retire(voice); this.voices.add(voice); this.last.set(id, now);
    source.start(); this.record(id, now);
    return true;
  }
  playNative(id, sample, gain, priority, now) {
    let media = sample.pool.find(player => ![...this.voices].some(voice => voice.media === player));
    if (!media) {
      media = this.createMedia(); media.preload = 'auto'; media.src = sample.url; sample.pool.push(media);
    }
    const voice = {id, media, priority};
    const fail = error => {
      // A canceled play promise can settle after this player has been reused.
      if (!this.voices.has(voice)) return;
      this.retire(voice);
      if (error?.name === 'NotAllowedError') this.nativeBlocked = true;
      else if (error?.name !== 'AbortError') {
        this.failed.add(id); this.onError('Some sound effects could not play. Toggle Sound to retry.');
      }
    };
    media.onended = () => this.retire(voice); media.onerror = fail;
    this.voices.add(voice); this.last.set(id, now);
    try {
      media.currentTime = 0; media.volume = .65 * Math.max(0, Math.min(1, gain));
      Promise.resolve(media.play()).then(() => { if (this.voices.has(voice)) this.record(id, now); }, fail);
    } catch (error) { fail(error); return false; }
    return true;
  }
  record(id, now) {
    this.played[id] = (this.played[id] || 0) + 1;
    this.recent.push({id, at: now}); if (this.recent.length > 64) this.recent.shift();
  }
  status() {
    return {backend: this.native ? 'media' : 'web-audio', enabled: this.enabled, loaded: this.buffers.size, failed: [...this.failed], active: this.voices.size,
      played: {...this.played}, recent: this.recent.map(e => ({...e}))};
  }
}

// Gameplay emits numbered, short-lived events so a 10 Hz snapshot cannot miss
// short attacks/deaths, and repeated snapshots cannot play the same sound twice.
export class GameSounds {
  constructor(effects,{onNight=()=>effects.play('night',{priority:2})}={}) { this.effects = effects; this.onNight=onNight; this.reset(); }
  reset() { this.previous = null; this.sequence = 0; }
  receive(state, camera, myId, {baseline = false} = {}) {
    if (!state) { this.reset(); return; }
    const previous = this.previous;
    this.previous = state;
    if (baseline || !previous || previous.code !== state.code) {
      this.sequence = state.soundSequence || 0; return;
    }
    const play = id => this.effects.play(id, {priority: 2});
    if (state.phase === 'wave' && (previous.phase !== 'wave' || state.wave !== previous.wave || state.run !== previous.run)) this.onNight(state);
    if (state.phase === 'resolve' && previous.phase !== 'resolve' && !state.endReason && !state.retryPending) play('clear');
    if (state.phase === 'lost' && previous.phase !== 'lost') play('over');
    if (state.phase === 'dusk' && previous.phase === 'resolve' && state.lastCandy > 0) play('candy');
    if ((state.options || []).length && (!(previous.options || []).length || state.voteId !== previous.voteId)) play('deal');
    const players = new Map((previous.players || []).map(p => [p.id, p]));
    if (state.players?.find(p => p.id === myId)?.magicOptions?.length && !players.get(myId)?.magicOptions?.length) play('deal');
    if ((state.players || []).some(p => p.id !== myId && p.connected && !players.get(p.id)?.connected)) play('join');
    if ((state.players || []).some(p => p.ready && !players.get(p.id)?.ready)) play('ready');
    for (const event of state.sounds || []) {
      if (event.sequence <= this.sequence) continue;
      this.sequence = event.sequence;
      if (state.soundTime - event.at > .75) continue;
      if (event.x == null || event.player === myId) { play(event.cue); continue; }
      const halfW = (camera?.viewWidth || 1000) / 2, halfH = (camera?.viewHeight || 750) / 2;
      const dx = event.x - (camera?.x ?? 900), dy = event.y - (camera?.y ?? 700);
      if (Math.abs(dx) > halfW + 80 || Math.abs(dy) > halfH + 80) continue;
      const distance = Math.max(Math.abs(dx) / halfW, Math.abs(dy) / halfH);
      this.effects.play(event.cue, {gain: Math.max(.35, 1 - .4 * distance), pan: dx / halfW * .55});
    }
    this.sequence = Math.max(this.sequence, state.soundSequence || 0);
  }
  command(data) {
    let cue;
    if (['upgrade-plant', 'buy-upgrade', 'prestige-upgrade'].includes(data.type) || data.type === 'buy-item' && data.item === 'attack') cue = 'upgrade';
    else if (['buy-item', 'buy-cat', 'buy-plant', 'buy-pack', 'buy-plant-slot', 'buy-plant-capacity', 'buy-tarot-slot', 'reroll-shop'].includes(data.type)) cue = 'purchase';
    else if (['pick-magic', 'vote', 'equip-card'].includes(data.type) || data.type === 'set-deck' && data.category === 'magic') cue = 'magic';
    if (cue) this.effects.play(cue, {priority: 1});
  }
}
