// AudioWorklet: geeft de microfoon door aan de hoofdthread in blokken van 2048
// samples, met het framenummer (currentFrame) van het eerste sample. Dat
// framenummer is dezelfde klok als AudioContext.currentTime, dus elke sample heeft
// een exacte tijd ten opzichte van de klik.
class Recorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buf = new Float32Array(2048);
    this.n = 0;
    this.start = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        if (this.n === 0) this.start = currentFrame + i;
        this.buf[this.n++] = ch[i];
        if (this.n === this.buf.length) {
          this.port.postMessage({ start: this.start, data: this.buf }, [this.buf.buffer]);
          this.buf = new Float32Array(2048);
          this.n = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('slagpatroon-recorder', Recorder);
