---
template-name: Conference paper (eco-hydraulics)
template-group: paper
template-description: A 4 to 6 page conference paper, set up for fish passage hydraulics.
title: Hydraulic Conditions for Upstream Fish Passage in a Vertical Slot Fishway
author: Your Name
date: 2026-12-02
lang: en-US
keywords: eco-hydraulics, fish passage, vertical slot fishway, power density, river connectivity
abstract: Replace this one-line abstract (most conferences allow 150 to 200 words) with the barrier, the target fish, the hydraulic measures you tested and how they compare with design limits.
bibliography: references.bib
---

# Introduction {#sec:intro}

Replace this paragraph with the problem. Dams, weirs and road culverts cut rivers into pieces and stop fish from reaching spawning and feeding grounds. Restoring this connection is a key part of keeping rivers alive, alongside a more natural flow regime [@poff1997]. Fishways are the most common fix, and their design has grown from rules of thumb into a field that joins hydraulics and fish biology [@katopodis2012].

State the aim of the paper, for example: "We test whether a vertical slot fishway at [site] meets the velocity and turbulence limits for [target species] across the range of river flows."

# Methods {#sec:methods}

## Site and fishway

Describe the barrier (height, type), the fishway (number of pools, pool width $B$ and length $L$, slot width), the target species and their migration season. @clay1995 gives standard layouts.

## Hydraulic measures

The maximum velocity in a slot follows from the drop in water level $\Delta h$ between pools [@rajaratnam1986]:

$$
V_s = \sqrt{2\, g\, \Delta h}
$$ {#eq:slot}

Turbulence in a pool is often judged by the volumetric power dissipation,

$$
P_v = \frac{\rho\, g\, Q\, \Delta h}{B\, L\, h_m}
$$ {#eq:power}

where $Q$ is the fishway discharge (m³/s), $h_m$ the mean pool depth (m), $\rho = 1000$ kg/m³ and $g = 9.81$ m/s². Compare both values with the limits in your national fishway guideline for the target species; they differ widely between species and countries.

## Measurements

Describe how you measured levels and velocities (for example point gauges and an acoustic Doppler velocimeter) and, if you did, how fish were counted or tracked. The steps are shown below.

```mermaid
flowchart LR
  A[River flow scenarios] --> B[Water levels in each pool]
  B --> C[Drop per pool]
  C --> D[Slot velocity]
  C --> E[Power density]
  D --> F{Within limits for target fish?}
  E --> F
  F -- Yes --> G[Fishway passable]
  F -- No --> H[Change slot width or pool size]
```

*Figure: How the fishway hydraulics were checked.*

# Results {#sec:results}

@tbl:fishway gives the slot velocity from @eq:slot and the power density from @eq:power for three drops per pool, with $Q = 0.25$ m³/s, $B = 1.5$ m, $L = 2.0$ m and $h_m = 1.0$ m.

| Drop per pool $\Delta h$ (m) | Slot velocity $V_s$ (m/s) | Power density $P_v$ (W/m³) | Passable for target fish? |
|------:|------:|------:|:-----:|
| 0.15 | 1.72 | 123 | Yes |
| 0.20 | 1.98 | 164 | Yes |
| 0.25 | 2.21 | 204 | Check |

: Slot velocity and power density for three drops per pool. Sample data: replace with your measurements. {#tbl:fishway}

Describe the flow pattern in the pools (the jet from the slot and the eddies beside it) and any fish counts. A good pool has a jet that curves and loses speed before it reaches the next slot, with calmer water at the sides where fish can rest. If the jet runs straight from slot to slot, fish may find no resting place and the fishway behaves like a steep chute. Note the river flows at which this happened, and whether the downstream entrance was easy for fish to find.

# Discussion {#sec:discussion}

Compare the values in @tbl:fishway with the swimming ability of the target species. Discuss which river flows make the fishway too fast or too turbulent, how the entrance can be made easier for fish to find (attraction flow), and what the results mean for other barriers in the basin.

# Conclusions {#sec:conclusions}

Give two to four short conclusions and one practical design recommendation.

# Data availability {-}

Replace with where the level, velocity and fish-count data can be found, or say they are available on request.

# Conflicts of interest {-}

The author declares no conflicts of interest.

# Acknowledgments {-}

Thank the funders, the site owner and the fisheries staff who helped with fish counts.

# References
