# MarkTeX Copy

<img src="icons/icon128.png" width="64" align="right" alt="MarkTeX Copy">

简体中文 | [English](README.en.md)

Chrome / Edge 扩展：把网页和 PDF 的选中内容复制为 **Markdown** 或 **HTML**，公式保留为 **LaTeX**。

<p>
  <img src="docs/popup-light.png" width="280" alt="浅色模式">
  <img src="docs/popup-dark-zh.png" width="280" alt="深色模式">
</p>

## 安装

1. 在 [Releases](https://github.com/GetawayCar1024/marktex-copy/releases) 下载 zip 并解压
2. 打开 `chrome://extensions`（Edge：`edge://extensions`），开启「开发者模式」
3. 点击「加载已解压的扩展程序」，选择解压后的目录

要复制本地文件（`file://`），还需在扩展详情页开启「允许访问文件网址」。

## 使用

- **右键菜单**：复制为 Markdown / HTML 富文本 / HTML 源码；在公式上右键可只复制它的 LaTeX
- **快捷键**：默认 `Alt+Shift+M`（Markdown）、`Alt+Shift+H`（HTML），可在弹窗中修改。仅在有选中内容时生效，也可以设为 `Ctrl+C`
- **弹窗**：复制、预览，以及公式分隔符、图片大小上限、语言（中文 / English）等设置

## 公式

| 来源 | 典型网站 |
| --- | --- |
| KaTeX | ChatGPT、Claude、DeepSeek、Notion、洛谷（仅 HTML 输出时按排版还原） |
| MathJax v2 / v3 / v4 | Stack Exchange、GitHub、各类博客（包括服务器端渲染的页面，如 Hexo 的 hexo-filter-mathjax） |
| MathML | arXiv、Wikipedia |
| `data-tex` 等属性、图片 `alt` | 知乎、Gemini、掘金 |

选区只覆盖公式的一部分时会自动扩展到整个公式。HTML 中的公式可输出为 LaTeX 或 MathML（粘贴到 Word 后可编辑）。

页面中只有公式的排版结果时（服务器端渲染的 MathJax 3 SVG / CHTML、只输出 HTML 的 KaTeX），按排版结构还原 LaTeX：上下标与 `\limits`、数学字体（如 `\mathcal`、`\texttt`）、空白、`\big` 等定界符、`\pmod`、矩阵、分段函数、多行公式与编号等。由排版推断的公式请核对；`\phantom` 等不显示的内容无法还原。

## PDF

浏览器自带的 PDF 阅读器不允许扩展读取选区，因此扩展内置了 [PDF.js](https://github.com/mozilla/pdf.js) 阅读器：

- 默认仍用浏览器自带阅读器；在其中复制时会提示切换到 MarkTeX 阅读器，不会复制原文
- 阅读器与扩展弹窗同一风格，跟随系统浅色 / 深色；侧栏可在页面缩略图、文档大纲等之间切换
- 复制时重建段落、标题、嵌套列表、粗体、代码块、有边框的表格和图片（图片可单独选中，以内嵌图片复制），并把公式还原为 LaTeX：上下标、求和上下限、分式、带次数的根号、数学字体（如 `\mathbb`、`\mathcal`、`\mathfrak`）、重音、二项式、带标注的箭头、矩阵、分段函数和多行公式。正文与标题中的公式均可识别；公式由排版推断，请核对
- Typora 等用 MathJax 导出的 PDF（公式是矢量图形，Windows 与 macOS 导出的都支持）也能识别出公式；大纲标题中的 TeX（上下标、分式、根号、`\mathbb`、`\texttt`、`\text` 等）会显示为公式
- 大纲自动跟随正文的当前章节，并尽量让它停在侧栏中间（大纲开头和结尾除外；支持同页多个章节）；手动浏览大纲时暂停跟随。右下角的按钮可开关自动跟随。页面缩略图同样让当前页停在侧栏中间
- 侧栏也可以用浏览器自带的中键滚动（在大纲条目、缩略图上按中键不会打开新标签页）
- 批注共用撤销 / 重做按钮：`Ctrl+Z` 撤销，`Ctrl+Shift+Z` 或 `Ctrl+Y` 重做；macOS 使用 `⌘Z` / `⇧⌘Z`。输入框和正在编辑的文字保留自身的撤销行为
- 代码块和样例左侧的行号不会被复制（包括 LaTeX listings 排版的样例）；跨页的表格合并为一个；页眉页脚和跨页时被遮住的重复内容会去掉
- `Ctrl+A` 只选中 PDF 内容，并读取全部页面，无需先滚动到底

大纲标题与页面内容是 PDF 中的独立数据。大纲带有 TeX 源码，不代表正文也保留了源码。复制优先保留可读字符：`\texttt` 的字母、标点和数字作为完整文字段输出，无法确定字体时降级为无样式文字，而不是丢弃内容；纯图片或无法识别的矢量字形不做 OCR。

## 其他

- 不用反斜杠转义方括号（`\[ \]` 在很多编辑器里表示公式）
- 识别用 CSS 实现的粗体、斜体和标题，着重号按粗体处理；中文标点紧邻粗体时自动改用 `<strong>`
- 代码块未标注语言时，按内容推断常见语言（C/C++、Python、Java 等）
- 内嵌图片（PDF 中的图片，网页中 `data:` / `blob:` 地址的图片）超过大小上限（默认 100 KB）时自动压缩，其他图片保留为链接
- 浏览器内置页面和扩展商店中无法使用；扫描版 PDF 没有文字可复制

## 开发检查

运行 `node --test tools/test-pdf-math.cjs tools/test-pdf-navigation.cjs`，检查公式还原、大纲定位和撤销 / 重做快捷键。

安装了 `playwright-core` 和 Chromium 时，可运行 `node tools/test-pdf-reader.cjs` 检查真实的滚动、定位及批注操作。`PLAYWRIGHT_MODULE` 可指定已有依赖路径；脚本自行生成测试 PDF。

另外安装了 `mathjax-full` 3 时，可运行 `node tools/test-web-math.cjs` 检查网页公式：用 MathJax 生成 SVG、CHTML 和辅助 MathML，确认还原出的 LaTeX 与原公式显示完全一致，并实际按快捷键复制。`MATHJAX_FULL` 可指定 `mathjax-full` 的包目录。

## License

MIT。内置的 PDF.js 遵循 Apache License 2.0；`src/mathjax-glyphs.js`、`src/mathjax-variants.js` 由 MathJax（Apache License 2.0）的字库生成；图标基于 Markdown 标志（Dustin Curtis，CC0）。
