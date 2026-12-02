---
template-name: Thesis chapter with thesis outline
template-group: paper
template-description: An introduction chapter and full chapter outline for a river-mechanics thesis.
title: Chapter 1 - Introduction
author: Your Name
date: 2026-12-02
lang: en-US
keywords: river mechanics, sediment transport, river confluences, morphodynamics, thesis
abstract: Replace this line with the thesis abstract (about 300 words in the final thesis) covering the problem, aims, methods, main findings and contribution.
bibliography: references.bib
---

# Introduction {#sec:intro}

How to use this template: write the whole thesis as one Markooj document per chapter, or keep every chapter in this file under its own top-level heading. Replace each paragraph below; keep the headings that fit your university's rules.

## Background {#sec:background}

Replace this paragraph with the big picture. Rivers carry water and sediment from mountains to the sea, and their channels keep adjusting to the balance between the two [@leopold1964]. Engineers build dams, bridges, intakes and flood embankments on these moving channels, so they need to predict how the bed will change.

Two relations sit at the heart of river mechanics. The flow is linked to the channel shape by a resistance law such as Manning's equation [@chow1959],

$$
Q = \frac{1}{n}\, A\, R^{2/3}\, S^{1/2}
$$ {#eq:manning}

where $Q$ is discharge (m³/s), $n$ is Manning's roughness coefficient ($\text{s/m}^{1/3}$), $A$ is the flow area (m²), $R$ is the hydraulic radius (m) and $S$ is the energy slope. The bed changes when the sediment flux changes along the river, which is stated by the Exner equation [@garcia2008]:

$$
(1 - \lambda_p)\, \frac{\partial \eta}{\partial t} = -\frac{\partial q_b}{\partial x}
$$ {#eq:exner}

where $\eta$ is the bed elevation (m), $\lambda_p$ the bed porosity, $t$ time (s), $q_b$ the volumetric bedload flux per unit width (m²/s) and $x$ the distance along the channel (m).

## Problem statement {#sec:problem}

Replace with the specific problem your thesis tackles in one or two paragraphs. For example: at river confluences the two inflows create a scour hole, bars and a shear layer [@best1987], but it is not well known how the post-confluence channel recovers after a large flood.

## Aim and objectives {#sec:aims}

The aim of this thesis is to [one sentence]. The objectives are to:

1. Replace with objective one (for example, measure the flow structure at a confluence for a range of momentum ratios).
2. Replace with objective two (for example, build and test a morphodynamic model based on @eq:exner).
3. Replace with objective three (for example, give design guidance for structures near confluences).

## Research questions {#sec:questions}

@tbl:rq links each research question to the chapter and method that answer it.

| No. | Research question | Method | Chapter |
|:--|:--|:--|:--:|
| RQ1 | How does the flow structure change with the momentum ratio? | Laboratory flume tests | 3 |
| RQ2 | How fast does the post-confluence bed recover after a flood? | Field surveys | 4 |
| RQ3 | Can a 2D morphodynamic model reproduce the recovery? | Numerical modeling | 5 |

: Research questions, methods and chapters. Replace the rows with your own. {#tbl:rq}

## Scope and limits {#sec:scope}

State what the thesis covers and what it leaves out (for example gravel beds only, clear-water conditions, one study river).

## Significance {#sec:significance}

Explain who will use the results and why it matters: engineers, river managers, flood agencies or ecologists.

# Thesis outline {#sec:outline}

The thesis has seven chapters, linked as shown below. Edit the boxes and the list to match your plan.

```mermaid
flowchart TD
  C1[1 Introduction] --> C2[2 Literature review]
  C2 --> C3[3 Laboratory experiments]
  C2 --> C4[4 Field study]
  C3 --> C5[5 Numerical modeling]
  C4 --> C5
  C5 --> C6[6 Synthesis and discussion]
  C6 --> C7[7 Conclusions and recommendations]
```

*Figure: Structure of the thesis.*

- **Chapter 1 – Introduction.** Background, problem, aims, research questions and outline (this chapter).
- **Chapter 2 – Literature review.** Open-channel flow, sediment transport, confluence dynamics and morphodynamic models.
- **Chapter 3 – Laboratory experiments.** Flume set-up, test program, velocity and bed measurements, results.
- **Chapter 4 – Field study.** Study river, surveys before and after floods, bed changes in the confluence hydrodynamic zone.
- **Chapter 5 – Numerical modeling.** Model equations, calibration and validation, scenario runs.
- **Chapter 6 – Synthesis and discussion.** What the three methods show together, and the limits of the work.
- **Chapter 7 – Conclusions and recommendations.** Answers to each research question, practical guidance and future research.
- **Appendices.** Raw data, instrument calibration, extra figures and code.

# Summary of the chapter {-}

Close the chapter with three or four sentences that lead into Chapter 2.

# References
