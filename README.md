# 小鸟重案组资料库（bird82）

上海放生调查小组共用资料库前端（静态单页 PWA + Supabase 后端）。

## 目录结构

- `src/`：前端源码（HTML 骨架、分模块 CSS/JS 与打包脚本 `src/build.py`），说明见 [src/README.md](src/README.md)
- `index.html`：网站正式入口，由 `python3 src/build.py` 生成，**不要直接修改**
- `config.js`：公开的 Supabase 连接地址与 publishable key
- `sw.js` / `manifest.webmanifest`：PWA 配置与离线缓存（现场断网可用）
- `vendor/`：本地化的第三方库（Supabase、Leaflet、PDF.js、SheetJS）
- `templates/`：组员批量导入资料用的 Excel 模板
- `room/`：3D 侦探档案室（独立页面，开发中）
- `.github/workflows/keep-alive.yml`：每日保活 Supabase 免费项目

## 修改与打包

修改 `src/` 下任意文件后运行：

```bash
python3 src/build.py
```

脚本会自动执行 JS 语法检查并重新生成根目录 `index.html`。

## 目录协作分工

- 主站前端开发：只改 `src/`、`sw.js`、`manifest.webmanifest`、`templates/` 与根目录构建产物 `index.html`
- 3D 档案室开发：只改 `room/`（提交前确认只提交 `room/` 改动，推送前先 `git pull --rebase`；不把 `room/` 资源加入主站 `sw.js` 预缓存；后续对接主站入口与 `#/item/编号` 跳链时在此文档记下约定）
- 资料整理与更新：基于私密备份仓库 `bird82-files`（查询前先 `git pull`）与「待整理」导出包进行，不改本仓库代码

## 隐私红线

本仓库用于部署前端页面，**切勿**在此仓库中提交任何受访者资料、访谈记录、录音、私人联系方式或小组内部目录清单。
