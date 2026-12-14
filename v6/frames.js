/* The day time-lapse as frames, not as a video to seek.
   The MP4 is read once into memory and decoded frame by frame with WebCodecs, only the frames near the
   scroll position, straight into GPU textures. The page then shows the exact in-between of two
   neighbouring frames on every display frame, so the picture follows the scroll as smoothly as the
   scroll itself moves. A <video> that is seeked can only show whole frames, whenever a seek finishes.

   DayFrames(gl, url, { unit, slots, restore }) -> state
     state.ready     a first frame is on the GPU
     state.failed    no WebCodecs, or decoding or upload failed: use the fallback
     state.want(f)   call each display frame with the wanted position in frames (fractional)
     state.pair()    [textureA, textureB, mix, shownPosition] for the current position, or null
*/
window.DayFrames = (() => {
  'use strict';
  const US = 41667;   // a frame's tag in the decoder's timestamps (microseconds at 24 fps)

  function boxes(dv, a, b) {
    const out = [];
    for (let p = a; p + 8 <= b;) {
      let size = dv.getUint32(p), h = 8;
      const type = String.fromCharCode(dv.getUint8(p + 4), dv.getUint8(p + 5), dv.getUint8(p + 6), dv.getUint8(p + 7));
      if (size === 1) { size = Number(dv.getBigUint64(p + 8)); h = 16; } else if (size === 0) size = b - p;
      if (size < h) break;
      out.push({ type, body: p + h, end: p + size });
      p += size;
    }
    return out;
  }
  const kid = (dv, box, type) => box && boxes(dv, box.body, box.end).find((x) => x.type === type);
  const fourcc = (dv, p) => String.fromCharCode(dv.getUint8(p), dv.getUint8(p + 1), dv.getUint8(p + 2), dv.getUint8(p + 3));

  // the sample table of the first video track: where each frame's bytes are, and which are keyframes
  function demux(buf) {
    const dv = new DataView(buf);
    const moov = boxes(dv, 0, dv.byteLength).find((x) => x.type === 'moov');
    const trak = boxes(dv, moov.body, moov.end).filter((x) => x.type === 'trak')
      .find((t) => { const h = kid(dv, kid(dv, t, 'mdia'), 'hdlr'); return h && fourcc(dv, h.body + 8) === 'vide'; });
    const stbl = kid(dv, kid(dv, kid(dv, trak, 'mdia'), 'minf'), 'stbl');
    if (kid(dv, stbl, 'ctts')) throw new Error('reordered frames');   // B-frames: decode order is not display order
    const stsd = kid(dv, stbl, 'stsd');
    const entry = boxes(dv, stsd.body + 8, stsd.end)[0];
    if (!entry || !/^avc[13]$/.test(entry.type)) throw new Error('not H.264');
    const width = dv.getUint16(entry.body + 24), height = dv.getUint16(entry.body + 26);
    const avcC = boxes(dv, entry.body + 78, entry.end).find((x) => x.type === 'avcC');
    const desc = new Uint8Array(buf.slice(avcC.body, avcC.end));
    const codec = 'avc1.' + [desc[1], desc[2], desc[3]].map((x) => x.toString(16).padStart(2, '0')).join('');

    const stsz = kid(dv, stbl, 'stsz'), one = dv.getUint32(stsz.body + 4), n = dv.getUint32(stsz.body + 8);
    const size = new Array(n);
    for (let i = 0; i < n; i++) size[i] = one || dv.getUint32(stsz.body + 12 + 4 * i);
    const stco = kid(dv, stbl, 'stco'), co64 = kid(dv, stbl, 'co64'), co = stco || co64;
    const nc = dv.getUint32(co.body + 4), chunk = new Array(nc);
    for (let i = 0; i < nc; i++) chunk[i] = stco ? dv.getUint32(co.body + 8 + 4 * i) : Number(dv.getBigUint64(co.body + 8 + 8 * i));
    const stsc = kid(dv, stbl, 'stsc'), ne = dv.getUint32(stsc.body + 4);
    const off = new Array(n);
    for (let e = 0, s = 0; e < ne; e++) {
      const first = dv.getUint32(stsc.body + 8 + 12 * e), per = dv.getUint32(stsc.body + 12 + 12 * e);
      const next = e + 1 < ne ? dv.getUint32(stsc.body + 8 + 12 * (e + 1)) : nc + 1;
      for (let c = first; c < next; c++) { let o = chunk[c - 1]; for (let k = 0; k < per && s < n; k++) { off[s] = o; o += size[s]; s++; } }
    }
    const key = new Array(n).fill(false), stss = kid(dv, stbl, 'stss');
    if (stss) { const m = dv.getUint32(stss.body + 4); for (let i = 0; i < m; i++) key[dv.getUint32(stss.body + 8 + 4 * i) - 1] = true; } else key.fill(true);
    const keyOf = new Array(n);
    for (let i = 0, k = 0; i < n; i++) { if (key[i]) k = i; keyOf[i] = k; }
    return { codec, desc, width, height, n, off, size, key, keyOf };
  }

  return function DayFrames(gl, url, opt) {
    const S = { ready: false, failed: false, n: 0, f: 0, dir: 1, v: 0, shown: -1, decoded: 0 };
    if (!window.VideoDecoder || !window.EncodedVideoChunk) { S.failed = true; return S; }
    const unit = opt.unit, K = opt.slots || 16, AHEAD = 5;
    const slots = [], held = new Map(), pending = new Set();
    let T = null, buf = null, dec = null, fed = -1, waitSince = 0;

    const fail = (why) => { if (S.failed) return; S.failed = true; S.why = String(why); try { dec && dec.close(); } catch (e) { /* closed */ } };
    // how much we would miss a held frame: distance from where we are, frames behind the motion count more
    const cost = (i) => { const d = i - S.f; return S.dir >= 0 ? (d < 0 ? -d * 1.6 : d) : (d > 0 ? d * 1.6 : -d); };

    function slotFor(i) {
      let s = slots.find((x) => x.i < 0);
      if (!s && slots.length < K) {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        s = { t, i: -1 }; slots.push(s);
      }
      if (!s) {
        s = slots.reduce((a, b) => (cost(b.i) > cost(a.i) ? b : a));
        if (cost(s.i) <= cost(i)) return null;   // everything held is nearer than this one
        held.delete(s.i); s.i = -1;
      }
      return s;
    }

    function output(fr) {
      const i = Math.round(fr.timestamp / US);
      pending.delete(i);
      if (S.failed || held.has(i)) { fr.close(); return; }
      const s = slotFor(i);
      if (!s) { fr.close(); opt.restore(); return; }
      try {
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, s.t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, fr);
        s.i = i; held.set(i, s); S.decoded++; S.ready = true;
      } catch (e) { fail(e); }
      fr.close();
      opt.restore();
    }

    function feed(i) {
      dec.decode(new EncodedVideoChunk({ type: T.key[i] ? 'key' : 'delta', timestamp: i * US, data: new Uint8Array(buf, T.off[i], T.size[i]) }));
      pending.add(i); fed = i;
    }

    // call every display frame: decode what the next moments need, nearest first
    S.want = (f) => {
      if (!dec || S.failed || dec.state !== 'configured') return;
      f = Math.min(Math.max(f, 0), S.n - 1);
      if (Math.abs(f - S.f) > 1e-3) S.dir = f > S.f ? 1 : -1;
      S.v += (Math.abs(f - S.f) - S.v) * 0.3;   // frames per display frame, smoothed
      S.f = f;
      const i0 = Math.floor(f), i1 = Math.min(i0 + 1, S.n - 1);
      const need = [i0, i1];
      // look further ahead the faster the scroll goes: about four display frames' worth
      const ahead = AHEAD + Math.min(24, Math.ceil(S.v * 4));
      for (let k = 1; k <= ahead; k++) need.push(S.dir >= 0 ? i1 + k : i0 - k);
      // a frame the decoder sits on (it may wait for more input): flush it out, then start fresh at a keyframe
      if ((pending.has(i0) || pending.has(i1)) && dec.decodeQueueSize === 0) {
        const now = performance.now();
        if (!waitSince) waitSince = now;
        else if (now - waitSince > 90) { waitSince = 0; fed = -1; dec.flush().catch(() => {}); }
      } else waitSince = 0;
      if (dec.decodeQueueSize > 12) return;
      let runs = 0;
      for (const j of need) {
        if (j < 0 || j >= S.n || held.has(j) || pending.has(j)) continue;
        // carry on from the last frame fed when that is the shorter way, else start at j's keyframe
        const from = fed >= T.keyOf[j] - 1 && fed < j ? fed + 1 : T.keyOf[j];
        try { for (let i = from; i <= j; i++) feed(i); } catch (e) { fail(e); return; }
        if (++runs >= 3) break;
      }
    };

    S.pair = () => {
      const f = S.f, i0 = Math.floor(f), i1 = Math.min(i0 + 1, S.n - 1);
      const a = held.get(i0), b = held.get(i1);
      if (a && b) { S.shown = f; return [a.t, b.t, f - i0, f]; }
      if (a || b) { const s = a || b; S.shown = s.i; return [s.t, s.t, 0, s.i]; }
      let best = null;
      held.forEach((s, i) => { if (!best || Math.abs(i - f) < Math.abs(best.i - f)) best = s; });
      if (!best) return null;
      S.shown = best.i;
      return [best.t, best.t, 0, best.i];
    };

    S.load = () => fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))))
      .then((b) => {
        buf = b; T = demux(b); S.n = T.n;
        const cfg = { codec: T.codec, description: T.desc, codedWidth: T.width, codedHeight: T.height, optimizeForLatency: true };
        return VideoDecoder.isConfigSupported(cfg).then((r) => {
          if (!r.supported) throw new Error('codec ' + T.codec);
          dec = new VideoDecoder({ output, error: fail });
          dec.configure(cfg);
          S.want(0);
        });
      })
      .catch(fail);
    return S;
  };
})();
