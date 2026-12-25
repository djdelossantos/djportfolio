// Thin bridge between gallery.wasm (C++) and WebGL2. No scene logic lives here.
export async function createEngine(canvas, base = "", opts = {}) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: !!opts.keep });
  if (!gl) throw new Error("WebGL2 is not available");
  const full = gl.getExtension("EXT_color_buffer_float"); if (!full && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("Float colour buffers are not available");
  gl.getExtension("OES_texture_float_linear");
  const objs = [null], locs = [null];
  const add = (o) => objs.push(o) - 1;
  const ext = [];
  let mem, vaoNow = null;
  const u8 = () => new Uint8Array(mem.buffer), str = (p) => { const b = u8(); let e = p; while (b[e]) e++; return new TextDecoder().decode(b.slice(p, e)); };
  const drop = (kind) => (i) => { if (objs[i]) { gl["delete" + kind](objs[i]); objs[i] = null; } };
  const pending = [];
  const env = {
    prog(v, f) {
      const p = gl.createProgram(), sh = [];
      for (const [t, s] of [[gl.VERTEX_SHADER, str(v)], [gl.FRAGMENT_SHADER, str(f)]]) {
        const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); sh.push([o, s]);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = sh.map(([o]) => gl.getShaderInfoLog(o)).join("\n") + gl.getProgramInfoLog(p);
        throw new Error("Shader failed: " + log + (opts.debug ? sh.map((x) => x[1].split("\n").map((l, i) => i + 1 + ": " + l).join("\n")).join("\n----\n") : ""));
      }
      return add(p);
    },
    useProg: (p) => gl.useProgram(objs[p]),
    loc: (p, n) => { const l = gl.getUniformLocation(objs[p], str(n)); return l ? locs.push(l) - 1 : 0; },
    u1i: (l, v) => gl.uniform1i(locs[l] || null, v),
    u1f: (l, v) => gl.uniform1f(locs[l] || null, v),
    u4f: (l, a, b, c, d) => gl.uniform4f(locs[l] || null, a, b, c, d),
    um4: (l, p) => gl.uniformMatrix4fv(locs[l] || null, false, new Float32Array(mem.buffer, p, 16)),
    buf: () => add(gl.createBuffer()),
    bufData(t, b, p, n, dyn) { gl.bindBuffer(t, objs[b]); const use = dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW; p ? gl.bufferData(t, new Uint8Array(mem.buffer, p, n), use) : gl.bufferData(t, n, use); },
    bufSub(b, p, n) { if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, objs[b]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(mem.buffer, p, n)); },
    vao: () => add(gl.createVertexArray()),
    bindVao: (v) => gl.bindVertexArray(objs[v]),
    attr(b, i, size, type, norm, stride, off, div) { gl.bindBuffer(gl.ARRAY_BUFFER, objs[b]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, type, !!norm, stride, off); gl.vertexAttribDivisor(i, div); },
    tex(w, h, fmt, filter, shadow) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      const mip = filter === gl.LINEAR_MIPMAP_LINEAR ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
      gl.texStorage2D(gl.TEXTURE_2D, mip, !full && fmt >>> 0 === gl.R11F_G11F_B10F ? gl.RGBA16F : fmt >>> 0, w, h); // some phones only draw to half-float
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (shadow) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
      return add(t);
    },
    delTex: drop("Texture"),
    rb(w, h, fmt, s) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); s ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(s, gl.getParameter(gl.MAX_SAMPLES)), fmt, w, h) : gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h); return add(r); },
    delRb: drop("Renderbuffer"),
    fbo(ct, dt, cr, dr) {
      const f = gl.createFramebuffer(), F = gl.FRAMEBUFFER; gl.bindFramebuffer(F, f);
      if (ct) gl.framebufferTexture2D(F, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, objs[ct], 0);
      if (cr) gl.framebufferRenderbuffer(F, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, objs[cr]);
      if (dt) gl.framebufferTexture2D(F, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, objs[dt], 0);
      if (dr) gl.framebufferRenderbuffer(F, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, objs[dr]);
      if (!ct && !cr) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
      const s = gl.checkFramebufferStatus(F); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Framebuffer incomplete: 0x" + s.toString(16));
      return add(f);
    },
    delFbo: drop("Framebuffer"),
    bindFbo: (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? objs[f] : null); gl.viewport(0, 0, w, h); },
    blit(s, d, w, h, depth) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, objs[s]); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, objs[d]); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, depth ? gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT, gl.NEAREST); },
    bindTex: (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t ? objs[t] : null); },
    bindImg: (u, k) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(k ? gl.TEXTURE_2D : gl.TEXTURE_2D_ARRAY, ext[k]); },
    drawU: (n, off) => gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, off * 4),
    u4v: (l, p, n) => gl.uniform4fv(locs[l] || null, new Float32Array(mem.buffer, p, n * 4)),
    mips: (t) => { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, objs[t]); gl.generateMipmap(gl.TEXTURE_2D); },
    clear: (r, g, b, a, bits) => { gl.depthMask(true); gl.clearColor(r, g, b, a); gl.clear((bits & 1 ? gl.COLOR_BUFFER_BIT : 0) | (bits & 2 ? gl.DEPTH_BUFFER_BIT : 0)); },
    // depthTest: 1 = less-or-equal and write as asked, 2 = background (only where nothing was drawn)
    state(t, w, blend, cull, flip) {
      t ? gl.enable(gl.DEPTH_TEST) : gl.disable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(!!w);
      if (blend) { gl.enable(gl.BLEND); blend === 1 ? gl.blendFunc(gl.ONE, gl.ONE) : gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
      cull ? gl.enable(gl.CULL_FACE) : gl.disable(gl.CULL_FACE); gl.frontFace(flip ? gl.CW : gl.CCW);
    },
    polyOff: (a, b) => { a || b ? gl.enable(gl.POLYGON_OFFSET_FILL) : gl.disable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(a, b); },
    drawI: (n, off, inst) => inst === 1 ? gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, off * 2) : gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, off * 2, inst),
    drawA: (m, n, inst) => gl.drawArrays(m, 0, n),
  };
  const get = async (u) => { const r = await fetch(base + u); if (!r.ok) throw new Error(u + " " + r.status); return r.arrayBuffer(); };
  const [wasm, head] = await Promise.all([get("gallery.wasm"), get("assets/head.bin")]);
  const { instance } = await WebAssembly.instantiate(wasm, { env });
  const x = instance.exports; mem = x.memory;
  const load = (buf) => { const p = x.alloc(buf.byteLength); u8().set(new Uint8Array(buf), p); return p; };
  const pic = async (u) => createImageBitmap(await (await fetch(base + u)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });

  // the case-study screens live in one texture array; the engine picks layers per tile
  const LW = opts.low ? 1024 : 1600, LH = opts.low ? 640 : 1000;
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const newArray = (n) => { ext[0] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, ext[0]); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.floor(Math.log2(LW)), gl.SRGB8_ALPHA8, LW, LH, n); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
  newArray(opts.layers || 9);
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, LW, LH, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(LW * LH * 4).fill(236)); // layer 0: a blank sheet, shown until a picture arrives
  const cv = document.createElement("canvas"); cv.width = LW; cv.height = LH; const c2 = cv.getContext("2d", { willReadFrequently: false });
  async function setScreen(layer, url, fit) {
    const im = await pic(url); c2.imageSmoothingQuality = "high";
    const s = Math.max(LW / im.width, LH / im.height), w = im.width * s, h = im.height * s;
    c2.fillStyle = fit?.bg || "#fff"; c2.fillRect(0, 0, LW, LH);
    if (fit?.contain) { const t = Math.min(LW / im.width, LH / im.height); c2.drawImage(im, (LW - im.width * t) / 2, (LH - im.height * t) / 2, im.width * t, im.height * t); }
    else c2.drawImage(im, (LW - w) / 2, (LH - h) * (fit?.y ?? 0.5), w, h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, ext[0]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, LW, LH, 1, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    clearTimeout(setScreen.t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); im.close?.();
  }
  // a clip playing on one of the screens: its own texture, refreshed only when a new frame has arrived
  function setClip(video, slot) {
    const w = video.videoWidth, h = video.videoHeight; if (!w || video.readyState < 2) return false; gl.activeTexture(gl.TEXTURE1);
    if (!ext[5 + slot]) { ext[5 + slot] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ext[5 + slot]); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(w, h))), gl.SRGB8_ALPHA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    gl.bindTexture(gl.TEXTURE_2D, ext[5 + slot]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, video); gl.generateMipmap(gl.TEXTURE_2D); return true;
  }
  async function set2D(k, url, mips = true) {
    const im = await pic(url); ext[k] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ext[k]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  await Promise.all([set2D(1, "assets/head.webp"), set2D(2, "assets/eyes.png"), set2D(3, "assets/glasses.webp"), set2D(4, "assets/light.webp", false)]);
  x.init(load(head));
  return { x, gl, setScreen, setClip, mem };
}
