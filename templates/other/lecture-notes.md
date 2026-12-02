---
template-name: Lecture notes / handout
template-group: other
template-description: Lecture notes with key equations and a worked example, set up for open-channel flow.
title: Open-Channel Flow - Specific Energy, Critical Depth and the Froude Number
author: Your Name
date: 2026-12-02
lang: en-US
keywords: open-channel flow, specific energy, critical depth, Froude number, lecture notes
bibliography: references.bib
---

**Course:** CE [000] Open-Channel Hydraulics · **Lecture:** [5] · **Instructor:** Your Name, Your University

*How to use this template: keep the order (learning outcomes, ideas, equations, worked example, practice questions, summary). Replace the examples with your own and adjust the depth to your class.*

# Learning outcomes {-}

By the end of this lecture you will be able to:

1. Define specific energy and draw the specific energy curve.
2. Find the critical depth in a rectangular channel.
3. Use the Froude number to tell subcritical from supercritical flow.
4. Find the alternate depth for a given specific energy.

# 1. Specific energy {#sec:energy}

Specific energy is the energy per unit weight of water measured from the channel bed. For a rectangular channel carrying a discharge per unit width $q = Q/b$ (m²/s) at depth $y$ (m),

$$
E = y + \frac{V^2}{2g} = y + \frac{q^2}{2 g y^2}
$$ {#eq:energy}

with $g = 9.81$ m/s². For a given $q$, each value of $E$ above a minimum can occur at two depths, called **alternate depths**: one deep and slow, one shallow and fast [@chow1959].

```mermaid
flowchart LR
  A[Given q and E] --> B{E above E_min?}
  B -- No --> C[No flow possible at this q and E]
  B -- Yes --> D[Two alternate depths]
  D --> E[Deep, slow - subcritical]
  D --> F[Shallow, fast - supercritical]
```

*Figure: How specific energy and discharge set the possible depths.*

# 2. Critical depth {#sec:critical}

The depth at which $E$ is smallest for a given $q$ is the **critical depth**. Setting $dE/dy = 0$ in @eq:energy gives, for a rectangular channel,

$$
y_c = \left(\frac{q^2}{g}\right)^{1/3}, \qquad E_{min} = \frac{3}{2}\, y_c
$$ {#eq:critical}

# 3. The Froude number {#sec:froude}

The Froude number compares the flow velocity with the speed of a small surface wave:

$$
Fr = \frac{V}{\sqrt{g\, D}}
$$ {#eq:froude}

where $D$ is the hydraulic depth, the flow area divided by the top width (m). In a rectangular channel $D = y$.

| Froude number | Flow type | Depth compared with $y_c$ | What you see |
|:--|:--|:--|:--|
| $Fr < 1$ | Subcritical | $y > y_c$ | Deep, slow, waves travel upstream |
| $Fr = 1$ | Critical | $y = y_c$ | Unstable, wavy surface |
| $Fr > 1$ | Supercritical | $y < y_c$ | Shallow, fast, waves swept downstream |

: The three flow regimes. {#tbl:regimes}

# 4. Worked example {#sec:example}

**Problem.** A rectangular channel 4.0 m wide carries 12 m³/s at a depth of 0.80 m. Find (a) the critical depth, (b) the Froude number and the type of flow, (c) the specific energy, and (d) the alternate depth.

**Solution.**

(a) Discharge per unit width: $q = 12/4.0 = 3.0$ m²/s. From @eq:critical,
$y_c = (3.0^2/9.81)^{1/3} = (0.917)^{1/3} = 0.972$ m.

(b) Velocity: $V = q/y = 3.0/0.80 = 3.75$ m/s. From @eq:froude,
$Fr = 3.75/\sqrt{9.81 \times 0.80} = 3.75/2.801 = 1.34$.
Since $Fr > 1$ (and $y < y_c$), the flow is **supercritical**.

(c) From @eq:energy,
$E = 0.80 + 3.0^2/(2 \times 9.81 \times 0.80^2) = 0.80 + 0.717 = 1.517$ m.
Check: $E_{min} = 1.5 \times 0.972 = 1.458$ m, and $E > E_{min}$ as it must be.

(d) The alternate depth $y_2$ is subcritical and has the same $E$:
$y_2 + 3.0^2/(2 \times 9.81 \times y_2^2) = 1.517$.
Solve by trial or with a calculator solver: $y_2 = 1.196$ m.
Check: $1.196 + 0.459/1.430 = 1.196 + 0.321 = 1.517$ m. At this depth $Fr = 0.73$, so the flow is subcritical.

# 5. Practice questions {-}

1. A rectangular channel 3.0 m wide carries 6.0 m³/s. Find the critical depth and the minimum specific energy.
2. For the channel in question 1, is a depth of 0.5 m subcritical or supercritical? Find the alternate depth.
3. Explain in your own words why a small step up in the bed can make subcritical flow drop in level.

# Summary {-}

- Specific energy is $E = y + q^2/(2 g y^2)$ for a rectangular channel.
- At critical depth $y_c = (q^2/g)^{1/3}$, the specific energy is smallest, $E_{min} = 1.5\, y_c$, and $Fr = 1$.
- $Fr < 1$ is subcritical, $Fr > 1$ is supercritical.
- For further reading, see the chapters on energy and critical flow in @chow1959 and @henderson1966.

# References
