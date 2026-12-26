# 片段目录 `clips/`

本通用版仓库**不包含**任何个人或外部赛事视频片段，只保留一个模板文件 `_template.example.js`。

## 如何添加自己的视频片段

1. **方式一（网页直接导入 + 永久保存）**
   - 在复盘器右上角点击 **「导入新视频」**，选择你的本地视频并提取帧。
   - 点击 **「导出」 → 「导出右侧片段 (.js)」**，把下载的 `.js` 文件放入本目录。
   - 在根目录 `review.html` 底部 `<!-- 片段清单：... -->` 下方新增一行：
     ```html
     <script src="./clips/你的文件名.js"></script>
     ```
2. **方式二（交给 AI 助手导入）**
   - 让支持读写本地文件的 AI 先读取根目录 `00_AI交接与维护指南.md`，再按 SOP 2 将视频转成 `clips/<id>.js` 并用 `verify_anchors.py` 复核骨骼锚点。

> `.gitignore` 已默认忽略 `clips/me_*.js`、`clips/user.js`、`clips/malong.js`、`clips/coach.js` 等文件，避免自己使用时误将私人视频推送到公开仓库。
