/**
 * 乒乓球复盘器 · 新视频片段模板（示例文件，不会被 review.html 自动加载）
 *
 * AI 给用户导入新视频的标准步骤：
 * 1. 准备帧数据（任选其一）：
 *    - 有 ffmpeg：用本机 ffmpeg（或 %LOCALAPPDATA%\JianyingPro\Apps\ 下剪映自带 ffmpeg）抽取触球前 0.70s 到后 0.50s 的高清帧（推荐 30fps 或 60fps、720x720 正方形 JPEG，留足头顶与脚底余量）。
 *    - 无 ffmpeg：直接在网页内「导入新视频」，点击「导出 -> 导出右侧片段 (.js)」，再把文件放入 clips/ 交由 AI 补写 events。
 * 2. 复制本文件为 clips/me_YYYYMMDD.js（例如 clips/me_20261225.js），填入下方字段与 base64 frames。
 * 3. 在 review.html 底部「片段清单」注释下新增一行：
 *      <script src="./clips/me_20261225.js"></script>
 * 4. 无需修改 app.js！跑完校验命令后刷新浏览器即可与库中任意参考或历史片段对比。
 */
window.REGISTER_PINGPONG_CLIP({
  id: "me_YYYYMMDD",
  fps: 30,           // 支持 20 / 30 / 60fps 自由混搭，复盘器按真实毫秒自动同步
  width: 720,
  height: 720,
  name: "我的 YYYY-MM-DD（拉下旋）",
  tag: "进阶训练 · 发球机拉下旋",
  angleNote: "请写清机位（正后方 / 右后45°）与球性（拉下旋 / 拉上旋）",
  isDemo: false,
  contactFrame: 21, // 0-indexed：触球 0ms 所在帧索引（30fps 约 0.70s * 30 = 21；60fps 约 42）
  frames: [
    // 共约 1.2s（30fps=38帧，60fps=73帧）的 "data:image/jpeg;base64,..."
  ],
  anchors: {
    // 13 点归一化预设坐标 [x, y]（范围 0..1），若暂无可设 null，用 AI 追踪生成
    // "0": { head:[0.5,0.1], lShoulder:[...], rShoulder:[...], lElbow:[...], rElbow:[...], lWrist:[...], rWrist:[...], lHip:[...], rHip:[...], lKnee:[...], rKnee:[...], lAnkle:[...], rAnkle:[...] }
  },
  annotations: [
    // 兼容旧字段，可选
  ],
  events: [
    // 关键帧自动停顿与两侧镜像诊断（app.js 直接读取此数组）
    {
      frame: 15,                 // 0-indexed，对应上面 frames 数组索引
      severity: "P0",            // "P0" 极严重（默认停） | "P1" 严重（默认停） | "P2" 中等（选“全部”时停）
      phase: "随挥加速",
      title: "示例：架肘 + 耸肩",
      target: "rElbow",          // 必须是 13 关节之一：head/lShoulder/rShoulder/lElbow/rElbow/lWrist/rWrist/lHip/rHip/lKnee/rKnee/lAnkle/rAnkle
      color: "#c94a4a",
      cause: "写清这一帧出现的具体错因。",
      fix: "口令「xxx」。写清可执行改法。",
      refTitle: "示范标准标题",
      refDo: "示范这一帧怎么做好。",
      refWhy: "为什么这样打更稳/更实。",
      // 可选：当左侧选国手正后方时覆盖提示
      // refDoCoach: "...",
      // refWhyCoach: "..."
    }
  ]
});
