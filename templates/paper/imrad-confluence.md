---
template-name: Original research article (IMRaD)
template-group: paper
template-description: A full journal article in IMRaD form, set up for a river confluence study.
title: Flow Structure and Bed Morphology in the Confluence Hydrodynamic Zone of a Gravel-Bed River
author: Your Name
date: 2026-12-02
lang: en-US
keywords: river confluence, confluence hydrodynamic zone, momentum ratio, scour hole, bed morphology
abstract: Replace this one-line abstract (150 to 250 words in the final paper) with the problem, what you measured, the main numbers and what they mean. For example, we measured three-dimensional velocity and bed elevation at a 60 degree confluence for four momentum ratios and found that scour depth grows with the momentum ratio while the separation zone shrinks.
bibliography: references.bib
---

# Highlights {-}

- Replace each bullet with one finding, under 85 characters.
- Scour depth in the confluence grew with the momentum ratio.
- The separation zone shrank as the tributary gained momentum.
- Post-confluence flow recovered within about four channel widths.

# Introduction {#sec:intro}

Replace this paragraph with the wider problem. River confluences are places where two flows of different discharge, velocity and sediment load meet and mix. The confluence hydrodynamic zone (CHZ) is the reach where this meeting changes the flow, from the stagnation point at the upstream corner to the point downstream where the post-confluence channel behaves like a single river again [@best1987; @rhoads1995].

Replace this paragraph with what is already known. Laboratory work by @mosley1976 and @best1988 showed that the junction angle and the ratio of the two flows control the depth of the central scour hole and the size of the bars at the tributary mouth. @bestreid1984 described the separation zone below the downstream corner, and field studies such as @rhoads1995 showed how the shear layer between the two flows bends and moves with changing inflows.

Replace this paragraph with the gap and your aim. State one or two research questions, for example: (1) how does the momentum ratio change the size of the separation zone, and (2) how deep is the scour hole for each ratio? End with one sentence on how the paper is organized: methods in @sec:methods, results in @sec:results and discussion in @sec:discussion.

# Methods {#sec:methods}

## Study site or laboratory set-up

Describe the site or flume: channel widths, junction angle, bed material ($D_{50}$, sorting), and the slope of each channel. Give enough detail that another team could repeat the work.

## Flow conditions

The balance between the two inflows is described by the momentum ratio,

$$
M_r = \frac{\rho\, Q_2\, V_2}{\rho\, Q_1\, V_1}
$$ {#eq:momentum}

where $Q$ is discharge (m³/s), $V$ is the mean velocity (m/s), and subscripts 1 and 2 stand for the main channel and the tributary. The flow regime in each channel is checked with the Froude number,

$$
Fr = \frac{V}{\sqrt{g\,D}}
$$ {#eq:froude}

where $g = 9.81$ m/s² and $D$ is the hydraulic depth (flow area divided by top width). The bed shear stress is expressed as the Shields parameter,

$$
\theta = \frac{\tau_b}{(\rho_s - \rho)\, g\, D_{50}}
$$ {#eq:shields}

with $\tau_b$ the bed shear stress (Pa), $\rho_s$ and $\rho$ the sediment and water densities (kg/m³), and $D_{50}$ the median grain size (m).

## Measurements

Describe the instruments (for example an acoustic Doppler velocimeter or ADCP for velocity, and a laser scanner or total station for the bed), the measuring grid, sampling rates and how the data were filtered. The diagram below shows the order of the work; edit the boxes to match your own steps.

```mermaid
flowchart LR
  A[Set inflows Q1 and Q2] --> B[Run until the bed is stable]
  B --> C[Velocity survey on cross-sections]
  B --> D[Bed survey of the CHZ]
  C --> E[Separation zone and shear layer]
  D --> F[Scour depth and bar heights]
  E --> G[Compare across momentum ratios]
  F --> G
```

*Figure: Workflow of the measurements in the confluence hydrodynamic zone.*

# Results {#sec:results}

## Flow structure

Describe the flow zones you found, following the classic division of @best1987: the stagnation zone at the upstream corner, the deflection zone where the tributary turns, the separation zone below the downstream corner, the zone of maximum velocity, and the recovery zone downstream. Point the reader to the runs in @tbl:runs.

| Run | Junction angle (°) | $Q_1$ (L/s) | $Q_2$ (L/s) | $V_1$ (m/s) | $V_2$ (m/s) | $M_r$ | Max. scour depth / $h$ |
|:----|------:|------:|------:|-----:|-----:|-----:|-----:|
| C1 | 60 | 20 | 10 | 0.40 | 0.30 | 0.38 | 0.6 |
| C2 | 60 | 15 | 15 | 0.35 | 0.40 | 1.14 | 1.1 |
| C3 | 60 | 10 | 20 | 0.30 | 0.45 | 3.00 | 1.6 |
| C4 | 90 | 15 | 15 | 0.35 | 0.40 | 1.14 | 1.5 |

: Flow conditions and scour depth for each run. Sample data: replace with your measurements. {#tbl:runs}

## Bed morphology

Describe the scour hole (depth, position, orientation), the avalanche faces at the tributary mouths and the bar in the separation zone. State how they changed with $M_r$ from @eq:momentum and with the junction angle.

## Post-confluence channel

Describe how far downstream the flow and bed took to recover, for example in channel widths, and how the Shields parameter from @eq:shields changed along the post-confluence channel.

# Discussion {#sec:discussion}

Replace this section with what your results mean. Compare your scour depths with those of @best1988 and @mosley1976, and your flow zones with the field picture of @rhoads1995. Explain any differences (bed discordance, grain size, the shape of the channels). Say what the results mean for engineering, for example the design of bridge piers or intakes near confluences, and for habitat in the CHZ.

Close with the limits of the study (scale effects, fixed or mobile bed, number of runs) and the next steps.

# Conclusions {#sec:conclusions}

List three to five clear conclusions in plain sentences. Each should answer one research question from @sec:intro.

# Data availability {-}

Replace with where the data can be found, for example: "The velocity and bed data are available at [repository name] under DOI [number]," or "Data are available from the corresponding author on reasonable request."

# CRediT author contributions {-}

**Your Name:** Conceptualization, Methodology, Investigation, Formal analysis, Writing – original draft. **Co-author Name:** Supervision, Funding acquisition, Writing – review and editing.

# Competing interests {-}

The authors declare that they have no known competing financial interests or personal relationships that could have appeared to influence the work reported in this paper.

# Acknowledgments {-}

Thank the funders (with grant numbers), the laboratory staff and anyone who helped in the field.

# References
