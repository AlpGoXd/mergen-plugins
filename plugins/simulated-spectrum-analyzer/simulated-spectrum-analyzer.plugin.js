// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Alp Gokalp
/*
 * Mergen Scope plugin: synthetic data, not real measurements. Install it in App settings > Plugins.
 */
(function() {
  "use strict";
  const MAX_PLUGIN_TRACE_POINTS = 1e6;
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
  const NAME = "Simulated spectrum analyzer";
  const CARRIER_HZ = 75e6;
  const PANEL = {
    start: { kind: "frequency", title: "Start", help: "First frequency of the sweep.", defaultValue: 5e7, min: 0, max: 6e9 },
    stop: { kind: "frequency", title: "Stop", help: "Last frequency of the sweep.", defaultValue: 25e7, min: 0, max: 6e9 },
    points: { kind: "number", title: "Points", help: "Measured frequencies per sweep.", defaultValue: 1001, min: 2, max: MAX_PLUGIN_TRACE_POINTS, integer: true },
    reference: { kind: "number", title: "Reference level", help: "Highest level the analyzer shows. Stronger signals are cut off here.", unit: "dBm", defaultValue: 0, min: -130, max: 30 },
    rbw: { kind: "choice", title: "RBW", help: "Resolution bandwidth. Narrower separates close signals and lowers the noise.", defaultValue: "100 kHz", options: ["1 kHz", "10 kHz", "100 kHz", "1 MHz"] },
    sweepTime: { kind: "number", title: "Sweep time", help: "Time for one sweep. Slow sweeps are drawn while they are measured.", unit: "s", defaultValue: 0.1, min: 0.1, max: 60 }
  };
  function check(settings) {
    const start = Number(settings["start"]);
    const stop = Number(settings["stop"]);
    const points = Number(settings["points"]);
    if (!Number.isFinite(start) || !Number.isFinite(stop) || start < 0 || stop > PANEL.stop.max || stop <= start) {
      return "Stop frequency must be greater than start frequency and within the tuning range.";
    }
    if (!Number.isInteger(points) || points < 2 || points > MAX_PLUGIN_TRACE_POINTS) {
      return "Enter between 2 and 1,000,000 points.";
    }
    if ((stop - start) / (points - 1) < stop * Number.EPSILON) {
      return "Widen the frequency span or use fewer points.";
    }
    return null;
  }
  function createSimulatedSpectrumAnalyzerDevice(seed = 1) {
    return {
      id: "simulated-spectrum-analyzer",
      name: NAME,
      note: "Synthetic data, no hardware",
      transport: { kind: "none" },
      panel: PANEL,
      readTimeoutMs: 9e4,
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
            const start = Number(settings["start"]);
            const stop = Number(settings["stop"]);
            const points = Number(settings["points"]);
            const reference = Number(settings["reference"]);
            const sweepTime = Number(settings["sweepTime"] ?? PANEL.sweepTime.defaultValue);
            let rbwChoice = String(settings["rbw"]);
            if (!Number.isFinite(reference) || !PANEL.rbw.options.includes(rbwChoice)) throw new Error("Invalid reference level or RBW.");
            if (!(sweepTime >= 0 && sweepTime <= PANEL.sweepTime.max)) throw new Error("Invalid sweep time.");
            const bandwidth = (choice) => Number.parseInt(choice, 10) * (choice.endsWith("MHz") ? 1e6 : 1e3);
            const span = stop - start;
            if (bandwidth(rbwChoice) > span) {
              rbwChoice = [...PANEL.rbw.options].reverse().find((choice) => bandwidth(choice) <= span) ?? "1 kHz";
              if (rbwChoice !== settings["rbw"]) ctx.setSettings({ rbw: rbwChoice });
            }
            const rbw = bandwidth(rbwChoice);
            const step = (stop - start) / (points - 1);
            const floor = -165 + 10 * Math.log10(rbw);
            const width = Math.max(rbw, step);
            const y = new Float32Array(points);
            return measureOverTime(ctx, signal, {
              points,
              durationMs: 1e3 * sweepTime,
              endX: start + (points - 1) * step,
              progressText: "Sweeping",
              acquire: (from, to) => {
                for (let i = from; i < to; i += 1) {
                  const frequency = start + i * step;
                  noiseState = Math.imul(noiseState, 1664525) + 1013904223 >>> 0;
                  const noise = floor + 6 * (noiseState / 2 ** 32 - 0.5);
                  const carrier = -22 - 12 * ((frequency - CARRIER_HZ) / width) ** 2;
                  const second = -49 - 12 * ((frequency - 2 * CARRIER_HZ) / width) ** 2;
                  const third = -62 - 12 * ((frequency - 3 * CARRIER_HZ) / width) ** 2;
                  y[i] = Math.min(reference, Math.max(noise, carrier, second, third));
                }
              },
              reading: (count) => ({
                kind: "traces",
                name: NAME,
                traces: [{ id: "spectrum", name: "Spectrum", domain: "frequency", x: { start, step }, y: y.subarray(0, count), yUnit: "dBm" }],
                meta: { "Resolution bandwidth": rbwChoice, "Reference level": `${reference} dBm` }
              })
            });
          },
          close: async () => ctx.log(`Disconnected ${NAME}.`)
        };
      }
    };
  }
  const simulatedSpectrumAnalyzerPlugin = {
    id: "builtin-simulated-spectrum-analyzer",
    name: NAME,
    version: "1.0.1",
    apiVersion: 1,
    author: "Alp Gokalp",
    description: "Synthetic carrier, harmonics and noise for demos and testing.",
    contributes: { devices: [createSimulatedSpectrumAnalyzerDevice()] }
  };
  definePlugin({ ...simulatedSpectrumAnalyzerPlugin, id: "simulated-spectrum-analyzer", minAppVersion: "0.8.0" });
})();
// mergen-certificate: 1 iiL+QyP6ue/a4YqSjqbCoWF1EwO4oJ66O9O8JNXE0Sw= LXuUIxPZuoa3MgYgRnflv/RP5lDAos9qp3SdYaGEhECFc5ql8A7GV8M6Z5DS11quQo4PN/hza/+BVEeXhKFkDA==
// mergen-signature: wf5dGGYpUmOrbNT5OYgX2fYvkcaEsfTnXIHQJVnN76jNDxoHY1j8sJzlT1YoXDkyUo/cUxjUQp50w337UixiDA==
