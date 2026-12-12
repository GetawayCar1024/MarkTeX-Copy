// Browser regression for formulas on server-rendered MathJax pages:
//   node tools/test-web-math.cjs [extension-directory]
// Requires playwright-core + Chromium and mathjax-full 3.x. PLAYWRIGHT_MODULE / MATHJAX_FULL may point to existing installations.
//
// Each TeX case is rendered with MathJax 3 (SVG without / with a glyph cache, CHTML, and with assistive MathML), the extension
// extracts TeX from the page, and the extracted TeX must render exactly like the original (same glyphs at the same positions).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const mj = (file) => require(path.join(process.env.MATHJAX_FULL || 'mathjax-full', 'js', file));

// The reported article (hexo-filter-mathjax) and its expected TeX
const ARTICLE = [
  ['b_i', 'b_i'], ['w_i=r_i-b_i', 'w_i=r_i-b_i'], ['w_i\\le 0', 'w_i\\le0'], ['s_i=\\texttt{1}', 's_i=\\texttt{1}'],
  ['dp_{i,j}=\\max(dp_{i-1,j},dp_{i-1,j-1}+w_i)', 'dp_{i,j}=\\max(dp_{i-1,j},dp_{i-1,j-1}+w_i)'],
  ['dp_{i,j}=dp_{i,j}+\\max(w_i-j,0)', 'dp_{i,j}=dp_{i,j}+\\max(w_i-j,0)'], ['(1,w_i)', '(1,w_i)'], ['> w_i', '>w_i'],
];
// Constructs whose source is not stored on the page: fonts that share code points, limits, sizes, spacing, environments
const EXACT = [
  ['\\mathcal{O}(n\\log n)', '\\mathcal{O}(n\\log n)'], ['\\sum\\limits_{i=1}^n i', '\\sum\\limits_{i=1}^n i'],
  ['\\big( x \\big)', '\\big(x\\big)'], ['a\\equiv b\\pmod{p}', 'a\\equiv b\\pmod{p}'], ['\\operatorname{lcm}(a,b)', '\\operatorname{lcm}(a,b)'],
  ['\\mathrm{lcm}(a,b)', '\\mathrm{lcm}(a,b)'], ['\\binom{n}{k}', '\\binom{n}{k}'], ['\\dfrac{a}{b}', '\\dfrac{a}{b}'],
  ['\\int_0^1 f(x)\\,\\mathrm{d}x', '\\int_0^1 f(x)\\,\\mathrm{d}x'], ['\\texttt{..+.+}', '\\texttt{..+.+}'], ['\\varnothing', '\\varnothing'],
  ['\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}', '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}'],
];
const CASES = [
  ...ARTICLE.map(([t]) => t), ...EXACT.map(([t]) => t),
  'x_i^2', '{}_a^b', "f''(x)", 'A^\\top', '\\sum_{i=1}^{n}\\sum_{j=1}^{m} a_{i,j}', '\\lim_{n\\to\\infty} a_n', '\\max\\limits_{i} a_i',
  '\\int\\nolimits_0^1', 'D:\\sum_{\\substack{i<j\\\\j<k}} a_ia_j', 'D:\\int\\limits_0^1 x\\,dx', 'D:\\sum\\nolimits_{i} a_i',
  '\\displaystyle\\sum_{i=1}^n a_i', 'D:\\tfrac{a}{b}', '\\sqrt[3]{x}', 'D:\\sqrt{\\frac{a}{b}}', '\\dbinom{n}{k}', '{n\\choose k}',
  '\\left\\lfloor\\frac{n}{2}\\right\\rfloor', '\\left. \\frac{\\partial f}{\\partial x} \\right|_{x=0}', '\\left\\{ x \\middle| x>0 \\right\\}',
  'D:\\left(\\begin{matrix}1\\\\2\\\\3\\\\4\\\\5\\end{matrix}\\right)', '\\Big[ x \\Big]', '\\bigg\\{ x \\bigg\\}', '\\big| x \\big|',
  '\\Big\\| x \\Big\\|', 'a \\bigm| b', '\\|x\\|', '\\lVert x\\rVert', 'f\\colon A\\to B', 'a:b', 'a\\bmod b', 'a\\mod b',
  'a\\implies b\\iff c', 'x\\xrightarrow[\\text{below}]{\\text{above}}y', 'x\\coloneqq y', '\\emptyset\\varnothing', '\\top\\bot\\perp',
  '\\mathbb{R}\\mathbb{1}', '\\mathbf{A}\\mathbf{0}', '\\boldsymbol{\\alpha}', '\\mathscr{L}\\mathcal{L}', '\\mathfrak{g}\\mathsf{T}',
  '\\mathtt{abc}', '\\mathit{ab}', '{\\it ab}{\\rm cd}', '\\operatorname*{argmax}_x f(x)', '\\underset{x}{\\operatorname{argmin}}',
  '\\limsup_{n} a_n', '\\epsilon\\varepsilon\\vartheta\\varphi', '\\varGamma\\Gamma', '\\text{if } x>0', '\\text{中文}', '\\texttt{x+y}',
  '\\textbf{Note:}', '\\hat{x}\\widehat{abc}', '\\bar{x}\\overline{x}\\overline{AB}', '\\vec{v}\\overrightarrow{AB}', '\\overleftrightarrow{AB}',
  '\\grave{e}\\dddot{x}', '\\overbrace{a+b+c}^{n}', 'D:\\underbrace{1+1+\\cdots+1}_{n}', '\\stackrel{\\text{def}}{=}', '\\overset{?}{=}',
  'a\\,b\\;c\\:d\\quad e\\qquad f\\!g', 'a\\enspace b\\hspace{2em}c', 'x,\\quad y', 'a\\,=b', '\\frac{a\\,b}{2}', 'x^{a\\,b}',
  '\\frac{(x\\mod 2)}{4}', 'D:f(x)=\\begin{cases}x^2,&x\\ge 0\\\\-x,&x<0\\end{cases}', 'D:\\begin{aligned}a&=b+c\\\\&=d\\end{aligned}',
  'D:\\left\\{\\begin{aligned}& a\\\\& {}\\min\\limits_x b\\end{aligned}\\right.', 'D:\\begin{array}{lr}a&b\\\\cc&dd\\end{array}',
  'D:\\begin{array}{c|c}a&b\\\\\\hline c&d\\end{array}', 'D:\\left(\\begin{array}{cc} x & x \\\\ y & z \\end{array}\\right)',
  '\\begin{smallmatrix}a&b\\\\c&d\\end{smallmatrix}', 'D:x=1\\tag{1}', 'D:\\begin{align}a&=b\\tag{1}\\\\c&=d\\tag{2}\\end{align}',
  '\\color{red}{x}+\\textcolor{blue}{y}', '\\scriptstyle x', '\\large x', '\\boxed{a+b}', '\\fbox{text}', '\\cancel{x}\\bcancel{y}\\xcancel{z}',
  '\\not\\in\\nmid\\neq', '\\{x\\mid x>0\\}', '\\sum_{d\\mid n}\\mu(d)=[n=1]', '\\mathbb{E}[X]=\\sum_x x\\Pr[X=x]',
  '\\binom{n+m}{n}\\bmod p', '\\gcd(a,b)=\\gcd(b,a\\bmod b)', '\\int_{-\\infty}^{+\\infty}e^{-x^2}dx', '50\\mathrm{min}', '{\\rm only}\\ 130',
];

