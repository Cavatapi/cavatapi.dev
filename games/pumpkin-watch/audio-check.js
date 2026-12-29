const $ = id => document.getElementById(id);
const player = $('player'), started = performance.now(), events = [];
let context, voice, blobUrl, run = 0, test = 'none';
const seconds = value => Number.isFinite(value) ? Number(value.toFixed(3)) : String(value);
const errorText = error => `${error?.name || 'Error'}: ${error?.message || error}`;
function report() {
  $('report').value = JSON.stringify({
    version: 'audio-check-1', browser: navigator.userAgent, test,
    context: context ? {state: context.state, sampleRate: context.sampleRate, time: seconds(context.currentTime)} : null,
    player: {paused: player.paused, time: seconds(player.currentTime), duration: seconds(player.duration),
      ready: player.readyState, network: player.networkState, muted: player.muted, volume: player.volume,
      error: player.error ? {code: player.error.code, message: player.error.message} : null},
    events,
  }, null, 2);
}
function log(event, detail = '') {
  events.push({at: seconds((performance.now() - started) / 1000), test, event, detail});
  if (events.length > 60) events.shift();
  report();
}
function stop() {
  run++; player.pause();
  if (voice) { try { voice.stop(); } catch {} voice.disconnect(); voice = null; }
}
function begin(name) {
  stop(); test = name;
  player.removeAttribute('src'); player.load();
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  log('start'); $('result').textContent = `Starting ${name}…`;
  return run;
}
function audioContext() {
  context ||= new (window.AudioContext || window.webkitAudioContext)();
  const audio = context;
  audio.onstatechange = () => log('context-state', audio.state);
  // Request permission in the button handler before fetching/decoding anything.
  const resuming = audio.resume();
  log('context-resume-request', audio.state);
  return resuming.then(() => log('context-resumed', audio.state));
}
async function fetchAudio(path) {
  const response = await fetch(path, {cache: 'reload'});
  log('response', {path, status: response.status, type: response.headers.get('content-type'),
    length: response.headers.get('content-length'), range: response.headers.get('content-range')});
  if (!response.ok) throw new Error(`Audio request returned HTTP ${response.status}`);
  const bytes = await response.arrayBuffer();
  log('downloaded', {bytes: bytes.byteLength, header: [...new Uint8Array(bytes, 0, Math.min(12, bytes.byteLength))]});
  return bytes;
}
async function attempt(action) {
  try { await action(); }
  catch (error) { log('failure', errorText(error)); $('result').textContent = errorText(error); }
  finally { report(); }
}
$('tone').onclick = () => attempt(async () => {
  const current = begin('test tone'); await audioContext();
  if (current !== run) return;
  const gain = context.createGain(); gain.gain.value = .15; gain.connect(context.destination);
  const oscillator = context.createOscillator(); oscillator.frequency.value = 440;
  oscillator.connect(gain); voice = oscillator;
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); if (voice === oscillator) voice = null; log('tone-ended'); };
  oscillator.start(); oscillator.stop(context.currentTime + 1);
  log('tone-started'); $('result').textContent = 'A one-second tone was sent to the audio output. Could you hear it?';
});
$('effect').onclick = () => attempt(async () => {
  const current = begin('game sound'); await audioContext();
  if (current !== run) return;
  const audio = context, bytes = await fetchAudio('./sounds/night.wav');
  if (current !== run) return;
  const buffer = await audio.decodeAudioData(bytes);
  log('decoded', {duration: seconds(buffer.duration), sampleRate: buffer.sampleRate, channels: buffer.numberOfChannels});
  if (current !== run) return;
  const source = context.createBufferSource(); source.buffer = buffer; source.connect(context.destination); voice = source;
  source.onended = () => { source.disconnect(); if (voice === source) voice = null; log('effect-ended'); };
  source.start(); log('effect-started'); $('result').textContent = 'The game sound was sent to the audio output. Could you hear it?';
});
async function playMusic() {
  player.volume = .5; player.loop = false;
  await player.play(); log('play-resolved'); $('result').textContent = 'The browser reports that music is playing. Let it run for five seconds.';
}
$('stream').onclick = () => attempt(async () => {
  begin('streamed music'); player.src = './Music/Pumpkinwatch_Title.mp3'; await playMusic();
});
$('download').onclick = () => attempt(async () => {
  const current = begin('downloaded music');
  const bytes = await fetchAudio('./Music/Pumpkinwatch_Title.mp3');
  if (current !== run) return;
  blobUrl = URL.createObjectURL(new Blob([bytes], {type: 'audio/mpeg'})); player.src = blobUrl; await playMusic();
});
$('stop').onclick = () => { stop(); log('stopped'); $('result').textContent = 'Audio stopped.'; };
for (const event of ['loadedmetadata', 'canplay', 'playing', 'pause', 'waiting', 'stalled', 'seeking', 'seeked', 'ended', 'error']) {
  player.addEventListener(event, () => log(`media-${event}`, {time: seconds(player.currentTime), duration: seconds(player.duration),
    error: player.error ? {code: player.error.code, message: player.error.message} : null}));
}
$('copy').onclick = async () => {
  report();
  try { await navigator.clipboard.writeText($('report').value); $('result').textContent = 'Results copied. Paste them into our chat.'; }
  catch { $('report').focus(); $('report').select(); $('result').textContent = 'Select and copy the results below, then paste them into our chat.'; }
};
document.addEventListener('visibilitychange', () => log('visibility', document.visibilityState));
window.addEventListener('pagehide', () => { stop(); if (blobUrl) URL.revokeObjectURL(blobUrl); context?.close().catch(() => {}); context = null; });
setInterval(report, 500);
report();
