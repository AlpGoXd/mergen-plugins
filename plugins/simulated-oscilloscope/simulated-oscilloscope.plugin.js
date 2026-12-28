// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
/*
 * Mergen Scope plugin: synthetic data, not real measurements. Install it in App settings > Plugins.
 */
(function() {
  "use strict";
  const MAX_PLUGIN_TRACE_POINTS = 1e6;
  const MAX_PLUGIN_TRACES = 64;
  const LIVE_READING_MS = 300;
  const UPDATE_MS = 100;
  function wait(ms, signal) {
    return new Promise((resolve, reject) => {
      const stop = () => {
        clearTimeout(timer);
        reject(new Error("Reading aborted."));
      };
      const timer = setTimeout(() => {
        signal.removeEventListener("abort", stop);
        resolve();
      }, ms);
      if (signal.aborted) stop();
      else signal.addEventListener("abort", stop, { once: true });
    });
  }
  async function measureOverTime(ctx, signal, options) {
    const { points, durationMs, endX, progressText, acquire, reading } = options;
    if (durationMs < LIVE_READING_MS) {
      if (durationMs > 0) await wait(durationMs, signal);
      acquire(0, points);
      return reading(points);
    }
    const startedAt = Date.now();
    let measured = 0;
    while (measured < points) {
      await wait(UPDATE_MS, signal);
      const due = Math.max(measured, Math.min(points, Math.ceil(points * (Date.now() - startedAt) / durationMs)));
      acquire(measured, due);
      measured = due;
      if (measured >= 2 && measured < points) {
        ctx.setProgress(measured / points, progressText);
        ctx.setPartialReading(reading(measured), endX);
      }
    }
    return reading(points);
  }
  const NAME = "Simulated oscilloscope";
  const SIGNAL_HZ = 1e3;
  const PANEL = {
    acquisition: { kind: "section", title: "Acquisition" },
    channels: { kind: "number", title: "Channels", help: `Channels in each capture. They share ${MAX_PLUGIN_TRACE_POINTS.toLocaleString("en-US")} points, so more channels allow a shorter record.`, defaultValue: 2, min: 1, max: MAX_PLUGIN_TRACES, integer: true },
    sampleRate: { kind: "frequency", title: "Sample rate", help: "Samples per second.", defaultValue: 1e6, min: 1e4, max: 1e9 },
    recordLength: { kind: "number", title: "Record length", help: "Samples per channel in one reading. Capture time is record length divided by sample rate.", defaultValue: 2048, min: 2, max: MAX_PLUGIN_TRACE_POINTS, integer: true },
    triggerSection: { kind: "section", title: "Trigger" },
    mode: { kind: "choice", title: "Trigger mode", help: "Auto captures even without a trigger. Normal waits for one and keeps the last capture.", defaultValue: "Auto", options: ["Auto", "Normal"] },
    trigger: { kind: "number", title: "Trigger position", help: "Where time zero sits in the capture: 0 % is the left edge, 50 % the middle, 100 % the right edge.", unit: "%", defaultValue: 50, min: 0, max: 100, marker: "trigger-position" },
    level: { kind: "number", title: "Trigger level", help: "Channel 1 voltage at time zero. Outside the signal nothing triggers.", unit: "V", defaultValue: 0, min: -10, max: 10, marker: "trigger-level" },
    edge: { kind: "choice", title: "Trigger edge", help: "Direction in which channel 1 crosses the level at time zero.", defaultValue: "Rising", options: ["Rising", "Falling"] },
    signalSection: { kind: "section", title: "Signal" },
    waveform: { kind: "choice", title: "Waveform", help: "Shape of the simulated signal.", defaultValue: "Sine", options: ["Sine", "Square", "PRBS"] },
    amplitude: { kind: "number", title: "Amplitude", help: "Peak level of the signal.", unit: "V", defaultValue: 1, min: 0, max: 10 },
    noise: { kind: "number", title: "Noise", help: "Level of the random noise added to the signal.", unit: "V", defaultValue: 0.01, min: 0, max: 1, step: 0.01 },
    triggered: { kind: "readout", title: "Trigger", help: "Whether the last capture found the trigger." }
  };
  function prbs7(start) {
    let state = start;
    return Array.from({ length: 127 }, () => {
      state = (state << 1 | (state >> 6 ^ state >> 5) & 1) & 127;
      return state & 1 ? 1 : -1;
    });
  }
  function channelCount(settings) {
    return Number(settings["channels"] ?? PANEL.channels.defaultValue);
  }
  function check(settings) {
    const recordLength = Number(settings["recordLength"]);
    const sampleRate = Number(settings["sampleRate"]);
    const channels = channelCount(settings);
    if (!Number.isInteger(channels) || channels < 1 || channels > MAX_PLUGIN_TRACES) {
      return `Enter between 1 and ${MAX_PLUGIN_TRACES} channels.`;
    }
    const longest = Math.floor(MAX_PLUGIN_TRACE_POINTS / channels);
    if (!Number.isInteger(recordLength) || recordLength < 2 || recordLength > longest) {
      return `Enter between 2 and ${longest.toLocaleString("en-US")} points per channel${channels > 1 ? ` with ${channels} channels` : ""}.`;
    }
    if (!Number.isFinite(sampleRate) || sampleRate < PANEL.sampleRate.min || sampleRate > PANEL.sampleRate.max) {
      return "Sample rate must be between 10 kHz and 1 GHz.";
    }
    return null;
  }
  function createSimulatedOscilloscopeDevice(seed = 1) {
    return {
      id: "simulated-oscilloscope",
      name: NAME,
      note: "Synthetic data, no hardware",
      transport: { kind: "none" },
      panel: PANEL,
      // The longest capture is 100 s: 1,000,000 samples of one channel at 10 kHz.
      readTimeoutMs: 12e4,
      async connect(ctx) {
        let noiseState = seed >>> 0;
        ctx.log(`Connected to ${NAME}.`);
        return {
          identify: async () => ({ model: NAME, firmware: "1.0" }),
          check,
          async read(settings, { signal }) {
            ctx.signal.throwIfAborted();
            const error = check(settings);
            if (error) throw new Error(error);
            const channelTotal = channelCount(settings);
            const recordLength = Number(settings["recordLength"]);
            const sampleRate = Number(settings["sampleRate"]);
            const waveform = String(settings["waveform"]);
            const amplitude = Number(settings["amplitude"]);
            const noise = Number(settings["noise"]);
            const trigger = Number(settings["trigger"] ?? PANEL.trigger.defaultValue);
            const level = Number(settings["level"] ?? PANEL.level.defaultValue);
            const falling = settings["edge"] === "Falling";
            if (!PANEL.waveform.options.includes(waveform) || !Number.isFinite(amplitude) || !Number.isFinite(noise) || !Number.isFinite(level) || !(trigger >= 0 && trigger <= 100)) {
              throw new Error("Invalid waveform, amplitude, noise, trigger position or trigger level.");
            }
            const step = 1 / sampleRate;
            const triggerAt = Math.min(recordLength - 1, Math.round(recordLength * trigger / 100));
            const start = triggerAt === 0 ? 0 : -triggerAt * step;
            const phaseStep = 2 * Math.PI * SIGNAL_HZ / sampleRate;
            const samplesPerBit = Math.max(2, Math.round(sampleRate / (8 * SIGNAL_HZ)));
            const nextRandom = () => {
              noiseState = Math.imul(noiseState, 1664525) + 1013904223 >>> 0;
              return noiseState / 2 ** 32;
            };
            const triggered = Math.abs(level) < amplitude;
            const waits = !triggered && settings["mode"] === "Normal";
            ctx.setReadouts?.({ triggered: triggered ? "Found" : waits ? "Waiting" : "Not found (Auto)" });
            if (waits) {
              await wait(200, signal);
              return { kind: "skipped", reason: "No trigger" };
            }
            const rising = waveform === "Sine" ? Math.asin(triggered ? level / amplitude : 0) : 0;
            const phaseAtZero = !triggered ? 2 * Math.PI * nextRandom() : falling ? Math.PI - rising + 1e-9 : rising;
            const channels = Array.from({ length: channelTotal }, (_, index) => ({
              y: new Float32Array(recordLength),
              // Quarter turns up to four channels, then evenly spread so no two lie on each other.
              phase: phaseAtZero + index * 2 * Math.PI / Math.max(4, channelTotal),
              // A different pattern for each channel.
              bits: prbs7(seed + index + 1 & 127 || 1)
            }));
            const triggerBits = channels[0]?.bits ?? [];
            const bitAtZero = triggered ? triggerBits.findIndex((bit, i) => bit === (falling ? -1 : 1) && triggerBits.at(i - 1) === -bit) : Math.floor(127 * nextRandom());
            const acquire = (from, to) => {
              for (const channel of channels) {
                for (let i = from; i < to; i += 1) {
                  let wave;
                  if (waveform === "PRBS") {
                    wave = channel.bits.at((bitAtZero + Math.floor((i - triggerAt) / samplesPerBit)) % 127) ?? 1;
                  } else {
                    const sine = Math.sin(channel.phase + (i - triggerAt) * phaseStep);
                    wave = waveform === "Square" ? sine >= 0 ? 1 : -1 : sine;
                  }
                  channel.y[i] = amplitude * wave + noise * (2 * nextRandom() - 1);
                }
              }
            };
            const reading = (length) => ({
              kind: "traces",
              name: NAME,
              traces: channels.map((channel, index) => ({
                id: `ch${index + 1}`,
                name: `Channel ${index + 1}`,
                domain: "time",
                x: { start, step },
                y: channel.y.subarray(0, length),
                yUnit: "V"
              })),
              meta: { "Sample rate": `${sampleRate} Hz`, Waveform: waveform }
            });
            return measureOverTime(ctx, signal, {
              points: recordLength,
              durationMs: 1e3 * recordLength / sampleRate,
              endX: start + (recordLength - 1) * step,
              progressText: "Capturing",
              acquire,
              reading
            });
          },
          close: async () => ctx.log(`Disconnected ${NAME}.`)
        };
      }
    };
  }
  const simulatedOscilloscopePlugin = {
    id: "builtin-simulated-oscilloscope",
    name: NAME,
    version: "1.0.1",
    apiVersion: 1,
    author: "Alp Gokalp",
    description: "Synthetic waveforms on 1 to 64 channels for demos and testing.",
    contributes: { devices: [createSimulatedOscilloscopeDevice()] }
  };
  definePlugin({ ...simulatedOscilloscopePlugin, id: "simulated-oscilloscope", minAppVersion: "0.8.0" });
})();
// mergen-certificate: 1 iiL+QyP6ue/a4YqSjqbCoWF1EwO4oJ66O9O8JNXE0Sw= LXuUIxPZuoa3MgYgRnflv/RP5lDAos9qp3SdYaGEhECFc5ql8A7GV8M6Z5DS11quQo4PN/hza/+BVEeXhKFkDA==
// mergen-signature: lwPr9cW6fep+i3gOjEvNJRrKuwCM+HR4/9FbWZaOdVY4akRHn3uD2u5rGRkEaCw6+fi2AJkEk+hov+DFfoqqBQ==
