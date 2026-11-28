export const SPECTRUM_BARS = 20;

const FFT_SIZE = 2048;

const MIN_DB = -72;

const MAX_DB = -6;

/** Reuses FFT scratch space; each result is the current window's real dB level. */
export class AudioSpectrum {
  private readonly real = new Float64Array(FFT_SIZE);
  private readonly imaginary = new Float64Array(FFT_SIZE);
  private readonly levels = new Float32Array(SPECTRUM_BARS);

  read(samples: Float32Array, sampleRate: number, seconds: number, volume = 1): Float32Array {
    const start = Math.floor(seconds * sampleRate);

    for (let index = 0; index < FFT_SIZE; index++) {
      const sample = samples[start + index] ?? 0;
      const window = 0.5 * (1 - Math.cos((2 * Math.PI * index) / (FFT_SIZE - 1)));
      this.real[index] = sample * window * volume;
      this.imaginary[index] = 0;
    }

    for (let index = 1, reversed = 0; index < FFT_SIZE; index++) {
      let bit = FFT_SIZE >> 1;

      while (reversed & bit) { reversed ^= bit; bit >>= 1; }

      reversed ^= bit;

      if (index < reversed) {
        const value = this.real[index];
        this.real[index] = this.real[reversed];
        this.real[reversed] = value;
      }
    }

    for (let length = 2; length <= FFT_SIZE; length <<= 1) {
      const angle = (-2 * Math.PI) / length;
      const stepReal = Math.cos(angle);
      const stepImaginary = Math.sin(angle);

      for (let startIndex = 0; startIndex < FFT_SIZE; startIndex += length) {
        let weightReal = 1;
        let weightImaginary = 0;

        for (let offset = 0; offset < length / 2; offset++) {
          const first = startIndex + offset;
          const second = first + length / 2;
          const productReal = this.real[second] * weightReal - this.imaginary[second] * weightImaginary;
          const productImaginary = this.real[second] * weightImaginary + this.imaginary[second] * weightReal;
          this.real[second] = this.real[first] - productReal;
          this.imaginary[second] = this.imaginary[first] - productImaginary;
          this.real[first] += productReal;
          this.imaginary[first] += productImaginary;
          const nextWeight = weightReal * stepReal - weightImaginary * stepImaginary;
          weightImaginary = weightReal * stepImaginary + weightImaginary * stepReal;
          weightReal = nextWeight;
        }
      }
    }

    const maxFrequency = Math.min(16000, sampleRate / 2);
    const minFrequency = Math.min(40, maxFrequency);
    const ratio = maxFrequency / minFrequency;

    for (let bar = 0; bar < SPECTRUM_BARS; bar++) {
      const lower = Math.max(1, Math.floor((minFrequency * ratio ** (bar / SPECTRUM_BARS) * FFT_SIZE) / sampleRate));
      const upper = Math.min(FFT_SIZE / 2, Math.max(lower + 1, Math.ceil((minFrequency * ratio ** ((bar + 1) / SPECTRUM_BARS) * FFT_SIZE) / sampleRate)));
      let amplitude = 0;

      for (let bin = lower; bin < upper; bin++) amplitude = Math.max(amplitude, (4 * Math.hypot(this.real[bin], this.imaginary[bin])) / FFT_SIZE);
      const decibels = amplitude > 0 ? 20 * Math.log10(amplitude) : MIN_DB;
      this.levels[bar] = Math.min(1, Math.max(0, (decibels - MIN_DB) / (MAX_DB - MIN_DB)));
    }

    return this.levels;
  }
}
