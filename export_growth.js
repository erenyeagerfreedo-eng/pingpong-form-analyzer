/*
 * 乒乓球动作复盘器 · 导出与成长趋势模块
 * 导出内容：
 *   1) 红绿拼接关键帧对照长图 (PNG)
 *   2) 慢放对比视频（可选关键帧 1.5s 定格字幕，WebM）
 *   3) 成长趋势汇总表与两张暖纸折线趋势图
 * 说明：保持纯前端零依赖、零模糊光晕，配色与主界面暖纸风格一致。
 */
(function () {
  "use strict";

  const PAL = {
    bg: "#f6f4ef",
    card: "#ffffff",
    paper: "#faf9f6",
    border: "rgba(28, 25, 23, 0.11)",
    text: "#1c1917",
    soft: "#44403c",
    muted: "#78716c",
    green: "#1f8a5b",
    greenSoft: "#f2faf6",
    red: "#c94a4a",
    redSoft: "#fdf4f4",
    amber: "#b57614",
    blue: "#2f6fb0"
  };

  const FONT_ZH = "'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', sans-serif";

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function dateStamp() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}${m}${day}`;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const src = String(text || "").replace(/\s+/g, " ").trim();
    if (!src) return [];
    const lines = [];
    let cur = "";
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ctx.measureText(cur + ch).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (maxLines && lines.length >= maxLines - 1) {
          let tail = src.slice(i);
          if (ctx.measureText(tail).width > maxW) {
            while (tail.length > 1 && ctx.measureText(tail + "…").width > maxW) {
              tail = tail.slice(0, -1);
            }
            tail += "…";
          }
          lines.push(tail);
          return lines;
        }
      } else {
        cur += ch;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function collectExportItems(api, scope) {
    const { DATA, state, frameToMs, getClipEvents, getFrameInt, getCoachInfo } = api;
    const clipL = DATA.clips[state.leftId];
    const clipR = DATA.clips[state.rightId];
    if (!clipL || !clipR) return [];
    const offR = api.getOffsetRight ? api.getOffsetRight() : 0;

    if (scope === "current") {
      const idxR = getFrameInt(clipR, state.playMs, offR);
      const info = getCoachInfo(clipL, clipR, state.playMs, idxR);
      return [{
        ms: Math.round(state.playMs),
        title: info.usrTitle || "当前帧对比",
        phase: info.phase || "",
        severity: info.severity || "",
        refTitle: info.refTitle || "标准做法",
        refDo: info.refDo || "",
        refWhy: info.refWhy || "",
        cause: info.usrCause || "",
        fix: info.usrFix || "",
        ev: info.ev || null
      }];
    }

    const evs = getClipEvents(clipR).filter((ev) => {
      if (scope === "severe") return ev.severity === "P0" || ev.severity === "P1";
      return true;
    });

    const items = [];
    for (const ev of evs) {
      const ms = frameToMs(clipR, ev.frame, offR);
      const info = getCoachInfo(clipL, clipR, ms, ev.frame);
      items.push({
        ms,
        title: ev.title || info.usrTitle || "关键帧诊断",
        phase: ev.phase || info.phase || "",
        severity: ev.severity || info.severity || "P1",
        refTitle: info.refTitle || ev.refTitle || "标准做法",
        refDo: info.refDo || ev.refDo || "",
        refWhy: info.refWhy || ev.refWhy || "",
        cause: ev.cause || info.usrCause || "",
        fix: ev.fix || info.usrFix || "",
        ev
      });
    }

    if (!items.length) {
      const info = getCoachInfo(clipL, clipR, 0, clipR.contactFrame);
      items.push({
        ms: 0,
        title: info.usrTitle || "触球 0ms 基准帧",
        phase: info.phase || "触球瞬间",
        severity: "",
        refTitle: info.refTitle || "标准做法",
        refDo: info.refDo || "",
        refWhy: info.refWhy || "",
        cause: info.usrCause || "",
        fix: info.usrFix || "",
        ev: null
      });
    }
    return items;
  }

  function sevLabel(sev) {
    if (sev === "P0") return { txt: "P0 极严重", bg: "#fbe9e9", fg: "#b42318", bd: "rgba(201,74,74,0.40)" };
    if (sev === "P1") return { txt: "P1 严重", bg: "#fdf0e6", fg: "#a84814", bd: "rgba(217,119,54,0.38)" };
    if (sev === "P2") return { txt: "P2 中等", bg: "#fcf4e3", fg: "#8c5608", bd: "rgba(181,118,20,0.36)" };
    return { txt: "当前帧", bg: "#edf4fb", fg: "#1e5a99", bd: "rgba(47,111,176,0.30)" };
  }

  function drawLabeledBox(ctx, x, y, w, h, bg, bd, label, labelColor, bodyLines, lineH) {
    rr(ctx, x, y, w, h, 8);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = bd;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = labelColor;
    ctx.font = `600 13px ${FONT_ZH}`;
    ctx.fillText(label, x + 12, y + 20);

    ctx.fillStyle = PAL.soft;
    ctx.font = `400 13px ${FONT_ZH}`;
    let ty = y + 40;
    for (const ln of bodyLines) {
      if (ty > y + h - 8) break;
      ctx.fillText(ln, x + 12, ty);
      ty += lineH;
    }
  }

  async function exportComparisonPNG(api, opts) {
    const scope = (opts && opts.scope) || "severe";
    const { DATA, state } = api;
    const clipL = DATA.clips[state.leftId];
    const clipR = DATA.clips[state.rightId];
    if (!clipL || !clipR) return { ok: false, error: "当前没有可导出的左右对比片段" };

    const items = collectExportItems(api, scope);
    if (!items.length) return { ok: false, error: "未找到符合条件的关键帧" };

    const W = 1200;
    const headerH = 96;
    const gap = 22;
    const cardH = 626;
    const padX = 28;
    const H = headerH + items.length * (cardH + gap) + 28;

    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const ctx = out.getContext("2d");

    // 暖纸背景
    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, W, H);

    // 顶部标题带
    ctx.fillStyle = PAL.card;
    ctx.fillRect(0, 0, W, headerH);
    ctx.strokeStyle = PAL.border;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, headerH - 0.5); ctx.lineTo(W, headerH - 0.5); ctx.stroke();

    ctx.fillStyle = PAL.text;
    ctx.font = `700 24px ${FONT_ZH}`;
    ctx.fillText("乒乓球动作关键帧红绿对比图", padX, 40);

    const scopeText = scope === "severe" ? "仅严重错误 (P0/P1)" : (scope === "all" ? "全部关键帧" : "当前定格帧");
    ctx.fillStyle = PAL.muted;
    ctx.font = `400 13.5px ${FONT_ZH}`;
    ctx.fillText(`绿框参考：${clipL.name}   ｜   红框对比：${clipR.name}   ｜   范围：${scopeText}（共 ${items.length} 张）`, padX, 70);

    // 复用离屏快照画布
    const snapW = 540;
    const snapH = 540;
    const snap = document.createElement("canvas");
    snap.width = snapW;
    snap.height = snapH;
    const boxSize = 440;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const cy = headerH + gap + i * (cardH + gap);
      const cw = W - padX * 2;

      rr(ctx, padX, cy, cw, cardH, 12);
      ctx.fillStyle = PAL.card;
      ctx.fill();
      ctx.strokeStyle = PAL.border;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 卡片头部
      const sv = sevLabel(it.severity);
      const msTxt = `${it.ms > 0 ? "+" : ""}${it.ms} ms`;
      rr(ctx, padX + 18, cy + 15, 84, 24, 6);
      ctx.fillStyle = sv.bg;
      ctx.fill();
      ctx.strokeStyle = sv.bd;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = sv.fg;
      ctx.font = `600 12px ${FONT_ZH}`;
      ctx.fillText(sv.txt, padX + 28, cy + 31.5);

      ctx.fillStyle = PAL.text;
      ctx.font = `700 17px ${FONT_ZH}`;
      ctx.fillText(`${i + 1}. ${it.title}`, padX + 114, cy + 33);

      ctx.fillStyle = PAL.blue;
      ctx.font = `600 13px ${FONT_ZH}`;
      const rightMeta = `${it.phase ? it.phase + " · " : ""}${msTxt}`;
      const rmW = ctx.measureText(rightMeta).width;
      ctx.fillText(rightMeta, padX + cw - rmW - 18, cy + 32);

      // 左右红绿快照并排（统一绿框=参考，红框=对比）
      const imgY = cy + 52;
      const imgGap = 24;
      const totalImgW = boxSize * 2 + imgGap;
      const leftX = padX + Math.round((cw - totalImgW) * 0.5);
      const rightX = leftX + boxSize + imgGap;

      api.renderSnapshot(snap, clipL, it.ms, "#38b882", false);
      ctx.drawImage(snap, leftX, imgY, boxSize, boxSize);
      ctx.strokeStyle = PAL.green;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(leftX + 1.5, imgY + 1.5, boxSize - 3, boxSize - 3);

      rr(ctx, leftX + 10, imgY + 10, 128, 24, 5);
      ctx.fillStyle = PAL.green;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 12px ${FONT_ZH}`;
      ctx.fillText("绿框 · 参考示范", leftX + 20, imgY + 26.5);

      api.renderSnapshot(snap, clipR, it.ms, "#e06262", true);
      ctx.drawImage(snap, rightX, imgY, boxSize, boxSize);
      ctx.strokeStyle = PAL.red;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(rightX + 1.5, imgY + 1.5, boxSize - 3, boxSize - 3);

      rr(ctx, rightX + 10, imgY + 10, 128, 24, 5);
      ctx.fillStyle = PAL.red;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 12px ${FONT_ZH}`;
      ctx.fillText("红框 · 当前动作", rightX + 20, imgY + 26.5);

      // 下方双栏文字说明
      const txtY = imgY + boxSize + 14;
      const txtH = cardH - (txtY - cy) - 16;
      const colW = Math.round((cw - 52) * 0.5);
      ctx.font = `400 13px ${FONT_ZH}`;
      const refBody = [
        ...wrapLines(ctx, `${it.refTitle ? it.refTitle + "：" : ""}${it.refDo}`, colW - 24, 2),
        ...wrapLines(ctx, it.refWhy ? `原理：${it.refWhy}` : "", colW - 24, 2)
      ];
      drawLabeledBox(
        ctx, padX + 18, txtY, colW, txtH,
        PAL.greenSoft, "rgba(31,138,91,0.28)",
        "标准做法与原理", PAL.green, refBody, 19
      );

      const usrBody = [
        ...wrapLines(ctx, it.cause ? `错因：${it.cause}` : "", colW - 24, 2),
        ...wrapLines(ctx, it.fix ? `改法：${it.fix}` : "", colW - 24, 2)
      ];
      drawLabeledBox(
        ctx, padX + 18 + colW + 16, txtY, colW, txtH,
        PAL.redSoft, "rgba(201,74,74,0.28)",
        "错因分析与改法", PAL.red, usrBody, 19
      );
    }

    const blob = await new Promise((resolve) => out.toBlob(resolve, "image/png"));
    if (!blob) return { ok: false, error: "生成 PNG 失败，请重试" };
    const filename = `乒乓球动作对比_${dateStamp()}.png`;
    triggerDownload(blob, filename);
    return { ok: true, count: items.length, filename };
  }

  function pickWebmMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm"
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return "";
  }

  function drawVideoFrame(ctx, snapL, snapR, clipL, clipR, curMs, W, H, freezeEv, freezeTitle) {
    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, W, H);

    // 顶栏
    ctx.fillStyle = PAL.card;
    ctx.fillRect(0, 0, W, 50);
    ctx.strokeStyle = PAL.border;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 49.5); ctx.lineTo(W, 49.5); ctx.stroke();

    ctx.fillStyle = PAL.text;
    ctx.font = `700 17px ${FONT_ZH}`;
    ctx.fillText("乒乓球动作慢放对比", 24, 31);

    const msTxt = `${curMs > 0 ? "+" : ""}${Math.round(curMs)} ms`;
    ctx.fillStyle = PAL.blue;
    ctx.font = `600 15px ${FONT_ZH}`;
    const mw = ctx.measureText(msTxt).width;
    ctx.fillText(msTxt, W - mw - 24, 31);

    const subHeader = `绿框：${clipL.name}   ｜   红框：${clipR.name}`;
    ctx.fillStyle = PAL.muted;
    ctx.font = `400 13px ${FONT_ZH}`;
    const shw = ctx.measureText(subHeader).width;
    ctx.fillText(subHeader, (W - shw) * 0.5, 30);

    // 左右画面
    const size = 500;
    const gap = 36;
    const xL = Math.round((W - size * 2 - gap) * 0.5);
    const xR = xL + size + gap;
    const yImg = 66;

    ctx.drawImage(snapL, xL, yImg, size, size);
    ctx.strokeStyle = PAL.green;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(xL + 1.5, yImg + 1.5, size - 3, size - 3);

    ctx.drawImage(snapR, xR, yImg, size, size);
    ctx.strokeStyle = PAL.red;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(xR + 1.5, yImg + 1.5, size - 3, size - 3);

    // 底部字幕带
    const barY = yImg + size + 16;
    const barH = H - barY - 14;
    if (freezeEv) {
      rr(ctx, 24, barY, W - 48, barH, 10);
      ctx.fillStyle = PAL.redSoft;
      ctx.fill();
      ctx.strokeStyle = PAL.red;
      ctx.lineWidth = 2;
      ctx.stroke();

      const sv = sevLabel(freezeEv.severity);
      ctx.fillStyle = sv.fg;
      ctx.font = `700 14px ${FONT_ZH}`;
      ctx.fillText(`定格 · ${sv.txt} · ${freezeTitle}`, 40, barY + 26);

      ctx.fillStyle = PAL.soft;
      ctx.font = `400 13.5px ${FONT_ZH}`;
      const line1 = wrapLines(ctx, `错因：${freezeEv.cause || ""}   改法：${freezeEv.fix || ""}`, W - 80, 2);
      if (line1[0]) ctx.fillText(line1[0], 40, barY + 50);
      if (line1[1]) ctx.fillText(line1[1], 40, barY + 70);
    } else {
      rr(ctx, 24, barY, W - 48, barH, 10);
      ctx.fillStyle = PAL.card;
      ctx.fill();
      ctx.strokeStyle = PAL.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = PAL.green;
      ctx.font = `600 14px ${FONT_ZH}`;
      ctx.fillText("绿框 = 参考示范", 44, barY + 34);
      ctx.fillStyle = PAL.red;
      ctx.fillText("红框 = 当前对比", 184, barY + 34);
      ctx.fillStyle = PAL.muted;
      ctx.font = `400 13.5px ${FONT_ZH}`;
      ctx.fillText("乒乓球动作复盘器 · 本地离线导出", W - 260, barY + 34);
    }
  }

  async function recordComparisonVideo(api, opts, onProgress) {
    const mime = pickWebmMime();
    if (!mime) {
      return { ok: false, error: "当前浏览器不支持 MediaRecorder WebM 录制，请使用新版 Chrome 或 Edge。" };
    }
    const { DATA, state, getClipEvents, frameToMs, getFrameInt } = api;
    const clipL = DATA.clips[state.leftId];
    const clipR = DATA.clips[state.rightId];
    if (!clipL || !clipR) return { ok: false, error: "当前没有可导出的左右对比片段" };

    const speed = Number((opts && opts.speed) || 0.25) || 0.25;
    const freezeOnErr = !(opts && opts.freezeOnErr === false);
    const signal = (opts && opts.signal) || { cancelled: false };
    const offR = api.getOffsetRight ? api.getOffsetRight() : 0;

    const W = 1280, H = 680, FPS = 30;
    const out = document.createElement("canvas");
    out.width = W;
    out.height = H;
    const ctx = out.getContext("2d");

    const snapL = document.createElement("canvas");
    snapL.width = 560; snapL.height = 560;
    const snapR = document.createElement("canvas");
    snapR.width = 560; snapR.height = 560;

    if (typeof out.captureStream !== "function") {
      return { ok: false, error: "当前浏览器不支持 canvas.captureStream 视频录制。" };
    }

    // 预生成时间轴步骤列表（正常慢放 + 严重错帧 1.5s 定格）
    const severeMap = new Map();
    if (freezeOnErr) {
      for (const ev of getClipEvents(clipR)) {
        if (ev.severity === "P0" || ev.severity === "P1") {
          severeMap.set(ev.frame, ev);
        }
      }
    }

    const startMs = state.rangeMinMs;
    const endMs = state.rangeMaxMs;
    const dtMs = (1000 / FPS) * speed;
    const steps = [];
    const seen = new Set();
    let prevIdx = -999;
    for (let ms = startMs; ms <= endMs; ms += dtMs) {
      const idx = getFrameInt(clipR, ms, offR);
      if (freezeOnErr && idx !== prevIdx && severeMap.has(idx) && !seen.has(idx)) {
        seen.add(idx);
        const ev = severeMap.get(idx);
        const exactMs = clamp(frameToMs(clipR, idx, offR), startMs, endMs);
        const freezeFrames = Math.round(FPS * 1.5);
        for (let f = 0; f < freezeFrames; f++) {
          steps.push({ ms: exactMs, ev });
        }
      }
      steps.push({ ms, ev: null });
      prevIdx = idx;
    }

    const stream = out.captureStream(FPS);
    const chunks = [];
    let recorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3800000 });
    } catch (_) {
      recorder = new MediaRecorder(stream);
    }
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = () => resolve();
    });
    recorder.start();

    const frameIntervalMs = 1000 / FPS;
    for (let i = 0; i < steps.length; i++) {
      if (signal.cancelled) break;
      const st = steps[i];
      const t0 = performance.now();
      api.renderSnapshot(snapL, clipL, st.ms, "#38b882", false);
      api.renderSnapshot(snapR, clipR, st.ms, "#e06262", true);
      drawVideoFrame(ctx, snapL, snapR, clipL, clipR, st.ms, W, H, st.ev, st.ev ? st.ev.title : "");
      if (onProgress) onProgress((i + 1) / steps.length, i + 1, steps.length);
      const wait = Math.max(4, frameIntervalMs - (performance.now() - t0));
      await new Promise((r) => setTimeout(r, wait));
    }

    if (recorder.state !== "inactive") recorder.stop();
    await donePromise;
    stream.getTracks().forEach((t) => t.stop());

    if (signal.cancelled) return { ok: false, cancelled: true };
    if (!chunks.length) return { ok: false, error: "录制结果为空，请重试" };
    const blob = new Blob(chunks, { type: mime.split(";")[0] || "video/webm" });
    const filename = `乒乓球动作慢放_${speed}x_${dateStamp()}.webm`;
    triggerDownload(blob, filename);
    return { ok: true, filename };
  }

  function drawTrendChart(canvas, rows, seriesList) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = PAL.paper;
    ctx.fillRect(0, 0, W, H);

    const padL = 42, padR = 20, padT = 22, padB = 28;
    const gW = W - padL - padR;
    const gH = H - padT - padB;

    const allVals = [];
    for (const s of seriesList) {
      if (s.baseline != null && Number.isFinite(s.baseline)) allVals.push(s.baseline);
      for (const r of rows) {
        const v = r[s.key];
        if (v != null && Number.isFinite(v)) allVals.push(v);
      }
    }

    if (!allVals.length) {
      ctx.fillStyle = PAL.muted;
      ctx.font = `400 12px ${FONT_ZH}`;
      ctx.fillText("暂无可绘制的骨骼量化数据（可先导入视频并运行 AI 追踪）", padL, H * 0.54);
      return;
    }

    let vMin = Math.min(...allVals);
    let vMax = Math.max(...allVals);
    const span = Math.max(4, vMax - vMin);
    vMin = Math.floor(vMin - span * 0.14);
    vMax = Math.ceil(vMax + span * 0.14);

    const yOf = (v) => padT + (1 - (v - vMin) / Math.max(1e-4, vMax - vMin)) * gH;
    const xOf = (i) => (rows.length <= 1 ? padL + gW * 0.5 : padL + (i / (rows.length - 1)) * gW);

    // 水平参考网格
    ctx.strokeStyle = "rgba(28, 25, 23, 0.08)";
    ctx.lineWidth = 1;
    ctx.fillStyle = PAL.muted;
    ctx.font = `400 10.5px ${FONT_ZH}`;
    for (let i = 0; i <= 2; i++) {
      const val = vMax - ((vMax - vMin) * i) / 2;
      const y = padT + (gH * i) / 2;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillText(`${Math.round(val)}`, 6, y + 3.5);
    }

    // 示范基准虚线 + 用户折线
    for (const s of seriesList) {
      if (s.baseline != null && Number.isFinite(s.baseline)) {
        const by = yOf(s.baseline);
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = s.color;
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(padL, by); ctx.lineTo(W - padR, by); ctx.stroke();
        ctx.restore();
      }

      const pts = [];
      for (let i = 0; i < rows.length; i++) {
        const v = rows[i][s.key];
        if (v != null && Number.isFinite(v)) pts.push({ x: xOf(i), y: yOf(v), v });
      }
      if (pts.length >= 2) {
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();
        ctx.restore();
      }
      for (const p of pts) {
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = s.color;
        ctx.font = `600 10.5px ${FONT_ZH}`;
        ctx.fillText(`${p.v}${s.unit}`, clamp(p.x - 12, padL, W - padR - 32), p.y - 8);
      }
    }

    // X 轴标签
    ctx.fillStyle = PAL.muted;
    ctx.font = `400 10.5px ${FONT_ZH}`;
    rows.forEach((r, i) => {
      const label = r.shortName.length > 10 ? r.shortName.slice(0, 10) + "…" : r.shortName;
      const x = xOf(i);
      const tw = ctx.measureText(label).width;
      ctx.fillText(label, clamp(x - tw * 0.5, padL, W - padR - tw), H - 8);
    });

    // 图例
    let lx = padL;
    ctx.font = `500 11px ${FONT_ZH}`;
    for (const s of seriesList) {
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(lx + 4, 10, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = PAL.soft;
      const txt = s.label + (s.baseline != null ? `（虚线=示范${s.baseline}${s.unit}）` : "");
      ctx.fillText(txt, lx + 12, 14);
      lx += ctx.measureText(txt).width + 28;
    }
  }

  function fmtCell(v, unit) {
    return v == null ? "—" : `${v}${unit}`;
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderGrowthTab(api, dom) {
    if (!dom || !dom.growthTable) return;
    const { DATA, state, computeMetrics } = api;
    const baseClip = DATA.clips[state.leftId] || null;
    const baseM = baseClip ? computeMetrics(baseClip.id) : {};

    const userClips = Object.values(DATA.clips).filter((c) => !c.isDemo);
    const rows = userClips.map((c) => {
      const m = computeMetrics(c.id) || {};
      return {
        id: c.id,
        name: c.name,
        shortName: c.name.replace(/^我的(动作)?\s*[·・-]?\s*/, "").trim() || c.name,
        fps: api.getClipFps(c),
        headDrop: m.headDrop,
        elbowGap: m.elbowGap,
        kneeAngle: m.kneeAngle,
        pauseMs: m.pauseMs,
        peakMs: m.peakMs
      };
    });

    if (dom.growthHint) {
      if (rows.length === 0) {
        dom.growthHint.textContent = "目前尚未加入个人练习视频，点击顶部「导入新视频」即可自动记录成长对比。";
      } else if (rows.length === 1) {
        dom.growthHint.textContent = `当前仅 1 期个人练习，已与参考基准「${baseClip ? baseClip.name : "—"}」（虚线）对照。再导入新一期视频后将自动连成进步折线；点击任意行可切换主舞台对比视频。`;
      } else {
        dom.growthHint.textContent = `共汇总 ${rows.length} 期个人练习，虚线为当前左侧参考「${baseClip ? baseClip.name : "—"}」。点击表格任意一行即可快速切换到该期动作复盘。`;
      }
    }

    const baseRowHtml = baseClip ? `
      <tr class="is-base">
        <td><span class="badge green">参考基准</span> ${escapeHtml(baseClip.name)}</td>
        <td>${fmtCell(baseM.headDrop, "%")}</td>
        <td>${fmtCell(baseM.elbowGap, "%")}</td>
        <td>${fmtCell(baseM.kneeAngle, "°")}</td>
        <td>${fmtCell(baseM.pauseMs, "ms")}</td>
        <td>${baseM.peakMs == null ? "—" : `${baseM.peakMs > 0 ? "+" : ""}${baseM.peakMs}ms`}</td>
      </tr>` : "";

    const userRowsHtml = rows.map((r) => `
      <tr class="growth-row ${r.id === state.rightId ? "is-cur" : ""}" data-clip-id="${escapeHtml(r.id)}" title="点击切换主舞台右侧对比动作">
        <td><span class="dot r" style="margin-right:5px;"></span>${escapeHtml(r.name)}</td>
        <td>${fmtCell(r.headDrop, "%")}</td>
        <td>${fmtCell(r.elbowGap, "%")}</td>
        <td>${fmtCell(r.kneeAngle, "°")}</td>
        <td>${fmtCell(r.pauseMs, "ms")}</td>
        <td>${r.peakMs == null ? "—" : `${r.peakMs > 0 ? "+" : ""}${r.peakMs}ms`}</td>
      </tr>`).join("");

    dom.growthTable.innerHTML = `
      <table class="growth-table">
        <thead>
          <tr>
            <th>片段名称（点击切换对比）</th>
            <th>头部起伏 ↓</th>
            <th>肘肩差 ↑</th>
            <th>准备膝角 ↓</th>
            <th>低点停顿 ↓</th>
            <th>腕速峰值时刻</th>
          </tr>
        </thead>
        <tbody>
          ${baseRowHtml}
          ${userRowsHtml || `<tr><td colspan="6" class="sub" style="text-align:center;padding:12px;">暂无个人练习片段</td></tr>`}
        </tbody>
      </table>`;

    dom.growthTable.querySelectorAll(".growth-row").forEach((tr) => {
      tr.addEventListener("click", () => {
        const id = tr.dataset.clipId;
        if (id && api.selectRightClip) api.selectRightClip(id);
      });
    });

    drawTrendChart(dom.growthChart1, rows, [
      { key: "headDrop", label: "头部起伏", unit: "%", color: PAL.red, baseline: baseM.headDrop },
      { key: "elbowGap", label: "肘肩差", unit: "%", color: PAL.green, baseline: baseM.elbowGap }
    ]);

    drawTrendChart(dom.growthChart2, rows, [
      { key: "kneeAngle", label: "准备膝角", unit: "°", color: PAL.blue, baseline: baseM.kneeAngle },
      { key: "pauseMs", label: "低点停顿", unit: "ms", color: PAL.amber, baseline: baseM.pauseMs }
    ]);
  }

  window.PINGPONG_EXPORT = {
    exportComparisonPNG,
    recordComparisonVideo,
    renderGrowthTab
  };
})();
