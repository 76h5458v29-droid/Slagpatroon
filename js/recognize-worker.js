// Web Worker: draait de herkenning buiten de hoofdthread, zodat het scherm blijft
// reageren bij een lang nummer.
import { recognizeTake } from './recognize.js?v=dev';

self.onmessage = e => {
  try {
    self.postMessage({ ok: true, result: recognizeTake(e.data.take, e.data.song) });
  } catch (err) {
    self.postMessage({ ok: false, error: String(err && err.message || err) });
  }
};
