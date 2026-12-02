---
template-name: Lab report (fluid mechanics)
template-group: paper
template-description: A student lab report with aim, theory, data table and error discussion.
title: Lab Report - The Hydraulic Jump in a Rectangular Flume
author: Your Name
date: 2026-12-02
lang: en-US
keywords: hydraulic jump, sequent depth, Froude number, energy loss, flume
abstract: Replace this one-line summary with what you measured, the range of Froude numbers, how well the sequent depth equation matched and the energy lost in the jump.
bibliography: references.bib
---

**Course:** Replace with course code and name · **Group:** Replace with group number · **Date of experiment:** Replace with date · **Instructor:** Replace with name

# Aim {#sec:aim}

To create a hydraulic jump in a rectangular flume, measure the depths before and after it, and compare the measured downstream depth with the sequent depth predicted by the momentum equation. Replace or extend this aim if your lab sheet asks for more.

# Theory {#sec:theory}

A hydraulic jump forms when fast, shallow (supercritical) flow changes suddenly to slow, deep (subcritical) flow [@chow1959]. For a flume of width $b$ (m) carrying a discharge $Q$ (m³/s), the discharge per unit width is $q = Q/b$ and the Froude number just upstream of the jump is

$$
Fr_1 = \frac{V_1}{\sqrt{g\, y_1}}, \qquad V_1 = \frac{q}{y_1}
$$ {#eq:froude}

where $y_1$ is the depth before the jump (m) and $g = 9.81$ m/s². Applying the momentum equation between sections 1 and 2, with friction and bed slope neglected, gives the sequent depth ratio [@henderson1966]:

$$
\frac{y_2}{y_1} = \frac{1}{2}\left(\sqrt{1 + 8\, Fr_1^{2}} - 1\right)
$$ {#eq:sequent}

The head lost in the jump is

$$
\Delta E = E_1 - E_2 = \frac{(y_2 - y_1)^{3}}{4\, y_1\, y_2}, \qquad E = y + \frac{V^2}{2g}
$$ {#eq:loss}

# Apparatus and procedure {#sec:procedure}

List the equipment: flume (length, width $b$), pump and flow meter or V-notch weir, sluice gate, tailgate, point gauges. Then describe the steps. The diagram below shows a typical order; edit it to match what you did.

```mermaid
flowchart TD
  A[Set the discharge Q] --> B[Open the sluice gate a small amount]
  B --> C[Raise the tailgate until a steady jump forms]
  C --> D[Measure y1 just before the jump]
  C --> E[Measure y2 just after the jump]
  D --> F[Record and repeat for the next Q]
  E --> F
```

*Figure: Procedure for each run.*

Safety note: replace with the safety points from your lab sheet (wet floors, electrical equipment, lifting the gate).

# Results {#sec:results}

The flume width was $b = 0.30$ m. @tbl:jump lists the measured depths and the values from @eq:froude, @eq:sequent and @eq:loss. $\Delta E$ uses the measured $y_2$.

| Run | $Q$ (L/s) | $y_1$ (mm) | $V_1$ (m/s) | $Fr_1$ | $y_2$ theory (mm) | $y_2$ measured (mm) | Difference (%) | $\Delta E$ (mm) | $\Delta E/E_1$ (%) |
|:--|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| R1 | 12.0 | 20 | 2.00 | 4.52 | 118.1 | 116 | −1.8 | 95.3 | 42.6 |
| R2 | 15.0 | 22 | 2.27 | 4.89 | 141.6 | 137 | −3.3 | 126.2 | 44.2 |
| R3 | 18.0 | 25 | 2.40 | 4.85 | 159.3 | 153 | −4.0 | 137.1 | 43.0 |
| R4 | 21.0 | 28 | 2.50 | 4.77 | 175.4 | 168 | −4.2 | 145.8 | 42.1 |

: Measured and calculated jump properties. Sample data: replace with your measurements. {#tbl:jump}

## Sample calculation

Show one run in full, for example R1: $q = 0.012/0.30 = 0.040$ m²/s, $V_1 = 0.040/0.020 = 2.00$ m/s, $Fr_1 = 2.00/\sqrt{9.81 \times 0.020} = 4.52$, and from @eq:sequent $y_2 = 0.020 \times \tfrac12\left(\sqrt{1 + 8 \times 4.52^2} - 1\right) = 0.118$ m.

# Discussion {#sec:discussion}

Replace with your discussion. Points to cover:

- How close the measured $y_2$ is to theory, and why the measured values may be a little lower (bed friction, wall friction, reading the depth in a wavy surface, a jump that was not fully steady).
- What type of jump you saw for this range of $Fr_1$ [@hager1992], and how long it was.
- Where the lost energy goes (turbulence, heat, noise) and why engineers use jumps below spillways.
- Sources of error and how the experiment could be improved.

# Conclusions {#sec:conclusions}

Give two to four sentences that answer the aim, with numbers.

# References
