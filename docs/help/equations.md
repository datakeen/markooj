# Equations

Markooj has a visual equation editor that also speaks LaTeX. You can build an equation with the mouse, type it with shortcuts, or paste LaTeX, and both views stay in step.

## Insert an equation

1. Press **Alt+=**, or click **Insert → Equation** (also on the Home tab).
2. Type the equation in the top box. Shortcuts work as you type:

   | Type | You get |
   | --- | --- |
   | `/` | a fraction |
   | `^` | a power |
   | `_` | an index (subscript) |
   | `sqrt` | √ |
   | `alpha`, `beta` … | α, β … |
   | `sum`, `int` | ∑, ∫ |
   | `->`, `<=`, `!=` | →, ≤, ≠ |
   | Tab | the next box, for example from the top of a fraction to the bottom |

3. Or type LaTeX in the box below, for example `\frac{a}{b}`. Each box follows the other.
4. Press **Enter** (or click **Insert**). Esc cancels.

To change an equation later, double-click it on the page. The button then says **Update**.

**LaTeX completion:** type a backslash (\) in the LaTeX box, in an equation in Simple mode or between `$` signs, and a list of LaTeX commands appears, each with the symbol as it will look. Keep typing to narrow it (`\al` → `\alpha`), press **Enter** or **Tab** to insert, and **Tab** again to move to the next `{}` box of a command such as `\frac{}{}`.

**Draw a symbol:** don't know the name of a symbol? Click **Draw** in the equation editor, or **Insert → Draw a symbol**, and draw it with the mouse, a pen or a finger. Markooj shows the closest symbols with their LaTeX commands; click one to insert it.

## The palettes

The tabs above the editor hold ready-made pieces. Click one to put it in.

- **Basic:** fractions, roots, powers and indexes.
- **Big operators:** sums, products, integrals and limits.
- **Brackets:** brackets that grow with what is inside.
- **Matrix:** point to pick the number of rows and columns, and the bracket kind.
- **Accents:** hats, bars, dots and arrows over letters.
- **Greek**, **Symbols** and **Arrows**.
- **Units:** units set upright, with the right spacing.
- **Recent:** the equations you used lately. Click the star (Alt+F) to keep one as a favorite.

Ctrl+PageDown and Ctrl+PageUp move between the palette tabs, and Alt+1 to Alt+9 jump to one.

**Keyboard** (Alt+K) shows a math keyboard on the screen, handy on a touch screen. **Alt+H** shows the typing shortcuts.

## Inline or display

- **Inline** math sits inside a line of text, like *E = mc²*.
- **Display** math stands on its own line, centered, and can have a number.

Alt+D switches between them. In the file, inline math is written as `$…$` and display math as `$$ … $$`. If you prefer `\(…\)` for inline math, choose it in File → Options → Editor → Inline math style. Both always show.

## Numbered equations

For a display equation, switch on **Numbered** (Alt+N) and give it a **Label** (Alt+L), such as `shields`. The equation gets a number like (1) or (2.1) in the right margin, and you can refer to it by its label: "see Eq. (1)". The number updates by itself when equations move. In the file this is written as:

```
$$
\tau_c = \theta_c (\rho_s - \rho) g d_{50}
$$ {#eq:shields}
```

Numbers sit in a margin of their own, so they never overlap a long equation. To number every display equation, with or without a label, turn on **References → Number all equations**. More in [Numbering and cross-references](numbering-and-cross-references.md).

### Fixed numbers from other files

Equations that came with a typed number such as `\tag{3}` keep it. **References → Convert fixed equation numbers** turns them into labeled equations that renumber themselves.

## Your own commands

Tired of typing `\mathbb{R}`? Define `\R` once in **Developer → Math macros** and use it in every equation. See [Math macros](math-macros.md).

## In exports

Equations stay sharp in PDF and print. Word exports get real Word equations through Pandoc, LaTeX exports get the LaTeX as written, and EPUB gets MathML.

## Math with your equations

Right-click an equation on the page and choose **Math with this equation…**. Pick what to do, and the variables appear as buttons:

