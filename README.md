# Slide Print Lab  ·  课件打印工作台

[![CI](https://github.com/Fcp888/slide-print-lab/actions/workflows/deploy-pages.yml/badge.svg?branch=main)](https://github.com/Fcp888/slide-print-lab/actions/workflows/deploy-pages.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-2563eb)](https://fcp888.github.io/slide-print-lab/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Turn a dark lecture deck or a stack of scans into a printable handout in your browser.** Compare the pixels, check both sides of the sheet, then save a PDF. No uploads, account, API key or remote conversion service.

**把深色课件和扫描讲义整理成可直接打印的 PDF。** 拖动滑块对照原稿，检查拼版和装订边，再导出。文件只在浏览器中处理，无需账号。

[在线体验 / Live Demo](https://fcp888.github.io/slide-print-lab/) · [English](#english) · [中文](#中文) · [Local development / 本地开发](#development)

![Slide Print Lab interactive comparison studio](docs/studio.png)

| Original PDF · 原稿 | Filtered PDF · 处理后 |
| --- | --- |
| ![Four original slides on A4](docs/native.png) | ![Same sheet with dark backgrounds whitened and scan shadows reduced](docs/filtered.png) |

To reproduce the filtered A4 sheet in v1.1.0, leave **Smart bleach** as the global preset, click page 3 in the demo and choose **Remove shadows** for that worksheet. Export once to print both presets on the same sheet.

在 v1.1.0 中复现右图时，保留全局预设「智能省墨」，点击示例第 3 页，将该页预设改为「扫描去阴影」。一次导出即可在同一张 A4 纸上分别处理课件和练习页。

## English

Start with **Try Demo Lecture Deck**. The app builds 12 pages in memory. Compare the wave plots on page 1, try shadow removal on page 3 and crop the wide margins on page 6. Adding your first file replaces the demo. Subsequent imports append to the queue.

| Step | Controls |
| --- | --- |
| Collect | Drop PDFs, JPEG, PNG or WebP together. Each batch sorts naturally by filename. |
| Select | Enter `1-3, 5, 8-10` using current queue positions, or check individual pages. Drag to reorder or use the arrows. Rotate in 90° steps. |
| Process | Drag the comparison handle. Adjust brightness, contrast, white clip and scan strength. Enable crop to detect each page separately. |
| Impose | Select A4, A3, ISO B5 or US Letter. Choose 1, 2, 4, 6 or 9 pages per side. Auto maximizes total fitted area using the rotated source ratios before crop. |
| Verify | Inspect sheet previews, margins, gutter, gap, guides, frames and page numbers. Numbers follow the selected reading order. |
| Print | Export at 120, 180 or 240 DPI. Print at **Actual size / 100%** with one PDF page per side. Disable additional printer scaling and N-up. |

### Choosing a preset

In **Filters**, choose a **Global preset**, then click a thumbnail to set that page’s preset. **Use global** follows future changes. Choosing a specific preset pins it to the page, even if it matches the current global preset. A dot beside the page number marks each override. Reordering or unchecking a page keeps its override. Choose **Use global** to clear one, or **Reset overrides** to clear all, including unchecked pages.

Compare, ink estimates, sheet previews and PDF export use each page’s preset. Fine tuning and crop settings are shared. With **Keep PDF vectors** enabled, eligible **Original** PDF pages retain text and paths alongside rasterized slides and scans in the same export.

| Preset | Good starting point |
| --- | --- |
| Original | Keep PDF text and paths by enabling **Keep PDF vectors** with crop off, brightness and contrast at 0 and white clip at 255. |
| Smart bleach | Light lettering on dark slides. A luminance histogram detects dark pages, then the filter whitens the background and darkens colored marks while retaining hue. |
| High contrast | Desaturate charts and boost contrast for grayscale printers. |
| Remove shadows | Flatten uneven paper lighting using interpolated local background estimates. Raise strength gradually on faint pencil marks. |
| Black & white | Threshold high-contrast text. Check fine lines, photos and small type before printing. |

**Duplex.** Normal order alternates the gutter left and right by logical output side. For manual duplex, print odd sides first and reversed evens second. Split the exported PDF after half the sides rounded up. Set aside the unmatched final sheet before refeeding an odd count. Feed direction varies, so test with four numbered pages. Saddle stitch uses landscape pairs, pads to a multiple of four and places the gutter at the fold. Use short-edge duplex, fold at the center and disable the printer's own booklet feature.

**Privacy and offline use.** The production build caches its own static assets, including PDF.js, fonts, CMaps and codecs. On HTTPS or localhost, wait for **Offline ready** before disconnecting. The first visit requires access to the host. If the browser evicts site storage, reopen online or serve the built folder locally. Files and edits stay in memory and disappear on reload. No analytics or third-party CDN requests.

**What the numbers mean.** Coverage averages inverse luminance over the current full preview before cropping. Savings are relative to the original value. A negative value means more coverage. Neither metric predicts cartridge yield, toner chemistry, color separation or paper savings.

**Limits.** Cropping uses the perimeter color, sensitivity and padding as a percentage of the shorter edge. Uneven borders, faint details and noisy scans can fool it. Review every sheet. Preview and export have different resolutions. Filtered pages and photos become high-quality JPEG images. Target DPI is limited by source detail and a working canvas cap of 16 megapixels and 8192 pixels per edge. Export releases each canvas in turn, but decoded photos, source documents and the final PDF still need memory. Cancel takes effect between processing steps. Split very large jobs if needed. Encrypted PDFs, OCR, form preservation, annotations and signatures are outside the supported workflow.

## 中文

打开工作台即生成 12 页示例课件。第 1 页适合对比深色背景，第 3 页可测试扫描去阴影，第 6 页可测试大白边裁切。首次导入会替换示例，以后导入的文件追加到队尾。清空列表后，点击「试用示例课件」可重新载入。

| 步骤 | 操作 |
| --- | --- |
| 导入 | 一次拖入多份 PDF、JPG、PNG 或 WebP。每批按文件名自然排序。 |
| 选页 | 输入当前列表位置，如 `1-3, 5, 8-10`，也可逐页勾选。拖动缩略图或使用箭头排序，支持旋转和删除。 |
| 调图 | 左右拖动分隔线对照原稿。调整亮度、对比度、纸白阈值和去阴影强度。开启自动裁边后逐页检测。 |
| 拼版 | 选择 A4、A3、ISO B5 或 Letter，每面可放 1、2、4、6、9 页。自动方向按旋转后、裁切前的页面比例计算总可用面积。 |
| 检查 | 在拼版预览中检查毫米边距、装订留白、页间距、虚线、边框和页码。页码按所选内容的阅读顺序编号。 |
| 打印 | 选择草稿 120、打印 180 或精细 240 DPI。打印机选择「实际大小 / 100%」，每面一页，关闭二次缩放和多合一。 |

### 选择预设

在「图像处理」中选择「全局预设」，再点击缩略图设置单页预设。默认「跟随全局」。单独指定预设后，页码旁会出现圆点。即使所选预设与当前全局预设相同，之后更改全局预设、排序或取消勾选也不会改变该页的选择。选「跟随全局」可恢复当前页，点击「重置所有单页预设」可恢复全部页面，包括未勾选的页面。

对比预览、省墨估算、拼版预览和 PDF 导出均使用各页的预设。精细调整和自动裁边设置由所有页面共用。开启「保留 PDF 矢量」后，符合下表条件的「保留原稿」PDF 页面可保留文字和路径，与栅格化的课件和扫描页一起导出。

| 预设 | 适用场景 |
| --- | --- |
| 保留原稿 | 关闭裁边，亮度和对比度设为 0，纸白阈值设为 255，可开启「保留 PDF 矢量」，保留原有可选文字和路径。 |
| 智能省墨 | 亮度直方图识别深色课件，背景转白，彩色标注保留色相并加深。 |
| 高对比灰度 | 强化灰度图表与文字对比，适合黑白打印机。 |
| 扫描去阴影 | 估算局部纸张亮度并校正光照。铅笔字较浅时逐步增加强度。 |
| 黑白二值化 | 适合文字与线稿。打印前检查细线、小字和照片。 |

**双面与骑马钉。** 正常顺序按印面奇偶交替左右装订边。手动双面先印奇数面，再印倒序偶数面，分批位置是总印面数除以二并向上取整。总面数为奇数时，回放前先取出末张。不同机型进纸方向有差异，先用四页试印。骑马钉固定横向双拼，自动补空白至四的倍数，装订留白位于中缝。选择短边翻转，关闭打印机自带的小册子功能。

**离线与隐私。** 首次打开需要访问静态站点。在 HTTPS 或 localhost 下，等顶部显示「已支持离线」再断网。缓存只包含应用资源、PDF.js、字库、字符映射和解码器。浏览器清理缓存后需要重新加载站点，或通过本机静态服务器访问。无统计脚本和第三方 CDN。刷新即清空文件和调整记录。

**估算与限制。** 省墨率按当前页裁切前的平均亮度变化计算，负数代表覆盖率增加。实际耗材受打印机和色彩分离影响。裁边按四周颜色估算，安全留白按短边百分比计算。浅色细节、噪点和不均匀边框可能误判，请逐面复核。预览与导出分辨率不同。图片和处理后的页面以高质量 JPEG 嵌入，工作画布上限为 1600 万像素、单边 8192 像素。逐页释放画布后，原文件、解码照片和最终 PDF 仍占内存。取消在处理步骤之间生效。大文件可分批导出。不支持加密文件、OCR、保留表单、批注或签名。

## Development

Use Node.js 24 and npm. 使用 Node.js 24 和 npm。

```sh
npm ci
npm run dev
npx tsc --noEmit
npm test
npm run build
npm run preview
```

`npm run test:browser` runs the built site under a nested path using installed Chrome. It tests the worker, offline reload, demo downloads and mixed-file booklet export. Set `BROWSER_CHANNEL=msedge` to use Edge. Screenshots and exports go to `.verification/`.

浏览器测试需先构建并安装 Chrome，也可设置环境变量 `BROWSER_CHANNEL=msedge` 使用 Edge。测试覆盖子路径部署、离线刷新、示例导出和混合文件小册子。

**GitHub Pages** · Choose **Settings → Pages → GitHub Actions**. Push to `main` to run checks and deploy `dist/`. Vite uses a relative base and emits a versioned worker. Serve over HTTP(S). Opening `index.html` via `file://` is unsupported.

在仓库设置的 Pages 中选择 GitHub Actions。推送到 `main` 后自动测试并部署。请通过 HTTP(S) 访问构建目录。

[MIT](LICENSE) © Fcp888
