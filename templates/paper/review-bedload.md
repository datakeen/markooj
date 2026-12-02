---
template-name: Review article (bedload transport formulas)
template-group: paper
template-description: A literature review that compares methods, set up for classic bedload formulas.
title: Bedload Transport Formulas from Shields to the Present - A Critical Review
author: Your Name
date: 2026-12-02
lang: en-US
keywords: bedload transport, Shields parameter, Meyer-Peter and Müller, Einstein, incipient motion, review
abstract: Replace this one-line abstract with the scope of the review, how you chose the studies, the main groups of formulas, where they agree and differ, and the open questions you see for gravel-bed and sand-bed rivers.
bibliography: references.bib
---

# Highlights {-}

- Replace each bullet with a key message of the review, under 85 characters.
- Threshold-based formulas share one Shields-type scaling.
- Reported critical Shields values for gravel vary widely between studies.
- Surface-based relations handle mixed-size beds better than D50 alone.

# Introduction {#sec:intro}

Replace this paragraph with why bedload matters: it shapes river beds, fills reservoirs, scours bridge foundations and changes habitat. Engineers still predict it with formulas that are many decades old, so it is worth asking how well they hold up.

State the aim of the review and the questions it answers. For example: (1) how do the classic formulas define the threshold of motion, (2) how do they scale transport above it, and (3) which one should a practitioner pick for a given river?

## Scope and method of the review

Explain how you found and selected the studies: databases, search words, years covered, and what you left out (for example suspended load and cohesive sediment). The diagram below summarizes the selection; replace the counts with your own.

```mermaid
flowchart TD
  A[Database search, n = ...] --> B[Titles and abstracts screened]
  B --> C[Full texts read, n = ...]
  C --> D[Included in the review, n = ...]
  C --> E[Excluded with reasons, n = ...]
```

*Figure: Selection of studies for the review.*

# The threshold of motion {#sec:threshold}

The starting point of most formulas is the dimensionless bed shear stress introduced by @shields1936, written as

$$
\theta = \frac{\tau_b}{(\rho_s - \rho)\, g\, D}
$$ {#eq:shields}

where $\tau_b$ is the bed shear stress (Pa), $\rho_s$ and $\rho$ are the sediment and water densities (kg/m³), $g$ is gravity (m/s²) and $D$ is the grain size (m). Grains start to move when $\theta$ passes a critical value $\theta_c$. Summarize here how $\theta_c$ depends on the grain Reynolds number and how widely the reported values scatter, as shown in the review of @buffington1997.

# Classic bedload formulas {#sec:formulas}

## Meyer-Peter and Müller

Transport rates are made dimensionless with the Einstein number,

$$
q^* = \frac{q_b}{\sqrt{\Delta\, g\, D}\; D}, \qquad \Delta = \frac{\rho_s}{\rho} - 1
$$ {#eq:einsteinnumber}

where $q_b$ is the volumetric bedload rate per unit width (m²/s). From flume tests on uniform and mixed gravel, @meyerpeter1948 proposed

$$
q^* = 8\,\left(\theta - 0.047\right)^{3/2}
$$ {#eq:mpm}

@wong2006 reanalyzed the same data, removed a bed-form correction, and found $q^* = 3.97\,(\theta - 0.0495)^{3/2}$. Describe what this change means in practice.

## Einstein's bedload function

@einstein1950 took a probabilistic view: a grain moves when the lift on it exceeds its weight, and it then travels a distance that scales with its size. He linked the transport intensity $\Phi$ (the same quantity as $q^*$ in @eq:einsteinnumber) to the flow intensity

$$
\psi = \frac{\rho_s - \rho}{\rho}\,\frac{D}{R'_b\, S}
$$ {#eq:psi}

where $R'_b$ is the hydraulic radius due to grain resistance (m) and $S$ is the energy slope. Note that $\psi$ is close to $1/\theta$. Summarize the strengths of the approach (no sharp threshold) and its drawbacks (many empirical charts).

## Later formulas

Summarize the later work you include, for example @vanrijn1984 for sand beds and the surface-based, mixed-size relations of @parker1990 and @wilcock2003. @garcia2008 gives a practical overview.

# Comparison {#sec:comparison}

@tbl:compare compares the formulas side by side. Replace or extend the rows with the formulas in your review.

| Formula | Threshold | Basis | Typical range of use |
|:--|:--|:--|:--|
| Meyer-Peter and Müller (1948) | $\theta_c = 0.047$ | Flume data, uniform and mixed gravel | Gravel, steady flow |
| Einstein (1950) | No sharp threshold | Probability of entrainment | Sand and fine gravel |
| Wong and Parker (2006) | $\theta_c = 0.0495$ | Reanalysis of the 1948 data | Plane-bed gravel |
| Parker (1990) | Surface-based | Field data, gravel mixtures | Armored gravel rivers |

: Comparison of selected bedload formulas. {#tbl:compare}

Discuss how far apart the predictions are for one river case. Point out that @eq:mpm is very sensitive to $\theta$ near the threshold, where small errors in slope or depth change $q^*$ by an order of magnitude.

# Open questions and outlook {#sec:outlook}

List the gaps you see, for example unsteady flows and hysteresis, mixed sand and gravel, steep mountain streams, and the link between bedload and habitat. Suggest how new data (field monitoring, laboratory work, numerical models) could close them.

# Conclusions {#sec:conclusions}

Give three to five plain conclusions and practical advice on choosing a formula.

# Data availability {-}

No new data were created in this review. Replace this line if you compiled a dataset, and say where it is stored.

# Competing interests {-}

The author declares no competing interests.

# Acknowledgments {-}

Thank funders, colleagues who read the draft and anyone who shared data.

# References
