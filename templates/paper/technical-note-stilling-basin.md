---
template-name: Short communication / technical note
template-group: paper
template-description: A short paper on one design question, set up for a dam stilling basin.
title: Energy Dissipation in a Hydraulic Jump Stilling Basin Below an Ogee Spillway
author: Your Name
date: 2026-12-02
lang: en-US
keywords: spillway, stilling basin, hydraulic jump, energy dissipation, dam safety
abstract: Replace this one-line abstract (about 100 to 150 words in a technical note) with the design question, the method, the key numbers and the practical advice. For example, we checked the sequent depth and energy loss in a stilling basin for three design discharges and found the tailwater too low at the largest flood.
bibliography: references.bib
---

# Highlights {-}

- Replace each bullet with one result, under 85 characters.
- Incoming Froude numbers of 5 to 5.5 give a steady, well-formed jump.
- About half the incoming energy is lost in the jump at all three flows.
- Tailwater must be checked against the sequent depth at the peak flood.

# Introduction {#sec:intro}

Replace this paragraph with the design problem in two or three sentences. The flow leaving a spillway carries a large amount of energy. A stilling basin forces a hydraulic jump that turns this energy into turbulence and heat before the water reaches the erodible river bed below the dam [@peterka1958; @hager1992].

State the purpose of the note in one sentence, for example: "This note checks whether the existing basin of [dam name] still contains the jump for the updated design flood."

# Method {#sec:method}

Describe the spillway and basin: crest level, basin floor level, basin width and length, and the tailwater rating curve. For a rectangular basin with unit discharge $q$ (m²/s), the incoming Froude number is

$$
Fr_1 = \frac{V_1}{\sqrt{g\, y_1}} = \frac{q}{\sqrt{g\, y_1^{3}}}
$$ {#eq:fr1}

where $y_1$ is the supercritical depth at the toe of the jump (m). Momentum conservation gives the sequent (conjugate) depth [@chow1959]:

$$
\frac{y_2}{y_1} = \frac{1}{2}\left(\sqrt{1 + 8\, Fr_1^{2}} - 1\right)
$$ {#eq:sequent}

and the head loss in the jump is

$$
\Delta E = \frac{(y_2 - y_1)^{3}}{4\, y_1\, y_2}
$$ {#eq:headloss}

The jump stays in the basin when the tailwater depth is at least $y_2$. The basin length was taken as about $6\, y_2$, a common rule for jumps with $Fr_1$ between about 4.5 and 13 [@peterka1958]. The steps of the check are shown below.

```mermaid
flowchart LR
  A[Design discharges] --> B[Depth y1 at the toe]
  B --> C[Fr1 from the equation]
  C --> D[Sequent depth y2]
  D --> E{Tailwater at least y2?}
  E -- Yes --> F[Jump stays in the basin]
  E -- No --> G[Lower the floor or add an end sill]
```

*Figure: Steps of the stilling basin check.*

# Results {#sec:results}

@tbl:basin gives the results for three unit discharges, from @eq:fr1, @eq:sequent and @eq:headloss.

| $q$ (m²/s) | $y_1$ (m) | $V_1$ (m/s) | $Fr_1$ | $y_2$ (m) | $E_1$ (m) | $\Delta E$ (m) | $\Delta E / E_1$ (%) | Basin length $\approx 6 y_2$ (m) |
|------:|------:|------:|------:|------:|------:|------:|------:|------:|
| 4  | 0.40 | 10.00 | 5.05 | 2.66 | 5.50 | 2.72 | 49.5 | 16.0 |
| 8  | 0.60 | 13.33 | 5.50 | 4.37 | 9.66 | 5.12 | 53.0 | 26.2 |
| 12 | 0.80 | 15.00 | 5.35 | 5.67 | 12.27 | 6.37 | 51.9 | 34.0 |

: Jump properties for three design flows. Sample data: replace with your measurements or design values. {#tbl:basin}

Compare $y_2$ with the tailwater depth from the rating curve at each flow. Say where the margin is smallest. If the tailwater is lower than $y_2$, the jump is swept out of the basin onto the unprotected river bed, which is the most common cause of scour damage below spillways. If it is much higher, the jump is drowned and dissipates less energy. State the margin as a percentage of $y_2$ and describe the jump type you expect at each flow.

# Discussion and recommendations {#sec:discussion}

Replace this section with what the results mean for the dam. Typical points are: the jump type for the range of $Fr_1$ [@hager1992], the safety margin on tailwater, whether chute blocks, baffle blocks or an end sill would shorten the basin, and the risk of cavitation or abrasion at high entry velocities [@henderson1966]. Give clear recommendations in a short list.

# Data availability {-}

Replace with where the design data or model results can be found, or say they are available on request.

# Conflicts of interest {-}

The author declares no conflicts of interest.

# Acknowledgments {-}

Thank the dam owner or agency for the data and any reviewers.

# References
