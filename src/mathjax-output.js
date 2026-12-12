// 从 MathJax 的排版结果还原公式。
// 服务器端渲染的页面（如 Hexo 的 hexo-filter-mathjax）既没有 TeX 源码和辅助 MathML，也没有可以查询的 MathJax 对象，只有排版结果：
//   MathJax 4：节点带有 data-latex，直接读取；
//   MathJax 3 SVG：每个 MathML 节点是一个 <g data-mml-node="…">，字形的 data-c 是码位（数学字母已换成对应字体的码位）。
//     码位相同的字体（\mathcal、\mathit、大号定界符等）按字形路径区分（mathjax-variants.js）；
//     排版结果中没有的信息（空白的宽度、上下限的位置、表格的对齐方式等）由各部分的位置推断；
//   MathJax 3 CHTML：每个节点是 <mjx-mi> 等元素，字体、间距、对齐方式写在类名和样式中。
// 两种结果都重建为 MathJax 生成的 MathML，再交给 mathml2latex 转换。
(() => {
  const CCM = (globalThis.__CCM = globalThis.__CCM || {});
  if (CCM.mathjaxToMathML) return;

  const NS = 'http://www.w3.org/1998/Math/MathML';
  const XLINK = 'http://www.w3.org/1999/xlink';

  // ---------- 字符 ----------
  // 数学字母区（U+1D400 起）各字体的顺序，与 MathJax 的 VariantSmp 相同
  const LATIN = ['bold', 'italic', 'bold-italic', 'script', 'bold-script', 'fraktur', 'double-struck', 'bold-fraktur',
    'sans-serif', 'bold-sans-serif', 'sans-serif-italic', 'sans-serif-bold-italic', 'monospace'];
  const GREEK_FONTS = ['bold', 'italic', 'bold-italic', 'bold-sans-serif', 'sans-serif-bold-italic'];
  const GREEK = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡϴΣΤΥΦΧΨΩ∇αβγδεζηθικλμνξοπρςστυφχψω∂ϵϑϰϕϱϖ'; // 每种字体 58 个
  const DIGIT_FONTS = ['bold', 'double-struck', 'sans-serif', 'bold-sans-serif', 'monospace'];
  // 放在字母型符号区的数学字母（MathJax 的 SmpRemap）；ℑ、ℜ 同时是 \Im、\Re，保持原样
  const LETTERLIKE = {
    'ℎ': 'h italic', 'ℬ': 'B script', 'ℰ': 'E script', 'ℱ': 'F script', 'ℋ': 'H script', 'ℐ': 'I script', 'ℒ': 'L script',
    'ℳ': 'M script', 'ℛ': 'R script', 'ℯ': 'e script', 'ℊ': 'g script', 'ℴ': 'o script', 'ℭ': 'C fraktur', 'ℌ': 'H fraktur',
    'ℨ': 'Z fraktur', 'ℂ': 'C double-struck', 'ℍ': 'H double-struck', 'ℕ': 'N double-struck', 'ℙ': 'P double-struck',
    'ℚ': 'Q double-struck', 'ℝ': 'R double-struck', 'ℤ': 'Z double-struck',
  };

  // 码位 → { ch: 普通字符, font: 字体 }
  function decode(cp) {
    if (cp >= 0x1d400 && cp < 0x1d6a4) {
      const i = cp - 0x1d400;
      const j = i % 52;
      return { ch: String.fromCharCode(j < 26 ? 65 + j : 71 + j), font: LATIN[Math.floor(i / 52)] };
    }
    if (cp === 0x1d6a4 || cp === 0x1d6a5) return { ch: cp === 0x1d6a4 ? 'ı' : 'ȷ', font: 'italic' };
    if (cp >= 0x1d6a8 && cp < 0x1d7ca) {
      const i = cp - 0x1d6a8;
      return { ch: GREEK[i % 58], font: GREEK_FONTS[Math.floor(i / 58)] };
    }
    if (cp === 0x1d7ca || cp === 0x1d7cb) return { ch: cp === 0x1d7ca ? 'Ϝ' : 'ϝ', font: 'bold' };
    if (cp >= 0x1d7ce && cp <= 0x1d7ff) {
      const i = cp - 0x1d7ce;
      return { ch: String(i % 10), font: DIGIT_FONTS[Math.floor(i / 10)] };
    }
    const ch = String.fromCodePoint(cp);
    const l = LETTERLIKE[ch];
    return l ? { ch: l[0], font: l.slice(2) } : { ch, font: null };
  }

  // 字形所用字体：字形缓存的引用（#MJX-…-TEX-C-4F）中有字体代号；直接内嵌路径时按路径查表
  const FONT_CODE = {
    N: 'normal', B: 'bold', I: 'italic', BI: 'bold-italic', D: 'double-struck', F: 'fraktur', BF: 'bold-fraktur',
    S: 'script', BS: 'bold-script', SS: 'sans-serif', BSS: 'bold-sans-serif', SSI: 'sans-serif-italic',
    SSBI: 'sans-serif-bold-italic', M: 'monospace', C: '-tex-calligraphic', OS: '-tex-calligraphic',
    BC: '-tex-bold-calligraphic', BOS: '-tex-bold-calligraphic', MI: '-tex-mathit', V: '-tex-variant',
    SO: '-smallop', LO: '-largeop', S3: '-size3', S4: '-size4',
  };
  const SIZE = { '-smallop': 1, '-largeop': 2, '-size3': 3, '-size4': 4 };

  // 与 tools/build-mathjax-glyphs.cjs 相同的 32 位 FNV-1a
  function hash(s) {
    let h = 0x811c9dc5;
    for (let k = 0; k < s.length; k++) {
      h ^= s.charCodeAt(k);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(36);
  }

  function glyphFont(el) {
    if (el.localName === 'use') {
      const ref = el.getAttribute('href') || el.getAttributeNS(XLINK, 'href') || el.getAttribute('xlink:href') || '';
      const m = ref.match(/TEX-([A-Z0-9]+)-[0-9A-F]+$/);
      return m ? FONT_CODE[m[1]] || null : null;
    }
    const d = el.getAttribute('d');
    const code = d && CCM.mathjaxVariants && CCM.mathjaxVariants[hash(d)];
    return code ? FONT_CODE[code] : null;
  }

  // 拉伸后的定界符、箭头、括线由若干部件拼成（MathJax 3 TeX 字库的 delimiters 表）：部件 → 原字符
  const ASSEMBLED = [
    ['⎛⎜⎝', '('], ['⎞⎟⎠', ')'], ['⎡⎢⎣', '['], ['⎤⎥⎦', ']'], ['⎡⎢', '⌈'], ['⎤⎥', '⌉'], ['⎢⎣', '⌊'], ['⎥⎦', '⌋'],
    ['⎧⎪⎩⎨', '{'], ['⎫⎪⎭⎬', '}'], ['⎧⎪⎭', '⎰'], ['⎫⎪⎩', '⎱'], ['⎧⎪⎩', '⟮'], ['⎫⎪⎭', '⟯'],
    ['∣', '|'], ['∥', '‖'], ['↑⏐', '↑'], ['⏐↓', '↓'], ['↑⏐↓', '↕'], ['⇑‖', '⇑'], ['‖⇓', '⇓'], ['⇑‖⇓', '⇕'],
    ['\ue001\ue000⎷', '√'], ['\ue000⎷', '√'], ['⎷', '√'],
    ['−→', '→'], ['←−', '←'], ['←−→', '↔'], ['←→', '↔'], ['∣−→', '↦'], ['=⇒', '⇒'], ['⇐=', '⇐'], ['⇐=⇒', '⇔'], ['⇐⇒', '⇔'],
    ['↼−', '↼'], ['−⇀', '⇀'], ['↽−', '↽'], ['−⇁', '⇁'], ['↼−⇀', '⥎'], ['↽−⇁', '⥐'], ['←−∣', '↤'],
    ['⇚≡', '⇚'], ['≡⇛', '⇛'], ['↞−', '↞'], ['−↠', '↠'], ['⇐=∣', '⟽'], ['⊨=⇒', '⟾'],
    ['–', '―'], ['¯', '‾'], ['−', '−'], ['=', '='],
    ['\ue150\ue154\ue151\ue155', '⏞'], ['\ue152\ue154\ue153\ue156', '⏟'], ['\ue150\ue154\ue151', '⏜'], ['\ue152\ue154\ue153', '⏝'],
    ['┌−┐', '⎴'], ['└−┘', '⎵'], ['ˊˉˋ', '⏠'], ['ˋˉˊ', '⏡'],
  ];
  const partsKey = (chars) => [...new Set(chars)].sort().join('');
  const ASSEMBLY = new Map(ASSEMBLED.map(([parts, c]) => [partsKey(parts), c]));
  // 只会作为部件出现的字符
  const PARTS = new Set([...'⎛⎜⎝⎞⎟⎠⎡⎢⎣⎤⎥⎦⎧⎪⎩⎨⎫⎭⎬⎷⏐┌┐└┘\ue000\ue001\ue150\ue151\ue152\ue153\ue154\ue155\ue156']);

  // 用作重音时的写法（与 MathJax 生成的 MathML 相同）：窄重音 stretchy="false"，宽重音可拉伸
  // MathJax 3 把 \grave 画成 ‵，把 \dddot、\ddddot 画成几个句点
  const NARROW_ACCENT = {
    '^': '^', '~': '~', '¯': '¯', '˙': '˙', '¨': '¨', 'ˇ': 'ˇ', '˘': '˘', 'ˊ': '´', '´': '´', 'ˋ': '`', '`': '`', '‵': '`',
    '˚': '˚', '⃗': '→', '⃛': '⃛', '⃜': '⃜', '...': '⃛', '....': '⃜',
  };
  // \overline、\underline 很短时只画一段延伸部件（–）
  const WIDE_ACCENT = { 'ˆ': '^', '˜': '~', '―': '―', '–': '―', '‾': '―', '→': '→', '←': '←', '↔': '↔', '⏞': '⏞', '⏟': '⏟', '⏜': '⏜', '⏝': '⏝', '⎴': '⎴', '⎵': '⎵' };

  // ---------- TeX 原子类型（用于推断空白宽度） ----------
  const REL = new Set([...'=<>≤≥≠≡∼≈≃≅∝≪≫≺≻⪯⪰⊂⊃⊆⊇⊊⊋∈∉∋∣∤∥∦⊢⊣⊨→←↔⇒⇐⇔⟶⟵⟷⟹⟸⟺↦⟼↑↓↕⇑⇓⇕↗↘↙↖↪↩⇀↼⇁↽⇌⇋≔≐≜:≍⊏⊐⊑⊒≮≯≰≱≁≇≢≉≄⊄⊈⊉≲≳≶≷⩽⩾≦≧∽≑⋈⊥']);
  const BIN = new Set([...'+−±∓×÷⋅·∗∘∙⋆†‡∖∪∩⊎⊓⊔∧∨⊕⊖⊗⊘⊙⋉⋊≀∔⋄◃▹△▽⊲⊳⊼⊻⊚⊛⊝⋒⋓⋎⋏⨿⊞⊟⊠⊡']);
  const OPEN = new Set([...'([{⟨⌈⌊⟦⟮⎰']);
  const CLOSE = new Set([...')]}⟩⌉⌋⟧⟯⎱!']);
  const LARGEOP = new Set([...'∑∏∐∫∬∭∮∯∰⋃⋂⨁⨂⨀⨄⋁⋀⨆⨅⨉']);
  const DELIMS = new Set([...'()[]{}⟨⟩⌈⌉⌊⌋|‖∥∣/\\↑↓↕⇑⇓⇕⟮⟯⎰⎱⟦⟧']);
  const CLASSES = ['ORD', 'OP', 'BIN', 'REL', 'OPEN', 'CLOSE', 'PUNCT', 'INNER'];
  // MathJax（与 TeX 相同）的原子间距：0 无、1 细、2 中、3 粗；负数表示在上下标中也保留
  const TEXSPACE = [
    [0, -1, 2, 3, 0, 0, 0, 1], [-1, -1, 0, 3, 0, 0, 0, 1], [2, 2, 0, 0, 2, 0, 0, 2], [3, 3, 0, 0, 3, 0, 0, 3],
    [0, 0, 0, 0, 0, 0, 0, 0], [0, -1, 2, 3, 0, 0, 0, 1], [1, 1, 0, 1, 1, 1, 1, 1], [1, -1, 2, 3, 1, 0, 1, 1],
  ];
  const SPACE = [0, 167, 222, 278]; // 1/1000 em

  function moClass(t) {
    t = t.replace(/[\s\u2006\u2009\u200a]+/g, '');
    if (/^[A-Za-z]{2,}$/.test(t)) return t === 'mod' ? 'BIN' : 'OP';
    if (t === ',' || t === ';') return 'PUNCT';
    if (REL.has(t)) return 'REL';
    if (BIN.has(t)) return 'BIN';
    if (OPEN.has(t)) return 'OPEN';
    if (CLOSE.has(t)) return 'CLOSE';
    if (LARGEOP.has(t)) return 'OP';
    return 'ORD';
  }

  function texClass(m) {
    const tc = m.getAttribute('data-mjx-texclass');
    if (tc) return tc;
    switch (m.localName) {
      case 'mo': return moClass(m.textContent);
      // MathJax 把多个字母的 <mi> 当作运算符名称（\operatorname），除非标明 data-mjx-auto-op="false"
      case 'mi': return /^[A-Za-z]{2,}$/.test(m.textContent) && m.getAttribute('data-mjx-auto-op') !== 'false' ? 'OP' : 'ORD';
      case 'msub': case 'msup': case 'msubsup': case 'munder': case 'mover': case 'munderover': case 'mmultiscripts': {
        const b = m.firstElementChild;
        return b && b.localName !== 'mi' ? texClass(b) : 'ORD';
      }
      case 'mstyle': case 'mpadded': return m.childElementCount === 1 ? texClass(m.firstElementChild) : 'ORD';
      default: return 'ORD';
    }
  }

  // ---------- 几何：只有 translate / scale / matrix，以及内嵌 <svg> 的 x、y、viewBox ----------
  const ID = [1, 0, 0, 1, 0, 0];
  const mul = (A, B) => [
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5],
  ];
  const num = (el, a) => parseFloat(el.getAttribute(a)) || 0;

  function own(el) {
    let M = ID;
    if (el.localName === 'svg') {
      const vb = (el.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      const w = num(el, 'width');
      const h = num(el, 'height');
      const sx = vb.length === 4 && vb[2] && w ? w / vb[2] : 1;
      const sy = vb.length === 4 && vb[3] && h ? h / vb[3] : 1;
      M = [sx, 0, 0, sy, num(el, 'x') - (vb[0] || 0) * sx, num(el, 'y') - (vb[1] || 0) * sy];
    }
    const t = el.getAttribute('transform');
    if (t) {
      for (const m of t.matchAll(/(translate|scale|matrix)\s*\(([^)]*)\)/g)) {
        const v = m[2].trim().split(/[\s,]+/).map(Number);
        const T = m[1] === 'translate' ? [1, 0, 0, 1, v[0] || 0, v[1] || 0]
          : m[1] === 'scale' ? [v[0], 0, 0, v.length > 1 ? v[1] : v[0], 0, 0] : v.length === 6 ? v : ID;
        M = mul(M, T);
      }
    }
    return M;
  }

  // el 在祖先 anc 坐标系中的变换
  function rel(el, anc) {
    let M = ID;
    for (let e = el; e && e !== anc; e = e.parentElement) M = mul(own(e), M);
    return M;
  }

  // 字形的实际范围（页面已排版时才有）；换算到祖先 anc 的坐标系
  function ink(el, anc) {
    let b;
    try { b = el.getBBox(); } catch (_) { return null; }
    if (!b || (!b.width && !b.height)) return null;
    const M = rel(el, anc);
    return { x: M[0] * b.x + M[4], w: M[0] * b.width, y: M[3] * b.y + M[5], h: M[3] * b.height };
  }

  // ---------- 节点 ----------
  const kindOf = (el) => el.getAttribute('data-mml-node');
  // 最近一层的 MathML 节点：跳过只用于排版的 <g> 和内嵌的 <svg>（公式编号另行处理）
  function kids(el) {
    const out = [];
    for (const c of el.children) {
      if (c.hasAttribute('data-mml-node')) out.push(c);
      else if ((c.localName === 'g' && !c.hasAttribute('data-c') && !c.hasAttribute('data-labels')) || c.localName === 'svg') out.push(...kids(c));
    }
    return out;
  }

  const meta = new WeakMap(); // 生成的记号 → { size: 定界符大小, assembled: 是否由部件拼成, 原来的元素 }

  function mml(tag, attrs, children) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k of Object.keys(attrs)) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (children) for (const c of children) if (c) e.appendChild(c);
    return e;
  }

  // 记号中的字形（按书写顺序）
  function glyphs(g) {
    const out = [];
    let stretched = false;
    const walk = (el, inner) => {
      for (const c of el.children) {
        const tag = c.localName;
        if (tag === 'path' || tag === 'use') {
          const cp = parseInt(c.getAttribute('data-c'), 16);
          if (cp >= 0) out.push({ cp, font: glyphFont(c) });
          if (inner) stretched = true;
        } else if (tag === 'g' && c.hasAttribute('data-c')) {
          // MathJax 3.2 把字库中没有的组合字符（如 ″）按转义文本逐个画出，data-c 才是原字符
          const cp = parseInt(c.getAttribute('data-c'), 16);
          if (cp >= 0) out.push({ cp, font: null });
        } else if (tag === 'text') {
          const v = c.getAttribute('data-variant');
          for (const ch of c.textContent) out.push({ cp: ch.codePointAt(0), font: v && v !== 'normal' ? v : null, text: true });
        } else if (tag === 'svg') {
          stretched = true;
          walk(c, true);
        } else if (tag === 'g') walk(c, inner);
      }
    };
    walk(g, false);
    return { list: out, stretched };
  }

  function token(g, kind) {
    const { list, stretched } = glyphs(g);
    const chars = list.map((x) => {
      const d = decode(x.cp);
      // 字号字体（\big 等）只表示大小；字形缓存的引用写明了每个字形的字体
      const font = d.font || (x.font && !SIZE[x.font] ? x.font : null);
      return { ch: d.ch, font, size: SIZE[x.font] || 0 };
    });
    let text = chars.map((c) => c.ch).join('');
    let size = chars.length === 1 ? chars[0].size : 0;
    const assembled = kind === 'mo' && list.length > 0 && (stretched || chars.some((c) => PARTS.has(c.ch)));
    const key = partsKey(chars.map((c) => c.ch));
    if (assembled || (kind === 'mo' && chars.length > 1 && ASSEMBLY.has(key))) {
      text = ASSEMBLY.get(key) || (chars.find((c) => !PARTS.has(c.ch)) || chars[0]).ch;
      size = 0;
    }
    if (kind === 'mtext' || kind === 'ms') text = text.replace(/\u00a0/g, ' ');
    // 字体：只看字母和数字（\texttt{x+y} 中的 + 没有单独的等宽码位）
    const fonts = new Set(chars.filter((c) => c.font || /[A-Za-z0-9]/.test(c.ch)).map((c) => c.font));
    const font = fonts.size === 1 ? [...fonts][0] : null;
    const attrs = {};
    if (font === '-tex-variant') attrs['data-mjx-alternate'] = '1'; // 与 MathJax 生成的 MathML 相同
    else if (font && font.startsWith('-tex-')) {
      attrs['data-mjx-variant'] = font;
      attrs.mathvariant = { '-tex-calligraphic': 'script', '-tex-bold-calligraphic': 'bold-script', '-tex-mathit': 'italic' }[font] || 'normal';
    } else if (kind === 'mi') {
      const single = chars.length === 1;
      if (font && font !== (single ? 'italic' : 'normal')) attrs.mathvariant = font;
      // 码位不是数学斜体的单个字母：直立（\mathrm{d}、\Gamma）
      else if (single && !font && /^[A-Za-z\u0391-\u03a9\u03b1-\u03c9]$/.test(text)) attrs.mathvariant = 'normal';
    } else if (font) attrs.mathvariant = font;
    // 未定义的命令以红字显示（mathml2latex 据此恢复原来的命令）
    const color = g.getAttribute('fill');
    if (color && color !== 'currentColor') attrs.mathcolor = color;
    const tag = kind === 'ms' ? 'mtext' : kind;
    const el = mml(tag, attrs, [document.createTextNode(kind === 'ms' ? `"${text}"` : text)]);
    meta.set(el, { size, assembled, g });
    return el;
  }

  // 定界符的大小：\big 1、\Big 2、\bigg 3、\Bigg 4；拼接成的定界符按高度估计
  const BIG = [null, '1.2em', '1.623em', '2.047em', '2.470em'];
  function delimiterSize(m) {
    const info = meta.get(m);
    if (!info) return 0;
    if (info.size) return info.size;
    if (!info.assembled || !info.g) return 0;
    // 只由延伸部件拼成（如 |、‖）：可见高度是内嵌 <svg> 的高度（getBBox 会算上被裁掉的部分）
    const h = Math.max(0, ...[...info.g.querySelectorAll('svg')].map((s) => num(s, 'height'))) / 1000;
    const i = BIG.findIndex((s) => s && Math.abs(parseFloat(s) - h) < 0.05);
    return i > 0 ? i : 0;
  }

  // 这一项是否只占位置、不显示内容：空白（\, \quad \hspace）、\phantom
  function isSpace(g) {
    const kind = kindOf(g);
    if (kind === 'mspace' || kind === 'mphantom') return true;
    if (kind !== 'mstyle' && kind !== 'mpadded' && kind !== 'TeXAtom') return false;
    const list = kids(g);
    return list.length > 0 && list.every(isSpace) && !g.querySelector('path, use, text, rect, line');
  }

  // 一组并列的节点；空白的宽度 = 到下一项的距离 − 两侧原子之间自动加的间距
  function seq(g, ctx, list = kids(g), total = null) {
    const items = list.map((k) => ({ g: k, space: isSpace(k), m: null }));
    for (const it of items) if (!it.space) it.m = convert(it.g, ctx, true);
    const xs = items.map((it) => rel(it.g, g)[4]);
    // 同一写法可能是不同类型的原子，按与相邻普通符号之间的间距区分：
    // \| 与 \parallel、\colon 与 :、{\rm word}（普通符号）与 \operatorname{word}（两侧有细空白）
    const gaps = (i, ordOnly) => {
      const box = ink(items[i].g, g);
      if (!box) return null;
      const ok = (j) => j >= 0 && j < items.length && !items[j].space && (!ordOnly || texClass(items[j].m) === 'ORD');
      let left = null;
      if (ok(i - 1)) {
        const prev = items[i - 1].m;
        const b = ink(items[i - 1].g, g);
        if (b) left = box.x - (b.x + b.w);
        // 只有空格的 \text{ }、\ 、~：没有字形，按空格宽度 0.25 em 计算
        else if (prev.localName === 'mtext' && !prev.textContent.trim()) left = box.x - (xs[i - 1] + 250 * prev.textContent.length);
      }
      return { left, right: ok(i + 1) ? xs[i + 1] - (box.x + box.w) : null };
    };
    for (let i = 0; i < items.length; i++) {
      const m = items[i].m;
      if (!m) continue;
      const t = m.textContent;
      if (m.localName === 'mo' && (t === '∥' || t === ':')) {
        const s = gaps(i, false);
        if (!s) continue;
        // 关系符两侧各有 5/18 em 的空白；字形本身的左右留白约 0.1–0.2 em
        if (t === '∥' && (s.left ?? 0) < 250 && (s.right ?? 0) < 250 && (s.left != null || s.right != null)) m.setAttribute('data-mjx-texclass', 'ORD');
        if (t === ':' && s.left != null && s.left < 250 && s.right != null && s.right > 100) m.setAttribute('data-mjx-texclass', 'PUNCT');
      } else if (m.localName === 'mi' && /^[A-Za-z]{2,}$/.test(t) && !m.attributes.length && t !== 'mod' && !CCM.texFuncs?.has(t)) {
        const s = gaps(i, true);
        const tight = s && [s.left, s.right].filter((v) => v != null);
        if (tight && tight.length && tight.every((v) => v < 90)) m.setAttribute('data-mjx-auto-op', 'false');
      }
    }
    const cls = items.map((it) => (it.m ? CLASSES.indexOf(texClass(it.m)) : -1));
    // 二元运算符出现在开头、运算符或关系符之后，或在关系符、右括号、标点之前时按普通符号处理
    let prev = -1;
    for (let i = 0; i < items.length; i++) {
      if (cls[i] < 0) continue;
      if (cls[i] === 2 && (prev < 0 || [1, 2, 3, 4, 6].includes(cls[prev]))) cls[i] = 0;
      if ([3, 5, 6].includes(cls[i]) && prev >= 0 && cls[prev] === 2) cls[prev] = 0;
      prev = i;
    }
    const before = (j) => {
      let p = j - 1;
      while (p >= 0 && cls[p] < 0) p--;
      if (p < 0 || cls[j] < 0) return 0;
      const s = TEXSPACE[cls[p]][cls[j]];
      if (s > 0 && ctx.level > 0) return 0;
      return SPACE[Math.abs(s)];
    };
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.space) continue;
      let w = null;
      if (i + 1 < items.length) w = xs[i + 1] - xs[i] - before(i + 1);
      else if (total != null) w = total - xs[i];
      // 上下标中的 \, 等放在 scriptlevel="0" 的 mstyle 中（放大 1.414 倍），宽度按它自己的字号计算
      if (w != null) w /= rel(it.g, g)[0] || 1;
      it.m = w != null && Math.abs(w) > 5 ? mml('mspace', { width: `${+(w / 1000).toFixed(3)}em` }) : null;
    }
    return items.map((it) => it.m).filter(Boolean);
  }

  function one(g, ctx) {
    return g ? convert(g, ctx, false) : mml('mrow');
  }

  function convert(g, ctx, inList) {
    const kind = kindOf(g);
    switch (kind) {
      case 'mi': case 'mn': case 'mo': case 'mtext': case 'ms': return token(g, kind);
      case 'mrow': return mrow(g, ctx, inList);
      case 'TeXAtom': return texAtom(g, ctx);
      case 'mstyle': return mstyle(g, ctx);
      case 'mfrac': return mfrac(g, ctx);
      case 'msqrt': return msqrt(g, ctx);
      case 'mroot': return mroot(g, ctx);
      case 'msub': case 'msup': case 'msubsup': return scripts(g, kind, ctx);
      case 'munder': case 'mover': case 'munderover': return limits(g, kind, ctx);
      case 'mmultiscripts': return multiscripts(g, ctx);
      case 'mtable': return mtable(g, ctx);
      case 'menclose': return menclose(g, ctx);
      case 'mspace': return mml('mspace');
      case 'mphantom': return mml('mphantom');
      case 'mtd': return mml('mtd', null, seq(g, ctx));
      default: return mml(/^m[a-z]+$/.test(kind) ? kind : 'mrow', null, seq(g, ctx));
    }
  }

  // \left … \right 的结果是单独的 mrow，首尾是定界符
  function mrow(g, ctx, inList) {
    const list = kids(g);
    const ch = seq(g, ctx, list);
    const first = ch[0];
    const last = ch[ch.length - 1];
    const delim = (m) => m && m.localName === 'mo' && (!m.textContent || DELIMS.has(m.textContent));
    const middle = ch.some((m, i) => m.getAttribute('data-mjx-texclass') === 'CLOSE' && !m.childElementCount && m.localName === 'mrow' &&
      ch[i + 1] && ch[i + 1].localName === 'mo');
    const big = (m) => !m.textContent || delimiterSize(m) || (meta.get(m) || {}).assembled;
    if (ch.length >= 2 && delim(first) && delim(last) && (inList || middle || big(first) || big(last))) {
      first.setAttribute('data-mjx-texclass', 'OPEN');
      last.setAttribute('data-mjx-texclass', 'CLOSE');
      for (const m of [first, last]) { m.setAttribute('fence', 'true'); m.setAttribute('stretchy', 'true'); }
      return mml('mrow', { 'data-mjx-texclass': 'INNER' }, ch);
    }
    return mml('mrow', null, ch);
  }

  function texAtom(g, ctx) {
    const cls = g.getAttribute('data-mjx-texclass') || 'ORD';
    const ch = seq(g, ctx);
    if (ch.length === 1) {
      const m = ch[0];
      // \big( \Bigl[ \biggm| 等：只包含一个指定大小的定界符
      if (m.localName === 'mo' && /^(ORD|OPEN|CLOSE|REL)$/.test(cls)) {
        const size = delimiterSize(m);
        if (size) { m.setAttribute('minsize', BIG[size]); m.setAttribute('maxsize', BIG[size]); }
      }
      // \mathrm{lcm}：与 \operatorname{lcm} 区分
      if (cls === 'ORD' && m.localName === 'mi' && [...m.textContent].length > 1 && !m.hasAttribute('mathvariant')) {
        m.setAttribute('data-mjx-auto-op', 'false');
      }
    }
    return mml('mrow', { 'data-mjx-texclass': cls }, ch);
  }

  // 版式线索：分数的分子是否缩小、可移动上下限的位置、大型运算符的字号
  function styleSignal(list, level) {
    for (const k of list) {
      const kind = kindOf(k);
      if (kind === 'mfrac') {
        const [n] = kids(k);
        if (n && level < 2) return Math.abs(rel(n, k)[0] - 1) < 0.01;
      } else if (kind === 'munderover' || kind === 'munder' || kind === 'mover') {
        const [base, ...rest] = kids(k);
        if (base && rest.length && isMovable(base)) {
          if (!stacked(k, base, rest)) return false;
          // 排在上下方：行间样式（∑ 用大号字形）或 \limits（小号字形）；\lim 等没有字号区别
          // （小号的 ∑ 与普通字形相同，不在 mathjax-variants.js 中）
          const gl = kindOf(base) === 'mo' ? glyphs(base).list : [];
          if (gl.length === 1 && LARGEOP.has(String.fromCodePoint(gl[0].cp))) return SIZE[gl[0].font] === 2;
          return true;
        }
      } else if (kind === 'mo') {
        const { list: gl } = glyphs(k);
        if (gl.length === 1 && LARGEOP.has(String.fromCodePoint(gl[0].cp))) return SIZE[gl[0].font] === 2;
      } else if (kind === 'TeXAtom' || kind === 'mrow' || kind === 'mstyle') {
        const s = styleSignal(kids(k), level);
        if (s != null) return s;
      }
    }
    return null;
  }

  function mstyle(g, ctx) {
    const attrs = {};
    const color = g.getAttribute('fill');
    if (color && color !== 'currentColor') attrs.mathcolor = color;
    let inner = ctx;
    const s = own(g)[0];
    if (Math.abs(s - 1) > 0.005) {
      // \scriptstyle（0.707）、\scriptscriptstyle（0.5）；其他比例是 \large 等字号命令
      const steps = Math.round(Math.log(s) / Math.log(0.707));
      const level = ctx.level + steps;
      if (steps && Math.abs(s - 0.707 ** steps) < 0.004 && level >= 0 && level <= 2) {
        attrs.displaystyle = 'false';
        attrs.scriptlevel = String(level);
        inner = { display: false, level };
      } else attrs.mathsize = `${+s.toFixed(3)}em`;
    }
    const list = kids(g);
    const d = styleSignal(list, inner.level);
    if (d != null && d !== inner.display) {
      attrs.displaystyle = String(d);
      if (attrs.scriptlevel == null) attrs.scriptlevel = String(inner.level);
      inner = { ...inner, display: d };
    }
    return mml('mstyle', attrs, seq(g, inner, list));
  }

  function mfrac(g, ctx) {
    const [n, d] = kids(g);
    const sub = { display: false, level: ctx.display ? ctx.level : Math.min(ctx.level + 1, 2) };
    const attrs = [...g.children].some((c) => c.localName === 'rect') ? null : { linethickness: '0' };
    return mml('mfrac', attrs, [one(n, sub), one(d, sub)]);
  }

  // 根号：被开方式在单独的 <g> 中；根号本身（√）是一个 mo
  const isSurd = (k) => kindOf(k) === 'mo' && glyphs(k).list.some((x) => x.cp === 0x221a || x.cp === 0x23b7 || x.cp === 0xe000 || x.cp === 0xe001);
  function msqrt(g, ctx) {
    return mml('msqrt', null, seq(g, ctx, kids(g).filter((k) => !(k.parentElement === g && isSurd(k)))));
  }

  function mroot(g, ctx) {
    const direct = [...g.children].filter((c) => c.hasAttribute('data-mml-node') && !isSurd(c));
    const index = direct[0];
    const base = kids(g).filter((k) => k.parentElement !== g);
    const b = base.length === 1 ? one(base[0], ctx) : mml('mrow', null, seq(g, ctx, base));
    return mml('mroot', null, [b, one(index, { display: false, level: Math.min(ctx.level + 2, 2) })]);
  }

  // 上下标：MathJax 输出的顺序是 底、上标、下标，按位置区分
  function scripts(g, kind, ctx) {
    const [base, ...rest] = kids(g);
    const sc = { display: false, level: Math.min(ctx.level + 1, 2) };
    const b = one(base, ctx);
    if (kind !== 'msubsup' || rest.length < 2) return mml(kind, null, [b, one(rest[0], sc)]);
    const [sup, sub] = rel(rest[0], g)[5] >= rel(rest[1], g)[5] ? rest : [rest[1], rest[0]];
    return mml('msubsup', null, [b, one(sub, sc), one(sup, sc)]);
  }

  // 可以把上下限放在正上 / 正下方的运算符：∑、∏、\lim、\max、\operatorname* 等
  function isMovable(base) {
    const kind = kindOf(base);
    if (kind === 'TeXAtom' || kind === 'mrow') {
      const list = kids(base);
      return list.length === 1 && isMovable(list[0]);
    }
    if (kind !== 'mo' && kind !== 'mi') return false;
    const t = glyphs(base).list.map((x) => String.fromCodePoint(x.cp)).join('');
    return (kind === 'mo' && (LARGEOP.has(t) && !/[∫∬∭∮∯∰]/.test(t))) || /^[a-z]{2,}$/.test(t.replace(/\s/g, ''));
  }

  // 上下限是否排在底的正上 / 正下方（而不是右侧）
  function stacked(g, base, scripts) {
    if (rel(base, g)[4] > 1) return true;
    const b = ink(base, g);
    return scripts.every((s) => {
      const M = rel(s, g);
      if (b && b.w > 0) return M[4] < b.x + 0.6 * b.w;
      return Math.abs(M[5]) > 520;
    });
  }

  // 重音和括线不缩小
  function accent(s, g) {
    if (kindOf(s) !== 'mo' || Math.abs(rel(s, g)[0] - 1) > 0.01) return null;
    const m = token(s, 'mo');
    const t = m.textContent;
    const info = meta.get(m);
    if (!info.assembled && NARROW_ACCENT[t]) return mml('mo', { stretchy: 'false', accent: 'true' }, [document.createTextNode(NARROW_ACCENT[t])]);
    if (WIDE_ACCENT[t]) return mml('mo', { stretchy: 'true', accent: 'true' }, [document.createTextNode(WIDE_ACCENT[t])]);
    return null;
  }

  function limits(g, kind, ctx) {
    const [base, ...rest] = kids(g);
    let under = null;
    let over = null;
    if (kind === 'munder') under = rest[0];
    else if (kind === 'mover') over = rest[0];
    else [over, under] = rel(rest[0], g)[5] >= rel(rest[1], g)[5] ? rest : [rest[1], rest[0]];
    const b = one(base, ctx);
    const sc = { display: false, level: Math.min(ctx.level + 1, 2) };
    // \limits：可移动上下限的运算符在行内公式中排成了上下方
    if (!ctx.display && rest.length && isMovable(base) && stacked(g, base, rest)) {
      const op = b.localName === 'mrow' && b.childElementCount === 1 ? b.firstElementChild : b;
      op.setAttribute('movablelimits', 'false');
    }
    const script = (s) => (s ? accent(s, g) || one(s, sc) : null);
    if (kind === 'munder') return mml('munder', null, [b, script(under)]);
    if (kind === 'mover') return mml('mover', null, [b, script(over)]);
    return mml('munderover', null, [b, script(under), script(over)]);
  }

  // 前置上下标：每个上下标在单独的 <g> 中，位于底的左侧
  function multiscripts(g, ctx) {
    const base = [...g.children].find((c) => c.hasAttribute('data-mml-node'));
    if (!base) return mml('mrow');
    const bx = rel(base, g)[4];
    const sc = { display: false, level: Math.min(ctx.level + 1, 2) };
    const pre = [];
    const post = [];
    for (const k of kids(g)) if (k !== base) (rel(k, g)[4] < bx ? pre : post).push(k);
    const pair = (list) => {
      if (!list.length) return [];
      const sorted = [...list].sort((a, c) => rel(a, g)[5] - rel(c, g)[5]);
      const sub = list.length > 1 || rel(sorted[0], g)[5] < 0 ? sorted[0] : null;
      const sup = list.length > 1 ? sorted[sorted.length - 1] : sub ? null : sorted[0];
      return [sub ? one(sub, sc) : mml('none'), sup ? one(sup, sc) : mml('none')];
    };
    const out = [one(base, ctx), ...pair(post)];
    if (pre.length) out.push(mml('mprescripts'), ...pair(pre));
    return mml('mmultiscripts', null, out);
  }

  function mtable(g, ctx) {
    const rows = [];
    const walk = (el) => {
      for (const c of el.children) {
        const k = kindOf(c);
        if (k === 'mtr' || k === 'mlabeledtr') rows.push(c);
        else if (!k && !c.hasAttribute('data-labels') && (c.localName === 'g' || c.localName === 'svg')) walk(c);
      }
    };
    walk(g);
    const labels = [...g.querySelectorAll('g[data-labels] [data-mml-node="mtd"]')]
      .filter((l) => l.closest('[data-mml-node="mtable"]') === g);
    const attrs = {};
    // \begin{smallmatrix}：各行缩小
    const small = rows.length > 0 && rows.every((r) => Math.abs(own(r)[0] - 0.707) < 0.01);
    if (small) attrs['data-mjx-smallmatrix'] = 'true';
    const cells = rows.map((r) => [...r.children].filter((c) => kindOf(c) === 'mtd'));
    const cols = Math.max(0, ...cells.map((r) => r.length));
    // aligned / align：每对单元格的右侧一格以运算符开头时，MathJax 在前面加一个空的 <mi>（模仿 {}，使关系符两侧留有间距）
    const lead = (td) => {
      const list = kids(td);
      if (!list.length) return 'none';
      if (kindOf(list[0]) === 'mi' && !glyphs(list[0]).list.length) return 'empty';
      return kindOf(list[0]) === 'mo' ? 'mo' : 'other';
    };
    const right = cells.flatMap((r) => r.filter((_, j) => j % 2 === 1)).map(lead);
    const info = cells.map((r, i) => r.map((td) => ({ x: rel(td, rows[i])[4], box: ink(td, rows[i]), empty: !kids(td).length })));
    // 放在定界符之间的表格通常是 cases、pmatrix 等（列间距 1 em）；aligned 每对单元格之间没有间距
    const parent = g.parentElement && g.parentElement.closest('[data-mml-node]');
    const fenced = parent && kindOf(parent) === 'mrow' && kids(parent)[0] !== g && kindOf(kids(parent)[0]) === 'mo';
    const pairGap = () => {
      const l = info.map((r) => r[0]).filter(Boolean).map((c) => (c.box ? c.box.x + c.box.w : c.x));
      const r = info.map((row) => row[1]).filter(Boolean).map((c) => c.x);
      return Math.min(...r) - Math.max(...l);
    };
    const aligned = cols >= 2 && right.includes('empty') && !right.includes('mo') && (!fenced || pairGap() < 300);
    const cellCtx = { display: aligned, level: Math.min(ctx.level + (small ? 1 : 0), 2) };
    if (aligned) {
      attrs.columnalign = Array.from({ length: cols }, (_, j) => (j % 2 ? 'left' : 'right')).join(' ');
      attrs.displaystyle = 'true';
    } else {
      const align = [];
      for (let j = 0; j < cols; j++) {
        const col = info.map((r) => r[j]).filter(Boolean);
        align.push(columnAlign(col));
      }
      if (align.some((a) => a !== 'center')) attrs.columnalign = align.join(' ');
    }
    tableLines(g, rows, info, cols, attrs);
    const out = rows.map((r, i) => {
      const tds = cells[i].map((td) => mml('mtd', null, seq(td, cellCtx)));
      if (kindOf(r) === 'mlabeledtr') {
        const label = labels.shift();
        return mml('mlabeledtr', null, [mml('mtd', null, label ? seq(label, ctx) : []), ...tds]);
      }
      return mml('mtr', null, tds);
    });
    return mml('mtable', attrs, out);
  }

  // 列的对齐方式。最宽的一格从列首开始；较窄的格向右偏移的距离是宽度差的 0、1/2 或全部（左、中、右对齐）。
  // 宽度只能用字形的实际范围估计（与字宽相差左右留白），所以只采用宽度差足够大的格；无法判断时按居中处理
  function columnAlign(col) {
    if (col.length < 2 || col.some((c) => !c.empty && !c.box)) return 'center';
    const start = Math.min(...col.map((c) => c.x));
    const width = Math.max(...col.map((c) => (c.box ? c.box.w : 0)));
    const ratios = col.filter((c) => width - (c.box ? c.box.w : 0) > 80)
      .map((c) => (c.x - start) / (width - (c.box ? c.box.w : 0)));
    if (!ratios.length) return 'center';
    ratios.sort((a, b) => a - b);
    const r = ratios[Math.floor(ratios.length / 2)];
    return r < 0.2 ? 'left' : r > 0.8 ? 'right' : 'center';
  }

  // 表格线：<line data-line="v|h">；位置落在哪两列 / 两行之间
  function tableLines(g, rows, info, cols, attrs) {
    const lines = [...g.querySelectorAll('line[data-line]')].filter((l) => l.closest('[data-mml-node="mtable"]') === g);
    if (lines.length) {
      const colStart = [];
      for (let j = 0; j < cols; j++) colStart.push(Math.min(...info.map((r) => (r[j] ? (r[j].box ? r[j].box.x : r[j].x) : Infinity))));
      const rowY = rows.map((r) => rel(r, g)[5]);
      const cl = Array(Math.max(cols - 1, 0)).fill('none');
      const rl = Array(Math.max(rows.length - 1, 0)).fill('none');
      for (const l of lines) {
        const style = /dashed/.test(l.getAttribute('class') || '') ? 'dashed' : 'solid';
        if (l.getAttribute('data-line') === 'v') {
          const x = num(l, 'x1');
          const j = colStart.filter((s) => s < x).length - 1;
          if (j >= 0 && j < cl.length) cl[j] = style;
        } else {
          const y = num(l, 'y1');
          const i = rowY.filter((ry) => ry > y).length - 1;
          if (i >= 0 && i < rl.length) rl[i] = style;
        }
      }
      if (cl.some((s) => s !== 'none')) attrs.columnlines = cl.join(' ');
      if (rl.some((s) => s !== 'none')) attrs.rowlines = rl.join(' ');
    }
    if (g.querySelector(':scope > rect[data-frame]')) attrs.frame = 'solid';
  }

  function menclose(g, ctx) {
    const notation = [];
    const content = ink(g, g);
    for (const c of g.children) {
      if (c.localName === 'rect') notation.push(c.hasAttribute('rx') ? 'roundedbox' : 'box');
      else if (c.localName === 'ellipse' || c.localName === 'circle') notation.push('circle');
      else if (c.localName === 'line') {
        const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((a) => num(c, a));
        if (Math.abs(y1 - y2) < 1) {
          if (content && y1 > content.y + content.h * 0.8) notation.push('top');
          else if (content && y1 < content.y + content.h * 0.2) notation.push('bottom');
          else notation.push('horizontalstrike');
        } else if (Math.abs(x1 - x2) < 1) notation.push('verticalstrike');
        else notation.push((x2 - x1) * (y2 - y1) > 0 ? 'updiagonalstrike' : 'downdiagonalstrike');
      }
    }
    return mml('menclose', { notation: notation.join(' ') || 'box' }, seq(g, ctx));
  }

  // ---------- CHTML（MathJax 3）：<mjx-mi> 等自定义元素，字符写在 <mjx-c class="mjx-c1D44E"> 的类名中 ----------
  // 与 SVG 不同，CHTML 中写明了字体（类名）、上下标的位置（mjx-over 等）、原子间距（space 属性）和表格的对齐方式
  const CH_NODES = new Set(['mi', 'mo', 'mn', 'mtext', 'ms', 'mspace', 'mrow', 'texatom', 'mstyle', 'mfrac', 'msqrt', 'mroot',
    'msub', 'msup', 'msubsup', 'munder', 'mover', 'munderover', 'mmultiscripts', 'mtable', 'mtr', 'mlabeledtr', 'mtd',
    'menclose', 'mpadded', 'mphantom', 'merror', 'maction', 'semantics']);
  const CH_SKIP = new Set(['mjx-c', 'mjx-utext', 'mjx-stretchy-v', 'mjx-stretchy-h', 'mjx-assistive-mml', 'mjx-labels',
    'mjx-tstrut', 'mjx-nstrut', 'mjx-dstrut', 'mjx-spacer', 'mjx-line', 'mjx-mark']);
  const chKind = (el) => (el.localName.startsWith('mjx-') && CH_NODES.has(el.localName.slice(4)) ? el.localName.slice(4) : null);
  const chChild = (el, name) => [...el.children].find((c) => c.localName === name) || null;
  const style = (el, prop) => {
    const m = (el.getAttribute('style') || '').match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`));
    return m ? m[1].trim() : '';
  };

  function chKids(el) {
    const out = [];
    for (const c of el.children) {
      if (chKind(c)) out.push(c);
      else if (c.localName.startsWith('mjx-') && !CH_SKIP.has(c.localName)) out.push(...chKids(c));
    }
    return out;
  }

  function chFont(el) {
    const c = el.classList;
    const b = c.contains('mjx-b');
    const i = c.contains('mjx-i');
    if (c.contains('mjx-cal') || c.contains('mjx-os')) return b ? '-tex-bold-calligraphic' : '-tex-calligraphic';
    if (c.contains('mjx-mit')) return '-tex-mathit';
    if (c.contains('mjx-var')) return '-tex-variant';
    if (c.contains('mjx-sop')) return '-smallop';
    if (c.contains('mjx-lop')) return '-largeop';
    if (c.contains('mjx-s3')) return '-size3';
    if (c.contains('mjx-s4')) return '-size4';
    if (c.contains('mjx-ty')) return 'monospace';
    if (c.contains('mjx-ds')) return 'double-struck';
    if (c.contains('mjx-fr')) return b ? 'bold-fraktur' : 'fraktur';
    if (c.contains('mjx-sc')) return b ? 'bold-script' : 'script';
    if (c.contains('mjx-ss')) return b ? (i ? 'sans-serif-bold-italic' : 'bold-sans-serif') : i ? 'sans-serif-italic' : 'sans-serif';
    if (b) return i ? 'bold-italic' : 'bold';
    if (i) return 'italic';
    return c.contains('mjx-n') ? 'normal' : null;
  }

  const hexOf = (el) => {
    const m = (el.getAttribute('class') || '').match(/(?:^|\s)mjx-c([0-9A-F]+)(?:\s|$)/);
    return m ? parseInt(m[1], 16) : -1;
  };

  function chToken(el, kind) {
    const font = chFont(el);
    const stretchy = el.querySelector('mjx-stretchy-v, mjx-stretchy-h');
    let text = '';
    const fonts = new Set();
    if (stretchy) text = String.fromCodePoint(hexOf(stretchy));
    else {
      for (const c of el.querySelectorAll('mjx-c, mjx-utext')) {
        if (c.localName === 'mjx-utext') { text += c.textContent; continue; }
        const cp = hexOf(c);
        if (cp < 0) continue;
        const d = decode(cp);
        text += d.ch;
        if (d.font || /[A-Za-z0-9]/.test(d.ch)) fonts.add(d.font || font);
      }
    }
    if (kind === 'mtext' || kind === 'ms') text = text.replace(/\u00a0/g, ' ');
    const single = [...text].length === 1;
    const f = fonts.size === 1 ? [...fonts][0] : fonts.size ? null : font;
    const attrs = {};
    if (f === '-tex-variant') attrs['data-mjx-alternate'] = '1';
    else if (f && f.startsWith('-tex-')) {
      attrs['data-mjx-variant'] = f;
      attrs.mathvariant = { '-tex-calligraphic': 'script', '-tex-bold-calligraphic': 'bold-script', '-tex-mathit': 'italic' }[f];
    } else if (f && SIZE[f] == null && !(kind === 'mi' && f === (single ? 'italic' : 'normal')) && kind !== 'mo') attrs.mathvariant = f;
    if (style(el, 'color')) attrs.mathcolor = style(el, 'color');
    const m = mml(kind === 'ms' ? 'mtext' : kind, attrs, [document.createTextNode(kind === 'ms' ? `"${text}"` : text)]);
    // 指定大小的定界符：字号字体，或拉伸后的高度
    let size = SIZE[font] || 0;
    if (stretchy) {
      const h = parseFloat(style(stretchy, 'height')) || 0;
      size = Math.max(0, BIG.findIndex((s) => s && Math.abs(parseFloat(s) - h) < 0.05));
    }
    meta.set(m, { size, assembled: !!stretchy });
    return m;
  }

  // 一组并列的节点；空白的宽度直接写在样式中
  function chSeq(el, ctx, list = chKids(el)) {
    const items = list.map((k) => ({ el: k, m: chConvert(k, ctx, true) }));
    const space = (i) => items[i] && items[i].el.getAttribute('space');
    const ordAt = (i) => items[i] && items[i].m && texClass(items[i].m) === 'ORD';
    for (let i = 0; i < items.length; i++) {
      const m = items[i].m;
      if (!m) continue;
      const t = m.textContent;
      // 原子类型由间距体现：\| 与 \parallel、\colon 与 :、{\rm word} 与 \operatorname{word}
      if (m.localName === 'mo' && t === '∥' && !space(i) && !space(i + 1)) m.setAttribute('data-mjx-texclass', 'ORD');
      else if (m.localName === 'mo' && t === ':' && !space(i) && space(i + 1) === '2') m.setAttribute('data-mjx-texclass', 'PUNCT');
      else if (m.localName === 'mi' && /^[A-Za-z]{2,}$/.test(t) && !m.attributes.length && !CCM.texFuncs?.has(t)) {
        const ord = (ordAt(i - 1) && !space(i)) || (ordAt(i + 1) && !space(i + 1));
        const op = (ordAt(i - 1) && space(i) === '2') || (ordAt(i + 1) && space(i + 1) === '2');
        if (ord && !op) m.setAttribute('data-mjx-auto-op', 'false');
      }
    }
    return items.map((it) => it.m).filter(Boolean);
  }

  const chOne = (el, ctx) => (el ? chConvert(el, ctx, false) : mml('mrow'));
  const chFirst = (wrapper, ctx) => {
    const list = wrapper ? chKids(wrapper) : [];
    return list.length === 1 ? chOne(list[0], ctx) : mml('mrow', null, wrapper ? chSeq(wrapper, ctx, list) : []);
  };
  const SCRIPT = (ctx) => ({ display: false, level: Math.min(ctx.level + 1, 2) });

  function chConvert(el, ctx, inList) {
    const kind = chKind(el);
    switch (kind) {
      case 'mi': case 'mn': case 'mo': case 'mtext': case 'ms': return chToken(el, kind);
      case 'mspace': {
        // 负的空白（\!）写成 margin-right
        const w = parseFloat(style(el, 'width')) || 0;
        const neg = parseFloat(style(el, 'margin-right')) || 0;
        const em = w + (neg < 0 ? neg : 0);
        return em ? mml('mspace', { width: `${em}em` }) : null;
      }
      case 'mrow': return chRow(el, ctx, inList);
      case 'texatom': {
        const cls = (el.getAttribute('texclass') || 'ORD').toUpperCase();
        const ch = chSeq(el, ctx);
        if (ch.length === 1 && ch[0].localName === 'mo' && /^(ORD|OPEN|CLOSE|REL)$/.test(cls)) {
          const size = delimiterSize(ch[0]);
          if (size) { ch[0].setAttribute('minsize', BIG[size]); ch[0].setAttribute('maxsize', BIG[size]); }
        }
        if (cls === 'ORD' && ch.length === 1 && ch[0].localName === 'mi' && [...ch[0].textContent].length > 1 && !ch[0].hasAttribute('mathvariant')) {
          ch[0].setAttribute('data-mjx-auto-op', 'false');
        }
        return mml('mrow', { 'data-mjx-texclass': cls }, ch);
      }
      case 'mstyle': return chStyle(el, ctx);
      case 'mfrac': {
        const frac = chChild(el, 'mjx-frac');
        const num = frac && chChild(frac, 'mjx-num');
        const den = frac && (chChild(frac, 'mjx-den') || frac.querySelector(':scope > mjx-dbox > mjx-dtable > mjx-row > mjx-den'));
        const sub = frac && frac.getAttribute('type') === 'd' ? { display: false, level: ctx.level } : { display: false, level: Math.min(ctx.level + 1, 2) };
        const attrs = frac && (frac.hasAttribute('atop') || !frac.querySelector('mjx-line')) ? { linethickness: '0' } : null;
        return mml('mfrac', attrs, [chFirst(num, sub), chFirst(den, sub)]);
      }
      case 'msqrt': return mml('msqrt', null, chSeq(el.querySelector(':scope > mjx-sqrt > mjx-box') || el, ctx));
      case 'mroot': {
        const index = chChild(el, 'mjx-root');
        const box = el.querySelector(':scope > mjx-sqrt > mjx-box');
        return mml('mroot', null, [chFirst(box, ctx), chFirst(index, { display: false, level: Math.min(ctx.level + 2, 2) })]);
      }
      case 'msub': case 'msup': case 'msubsup': return chScripts(el, kind, ctx);
      case 'munder': case 'mover': case 'munderover':
        return el.getAttribute('limits') === 'false' ? chScripts(el, { munder: 'msub', mover: 'msup', munderover: 'msubsup' }[kind], ctx, kind) : chLimits(el, kind, ctx);
      case 'mmultiscripts': {
        const base = [...el.children].find((c) => chKind(c));
        const sc = SCRIPT(ctx);
        const pair = (w) => {
          if (!w) return [];
          const rows = [...w.children].filter((r) => r.localName === 'mjx-row' && chKids(r).length);
          return [rows.length > 1 ? chFirst(rows[rows.length - 1], sc) : mml('none'), rows.length ? chFirst(rows[0], sc) : mml('none')];
        };
        const post = pair(chChild(el, 'mjx-script'));
        const pre = pair(chChild(el, 'mjx-prescripts'));
        return mml('mmultiscripts', null, [chOne(base, ctx), ...post, ...(pre.length ? [mml('mprescripts'), ...pre] : [])]);
      }
      case 'mtable': return chTable(el, ctx);
      case 'menclose': {
        const notation = [];
        for (const c of el.children) {
          const n = c.localName;
          if (n === 'mjx-box') {
            const b = style(c, 'border');
            if (b) notation.push(/radius/.test(c.getAttribute('style') || '') ? 'roundedbox' : 'box');
            for (const side of ['top', 'bottom', 'left', 'right']) if (!b && style(c, `border-${side}`)) notation.push(side);
          } else if (n === 'mjx-ustrike') notation.push('updiagonalstrike');
          else if (n === 'mjx-dstrike') notation.push('downdiagonalstrike');
          else if (n === 'mjx-hstrike') notation.push('horizontalstrike');
          else if (n === 'mjx-vstrike') notation.push('verticalstrike');
          else if (n === 'mjx-ellipse') notation.push('circle');
        }
        return mml('menclose', { notation: notation.join(' ') || 'box' }, chSeq(el, ctx));
      }
      case 'mphantom': return mml('mphantom', null, chSeq(el, ctx));
      default: return mml(kind || 'mrow', null, chSeq(el, ctx));
    }
  }

  function chRow(el, ctx, inList) {
    const ch = chSeq(el, ctx);
    const first = ch[0];
    const last = ch[ch.length - 1];
    const delim = (m) => m && m.localName === 'mo' && (!m.textContent || DELIMS.has(m.textContent));
    const middle = ch.some((m) => m.getAttribute('data-mjx-texclass') === 'CLOSE' && m.localName === 'mrow' && !m.childElementCount);
    const big = (m) => !m.textContent || delimiterSize(m) || (meta.get(m) || {}).assembled;
    if (ch.length >= 2 && delim(first) && delim(last) && (inList || middle || big(first) || big(last))) {
      first.setAttribute('data-mjx-texclass', 'OPEN');
      last.setAttribute('data-mjx-texclass', 'CLOSE');
      for (const m of [first, last]) { m.setAttribute('fence', 'true'); m.setAttribute('stretchy', 'true'); }
      return mml('mrow', { 'data-mjx-texclass': 'INNER' }, ch);
    }
    return mml('mrow', null, ch);
  }

  const CH_SIZES = { s: 1, ss: 2 };
  function chStyle(el, ctx) {
    const list = chKids(el);
    // 上下标中的 \, 等：放在恢复原字号的 mstyle 中
    if (list.length && list.every((k) => chKind(k) === 'mspace')) return list.length === 1 ? chConvert(list[0], ctx) : mml('mrow', null, chSeq(el, ctx, list));
    const attrs = {};
    const color = style(el, 'color');
    if (color) attrs.mathcolor = color;
    let inner = ctx;
    const size = el.getAttribute('size');
    if (CH_SIZES[size]) {
      attrs.displaystyle = 'false';
      attrs.scriptlevel = String(CH_SIZES[size]);
      inner = { display: false, level: CH_SIZES[size] };
    } else if (size) {
      const s = { t: 0.5, sm: 0.85, lg: 1.2, Lg: 1.44, LG: 1.728, hg: 2.074, HG: 2.488 }[size];
      if (s) attrs.mathsize = `${s}em`;
    }
    // \displaystyle、\dfrac：分数写明 type="d"，可移动上下限排在上下方，大型运算符用大号字形
    const signal = (k) => {
      const kind = chKind(k);
      if (kind === 'mfrac') { const f = chChild(k, 'mjx-frac'); return !!f && f.getAttribute('type') === 'd'; }
      if (/^m(under|over|underover)$/.test(kind)) {
        if (k.getAttribute('limits') === 'false') return false;
        // 上下限排在上下方：行间样式（∑ 用大号字形）或 \limits（小号字形）
        const op = k.querySelector('mjx-base > mjx-mo');
        const f = op && chFont(op);
        return f === '-largeop' ? true : f === '-smallop' ? false : null;
      }
      if (kind === 'mo') { const f = chFont(k); return f === '-largeop' ? true : f === '-smallop' ? false : null; }
      if (kind === 'texatom' || kind === 'mrow' || kind === 'mstyle') { for (const c of chKids(k)) { const s = signal(c); if (s != null) return s; } }
      return null;
    };
    let d = null;
    for (const k of list) { d = signal(k); if (d != null) break; }
    if (d != null && d !== inner.display) {
      attrs.displaystyle = String(d);
      if (attrs.scriptlevel == null) attrs.scriptlevel = String(inner.level);
      inner = { ...inner, display: d };
    }
    return mml('mstyle', attrs, chSeq(el, inner, list));
  }

  // 放在右侧的上下标：mjx-script 中依次是上标、下标
  function chScripts(el, kind, ctx) {
    const base = [...el.children].find((c) => chKind(c));
    const script = chChild(el, 'mjx-script');
    const parts = script ? chKids(script) : [];
    const sc = SCRIPT(ctx);
    const b = chOne(base, ctx);
    if (kind === 'msubsup') return mml('msubsup', null, [b, chOne(parts[1] || null, sc), chOne(parts[0] || null, sc)]);
    return mml(kind, null, [b, chOne(parts[0] || null, sc)]);
  }

  function chLimits(el, kind, ctx) {
    let over = chChild(el, 'mjx-over');
    let base = chChild(el, 'mjx-base');
    let under = null;
    const rows = [...el.children].filter((c) => c.localName === 'mjx-row');
    for (const r of rows) {
      base = base || chChild(r, 'mjx-base');
      under = under || chChild(r, 'mjx-under');
    }
    // munderover：上限在外层，底和下限在 mjx-box 中的 mjx-munder 里
    const inner = el.querySelector(':scope > mjx-box > mjx-munder');
    if (inner) {
      for (const r of [...inner.children].filter((c) => c.localName === 'mjx-row')) {
        base = base || chChild(r, 'mjx-base');
        under = under || chChild(r, 'mjx-under');
      }
    }
    const baseNode = base ? chKids(base)[0] : null;
    const b = chOne(baseNode, ctx);
    if (!ctx.display && baseNode && (under || over)) {
      const op = b.localName === 'mrow' && b.childElementCount === 1 ? b.firstElementChild : b;
      const t = op.textContent.replace(/\s/g, '');
      if ((op.localName === 'mo' && LARGEOP.has(t) && !/[∫∬∭∮∯∰]/.test(t)) || /^[a-z]{2,}$/.test(t)) op.setAttribute('movablelimits', 'false');
    }
    const sc = SCRIPT(ctx);
    // 重音和括线不缩小（没有 size 属性）
    const script = (w) => {
      if (!w) return null;
      const k = chKids(w)[0];
      if (k && chKind(k) === 'mo' && !k.getAttribute('size')) {
        const m = chToken(k, 'mo');
        const t = m.textContent;
        const stretched = (meta.get(m) || {}).assembled;
        if (!stretched && NARROW_ACCENT[t]) return mml('mo', { stretchy: 'false', accent: 'true' }, [document.createTextNode(NARROW_ACCENT[t])]);
        if (WIDE_ACCENT[t]) return mml('mo', { stretchy: 'true', accent: 'true' }, [document.createTextNode(WIDE_ACCENT[t])]);
      }
      return chFirst(w, sc);
    };
    if (kind === 'munder') return mml('munder', null, [b, script(under)]);
    if (kind === 'mover') return mml('mover', null, [b, script(over)]);
    return mml('munderover', null, [b, script(under), script(over)]);
  }

  function chTable(el, ctx) {
    const rows = [...el.querySelectorAll(':scope > mjx-table > mjx-itable > mjx-mtr, :scope > mjx-table > mjx-itable > mjx-mlabeledtr')];
    const labels = [...el.querySelectorAll(':scope > mjx-labels mjx-mtd')];
    const cells = rows.map((r) => [...r.children].filter((c) => c.localName === 'mjx-mtd'));
    const cols = Math.max(0, ...cells.map((r) => r.length));
    const attrs = {};
    const align = [];
    for (let j = 0; j < cols; j++) {
      const td = cells.map((r) => r[j]).find(Boolean);
      align.push((td && style(td, 'text-align')) || 'center');
    }
    if (align.some((a) => a !== 'center')) attrs.columnalign = align.join(' ');
    if (/^right left/.test(align.join(' '))) attrs.displaystyle = 'true';
    const line = (v) => (/dashed/.test(v) ? 'dashed' : /solid/.test(v) ? 'solid' : 'none');
    const cl = [];
    for (let j = 1; j < cols; j++) cl.push(line(cells.map((r) => r[j] && style(r[j], 'border-left')).find(Boolean) || ''));
    if (cl.some((s) => s !== 'none')) attrs.columnlines = cl.join(' ');
    const rl = cells.slice(1).map((r) => line((r[0] && style(r[0], 'border-top')) || ''));
    if (rl.some((s) => s !== 'none')) attrs.rowlines = rl.join(' ');
    if (rows.length && rows.every((r) => r.getAttribute('size') === 's')) attrs['data-mjx-smallmatrix'] = 'true';
    const cellCtx = { display: !!attrs.displaystyle, level: ctx.level };
    const out = rows.map((r, i) => {
      const tds = cells[i].map((td) => mml('mtd', null, chSeq(td, cellCtx)));
      if (r.localName === 'mjx-mlabeledtr') {
        const label = labels.shift();
        return mml('mlabeledtr', null, [mml('mtd', null, label ? chSeq(label, ctx) : []), ...tds]);
      }
      return mml('mtr', null, tds);
    });
    return mml('mtable', attrs, out);
  }

  function buildChtml(container) {
    const roots = [...container.querySelectorAll('mjx-math')];
    if (!roots.length) return null;
    const display = container.getAttribute('display') === 'true';
    const ctx = { display, level: 0 };
    const children = [];
    for (const r of roots) children.push(...chSeq(r, ctx));
    return mml('math', display ? { display: 'block' } : null, children);
  }

  function build(container) {
    const roots = [...container.querySelectorAll('g[data-mml-node="math"]')];
    if (!roots.length) return buildChtml(container);
    const display = container.getAttribute('display') === 'true' || container.getAttribute('display') === 'block';
    const ctx = { display, level: 0 };
    const children = [];
    for (const r of roots) {
      // 公式最后的空白：宽度到公式的右边界为止
      const svg = r.ownerSVGElement;
      const vb = svg && (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      const total = vb && vb.length === 4 && r.parentElement && r.parentElement.parentElement === svg ? vb[0] + vb[2] : null;
      children.push(...seq(r, ctx, kids(r), total));
    }
    return mml('math', display ? { display: 'block' } : null, children);
  }

  // MathJax 4：TeX 源码保存在 data-latex 中
  CCM.mathjaxSourceTex = (container) => {
    const el = container.querySelector('[data-mml-node="math"][data-latex], mjx-math[data-latex]');
    return el ? el.getAttribute('data-latex') : '';
  };

  CCM.mathjaxToMathML = (container) => {
    try {
      return build(container);
    } catch (e) {
      console.warn('[marktex-copy] MathJax → MathML 失败', e);
      return null;
    }
  };
})();
