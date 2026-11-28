import { describe, expect, it } from "vitest";
import { AudioSpectrum, SPECTRUM_BARS } from "./spectrum";

const SAMPLE_RATE = 48000;

function tone(frequency: number, amplitude: number) {
  return Float32Array.from({ length: 48000 }, (_, index) => amplitude * Math.sin((2 * Math.PI * frequency * index) / SAMPLE_RATE));
}

describe("audio spectrum", () => {
  it("reports silence as zero without inventing bars", () => {
    const levels = new AudioSpectrum().read(new Float32Array(2048), SAMPLE_RATE, 0);
    expect(levels).toHaveLength(SPECTRUM_BARS);
    expect(Array.from(levels).every((level) => level === 0)).toBe(true);
  });

  it("moves the strongest band when the sound frequency changes", () => {
    const reader = new AudioSpectrum();
    const low = Array.from(reader.read(tone(250, 0.2), SAMPLE_RATE, 0));
    const high = Array.from(reader.read(tone(4000, 0.2), SAMPLE_RATE, 0));
    expect(high.indexOf(Math.max(...high))).toBeGreaterThan(low.indexOf(Math.max(...low)));
  });

  it("responds to actual amplitude, volume, mute and a seek into silence", () => {
    const reader = new AudioSpectrum();
    const loud = Math.max(...reader.read(tone(1000, 0.2), SAMPLE_RATE, 0));
    const quiet = Math.max(...reader.read(tone(1000, 0.02), SAMPLE_RATE, 0));
    expect(loud - quiet).toBeCloseTo(20 / 66, 2);
    expect(Math.max(...reader.read(tone(1000, 0.2), SAMPLE_RATE, 0, 0.1))).toBeCloseTo(quiet, 2);
    expect(Math.max(...reader.read(tone(1000, 0.2), SAMPLE_RATE, 0, 0))).toBe(0);
    expect(Math.max(...reader.read(tone(1000, 0.2), SAMPLE_RATE, 2))).toBe(0);
  });
});
