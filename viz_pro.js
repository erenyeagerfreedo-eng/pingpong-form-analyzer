(function () {
  "use strict";

  const MIN_MS = -700;
  const MAX_MS = 500;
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

  const CHAIN_COLORS = {
    hip: "#b57614",      // 温润砂金
    shoulder: "#2f6fb0", // 雾蓝
    elbow: "#7c5cbf"     // 灰紫
  };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function smoothSeries(arr) {
    const n = arr.length;
    if (n < 3) return arr.slice();
    const out = new Array(n);
    out[0] = arr[0];
    out[n - 1] = arr[n - 1];
    for (let i = 1; i < n - 1; i++) {
      out[i] = arr[i - 1] * 0.25 + arr[i] * 0.5 + arr[i + 1] * 0.25;
    }
    return out;
  }

  function dist2(a, b) {
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
  }

  function dist3(a, b) {
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : 0;
  }

  function mid2(a, b) {
    return a && b ? [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5] : null;
  }

  function mid3(a, b) {
    return a && b ? [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5] : null;
  }

  function angleDiffRad(a1, a2) {
    let d = a2 - a1;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  }

  // =========================================================================
  // 模块 1：发力链条时序图（Kinematic Sequence：髋 -> 肩 -> 肘 -> 腕）
  // =========================================================================
  function computeKinematicChain(poses2d, worldPoses3d, clip, fps, hand) {
    const useFps = (clip && clip.fps) || fps || 20;
    const isLeft = hand === "left";
    const eKey = isLeft ? "lElbow" : "rElbow";
    const wKey = isLeft ? "lWrist" : "rWrist";
    const is3D = !!(worldPoses3d && worldPoses3d.length && worldPoses3d.some(Boolean));
    const src = is3D ? worldPoses3d : (poses2d || []);
    const n = src.length;
    const empty = {
      is3D,
      hip: [], shoulder: [], elbow: [], wrist: [],
      peaks: { hip: null, shoulder: null, elbow: null, wrist: null },
      verdict: { status: "na", shortLabel: "待追踪", summary: "暂无骨骼数据", detail: "请切换内置预设或运行 AI 追踪" }
    };
    if (!clip || n < 3 || !src.some(Boolean)) return empty;

    const rawHip = new Array(n).fill(0);
    const rawShd = new Array(n).fill(0);
    const rawElb = new Array(n).fill(0);
    const rawWri = new Array(n).fill(0);

    for (let i = 1; i < n; i++) {
      const p = src[i];
      const prev = src[i - 1];
      if (!p || !prev) continue;

      if (is3D) {
        const hp0 = mid3(prev.lHip, prev.rHip), hp1 = mid3(p.lHip, p.rHip);
        const sp0 = mid3(prev.lShoulder, prev.rShoulder), sp1 = mid3(p.lShoulder, p.rShoulder);
        if (prev.lHip && prev.rHip && p.lHip && p.rHip) {
          const a0 = Math.atan2(prev.rHip[2] - prev.lHip[2], prev.rHip[0] - prev.lHip[0]);
          const a1 = Math.atan2(p.rHip[2] - p.lHip[2], p.rHip[0] - p.lHip[0]);
          rawHip[i] = angleDiffRad(a0, a1) * useFps + dist3(hp0, hp1) * useFps * 1.4;
        }
        if (prev.lShoulder && prev.rShoulder && p.lShoulder && p.rShoulder) {
          const a0 = Math.atan2(prev.rShoulder[2] - prev.lShoulder[2], prev.rShoulder[0] - prev.lShoulder[0]);
          const a1 = Math.atan2(p.rShoulder[2] - p.lShoulder[2], p.rShoulder[0] - p.lShoulder[0]);
          rawShd[i] = angleDiffRad(a0, a1) * useFps + dist3(sp0, sp1) * useFps * 1.2;
        }
        rawElb[i] = dist3(prev[eKey], p[eKey]) * useFps;
        rawWri[i] = dist3(prev[wKey], p[wKey]) * useFps;
      } else {
        const hp0 = mid2(prev.lHip, prev.rHip), hp1 = mid2(p.lHip, p.rHip);
        const sp0 = mid2(prev.lShoulder, prev.rShoulder), sp1 = mid2(p.lShoulder, p.rShoulder);
        const hw0 = dist2(prev.lHip, prev.rHip), hw1 = dist2(p.lHip, p.rHip);
        const sw0 = dist2(prev.lShoulder, prev.rShoulder), sw1 = dist2(p.lShoulder, p.rShoulder);
        rawHip[i] = (dist2(hp0, hp1) + Math.abs(hw1 - hw0) * 1.65) * useFps;
        rawShd[i] = (dist2(sp0, sp1) + Math.abs(sw1 - sw0) * 1.45) * useFps;
        rawElb[i] = dist2(prev[eKey], p[eKey]) * useFps;
        rawWri[i] = dist2(prev[wKey], p[wKey]) * useFps;
      }
    }

    const sHip = smoothSeries(rawHip);
    const sShd = smoothSeries(rawShd);
    const sElb = smoothSeries(rawElb);
    const sWri = smoothSeries(rawWri);

    // 统一寻找触球加速窗口 [-400ms, +200ms] 内的波峰
    const winStart = Math.max(1, Math.round(clip.contactFrame - 0.40 * useFps));
    const winEnd = Math.min(n - 1, Math.round(clip.contactFrame + 0.20 * useFps));

    const normalize = (arr) => {
      const mx = Math.max(1e-4, ...arr);
      return arr.map((v) => clamp(v / mx, 0, 1));
    };
    const findPeak = (arr) => {
      let bestI = winStart, bestV = -1;
      for (let i = winStart; i <= winEnd; i++) {
        if (arr[i] > bestV) { bestV = arr[i]; bestI = i; }
      }
      return {
        idx: bestI,
        rel: bestI - clip.contactFrame,
        ms: Math.round(((bestI - clip.contactFrame) / useFps) * 1000),
        val: bestV
      };
    };

    const hip = normalize(sHip);
    const shoulder = normalize(sShd);
    const elbow = normalize(sElb);
    const wrist = normalize(sWri);
    const peaks = {
      hip: findPeak(hip),
      shoulder: findPeak(shoulder),
      elbow: findPeak(elbow),
      wrist: findPeak(wrist)
    };

    // 判定鞭打顺序：理想是 hip <= shoulder <= elbow <= wrist 且腕接近 0ms
    const h = peaks.hip.ms, s = peaks.shoulder.ms, e = peaks.elbow.ms, w = peaks.wrist.ms;
    const fmt = (m) => `${m > 0 ? "+" : ""}${m}ms`;
    const summary = `髋(${fmt(h)}) → 肩(${fmt(s)}) → 肘(${fmt(e)}) → 腕(${fmt(w)})`;

    let status = "ok", shortLabel = "先转腰后甩臂", detail = "由下而上逐级传递，鞭打顺序流畅";
    const orderScore =
      (h <= s ? 1 : 0) +
      (s <= e ? 1 : 0) +
      (e <= w ? 1 : 0);
    const spread = w - h;

    if (orderScore === 3 && Math.abs(w) <= 100 && spread >= 50) {
      status = "ok";
      shortLabel = "先转腰后甩臂";
      detail = "髋先启动、肩肘接力、腕峰贴近触球，发力链清晰";
    } else if (w < s || w < h) {
      status = "bad";
      shortLabel = "手臂抢先于腰";
      detail = "手腕早于腰肩到达峰值，易出现纯用手抡球";
    } else if (orderScore >= 2 && Math.abs(w) <= 150) {
      status = "warn";
      shortLabel = spread < 50 ? "各部位偏挤" : "顺序基本顺";
      detail = spread < 50
        ? "各部位波峰挤得偏近，可再先蹬转髋再甩小臂"
        : "大顺序基本对了，局部衔接还可以再拉开一点鞭打感";
    } else {
      status = "bad";
      shortLabel = "发力略脱节";
      detail = "发力时序略乱或腕峰偏离触球，容易发力发虚";
    }

    return { is3D, hip, shoulder, elbow, wrist, peaks, verdict: { status, shortLabel, summary, detail } };
  }

  // =========================================================================
  // 模块 2：听声辨拍自动寻峰（识别长视频中的候选击球触球点，零依赖）
  // =========================================================================
  async function detectImpactTimesFromFile(file) {
    if (!file) return { times: [], error: "未选择视频文件" };
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return { times: [], error: "当前浏览器不支持 Web Audio 解码" };

    let ctx = null;
    try {
      const buf = await file.arrayBuffer();
      ctx = new AC();
      const audio = await ctx.decodeAudioData(buf.slice(0));
      const ch = audio.getChannelData(0);
      const sr = audio.sampleRate;
      const win = Math.max(128, Math.floor(sr * 0.012)); // 12ms 滑动窗口
      const bins = Math.floor(ch.length / win);
      if (bins < 10) return { times: [], error: "音频过短，无法检测击球声" };

      // 一阶高频差分能量：乒乓球击球声（啪）高频陡升非常显著
      const energy = new Float32Array(bins);
      let sum = 0;
      for (let b = 0; b < bins; b++) {
        const s = b * win;
        let e = 0;
        for (let i = 1; i < win; i++) {
          const d = ch[s + i] - ch[s + i - 1];
          e += d * d;
        }
        energy[b] = e / win;
        sum += energy[b];
      }
      const mean = sum / bins;
      let varSum = 0;
      for (let b = 0; b < bins; b++) {
        const df = energy[b] - mean;
        varSum += df * df;
      }
      const std = Math.sqrt(varSum / bins);
      const thresh = mean + Math.max(std * 2.2, mean * 1.8);

      // 寻找局部极大值（最小间隔 0.85s，跳过首尾 0.15s）
      const minGapBins = Math.floor(0.85 / (win / sr));
      const peaks = [];
      for (let b = 12; b < bins - 12; b++) {
        const v = energy[b];
        if (v < thresh) continue;
        if (v >= energy[b - 1] && v >= energy[b + 1]) {
          peaks.push({ t: (b * win) / sr, v });
        }
      }
      // 按强度排序并做非极大值抑制，最多保留 12 个最清脆触球点
      peaks.sort((a, b) => b.v - a.v);
      const picked = [];
      for (const pk of peaks) {
        if (picked.every((x) => Math.abs(x.t - pk.t) * sr >= minGapBins * win)) {
          picked.push(pk);
          if (picked.length >= 12) break;
        }
      }
      picked.sort((a, b) => a.t - b.t);
      return { times: picked.map((p) => Number(p.t.toFixed(2))), error: "" };
    } catch (err) {
      return { times: [], error: `音频解析失败（可能无音轨或编码不支持）：${err.message || err}` };
    } finally {
      if (ctx && ctx.close) ctx.close().catch(() => {});
    }
  }

  // =========================================================================
  // 模块 3：免 API 本地 AI 4 类自动诊断（仅用于无手工 events 的新导入视频）
  // =========================================================================
  function calcAngleDeg(a, b, c) {
    if (!a || !b || !c) return null;
    const v1x = a[0] - b[0], v1y = a[1] - b[1];
    const v2x = c[0] - b[0], v2y = c[1] - b[1];
    const n1 = Math.hypot(v1x, v1y), n2 = Math.hypot(v2x, v2y);
    if (n1 < 1e-4 || n2 < 1e-4) return null;
    return Math.round((Math.acos(clamp((v1x * v2x + v1y * v2y) / (n1 * n2), -1, 1)) * 180) / Math.PI);
  }

  function buildAutoAIEvents(poses, clip, opts) {
    const skill = (opts && opts.skill) || "fh_loop";
    if (skill === "free") return [];
    const isLeft = (opts && opts.hand) === "left";
    const sKey = isLeft ? "lShoulder" : "rShoulder";
    const eKey = isLeft ? "lElbow" : "rElbow";
    const wKey = isLeft ? "lWrist" : "rWrist";
    const kKey = isLeft ? "lKnee" : "rKnee";
    const sideTxt = isLeft ? "左" : "右";

    if (!clip || !poses || !poses.length || !poses.some(Boolean)) return [];
    const out = [];
    const clipFps = clip.fps || 20;
    const cf = clip.contactFrame || Math.round(0.7 * clipFps);
    const rPose = poses[0] || poses.find(Boolean);
    const ankleY = rPose && rPose.lAnkle && rPose.rAnkle ? (rPose.lAnkle[1] + rPose.rAnkle[1]) * 0.5 : 0.85;
    const bodyH = rPose && rPose.head ? Math.max(0.25, ankleY - rPose.head[1]) : 0.65;

    // 1. P0：准备站直未坐胯（发球除外）
    if (skill !== "serve") {
      const readyEnd = Math.min(poses.length - 1, Math.max(2, Math.round(cf - 0.45 * clipFps)));
      for (let i = 0; i <= readyEnd; i++) {
        const p = poses[i];
        if (!p) continue;
        const lk = calcAngleDeg(p.lHip, p.lKnee, p.lAnkle);
        const rk = calcAngleDeg(p.rHip, p.rKnee, p.rAnkle);
        const ang = (lk != null && rk != null) ? Math.min(lk, rk) : (lk != null ? lk : rk);
        if (ang != null && ang > 158) {
          out.push({
            frame: i,
            severity: "P0",
            phase: "准备阶段",
            title: `AI 检出：准备偏直（${ang}°）`,
            target: kKey,
            color: "#c94a4a",
            cause: `AI 测算准备期膝盖角投影约 ${ang}°，腿偏直未坐胯，下板需重新蹲身。`,
            fix: "口令「坐矮凳，锁住微屈膝」。两板之间膝盖保持弯曲不立正。",
            refTitle: "屈膝坐胯准备",
            refDo: "两板之间双膝始终深弯，重心稳定压在前脚掌。",
            refWhy: "启动蹬转更快，头顶高度起伏更小。"
          });
          break;
        }
      }
    }

    // 2. P1：弯腰头起伏过大
    if (rPose && rPose.head) {
      let maxDrop = 0, dropIdx = -1;
      for (let i = 1; i < cf; i++) {
        const p = poses[i];
        if (!p || !p.head) continue;
        const drop = (p.head[1] - rPose.head[1]) / bodyH;
        if (drop > maxDrop) { maxDrop = drop; dropIdx = i; }
      }
      if (dropIdx >= 0 && maxDrop > 0.14) {
        out.push({
          frame: dropIdx,
          severity: "P1",
          phase: skill === "serve" ? "抛球引拍" : "引拍蓄力",
          title: `AI 检出：头起伏过大（↓${Math.round(maxDrop * 100)}%）`,
          target: "head",
          color: "#d97736",
          cause: `引拍期头顶相对准备位置下坠约 ${Math.round(maxDrop * 100)}% 身高，重心起伏偏大。`,
          fix: skill === "serve" ? "口令「稳住头，腰肩微转」。避免过度低头压身。" : "口令「稳住脊柱，不折腰」。挺稳上身靠转髋/沉胯带拍。",
          refTitle: "头部稳、转腰不折腰",
          refDo: "保持脊柱中轴稳定，避免大幅低头弯腰。",
          refWhy: "击球视野更稳，下一板衔接更快。"
        });
      }
    }

    // 3. P2：引拍最低点死等停顿（仅正手拉球）
    if (skill === "fh_loop") {
      let maxWY = -Infinity, maxWIdx = -1;
      for (let i = 0; i < cf; i++) {
        const p = poses[i];
        if (p && p[wKey] && p[wKey][1] > maxWY) { maxWY = p[wKey][1]; maxWIdx = i; }
      }
      if (Number.isFinite(maxWY)) {
        let cnt = 0;
        for (let i = 0; i < cf; i++) {
          const p = poses[i];
          if (p && p[wKey] && p[wKey][1] >= maxWY - 0.025) cnt++;
        }
        const pauseMs = Math.round((cnt / clipFps) * 1000);
        if (pauseMs >= 150 && maxWIdx >= 0) {
          out.push({
            frame: maxWIdx,
            severity: "P2",
            phase: "引拍最低点",
            title: `AI 检出：底部停顿（约 ${pauseMs}ms）`,
            target: wKey,
            color: "#b57614",
            cause: `持拍手腕在引拍最低点停留约 ${pauseMs}ms，蓄力弹性有所流失。`,
            fix: "口令「晚落手，一沉二甩不停顿」。到位立刻蹬转前挥。",
            refTitle: "到位即反弹",
            refDo: "拍到最低点不死等，顺势直接启动前挥。",
            refWhy: "保持连续鞭打节奏，出球更冲。"
          });
        }
      }
    }

    // 4. P0：触球后架肘 / 耸肩（正手与反手均检测持拍肘）
    if (skill === "fh_loop" || skill === "bh_loop") {
      const postEnd = Math.min(poses.length - 1, Math.round(cf + 0.22 * clipFps));
      for (let i = Math.max(0, cf); i <= postEnd; i++) {
        const p = poses[i];
        if (p && p[eKey] && p[sKey] && p[eKey][1] <= p[sKey][1] + 0.04) {
          out.push({
            frame: i,
            severity: "P0",
            phase: "随挥加速",
            title: "AI 检出：架肘 / 耸肩",
            target: eKey,
            color: "#c94a4a",
            cause: `AI 测算该帧${sideTxt}肘已接近或高于${sideTxt}肩高度，容易出现架肘或耸肩代偿。`,
            fix: `口令「沉肘松肩，干脆制动」，让${sideTxt}耳与${sideTxt}肩留出空隙。`,
            refTitle: "肘低于肩、松沉制动",
            refDo: `${sideTxt}肘保持在身体前方低于肩，小臂自然加速收拍。`,
            refWhy: "避免肩颈代偿锁死发力链，让鞭打更流畅。"
          });
          break;
        }
      }
    }

    return out.sort((a, b) => a.frame - b.frame);
  }

  window.PINGPONG_PRO = {
    computeKinematicChain,
    detectImpactTimesFromFile,
    buildAutoAIEvents
  };
})();
