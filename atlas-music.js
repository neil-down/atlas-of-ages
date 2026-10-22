/* Atlas of Ages — era music. window.atlasMusic
 *
 * Eight generative WebAudio pads, one per era, so the world has a sound that
 * changes the way the backdrop does. Zero audio files: the app shell stays
 * offline-safe and precacheable, and there is nothing to download.
 *
 * Follows the mute/volume model already in the game (M key, settings slider):
 * it reads SFX.muted and SFX.vol, starts on the first user gesture for
 * autoplay policy, and never throws — smoke asserts a zero-error console.
 */
(function () {
  'use strict';

  // One pad per era (0-7), matched to atlas-fx.js ERAS mood:
  // a chord (Hz), a lowpass cutoff that sets brightness, and an LFO rate.
  var TRACKS = {
    0: { name: 'Eden',        chord: [261.63, 329.63, 392.0, 523.25, 659.25], cutoff: 1150, lfo: 0.05, wave: 'sine' },
    1: { name: 'Exodus',      chord: [146.83, 174.61, 220.0, 349.23],         cutoff: 520,  lfo: 0.07, wave: 'triangle' },
    2: { name: 'Galilee',     chord: [196.0, 293.66, 392.0, 587.33],          cutoff: 950,  lfo: 0.06, wave: 'sine' },
    3: { name: 'Wilderness',  chord: [110.0, 164.81, 220.0, 329.63],          cutoff: 640,  lfo: 0.045, wave: 'triangle' },
    4: { name: 'Exile',       chord: [174.61, 207.65, 261.63, 349.23],        cutoff: 560,  lfo: 0.05, wave: 'sine' },
    5: { name: 'Church',      chord: [130.81, 196.0, 246.94, 392.0, 523.25],  cutoff: 820,  lfo: 0.055, wave: 'triangle' },
    6: { name: 'Reformation', chord: [98.0, 146.83, 196.0, 233.08],           cutoff: 700,  lfo: 0.08, wave: 'sawtooth' },
    7: { name: 'New Dawn',    chord: [261.63, 329.63, 392.0, 587.33, 784.0],  cutoff: 1400, lfo: 0.04, wave: 'sine' }
  };

  var A = {
    ctx: null, master: null, eraGain: null, nodes: [],
    era: 0, started: false, on: true, failed: false,
    name: function () { return (TRACKS[this.era] || TRACKS[0]).name; },
    isOn: function () { return this.on; },
    trackName: function () { return this.name(); },

    _ensure: function () {
      if (this.failed) return false;
      if (this.ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { this.failed = true; return false; }
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.failed = true; return false; }
      return true;
    },

    _muted: function () {
      try { return !!(window.AtlasSFX && window.AtlasSFX.muted); } catch (e) { return false; }
    },

    _syncVolume: function () {
      if (!this.ctx || !this.master) return;
      // game.js keeps SFX inside its IIFE, so it exposes it as AtlasSFX.
      var sfx = window.AtlasSFX || {};
      var vol = (sfx.vol == null) ? 0.8 : sfx.vol;
      var target = (this.on && !this._muted()) ? vol * 0.42 : 0;
      try { this.master.gain.linearRampToValueAtTime(target, this.ctx.currentTime + 0.4); }
      catch (e) { try { this.master.gain.value = target; } catch (e2) {} }
    },

    _stop: function () {
      for (var i = 0; i < this.nodes.length; i++) {
        try { this.nodes[i].stop && this.nodes[i].stop(); } catch (e) {}
        try { this.nodes[i].disconnect(); } catch (e) {}
      }
      this.nodes = [];
      this.eraGain = null;
    },

    _play: function () {
      if (!this._ensure()) return;
      if (this.failed || !this.ctx) return;
      this._stop();
      var t = TRACKS[this.era] || TRACKS[0];
      try {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
        var filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = t.cutoff;
        filter.Q.value = 0.4;
        var g = this.ctx.createGain();
        g.gain.value = 0.0001;
        filter.connect(g); g.connect(this.master);
        try { g.gain.linearRampToValueAtTime(0.16, this.ctx.currentTime + 2.5); } catch (e) { g.gain.value = 0.16; }
        this.eraGain = g;
        this.nodes.push(g, filter);

        for (var i = 0; i < t.chord.length; i++) {
          var o = this.ctx.createOscillator();
          o.type = (i < 2) ? t.wave : 'sine';
          o.frequency.value = t.chord[i];
          o.detune.value = (i - t.chord.length / 2) * 4;
          var og = this.ctx.createGain();
          og.gain.value = 0.025 + (i === 0 ? 0.015 : 0);
          o.connect(og); og.connect(filter);
          try { o.start(); } catch (e) {}
          this.nodes.push(o, og);

          // slow amplitude LFO per voice so the pad breathes
          var lfo = this.ctx.createOscillator();
          lfo.type = 'sine';
          lfo.frequency.value = t.lfo + i * 0.011;
          var lg = this.ctx.createGain();
          lg.gain.value = 0.005;
          lfo.connect(lg); lg.connect(og.gain);
          try { lfo.start(); } catch (e) {}
          this.nodes.push(lfo, lg);
        }
        this._syncVolume();
      } catch (e) { this.failed = true; }
    },

    start: function () {
      if (this.started && this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {}); return; }
      this.started = true;
      // Don't build nodes while muted; refresh() builds them on unmute.
      if (this.on && !this._muted()) this._play();
    },

    setEra: function (n) {
      n = Math.max(0, Math.min(7, Number(n) || 0));
      if (n === this.era) return n;
      this.era = n;
      if (this.started && this.on) this._play();
      return n;
    },

    setEnabled: function (on) {
      this.on = !!on;
      if (this.on && this.started && !this._muted() && !this._hasSound()) this._play();
      this._syncVolume();
      return this.on;
    },

    toggle: function () { return this.setEnabled(!this.on); },

    _hasSound: function () { return this.nodes.length > 0; },

    // volume slider / mute changes. If we were muted before the first sound
    // (no nodes yet), unmuting must actually start the pad, not just raise
    // the gain on silence.
    refresh: function () {
      if (this.on && this.started && !this._muted() && !this._hasSound()) { this._play(); return; }
      this._syncVolume();
    }
  };

  window.atlasMusic = A;

  // Autoplay policy: arm on the first gesture, same as SFX.
  function arm() {
    // on stays true — mute is AtlasSFX's job; this only handles autoplay start.
    try { A.start(); } catch (e) {}
  }
  window.addEventListener('pointerdown', arm, { once: true });
  window.addEventListener('keydown', arm, { once: true });
})();