- **Simplify**, **Expand** and **Factor** rewrite the right side.
- **Solve for** a variable: for example Manning's equation solved for $n$.
- **Differentiate** or **Integrate** with respect to a variable. For a definite integral, type the limits in **From / to**.
- **Put in values**: type numbers for the variables and see the result.

The result shows first. **Insert below** adds it under the equation (after its "where" text), with a line that says what was done, such as "Differentiating Eq. (1) with respect to $n$:". Fractions, powers, roots, subscripts such as $R_h$, Greek letters and functions such as $sin$ and $ln$ are understood; integrals and sums inside an equation are not yet.

The math engine is SymPy, which comes with the optional Python feature (File → Options → Features). It works offline. The first use takes a few seconds while it starts.

### Calculus inside equations

The engine reads derivatives, integrals, sums, products and limits written in the equation:

- $\frac{dQ}{dx}$ and $\frac{\partial h}{\partial t}$ are derivatives. Solving the continuity equation $\frac{\partial A}{\partial t} + \frac{\partial Q}{\partial x} = q_l$ for $q_l$ works as you would on paper.
- $\int_0^h u\,dz$ is an integral over $z$. Other variables in it (here $u$, when it does not depend on $z$) are taken as constants, and the result says so: "Here u is taken as constant with respect to z."
- $\sum$, $\prod$ and $\lim$ work the same way.

**What a plain "d" means.** In $dz$ the "d" is usually a derivative, but in some papers $d$ is a variable (a depth or a diameter) and $dz$ means $d \times z$. Choose this in the Math panel (**A plain "d" is: a derivative / a variable**); Markooj remembers your choice. A "d" with an index, such as $d_{50}$, is always a variable.

### Graph this equation

Right-click an equation → **Graph this equation…**:

- **Horizontal axis**: the variable to draw against, and its range (**from**, **to**).
- The other variables get **sliders** with their values; the curve moves as you drag.
- **Several values of** a variable draws one curve for each value, for example Manning's $n$ = 0.013, 0.025, 0.035.
- **Show the points of the table** puts measured values from a table in the document (column headers are the variable names) next to the curve.

- **Look** (open it under the other settings): change the axis titles (units go in brackets at the end, such as `(m^3/s)`; `_` and `^` make subscripts and superscripts), use a log scale on either axis, set the step between the numbers on each axis, choose how the numbers are written (automatic, a fixed number of decimals, or scientific such as 1×10³), hide the numbers or the grid, and pick the text size.

The titles and the legend are set like the equation: italic letters, real subscripts, and the equation’s own left side when it is not one variable (∂A/∂t + ∂Q/∂x).

**Insert as figure** puts the graph under the equation as a numbered figure with a caption ("Q against h, from Eq. (3)"). Right-click it to save it as a picture (SVG, PNG, PDF…).

### Check units

Right-click an equation → **Check units**. Markooj reads the units of the variables from the text after the equation, written in brackets:

```
where $Q$ is the discharge (m³/s), $n$ is Manning's roughness (s/m^{1/3}),
$A$ the flow area (m²), $R$ the hydraulic radius (m) and $S$ the slope (-).
```

or from the document properties (`units: {Q: m^3/s, g: m/s^2}`). It checks that both sides have the same units, that every term you add or subtract has the same units, and that the arguments of $exp$, $ln$ and $sin$ have none. A mismatch is explained in plain words, for example "The left side is m³·s⁻¹, the right side is m^(11/3)·s⁻¹". Use (-) for a variable without units.

### From an equation to Python code, and back

Right-click a numbered equation → **Make Python function**. A `python` code block with a function for the equation appears under it, named after the equation's label (`def manning(n, A, R, S): …`). Its first line links it to the equation:

- When you change the equation, Markooj offers to **update the code**.
- **Update equation from code** goes the other way: change the function, then rewrite the equation from it.
- **Test against a table**: make a table whose column headers are the variables (`n`, `A`, `R`, `S` and the result `Q`, units in brackets are fine). Markooj computes the equation for every row and marks the rows that match the result column within 1%.

The code runs in the Python playground and in macros, so a calculation in a report and the equation that describes it stay the same.