function renderer({ output = 'svg', fontCache = 'none', assistive = false }) {
  const { mathjax } = mj('mathjax.js');
  const { TeX } = mj('input/tex.js');
  const { SVG } = mj('output/svg.js');
  const { CHTML } = mj('output/chtml.js');
  const { LiteAdaptor } = mj('adaptors/liteAdaptor.js');
  const { RegisterHTMLHandler } = mj('handlers/html.js');
  const { AllPackages } = mj('input/tex/AllPackages.js');
  const adaptor = new LiteAdaptor({ fontSize: 16 });
  const handler = RegisterHTMLHandler(adaptor);
  if (assistive) mj('a11y/assistive-mml.js').AssistiveMmlHandler(handler);
  const out = output === 'chtml' ? new CHTML({ fontURL: '.' }) : new SVG({ fontCache });
  const doc = mathjax.document('', { InputJax: new TeX({ packages: AllPackages }), OutputJax: out });
  return {
    render: (tex, display) => adaptor.outerHTML(doc.convert(tex, { display, em: 16, ex: 8, containerWidth: 1280 })),
    defs: () => (fontCache === 'global' ? adaptor.outerHTML(out.fontCache.getCache()) : ''),
  };
}

// ---------- 渲染结果的比较：每个字形、横线、内嵌 <svg> 的绝对位置 ----------
function parse(html) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  for (const m of html.matchAll(/<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) {
    const top = stack[stack.length - 1];
    if (m[5] != null) { top.children.push({ tag: '#text', text: m[5] }); continue; }
    if (m[1]) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === m[2]) { stack.length = i; break; } continue; }
    const attrs = {};
    for (const a of m[3].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) attrs[a[1]] = a[2] ?? '';
    const el = { tag: m[2], attrs, children: [] };
    top.children.push(el);
    if (!m[4]) stack.push(el);
  }
  return root;
}
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
  A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
