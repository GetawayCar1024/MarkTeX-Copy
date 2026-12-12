(() => {
  const CCM = (globalThis.__CCM = globalThis.__CCM || {});
  if (CCM.mathmlToLatex) return;

  const SYM = {
    // Greek
    'α': '\\alpha', 'β': '\\beta', 'γ': '\\gamma', 'δ': '\\delta', 'ϵ': '\\epsilon', 'ε': '\\varepsilon',
    'ζ': '\\zeta', 'η': '\\eta', 'θ': '\\theta', 'ϑ': '\\vartheta', 'ι': '\\iota', 'κ': '\\kappa',
    'ϰ': '\\varkappa', 'λ': '\\lambda', 'μ': '\\mu', 'ν': '\\nu', 'ξ': '\\xi', 'ο': 'o', 'π': '\\pi',
    'ϖ': '\\varpi', 'ρ': '\\rho', 'ϱ': '\\varrho', 'σ': '\\sigma', 'ς': '\\varsigma', 'τ': '\\tau',
    'υ': '\\upsilon', 'ϕ': '\\phi', 'φ': '\\varphi', 'χ': '\\chi', 'ψ': '\\psi', 'ω': '\\omega',
    'Γ': '\\Gamma', 'Δ': '\\Delta', 'Θ': '\\Theta', 'Λ': '\\Lambda', 'Ξ': '\\Xi', 'Π': '\\Pi',
    'Σ': '\\Sigma', 'Υ': '\\Upsilon', 'Φ': '\\Phi', 'Ψ': '\\Psi', 'Ω': '\\Omega',
    'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Μ': 'M', 'Ν': 'N',
    'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Χ': 'X', 'ϝ': '\\digamma',
    // Binary operators / relations
    '±': '\\pm', '∓': '\\mp', '×': '\\times', '÷': '\\div', '·': '\\cdot', '⋅': '\\cdot', '∗': '\\ast',
    '∘': '\\circ', '∙': '\\bullet', '⋆': '\\star', '†': '\\dagger', '‡': '\\ddagger', '∖': '\\setminus',
    '≤': '\\le', '≥': '\\ge', '≦': '\\leqq', '≧': '\\geqq', '⩽': '\\leqslant', '⩾': '\\geqslant',
    '≠': '\\ne', '≈': '\\approx', '≡': '\\equiv', '∼': '\\sim', '≃': '\\simeq', '≅': '\\cong',
    '∝': '\\propto', '≪': '\\ll', '≫': '\\gg', '≺': '\\prec', '≻': '\\succ', '⪯': '\\preceq',
    '⪰': '\\succeq', '≼': '\\preccurlyeq', '≽': '\\succcurlyeq', '≍': '\\asymp', '≐': '\\doteq',
    '≜': '\\triangleq', '≔': ':=', '≮': '\\nless', '≯': '\\ngtr', '≰': '\\nleq', '≱': '\\ngeq',
    '≁': '\\nsim', '≇': '\\ncong', '≢': '\\not\\equiv', '≉': '\\not\\approx', '≄': '\\not\\simeq',
    '∣': '\\mid', '∤': '\\nmid', '∥': '\\parallel', '∦': '\\nparallel',
    '⊥': '\\perp', '⊤': '\\top', '⊢': '\\vdash', '⊣': '\\dashv', '⊨': '\\models',
    '∈': '\\in', '∉': '\\notin', '∋': '\\ni', '∌': '\\not\\ni', '⊂': '\\subset', '⊃': '\\supset',
    '⊆': '\\subseteq', '⊇': '\\supseteq', '⊊': '\\subsetneq', '⊋': '\\supsetneq', '⊄': '\\not\\subset',
    '⊈': '\\nsubseteq', '⊉': '\\nsupseteq', '∪': '\\cup', '∩': '\\cap', '⊎': '\\uplus', '⊓': '\\sqcap',
    '⊔': '\\sqcup', '∧': '\\wedge', '∨': '\\vee', '¬': '\\neg', '⊕': '\\oplus', '⊖': '\\ominus',
    '⊗': '\\otimes', '⊘': '\\oslash', '⊙': '\\odot', '⋉': '\\ltimes', '⋊': '\\rtimes', '≀': '\\wr',
    '∔': '\\dotplus', '⊲': '\\lhd', '⊳': '\\rhd', '⋄': '\\diamond', '◯': '\\bigcirc',
    // Big operators
    '∑': '\\sum', '∏': '\\prod', '∐': '\\coprod', '∫': '\\int', '∬': '\\iint', '∭': '\\iiint',
    '∮': '\\oint', '⋃': '\\bigcup', '⋂': '\\bigcap', '⨁': '\\bigoplus', '⨂': '\\bigotimes',
    '⨀': '\\bigodot', '⨄': '\\biguplus', '⋁': '\\bigvee', '⋀': '\\bigwedge', '⨆': '\\bigsqcup',
    // Arrows
    '→': '\\to', '←': '\\leftarrow', '↔': '\\leftrightarrow', '⇒': '\\Rightarrow', '⇐': '\\Leftarrow',
    '⇔': '\\Leftrightarrow', '⟶': '\\longrightarrow', '⟵': '\\longleftarrow', '⟷': '\\longleftrightarrow',
    '⟹': '\\Longrightarrow', '⟸': '\\Longleftarrow', '⟺': '\\iff', '↦': '\\mapsto', '⟼': '\\longmapsto',
    '↑': '\\uparrow', '↓': '\\downarrow', '↕': '\\updownarrow', '⇑': '\\Uparrow', '⇓': '\\Downarrow',
    '↗': '\\nearrow', '↘': '\\searrow', '↙': '\\swarrow', '↖': '\\nwarrow', '↪': '\\hookrightarrow',
    '↩': '\\hookleftarrow', '⇀': '\\rightharpoonup', '↼': '\\leftharpoonup', '⇌': '\\rightleftharpoons',
    // Misc symbols
    '∀': '\\forall', '∃': '\\exists', '∄': '\\nexists', '∅': '\\emptyset', '∞': '\\infty', '∂': '\\partial',
    '∇': '\\nabla', 'ℝ': '\\mathbb{R}', 'ℕ': '\\mathbb{N}', 'ℤ': '\\mathbb{Z}', 'ℚ': '\\mathbb{Q}',
    'ℂ': '\\mathbb{C}', 'ℙ': '\\mathbb{P}', 'ℍ': '\\mathbb{H}', 'ℏ': '\\hbar', 'ℓ': '\\ell',
    'ℵ': '\\aleph', 'ℶ': '\\beth', 'ℑ': '\\Im', 'ℜ': '\\Re', '℘': '\\wp', 'ℎ': 'h', 'ı': '\\imath',
    'ȷ': '\\jmath', 'ð': '\\eth', '…': '\\ldots', '⋯': '\\cdots', '⋮': '\\vdots', '⋱': '\\ddots',
    '′': "'", '″': "''", '‴': "'''", '∠': '\\angle', '∡': '\\measuredangle', '°': '^{\\circ}',
    '⟨': '\\langle', '⟩': '\\rangle', '〈': '\\langle', '〉': '\\rangle', '〈': '\\langle', '〉': '\\rangle', '⌈': '\\lceil', '⌉': '\\rceil',
    '⌊': '\\lfloor', '⌋': '\\rfloor', '‖': '\\|', '∴': '\\therefore', '∵': '\\because', '□': '\\square',
    '■': '\\blacksquare', '∎': '\\blacksquare', '△': '\\triangle', '▽': '\\triangledown', '★': '\\bigstar',
    '♯': '\\sharp', '♭': '\\flat', '♮': '\\natural', '♠': '\\spadesuit', '♥': '\\heartsuit',
    '♦': '\\diamondsuit', '♣': '\\clubsuit', '✓': '\\checkmark', '§': '\\S', '¶': '\\P',
    '−': '-', '∕': '/', '∶': ':',
    // Invisible / spacing characters
    '\u2061': '', '\u2062': '', '\u2063': '', '\u2064': '', '\u200b': '', '\u00a0': '~',
    '\u2009': '\\,', '\u2005': '\\;', '\u2004': '\\;', '\u2002': '\\enspace', '\u2003': '\\quad',
    // TeX special characters
    '{': '\\{', '}': '\\}', '#': '\\#', '%': '\\%', '&': '\\&', '$': '\\$', '_': '\\_',
    '\\': '\\backslash', '~': '\\sim',
  };

  // MathJax 用另一种字形画出的符号（data-mjx-alternate）
  const ALTERNATE = {
    '∅': '\\varnothing', '∖': '\\smallsetminus', '∝': '\\varpropto', '∣': '\\shortmid', '∤': '\\nshortmid',
    '∥': '\\shortparallel', '∦': '\\nshortparallel', '∼': '\\thicksim', '≈': '\\thickapprox', '⊊': '\\varsubsetneq',
    '⊋': '\\varsupsetneq', '⫋': '\\varsubsetneqq', '⫌': '\\varsupsetneqq', '⌢': '\\smallfrown', '⌣': '\\smallsmile',
    '△': '\\vartriangle', '▽': '\\triangledown', '≨': '\\lvertneqq', '≩': '\\gvertneqq', '≰': '\\nleqq', '≱': '\\ngeqq',
    '⪇': '\\nleqslant', '⪈': '\\ngeqslant', '⊈': '\\nsubseteqq', '⊉': '\\nsupseteqq', '‵': '\\backprime', '⊨': '\\vDash',
    '⋅': '\\centerdot', '⋠': '\\npreceq', '⋡': '\\nsucceq',
  };
  // 斜体的大写希腊字母：MathML 中单个字母默认是斜体，直立的会写明 mathvariant="normal"
  const VAR_GREEK = {
    'Γ': '\\varGamma', 'Δ': '\\varDelta', 'Θ': '\\varTheta', 'Λ': '\\varLambda', 'Ξ': '\\varXi', 'Π': '\\varPi',
    'Σ': '\\varSigma', 'Υ': '\\varUpsilon', 'Φ': '\\varPhi', 'Ψ': '\\varPsi', 'Ω': '\\varOmega',
  };

  const FUNCS = new Set([
    'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'coth',
    'log', 'ln', 'lg', 'exp', 'lim', 'limsup', 'liminf', 'max', 'min', 'sup', 'inf', 'det', 'dim', 'ker',
    'deg', 'arg', 'gcd', 'hom', 'Pr',
  ]);

  // Mathematical Alphanumeric Symbols (U+1D400 – U+1D6A3): 13 blocks of 52 letters
  const ALNUM_STYLES = ['mathbf', '', 'boldsymbol', 'mathcal', 'mathcal', 'mathfrak', 'mathbb', 'mathfrak',
    'mathsf', 'mathsf', 'mathsf', 'mathsf', 'mathtt'];

  const OVER = {
    '^': 'hat', 'ˆ': 'hat', '\u0302': 'hat', '~': 'tilde', '˜': 'tilde', '\u0303': 'tilde',
    '¯': 'bar', 'ˉ': 'bar', '\u0304': 'bar', '\u0305': 'bar', '_': 'bar', '‾': 'overline', '―': 'overline',
    '→': 'vec', '\u20d7': 'vec', '˙': 'dot', '\u0307': 'dot', '¨': 'ddot', '\u0308': 'ddot',
    '⃛': 'dddot', '⃜': 'ddddot',
    'ˇ': 'check', '\u030c': 'check', '˘': 'breve', '\u0306': 'breve', '´': 'acute', 'ˊ': 'acute', '\u0301': 'acute',
    '`': 'grave', 'ˋ': 'grave', '\u0300': 'grave', '˚': 'mathring', '\u030a': 'mathring',
    '⏞': 'overbrace', '︷': 'overbrace', '←': 'overleftarrow', '↔': 'overleftrightarrow',
  };
  const WIDE = { hat: 'widehat', tilde: 'widetilde', bar: 'overline', vec: 'overrightarrow' };
  const UNDER = {
    '_': 'underline', '¯': 'underline', '‾': 'underline', '\u0332': 'underline', '―': 'underline',
    '⏟': 'underbrace', '︸': 'underbrace', '←': 'underleftarrow', '→': 'underrightarrow',
    '↔': 'underleftrightarrow',
  };
  // MathJax 的 \xrightarrow 等：可拉伸的箭头放在 mstyle 中，上下的文字在 mpadded 中
  const XARROW = {
    '→': 'xrightarrow', '←': 'xleftarrow', '↔': 'xleftrightarrow', '⇒': 'xRightarrow', '⇐': 'xLeftarrow',
    '⇔': 'xLeftrightarrow', '↦': 'xmapsto', '↪': 'xhookrightarrow', '↩': 'xhookleftarrow', '⇀': 'xrightharpoonup',
    '↼': 'xleftharpoonup', '⇁': 'xrightharpoondown', '↽': 'xleftharpoondown', '⇌': 'xrightleftharpoons',
    '⇋': 'xleftrightharpoons', '=': 'xlongequal',
  };
  const FENCE_ENV = { '()': 'pmatrix', '[]': 'bmatrix', '{}': 'Bmatrix', '||': 'vmatrix', '‖‖': 'Vmatrix', '∥∥': 'Vmatrix', '{': 'cases' };
  const LIMIT_RE = /^\\(sum|prod|coprod|bigcup|bigcap|bigoplus|bigotimes|bigodot|biguplus|bigvee|bigwedge|bigsqcup|int|iint|iiint|oint|lim|limsup|liminf|max|min|sup|inf|det|gcd|Pr|arg)$|^\\operatorname/;
  // 默认把上下限排在正上 / 正下方的运算符（积分号除外）
  const MOVABLE = new Set([...'∑∏∐⋃⋂⨁⨂⨀⨄⋁⋀⨆⨅']);
  const INTEGRALS = new Set([...'∫∬∭∮∯∰⨌']);
  const BIG = [['big', 1.2], ['Big', 1.623], ['bigg', 2.047], ['Bigg', 2.47]];

  function charTex(ch) {
    if (Object.prototype.hasOwnProperty.call(SYM, ch)) return SYM[ch];
    if ('ℬℰℱℋℐℒℳℛℯℊℴ'.includes(ch)) return `\\mathscr{${ch.normalize('NFKC')}}`;
    const cp = ch.codePointAt(0);
    if (cp >= 0x1d400 && cp <= 0x1d6a3) {
      const style = ALNUM_STYLES[Math.floor((cp - 0x1d400) / 52)] || '';
      const base = ch.normalize('NFKC');
      return style ? `\\${style}{${base}}` : base;
    }
    if (cp >= 0x1d6a8 && cp <= 0x1d7ff) {
      const n = ch.normalize('NFKC');
      return Object.prototype.hasOwnProperty.call(SYM, n) ? SYM[n] : n;
    }
    return ch;
  }

  function join(parts) {
    let out = '';
    for (const p of parts) {
      if (!p) continue;
      if (/\\[A-Za-z]+$/.test(out) && /^[A-Za-z]/.test(p)) out += ' ';
      out += p;
    }
    return out;
  }

  const chars = (t) => join(Array.from(t).map(charTex));
  const isSingle = (s) => /^([A-Za-z0-9]|\\[A-Za-z]+)$/.test(s.trim());
  function grp(s) {
    s = s.trim();
    if (!s) return '{}';
    return isSingle(s) || /^\\math[a-z]+\{[^{}]*\}$/.test(s) ? s : `{${s}}`;
  }
  const text = (n) => (n ? n.textContent.trim() : '');
  const kids = (n) => Array.from(n.children);
  const tc = (n) => (n && n.getAttribute('data-mjx-texclass')) || '';
  // 去掉只用于排版的 mrow 外壳
  function core(n) {
    while (n && n.localName === 'mrow' && n.children.length === 1 && !tc(n)) n = n.children[0];
    return n;
  }

  function texAnnotation(n) {
    for (const a of n.children) {
      if (a.localName !== 'annotation') continue;
      const enc = (a.getAttribute('encoding') || '').toLowerCase();
      if (enc === 'application/x-tex' || enc === 'tex' || enc === 'text/x-tex' || enc === 'latex') return a.textContent.trim();
    }
    return '';
  }

  // 当前位置是否是行间公式的样式（\displaystyle）
  function displayStyle(n) {
    let child = n;
    for (let e = n.parentElement; e; child = e, e = e.parentElement) {
      switch (e.localName.replace(/^.*:/, '')) {
        case 'mstyle': if (e.hasAttribute('displaystyle')) return e.getAttribute('displaystyle') === 'true'; break;
        case 'mtable': return e.getAttribute('displaystyle') === 'true';
        case 'mfrac': return false;
        case 'msub': case 'msup': case 'msubsup': case 'munder': case 'mover': case 'munderover': case 'mmultiscripts': case 'mroot':
          if (child !== e.firstElementChild) return false;
          break;
        case 'math': return e.getAttribute('display') === 'block';
        default: break;
      }
    }
    return false;
  }

  function variant(s, v, single, mv) {
    if (/^\\math[a-z]+\{/.test(s)) return s;
    switch (mv) {
      case '-tex-calligraphic': case '-tex-oldstyle': return `\\mathcal{${s}}`;
      case '-tex-bold-calligraphic': case '-tex-bold-oldstyle': return `\\boldsymbol{\\mathcal{${s}}}`;
      case '-tex-mathit': return `\\mathit{${s}}`;
      default: break;
    }
    switch (v) {
      case 'bold': return `\\mathbf{${s}}`;
      case 'bold-italic': return `\\boldsymbol{${s}}`;
      case 'double-struck': return `\\mathbb{${s}}`;
      case 'script': return `\\mathscr{${s}}`;
      case 'bold-script': return `\\boldsymbol{\\mathscr{${s}}}`;
      case 'fraktur': return `\\mathfrak{${s}}`;
      case 'bold-fraktur': return `\\boldsymbol{\\mathfrak{${s}}}`;
      case 'sans-serif': case 'sans-serif-italic': return `\\mathsf{${s}}`;
      case 'bold-sans-serif': case 'sans-serif-bold-italic': return `\\boldsymbol{\\mathsf{${s}}}`;
      case 'monospace': return `\\mathtt{${s}}`;
      case 'italic': return single ? s : `\\mathit{${s}}`;
      case 'normal': return single && /^[A-Za-z]$/.test(s) ? `\\mathrm{${s}}` : s;
      default: return s;
    }
  }

  function mi(n) {
    const t = n.textContent.trim();
    if (!t) return '';
    const v = n.getAttribute('mathvariant');
    const mv = n.getAttribute('data-mjx-variant');
    if (n.getAttribute('data-mjx-alternate') === '1' && ALTERNATE[t]) return ALTERNATE[t];
    if (Array.from(t).length === 1) {
      if (t === '⊥') return '\\bot';
      if (VAR_GREEK[t] && (!v || v === 'italic') && !mv) return VAR_GREEK[t];
      return variant(chars(t), v, true, mv);
    }
    if (FUNCS.has(t) && n.getAttribute('data-mjx-auto-op') !== 'false') return '\\' + t;
    const body = chars(t);
    if (mv || (v && v !== 'normal')) return variant(body, v, false, mv);
    // 多个字母：\operatorname{lcm}；MathJax 用 data-mjx-auto-op="false" 标出 \mathrm{lcm}
    if (tc(n) === 'OP' || (!v && n.getAttribute('data-mjx-auto-op') !== 'false')) return `\\operatorname{${body}}`;
    return `\\mathrm{${body}}`;
  }

  function mn(n) {
    const t = n.textContent.trim();
    const v = n.getAttribute('mathvariant');
    const mv = n.getAttribute('data-mjx-variant');
    const body = chars(t);
    return mv || (v && v !== 'normal') ? variant(body, v, false, mv) : body;
  }

  const opName = (t) => t.replace(/[\s\u2006\u2009\u200a]+/g, '');

  function mo(n) {
    const t = n.textContent.trim();
    if (!t) return '';
    const cls = tc(n);
    const name = opName(t);
    if (/^[A-Za-z]{2,}$/.test(name)) {
      if (name === 'mod') return '\\bmod';
      return FUNCS.has(name) ? '\\' + name : `\\operatorname{${name}}`;
    }
    if (n.getAttribute('data-mjx-alternate') === '1' && ALTERNATE[t]) return ALTERNATE[t];
    if (t === ':' && cls === 'PUNCT') return '\\colon';
    if ((t === '|' || t === '∣') && (cls === 'OPEN' || cls === 'CLOSE')) return cls === 'OPEN' ? '\\lvert' : '\\rvert';
    if (t === '‖' || t === '∥') {
      if (cls === 'OPEN' || cls === 'CLOSE') return cls === 'OPEN' ? '\\lVert' : '\\rVert';
      if (cls && cls !== 'REL') return '\\|';
    }
    return chars(t);
  }

  const TEXT_FONT = {
    bold: ['textbf'], italic: ['textit'], 'bold-italic': ['textbf', 'textit'], monospace: ['texttt'],
    'sans-serif': ['textsf'], 'bold-sans-serif': ['textbf', 'textsf'], 'sans-serif-italic': ['textsf', 'textit'],
  };
  function mtext(t, v) {
    if (!t.trim()) return t.length ? '\\ ' : '';
    const esc = t.replace(/\u00a0/g, ' ').replace(/[\\{}#$%&_^~]/g, (c) =>
      ({ '\\': '\\textbackslash{}', '^': '\\^{}', '~': '\\~{}' }[c] || '\\' + c));
    const font = TEXT_FONT[v];
    return font ? font.reduceRight((s, f) => `\\${f}{${s}}`, esc) : `\\text{${esc}}`;
  }

  const NAMED_SPACE = {
    veryverythinmathspace: 1 / 18, verythinmathspace: 2 / 18, thinmathspace: 3 / 18, mediummathspace: 4 / 18,
    thickmathspace: 5 / 18, verythickmathspace: 6 / 18, veryverythickmathspace: 7 / 18,
  };
  function spaceWidth(w) {
    w = (w || '').trim();
    if (NAMED_SPACE[w] != null) return NAMED_SPACE[w];
    const m = w.match(/^(-?[\d.]+)\s*(em|ex|px|pt|mu)?$/);
    if (!m) return 0;
    const v = parseFloat(m[1]);
    return { ex: v * 0.43, px: v / 16, pt: v / 10, mu: v / 18 }[m[2]] ?? v;
  }
  const SPACES = [[2, '\\qquad'], [1, '\\quad'], [0.5, '\\enspace'], [5 / 18, '\\;'], [4 / 18, '\\:'], [3 / 18, '\\,'],
    [-3 / 18, '\\!'], [-4 / 18, '\\negmedspace'], [-5 / 18, '\\negthickspace']];

  function mspace(n) {
    if (n.getAttribute('linebreak') === 'newline') return ' \\\\ ';
    const em = spaceWidth(n.getAttribute('width'));
    if (Math.abs(em) < 0.02) return '';
    for (const [w, cmd] of SPACES) if (Math.abs(em - w) < 0.015) return cmd;
    return `\\hspace{${+em.toFixed(3)}em}`;
  }

  // 空白（mspace，或只包含 mspace 的 mstyle）的宽度；不是空白时返回 null
  function spaceOf(n) {
    if (!n) return null;
    if (n.localName === 'mspace' && n.getAttribute('linebreak') !== 'newline') return spaceWidth(n.getAttribute('width'));
    if (n.localName === 'mstyle' && n.children.length && kids(n).every((c) => c.localName === 'mspace')) {
      return kids(n).reduce((s, c) => s + spaceWidth(c.getAttribute('width')), 0);
    }
    return null;
  }

  const isMo = (n, t) => n && n.localName === 'mo' && text(n) === t;
  const near = (a, b, tol = 0.05) => a != null && Math.abs(a - b) < tol;

  // MathJax 由宏展开得到的结构：\pmod、\mod、\implies 等
  function macroAt(k, i) {
    const n = k[i];
    const w = spaceOf(n);
    // \pmod{p}：空白、(、mod、6mu 空白 … )
    if (w != null && w > 0.4 && isMo(k[i + 1], '(') && k[i + 2] && k[i + 2].localName === 'mi' && text(k[i + 2]) === 'mod' &&
      near(spaceOf(k[i + 3]), 1 / 3)) {
      let depth = 0;
      for (let j = i + 4; j < k.length; j++) {
        if (isMo(k[j], '(')) depth++;
        else if (isMo(k[j], ')')) {
          if (depth-- === 0) return { tex: `\\pmod{${seq(k.slice(i + 4, j))}}`, end: j };
        }
      }
    }
    // \mod：12mu（行间公式中 18mu）空白、mod、6mu 空白
    if (w != null && w > 0.6 && k[i + 1] && k[i + 1].localName === 'mi' && text(k[i + 1]) === 'mod') {
      let j = i + 2;
      let s = 0;
      while (spaceOf(k[j]) != null) s += spaceOf(k[j++]);
      if (near(s, 1 / 3)) return { tex: '\\mod ', end: j - 1 };
    }
    // \implies、\iff、\impliedby：两侧各一个 \;
    const arrow = { '⟹': '\\implies', '⟺': '\\iff', '⟸': '\\impliedby' };
    if (near(w, 5 / 18, 0.02) && k[i + 1] && k[i + 1].localName === 'mo' && arrow[text(k[i + 1])] && near(spaceOf(k[i + 2]), 5 / 18, 0.02)) {
      return { tex: arrow[text(k[i + 1])], end: i + 2 };
    }
    // \middle|：MathJax 写成 空的 CLOSE 原子、定界符、空的 OPEN 原子
    if (n.localName === 'mrow' && tc(n) === 'CLOSE' && !n.children.length && k[i + 1] && k[i + 1].localName === 'mo' &&
      k[i + 2] && tc(k[i + 2]) === 'OPEN' && !k[i + 2].children.length) {
      return { tex: '\\middle' + delimTex(text(k[i + 1])), end: i + 2 };
    }
    return null;
  }

  function seq(k) {
    const parts = [];
    for (let i = 0; i < k.length; i++) {
      const m = macroAt(k, i);
      const p = m ? m.tex : conv(k[i]);
      if (m) i = m.end;
      // 不加括号的上下标后面紧跟字母时空一格，便于阅读：\sum_{i=1}^n a_i，而不是 ^na_i
      if (parts.length && /[_^][A-Za-z0-9]$/.test(parts[parts.length - 1]) && /^[A-Za-z0-9]/.test(p)) parts.push(' ');
      parts.push(p);
    }
    return join(parts);
  }

  // 可以把上下限放在正上 / 正下方的运算符：∑、\lim、\max 等
  function opOf(n) {
    const c = core(n);
    if (!c) return null;
    if (c.localName === 'mo') return c;
    if (c.localName === 'mrow' && c.children.length === 1 && c.children[0].localName === 'mo') return c.children[0];
    return null;
  }
  const isMovable = (op) => !!op && (MOVABLE.has(text(op)) || /^[A-Za-z]{2,}$/.test(opName(text(op))));

  // 上下限排在正上 / 正下方：行内公式中需要 \limits（积分号总是需要）
  function stackedLimits(base) {
    // \operatorname*{argmin}：MathJax 在行内公式中会把它的上下限放在右侧（msub），排在下方说明用了 \limits 或 \underset
    const c = core(base);
    if (c && c.localName === 'mi' && /^[A-Za-z]{2,}$/.test(text(c)) && !FUNCS.has(text(c))) return displayStyle(base) ? '' : '\\limits';
    const op = opOf(base);
    if (!op) return '';
    if (INTEGRALS.has(text(op))) return '\\limits';
    if (isMovable(op) && !displayStyle(base)) {
      const ml = op.getAttribute('movablelimits');
      // MathJax 给 \lim、\max 等写明 movablelimits="true"，用了 \limits（或 \underset）时不写
      if (ml === 'false' || (ml == null && tc(op) && /^[A-Za-z]{2,}$/.test(opName(text(op))))) return '\\limits';
    }
    return '';
  }

  // \substack：上下标中只有一列的表格
  function scriptTex(n) {
    const c = core(n);
    const t = c && (c.localName === 'mtable' ? c : c.localName === 'mrow' && c.children.length === 1 && c.children[0].localName === 'mtable' ? c.children[0] : null);
    if (t) {
      const rows = kids(t).filter((r) => r.localName === 'mtr');
      if (rows.length && rows.every((r) => r.children.length === 1)) return `\\substack{${rows.map((r) => conv(r.children[0])).join(' \\\\ ')}}`;
    }
    return conv(n);
  }

  function script(b, sb, sp) {
    const bt = conv(b);
    const st = sb ? scriptTex(sb) : '';
    const pt = sp ? scriptTex(sp) : '';
    // 括线和运算符名称本身就是一个原子；加上花括号会变成普通符号，改变间距
    const brace = /^\\(overbrace|underbrace)/.test(bt) || /^\\operatorname\*?\{[^{}]*\}$/.test(bt);
    let out = brace ? bt : grp(bt);
    // \nolimits：行间公式中，本应排在正上 / 正下方的上下限排在了右侧
    if (displayStyle(b) && isMovable(opOf(b))) out += '\\nolimits';
    if (st) out += '_' + grp(st);
    if (pt) out += /^'+$/.test(pt) ? pt : '^' + grp(pt);
    return out;
  }

  function isZeroLine(f) {
    const lt = f.getAttribute('linethickness');
    return lt != null && /^0(\.0*)?([a-z%]*)$/i.test(lt.trim());
  }

  function mfrac(n, k) {
    const a = conv(k[0]);
    const b = conv(k[1]);
    if (isZeroLine(n)) return `\\genfrac{}{}{0pt}{}{${a}}{${b}}`;
    return `\\frac{${a}}{${b}}`;
  }

  // \binom：两侧是括号（可能写成指定大小的定界符），中间是没有分数线的分数
  function binomOf(n) {
    const c = core(n);
    if (!c || c.localName !== 'mrow') return null;
    const k = kids(c);
    if (k.length !== 3) return null;
    const o = opOf(k[0]);
    const l = opOf(k[2]);
    if (!o || !l || text(o) !== '(' || text(l) !== ')' || k[1].localName !== 'mfrac' || !isZeroLine(k[1])) return null;
    return [conv(k[1].children[0]), conv(k[1].children[1])];
  }

  function accentChild(c, table) {
    if (!c || c.localName !== 'mo') return undefined;
    return table[text(c)];
  }

  function accentTex(acc, c, b) {
    const st = c.getAttribute('stretchy');
    if (WIDE[acc] && (st === 'true' || (st !== 'false' && !isSingle(b)))) acc = WIDE[acc];
    return `\\${acc}{${b}}`;
  }

  function xarrow(base, under, over) {
    if (!base || base.localName !== 'mstyle' || base.children.length !== 1 || base.children[0].localName !== 'mo') return '';
    const cmd = XARROW[text(base.children[0])];
    if (!cmd) return '';
    const label = (n) => (n ? seq(n.localName === 'mpadded' ? kids(n) : [n]) : '');
    const a = label(over);
    const b = label(under);
    return `\\${cmd}${b ? `[${b}]` : ''}{${a}}`;
  }

  // \operatorname*{argmax}：多个字母的名称带上下限
  function limitsBase(base, b) {
    const c = core(base);
    if (c && c.localName === 'mi' && /^\\operatorname\{/.test(b)) return b.replace(/^\\operatorname\{/, '\\operatorname*{');
    return b;
  }

  function mover(k) {
    const x = xarrow(k[0], null, k[1]);
    if (x) return x;
    const b = conv(k[0]);
    const acc = accentChild(k[1], OVER);
    if (acc) return accentTex(acc, k[1], b);
    const o = scriptTex(k[1]);
    if (isLimitsBase(k[0], b) || /^\\(overbrace|underbrace)/.test(b)) return limitsBase(k[0], b) + stackedLimits(k[0]) + '^' + grp(o);
    return `\\overset{${o}}{${b}}`;
  }

  function munder(k) {
    const x = xarrow(k[0], k[1], null);
    if (x) return x;
    const b = conv(k[0]);
    const acc = accentChild(k[1], UNDER);
    if (acc) return `\\${acc}{${b}}`;
    const u = scriptTex(k[1]);
    if (isLimitsBase(k[0], b) || /^\\(overbrace|underbrace)/.test(b)) return limitsBase(k[0], b) + stackedLimits(k[0]) + '_' + grp(u);
    return `\\underset{${u}}{${b}}`;
  }

  function munderover(k) {
    const x = xarrow(k[0], k[1], k[2]);
    if (x) return x;
    const b = conv(k[0]);
    const u = scriptTex(k[1]);
    const o = scriptTex(k[2]);
    if (isLimitsBase(k[0], b) || !/[^\s]/.test(b) || (k[0].localName === 'mo' && Array.from(text(k[0])).length === 1)) {
      return `${limitsBase(k[0], b)}${stackedLimits(k[0])}_${grp(u)}^${grp(o)}`;
    }
    return `\\overset{${o}}{\\underset{${u}}{${b}}}`;
  }

  function isLimitsBase(node, tex) {
    if (LIMIT_RE.test(tex.trim())) return true;
    if (!node) return false;
    if (node.localName === 'mo' && (node.getAttribute('movablelimits') === 'true' || node.getAttribute('largeop') === 'true')) return true;
    if (node.localName === 'mrow' && node.children.length === 1) return isLimitsBase(node.children[0], tex);
    return false;
  }

  const ALIGN = { left: 'l', center: 'c', right: 'r' };

  // 公式编号：“(1)” 写成 \tag{1}，其他形式写成 \tag*{…}
  function tagOf(cell) {
    const t = cell ? cell.textContent.trim() : '';
    if (!t) return '';
    const m = t.match(/^\((.*)\)$/);
    return m ? `\\tag{${m[1]}}` : `\\tag*{${t}}`;
  }

  function mtable(n, env) {
    const rows = kids(n).filter((r) => r.localName === 'mtr' || r.localName === 'mlabeledtr');
    const tags = [];
    const body = rows.map((r) => {
      let cells = kids(r).filter((c) => c.localName === 'mtd');
      if (r.localName === 'mlabeledtr') {
        tags.push(tagOf(cells[0]));
        cells = cells.slice(1);
      } else tags.push('');
      return cells.map(conv).join(' & ');
    });
    const tagged = body.map((row, i) => (tags[i] ? `${row} ${tags[i]}` : row));
    const ca = (n.getAttribute('columnalign') || '').trim().split(/\s+/).filter(Boolean);
    const cols = Math.max(0, ...rows.map((r) => kids(r).filter((c) => c.localName === 'mtd').length - (r.localName === 'mlabeledtr' ? 1 : 0)));
    const lines = (n.getAttribute('columnlines') || '').trim().split(/\s+/).filter(Boolean);
    const rowLines = (n.getAttribute('rowlines') || '').trim().split(/\s+/).filter(Boolean);
    const frame = (n.getAttribute('frame') || 'none') !== 'none';
    if (!env) {
      if (tags.some(Boolean)) {
        // 带编号的行间公式：MathJax 把它放在只有一行的表格中
        if (rows.length === 1 && cols <= 1 && n.parentElement && /^(math|mrow|semantics)$/.test(n.parentElement.localName)) return tagged[0];
        env = 'align';
      } else if (n.getAttribute('data-mjx-smallmatrix') === 'true') env = 'smallmatrix';
      else if (/^right\s+left/.test(ca.join(' '))) env = 'aligned';
      else if (lines.some((l) => l !== 'none') || rowLines.some((l) => l !== 'none') || frame || ca.some((a) => a !== 'center')) env = 'array';
      else if (n.getAttribute('displaystyle') === 'true' && cols === 1) env = 'gathered';
      else env = 'matrix';
    }
    if (env === 'array') {
      let spec = '';
      for (let j = 0; j < Math.max(cols, 1); j++) {
        spec += ALIGN[ca[Math.min(j, ca.length - 1)]] || 'c';
        const l = lines[Math.min(j, lines.length - 1)];
        if (j < cols - 1 && l && l !== 'none') spec += l === 'dashed' ? ':' : '|';
      }
      if (frame) spec = `|${spec}|`;
      let out = '';
      tagged.forEach((row, i) => {
        out += row;
        if (i < tagged.length - 1) {
          const l = rowLines[Math.min(i, rowLines.length - 1)];
          out += l && l !== 'none' ? (l === 'dashed' ? ' \\\\ \\hdashline ' : ' \\\\ \\hline ') : ' \\\\ ';
        }
      });
      if (frame) out = `\\hline ${out} \\\\ \\hline`;
      return `\\begin{array}{${spec}} ${out} \\end{array}`;
    }
    return `\\begin{${env}} ${tagged.join(' \\\\ ')} \\end{${env}}`;
  }

  function fenceTex(c) {
    if (!c) return '.';
    return delimTex(c);
  }
  // 可用作 \left、\big 的定界符
  function delimTex(c) {
    if (c === '∥' || c === '‖') return '\\|';
    if (c === '∣') return '|';
    return charTex(c);
  }

  function isFence(el, cls) {
    if (!el || el.localName !== 'mo') return false;
    const t = el.getAttribute('data-mjx-texclass');
    if (t) return t === cls;
    return el.getAttribute('fence') === 'true' && el.getAttribute('stretchy') !== 'false';
  }

  // \big( \Bigl[ \biggr\} 等：MathJax 把指定大小的定界符写成 minsize / maxsize
  function bigSize(m) {
    const em = spaceWidth(m.getAttribute('minsize'));
    if (!em || m.getAttribute('maxsize') !== m.getAttribute('minsize')) return '';
    const hit = BIG.find(([, s]) => Math.abs(em - s) < 0.03);
    return hit ? hit[0] : '';
  }

  // TeX 中一个原子的类型（用于判断 {=}、\mathrel{…} 是否改变了间距）
  const REL_CHARS = /^[=<>≤≥≠≡∼≈≃≅∝≪≫≺≻⪯⪰⊂⊃⊆⊇⊊⊋∈∉∋∣∤∥∦⊢⊣⊨→←↔⇒⇐⇔⟶⟵⟷⟹⟸⟺↦⟼↑↓⇑⇓↪↩⇀↼⇌≔≐≜:≍⊥⩽⩾≦≧]$/;
  const BIN_CHARS = /^[+−\-±∓×÷⋅·∗∘∙⋆†‡∖∪∩⊎⊓⊔∧∨⊕⊖⊗⊘⊙⋉⋊≀∔⋄◃▹⊲⊳]$/;
  function atomClass(n) {
    const t = tc(n);
    if (t) return t;
    if (n.localName !== 'mo') return 'ORD';
    const s = text(n);
    if (s === ',' || s === ';') return 'PUNCT';
    if (REL_CHARS.test(s)) return 'REL';
    if (BIN_CHARS.test(s)) return 'BIN';
    if (/^[([{⟨⌈⌊]$/.test(s)) return 'OPEN';
    if (/^[)\]}⟩⌉⌋!]$/.test(s)) return 'CLOSE';
    if (MOVABLE.has(s) || INTEGRALS.has(s) || /^[A-Za-z]{2,}$/.test(opName(s))) return 'OP';
    return 'ORD';
  }

  // MathJax 的 TeXAtom（带 data-mjx-texclass 的 mrow）
  function texAtom(k, cls) {
    if (k.length === 1 && k[0].localName === 'mo') {
      const size = bigSize(k[0]);
      if (size) return `\\${size}${{ OPEN: 'l', CLOSE: 'r', REL: 'm' }[cls] || ''}${delimTex(text(k[0]))}`;
    }
    const inner = seq(k);
    if (!inner) return '';
    const single = k.length === 1 ? k[0] : null;
    if (single && atomClass(single) === cls) return inner;
    switch (cls) {
      case 'ORD':
        return single && single.localName === 'mo' ? `{${inner}}` : inner;
      case 'OP':
        // 括线（\overbrace）、\mathop{\rm lcm}
        if (single && /^m(over|under|underover)$/.test(single.localName)) return inner;
        if (single && single.localName === 'mi' && /^\\(mathrm|operatorname)\{/.test(inner)) return inner.replace(/^\\mathrm\{/, '\\operatorname{');
        return `\\mathop{${inner}}`;
      case 'REL': {
        // mathtools 的 \coloneqq、\eqqcolon：冒号放在 mpadded 中略微上移
        const colon = (x) => x && x.localName === 'mpadded' && x.children.length === 1 && isMo(x.children[0], ':');
        if (k.length === 2 && colon(k[0]) && isMo(k[1], '=')) return '\\coloneqq';
        if (k.length === 2 && isMo(k[0], '=') && colon(k[1])) return '\\eqqcolon';
        // \stackrel{a}{b} = \mathrel{\mathop{b}\limits^{a}}
        if (single && single.localName === 'mover' && tc(single.children[0]) === 'OP') {
          return `\\stackrel{${conv(single.children[1])}}{${seq(kids(single.children[0]))}}`;
        }
        return `\\mathrel{${inner}}`;
      }
      case 'BIN': return `\\mathbin{${inner}}`;
      case 'OPEN': return `\\mathopen{${inner}}`;
      case 'CLOSE': return `\\mathclose{${inner}}`;
      case 'PUNCT': return `\\mathpunct{${inner}}`;
      case 'INNER': return `\\mathinner{${inner}}`;
      default: return inner;
    }
  }

  function mrow(n, k) {
    if (k.length >= 2) {
      const f = k[0];
      const l = k[k.length - 1];
      const open = isFence(f, 'OPEN');
      const close = isFence(l, 'CLOSE');
      if (open && close) {
        const o = text(f);
        const c = text(l);
        const inner = k.slice(1, -1);
        if (inner.length === 1) {
          const x = inner[0];
          const plain = x.localName === 'mtable' && !x.hasAttribute('columnalign') && !x.hasAttribute('columnlines') &&
            !x.hasAttribute('rowlines') && !x.hasAttribute('data-mjx-smallmatrix');
          if (x.localName === 'mtable' && o === '{' && !c) {
            // cases：各列左对齐（排版结果中无法判断对齐方式时，按最常见的两列处理）
            const ca = x.getAttribute('columnalign') || '';
            const cols = Math.max(0, ...kids(x).map((r) => r.children.length));
            if (/^left/.test(ca) || (!ca && plain && cols === 2)) return mtable(x, 'cases');
          } else if (plain && FENCE_ENV[o + c]) return mtable(x, FENCE_ENV[o + c]);
          if (x.localName === 'mfrac' && o === '(' && c === ')' && isZeroLine(x)) {
            return `\\binom{${conv(x.children[0])}}{${conv(x.children[1])}}`;
          }
        }
        return join(['\\left' + fenceTex(o), seq(inner), '\\right' + fenceTex(c)]);
      }
      if (open && k.length === 2 && k[1].localName === 'mtable' && text(f) === '{') return mtable(k[1], 'cases');
    }
    const bin = binomOf(n);
    if (bin) return `\\binom{${bin[0]}}{${bin[1]}}`;
    const cls = tc(n);
    if (cls) return texAtom(k, cls);
    return seq(k);
  }

  function mfenced(n, k) {
    const o = n.getAttribute('open') ?? '(';
    const c = n.getAttribute('close') ?? ')';
    const seps = (n.getAttribute('separators') ?? ',').replace(/\s+/g, '');
    if (k.length === 1 && k[0].localName === 'mtable' && FENCE_ENV[o + c]) return mtable(k[0], FENCE_ENV[o + c]);
    const parts = [];
    k.forEach((ch, i) => {
      if (i > 0 && seps) parts.push(charTex(seps[Math.min(i - 1, seps.length - 1)]));
      parts.push(conv(ch));
    });
    return join(['\\left' + fenceTex(o), ...parts, '\\right' + fenceTex(c)]);
  }

  const SIZES = [['tiny', 0.5], ['Tiny', 0.6], ['scriptsize', 0.7], ['small', 0.85], ['normalsize', 1], ['large', 1.2],
    ['Large', 1.44], ['LARGE', 1.728], ['huge', 2.074], ['Huge', 2.488]];

  function mstyle(n, k) {
    const ds = n.getAttribute('displaystyle');
    const sl = n.getAttribute('scriptlevel');
    let inner = null;
    // \dfrac、\tfrac、\dbinom、\tbinom
    if (ds != null && k.length === 1) {
      const p = ds === 'true' ? 'd' : 't';
      const x = core(k[0]);
      const bin = binomOf(k[0]);
      if (bin) inner = `\\${p}binom{${bin[0]}}{${bin[1]}}`;
      else if (x && x.localName === 'mfrac' && !isZeroLine(x)) inner = `\\${p}frac{${conv(x.children[0])}}{${conv(x.children[1])}}`;
    }
    if (inner == null) {
      inner = seq(k);
      const outer = displayStyle(n);
      let cmd = '';
      if (sl === '2') cmd = '\\scriptscriptstyle';
      else if (sl === '1' && ds !== 'true') cmd = '\\scriptstyle';
      else if (ds === 'true' && !outer) cmd = '\\displaystyle';
      else if (ds === 'false' && outer) cmd = '\\textstyle';
      if (cmd && inner) inner = n.parentElement && n.parentElement.localName === 'math' && n.parentElement.children.length === 1
        ? `${cmd} ${inner}` : `{${cmd} ${inner}}`;
    }
    const size = spaceWidth(n.getAttribute('mathsize'));
    if (size) {
      const hit = SIZES.find(([, s]) => Math.abs(size - s) < 0.02);
      if (hit && hit[0] !== 'normalsize') inner = `{\\${hit[0]} ${inner}}`;
    }
    const color = n.getAttribute('mathcolor');
    if (color && inner) inner = `\\textcolor{${color}}{${inner}}`;
    return inner;
  }

  function menclose(n, k) {
    const no = (n.getAttribute('notation') || 'longdiv').split(/\s+/);
    // \boxed 的内容本身就是 \displaystyle
    let body = k;
    const only = body.length === 1 ? core(body[0]) : null;
    if (only && only.localName === 'mstyle' && only.getAttribute('displaystyle') === 'true') body = kids(only);
    const inner = seq(body);
    if (no.includes('box') || no.includes('roundedbox')) {
      if (k.length === 1 && k[0].localName === 'mtext') return `\\fbox{${k[0].textContent}}`;
      return `\\boxed{${inner}}`;
    }
    const up = no.includes('updiagonalstrike');
    const down = no.includes('downdiagonalstrike');
    if (up && down) return `\\xcancel{${inner}}`;
    if (down) return `\\bcancel{${inner}}`;
    if (up || no.some((x) => /strike$/.test(x))) return `\\cancel{${inner}}`;
    if (no.includes('top')) return `\\overline{${inner}}`;
    if (no.includes('bottom')) return `\\underline{${inner}}`;
    return inner;
  }

  function mmulti(k) {
    const base = conv(k[0]);
    const pre = [];
    const post = [];
    let inPre = false;
    for (let i = 1; i < k.length;) {
      if (k[i].localName === 'mprescripts') { inPre = true; i++; continue; }
      (inPre ? pre : post).push([k[i], k[i + 1]]);
      i += 2;
    }
    const fmt = (pairs) => pairs.map(([a, b]) => {
      const A = a && a.localName !== 'none' ? conv(a) : '';
      const B = b && b.localName !== 'none' ? conv(b) : '';
      return (A ? '_' + grp(A) : '') + (B ? '^' + grp(B) : '');
    }).join('');
    return (pre.length ? '{}' + fmt(pre) : '') + grp(base) + fmt(post);
  }

  function conv(n) {
    if (!n || n.nodeType !== 1) return '';
    const tag = n.localName.replace(/^.*:/, '');
    const k = kids(n);
    switch (tag) {
      case 'math': case 'mpadded': case 'merror': case 'mtd':
        return seq(k);
      case 'mstyle': return mstyle(n, k);
      case 'mrow': return mrow(n, k);
      case 'semantics': return texAnnotation(n) || (k.length ? conv(k[0]) : '');
      case 'annotation': case 'annotation-xml': case 'none': case 'mprescripts': return '';
      case 'maction': return k.length ? conv(k[0]) : '';
      case 'mphantom': return `\\phantom{${seq(k)}}`;
      case 'mi': return mi(n);
      case 'mn': return mn(n);
      case 'mo': return mo(n);
      case 'mtext':
        // MathJax 把未定义的命令按原样用红字显示：恢复为原来的命令
        if (/^\\[A-Za-z]+\*?$/.test(n.textContent) && /^(red|#f00|#ff0000)$/i.test(n.getAttribute('mathcolor') || '')) return n.textContent;
        return mtext(n.textContent, n.getAttribute('mathvariant'));
      case 'ms': return mtext('"' + n.textContent + '"');
      case 'mspace': return mspace(n);
      case 'msup': return script(k[0], null, k[1]);
      case 'msub': return script(k[0], k[1], null);
      case 'msubsup': return script(k[0], k[1], k[2]);
      case 'mfrac': return mfrac(n, k);
      case 'msqrt': return `\\sqrt{${seq(k)}}`;
      case 'mroot': return `\\sqrt[${conv(k[1])}]{${conv(k[0])}}`;
      case 'mover': return mover(k);
      case 'munder': return munder(k);
      case 'munderover': return munderover(k);
      case 'mtable': return mtable(n, null);
      case 'mtr': case 'mlabeledtr': return k.map(conv).join(' & ');
      case 'mfenced': return mfenced(n, k);
      case 'menclose': return menclose(n, k);
      case 'mmultiscripts': return mmulti(k);
      default: return seq(k);
    }
  }

  // 供 PDF 公式重建复用
  CCM.charTex = charTex;
  CCM.texSymbols = SYM;
  CCM.texJoin = join;
  CCM.texGroup = grp;
  CCM.texFuncs = FUNCS;

  CCM.mathmlToLatex = (math) => {
    try {
      return conv(math).replace(/\s+/g, ' ').trim();
    } catch (e) {
      console.warn('[marktex-copy] MathML → LaTeX 失败', e);
      return '';
    }
  };
})();
