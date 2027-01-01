/*
 * Group A Story Extension (V2 — High-Detail Textures + Real Bird Models + Volumetric Lamp Halos)
 * "古塔别院 · 暗红门后的草坪"
 */
(() => {
  'use strict';

  const CUTSCENES = {
    intro: {
      title: '记忆片段 I · 冷雨与空笼',
      video: 'a/v/courtyard_rain.mp4',
      lines: ['降温的雨晨。暗红木门微开，地上只剩下敞开的塑料小笼，和站在积水里飞不起来的小鸟。'],
    },
    escape: {
      title: '记忆片段 II · 逃离救援',
      video: 'a/v/bird_escape.mp4',
      lines: ['它们用最后的力气扑上了够不到的高飞檐——它不知道你想救它，它只是怕。'],
    },
    hands: {
      title: '记忆片段 III · 廊下递来的手',
      video: 'a/v/hands_finch.mp4',
      lines: ['有人冷眼旁观，也有人把门关上；但同一场雨里，有人双手小心翼翼捧着紧握的小鸟递过来。'],
    },
    night: {
      title: '记忆片段 IV · 寒夜手电松枝',
      video: 'a/v/night_catch.mp4',
      lines: ['入夜降温，树上的珍珠鸟冻僵了。手电光里松枝一晃，下面的人摊开外套稳稳接住。'],
    },
    incubator: {
      title: '记忆片段 V · 保温箱的夜晚',
      video: 'a/v/incubator.mp4',
      lines: ['暖灯白巾上，弥留之际，另一只小珍珠鸟一直轻轻啄着同伴的额头，想把它唤醒。'],
    },
  };

  async function loadGlbMaybeGz(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf[0] === 0x1f && buf[1] === 0x8b && typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('gzip');
      const stream = new Response(buf).body.pipeThrough(ds);
      return await new Response(stream).arrayBuffer();
    }
    return buf.buffer;
  }

  // Deterministic pseudo-random helper for crisp repeatable procedural textures
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function makeCanvasTex(THREE, w, h, drawFn, repeat = true) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    drawFn(g, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  // Build rich weathered temple courtyard texture suite (zero extra download bytes!)
  function createTextureSuite(THREE) {
    const rng = makeRng(82026);

    // 1. Weathered ochre-yellow plaster wall (clamped vertically to 0..1 — ZERO horizontal seam!)
    const yellowWall = makeCanvasTex(THREE, 512, 512, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#c0903e');
      grad.addColorStop(0.68, '#b48436');
      grad.addColorStop(1, '#8c6628');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = rng() * w, y = rng() * h, r = 8 + rng() * 36;
        g.fillStyle = rng() > 0.5 ? `rgba(218,178,100,${0.03 + rng() * 0.05})` : `rgba(74,50,20,${0.04 + rng() * 0.07})`;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 95; i++) {
        const x = rng() * w, len = 60 + rng() * 260;
        g.fillStyle = `rgba(52,38,18,${0.04 + rng() * 0.09})`;
        g.fillRect(x, rng() * 60, 1.5 + rng() * 3.5, len);
      }
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(255,240,200,0.05)' : 'rgba(30,20,10,0.06)';
        g.fillRect(rng() * w, rng() * h, 2, 2);
      }
    });
    yellowWall.wrapT = THREE.ClampToEdgeWrapping;
    yellowWall.flipY = false;

    // 2. Wet dark flagstone paving with mortar seams & mossy damp patches
    const wetStone = makeCanvasTex(THREE, 512, 512, (g, w, h) => {
      g.fillStyle = '#33373b';
      g.fillRect(0, 0, w, h);
      const rows = 4, cols = 4, rh = h / rows, cw = w / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + off, y = r * rh;
          const v = 52 + Math.floor(rng() * 34);
          g.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
          g.fillRect(x + 3, y + 3, cw - 6, rh - 6);
          // Stone mineral mottling
          for (let k = 0; k < 28; k++) {
            g.fillStyle = rng() > 0.5 ? 'rgba(180,190,200,0.06)' : 'rgba(15,18,22,0.12)';
            g.beginPath();
            g.arc(x + 6 + rng() * (cw - 12), y + 6 + rng() * (rh - 12), 4 + rng() * 16, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      // Damp moss along seams
      for (let i = 0; i < 110; i++) {
        g.fillStyle = `rgba(38,62,32,${0.08 + rng() * 0.14})`;
        g.beginPath(); g.arc(rng() * w, Math.floor(rng() * rows) * rh, 3 + rng() * 12, 0, Math.PI * 2); g.fill();
      }
    });

    // 3. Aged dark crimson lacquered temple wood door grain (clamped vertically — ZERO seam!)
    const redWood = makeCanvasTex(THREE, 512, 512, (g, w, h) => {
      g.fillStyle = '#681813';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 360; i++) {
        const x = rng() * w;
        g.fillStyle = rng() > 0.5 ? `rgba(128,36,26,${0.07 + rng() * 0.09})` : `rgba(32,7,5,${0.10 + rng() * 0.15})`;
        g.fillRect(x, 0, 1 + rng() * 3.5, h);
      }
      g.fillStyle = 'rgba(22,4,3,0.45)';
      for (let x = 128; x < w; x += 128) g.fillRect(x, 0, 3, h);
      const pat = g.createLinearGradient(0, h * 0.72, 0, h);
      pat.addColorStop(0, 'rgba(28,14,9,0)');
      pat.addColorStop(1, 'rgba(24,12,8,0.36)');
      g.fillStyle = pat;
      g.fillRect(0, h * 0.72, w, h * 0.28);
    });
    redWood.wrapT = THREE.ClampToEdgeWrapping;
    redWood.flipY = false;

    // 4. Grey weathered brick / carved temple stone
    const carvedStone = makeCanvasTex(THREE, 512, 512, (g, w, h) => {
      g.fillStyle = '#77766e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const v = 78 + Math.floor(rng() * 68);
        g.fillStyle = `rgba(${v},${v},${v - 6},0.16)`;
        g.beginPath(); g.arc(rng() * w, rng() * h, 2 + rng() * 14, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(42,60,34,${0.06 + rng() * 0.12})`;
        g.beginPath(); g.arc(rng() * w, rng() * h, 4 + rng() * 18, 0, Math.PI * 2); g.fill();
      }
    });

    // 5. Traditional grey brick wall
    const greyBrick = makeCanvasTex(THREE, 512, 512, (g, w, h) => {
      g.fillStyle = '#4f5250';
      g.fillRect(0, 0, w, h);
      const rows = 12, cols = 6, rh = h / rows, cw = w / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const v = 78 + Math.floor(rng() * 34);
          g.fillStyle = `rgb(${v},${v + 2},${v + 1})`;
          g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        }
      }
      for (let i = 0; i < 120; i++) {
        g.fillStyle = `rgba(25,30,26,${0.06 + rng() * 0.12})`;
        g.fillRect(rng() * w, rng() * h, 2 + rng() * 5, 30 + rng() * 140);
      }
    });

    // 6. Wet dark courtyard lawn (blades, damp soil patches & fallen leaves)
    const lawn = makeCanvasTex(THREE, 512, 512, (g, w, h) => {
      g.fillStyle = '#24361d';
      g.fillRect(0, 0, w, h);
      // Damp earthy patches
      for (let i = 0; i < 95; i++) {
        g.fillStyle = rng() > 0.45 ? 'rgba(42,36,24,0.22)' : 'rgba(22,42,18,0.28)';
        g.beginPath(); g.arc(rng() * w, rng() * h, 10 + rng() * 44, 0, Math.PI * 2); g.fill();
      }
      // Fine grass blades
      for (let i = 0; i < 4200; i++) {
        const x = rng() * w, y = rng() * h;
        const gr = 48 + Math.floor(rng() * 56);
        g.strokeStyle = `rgba(${Math.floor(gr * 0.62)},${gr},${Math.floor(gr * 0.45)},0.55)`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rng() - 0.5) * 9, y - 4 - rng() * 11);
        g.stroke();
      }
      // Occasional tiny fallen yellow leaves
      for (let i = 0; i < 60; i++) {
        g.fillStyle = 'rgba(155,126,52,0.45)';
        g.beginPath(); g.ellipse(rng() * w, rng() * h, 4, 2, rng() * 3.14, 0, Math.PI * 2); g.fill();
      }
    });

    // 7. Old pine bark with deep vertical fissures
    const bark = makeCanvasTex(THREE, 256, 512, (g, w, h) => {
      g.fillStyle = '#3c2b1e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        g.fillStyle = rng() > 0.45 ? 'rgba(84,60,42,0.35)' : 'rgba(20,12,8,0.55)';
        g.fillRect(rng() * w, rng() * h, 2 + rng() * 9, 25 + rng() * 95);
      }
    });

    // 8. Oxidized bronze bell patina with subtle ornamental horizontal bands
    const bronze = makeCanvasTex(THREE, 512, 512, (g, w, h) => {
      g.fillStyle = '#3b4536';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        g.fillStyle = rng() > 0.5 ? 'rgba(84,116,92,0.18)' : 'rgba(34,30,22,0.22)';
        g.beginPath(); g.arc(rng() * w, rng() * h, 4 + rng() * 24, 0, Math.PI * 2); g.fill();
      }
      // Subtle relief fret bands
      g.strokeStyle = 'rgba(150,145,98,0.30)';
      g.lineWidth = 4;
      for (const y of [110, 240, 380]) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
        g.beginPath(); g.moveTo(0, y + 12); g.lineTo(w, y + 12); g.stroke();
      }
    });

    // 9. Alpha-cutout pine needle cluster texture (eliminates blocky spheres!)
    const pineNeedle = makeCanvasTex(THREE, 256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.52;
      // Branch core twigs
      g.strokeStyle = '#35261a';
      g.lineWidth = 5;
      for (let b = 0; b < 5; b++) {
        const a = (b / 5) * Math.PI * 2 + 0.3;
        g.beginPath(); g.moveTo(cx, cy);
        g.lineTo(cx + Math.cos(a) * 65, cy + Math.sin(a) * 52); g.stroke();
      }
      // Radiating pine needle fans
      for (let cl = 0; cl < 18; cl++) {
        const a0 = rng() * Math.PI * 2;
        const dist = rng() * 68;
        const bx = cx + Math.cos(a0) * dist;
        const by = cy + Math.sin(a0) * dist * 0.85;
        for (let n = 0; n < 26; n++) {
          const ang = (n / 26) * Math.PI * 2 + rng() * 0.25;
          const len = 18 + rng() * 28;
          const gVal = 56 + Math.floor(rng() * 58);
          g.strokeStyle = `rgb(${Math.floor(gVal * 0.55)},${gVal},${Math.floor(gVal * 0.52)})`;
          g.lineWidth = 2.0 + rng() * 1.4;
          g.beginPath();
          g.moveTo(bx, by);
          g.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len * 0.86);
          g.stroke();
        }
      }
    }, false);

    // 10. Alpha-cutout wet shrub foliage texture
    const bushLeaf = makeCanvasTex(THREE, 256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const cx = w * 0.5, cy = h * 0.55;
      for (let i = 0; i < 120; i++) {
        const ang = rng() * Math.PI * 2;
        const rad = Math.pow(rng(), 0.7) * 98;
        const lx = cx + Math.cos(ang) * rad;
        const ly = cy + Math.sin(ang) * rad * 0.82;
        const gVal = 52 + Math.floor(rng() * 62);
        g.fillStyle = `rgb(${Math.floor(gVal * 0.60)},${gVal},${Math.floor(gVal * 0.46)})`;
        g.beginPath();
        g.ellipse(lx, ly, 11 + rng() * 11, 5 + rng() * 6, rng() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    }, false);

    // 11. Weathered wooden "游客止步" plaque (flipY=false matches glTF V=0 at top -> upright!)
    const signPlaque = makeCanvasTex(THREE, 256, 384, (g, w, h) => {
      g.fillStyle = '#d4be8a';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(98,68,36,0.16)';
      g.lineWidth = 2;
      for (let x = 8; x < w; x += 12) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.sin(x) * 3, h); g.stroke();
      }
      g.strokeStyle = '#6c2419';
      g.lineWidth = 8;
      g.strokeRect(16, 16, w - 32, h - 32);
      g.strokeStyle = 'rgba(108,36,25,0.45)';
      g.lineWidth = 2;
      g.strokeRect(26, 26, w - 52, h - 52);
      g.fillStyle = '#2a1810';
      g.font = 'bold 62px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      ['游', '客', '止', '步'].forEach((ch, idx) => g.fillText(ch, 128, 78 + idx * 76));
    }, false);
    signPlaque.flipY = false;

    // 12. Sika deer spotted fur texture (warm chestnut-brown coat with subtle cream spots)
    const deerCoat = makeCanvasTex(THREE, 256, 256, (g, w, h) => {
      g.fillStyle = '#7e5534';
      g.fillRect(0, 0, w, h);
      // Soft fur strokes
      for (let i = 0; i < 900; i++) {
        const x = rng() * w, y = rng() * h;
        g.strokeStyle = rng() > 0.5 ? 'rgba(148,104,64,0.22)' : 'rgba(64,38,18,0.22)';
        g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y + 7); g.stroke();
      }
      // Subtle sika deer pale spots
      for (let i = 0; i < 48; i++) {
        const x = rng() * w, y = rng() * h, rx = 3 + rng() * 4.5, ry = 2.5 + rng() * 3.5;
        g.fillStyle = `rgba(222,202,166,${0.28 + rng() * 0.25})`;
        g.beginPath(); g.ellipse(x, y, rx, ry, rng() * 0.5, 0, Math.PI * 2); g.fill();
      }
    });

    // 13. Orange tabby cat striped fur texture
    const catTabby = makeCanvasTex(THREE, 256, 256, (g, w, h) => {
      g.fillStyle = '#b4672b';
      g.fillRect(0, 0, w, h);
      // Wavy darker mackerel tabby stripes
      for (let y = 0; y < h; y += 22) {
        g.strokeStyle = 'rgba(104,46,12,0.48)';
        g.lineWidth = 7 + rng() * 4;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) {
          g.lineTo(x, y + Math.sin(x * 0.04 + y * 0.1) * 6);
        }
        g.stroke();
      }
      for (let i = 0; i < 1100; i++) {
        const x = rng() * w, y = rng() * h;
        g.strokeStyle = rng() > 0.5 ? 'rgba(225,168,104,0.18)' : 'rgba(68,28,8,0.18)';
        g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1.5, y + 6); g.stroke();
      }
    });

    // 14. Zebra finch fine grey-brown plumage & black-and-white barred tail texture
    const finchPlumage = makeCanvasTex(THREE, 256, 256, (g, w, h) => {
      g.fillStyle = '#6c635c';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1000; i++) {
        const x = rng() * w, y = rng() * h;
        g.strokeStyle = rng() > 0.5 ? 'rgba(155,146,138,0.22)' : 'rgba(42,36,32,0.25)';
        g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y + 8); g.stroke();
      }
    });

    const finchTail = makeCanvasTex(THREE, 128, 128, (g, w, h) => {
      g.fillStyle = '#1e1c1c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8e2d8';
      for (let y = 10; y < h; y += 22) {
        g.fillRect(0, y, w, 9);
      }
    });

    return { yellowWall, wetStone, redWood, carvedStone, greyBrick, lawn, bark, bronze, pineNeedle, bushLeaf, signPlaque, deerCoat, catTabby, finchPlumage, finchTail };
  }

  function createSoundEngine() {
    let ctx = null;
    let rainNode = null;
    let rainGain = null;

    function ensureCtx() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }

    function setRain(on, intensity = 0.08) {
      const c = ensureCtx();
      if (!c) return;
      if (on && !rainNode) {
        const len = c.sampleRate * 2;
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.04 * white) / 1.04;
          data[i] = last * 2.4 + white * 0.12;
        }
        const src = c.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1150;
        filter.Q.value = 0.7;
        const gain = c.createGain();
        gain.gain.value = 0.0001;
        src.connect(filter).connect(gain).connect(c.destination);
        src.start();
        rainNode = src;
        rainGain = gain;
      }
      if (rainGain) {
        const t = c.currentTime;
        rainGain.gain.cancelScheduledValues(t);
        rainGain.gain.setValueAtTime(Math.max(0.0001, rainGain.gain.value), t);
        rainGain.gain.exponentialRampToValueAtTime(on ? Math.max(0.001, intensity) : 0.0001, t + 0.6);
      }
    }

    function playBell() {
      const c = ensureCtx();
      if (!c) return;
      const t = c.currentTime;
      [118, 236.5, 353, 521].forEach((f, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.992, t + 4.2);
        const amp = 0.12 / (idx + 1);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(amp, t + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2 - idx * 0.5);
        osc.connect(g).connect(c.destination);
        osc.start(t);
        osc.stop(t + 4.4);
      });
    }

    function playCall(isReply = false) {
      const c = ensureCtx();
      if (!c) return;
      const t = c.currentTime;
      const notes = isReply ? [[2650, 3250, 0.11]] : [[2900, 3850, 0.10], [3100, 4100, 0.11]];
      notes.forEach(([f1, f2, dur], idx) => {
        const start = t + idx * 0.16;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f1, start);
        osc.frequency.exponentialRampToValueAtTime(f2, start + dur * 0.55);
        osc.frequency.exponentialRampToValueAtTime(f1 * 0.92, start + dur);
        const peak = isReply ? 0.045 : 0.095;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(peak, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(g).connect(c.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      });
    }

    return { setRain, playBell, playCall };
  }

  function createCutscenePlayer() {
    const wrap = document.createElement('div');
    wrap.id = 'story-cutscene';
    wrap.hidden = true;
    wrap.innerHTML = `
      <div class="sc-bar sc-top"></div>
      <div class="sc-stage">
        <video class="sc-vid" playsinline hidden></video>
        <div class="sc-card" hidden>
          <div class="sc-title"></div>
          <div class="sc-lines"></div>
          <div class="sc-note">（Flow 视频导出后自动替换为动态影片）</div>
        </div>
      </div>
      <div class="sc-sub"></div>
      <div class="sc-ctrl">
        <button type="button" class="sc-mute">静音</button>
        <button type="button" class="sc-skip">跳过回到现场</button>
      </div>
      <div class="sc-bar sc-bot"></div>
    `;
    const style = document.createElement('style');
    style.textContent = `
      #story-cutscene{position:fixed;inset:0;z-index:25;background:#070605;color:#eadfc8;display:flex;flex-direction:column;justify-content:center;align-items:center;opacity:0;transition:opacity .45s ease}
      #story-cutscene[hidden]{display:none}
      #story-cutscene.on{opacity:1}
      #story-cutscene .sc-bar{position:fixed;left:0;right:0;height:8vh;background:#000;z-index:2;pointer-events:none}
      #story-cutscene .sc-top{top:0}
      #story-cutscene .sc-bot{bottom:0}
      #story-cutscene .sc-stage{width:min(92vw,960px);aspect-ratio:16/9;display:grid;place-items:center;position:relative;overflow:hidden;border:1px solid rgba(199,154,75,.28);background:radial-gradient(ellipse at 50% 45%,#1d1812 0%,#080706 78%)}
      #story-cutscene .sc-vid{width:100%;height:100%;object-fit:cover}
      #story-cutscene .sc-card{padding:32px 38px;max-width:680px;text-align:center;display:grid;gap:16px}
      #story-cutscene .sc-title{font:600 22px/1.4 "Kaiti SC","STKaiti","KaiTi",serif;letter-spacing:3px;color:#e4b668}
      #story-cutscene .sc-lines{font:16px/1.9 "PingFang SC","Noto Sans CJK SC",sans-serif;color:#eee3cd;white-space:pre-line}
      #story-cutscene .sc-note{font-size:12px;opacity:.55;margin-top:6px}
      #story-cutscene .sc-sub{position:fixed;left:50%;bottom:11vh;transform:translateX(-50%);max-width:82vw;text-align:center;font-size:15px;line-height:1.6;text-shadow:0 2px 8px #000;z-index:3}
      #story-cutscene .sc-ctrl{position:fixed;right:24px;bottom:calc(10vh + 6px);z-index:4;display:flex;gap:8px}
      #story-hud{position:fixed;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:7;display:flex;flex-wrap:wrap;gap:6px;align-items:center;max-width:calc(100vw - 172px)}
      #story-hud[hidden]{display:none}
      #story-hud button{font-size:12px;padding:6px 10px;min-height:34px}
      #story-hud button.active{background:#8f251b;border-color:#e5b97d;color:#fff}
      #story-hud .sh-stat{background:rgba(16,12,8,.78);border:1px solid #6d5634;border-radius:3px;padding:5px 10px;font-size:12px;color:#eadfc8}
      #story-clips{position:fixed;left:14px;bottom:calc(60px + env(safe-area-inset-bottom));z-index:8;background:rgba(16,12,8,.92);border:1px solid #6d5634;border-radius:4px;padding:8px;display:grid;gap:6px;min-width:196px}
      #story-clips[hidden]{display:none}
      #story-clips button{font-size:12px;padding:6px 10px;min-height:32px;text-align:left}
      #btn-courtyard{background:#6d2018;border-color:#c9985a;color:#fff6e5}
      #btn-courtyard:hover{background:#8c2a1f}
      body.in-courtyard #btn-courtyard,body.in-courtyard .courtyard-hide-frame{display:none!important}
      body.in-courtyard #act{bottom:calc(72px + env(safe-area-inset-bottom))!important}
      @media (max-width:960px){
        #story-hud{max-width:calc(100vw - 28px);gap:4px}
        #story-hud button{font-size:11px;padding:4px 8px;min-height:30px}
        body.in-courtyard #act{bottom:calc(112px + env(safe-area-inset-bottom))!important}
      }
      body.photo #story-hud,body.photo #story-clips{display:none!important}
    `;
    document.head.append(style);
    document.body.append(wrap);

    const vid = wrap.querySelector('.sc-vid');
    const card = wrap.querySelector('.sc-card');
    const titleEl = wrap.querySelector('.sc-title');
    const linesEl = wrap.querySelector('.sc-lines');
    const subEl = wrap.querySelector('.sc-sub');
    const muteBtn = wrap.querySelector('.sc-mute');
    const skipBtn = wrap.querySelector('.sc-skip');

    let finishCb = null;
    let timer = null;

    muteBtn.onclick = () => {
      vid.muted = !vid.muted;
      muteBtn.textContent = vid.muted ? '开声' : '静音';
    };

    function close() {
      clearTimeout(timer);
      vid.pause();
      vid.removeAttribute('src');
      wrap.classList.remove('on');
      const cb = finishCb;
      finishCb = null;
      setTimeout(() => {
        wrap.hidden = true;
        if (cb) cb();
      }, 360);
    }

    skipBtn.onclick = close;
    vid.onended = close;

    function play(key, onDone) {
      const cfg = CUTSCENES[key];
      if (!cfg) { if (onDone) onDone(); return; }
      finishCb = onDone;
      wrap.hidden = false;
      requestAnimationFrame(() => wrap.classList.add('on'));
      subEl.textContent = '';
      if (cfg.video) {
        card.hidden = true;
        vid.hidden = false;
        vid.muted = false;
        muteBtn.hidden = false;
        muteBtn.textContent = '静音';
        vid.src = cfg.video;
        vid.currentTime = 0;
        vid.play().catch(() => {
          // Fallback to muted autoplay if browser blocks unmuted playback
          vid.muted = true;
          muteBtn.textContent = '开声';
          vid.play().catch(() => {});
        });
        subEl.textContent = `${cfg.title} — ${cfg.lines[0] || ''}`;
      } else {
        vid.hidden = true;
        muteBtn.hidden = true;
        card.hidden = false;
        titleEl.textContent = cfg.title;
        linesEl.textContent = cfg.lines.join('\n\n');
        timer = setTimeout(close, 5600);
      }
    }

    return { play, close };
  }

  function install() {
    const T = window.T;
    if (!T || !T.PX || !T.PX.wt || !T.PX.api || !T.PX.Ie) return false;

    const THREE = T.THREE;
    const PX = T.PX;
    const api = PX.api;
    const Ie = PX.Ie;
    const sound = createSoundEngine();
    const cutscene = createCutscenePlayer();
    const texSuite = createTextureSuite(THREE);

    let modelCache = null;
    let modelPromise = null;
    let currentMode = 'morning';
    let activeCourtyard = null;
    let foundSet = new Set();
    let seenClips = new Set();
    let startleTriggered = false;
    let finch2Calmed = false;

    function playClipOnce(key) {
      if (seenClips.has(key)) return;
      seenClips.add(key);
      cutscene.play(key);
    }

    async function ensureCourtyardModel() {
      if (modelCache) return modelCache;
      if (!modelPromise) {
        modelPromise = (async () => {
          const url = (window.LAZY && window.LAZY.courtyard) || 'a/courtyard.gz';
          const arrBuf = await loadGlbMaybeGz(url);
          const prevCIB = self.createImageBitmap;
          try {
            self.createImageBitmap = undefined;
            const gltf = await api.ld.parseAsync(arrBuf, '');
            gltf.scene.updateMatrixWorld(true);
            modelCache = gltf.scene;
            return modelCache;
          } finally {
            self.createImageBitmap = prevCIB;
          }
        })();
      }
      try { return await modelPromise; } catch (err) { modelPromise = null; throw err; }
    }

    const hud = document.createElement('div');
    hud.id = 'story-hud';
    hud.hidden = true;
    hud.innerHTML = `
      <button type="button" id="sh-morn" class="active">雨晨 · 小鸟视角</button>
      <button type="button" id="sh-night">寒夜 · 手电搜救</button>
      <button type="button" id="sh-call">播鸟叫（F）</button>
      <button type="button" id="sh-cut">回忆影片（5）</button>
      <span class="sh-stat" id="sh-stat">发现：0 / 4</span>
    `;
    document.body.append(hud);

    const clipsMenu = document.createElement('div');
    clipsMenu.id = 'story-clips';
    clipsMenu.hidden = true;
    clipsMenu.innerHTML = `
      <button type="button" data-clip="intro">Ⅰ 冷雨空笼（开场）</button>
      <button type="button" data-clip="escape">Ⅱ 惊飞上高檐</button>
      <button type="button" data-clip="hands">Ⅲ 黑白一点红 · 双手递鸟</button>
      <button type="button" data-clip="night">Ⅳ 寒夜手电松枝接鸟</button>
      <button type="button" data-clip="incubator">Ⅴ 保温箱轻贴同伴</button>
    `;
    clipsMenu.querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        clipsMenu.hidden = true;
        cutscene.play(b.dataset.clip);
      };
    });
    document.body.append(clipsMenu);

    const btnMorn = hud.querySelector('#sh-morn');
    const btnNight = hud.querySelector('#sh-night');
    const btnCall = hud.querySelector('#sh-call');
    const btnCut = hud.querySelector('#sh-cut');
    const statEl = hud.querySelector('#sh-stat');

    function updateStat() {
      statEl.textContent = `发现：${foundSet.size} / 4`;
    }

    function applyTimeState(mode) {
      currentMode = mode;
      btnMorn.classList.toggle('active', mode === 'morning');
      btnNight.classList.toggle('active', mode === 'night');
      if (!activeCourtyard) return;
      const isNight = mode === 'night';
      const cur = PX.P.cur;

      if (isNight) {
        cur.cap = '古塔别院 · 闭门寒夜（手电搜救）';
        PX.U.gp.value.set(0.0, 4.2, -14.0);
        PX.U.gi.value = 0.22;
        PX.U.gw.value.set(22, 10);
        PX.U.fk.value = 0.085;
        PX.U.fl.value = 0.05;
        // Warm gate lantern + rescue kit glow + faint bell pavilion glow
        PX.U.lp.value[0].set(0.0, 2.82, -0.36, 0.72);
        PX.U.lp.value[1].set(1.15, 0.65, -1.95, 0.85);
        PX.U.lp.value[2].set(-2.9, 2.1, -6.0, 0.30);
        PX.U.lp.value[3].set(-0.5, 0.8, -2.8, 0.18);
        if (activeCourtyard.kit) activeCourtyard.kit.visible = true;
        if (activeCourtyard.kitHalo) activeCourtyard.kitHalo.visible = true;
        if (activeCourtyard.rainMat) activeCourtyard.rainMat.opacity = 0.34;
        sound.setRain(true, 0.09);
        if (T.who === 0) T.setWho(1);
        try { T.setTool('torch'); } catch {}
        api.toast('入夜了。打开手电筒，按 F 播放鸟叫声寻找冻僵的小鸟');
      } else {
        cur.cap = '古塔别院 · 暗红门后的草坪（寒潮雨晨）';
        PX.U.gp.value.set(-1.5, 6.2, -16.0);
        PX.U.gi.value = 0.90;
        PX.U.gw.value.set(56, 14);
        PX.U.fk.value = 0.048;
        PX.U.fl.value = 0.15;
        PX.U.lp.value[0].set(0.0, 2.82, -0.36, 0.95);
        PX.U.lp.value[1].set(-2.9, 2.2, -6.0, 0.42);
        PX.U.lp.value[2].set(1.55, 1.5, -5.65, 0.28);
        PX.U.lp.value[3].set(0.0, 1.2, -2.8, 0.22);
        if (activeCourtyard.kit) activeCourtyard.kit.visible = false;
        if (activeCourtyard.kitHalo) activeCourtyard.kitHalo.visible = false;
        if (activeCourtyard.rainMat) activeCourtyard.rainMat.opacity = 0.44;
        sound.setRain(true, 0.075);
        try { T.setTool(''); } catch {}
        if (T.who !== 0) T.setWho(0);
        api.toast('寒潮雨晨。笼门刚刚打开——你现在是小鸟视角，穿过暗红木门看看草坪');
      }
      if (PX.capEl) PX.capEl.textContent = cur.cap;
      if (PX.badgeEl) PX.badgeEl.textContent = isNight ? '夜' : '雨';
    }

    function triggerBirdCall() {
      if (!activeCourtyard || !PX.on) return;
      sound.playCall(false);
      api.toast('你播放了一声清脆的同类鸟鸣……仔细听草丛和松树方向');
      const targets = activeCourtyard.birds.filter(b => !foundSet.has(b.id));
      const list = targets.length ? targets : activeCourtyard.birds;
      setTimeout(() => {
        if (!activeCourtyard || !PX.on) return;
        sound.playCall(true);
        list.forEach((b) => {
          b.rippleT = 0.01;
          if (b.ripple) {
            const wp = new THREE.Vector3();
            b.obj.getWorldPosition(wp);
            b.ripple.position.set(wp.x, Math.max(0.06, wp.y + 0.14), wp.z);
            b.ripple.visible = true;
          }
        });
        api.toast('微弱的“啾——”回应传来：' + list.map(b => b.hintLoc).join('、'));
      }, 1200);
    }

    btnMorn.onclick = () => applyTimeState('morning');
    btnNight.onclick = () => applyTimeState('night');
    btnCall.onclick = triggerBirdCall;
    btnCut.onclick = () => { clipsMenu.hidden = !clipsMenu.hidden; };

    addEventListener('keydown', (ev) => {
      if (ev.code === 'KeyF' && activeCourtyard && PX.on && !ev.repeat) triggerBirdCall();
    });

    function buildCourtyardScene() {
      const grp = new THREE.Group();
      const cur = PX.P.cur;
      foundSet = new Set();
      startleTriggered = false;
      finch2Calmed = false;
      updateStat();

      Object.assign(cur, {
        cap: '古塔别院 · 暗红门后的草坪（寒潮雨晨）',
        hint: '寒潮雨晨。暗红木门微开，门后就是封闭草坪。按 F 播鸟叫，按 C 切换小鸟/黑影',
        b: [-4.8, 4.8, -2.8, 10.6],
        start: [0.0, 2.55, 0.0],
        glow: [-1.5, 6.2, -16.0],
        gi: 0.90,
        gw: [56, 14],
        fk: 0.048,
        fl: 0.15,
        light: [0.46, 0.50, 0.56],
        top: 4.2,
        boxes: [
          [-5.4, -0.78, 0.55, 1.05, 3.5],
          [0.78, 5.4, 0.55, 1.05, 3.5],
          [-4.05, -1.75, 4.85, 7.15, 4.1],
          [0.80, 2.30, 5.18, 6.12, 0.85],
        ],
      });

      // Map Blender meshes to richly textured film-noir shader materials
      const sceneClone = modelCache.clone(true);
      const matMap = new Map();

      function toNoirMat(m, objName) {
        if (objName === 'G_sign_noentry') {
          return Ie({ map: texSuite.signPlaque, base: 0.72, keep: 0.88, amb: 0.50 });
        }
        const mname = (m && m.name) || 'default';
        if (matMap.has(mname)) return matMap.get(mname);
        const col = m && m.color ? m.color.getHex() : 0xcccccc;
        let opts = { col, base: 0.55, keep: 0.35, amb: 0.42 };
        if (mname === 'M_wall_yellow') opts = { map: texSuite.yellowWall, base: 0.64, keep: 0.72, amb: 0.48 };
        else if (mname === 'M_wall_grey') opts = { map: texSuite.greyBrick, base: 0.50, keep: 0.25, amb: 0.40 };
        else if (mname === 'M_door_red') opts = { map: texSuite.redWood, base: 0.60, keep: 0.96, amb: 0.46 };
        else if (mname === 'M_wood_dark') opts = { map: texSuite.bark, col: 0x6e4a32, base: 0.42, keep: 0.40, amb: 0.36 };
        else if (mname === 'M_stone_wet') opts = { map: texSuite.wetStone, base: 0.46, keep: 0.20, wet: 1, ns: 2.2, na: 0.48, amb: 0.38 };
        else if (mname === 'M_stone_carved') opts = { map: texSuite.carvedStone, base: 0.54, keep: 0.25, amb: 0.42 };
        else if (mname === 'M_water') opts = { col, base: 0.48, keep: 0.2, wet: 1, type: 3, blend: 1, op: 0.62, amb: 0.4 };
        else if (mname === 'M_lawn') opts = { map: texSuite.lawn, base: 0.48, keep: 0.48, ns: 4.0, na: 0.30, amb: 0.36 };
        else if (mname === 'M_bark') opts = { map: texSuite.bark, base: 0.48, keep: 0.42, amb: 0.38 };
        else if (mname === 'M_pine_needle') {
          opts = { map: texSuite.pineNeedle, alpha: 0.32, side: THREE.DoubleSide, base: 0.50, keep: 0.52, sway: 0.036, amb: 0.40 };
        } else if (mname === 'M_bush_leaf') {
          opts = { map: texSuite.bushLeaf, alpha: 0.30, side: THREE.DoubleSide, base: 0.48, keep: 0.52, sway: 0.032, amb: 0.40 };
        } else if (mname === 'M_bronze') opts = { map: texSuite.bronze, base: 0.54, keep: 0.58, amb: 0.44 };
        else if (mname === 'M_brass') opts = { col, base: 0.42, keep: 0.62, amb: 0.34 };
        else if (mname === 'M_lamp_glow') opts = { col, base: 0.98, keep: 1.0, amb: 0.95, self: 0.92 };
        else if (mname === 'M_cage_pink' || mname === 'M_cage_blue') opts = { col, base: 0.48, keep: 0.84, amb: 0.34 };
        else if (mname === 'M_deer_coat') opts = { map: texSuite.deerCoat, base: 0.52, keep: 0.65, amb: 0.40 };
        else if (mname === 'M_deer_belly') opts = { col, base: 0.42, keep: 0.50, amb: 0.34 };
        else if (mname === 'M_deer_antler') opts = { col, base: 0.52, keep: 0.48, amb: 0.38 };
        else if (mname === 'M_animal_dark') opts = { col, base: 0.14, keep: 0.10, amb: 0.12 };
        else if (mname === 'M_cat_coat') opts = { map: texSuite.catTabby, base: 0.52, keep: 0.80, amb: 0.40 };
        else if (mname === 'M_cat_white') opts = { col, base: 0.46, keep: 0.48, amb: 0.36 };
        else if (mname === 'M_cat_nose') opts = { col, base: 0.52, keep: 0.72, amb: 0.38 };
        else if (mname === 'M_cat_eye') opts = { col, base: 0.86, keep: 1.0, amb: 0.68, self: 0.32 };
        else if (mname === 'M_finch_plumage') opts = { map: texSuite.finchPlumage, base: 0.56, keep: 0.62, amb: 0.46 };
        else if (mname === 'M_finch_belly') opts = { col, base: 0.68, keep: 0.52, amb: 0.50 };
        else if (mname === 'M_finch_beak' || mname === 'M_finch_cheek') opts = { col, base: 0.78, keep: 1.0, amb: 0.62, self: 0.14 };
        else if (mname === 'M_finch_tail') opts = { map: texSuite.finchTail, base: 0.55, keep: 0.45, amb: 0.45 };
        const nm = Ie(opts);
        matMap.set(mname, nm);
        return nm;
      }

      sceneClone.traverse((o) => {
        if (o.isMesh) o.material = toNoirMat(o.material, o.name);
      });
      grp.add(sceneClone);

      // Volumetric warm lamp halos using RM's built-in sprite glow helper PX.w
      let kitHalo = null;
      if (PX.w) {
        PX.w(grp, 0.0, 2.82, -0.36, 1.35, 0.82); // Warm gate hexagonal lantern halo
        PX.w(grp, -2.9, 2.15, -6.0, 1.15, 0.32); // Subtle bell pavilion dusk glow
        kitHalo = PX.w(grp, 1.15, 0.45, -1.95, 1.1, 0.68);
        if (kitHalo) kitHalo.visible = false;
      }

      // Falling 3D rain streaks
      const rainCount = 620;
      const rainPos = new Float32Array(rainCount * 6);
      for (let i = 0; i < rainCount; i++) {
        const rx = (Math.random() - 0.5) * 14;
        const ry = Math.random() * 6.5;
        const rz = -12 + Math.random() * 15.5;
        rainPos[i * 6 + 0] = rx;
        rainPos[i * 6 + 1] = ry;
        rainPos[i * 6 + 2] = rz;
        rainPos[i * 6 + 3] = rx - 0.04;
        rainPos[i * 6 + 4] = ry - 0.38;
        rainPos[i * 6 + 5] = rz - 0.02;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
      const rainMat = new THREE.LineBasicMaterial({ color: 0xc8d4df, transparent: true, opacity: 0.44, depthWrite: false });
      const rainLines = new THREE.LineSegments(rainGeo, rainMat);
      rainLines.frustumCulled = false;
      grp.add(rainLines);

      // Animals temporarily removed from courtyard pending user selection from 3-view reference sheets
      const birdsState = [];
      let budgieGreen = null, budgieBlue = null, budgieYellow = null;
      let bushBird = null, bellBird = null;
      let wildSparrow = null;
      if (PX.S) {
        try {
          const feathers = PX.S('散落羽毛', 0.92);
          feathers.position.set(-0.08, 0.03, -2.15);
          feathers.scale.setScalar(1.1);
          grp.add(feathers);
        } catch {}
      }

      // Locate sculpted animal sub-parts for subtle organic life animations
      const bellObj = sceneClone.getObjectByName('G_bronze_bell');
      const catObj = sceneClone.getObjectByName('G_cat_shadow');
      const catTailObj = sceneClone.getObjectByName('G_cat_shadow_tail');
      const deerHeads = [
        sceneClone.getObjectByName('G_deer_1_head_g'),
        sceneClone.getObjectByName('G_deer_2_head_g'),
        sceneClone.getObjectByName('G_deer_3_head_g'),
      ].filter(Boolean);
      const deerHeadBaseY = deerHeads.map(h => h.rotation.y);
      const kitObj = sceneClone.getObjectByName('G_night_rescue_kit');
      if (kitObj) kitObj.visible = false;

      const hit = (cfg) => cur.hits.push(cfg);
      const dialogueIdx = {};
      function speakBird(id, obj, lines, humanHint, countInRescue = true) {
        if (!api.birdy()) {
          api.toast(humanHint || '听不清它细弱的叫声。按 C 换成小鸟，也许能听懂');
          return;
        }
        if (countInRescue) {
          foundSet.add(id);
          updateStat();
          if (foundSet.size === 4) {
            setTimeout(() => playClipOnce('incubator'), 2600);
          }
        }
        dialogueIdx[id] = ((dialogueIdx[id] ?? -1) + 1) % lines.length;
        const wp = new THREE.Vector3();
        obj.getWorldPosition(wp);
        wp.y += 0.28;
        api.say(wp, lines[dialogueIdx[id]], 4.8);
        api.chirp();
      }

      // Interactive hotspots
      hit({
        p: new THREE.Vector3(-0.38, 1.48, -0.82),
        r: 0.72,
        t: '暗红木门「游客止步」',
        f: () => {
          api.toast('平时上锁的暗红木门，雨晨里却虚掩着一条缝。门廊下有人小心翼翼递来一只湿透的小鸟');
          playClipOnce('hands');
        },
      });

      hit({
        p: new THREE.Vector3(-0.55, 0.25, -2.85),
        r: 0.95,
        t: '敞开的宝蓝与桃红塑料笼',
        f: () => {
          api.toast('一排排廉价塑料小笼，门全掀开了。口述说有 154 笼，可事后没人见过它们的去向');
          playClipOnce('intro');
        },
      });

      if (budgieGreen) {
        hit({
          o: budgieGreen,
          p: new THREE.Vector3(0, 0.12, 0),
          r: 0.55,
          t: '淋湿的绿虎皮鹦鹉',
          f: () => speakBird('budgie_green', budgieGreen, [
            '门突然打开了……可雨好冷，我只认得笼子里的小米。',
            '左边的飞羽早就剪短了，我只能站在积水里发抖。',
            '这么大的院子，没有一棵树是我认识的。',
          ]),
        });
      }

      if (budgieBlue) {
        hit({
          o: budgieBlue,
          p: new THREE.Vector3(0, 0.12, 0),
          r: 0.55,
          t: '笼边的蓝虎皮鹦鹉',
          f: () => speakBird('budgie_blue', budgieBlue, [
            '刚从笼子里被倒出来，同伴有的飞高了，有的已经不动了。',
            '我本来以为这只是又一次搬家……怎么天一直往下掉冰水？',
          ]),
        });
      }

      if (bushBird) {
        hit({
          o: bushBird.obj,
          p: new THREE.Vector3(0, 0.12, 0),
          r: 0.58,
          t: '灌木下发抖的小鸟',
          f: () => speakBird('finch1', bushBird.obj, [
            '羽毛全湿透了，冷得发抖……我们本来就不该在冬天飞出来。',
            '昨晚留在树上的同伴，冻得一摇树枝就掉了下来。',
            '你能听见吗？墙外好像有人一直在放我们的叫声……',
          ]),
        });
      }

      if (bellBird) {
        hit({
          o: bellBird.obj,
          p: new THREE.Vector3(0, 0.12, 0),
          r: 0.65,
          t: '草地上的小鸟',
          f: () => {
            if (startleTriggered) {
              foundSet.add('finch2');
              updateStat();
              api.toast('它缩在高高的松枝上喘气，网兜够不到了——它不知道你想救它，它只是用最后的力气逃跑');
              return;
            }
            finch2Calmed = true;
            speakBird('finch2', bellBird.obj, [
              '别突然冲过来……我以为你跟刚才的网和猫一样。',
              '谢谢你放慢脚步。刚才那阵诵经声太大了，我叫了很久都没人听见。',
            ], '你轻轻蹲下，但人形还是让它浑身发紧。按 C 切小鸟先安抚它');
          },
        });
      }

      let bellSwing = 0;
      if (bellObj) {
        hit({
          p: new THREE.Vector3(-2.9, 1.55, -6.0),
          r: 1.05,
          t: '亭下古铜钟',
          f: () => {
            bellSwing = 1.0;
            sound.playBell();
            api.toast('低沉的钟声在雨幕里荡开——法会供天在 7:00–9:30，而第一批淋湿的小鸟在 8:00–11:00 被发现');
          },
        });
      }

      if (catObj) {
        hit({
          o: catObj,
          p: new THREE.Vector3(0, 0.22, 0),
          r: 0.72,
          t: '暗影里的橘猫',
          f: () => api.toast('灌木阴影里亮着一双猫眼。院里到处是没绝育的流浪猫，却没有猫窝；门外的人却说“猫是人喂的，不会抓鸟”'),
        });
      }

      if (wildSparrow) {
        hit({
          o: wildSparrow.g,
          p: new THREE.Vector3(0, 0.10, 0),
          r: 0.55,
          t: '石槽边观望的本地树麻雀',
          f: () => speakBird('wild_sparrow', wildSparrow.g, [
            '雨这么冷，它们怎么不往屋檐下躲？还傻傻站在水洼里。',
            '我们平时都在围栏边捡点落下的谷粒，它们连虫子和草籽都不认得。',
          ], '一只本地树麻雀冷眼看着湿透的宠物鸟。按 C 切小鸟听它说话', false),
        });
      }

      hit({
        p: new THREE.Vector3(1.55, 0.55, -5.65),
        r: 0.95,
        t: '雕花石槽与远处的梅花鹿',
        f: () => api.toast('石槽里积满冷雨。三只梅花鹿静静卧在围栏边的草坪上，看着满地敞开的空鸟笼'),
      });

      if (kitObj) {
        hit({
          o: kitObj,
          p: new THREE.Vector3(0, 0.22, 0),
          r: 0.75,
          on: () => currentMode === 'night',
          t: '漂流物资箱与共享报点单',
          f: () => {
            api.toast('陌生志愿者留下的临时保温箱和纸条：“11/14 晚闭门后协调入园搜救，每只低于 10g 的珍珠鸟必须立刻进保温箱喂奶”');
            playClipOnce('night');
          },
        });
      }

      let prevPlayerPos = null;
      cur.ticks.push((dt, tm) => {
        // Animate falling rain
        const arr = rainGeo.attributes.position.array;
        const speed = currentMode === 'night' ? 7.8 : 9.4;
        for (let i = 0; i < rainCount; i++) {
          let y = arr[i * 6 + 1] - speed * dt;
          if (y < 0.05) {
            y = 5.4 + Math.random() * 1.6;
            const rx = (Math.random() - 0.5) * 14;
            const rz = -12 + Math.random() * 15.5;
            arr[i * 6 + 0] = rx;
            arr[i * 6 + 2] = rz;
          }
          arr[i * 6 + 1] = y;
          arr[i * 6 + 3] = arr[i * 6 + 0] - 0.04;
          arr[i * 6 + 4] = y - 0.38;
          arr[i * 6 + 5] = arr[i * 6 + 2] - 0.02;
        }
        rainGeo.attributes.position.needsUpdate = true;

        if (bellObj && bellSwing > 0.002) {
          bellObj.rotation.z = Math.sin(tm * 3.4) * 0.14 * bellSwing;
          bellSwing *= Math.max(0, 1 - dt * 0.55);
        }

        // Subtle organic animations: stalking cat tail twitch + deer gentle head look + wild sparrow hop
        if (catTailObj) {
          catTailObj.rotation.y = Math.sin(tm * 2.2) * 0.14;
        }
        deerHeads.forEach((dh, di) => {
          dh.rotation.y = deerHeadBaseY[di] + Math.sin(tm * 0.55 + di * 2.1) * 0.12;
          dh.rotation.x = Math.sin(tm * 0.9 + di) * 0.035;
        });
        if (wildSparrow) {
          wildSparrow.now = Math.sin(tm * 0.9) > 0.72 ? '蹦跳' : '站立';
        }

        birdsState.forEach((b, idx) => {
          if (b.id === 'finch2' && startleTriggered && b.fleeAnim < 1) {
            if (b.anim) b.anim.now = '飞行';
            b.fleeAnim = Math.min(1, b.fleeAnim + dt * 1.15);
            const t = b.fleeAnim;
            const s = t * t * (3 - 2 * t);
            b.obj.position.set(
              b.basePos.x + (-1.9 - b.basePos.x) * s,
              b.basePos.y + (2.65 - b.basePos.y) * s + Math.sin(t * Math.PI) * 0.85,
              b.basePos.z + (-7.6 - b.basePos.z) * s
            );
            b.obj.rotation.z = Math.sin(tm * 26) * 0.32 * (1 - t);
            if (b.fleeAnim >= 1 && b.anim) b.anim.now = '站立';
          } else {
            if (b.anim && !startleTriggered) b.anim.now = Math.sin(tm * 0.8 + idx * 2.1) > 0.65 ? '蹦跳' : '站立';
            b.obj.rotation.z = Math.sin(tm * (15 + idx * 3)) * 0.032;
          }

          if (b.ripple && b.rippleT > 0) {
            b.rippleT += dt * 0.65;
            b.ripple.scale.setScalar(1 + b.rippleT * 5.2);
            b.ripple.material.opacity = Math.max(0, 0.85 * (1 - b.rippleT));
            if (b.rippleT >= 1) { b.rippleT = 0; b.ripple.visible = false; }
          }
        });

        if (bellBird && !startleTriggered && !finch2Calmed && T.who === 1 && dt > 0.001) {
          const p = T.P;
          const speedPlayer = prevPlayerPos ? p.distanceTo(prevPlayerPos) / dt : 0;
          const wp = new THREE.Vector3();
          bellBird.obj.getWorldPosition(wp);
          const dist = Math.hypot(p.x - wp.x, p.z - wp.z);
          if (dist < 1.65 && speedPlayer > 1.15) {
            startleTriggered = true;
            sound.playCall(true);
            api.toast('你走得太急，草地上的小鸟吓得用最后力气飞上了高松枝——它不知道你是来救它的，它只是怕');
            setTimeout(() => playClipOnce('escape'), 950);
          }
        }
        prevPlayerPos = T.P.clone();
      });

      activeCourtyard = { grp, kit: kitObj, kitHalo, rainMat, birds: birdsState };

      setTimeout(() => {
        if (PX.on && PX.P.n === courtyardIdx) {
          document.body.classList.add('in-courtyard');
          // Force-hide the beige vintage photo-frame border via !important class so RM.frame() never restores it
          if (PX.frameEl) PX.frameEl.classList.add('courtyard-hide-frame');
          if (PX.exitBtn) {
            PX.exitBtn.textContent = '返回档案室（Esc）';
            PX.exitBtn.style.bottom = '14px';
            PX.exitBtn.style.right = '14px';
          }
          hud.hidden = false;
          applyTimeState(currentMode);
        }
      }, 60);

      return grp;
    }

    const courtyardIdx = PX.wt.length;
    PX.wt.push(buildCourtyardScene);

    const cleanupExit = () => {
      document.body.classList.remove('in-courtyard');
      if (PX.frameEl) PX.frameEl.classList.remove('courtyard-hide-frame');
      if (PX.exitBtn) {
        PX.exitBtn.textContent = '走出照片（Esc）';
        PX.exitBtn.style.bottom = '60px';
        PX.exitBtn.style.right = '26px';
      }
      hud.hidden = true;
      clipsMenu.hidden = true;
      sound.setRain(false);
      activeCourtyard = null;
    };
    const origLeave = PX.leave;
    PX.leave = function () {
      cleanupExit();
      return origLeave.apply(this, arguments);
    };
    new MutationObserver(() => {
      if (!document.body.classList.contains('inphoto') && activeCourtyard) cleanupExit();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    const sw = document.getElementById('sw');
    if (sw && !document.getElementById('btn-courtyard')) {
      const btn = document.createElement('button');
      btn.id = 'btn-courtyard';
      btn.textContent = '案发现场：暗红门后';
      btn.onclick = async () => {
        if (PX.on || PX.busy) return;
        if (!api.canEnter()) return;
        api.toast('正在打开「古塔别院 · 暗红门后的草坪」……');
        try { await ensureCourtyardModel(); } catch (err) {
          console.error(err);
          api.toast('庭院模型加载失败，请重试');
          return;
        }
        PX.enter(courtyardIdx, [-0.6, 1.5, 0.2, 2.2]);
      };
      sw.prepend(btn);
    }

    window.STORY = {
      enter: async (mode = 'morning', withCutscene = false) => {
        currentMode = mode;
        await ensureCourtyardModel();
        const go = () => PX.enter(courtyardIdx, [-0.6, 1.5, 0.2, 2.2]);
        if (withCutscene) cutscene.play('intro', go);
        else go();
      },
      setMode: applyTimeState,
      call: triggerBirdCall,
      cutscene: (k) => cutscene.play(k),
      cutscenes: CUTSCENES,
    };

    return true;
  }

  function boot() {
    if (!install()) setTimeout(boot, 120);
  }
  boot();
})();