function transform(s) {
  let M = [1, 0, 0, 1, 0, 0];
  for (const t of (s || '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = t[2].trim().split(/[\s,]+/).map(Number);
    M = mul(M, t[1] === 'translate' ? [1, 0, 0, 1, v[0] || 0, v[1] || 0] : t[1] === 'scale' ? [v[0], 0, 0, v.length > 1 ? v[1] : v[0], 0, 0] : t[1] === 'matrix' ? v : [1, 0, 0, 1, 0, 0]);
  }
  return M;
}
function signature(html) {
  const items = [];
  let box = '';
  const walk = (n, M, color) => {
    const a = n.attrs || {};
    if (n.tag === '#text' || n.tag === 'mjx-assistive-mml' || n.tag === 'defs') return;
    let L = transform(a.transform);
    if (n.tag === 'svg') {
      if (!M) { box = `${a.width}×${a.height} ${a.style}`; M = [1, 0, 0, 1, 0, 0]; } else {
        const vb = (a.viewBox || '').split(/[\s,]+/).map(Number);
        const sx = vb[2] ? parseFloat(a.width) / vb[2] : 1, sy = vb[3] ? parseFloat(a.height) / vb[3] : 1;
        L = [sx, 0, 0, sy, (+a.x || 0) - (vb[0] || 0) * sx, (+a.y || 0) - (vb[1] || 0) * sy];
        items.push(`s ${mul(M, [1, 0, 0, 1, +a.x || 0, +a.y || 0]).map((v) => Math.round(v)).join(',')} ${a.width} ${a.height}`);
      }
    }
    const MM = mul(M, L);
    if (n.tag === 'g' && a.fill && a.fill !== 'currentColor') color = a.fill;
    const pos = MM.map((v) => Math.round(v * 2) / 2).join(',');
    if (n.tag === 'path') { if (a.d) items.push(`p ${pos} ${a.d.length}:${a.d.slice(0, 40)} ${color || ''}`); return; }
    if (n.tag === 'rect' || n.tag === 'line') { items.push(`${n.tag} ${pos} ${['x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2'].map((k) => a[k] || '').join(',')}`); return; }
    if (n.tag === 'text') { items.push(`t ${pos} ${n.children.map((c) => c.text || '').join('')}`); return; }
    for (const c of n.children) walk(c, MM, color);
  };
  const svgs = [];
  const find = (n) => { if (n.tag === 'svg') svgs.push(n); else if (n.tag !== 'mjx-assistive-mml') for (const c of n.children || []) find(c); };
  find(parse(html));
  const out = svgs.map((s) => { items.length = 0; walk(s, null, null); return `${box}\n${[...items].sort().join('\n')}`; });
  return out.join('\n--\n');
}

const SCRIPTS = ['settings.js', 'mathml2latex.js', 'katex2latex.js', 'mathjax-variants.js', 'mathjax-output.js', 'capture.js'];

(async () => {
  const extension = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '..');
  const cases = CASES.map((l) => (l.startsWith('D:') ? { tex: l.slice(2), display: true } : { tex: l, display: false }));
  const reference = renderer({});
  const sig = (tex, display) => signature(reference.render(tex, display));
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium', headless: true });
  let failures = 0;
  const check = async (name, fn) => {
    try { await fn(); console.log(`PASS ${name}`); } catch (error) { failures++; console.error(`FAIL ${name}: ${error.message}`); }
  };
  const extract = async (opts) => {
    const r = renderer(opts);
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const body = cases.map((c, i) => `<p id="f${i}">${r.render(c.tex, c.display)}</p>`).join('');
    const defs = opts.fontCache === 'global' ? `<svg style="display:none">${r.defs()}</svg>` : ''; // 公式全部渲染后才有完整的字形缓存
    await page.setContent(`<!doctype html><meta charset="utf-8"><body>${defs}${body}</body>`);
    for (const s of SCRIPTS) await page.addScriptTag({ content: fs.readFileSync(path.join(extension, 'src', s), 'utf8') });
    const out = await page.evaluate((n) => Array.from({ length: n }, (_, i) => {
      const info = __CCM.extractMath(document.querySelector(`#f${i} mjx-container`));
      return info ? { tex: info.tex, display: info.display } : null;
    }), cases.length);
    await page.close();
    assert.deepEqual(errors, []);
    return out;
  };
  const roundTrip = (out) => {
    const bad = [];
    cases.forEach((c, i) => {
      const r = out[i];
      if (!r || r.display !== c.display) bad.push(`${c.tex} → ${r && r.tex}`);
      else if (sig(c.tex, c.display) !== sig(r.tex, c.display)) bad.push(`${c.tex} → ${r.tex}`);
    });
    assert.deepEqual(bad, []);
  };
  try {
    const svg = await extract({});
    await check('the reported article copies as TeX', () => {
      ARTICLE.forEach(([tex, want], i) => assert.equal(svg[i].tex, want, tex));
    });
    await check('fonts, limits, sizes, spacing and environments are recovered from SVG', () => {
      EXACT.forEach(([tex, want], i) => assert.equal(svg[ARTICLE.length + i].tex, want, tex));
    });
    await check('SVG output renders identically', () => roundTrip(svg));
    await check('SVG output with a local glyph cache renders identically', async () => roundTrip(await extract({ fontCache: 'local' })));
    await check('SVG output with a global glyph cache renders identically', async () => roundTrip(await extract({ fontCache: 'global' })));
    await check('CHTML output renders identically', async () => roundTrip(await extract({ output: 'chtml' })));
    await check('assistive MathML converts to equivalent TeX', async () => roundTrip(await extract({ assistive: true })));

    // 整个复制流程：内容脚本、快捷键、剪贴板
    await check('copying a paragraph with the shortcut produces Markdown', async () => {
      const page = `<!doctype html><meta charset="utf-8"><body><p id="p">看成默认不选获得 ${reference.render('b_i', false)}，若 ${reference.render('s_i=\\texttt{1}', false)}，有 ${reference.render(ARTICLE[4][0], false)}。</p></body>`;
      const server = http.createServer((_req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(page); });
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
      const root = process.env.MARKTEX_TEST_DIR || os.tmpdir();
      fs.mkdirSync(root, { recursive: true });
      const profile = fs.mkdtempSync(path.join(root, 'marktex-web-'));
      const context = await chromium.launchPersistentContext(profile, {
        channel: process.env.PLAYWRIGHT_CHANNEL || 'chromium', headless: true,
        args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
      });
      try {
        const url = `http://127.0.0.1:${server.address().port}/`;
        await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: url.replace(/\/$/, '') });
        const tab = await context.newPage();
        await tab.goto(url);
        await tab.waitForTimeout(1000); // 内容脚本在 document_idle 时注入
        await tab.evaluate(() => {
          const r = document.createRange();
          r.selectNodeContents(document.getElementById('p'));
          getSelection().removeAllRanges();
          getSelection().addRange(r);
        });
        await tab.keyboard.press('Alt+Shift+M');
        await tab.waitForFunction(async () => (await navigator.clipboard.readText()).includes('$'));
        assert.equal(await tab.evaluate(() => navigator.clipboard.readText()),
          '看成默认不选获得 $b_i$，若 $s_i=\\texttt{1}$，有 $dp_{i,j}=\\max(dp_{i-1,j},dp_{i-1,j-1}+w_i)$。');
      } finally {
        await context.close();
        await new Promise((resolve) => server.close(resolve));
        fs.rmSync(profile, { recursive: true, force: true });
      }
    });
    console.log(failures ? `${failures} web formula checks failed` : 'All web formula checks passed');
  } finally {
    await browser.close();
  }
  process.exitCode = failures ? 1 : 0;
})().catch((error) => { console.error(error); process.exitCode = 1; });
