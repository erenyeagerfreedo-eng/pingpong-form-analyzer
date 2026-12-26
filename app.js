(function () {
  "use strict";

  const DATA = window.PINGPONG_DATA || { fps: 30, width: 720, height: 720, clips: {} };
  const JOINTS = [
    "head", "lShoulder", "rShoulder", "lElbow", "rElbow",
    "lWrist", "rWrist", "lHip", "rHip", "lKnee", "rKnee", "lAnkle", "rAnkle"
  ];
  const BONES = [
    ["lShoulder", "rShoulder", false],
    ["lShoulder", "lElbow", false],
    ["lElbow", "lWrist", false],
    ["rShoulder", "rElbow", true],
    ["rElbow", "rWrist", true],
    ["lShoulder", "lHip", false],
    ["rShoulder", "rHip", false],
    ["lHip", "rHip", false],
    ["lHip", "lKnee", false],
    ["lKnee", "lAnkle", false],
    ["rHip", "rKnee", false],
    ["rKnee", "rAnkle", false]
  ];

  const $ = (id) => document.getElementById(id);
  const el = {
    selLeft: $("selLeft"),
    selRight: $("selRight"),
    selSkill: $("selSkill"),
    selHand: $("selHand"),
    videoUpload: $("videoUpload"),
    sourceBadgeTop: $("sourceBadgeTop"),
    chkTrail: $("chkTrail"),
    chkSkel: $("chkSkel"),
    chkHead: $("chkHead"),
    chkElbow: $("chkElbow"),
    chkBlend: $("chkBlend"),
    chkPause: $("chkPause"),
    pauseScope: $("pauseScope"),
    pauseDur: $("pauseDur"),
    sideStage: $("sideStage"),
    ghostStage: $("ghostStage"),
    canvasL: $("canvasL"),
    canvasR: $("canvasR"),
    canvasGhost: $("canvasGhost"),
    lblLeft: $("lblLeft"),
    lblRight: $("lblRight"),
    metaLeft: $("metaLeft"),
    metaRight: $("metaRight"),
    statusLeft: $("statusLeft"),
    statusRight: $("statusRight"),
    diagCardRef: $("diagCardRef"),
    diagCardUsr: $("diagCardUsr"),
    diagProgRef: $("diagProgRef"),
    diagProgUsr: $("diagProgUsr"),
    coachRefPhase: $("coachRefPhase"),
    coachRefTitle: $("coachRefTitle"),
    coachRefText: $("coachRefText"),
    coachRefWhy: $("coachRefWhy"),
    severityBadge: $("severityBadge"),
    phaseTag: $("phaseTag"),
    coachUsrTitle: $("coachUsrTitle"),
    coachUsrCause: $("coachUsrCause"),
    coachUsrFix: $("coachUsrFix"),
    freezeActions: $("freezeActions"),
    btnResumeNow: $("btnResumeNow"),
    btnLockFreeze: $("btnLockFreeze"),
    ghostRefTitle: $("ghostRefTitle"),
    ghostRefText: $("ghostRefText"),
    ghostUsrTitle: $("ghostUsrTitle"),
    ghostUsrText: $("ghostUsrText"),
    btnExportClip: $("btnExportClip"),
    btnOpenExport: $("btnOpenExport"),
    exportModal: $("exportModal"),
    btnExpClose: $("btnExpClose"),
    expPngScope: $("expPngScope"),
    btnExpPng: $("btnExpPng"),
    expVidSpeed: $("expVidSpeed"),
    chkExpFreeze: $("chkExpFreeze"),
    btnExpVid: $("btnExpVid"),
    btnExpVidCancel: $("btnExpVidCancel"),
    expProgTrack: $("expProgTrack"),
    expProgFill: $("expProgFill"),
    expStatus: $("expStatus"),
    growthHint: $("growthHint"),
    growthTable: $("growthTable"),
    growthChart1: $("growthChart1"),
    growthChart2: $("growthChart2"),
    gAlpha: $("gAlpha"),
    gOffX: $("gOffX"),
    gOffY: $("gOffY"),
    gScale: $("gScale"),
    btnGhostReset: $("btnGhostReset"),
    btnPlay: $("btnPlay"),
    btnPrev: $("btnPrev"),
    btnNext: $("btnNext"),
    btnPrevErr: $("btnPrevErr"),
    btnNextErr: $("btnNextErr"),
    btnContact: $("btnContact"),
    timeBadge: $("timeBadge"),
    pauseBadge: $("pauseBadge"),
    btnToggleFine: $("btnToggleFine"),
    fineBar: $("fineBar"),
    timeline: $("timeline"),
    bookmarkBar: $("bookmarkBar"),
    offLeft: $("offLeft"),
    offRight: $("offRight"),
    chkAB: $("chkAB"),
    abStart: $("abStart"),
    abEnd: $("abEnd"),
    chkBeep: $("chkBeep"),
    caveatBanner: $("caveatBanner"),
    metricsGrid: $("metricsGrid"),
    sparkHead: $("sparkHead"),
    sparkSpeed: $("sparkSpeed"),
    btnRunAI: $("btnRunAI"),
    sourceBadge: $("sourceBadge"),
    btnUsePreset: $("btnUsePreset"),
    aiProgTrack: $("aiProgTrack"),
    aiProgFill: $("aiProgFill"),
    aiStatus: $("aiStatus"),
    taskUpload: $("taskUpload"),
    aiError: $("aiError"),
    importModal: $("importModal"),
    impVideo: $("impVideo"),
    btnAudioDetect: $("btnAudioDetect"),
    impAudioStatus: $("impAudioStatus"),
    impHitList: $("impHitList"),
    impSeek: $("impSeek"),
    impTimeLbl: $("impTimeLbl"),
    impZoom: $("impZoom"),
    impZoomLbl: $("impZoomLbl"),
    impDur: $("impDur"),
    impFps: $("impFps"),
    impName: $("impName"),
    impNote: $("impNote"),
    btnImpCancel: $("btnImpCancel"),
    btnImpExtract: $("btnImpExtract")
  };

  const state = {
    leftId: DATA.clips.malong ? "malong" : Object.keys(DATA.clips)[0],
    rightId: DATA.clips.user ? "user" : Object.keys(DATA.clips)[0],
    mode: "side",
    skill: "fh_loop",
    hand: "right",
    rangeMinMs: -700,
    rangeMaxMs: 500,
    playMs: 0, // 统一按真实毫秒同步，随片段时长自动扩展
    playing: false,
    speed: 0.25,
    images: {},
    loadGen: {},
    presetPoses: {},
    aiPoses: {},
    aiWorldPoses: {},
    zoom: { preset: "full", scale: 1, panX: 0, panY: 0 },
    useAI: false,
    localTaskUrl: null,
    pauseUntil: 0,
    freezeHold: false,
    freezeDuration: 2500,
    lastPausedKey: "",
    lastTickInt: null,
    lastCoachKey: "",
    lastBmInt: null,
    metricsCache: null,
    sparkCache: { head: null, speed: null },
    rafId: null,
    lastTs: 0,
    renderQueued: false,
    audioCtx: null
  };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function smoothstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function getClipFps(clip) {
    return (clip && clip.fps) || DATA.fps || 20;
  }

  function frameToMs(clip, frameIdx, offset) {
    if (!clip) return 0;
    return Math.round(((frameIdx - clip.contactFrame - (Number(offset) || 0)) / getClipFps(clip)) * 1000);
  }

  function ensureFrameImg(clip, idx) {
    if (!clip || !clip.frames || idx < 0 || idx >= clip.frames.length) return null;
    let imgArr = state.images[clip.id];
    if (!imgArr) {
      imgArr = new Array(clip.frames.length).fill(null);
      state.images[clip.id] = imgArr;
    }
    if (imgArr[idx]) return imgArr[idx];
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (state.images[clip.id] === imgArr) requestRender();
    };
    img.src = clip.frames[idx];
    imgArr[idx] = img;
    return img;
  }

  function preloadClip(clip) {
    if (!clip) return;
    if (!state.presetPoses[clip.id]) {
      state.presetPoses[clip.id] = interpolateClipAnchors(clip);
    }
    if (state.images[clip.id]) return;

    const n = clip.frames.length;
    const imgArr = new Array(n).fill(null);
    state.images[clip.id] = imgArr;
    const gen = (state.loadGen[clip.id] = (state.loadGen[clip.id] || 0) + 1);

    // 优先解码首屏与触球附近 4 帧，确保 <15ms 立即可看
    const priority = [
      clamp(clip.contactFrame || 0, 0, n - 1),
      0,
      clamp((clip.contactFrame || 0) + 4, 0, n - 1),
      clamp((clip.contactFrame || 0) - 8, 0, n - 1)
    ];
    const seen = new Set();
    for (const idx of priority) {
      if (seen.has(idx)) continue;
      seen.add(idx);
      ensureFrameImg(clip, idx);
    }

    // 其余帧分批渐进解码（每批 6 帧，间隔 16ms），防止瞬时 GPU/内存峰值
    const queue = [];
    for (let i = 0; i < n; i++) {
      if (!seen.has(i)) queue.push(i);
    }
    let cursor = 0;
    const BATCH = 6;
    const pump = () => {
      if (state.loadGen[clip.id] !== gen || state.images[clip.id] !== imgArr) return;
      const end = Math.min(queue.length, cursor + BATCH);
      for (; cursor < end; cursor++) {
        ensureFrameImg(clip, queue[cursor]);
      }
      if (cursor < queue.length) {
        setTimeout(pump, 16);
      }
    };
    if (queue.length) setTimeout(pump, 16);
  }

  // 仅保留当前左右 2 段视频的解码缓存，切换时立刻中止旧波次并释放像素内存
  function activateActiveClips() {
    const keep = new Set([state.leftId, state.rightId]);
    for (const id of Object.keys(state.images)) {
      if (!keep.has(id)) {
        state.loadGen[id] = (state.loadGen[id] || 0) + 1;
        const arr = state.images[id];
        if (Array.isArray(arr)) {
          for (const img of arr) {
            if (img) {
              img.onload = null;
              img.onerror = null;
              try { img.src = ""; } catch (_) {}
            }
          }
        }
        delete state.images[id];
      }
    }
    if (DATA.clips[state.leftId]) preloadClip(DATA.clips[state.leftId]);
    if (DATA.clips[state.rightId]) preloadClip(DATA.clips[state.rightId]);
  }

  function interpolateClipAnchors(clip) {
    const n = clip.frames.length;
    if (!clip.anchors) return new Array(n).fill(null);
    const keys = Object.keys(clip.anchors).map(Number).sort((a, b) => a - b);
    if (!keys.length) return new Array(n).fill(null);
    const out = [];
    for (let i = 0; i < n; i++) {
      let k0 = keys[0], k1 = keys[keys.length - 1];
      for (const k of keys) {
        if (k <= i) k0 = k;
        if (k >= i) { k1 = k; break; }
      }
      const p0 = clip.anchors[String(k0)];
      const p1 = clip.anchors[String(k1)];
      const s = k1 === k0 ? 0 : smoothstep((i - k0) / (k1 - k0));
      const pose = {};
      for (const j of JOINTS) {
        if (p0[j] && p1[j]) {
          pose[j] = [
            p0[j][0] + (p1[j][0] - p0[j][0]) * s,
            p0[j][1] + (p1[j][1] - p0[j][1]) * s
          ];
        }
      }
      out.push(pose);
    }
    return out;
  }

  function getPoses(clipId) {
    if (state.useAI && state.aiPoses[clipId]) return state.aiPoses[clipId];
    return state.presetPoses[clipId] || [];
  }

  function getReadyIdx(clip) {
    return clip && clip.id === "malong" ? Math.min(Math.round(0.2 * getClipFps(clip)), clip.frames.length - 1) : 0;
  }

  function getBodyHeight(poses, clip) {
    if (!poses || !poses.length) return 0.65;
    const rIdx = getReadyIdx(clip);
    const p = poses[rIdx] || poses.find(Boolean);
    if (!p || !p.head || !p.lAnkle || !p.rAnkle) return 0.65;
    const ankleY = (p.lAnkle[1] + p.rAnkle[1]) * 0.5;
    return Math.max(0.25, ankleY - p.head[1]);
  }

  function getFrameFloat(clip, ms, offset) {
    if (!clip) return 0;
    const f = clip.contactFrame + (ms / 1000) * getClipFps(clip) + (Number(offset) || 0);
    return clamp(f, 0, clip.frames.length - 1);
  }

  function getFrameInt(clip, ms, offset) {
    return Math.round(getFrameFloat(clip, ms, offset));
  }

  function samplePose(poses, idxFloat) {
    if (!poses || !poses.length) return null;
    const maxI = poses.length - 1;
    const clamped = clamp(idxFloat, 0, maxI);
    const i0 = Math.floor(clamped);
    const i1 = Math.min(maxI, i0 + 1);
    const frac = clamped - i0;
    const p0 = poses[i0];
    const p1 = poses[i1];
    if (!p0 && !p1) return null;
    if (!p0 || frac < 0.001) return p0 || p1;
    if (!p1 || frac > 0.999) return p1;
    const out = {};
    for (const j of JOINTS) {
      if (p0[j] && p1[j]) {
        out[j] = [
          p0[j][0] + (p1[j][0] - p0[j][0]) * frac,
          p0[j][1] + (p1[j][1] - p0[j][1]) * frac
        ];
      } else {
        out[j] = p0[j] || p1[j] || undefined;
      }
    }
    return out;
  }

  function getHitJoints() {
    const isLeft = state.hand === "left";
    return {
      isLeft,
      sideTxt: isLeft ? "左" : "右",
      shoulder: isLeft ? "lShoulder" : "rShoulder",
      elbow: isLeft ? "lElbow" : "rElbow",
      wrist: isLeft ? "lWrist" : "rWrist"
    };
  }

  function updateTimeRange() {
    const clipL = DATA.clips[state.leftId];
    const clipR = DATA.clips[state.rightId];
    const offL = Number(el.offLeft.value) || 0;
    const offR = Number(el.offRight.value) || 0;
    const mins = [], maxs = [];
    for (const [c, off] of [[clipL, offL], [clipR, offR]]) {
      if (!c || !c.frames || !c.frames.length) continue;
      mins.push(frameToMs(c, 0, off));
      maxs.push(frameToMs(c, c.frames.length - 1, off));
    }
    state.rangeMinMs = mins.length ? Math.min(-700, ...mins) : -700;
    state.rangeMaxMs = maxs.length ? Math.max(500, ...maxs) : 500;
    el.timeline.min = String(state.rangeMinMs);
    el.timeline.max = String(state.rangeMaxMs);
    el.abStart.min = String(state.rangeMinMs);
    el.abStart.max = String(state.rangeMaxMs - 100);
    el.abEnd.min = String(state.rangeMinMs + 100);
    el.abEnd.max = String(state.rangeMaxMs);
    state.playMs = clamp(state.playMs, state.rangeMinMs, state.rangeMaxMs);
  }

  function getClipEvents(clip) {
    if (!clip || state.skill === "free") return [];
    // 优先读取独立片段文件 clips/*.js 自带的结构化 events 数组
    if (Array.isArray(clip.events) && clip.events.length) {
      return clip.events.slice().sort((a, b) => a.frame - b.frame);
    }
    const base = (clip.annotations || []).map((a) => ({
      frame: a.frame,
      severity: a.color === "#f59e0b" ? "P2" : "P1",
      phase: a.title,
      title: a.title,
      target: a.target,
      color: a.color || "#c94a4a",
      cause: a.text,
      fix: "对比左侧示范动作，重点观察对应部位的位置与发力顺序。",
      refTitle: "",
      refDo: "",
      refWhy: ""
    }));
    // 无手工 events 的新导入视频：跑过 AI 后自动调用本地规则诊断
    if (state.useAI && state.aiPoses[clip.id] && window.PINGPONG_PRO && window.PINGPONG_PRO.buildAutoAIEvents) {
      const autoEvs = window.PINGPONG_PRO.buildAutoAIEvents(state.aiPoses[clip.id], clip, {
        hand: state.hand,
        skill: state.skill
      });
      const existing = new Set(base.map((e) => e.frame));
      for (const ae of autoEvs) {
        if (!existing.has(ae.frame)) base.push(ae);
      }
    }
    return base.sort((a, b) => a.frame - b.frame);
  }

  function shouldFreezeEvent(ev) {
    if (!ev || !el.chkPause.checked) return false;
    const scope = el.pauseScope ? el.pauseScope.value : "severe";
    if (scope === "all") return true;
    return ev.severity === "P0" || ev.severity === "P1";
  }

  function getEventRelativeMs(onlySevere) {
    const clipR = DATA.clips[state.rightId];
    if (!clipR) return [];
    const offR = Number(el.offRight.value) || 0;
    return getClipEvents(clipR)
      .filter((ev) => !onlySevere || ev.severity === "P0" || ev.severity === "P1")
      .map((ev) => frameToMs(clipR, ev.frame, offR))
      .filter((ms) => ms >= state.rangeMinMs && ms <= state.rangeMaxMs)
      .sort((a, b) => a - b);
  }

  function setStatusPill(node, show, text, cls) {
    if (!node) return;
    if (!show) {
      node.classList.add("hidden");
      return;
    }
    node.className = `badge ${cls}`;
    node.textContent = text;
  }

  function drawDarkGrid(ctx, W, H) {
    const step = Math.round(W / 12);
    ctx.fillStyle = "#f2efe9";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(28, 25, 23, 0.07)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = step; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
  }

  function getDrawable(clipId, idx) {
    const clip = DATA.clips[clipId];
    const arr = state.images[clipId];
    if (!arr || !clip) return null;
    let img = arr[idx];
    if (!img) img = ensureFrameImg(clip, idx);
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function drawFrameImage(ctx, clipId, idxFloat, W, H) {
    const maxI = (state.images[clipId] || []).length - 1;
    if (maxI < 0) return;
    const clamped = clamp(idxFloat, 0, maxI);
    const useBlend = el.chkBlend.checked && state.playing && state.speed < 1 && !state.freezeHold && state.pauseUntil <= performance.now();

    if (!useBlend) {
      const src = getDrawable(clipId, Math.round(clamped));
      if (src) ctx.drawImage(src, 0, 0, W, H);
      else { ctx.fillStyle = "#ebe8e0"; ctx.fillRect(0, 0, W, H); }
      return;
    }

    const i0 = Math.floor(clamped);
    const i1 = Math.min(maxI, i0 + 1);
    const frac = clamped - i0;
    const src0 = getDrawable(clipId, i0);
    const src1 = getDrawable(clipId, i1);
    if (src0) ctx.drawImage(src0, 0, 0, W, H);
    else { ctx.fillStyle = "#ebe8e0"; ctx.fillRect(0, 0, W, H); }
    if (src1 && i1 !== i0 && frac > 0.02) {
      ctx.save();
      ctx.globalAlpha = smoothstep(frac);
      ctx.drawImage(src1, 0, 0, W, H);
      ctx.restore();
    }
  }

  function drawLaserTrail(ctx, poses, clip, idxFloat, curPose, W, H, rgb) {
    if (!poses.length) return;
    const kScale = W / 480;
    const fps = getClipFps(clip);
    const tailFrames = Math.round(0.65 * fps);
    const endInt = Math.floor(idxFloat);
    const startI = Math.max(0, endInt - tailFrames);
    const pts = [];
    const hit = getHitJoints();
    for (let i = startI; i <= endInt; i++) {
      if (poses[i] && poses[i][hit.wrist]) {
        pts.push({ x: poses[i][hit.wrist][0] * W, y: poses[i][hit.wrist][1] * H });
      }
    }
    if (curPose && curPose[hit.wrist]) {
      const tip = { x: curPose[hit.wrist][0] * W, y: curPose[hit.wrist][1] * H };
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(tip.x - last.x, tip.y - last.y) > 0.8) {
        pts.push(tip);
      }
    }
    if (pts.length < 2) return;

    const onLight = state.mode === "skel";
    ctx.save();
    ctx.globalCompositeOperation = onLight ? "source-over" : "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let k = 1; k < pts.length; k++) {
      const p0 = pts[k - 1];
      const p1 = pts[k];
      const prog = k / (pts.length - 1);
      const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y) / kScale;
      const baseW = clamp(2.0 + dist * 0.08 * (fps / 20), 2.0, 7.8) * (0.4 + 0.6 * prog) * kScale;

      const traceSeg = () => {
        ctx.beginPath();
        if (k >= 2) {
          const pmPrevX = (pts[k - 2].x + p0.x) * 0.5;
          const pmPrevY = (pts[k - 2].y + p0.y) * 0.5;
          const pmCurX = (p0.x + p1.x) * 0.5;
          const pmCurY = (p0.y + p1.y) * 0.5;
          ctx.moveTo(pmPrevX, pmPrevY);
          ctx.quadraticCurveTo(p0.x, p0.y, pmCurX, pmCurY);
          if (k === pts.length - 1) ctx.lineTo(p1.x, p1.y);
        } else {
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
        }
      };

      // 第 1 层：宽外晕
      traceSeg();
      ctx.strokeStyle = `rgba(${rgb}, ${(0.14 + 0.14 * prog).toFixed(2)})`;
      ctx.lineWidth = baseW * 2.55;
      ctx.stroke();

      // 第 2 层：饱和主光带
      traceSeg();
      ctx.strokeStyle = `rgba(${rgb}, ${(0.34 + 0.58 * prog).toFixed(2)})`;
      ctx.lineWidth = baseW * 1.05;
      ctx.stroke();

      // 第 3 层：高亮白芯
      traceSeg();
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.22 + 0.68 * prog).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.1, baseW * 0.34);
      ctx.stroke();
    }

    // 历史轨迹节拍微点
    for (let k = 0; k < pts.length - 1; k++) {
      const prog = (k + 1) / pts.length;
      ctx.fillStyle = `rgba(${rgb}, ${(0.25 + 0.45 * prog).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pts[k].x, pts[k].y, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 末端三层同心光斑
    const tip = pts[pts.length - 1];
    ctx.fillStyle = `rgba(${rgb}, 0.24)`;
    ctx.beginPath(); ctx.arc(tip.x, tip.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(${rgb}, 0.72)`;
    ctx.beginPath(); ctx.arc(tip.x, tip.y, 6.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(tip.x, tip.y, 3.0, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function drawLightSkeleton(ctx, pose, W, H, themeColor, rgb) {
    if (!pose) return;
    const isSkelMode = state.mode === "skel";
    ctx.save();
    ctx.lineCap = "round";

    // 轻量脊柱中线
    if (pose.lShoulder && pose.rShoulder && pose.lHip && pose.rHip) {
      const msx = (pose.lShoulder[0] + pose.rShoulder[0]) * 0.5 * W;
      const msy = (pose.lShoulder[1] + pose.rShoulder[1]) * 0.5 * H;
      const mhx = (pose.lHip[0] + pose.rHip[0]) * 0.5 * W;
      const mhy = (pose.lHip[1] + pose.rHip[1]) * 0.5 * H;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isSkelMode ? "rgba(41, 37, 36, 0.42)" : "rgba(248, 250, 252, 0.38)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      if (pose.head) { ctx.moveTo(pose.head[0] * W, pose.head[1] * H); ctx.lineTo(msx, msy); }
      else ctx.moveTo(msx, msy);
      ctx.lineTo(mhx, mhy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const hit = getHitJoints();
    const isHitEdge = (a, b) => (a === hit.shoulder && b === hit.elbow) || (a === hit.elbow && b === hit.wrist);

    // 躯干/下肢/非持拍臂：低透明度细线不遮挡主体
    for (const [a, b] of BONES) {
      if (isHitEdge(a, b) || !pose[a] || !pose[b]) continue;
      ctx.strokeStyle = `rgba(${rgb}, ${isSkelMode ? 0.72 : 0.42})`;
      ctx.lineWidth = isSkelMode ? 2.4 : 1.8;
      ctx.beginPath();
      ctx.moveTo(pose[a][0] * W, pose[a][1] * H);
      ctx.lineTo(pose[b][0] * W, pose[b][1] * H);
      ctx.stroke();
    }

    // 持拍臂：双层高光实线
    for (const [a, b] of BONES) {
      if (!isHitEdge(a, b) || !pose[a] || !pose[b]) continue;
      const ax = pose[a][0] * W, ay = pose[a][1] * H;
      const bx = pose[b][0] * W, by = pose[b][1] * H;
      ctx.strokeStyle = `rgba(${rgb}, 0.28)`;
      ctx.lineWidth = 8.5;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();

      ctx.strokeStyle = themeColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }

    // 关节点
    for (const j of JOINTS) {
      if (!pose[j]) continue;
      const x = pose[j][0] * W, y = pose[j][1] * H;
      const isArm = j === hit.shoulder || j === hit.elbow || j === hit.wrist;
      const r = j === "head" ? 4.4 : (isArm ? 4.2 : 2.6);
      ctx.fillStyle = isArm ? themeColor : `rgba(${rgb}, ${isSkelMode ? 0.85 : 0.55})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      if (isArm || j === "head") {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCleanHeadLine(ctx, poses, clip, pose, W, H) {
    if (!pose || !pose.head) return;
    const bodyH = getBodyHeight(poses, clip);
    const rPose = poses[getReadyIdx(clip)] || pose;
    const baseY = clamp((rPose.head[1] - 0.055) * H, 10, H - 20);
    const curY = clamp((pose.head[1] - 0.055) * H, 10, H - 20);
    const diffPx = curY - baseY;
    const diffPct = Math.round((Math.abs(diffPx) / (bodyH * H)) * 100);
    const bad = diffPct > 12;

    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = "rgba(186, 212, 240, 0.56)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(12, baseY); ctx.lineTo(W - 12, baseY); ctx.stroke();
    ctx.setLineDash([]);

    const hx = pose.head[0] * W;
    if (Math.abs(diffPx) > 4) {
      ctx.strokeStyle = bad ? "#e87979" : "#7ab0e8";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(hx, baseY); ctx.lineTo(hx, curY); ctx.stroke();
    }

    // 右侧极简数字标尺
    const txt = `${diffPx >= 0 ? "↓" : "↑"}${diffPct}%`;
    ctx.font = "600 10.5px 'Microsoft YaHei', sans-serif";
    const tw = ctx.measureText(txt).width + 10;
    const px = W - tw - 10;
    const py = clamp(baseY - 9, 4, H - 22);
    roundRect(ctx, px, py, tw, 17, 5);
    ctx.fillStyle = bad ? "rgba(176, 62, 62, 0.84)" : "rgba(24, 26, 30, 0.78)";
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(txt, px + 5, py + 12.2);
    ctx.restore();
  }

  function drawCleanElbowAlert(ctx, clip, idxFloat, pose, W, H, statusEl) {
    const hit = getHitJoints();
    if (state.skill === "free" || state.skill === "serve" || !pose || !pose[hit.shoulder] || !pose[hit.elbow]) {
      setStatusPill(statusEl, false);
      return;
    }
    const rel = ((idxFloat - clip.contactFrame) / getClipFps(clip)) * 1000;
    const inPhase = rel >= -80 && rel <= 280;
    const isAlert = pose[hit.elbow][1] <= pose[hit.shoulder][1] + 0.04;
    if (!inPhase && !isAlert) {
      setStatusPill(statusEl, false);
      return;
    }

    const sy = pose[hit.shoulder][1] * H;
    const ey = pose[hit.elbow][1] * H;
    const ex = pose[hit.elbow][0] * W;
    const sx = pose[hit.shoulder][0] * W;

    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = isAlert ? "rgba(224, 98, 98, 0.88)" : "rgba(217, 160, 67, 0.45)";
    ctx.lineWidth = isAlert ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.moveTo(Math.max(10, Math.min(sx, ex) - 44), sy);
    ctx.lineTo(Math.min(W - 10, Math.max(sx, ex) + 44), sy);
    ctx.stroke();
    ctx.setLineDash([]);

    if (isAlert) {
      const pulse = 1 + 0.14 * Math.sin(performance.now() * 0.01);
      ctx.strokeStyle = "rgba(224, 98, 98, 0.34)";
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(ex, ey, 14 * pulse, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = "#f0a6a6";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(ex, ey, 10.5, 0, Math.PI * 2); ctx.stroke();
      setStatusPill(statusEl, true, "架肘 / 耸肩", "red");
    } else if (inPhase) {
      setStatusPill(statusEl, true, "肘低于肩", "green");
    }
    ctx.restore();
  }

  function drawTargetRing(ctx, ann, pose, W, H) {
    if (!ann || !pose || !ann.target || !pose[ann.target]) return;
    const tx = pose[ann.target][0] * W;
    const ty = pose[ann.target][1] * H;
    const color = ann.color || "#ef4444";
    const pulse = 1 + 0.12 * Math.sin(performance.now() * 0.008);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(tx, ty, 17 * pulse, 0, Math.PI * 2); ctx.stroke();

    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty, 12, 0, Math.PI * 2); ctx.stroke();

    // 十字小刻度，绝不遮挡肢体
    const ticks = [[0, -16, 0, -9], [0, 9, 0, 16], [-16, 0, -9, 0], [9, 0, 16, 0]];
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of ticks) {
      ctx.moveTo(tx + x1, ty + y1);
      ctx.lineTo(tx + x2, ty + y2);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawOverlays(ctx, clip, idxFloat, W, H, themeColor, statusEl, showRing) {
    const poses = getPoses(clip.id);
    const pose = samplePose(poses, idxFloat);
    const rgb = themeColor === "#38b882" ? "56,184,130" : "224,98,98";

    if (el.chkHead.checked) {
      drawCleanHeadLine(ctx, poses, clip, pose, W, H);
    }
    if (el.chkElbow.checked) {
      drawCleanElbowAlert(ctx, clip, idxFloat, pose, W, H, statusEl);
    } else {
      setStatusPill(statusEl, false);
    }
    if (el.chkTrail.checked) {
      drawLaserTrail(ctx, poses, clip, idxFloat, pose, W, H, rgb);
    }
    if (el.chkSkel.checked) {
      drawLightSkeleton(ctx, pose, W, H, themeColor, rgb);
    }
    if (showRing) {
      const idxInt = Math.round(idxFloat);
      const events = getClipEvents(clip);
      const ev = events.find((a) => a.frame === idxInt);
      if (ev) drawTargetRing(ctx, ev, pose, W, H);
    }
  }

  function drawMsTag(ctx, relMs, H) {
    const k = H / 480;
    const tag = `${relMs > 0 ? "+" : ""}${relMs} ms`;
    ctx.save();
    ctx.font = `600 ${Math.round(11 * k)}px 'Microsoft YaHei', sans-serif`;
    const tw = ctx.measureText(tag).width + 12 * k;
    roundRect(ctx, 8 * k, H - 27 * k, tw, 19 * k, 5 * k);
    ctx.fillStyle = Math.abs(relMs) <= 18 ? "rgba(38, 140, 99, 0.88)" : "rgba(24, 26, 30, 0.78)";
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(tag, 14 * k, H - 14 * k);
    ctx.restore();
  }

  function getZoomFocus(clip, idxFloat, W, H) {
    const preset = state.zoom.preset;
    let scale = state.zoom.scale || 1;
    let label = "";
    let fx = W * 0.5, fy = H * 0.5;
    const poses = getPoses(clip.id);
    const pose = samplePose(poses, idxFloat);

    if (preset === "arm") {
      const hit = getHitJoints();
      scale = Math.max(2.1, scale);
      label = `${hit.sideTxt}肩肘`;
      if (pose && pose[hit.shoulder] && pose[hit.elbow]) {
        fx = ((pose[hit.shoulder][0] + pose[hit.elbow][0]) * 0.5 + (hit.isLeft ? -0.03 : 0.03)) * W;
        fy = ((pose[hit.shoulder][1] + pose[hit.elbow][1]) * 0.5 - 0.02) * H;
      } else { fx = W * (hit.isLeft ? 0.40 : 0.60); fy = H * 0.30; }
    } else if (preset === "leg") {
      scale = Math.max(2.0, scale);
      label = "下肢";
      if (pose && pose.lKnee && pose.rKnee && pose.lAnkle && pose.rAnkle) {
        fx = (pose.lKnee[0] + pose.rKnee[0] + pose.lAnkle[0] + pose.rAnkle[0]) * 0.25 * W;
        fy = (pose.lKnee[1] + pose.rKnee[1] + pose.lAnkle[1] + pose.rAnkle[1]) * 0.25 * H;
      } else { fx = W * 0.48; fy = H * 0.72; }
    } else if (preset === "head") {
      scale = Math.max(1.95, scale);
      label = "上身";
      if (pose && pose.head && pose.lShoulder && pose.rShoulder) {
        fx = (pose.head[0] + pose.lShoulder[0] + pose.rShoulder[0]) / 3 * W;
        fy = (pose.head[1] + pose.lShoulder[1] + pose.rShoulder[1]) / 3 * H;
      } else { fx = W * 0.50; fy = H * 0.25; }
    }
    return { scale: clamp(scale, 1, 2.8), fx, fy, label };
  }

  function renderPane(canvas, clip, idxFloat, color, statusEl, isUsr) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const z = getZoomFocus(clip, idxFloat, W, H);
    const isZoomed = z.scale > 1.02 || Math.abs(state.zoom.panX) > 1 || Math.abs(state.zoom.panY) > 1;
    const halfW = W / (2 * z.scale);
    const halfH = H / (2 * z.scale);
    const cx = clamp(z.fx + state.zoom.panX, halfW, Math.max(halfW, W - halfW));
    const cy = clamp(z.fy + state.zoom.panY, halfH, Math.max(halfH, H - halfH));

    ctx.save();
    if (isZoomed) {
      ctx.translate(W * 0.5, H * 0.5);
      ctx.scale(z.scale, z.scale);
      ctx.translate(-cx, -cy);
    }

    if (state.mode === "skel") {
      drawDarkGrid(ctx, W, H);
      ctx.save();
      ctx.globalAlpha = 0.14;
      drawFrameImage(ctx, clip.id, idxFloat, W, H);
      ctx.restore();
    } else {
      drawFrameImage(ctx, clip.id, idxFloat, W, H);
    }

    drawOverlays(ctx, clip, idxFloat, W, H, color, statusEl, isUsr);
    ctx.restore();

    const relMs = Math.round(((idxFloat - clip.contactFrame) / getClipFps(clip)) * 1000);
    drawMsTag(ctx, relMs, H);

    if (isZoomed) {
      const k = H / 480;
      const zTag = `${z.scale.toFixed(1)}×${z.label ? " " + z.label : ""}`;
      ctx.save();
      ctx.font = `600 ${Math.round(10.5 * k)}px 'Microsoft YaHei', sans-serif`;
      const tw = ctx.measureText(zTag).width + 12 * k;
      roundRect(ctx, 8 * k, 8 * k, tw, 18 * k, 5 * k);
      ctx.fillStyle = "rgba(24, 26, 30, 0.72)";
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(zTag, 14 * k, 20.5 * k);
      ctx.restore();
    }
  }

  function renderGhost(clipL, idxL, clipR, idxR) {
    const canvas = el.canvasGhost;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    drawFrameImage(ctx, clipL.id, idxL, W, H);
    drawOverlays(ctx, clipL, idxL, W, H, "#38b882", el.statusLeft, false);

    const alpha = parseFloat(el.gAlpha.value) || 0.55;
    const ox = parseFloat(el.gOffX.value) || 0;
    const oy = parseFloat(el.gOffY.value) || 0;
    const sc = parseFloat(el.gScale.value) || 1;

    ctx.save();
    ctx.translate(W * 0.5 + ox, H * 0.5 + oy);
    ctx.scale(sc, sc);
    ctx.translate(-W * 0.5, -H * 0.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    drawFrameImage(ctx, clipR.id, idxR, W, H);
    ctx.restore();
    drawOverlays(ctx, clipR, idxR, W, H, "#e06262", el.statusRight, true);
    ctx.restore();
  }

  function computeAngleDeg(a, b, c) {
    if (!a || !b || !c) return null;
    const v1x = a[0] - b[0], v1y = a[1] - b[1];
    const v2x = c[0] - b[0], v2y = c[1] - b[1];
    const n1 = Math.hypot(v1x, v1y), n2 = Math.hypot(v2x, v2y);
    if (n1 < 1e-4 || n2 < 1e-4) return null;
    const cos = clamp((v1x * v2x + v1y * v2y) / (n1 * n2), -1, 1);
    return Math.round((Math.acos(cos) * 180) / Math.PI);
  }

  function computeMetrics(clipId) {
    const clip = DATA.clips[clipId];
    const poses = getPoses(clipId);
    if (!clip || !poses.length || !poses.some(Boolean)) {
      return { headDrop: null, kneeAngle: null, elbowGap: null, pauseMs: null, peakMs: null, headSeries: [], speedSeries: [] };
    }
    const fps = getClipFps(clip);
    const bodyH = getBodyHeight(poses, clip);
    const rPose = poses[getReadyIdx(clip)] || poses.find(Boolean);

    let minHY = Infinity, maxHY = -Infinity;
    const headSeries = poses.map((p) => {
      if (!p || !p.head) return null;
      if (p.head[1] < minHY) minHY = p.head[1];
      if (p.head[1] > maxHY) maxHY = p.head[1];
      return p.head[1];
    });
    const headDrop = Number.isFinite(minHY) && Number.isFinite(maxHY)
      ? Math.round(((maxHY - minHY) / bodyH) * 100)
      : null;

    const lkAng = computeAngleDeg(rPose.lHip, rPose.lKnee, rPose.lAnkle);
    const rkAng = computeAngleDeg(rPose.rHip, rPose.rKnee, rPose.rAnkle);
    let kneeAngle = null;
    if (lkAng != null && rkAng != null) kneeAngle = Math.min(lkAng, rkAng);
    else kneeAngle = lkAng != null ? lkAng : rkAng;

    const hit = getHitJoints();
    let minGap = Infinity;
    const postStart = Math.min(poses.length - 1, Math.round(clip.contactFrame + 0.03 * fps));
    const postEnd = Math.min(poses.length - 1, Math.round(clip.contactFrame + 0.17 * fps));
    for (let i = postStart; i <= postEnd; i++) {
      const p = poses[i];
      if (p && p[hit.elbow] && p[hit.shoulder]) {
        const g = ((p[hit.elbow][1] - p[hit.shoulder][1]) / bodyH) * 100;
        if (g < minGap) minGap = g;
      }
    }
    const elbowGap = Number.isFinite(minGap) ? Math.round(minGap) : null;

    let maxWY = -Infinity;
    for (let i = 0; i < clip.contactFrame; i++) {
      const p = poses[i];
      if (p && p[hit.wrist] && p[hit.wrist][1] > maxWY) maxWY = p[hit.wrist][1];
    }
    let pauseCount = 0;
    if (Number.isFinite(maxWY)) {
      for (let i = 0; i < clip.contactFrame; i++) {
        const p = poses[i];
        if (p && p[hit.wrist] && p[hit.wrist][1] >= maxWY - 0.025) pauseCount++;
      }
    }
    const pauseMs = Number.isFinite(maxWY) ? Math.round((pauseCount / fps) * 1000) : null;

    const speedSeries = [];
    let peakSpd = -1, peakIdx = clip.contactFrame;
    const winA = Math.max(1, Math.round(clip.contactFrame - 0.30 * fps));
    const winB = Math.min(poses.length - 1, Math.round(clip.contactFrame + 0.25 * fps));
    for (let i = 0; i < poses.length; i++) {
      const p = poses[i], prev = i > 0 ? poses[i - 1] : null;
      if (p && prev && p[hit.wrist] && prev[hit.wrist]) {
        const spd = (Math.hypot(p[hit.wrist][0] - prev[hit.wrist][0], p[hit.wrist][1] - prev[hit.wrist][1]) / bodyH) * fps;
        speedSeries.push(spd);
        if (i >= winA && i <= winB && spd > peakSpd) {
          peakSpd = spd;
          peakIdx = i;
        }
      } else {
        speedSeries.push(0);
      }
    }
    const peakMs = peakSpd >= 0 ? Math.round(((peakIdx - clip.contactFrame) / fps) * 1000) : null;
    return { headDrop, kneeAngle, elbowGap, pauseMs, peakMs, headSeries, speedSeries };
  }

  function buildSparkBase(width, height, sL, clipL, sR, clipR, invertY) {
    const off = document.createElement("canvas");
    off.width = width;
    off.height = height;
    const ctx = off.getContext("2d");

    ctx.fillStyle = "#faf9f6";
    ctx.fillRect(0, 0, width, height);

    const padL = 22, padR = 12, padT = 10, padB = 18;
    const gW = width - padL - padR, gH = height - padT - padB;
    const minMs = state.rangeMinMs, maxMs = state.rangeMaxMs;
    const xOfMs = (ms) => padL + ((ms - minMs) / Math.max(1, maxMs - minMs)) * gW;

    ctx.strokeStyle = "rgba(28, 25, 23, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const y = padT + (gH * i) / 3;
      ctx.moveTo(padL, y);
      ctx.lineTo(width - padR, y);
    }
    ctx.stroke();

    const x0 = xOfMs(0);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = "rgba(47, 111, 176, 0.55)";
    ctx.beginPath(); ctx.moveTo(x0, padT); ctx.lineTo(x0, height - padB); ctx.stroke();
    ctx.restore();

    const vals = [];
    for (const v of sL) if (v != null && Number.isFinite(v)) vals.push(v);
    for (const v of sR) if (v != null && Number.isFinite(v)) vals.push(v);

    let vMin = 0, vMax = 1;
    if (!vals.length) {
      ctx.fillStyle = "#64748b";
      ctx.font = "12px 'Microsoft YaHei', sans-serif";
      ctx.fillText("暂无数据（可切换到 AI 追踪面板运行测算）", padL + 10, height * 0.54);
    } else {
      vMin = Math.min(...vals);
      vMax = Math.max(...vals);
      if (vMax - vMin < 0.05) { vMin -= 0.05; vMax += 0.05; }
      const yOf = (v) => {
        const norm = (v - vMin) / (vMax - vMin);
        return invertY ? padT + norm * gH : padT + (1 - norm) * gH;
      };

      const drawSeries = (series, clip, color, rgb, offset) => {
        if (!clip || !series.length) return;
        const fps = getClipFps(clip);
        const pts = [];
        for (let idx = 0; idx < series.length; idx++) {
          if (series[idx] == null) continue;
          const ms = ((idx - clip.contactFrame - offset) / fps) * 1000;
          if (ms >= minMs - 15 && ms <= maxMs + 15) {
            pts.push({ x: xOfMs(clamp(ms, minMs, maxMs)), y: yOf(series[idx]) });
          }
        }
        if (pts.length < 2) return;
        ctx.save();
        ctx.beginPath();
        pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.lineTo(pts[pts.length - 1].x, height - padB);
        ctx.lineTo(pts[0].x, height - padB);
        ctx.closePath();
        ctx.fillStyle = `rgba(${rgb}, 0.11)`;
        ctx.fill();
        ctx.restore();
      };

      drawSeries(sL, clipL, "#1f8a5b", "31,138,91", Number(el.offLeft.value) || 0);
      drawSeries(sR, clipR, "#c94a4a", "201,74,74", Number(el.offRight.value) || 0);
    }

    ctx.fillStyle = "#57534e";
    ctx.font = "10px 'Microsoft YaHei', sans-serif";
    ctx.fillText(`${minMs}ms`, padL, height - 4);
    ctx.fillText("0ms", clamp(x0 - 10, padL + 36, width - padR - 64), height - 4);
    ctx.fillText(`+${maxMs}ms`, width - padR - 46, height - 4);

    return { canvas: off, vMin, vMax, hasData: vals.length > 0, invertY, sL, sR, clipL, clipR };
  }

  function rebuildMetricsCache() {
    const clipL = DATA.clips[state.leftId];
    const clipR = DATA.clips[state.rightId];
    if (!clipL || !clipR) return;

    const mL = computeMetrics(state.leftId);
    const mR = computeMetrics(state.rightId);
    state.metricsCache = { mL, mR };

    const pro = window.PINGPONG_PRO;
    let vL = { status: "na", shortLabel: "待追踪", detail: "" };
    let vR = { status: "na", shortLabel: "待追踪", detail: "" };
    if (pro && pro.computeKinematicChain) {
      const wL = state.useAI ? state.aiWorldPoses[state.leftId] : null;
      const wR = state.useAI ? state.aiWorldPoses[state.rightId] : null;
      vL = pro.computeKinematicChain(getPoses(state.leftId), wL, clipL, getClipFps(clipL), state.hand).verdict;
      vR = pro.computeKinematicChain(getPoses(state.rightId), wR, clipR, getClipFps(clipR), state.hand).verdict;
    }

    const fmt = (v, unit) => (v == null ? "—" : `${v}${unit}`);
    const cards = [
      {
        title: "头部起伏（越小越稳）",
        l: fmt(mL.headDrop, "%"), r: fmt(mR.headDrop, "%"),
        cls: mR.headDrop == null ? "na" : (mR.headDrop > 14 ? "bad" : mR.headDrop > 9 ? "warn" : "ok"),
        pill: mR.headDrop == null ? "待追踪" : (mR.headDrop > 14 ? "站直鞠躬偏大" : mR.headDrop > 9 ? "略有起伏" : "头部很稳")
      },
      {
        title: "准备膝角（越弯越蹲）",
        l: fmt(mL.kneeAngle, "°"), r: fmt(mR.kneeAngle, "°"),
        cls: mR.kneeAngle == null ? "na" : (mR.kneeAngle > 158 ? "bad" : mR.kneeAngle > 140 ? "warn" : "ok"),
        pill: mR.kneeAngle == null ? "待追踪" : (mR.kneeAngle > 158 ? "偏直未坐胯" : mR.kneeAngle > 140 ? "可再深蹲一点" : "重心已压低")
      },
      {
        title: "触球后肘肩差（越高越好）",
        l: fmt(mL.elbowGap, "%"), r: fmt(mR.elbowGap, "%"),
        cls: mR.elbowGap == null ? "na" : (mR.elbowGap <= 6 ? "bad" : mR.elbowGap <= 11 ? "warn" : "ok"),
        pill: mR.elbowGap == null ? "待追踪" : (mR.elbowGap <= 6 ? "架肘 / 耸肩" : mR.elbowGap <= 11 ? "临界注意沉肘" : "肘稳低于肩")
      },
      {
        title: "引拍最低点停顿",
        l: fmt(mL.pauseMs, "ms"), r: fmt(mR.pauseMs, "ms"),
        cls: mR.pauseMs == null ? "na" : (mR.pauseMs >= 150 ? "warn" : "ok"),
        pill: mR.pauseMs == null ? "待追踪" : (mR.pauseMs >= 150 ? "底部停顿死等" : "蓄力即反弹")
      },
      {
        title: "手腕峰值速度时刻",
        l: mL.peakMs == null ? "—" : `${mL.peakMs > 0 ? "+" : ""}${mL.peakMs}ms`,
        r: mR.peakMs == null ? "—" : `${mR.peakMs > 0 ? "+" : ""}${mR.peakMs}ms`,
        cls: "ok",
        pill: "贴近 0ms 越实"
      },
      {
        title: "发力顺序（腰→臂）",
        l: vL.shortLabel || "—",
        r: vR.shortLabel || "—",
        cls: vR.status === "ok" ? "ok" : (vR.status === "warn" ? "warn" : (vR.status === "bad" ? "bad" : "na")),
        pill: vR.detail || "先转髋再甩臂"
      }
    ];

    el.metricsGrid.innerHTML = cards.map((c) => `
      <div class="m-card">
        <div class="m-title">${c.title}</div>
        <div class="m-vals">
          <span class="m-ref" title="参考(绿)" style="font-size:${c.l.length > 5 ? "12.5px" : "15px"};">${c.l}</span>
          <span class="sub">vs</span>
          <span class="m-usr" title="对比(红)" style="font-size:${c.r.length > 5 ? "12.5px" : "15px"};">${c.r}</span>
        </div>
        <span class="m-pill ${c.cls}">${c.pill}</span>
      </div>
    `).join("");

    state.sparkCache.head = buildSparkBase(el.sparkHead.width, el.sparkHead.height, mL.headSeries, clipL, mR.headSeries, clipR, true);
    state.sparkCache.speed = buildSparkBase(el.sparkSpeed.width, el.sparkSpeed.height, mL.speedSeries, clipL, mR.speedSeries, clipR, false);
    state.lastCoachKey = "";
  }

  function drawSparkCursor(canvas, cache) {
    if (!cache || !cache.canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.drawImage(cache.canvas, 0, 0);

    const padL = 22, padR = 12, padT = 10, padB = 18;
    const gW = W - padL - padR, gH = H - padT - padB;
    const xp = padL + ((clamp(state.playMs, state.rangeMinMs, state.rangeMaxMs) - state.rangeMinMs) / Math.max(1, state.rangeMaxMs - state.rangeMinMs)) * gW;

    ctx.strokeStyle = "rgba(28, 25, 23, 0.62)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(xp, padT); ctx.lineTo(xp, H - padB); ctx.stroke();

    if (!cache.hasData) return;
    const yOf = (v) => {
      const norm = (v - cache.vMin) / (cache.vMax - cache.vMin);
      return cache.invertY ? padT + norm * gH : padT + (1 - norm) * gH;
    };
    const sampleVal = (series, clip, offset) => {
      if (!clip || !series.length) return null;
      const idxF = getFrameFloat(clip, state.playMs, offset);
      const i0 = Math.floor(idxF), i1 = Math.min(series.length - 1, i0 + 1);
      const v0 = series[i0], v1 = series[i1];
      if (v0 == null) return v1 == null ? null : v1;
      if (v1 == null) return v0;
      return v0 + (v1 - v0) * (idxF - i0);
    };

    const drawDot = (val, color) => {
      if (val == null || !Number.isFinite(val)) return;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(xp, yOf(val), 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.3;
      ctx.stroke();
    };
    drawDot(sampleVal(cache.sL, cache.clipL, Number(el.offLeft.value) || 0), "#1f8a5b");
    drawDot(sampleVal(cache.sR, cache.clipR, Number(el.offRight.value) || 0), "#c94a4a");
  }

  function renderBookmarks() {
    const clipR = DATA.clips[state.rightId];
    if (!clipR) return;
    const offR = Number(el.offRight.value) || 0;
    const items = [{ ms: 0, lbl: "触球 0ms", cls: "is-contact", hasErr: false }];
    const evList = getClipEvents(clipR);
    for (const a of evList) {
      const ms = frameToMs(clipR, a.frame, offR);
      if (ms >= state.rangeMinMs && ms <= state.rangeMaxMs) {
        const cls = a.severity === "P0" ? "is-p0" : (a.severity === "P1" ? "is-p1" : "is-amber");
        const tag = a.severity ? `[${a.severity}] ` : "";
        items.push({
          ms,
          lbl: `${tag}${a.title} (${ms > 0 ? "+" : ""}${ms}ms)`,
          cls,
          hasErr: true
        });
      }
    }
    items.sort((a, b) => a.ms - b.ms || (a.hasErr ? 1 : -1));
    el.bookmarkBar.innerHTML = items.map((it) =>
      `<button class="bm-btn ${it.cls}" data-ms="${it.ms}">${it.lbl}</button>`
    ).join("");
    el.bookmarkBar.querySelectorAll(".bm-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setPlaying(false);
        state.playMs = clamp(Number(btn.dataset.ms) || 0, state.rangeMinMs, state.rangeMaxMs);
        requestRender();
      });
    });
    state.lastBmInt = null;
  }

  function resolveCoachInfo(clipL, clipR, curMs, idxR) {
    const hit = getHitJoints();
    let phase = "准备阶段", refTitle = "深屈膝坐胯", refDo = "", refWhy = "", usrCause = "", usrFix = "";
    if (state.skill === "free") {
      phase = curMs < -40 ? "击球前" : (curMs <= 40 ? "触球 0ms" : "击球后");
      refTitle = "自由对比模式";
      refDo = "已关闭自动规则诊断，可自由逐帧对比、放大查看任意细节。";
      refWhy = "适合多板比赛、削球、推挡或任意自定义打法。";
      usrCause = "对照左侧动作观察重心、击球点与还原节奏差异。";
      usrFix = "使用上方「聚焦」或滚轮放大细看局部动作。";
    } else if (state.skill === "bh_loop") {
      if (curMs <= -250) {
        phase = "引拍蓄力"; refTitle = "收腹含胸引拍";
        refDo = "重心微降，球拍自然引至腹前偏内侧。"; refWhy = "留出前臂加速空间，不耸肩。";
        usrCause = `检查是否${hit.sideTxt}肩提前端高或肘外撇僵硬。`; usrFix = "口令「沉肩收腹，肘往前指」。";
      } else if (curMs <= 40) {
        phase = "触球发力"; refTitle = "身前迎球摩擦";
        refDo = "前臂与手腕在身前斜向前上方快速发力迎球。"; refWhy = "借力与摩擦结合，出球稳且弧线紧。";
        usrCause = "观察击球点是否偏近胸口或偏晚。"; usrFix = "口令「迎前吃球，亮腕甩开」。";
      } else {
        phase = "随挥还原"; refTitle = "顺势制动、秒回身前";
        refDo = "拍停在斜前上方，随后迅速落回胸腹前准备下一板。"; refWhy = "反手衔接极快，制动干脆不乱晃。";
        usrCause = `留意${hit.sideTxt}肘是否越过肩线产生代偿。`; usrFix = "口令「干脆制动，快速还原」。";
      }
    } else if (state.skill === "serve") {
      if (curMs <= -100) {
        phase = "抛球引拍"; refTitle = "稳头控身、腰肩微转";
        refDo = "上身放松稳住头部，持拍手自然引向体侧后上方。"; refWhy = "保证抛球稳定且具备隐蔽合力空间。";
        usrCause = "检查是否过度低头压身或重心晃动。"; usrFix = "口令「稳住头，松肩引拍」。";
      } else if (curMs <= 40) {
        phase = "触球瞬间"; refTitle = "合力摩擦薄吃球";
        refDo = "重心微压同时前臂手腕瞬间加速摩擦球体。"; refWhy = "合力越集中，旋转和落点越稳定。";
        usrCause = "对照触球高度与拍面迎球时机。"; usrFix = "口令「迎合瞬间发力」。";
      } else {
        phase = "还原衔接"; refTitle = "立刻回中准备抢攻";
        refDo = "发完球迅速还原到正反手兼顾的准备姿势。"; refWhy = "发球质量的一半在于发完后的第三板衔接。";
        usrCause = "检查发完球是否停在原地看球。"; usrFix = "口令「发完就还原」。";
      }
    } else if (curMs <= -480) {
      phase = "准备阶段";
      refTitle = "深屈膝坐矮凳";
      refDo = "双膝保持微屈深蹲，臀部坐稳，重心压在前脚掌。";
      refWhy = "头顶稳在基准线内，启动蹬地和衔接下一板都更快。";
      usrCause = "检查是否两腿伸直立正、头顶高于基准线。";
      usrFix = "口令「坐矮凳，不立正」。";
    } else if (curMs <= -230) {
      phase = "转腰引拍";
      refTitle = "绕脊柱转腰蓄力";
      refDo = "绕脊柱转腰把拍带到斜后下方，腋下留一拳空隙。";
      refWhy = "转髋攒出扭矩而不是折腰鞠躬，重心不散。";
      usrCause = "检查是否弯腰低头或手臂贴死大腿。";
      usrFix = "口令「转腰迎球，不折腰」。";
    } else if (curMs <= -80) {
      phase = "引拍最低点";
      refTitle = "到位即反弹";
      refDo = "大臂与躯干留空隙，到最低点立刻启动蹬转前挥。";
      refWhy = "轨迹点间距均匀拉开，保留连续鞭打弹性。";
      usrCause = "留意轨迹点是否堆在一起、底部干等停顿。";
      usrFix = "口令「一沉—二甩，不停顿」。";
    } else if (curMs <= 20) {
      phase = "触球 0ms";
      refTitle = "身前迎球吃实";
      refDo = "持拍侧脚蹬地转髋先动，小臂在身前斜向前上方迎着包擦。";
      refWhy = "前迎压住弧线，摩擦与撞击比例更稳。";
      usrCause = "避免在体侧下方竖着捞球。";
      usrFix = "口令「前脚掌碾地，身前吃球」。";
    } else if (curMs <= 180) {
      phase = "随挥制动";
      refTitle = "沉肘关门、停眉心";
      refDo = `肘留在身前低于肩，拍停额前/眉心，${hit.sideTxt}肩松沉。`;
      refWhy = "干脆制动出鞭打，肩颈不代偿、还原更快。";
      usrCause = "紧盯右上角肩/肘警报胶囊是否亮起。";
      usrFix = "口令「沉肘关门，停眉心」。";
    } else {
      phase = "还原衔接";
      refTitle = "秒回腰前、轻垫步";
      refDo = "拍子迅速落回腰前准备下一板，持拍侧脚大脚趾内扣随转。";
      refWhy = "下肢闭环不漏力，衔接下一板不慌。";
      usrCause = "避免脚尖外八拖地或站直等球。";
      usrFix = "口令「落回腰前，轻垫步」。";
    }

    const ev = getClipEvents(clipR).find((a) => a.frame === idxR) || null;
    const isCoach = clipL.id === "coach";
    if (ev) {
      return {
        ev,
        phase: ev.phase || phase,
        severity: ev.severity || "P1",
        refTitle: ev.refTitle || refTitle,
        refDo: (isCoach && ev.refDoCoach) ? ev.refDoCoach : (ev.refDo || refDo),
        refWhy: (isCoach && ev.refWhyCoach) ? ev.refWhyCoach : (ev.refWhy || refWhy),
        usrTitle: ev.title,
        usrCause: ev.cause,
        usrFix: ev.fix
      };
    }
    return {
      ev: null,
      phase,
      severity: "",
      refTitle,
      refDo,
      refWhy,
      usrTitle: "当前帧对比观察",
      usrCause,
      usrFix
    };
  }

  function updateCoachBar(clipL, clipR, curMs, idxR) {
    const key = `${clipL.id}|${clipR.id}|${idxR}|${Math.round(curMs / 50)}|${state.useAI ? 1 : 0}|${state.skill}|${state.hand}`;
    if (state.lastCoachKey === key) return;
    state.lastCoachKey = key;

    const info = resolveCoachInfo(clipL, clipR, curMs, idxR);
    el.coachRefPhase.textContent = info.phase;
    el.phaseTag.textContent = info.phase;
    el.coachRefTitle.textContent = info.refTitle;
    el.coachRefText.textContent = info.refDo;
    el.coachRefWhy.textContent = info.refWhy;

    if (info.ev) {
      const sev = info.severity || "P1";
      el.severityBadge.className = `badge ${sev === "P0" ? "p0" : (sev === "P1" ? "p1" : "p2")}`;
      el.severityBadge.textContent = sev === "P0" ? "P0 极严重" : (sev === "P1" ? "P1 严重" : "P2 中等");
    } else {
      el.severityBadge.className = "badge blue";
      el.severityBadge.textContent = "阶段提示";
    }
    el.coachUsrTitle.textContent = info.usrTitle;
    el.coachUsrCause.textContent = info.usrCause;
    el.coachUsrFix.textContent = info.usrFix;

    // 同步鬼影叠影模式摘要栏
    if (el.ghostRefTitle) {
      el.ghostRefTitle.textContent = `标准：${el.coachRefTitle.textContent}`;
      el.ghostRefText.textContent = el.coachRefText.textContent;
      el.ghostUsrTitle.textContent = `${el.severityBadge.textContent} · ${el.coachUsrTitle.textContent}`;
      el.ghostUsrText.textContent = `${el.coachUsrCause.textContent} ${el.coachUsrFix.textContent}`;
    }

    el.caveatBanner.textContent = `视角与球性：绿线（${clipL.angleNote}）｜ 红线（${clipR.angleNote}）`;
  }

  function playSynthTick(beatIdx) {
    if (!el.chkBeep.checked) return;
    if (beatIdx !== -1 && beatIdx !== 0 && beatIdx !== 1) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!state.audioCtx) state.audioCtx = new AC();
      if (state.audioCtx.state === "suspended") state.audioCtx.resume();
      const osc = state.audioCtx.createOscillator();
      const gain = state.audioCtx.createGain();
      const now = state.audioCtx.currentTime;
      osc.type = beatIdx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(beatIdx === -1 ? 280 : (beatIdx === 0 ? 680 : 940), now);
      gain.gain.setValueAtTime(beatIdx === 0 ? 0.2 : 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      gain.connect(state.audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch (_) {}
  }

  function requestRender() {
    if (state.renderQueued) return;
    state.renderQueued = true;
    requestAnimationFrame(() => {
      state.renderQueued = false;
      renderAll();
    });
  }

  function renderEmptyCanvas(canvas, title, sub) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = "#f2efe8";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(28, 25, 23, 0.14)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, 48, 48, W - 96, H - 96, 20);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = "center";
    ctx.fillStyle = "#44403c";
    ctx.font = "600 26px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(title, W / 2, H / 2 - 14);
    ctx.fillStyle = "#78716c";
    ctx.font = "400 17px -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(sub, W / 2, H / 2 + 24);
    ctx.textAlign = "start";
  }

  function renderAll() {
    const clipL = DATA.clips[state.leftId];
    const clipR = DATA.clips[state.rightId];
    if (!clipL || !clipR) {
      el.lblLeft.textContent = clipL ? clipL.name : "待选择参考动作";
      el.lblRight.textContent = clipR ? clipR.name : "待选择对比动作";
      el.metaLeft.textContent = "未载入";
      el.metaRight.textContent = "未载入";
      el.timeBadge.textContent = "等待导入视频";
      el.coachRefPhase.textContent = "准备就绪";
      el.coachRefTitle.textContent = "放入参考示范或历史片段";
      el.coachRefText.textContent = "点击右上角「导入新视频」即可在浏览器本地截取一板动作；也可以导出为 .js 放进 clips/ 目录长期保存。";
      el.coachRefWhy.textContent = "所有视频均在本地处理，不会上传到任何服务器。";
      el.severityBadge.className = "badge blue";
      el.severityBadge.textContent = "未载入";
      el.phaseTag.textContent = "等待导入";
      el.coachUsrTitle.textContent = "还没有加入对比视频";
      el.coachUsrCause.textContent = "支持普通打球、对拉或比赛视频，无需发球机练球素材。";
      el.coachUsrFix.textContent = "推荐用「启动复盘器.bat」启动，以便同时使用离线 AI 33 点骨骼追踪。";
      el.caveatBanner.textContent = "通用版不包含任何内置私人或赛事视频。点击右上角「导入新视频」，或参考 README.md / 00_AI交接与维护指南.md 导入自己的片段。";
      el.ghostStage.classList.remove("show");
      el.sideStage.classList.remove("hidden");
      renderEmptyCanvas(el.canvasL, "参考动作（绿框）", "导入第 1 段视频后自动载入");
      renderEmptyCanvas(el.canvasR, "对比动作（红框）", "点击右上角「导入新视频」开始复盘");
      if (el.metricsGrid && !el.metricsGrid.innerHTML.trim()) {
        el.metricsGrid.innerHTML = `<div class="sub" style="grid-column:1/-1;padding:12px 4px;">导入视频后自动计算头部起伏、准备膝角、肘肩差、最低点停顿、腕速峰值与发力顺序。</div>`;
      }
      if (el.bookmarkBar) el.bookmarkBar.innerHTML = "";
      return;
    }
    if (!state.metricsCache) rebuildMetricsCache();

    const idxLF = getFrameFloat(clipL, state.playMs, el.offLeft.value);
    const idxRF = getFrameFloat(clipR, state.playMs, el.offRight.value);
    const idxLI = Math.round(idxLF);
    const idxRI = Math.round(idxRF);

    el.lblLeft.textContent = clipL.name;
    el.lblRight.textContent = clipR.name;
    el.metaLeft.textContent = `${getClipFps(clipL)}fps · ${idxLI + 1}/${clipL.frames.length}`;
    el.metaRight.textContent = `${getClipFps(clipR)}fps · ${idxRI + 1}/${clipR.frames.length}`;
    el.timeline.value = String(Math.round(state.playMs));

    const ms = Math.round(state.playMs);
    el.timeBadge.textContent = `${ms > 0 ? "+" : ""}${ms} ms${Math.abs(ms) <= 18 ? "（触球）" : ""}`;

    const now = performance.now();
    const isFrozen = state.freezeHold || state.pauseUntil > now;
    if (isFrozen) {
      el.pauseBadge.classList.remove("hidden");
      el.freezeActions.classList.remove("hidden");
      el.diagCardRef.classList.add("is-frozen");
      el.diagCardUsr.classList.add("is-frozen");
      if (state.freezeHold) {
        el.pauseBadge.textContent = "⏸ 已定格（按 Space 继续）";
        el.diagProgRef.style.width = "100%";
        el.diagProgUsr.style.width = "100%";
      } else {
        const rem = Math.max(0, state.pauseUntil - now);
        const pct = `${clamp((rem / Math.max(1, state.freezeDuration)) * 100, 0, 100).toFixed(1)}%`;
        el.pauseBadge.textContent = `⏸ 定格 ${(rem / 1000).toFixed(1)}s`;
        el.diagProgRef.style.width = pct;
        el.diagProgUsr.style.width = pct;
      }
    } else {
      el.pauseBadge.classList.add("hidden");
      el.freezeActions.classList.add("hidden");
      el.diagCardRef.classList.remove("is-frozen");
      el.diagCardUsr.classList.remove("is-frozen");
      el.diagProgRef.style.width = "0%";
      el.diagProgUsr.style.width = "0%";
    }

    if (state.mode === "ghost") {
      el.sideStage.classList.add("hidden");
      el.ghostStage.classList.add("show");
      renderGhost(clipL, idxLF, clipR, idxRF);
    } else {
      el.ghostStage.classList.remove("show");
      el.sideStage.classList.remove("hidden");
      renderPane(el.canvasL, clipL, idxLF, "#38b882", el.statusLeft, false);
      renderPane(el.canvasR, clipR, idxRF, "#e06262", el.statusRight, true);
    }

    if (state.lastBmInt !== idxRI) {
      state.lastBmInt = idxRI;
      el.bookmarkBar.querySelectorAll(".bm-btn").forEach((b) => {
        b.classList.toggle("current", Math.abs(Number(b.dataset.ms) - state.playMs) <= 20);
      });
    }

    drawSparkCursor(el.sparkHead, state.sparkCache.head);
    drawSparkCursor(el.sparkSpeed, state.sparkCache.speed);
    updateCoachBar(clipL, clipR, state.playMs, idxRI);
  }

  function stepFrame(delta) {
    const clipR = DATA.clips[state.rightId];
    if (!clipR) return;
    const offR = Number(el.offRight.value) || 0;
    const abOn = el.chkAB.checked;
    const minMs = abOn ? clamp(Number(el.abStart.value) || -300, state.rangeMinMs, state.rangeMaxMs - 50) : state.rangeMinMs;
    const maxMs = abOn ? clamp(Number(el.abEnd.value) || 200, minMs + 50, state.rangeMaxMs) : state.rangeMaxMs;
    const curIdx = getFrameInt(clipR, state.playMs, offR);
    let nextMs = frameToMs(clipR, curIdx + delta, offR);
    if (nextMs > maxMs) nextMs = minMs;
    else if (nextMs < minMs) nextMs = maxMs;
    state.playMs = clamp(nextMs, state.rangeMinMs, state.rangeMaxMs);
    state.lastPausedKey = "";
    renderAll();
  }

  function resumeFromFreeze() {
    state.pauseUntil = 0;
    state.freezeHold = false;
    state.lastTs = 0;
    if (!state.playing) {
      setPlaying(true);
      return;
    }
    requestRender();
  }

  function stepError(dir) {
    const scopeOnlySevere = el.pauseScope && el.pauseScope.value === "severe";
    const list = getEventRelativeMs(scopeOnlySevere);
    const allList = list.length ? list : getEventRelativeMs(false);
    if (!allList.length) return;
    const cur = state.playMs;
    let target = allList[0];
    if (dir > 0) {
      const next = allList.find((m) => m > cur + 10);
      target = next !== undefined ? next : allList[0];
    } else {
      const prevs = allList.filter((m) => m < cur - 10);
      target = prevs.length ? prevs[prevs.length - 1] : allList[allList.length - 1];
    }
    setPlaying(false);
    state.playMs = target;
    state.lastPausedKey = "";
    renderAll();
  }

  function loop(ts) {
    if (!state.playing) return;
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.08, (ts - state.lastTs) / 1000);
    state.lastTs = ts;

    if (state.freezeHold) {
      renderAll();
      state.rafId = requestAnimationFrame(loop);
      return;
    }
    if (state.pauseUntil > 0) {
      if (performance.now() < state.pauseUntil) {
        renderAll();
        state.rafId = requestAnimationFrame(loop);
        return;
      }
      state.pauseUntil = 0;
    }

    const abOn = el.chkAB.checked;
    const minMs = abOn ? clamp(Number(el.abStart.value) || -300, state.rangeMinMs, state.rangeMaxMs - 50) : state.rangeMinMs;
    const maxMs = abOn ? clamp(Number(el.abEnd.value) || 200, minMs + 50, state.rangeMaxMs) : state.rangeMaxMs;
    const prevMs = state.playMs;
    const clipR = DATA.clips[state.rightId];
    if (!clipR) { setPlaying(false); return; }
    const offR = Number(el.offRight.value) || 0;
    const prevIdxR = getFrameInt(clipR, prevMs, offR);

    state.playMs += dt * state.speed * 1000;
    if (state.playMs > maxMs) {
      state.playMs = minMs;
      state.lastPausedKey = "";
      state.lastTickInt = null;
    } else if (state.playMs < minMs) {
      state.playMs = minMs;
    }

    // 节拍音：沉(-250ms) · 炸(0ms) · 刹(+150ms)
    if (prevMs < -250 && state.playMs >= -250 && state.lastTickInt !== -1) { playSynthTick(-1); state.lastTickInt = -1; }
    else if (prevMs < 0 && state.playMs >= 0 && state.lastTickInt !== 0) { playSynthTick(0); state.lastTickInt = 0; }
    else if (prevMs < 150 && state.playMs >= 150 && state.lastTickInt !== 1) { playSynthTick(1); state.lastTickInt = 1; }

    const curIdxR = getFrameInt(clipR, state.playMs, offR);
    if (curIdxR !== prevIdxR && el.chkPause.checked) {
      const key = `${clipR.id}:${curIdxR}`;
      const ev = getClipEvents(clipR).find((a) => a.frame === curIdxR);
      if (ev && shouldFreezeEvent(ev) && state.lastPausedKey !== key) {
        const dur = Number(el.pauseDur.value);
        state.playMs = clamp(frameToMs(clipR, curIdxR, offR), state.rangeMinMs, state.rangeMaxMs);
        state.lastPausedKey = key;
        if (dur === 0) {
          state.freezeHold = true;
          state.pauseUntil = 0;
        } else {
          state.freezeHold = false;
          state.freezeDuration = dur > 0 ? dur : 2500;
          state.pauseUntil = performance.now() + state.freezeDuration;
        }
      }
    }

    renderAll();
    state.rafId = requestAnimationFrame(loop);
  }

  function setPlaying(on) {
    if (on && (!DATA.clips[state.leftId] || !DATA.clips[state.rightId])) {
      state.playing = false;
      el.btnPlay.textContent = "▶ 播放 (Space)";
      renderAll();
      return;
    }
    state.playing = on;
    el.btnPlay.textContent = on ? "⏸ 暂停 (Space)" : "▶ 播放 (Space)";
    if (on) {
      state.lastTs = 0;
      state.rafId = requestAnimationFrame(loop);
    } else {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      state.pauseUntil = 0;
      state.freezeHold = false;
      // 暂停时严格吸附右侧片段整数原帧，确保 100% 清晰
      const clipR = DATA.clips[state.rightId];
      if (clipR) {
        const offR = Number(el.offRight.value) || 0;
        state.playMs = clamp(frameToMs(clipR, getFrameInt(clipR, state.playMs, offR), offR), state.rangeMinMs, state.rangeMaxMs);
      }
    }
    renderAll();
  }

  function showAIError(msg) {
    el.aiError.textContent = msg;
    el.aiError.style.display = "block";
  }
  function hideAIError() {
    el.aiError.style.display = "none";
  }

  function withTimeout(promise, ms, label) {
    let timer;
    return Promise.race([
      promise,
      new Promise((_, rej) => {
        timer = setTimeout(() => rej(new Error(`${label} 超时 (${ms / 1000}s)`)), ms);
      })
    ]).finally(() => clearTimeout(timer));
  }

  function mapWorldLandmarks(lm) {
    if (!lm || lm.length < 29) return null;
    const pt = (i) => [lm[i].x, lm[i].y, lm[i].z || 0];
    return {
      head: pt(0),
      lShoulder: pt(11), rShoulder: pt(12),
      lElbow: pt(13), rElbow: pt(14),
      lWrist: pt(15), rWrist: pt(16),
      lHip: pt(23), rHip: pt(24),
      lKnee: pt(25), rKnee: pt(26),
      lAnkle: pt(27), rAnkle: pt(28)
    };
  }

  function mapLandmarks(lm) {
    if (!lm || lm.length < 29) return null;
    const pt = (i) => [lm[i].x, lm[i].y];
    return {
      head: pt(0),
      lShoulder: pt(11), rShoulder: pt(12),
      lElbow: pt(13), rElbow: pt(14),
      lWrist: pt(15), rWrist: pt(16),
      lHip: pt(23), rHip: pt(24),
      lKnee: pt(25), rKnee: pt(26),
      lAnkle: pt(27), rAnkle: pt(28)
    };
  }

  function syncSourceBadges(useAI) {
    if (useAI) {
      el.sourceBadge.className = "badge green";
      el.sourceBadge.textContent = "数据源：MediaPipe 33点 AI 实时测算";
      el.sourceBadgeTop.className = "badge green clickable";
      el.sourceBadgeTop.textContent = "AI 33点";
      el.btnUsePreset.classList.remove("hidden");
    } else {
      el.sourceBadge.className = "badge amber";
      el.sourceBadge.textContent = "数据源：预设骨骼";
      el.sourceBadgeTop.className = "badge amber clickable";
      el.sourceBadgeTop.textContent = "预设骨骼";
      el.btnUsePreset.classList.add("hidden");
    }
  }

  async function runMediaPipeAI() {
    hideAIError();
    if (!DATA.clips[state.leftId] && !DATA.clips[state.rightId]) {
      switchTab("ai");
      showAIError("当前还没有载入任何视频片段。请先点击右上角「导入新视频」添加片段，再运行 AI 33 点骨骼追踪。");
      return;
    }
    if (location.protocol === "file:") {
      switchTab("ai");
      showAIError("当前是双击 file:// 直接打开模式，浏览器安全策略会阻止加载 AI WASM 模块。请改用双击同目录的「启动复盘器.bat」（通过 http://127.0.0.1 打开），或继续使用内置预设骨骼数据。");
      return;
    }

    el.btnRunAI.disabled = true;
    el.aiProgTrack.style.display = "block";
    el.aiProgFill.style.width = "5%";
    el.aiStatus.textContent = "正在加载内置离线 MediaPipe 引擎…";

    const localMod = new URL("./vendor/mediapipe/vision_bundle.mjs", location.href).href;
    const localWasm = new URL("./vendor/mediapipe/wasm", location.href).href;
    const localModel = new URL("./vendor/mediapipe/pose_landmarker_lite.task", location.href).href;
    const remoteModel = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

    const sources = [
      { mod: localMod, wasm: localWasm, label: "内置离线引擎", timeout: 10000 },
      {
        mod: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs",
        wasm: "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",
        label: "jsDelivr CDN",
        timeout: 15000
      },
      {
        mod: "https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs",
        wasm: "https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm",
        label: "Fastly CDN",
        timeout: 15000
      },
      {
        mod: "https://unpkg.com/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs",
        wasm: "https://unpkg.com/@mediapipe/tasks-vision@0.10.14/wasm",
        label: "unpkg CDN",
        timeout: 15000
      }
    ];

    try {
      let vision = null, fileset = null, srcLabel = "", lastErr = null;
      for (const s of sources) {
        try {
          el.aiStatus.textContent = `正在加载 ${s.label}…`;
          const mod = await withTimeout(import(s.mod), s.timeout, `加载 ${s.label}`);
          const fs = await withTimeout(mod.FilesetResolver.forVisionTasks(s.wasm), s.timeout, `初始化 ${s.label} WASM`);
          vision = mod;
          fileset = fs;
          srcLabel = s.label;
          break;
        } catch (e) {
          lastErr = e;
        }
      }
      if (!vision || !fileset) throw lastErr || new Error("无法加载内置离线包或任何 CDN 的 @mediapipe/tasks-vision");

      el.aiProgFill.style.width = "18%";
      const modelCandidates = state.localTaskUrl
        ? [{ url: state.localTaskUrl, label: "手动选择的本地 .task 模型", timeout: 20000 }]
        : [
            { url: localModel, label: "内置离线模型", timeout: 15000 },
            { url: remoteModel, label: "在线模型源", timeout: 25000 }
          ];

      let landmarker = null, modelLabel = "", modelErr = null;
      for (const mc of modelCandidates) {
        try {
          el.aiStatus.textContent = `正在初始化 PoseLandmarker（${mc.label}）…`;
          if (mc.url === localModel) {
            const headRes = await withTimeout(fetch(mc.url, { method: "HEAD" }), 5000, "检查内置离线模型");
            if (!headRes.ok) throw new Error(`HTTP ${headRes.status}`);
          }
          landmarker = await withTimeout(
            vision.PoseLandmarker.createFromOptions(fileset, {
              baseOptions: { modelAssetPath: mc.url },
              runningMode: "IMAGE",
              numPoses: 1
            }),
            mc.timeout,
            `加载 ${mc.label}`
          );
          modelLabel = mc.label;
          break;
        } catch (e) {
          modelErr = e;
        }
      }
      if (!landmarker) throw modelErr || new Error("无法初始化 PoseLandmarker 模型");

      const ids = Array.from(new Set([state.leftId, state.rightId]));
      const total = ids.reduce((s, id) => s + DATA.clips[id].frames.length, 0);
      let done = 0;
      const off = document.createElement("canvas");
      off.width = 480; off.height = 480;
      const octx = off.getContext("2d");

      for (const id of ids) {
        const clip = DATA.clips[id];
        const imgs = state.images[id] || [];
        const res = [];
        const resWorld = [];
        for (let i = 0; i < clip.frames.length; i++) {
          let img = imgs[i];
          if (!img || !img.complete) {
            img = new Image();
            await new Promise((ok) => { img.onload = ok; img.onerror = ok; img.src = clip.frames[i]; });
          }
          octx.clearRect(0, 0, 480, 480);
          octx.drawImage(img, 0, 0, 480, 480);
          const det = landmarker.detect(off);
          res.push(det && det.landmarks && det.landmarks[0] ? mapLandmarks(det.landmarks[0]) : null);
          resWorld.push(det && det.worldLandmarks && det.worldLandmarks[0] ? mapWorldLandmarks(det.worldLandmarks[0]) : null);
          done++;
          el.aiProgFill.style.width = `${Math.round(20 + (done / total) * 80)}%`;
          el.aiStatus.textContent = `正在追踪 ${done}/${total} 帧（${clip.name}）…`;
          if (done % 3 === 0) await new Promise((r) => setTimeout(r, 0));
        }
        state.aiPoses[id] = res;
        state.aiWorldPoses[id] = resWorld;
      }

      if (landmarker.close) landmarker.close();
      state.useAI = true;
      syncSourceBadges(true);
      el.aiStatus.textContent = `AI 追踪完成（${srcLabel} + ${modelLabel}），已刷新骨骼、轨迹与自动诊断`;
      rebuildMetricsCache();
      renderBookmarks();
      refreshGrowthIfActive();
      requestRender();
    } catch (err) {
      el.aiStatus.textContent = "AI 未完成，当前继续使用内置核验预设";
      showAIError(`AI 骨骼追踪加载失败：${err.message || err}。请确认 ./vendor/mediapipe/ 目录完整（如误删可补回），或点右侧「加载本地 .task 模型」重试；全部动效与预设数据分析不受影响。`);
    } finally {
      el.btnRunAI.disabled = false;
    }
  }

  function populateSelectors() {
    const ids = Object.keys(DATA.clips);
    const fill = (sel, cur) => {
      if (!ids.length) {
        sel.innerHTML = `<option value="">暂无片段（请先导入）</option>`;
        sel.value = "";
        return;
      }
      sel.innerHTML = ids.map((id) => `<option value="${id}">${DATA.clips[id].name}</option>`).join("");
      sel.value = cur && DATA.clips[cur] ? cur : ids[0];
    };
    fill(el.selLeft, state.leftId);
    fill(el.selRight, state.rightId);
  }

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });
    if (tabName === "growth") refreshGrowthTab();
  }

  function refreshGrowthIfActive() {
    const gPane = document.getElementById("tab-growth");
    if (gPane && gPane.classList.contains("active")) refreshGrowthTab();
  }

  function selectRightClipById(id) {
    if (!DATA.clips[id]) return;
    state.rightId = id;
    el.selRight.value = id;
    activateActiveClips();
    updateTimeRange();
    state.lastPausedKey = "";
    rebuildMetricsCache();
    renderBookmarks();
    refreshGrowthIfActive();
    requestRender();
  }

  const exportApi = {
    DATA,
    state,
    getClipFps,
    getFrameFloat,
    getFrameInt,
    frameToMs,
    getClipEvents,
    shouldFreezeEvent,
    computeMetrics,
    getPoses,
    getWorldPoses: (clipId) => (state.useAI ? state.aiWorldPoses[clipId] : null),
    getOffsetRight: () => Number(el.offRight.value) || 0,
    renderSnapshot: (canvas, clip, ms, color, isUsr) => {
      const prevPlaying = state.playing;
      const prevMode = state.mode;
      state.playing = false;
      if (state.mode === "ghost") state.mode = "side";
      const off = isUsr ? (Number(el.offRight.value) || 0) : (Number(el.offLeft.value) || 0);
      const idxF = getFrameFloat(clip, ms, off);
      renderPane(canvas, clip, idxF, color, null, isUsr);
      state.playing = prevPlaying;
      state.mode = prevMode;
    },
    getCoachInfo: resolveCoachInfo,
    selectRightClip: selectRightClipById
  };

  function refreshGrowthTab() {
    if (window.PINGPONG_EXPORT && window.PINGPONG_EXPORT.renderGrowthTab) {
      window.PINGPONG_EXPORT.renderGrowthTab(exportApi, {
        growthHint: el.growthHint,
        growthTable: el.growthTable,
        growthChart1: el.growthChart1,
        growthChart2: el.growthChart2
      });
    }
  }

  function applyVisualPreset(name) {
    document.querySelectorAll(".preset-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.preset === name);
    });
    if (name === "clean") {
      el.chkTrail.checked = true;
      el.chkSkel.checked = true;
      el.chkHead.checked = true;
      el.chkElbow.checked = true;
      el.chkBlend.checked = true;
      el.chkPause.checked = true;
      if (el.pauseScope) el.pauseScope.value = "severe";
    } else if (name === "full") {
      el.chkTrail.checked = true;
      el.chkSkel.checked = true;
      el.chkHead.checked = true;
      el.chkElbow.checked = true;
      el.chkBlend.checked = true;
      el.chkPause.checked = true;
      if (el.pauseScope) el.pauseScope.value = "all";
    } else if (name === "pure") {
      el.chkTrail.checked = true;
      el.chkSkel.checked = false;
      el.chkHead.checked = false;
      el.chkElbow.checked = false;
      el.chkBlend.checked = true;
      el.chkPause.checked = false;
    }
    requestRender();
  }

  function bindSparkSeek(canvas) {
    canvas.addEventListener("click", (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const padL = 22, padR = 12;
      const norm = clamp((x - padL) / (canvas.width - padL - padR), 0, 1);
      setPlaying(false);
      const rawMs = state.rangeMinMs + norm * (state.rangeMaxMs - state.rangeMinMs);
      const clipR = DATA.clips[state.rightId];
      const offR = Number(el.offRight.value) || 0;
      state.playMs = clamp(frameToMs(clipR, getFrameInt(clipR, rawMs, offR), offR), state.rangeMinMs, state.rangeMaxMs);
      requestRender();
    });
  }

  // 导入新视频模态框（含听声辨拍自动找触球点 + 人物放大取景）
  let impUrl = null;
  let impFile = null;
  function closeImportModal() {
    el.importModal.classList.remove("show");
    el.impVideo.pause();
    el.impVideo.removeAttribute("src");
    el.impVideo.load();
    if (impUrl) { URL.revokeObjectURL(impUrl); impUrl = null; }
    impFile = null;
    el.videoUpload.value = "";
    if (el.impHitList) el.impHitList.innerHTML = "";
    if (el.impAudioStatus) el.impAudioStatus.textContent = "";
  }

  el.videoUpload.addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (impUrl) URL.revokeObjectURL(impUrl);
    impFile = f;
    impUrl = URL.createObjectURL(f);
    el.impVideo.src = impUrl;
    el.impName.value = `新导入 · ${f.name.replace(/\.[^.]+$/, "").slice(0, 18)}`;
    el.impNote.textContent = "将从触球帧前 0.70s 到后 0.50s 按 30fps 自动采样约 37 帧（720×720），无需 ffmpeg。";
    el.impZoom.value = "1";
    el.impZoomLbl.textContent = "1.00×";
    el.impHitList.innerHTML = "";
    el.impAudioStatus.textContent = "长视频可点左侧自动定位每板击球声";
    el.impVideo.onloadedmetadata = () => {
      el.impSeek.max = String(Math.max(0.1, el.impVideo.duration));
      el.impSeek.value = String(Math.min(el.impVideo.duration * 0.5, el.impVideo.duration));
      el.impVideo.currentTime = Number(el.impSeek.value);
      el.impTimeLbl.textContent = `${Number(el.impSeek.value).toFixed(2)} s`;
    };
    el.importModal.classList.add("show");
  });

  function updateImportNote() {
    const durS = Number(el.impDur ? el.impDur.value : 1.2) || 1.2;
    const fps = Number(el.impFps ? el.impFps.value : 30) || 30;
    const pre = durS >= 4.5 ? 1.0 : 0.7;
    const post = Math.max(0.5, durS - pre);
    const total = Math.round(pre * fps) + Math.round(post * fps) + 1;
    el.impNote.textContent = `将从触球前 ${pre.toFixed(1)}s 到后 ${post.toFixed(1)}s 按 ${fps}fps 采样约 ${total} 帧（720×720），无需 ffmpeg。`;
  }

  el.impZoom.addEventListener("input", () => {
    el.impZoomLbl.textContent = `${(Number(el.impZoom.value) || 1).toFixed(2)}×`;
  });
  el.impDur.addEventListener("change", () => {
    const durS = Number(el.impDur.value) || 1.2;
    // 长时长多板回合自动切换至轻快的 20fps，防止浏览器内存过重
    if (durS >= 2.5 && el.impFps.value !== "20") el.impFps.value = "20";
    updateImportNote();
  });
  el.impFps.addEventListener("change", updateImportNote);

  el.btnAudioDetect.addEventListener("click", async () => {
    if (!impFile || !window.PINGPONG_PRO || !window.PINGPONG_PRO.detectImpactTimesFromFile) return;
    el.btnAudioDetect.disabled = true;
    el.impAudioStatus.textContent = "正在分析击球声瞬态峰值…";
    el.impHitList.innerHTML = "";
    const res = await window.PINGPONG_PRO.detectImpactTimesFromFile(impFile);
    el.btnAudioDetect.disabled = false;
    if (res.error) {
      el.impAudioStatus.textContent = res.error;
      return;
    }
    if (!res.times.length) {
      el.impAudioStatus.textContent = "未检出明显击球峰值，可手动拖动进度条选择";
      return;
    }
    el.impAudioStatus.textContent = `找到 ${res.times.length} 个候选击球点，点击跳转：`;
    el.impHitList.innerHTML = res.times.map((t, i) =>
      `<button class="bm-btn is-contact" data-t="${t}">#${i + 1} · ${t.toFixed(2)}s</button>`
    ).join("");
    el.impHitList.querySelectorAll(".bm-btn").forEach((b) => {
      b.addEventListener("click", () => {
        const t = Number(b.dataset.t) || 0;
        el.impSeek.value = String(t);
        el.impVideo.currentTime = t;
        el.impTimeLbl.textContent = `${t.toFixed(2)} s`;
        el.impHitList.querySelectorAll(".bm-btn").forEach((x) => x.classList.remove("current"));
        b.classList.add("current");
      });
    });
  });

  el.impSeek.addEventListener("input", () => {
    const t = Number(el.impSeek.value) || 0;
    el.impVideo.currentTime = t;
    el.impTimeLbl.textContent = `${t.toFixed(2)} s`;
  });
  el.btnImpCancel.addEventListener("click", closeImportModal);

  el.btnImpExtract.addEventListener("click", async () => {
    const dur = el.impVideo.duration || 0;
    if (!dur) return;
    el.btnImpExtract.disabled = true;
    const contactT = Number(el.impSeek.value) || 0;
    const durChoice = Number(el.impDur ? el.impDur.value : 1.2) || 1.2;
    const preSec = durChoice >= 4.5 ? 1.0 : 0.7;
    const postSec = Math.max(0.5, durChoice - preSec);
    const sampleFps = clamp(Number(el.impFps ? el.impFps.value : 30) || 30, 15, 60);
    const zScale = clamp(Number(el.impZoom.value) || 1, 1, 2.2);
    const preFrames = Math.round(preSec * sampleFps);
    const postFrames = Math.round(postSec * sampleFps);
    const totalFrames = preFrames + postFrames + 1;
    const jpgQ = totalFrames > 50 ? 0.80 : 0.86;
    const frames = [];
    const off = document.createElement("canvas");
    off.width = 720; off.height = 720;
    const octx = off.getContext("2d");
    const vw = el.impVideo.videoWidth || 720;
    const vh = el.impVideo.videoHeight || 720;
    const sc = Math.min(720 / vw, 720 / vh) * zScale;
    const dw = vw * sc, dh = vh * sc;
    const dx = (720 - dw) * 0.5, dy = (720 - dh) * 0.5;

    for (let i = 0; i < totalFrames; i++) {
      const targetT = clamp(contactT + (i - preFrames) / sampleFps, 0, Math.max(0, dur - 0.02));
      await new Promise((resolve) => {
        let done = false;
        const fin = () => { if (!done) { done = true; resolve(); } };
        el.impVideo.addEventListener("seeked", fin, { once: true });
        el.impVideo.currentTime = targetT;
        setTimeout(fin, 450);
      });
      octx.fillStyle = "#131519";
      octx.fillRect(0, 0, 720, 720);
      octx.drawImage(el.impVideo, dx, dy, dw, dh);
      frames.push(off.toDataURL("image/jpeg", jpgQ));
      el.impNote.textContent = `正在提取第 ${i + 1}/${totalFrames} 帧（${sampleFps}fps · 720×720）…`;
    }

    const newId = `imp_${Date.now()}`;
    DATA.clips[newId] = {
      id: newId,
      fps: sampleFps,
      width: 720,
      height: 720,
      name: el.impName.value.trim() || "新导入视频",
      tag: durChoice >= 2.5 ? `多板回合 (${durChoice.toFixed(1)}s)` : "用户导入视频",
      angleNote: `用户导入片段（${durChoice.toFixed(1)}s · ${sampleFps}fps · 720×720，可运行 AI 追踪）`,
      isDemo: false,
      contactFrame: preFrames,
      frames,
      anchors: null,
      annotations: [],
      events: []
    };
    if (!state.leftId || !DATA.clips[state.leftId]) state.leftId = newId;
    state.rightId = newId;
    activateActiveClips();
    updateTimeRange();
    populateSelectors();
    rebuildMetricsCache();
    renderBookmarks();
    refreshGrowthIfActive();
    el.btnImpExtract.disabled = false;
    closeImportModal();
    state.playMs = 0;
    requestRender();
  });

  // 控件绑定
  el.selLeft.addEventListener("change", () => {
    state.leftId = el.selLeft.value;
    activateActiveClips();
    updateTimeRange();
    rebuildMetricsCache();
    refreshGrowthIfActive();
    requestRender();
  });
  el.selRight.addEventListener("change", () => {
    selectRightClipById(el.selRight.value);
  });
  el.selSkill.addEventListener("change", () => {
    state.skill = el.selSkill.value || "fh_loop";
    state.lastCoachKey = "";
    state.lastPausedKey = "";
    rebuildMetricsCache();
    renderBookmarks();
    requestRender();
  });
  el.selHand.addEventListener("change", () => {
    state.hand = el.selHand.value || "right";
    state.lastCoachKey = "";
    state.lastPausedKey = "";
    rebuildMetricsCache();
    renderBookmarks();
    requestRender();
  });

  document.querySelectorAll(".mode-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".mode-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.mode = b.dataset.mode;
      requestRender();
    });
  });
  document.querySelectorAll(".preset-btn").forEach((b) => {
    b.addEventListener("click", () => applyVisualPreset(b.dataset.preset));
  });
  document.querySelectorAll(".spd-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".spd-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.speed = Number(b.dataset.spd) || 0.25;
    });
  });
  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => switchTab(b.dataset.tab));
  });
  el.sourceBadgeTop.addEventListener("click", () => switchTab("ai"));
  el.btnToggleFine.addEventListener("click", () => {
    el.fineBar.classList.toggle("hidden");
  });

  [el.chkTrail, el.chkSkel, el.chkHead, el.chkElbow, el.chkBlend, el.chkPause].forEach((c) => {
    c.addEventListener("change", () => {
      document.querySelectorAll(".preset-btn").forEach((x) => x.classList.remove("active"));
      requestRender();
    });
  });
  [el.offLeft, el.offRight].forEach((c) => {
    c.addEventListener("change", () => {
      updateTimeRange();
      rebuildMetricsCache();
      renderBookmarks();
      refreshGrowthIfActive();
      requestRender();
    });
    c.addEventListener("input", () => {
      updateTimeRange();
      rebuildMetricsCache();
      renderBookmarks();
      refreshGrowthIfActive();
      requestRender();
    });
  });
  [el.gAlpha, el.gOffX, el.gOffY, el.gScale].forEach((c) => {
    c.addEventListener("input", requestRender);
    c.addEventListener("change", requestRender);
  });
  el.btnGhostReset.addEventListener("click", () => {
    el.gAlpha.value = "0.55"; el.gOffX.value = "0"; el.gOffY.value = "0"; el.gScale.value = "1";
    requestRender();
  });

  el.btnPlay.addEventListener("click", () => {
    if (state.freezeHold || state.pauseUntil > performance.now()) resumeFromFreeze();
    else setPlaying(!state.playing);
  });
  el.btnPrev.addEventListener("click", () => { setPlaying(false); stepFrame(-1); });
  el.btnNext.addEventListener("click", () => { setPlaying(false); stepFrame(1); });
  el.btnPrevErr.addEventListener("click", () => stepError(-1));
  el.btnNextErr.addEventListener("click", () => stepError(1));
  el.btnResumeNow.addEventListener("click", resumeFromFreeze);
  el.btnLockFreeze.addEventListener("click", () => setPlaying(false));
  el.pauseScope.addEventListener("change", () => { state.lastPausedKey = ""; requestRender(); });
  el.pauseDur.addEventListener("change", () => { state.lastPausedKey = ""; });
  el.btnContact.addEventListener("click", () => { setPlaying(false); state.playMs = 0; requestRender(); });
  el.timeline.addEventListener("input", () => {
    if (state.playing) setPlaying(false);
    state.playMs = Number(el.timeline.value) || 0;
    requestRender();
  });
  el.timeline.addEventListener("change", () => {
    const clipR = DATA.clips[state.rightId];
    const offR = Number(el.offRight.value) || 0;
    state.playMs = clamp(frameToMs(clipR, getFrameInt(clipR, Number(el.timeline.value) || 0, offR), offR), state.rangeMinMs, state.rangeMaxMs);
    requestRender();
  });

  el.btnRunAI.addEventListener("click", runMediaPipeAI);
  el.btnUsePreset.addEventListener("click", () => {
    state.useAI = false;
    syncSourceBadges(false);
    rebuildMetricsCache();
    renderBookmarks();
    requestRender();
  });

  // 局部同步放大镜：预设聚焦 + 滚轮缩放 + 按住拖拽平移 + 双击复位
  document.querySelectorAll(".zoom-btn").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".zoom-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      state.zoom.preset = b.dataset.zoom || "full";
      state.zoom.scale = state.zoom.preset === "full" ? 1 : state.zoom.scale;
      state.zoom.panX = 0;
      state.zoom.panY = 0;
      requestRender();
    });
  });
  let panDrag = null;
  const bindZoomCanvas = (cv) => {
    if (!cv) return;
    cv.addEventListener("wheel", (e) => {
      e.preventDefault();
      const base = state.zoom.preset === "full" ? state.zoom.scale : Math.max(1.95, state.zoom.scale);
      state.zoom.scale = clamp(base - e.deltaY * 0.0018, 1, 2.8);
      if (state.zoom.scale <= 1.02 && state.zoom.preset === "full") {
        state.zoom.panX = 0;
        state.zoom.panY = 0;
      }
      requestRender();
    }, { passive: false });
    cv.addEventListener("pointerdown", (e) => {
      if (state.zoom.preset === "full" && state.zoom.scale <= 1.02) return;
      panDrag = { x: e.clientX, y: e.clientY, px: state.zoom.panX, py: state.zoom.panY };
      if (cv.setPointerCapture) cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener("pointermove", (e) => {
      if (!panDrag) return;
      const z = state.zoom.preset === "full" ? state.zoom.scale : Math.max(1.95, state.zoom.scale);
      const rect = cv.getBoundingClientRect();
      const ratio = cv.width / Math.max(1, rect.width);
      state.zoom.panX = panDrag.px - ((e.clientX - panDrag.x) * ratio) / z;
      state.zoom.panY = panDrag.py - ((e.clientY - panDrag.y) * ratio) / z;
      requestRender();
    });
    const endPan = () => { panDrag = null; };
    cv.addEventListener("pointerup", endPan);
    cv.addEventListener("pointercancel", endPan);
    cv.addEventListener("dblclick", () => {
      state.zoom.preset = "full";
      state.zoom.scale = 1;
      state.zoom.panX = 0;
      state.zoom.panY = 0;
      document.querySelectorAll(".zoom-btn").forEach((x) => x.classList.toggle("active", x.dataset.zoom === "full"));
      requestRender();
    });
  };
  bindZoomCanvas(el.canvasL);
  bindZoomCanvas(el.canvasR);

  // 统一导出模态框：PNG 关键帧长图 / WebM 慢放对比视频 / 独立 .js 片段
  let expCancelSignal = null;
  let expBusy = false;
  function setExportBusy(on) {
    expBusy = on;
    if (el.btnExpPng) el.btnExpPng.disabled = on;
    if (el.btnExpVid) el.btnExpVid.disabled = on;
    if (el.btnExportClip) el.btnExportClip.disabled = on;
    if (el.btnExpClose) el.btnExpClose.disabled = on;
    if (el.btnExpVidCancel) el.btnExpVidCancel.classList.toggle("hidden", !on);
  }
  el.btnOpenExport.addEventListener("click", () => {
    setPlaying(false);
    el.expStatus.textContent = "就绪（全部导出均在本地浏览器完成，不上传视频）。";
    el.expProgTrack.style.display = "none";
    el.expProgFill.style.width = "0%";
    el.exportModal.classList.add("show");
  });
  el.btnExpClose.addEventListener("click", () => {
    if (expBusy) return;
    el.exportModal.classList.remove("show");
  });
  el.btnExpPng.addEventListener("click", async () => {
    if (!window.PINGPONG_EXPORT || !window.PINGPONG_EXPORT.exportComparisonPNG) return;
    setPlaying(false);
    el.btnExpPng.disabled = true;
    el.expStatus.textContent = "正在离屏拼接高清红绿对比图…";
    try {
      const res = await window.PINGPONG_EXPORT.exportComparisonPNG(exportApi, {
        scope: el.expPngScope.value || "severe"
      });
      el.expStatus.textContent = res.ok
        ? `已导出 ${res.count} 张对比帧：${res.filename}`
        : (res.error || "导出失败，请重试");
    } catch (err) {
      el.expStatus.textContent = `导出失败：${err.message || err}`;
    } finally {
      el.btnExpPng.disabled = false;
    }
  });
  el.btnExpVid.addEventListener("click", async () => {
    if (!window.PINGPONG_EXPORT || !window.PINGPONG_EXPORT.recordComparisonVideo) return;
    setPlaying(false);
    expCancelSignal = { cancelled: false };
    setExportBusy(true);
    el.expProgTrack.style.display = "block";
    el.expProgFill.style.width = "2%";
    el.expStatus.textContent = "正在本地录制慢放对比视频（请保持本标签页在前台）…";
    try {
      const res = await window.PINGPONG_EXPORT.recordComparisonVideo(
        exportApi,
        {
          speed: Number(el.expVidSpeed.value) || 0.25,
          freezeOnErr: el.chkExpFreeze.checked,
          signal: expCancelSignal
        },
        (ratio, cur, total) => {
          el.expProgFill.style.width = `${Math.round(ratio * 100)}%`;
          el.expStatus.textContent = `正在录制 ${Math.round(ratio * 100)}%（第 ${cur}/${total} 帧）…`;
        }
      );
      if (res.cancelled) {
        el.expStatus.textContent = "已取消录制。";
      } else if (res.ok) {
        el.expStatus.textContent = `录制完成并已下载：${res.filename}`;
      } else {
        el.expStatus.textContent = res.error || "录制失败";
      }
    } catch (err) {
      el.expStatus.textContent = `录制失败：${err.message || err}`;
    } finally {
      expCancelSignal = null;
      setExportBusy(false);
    }
  });
  el.btnExpVidCancel.addEventListener("click", () => {
    if (expCancelSignal) expCancelSignal.cancelled = true;
    el.expStatus.textContent = "正在停止并清理录制…";
  });

  // 导出当前右侧对比片段为独立 clips/*.js 文件
  el.btnExportClip.addEventListener("click", () => {
    const clip = DATA.clips[state.rightId];
    if (!clip) return;
    const outObj = {
      id: clip.id,
      fps: getClipFps(clip),
      width: clip.width || 720,
      height: clip.height || 720,
      name: clip.name,
      tag: clip.tag || "用户导出片段",
      angleNote: clip.angleNote || "",
      isDemo: !!clip.isDemo,
      contactFrame: clip.contactFrame,
      frames: clip.frames,
      anchors: clip.anchors,
      annotations: clip.annotations || [],
      events: getClipEvents(clip)
    };
    if (state.useAI && state.aiPoses[clip.id]) {
      const anch = {};
      state.aiPoses[clip.id].forEach((p, idx) => { if (p) anch[String(idx)] = p; });
      outObj.anchors = anch;
    }
    const content = `window.REGISTER_PINGPONG_CLIP(${JSON.stringify(outObj)});\n`;
    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clip.id.replace(/[^a-zA-Z0-9_-]/g, "_")}.js`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  el.taskUpload.addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (state.localTaskUrl) URL.revokeObjectURL(state.localTaskUrl);
    state.localTaskUrl = URL.createObjectURL(f);
    el.aiStatus.textContent = `已挂载本地模型：${f.name}（点击左侧按钮运行追踪）`;
    hideAIError();
  });

  bindSparkSeek(el.sparkHead);
  bindSparkSeek(el.sparkSpeed);

  // 3 顺位打卡持久化
  const TODO_KEY = "pingpang_todos_v1";
  let savedTodos = {};
  try { savedTodos = JSON.parse(localStorage.getItem(TODO_KEY) || "{}"); } catch (_) {}
  document.querySelectorAll("[data-todo]").forEach((cb) => {
    cb.checked = !!savedTodos[cb.dataset.todo];
    cb.addEventListener("change", () => {
      savedTodos[cb.dataset.todo] = cb.checked;
      try { localStorage.setItem(TODO_KEY, JSON.stringify(savedTodos)); } catch (_) {}
    });
  });

  // 键盘快捷键
  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (state.freezeHold || state.pauseUntil > performance.now()) resumeFromFreeze();
      else setPlaying(!state.playing);
    } else if (e.code === "ArrowLeft") {
      e.preventDefault(); setPlaying(false); stepFrame(-1);
    } else if (e.code === "ArrowRight") {
      e.preventDefault(); setPlaying(false); stepFrame(1);
    } else if (e.key === "[") {
      e.preventDefault(); stepError(-1);
    } else if (e.key === "]") {
      e.preventDefault(); stepError(1);
    } else if (e.key === "c" || e.key === "C") {
      setPlaying(false); state.playMs = 0; requestRender();
    }
  });

  // 初始化（按需加载左右 2 段，避免长期片段增多爆显存）
  Object.values(DATA.clips).forEach((c) => {
    state.presetPoses[c.id] = interpolateClipAnchors(c);
  });
  activateActiveClips();
  updateTimeRange();
  populateSelectors();
  rebuildMetricsCache();
  renderBookmarks();
  renderAll();
})();
