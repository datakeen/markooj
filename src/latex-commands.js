// Markooj — the LaTeX commands that completion offers inside math (PLAN-v6 item 83) and that "Draw a symbol" can
// recognize (item 84). Each: [command, template (what is inserted; {} are places to type, Tab moves to the next),
// group, unicode (for drawing recognition; '' when it is not one symbol)]. Compiled for Markooj from the LaTeX and
// KaTeX command names (facts, no copied list).
(function () {
  'use strict';
  const G = (names, group, uni) => names.split(' ').map((n, i) => ['\\' + n, '\\' + n, group, (uni || '').split(' ')[i] || '']);
  const LIST = [
    ...G('alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi varpi rho varrho sigma varsigma tau upsilon phi varphi chi psi omega', 'Greek', 'α β γ δ ϵ ε ζ η θ ϑ ι κ λ μ ν ξ π ϖ ρ ϱ σ ς τ υ ϕ φ χ ψ ω'),
    ...G('Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega', 'Greek', 'Γ Δ Θ Λ Ξ Π Σ Υ Φ Ψ Ω'),
    ['\\frac', '\\frac{}{}', 'Structure', ''], ['\\dfrac', '\\dfrac{}{}', 'Structure', ''], ['\\sqrt', '\\sqrt{}', 'Structure', '√'], ['\\sqrt[n]', '\\sqrt[]{}', 'Structure', '∛'],
    ['\\binom', '\\binom{}{}', 'Structure', ''], ['\\left(', '\\left( \\right)', 'Structure', ''], ['\\left[', '\\left[ \\right]', 'Structure', ''], ['\\left\\{', '\\left\\{ \\right\\}', 'Structure', ''], ['\\left|', '\\left| \\right|', 'Structure', ''],
    ['\\sum', '\\sum_{}^{}', 'Big operator', '∑'], ['\\prod', '\\prod_{}^{}', 'Big operator', '∏'], ['\\int', '\\int_{}^{} \\,\\mathrm{d}', 'Big operator', '∫'], ['\\iint', '\\iint', 'Big operator', '∬'], ['\\oint', '\\oint', 'Big operator', '∮'],
    ['\\lim', '\\lim_{ \\to }', 'Big operator', ''], ['\\partial', '\\partial', 'Calculus', '∂'], ['\\nabla', '\\nabla', 'Calculus', '∇'], ['\\infty', '\\infty', 'Calculus', '∞'],
    ['\\dv', '\\frac{\\mathrm{d}}{\\mathrm{d}}', 'Calculus', ''], ['\\pdv', '\\frac{\\partial }{\\partial }', 'Calculus', ''],
    ...G('le ge ne approx equiv sim simeq cong propto ll gg in notin ni subset supset subseteq supseteq cup cap pm mp times div cdot circ ast star perp parallel angle degree', 'Relation', '≤ ≥ ≠ ≈ ≡ ∼ ≃ ≅ ∝ ≪ ≫ ∈ ∉ ∋ ⊂ ⊃ ⊆ ⊇ ∪ ∩ ± ∓ × ÷ · ∘ ∗ ⋆ ⊥ ∥ ∠ °'),
    ...G('to rightarrow leftarrow leftrightarrow Rightarrow Leftarrow Leftrightarrow mapsto uparrow downarrow longrightarrow', 'Arrow', '→ → ← ↔ ⇒ ⇐ ⇔ ↦ ↑ ↓ ⟶'),
    ...G('forall exists neg land lor emptyset hbar ell Re Im aleph prime dagger', 'Logic and more', '∀ ∃ ¬ ∧ ∨ ∅ ℏ ℓ ℜ ℑ ℵ ′ †'),
    ...G('cdots ldots vdots ddots', 'Dots', '⋯ … ⋮ ⋱'),
    ...['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'ln', 'log', 'exp', 'max', 'min', 'det', 'sup', 'inf', 'arg'].map(n => ['\\' + n, '\\' + n, 'Function', '']),
    ...['hat', 'bar', 'vec', 'dot', 'ddot', 'tilde', 'overline', 'underline', 'widehat', 'overrightarrow'].map(n => ['\\' + n, '\\' + n + '{}', 'Accent', '']),
    ...['mathrm', 'text', 'mathbf', 'mathit', 'mathbb', 'mathcal', 'boldsymbol', 'operatorname'].map(n => ['\\' + n, '\\' + n + '{}', 'Font', '']),
    ['\\begin{matrix}', '\\begin{matrix}  &  \\\\  &  \\end{matrix}', 'Environment', ''], ['\\begin{pmatrix}', '\\begin{pmatrix}  &  \\\\  &  \\end{pmatrix}', 'Environment', ''],
    ['\\begin{bmatrix}', '\\begin{bmatrix}  &  \\\\  &  \\end{bmatrix}', 'Environment', ''], ['\\begin{cases}', '\\begin{cases}  & \\text{if }  \\\\  & \\text{otherwise} \\end{cases}', 'Environment', ''],
    ['\\begin{aligned}', '\\begin{aligned}  &=  \\\\  &=  \\end{aligned}', 'Environment', ''],
    ...['quad', 'qquad'].map(n => ['\\' + n, '\\' + n, 'Space', '']),
    ['\\label', '\\label{eq:}', 'Numbering', ''], ['\\tag', '\\tag{}', 'Numbering', ''], ['\\notag', '\\notag', 'Numbering', ''],
  ];
  // the preview drawn next to each command (a template shows sample letters in its places)
  const preview = t => t.replace(/\\left\( \\right\)/, '\\left( x \\right)').replace(/\\left\[ \\right\]/, '\\left[ x \\right]').replace(/\\left\\\{ \\right\\\}/, '\\left\\{ x \\right\\}').replace(/\\left\| \\right\|/, '\\left| x \\right|')
    .replace(/\\sqrt\[\]\{\}/, '\\sqrt[n]{x}').replace(/_\{\}\^\{\}/, '_{a}^{b}').replace(/\\lim_\{ \\to \}/, '\\lim_{x \\to a}').replace(/\{\}\{\}/, '{a}{b}').replace(/\{\}/g, '{x}')
    .replace(/\\frac\{\\mathrm\{d\}\}\{\\mathrm\{d\}\}/, '\\frac{\\mathrm{d}y}{\\mathrm{d}x}').replace(/\\frac\{\\partial \}\{\\partial \}/, '\\frac{\\partial f}{\\partial x}').replace(/\\int_\{a\}\^\{b\} \\,\\mathrm\{d\}/, '\\int_{a}^{b} f\\,\\mathrm{d}x')
    .replace(/\\label\{eq:x?\}/, '\\text{label}').replace(/\\tag\{x\}/, '(1)').replace(/\\notag/, '\\text{no number}').replace(/\\(quad|qquad)$/, 'a\\$1 b').replace(/\{matrix\}  &  \\\\  &  /, '{matrix} a & b \\\\ c & d ').replace(/\{pmatrix\}  &  \\\\  &  /, '{pmatrix} a & b \\\\ c & d ').replace(/\{bmatrix\}  &  \\\\  &  /, '{bmatrix} a & b \\\\ c & d ')
    .replace(/\{cases\}  & \\text\{if \}  \\\\  & \\text\{otherwise\}/, '{cases} a & \\text{if } x>0 \\\\ b & \\text{otherwise}').replace(/\{aligned\}  &=  \\\\  &=  /, '{aligned} a &= b \\\\ &= c ');
  window.app.latexCommands = LIST.map(([cmd, insert, group, uni]) => ({ cmd, insert, group, uni, preview: preview(insert) }));
})();
