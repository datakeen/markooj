---
template-name: Technical or project report
template-group: other
template-description: A client or project report with summary, scope, method, findings and recommendations.
title: Flood Capacity and Sediment Management of the [River] Reach Below [Dam]
author: Your Name
date: 2026-12-02
lang: en-US
keywords: technical report, flood capacity, sediment, dam, river management
bibliography: references.bib
---

**Prepared for:** [Client or agency] · **Prepared by:** Your Name, Your University · **Report no.:** [number] · **Version:** 1.0 (draft)

# Executive summary {-}

*Write this last, on one page, for a reader who will read nothing else. Replace each paragraph.*

**Purpose.** [Client] asked us to check whether the 12 km reach of the [River] below [Dam] can still carry the 25-year flood, and to recommend how to manage the sediment that has built up since the dam was finished.

**Main findings.** The channel can carry the 25-year flood (350 m³/s) in reach C, comes close in reach A, and has lost almost half of the needed capacity in reach B, just below the confluence with the [tributary], where gravel from the tributary has built a bar.

**Main recommendations.** (1) Remove the bar at the confluence before the next flood season; (2) agree a yearly flushing release from the dam; (3) survey the reach every year and after each large flood.

# Introduction and scope {#sec:scope}

## Background

Describe the river, the dam, its purpose and operation, and why the client is concerned (for example flooding of a village, complaints from farmers, or a change in dam operation).

## Scope of work

The study covered:

- the 12 km reach from the dam to [place], divided into reaches A, B and C;
- the channel capacity at bankfull depth;
- the sources and amounts of sediment in the reach.

It did not cover: [for example the stability of the dam, groundwater, or water quality]. Edit both lists.

# Method {#sec:method}

The steps of the study are shown below.

```mermaid
flowchart LR
  A[Existing data and site visit] --> B[Topographic and bed survey]
  B --> C[Channel capacity with Manning's equation]
  B --> D[Sediment sampling and budget]
  C --> E[Findings]
  D --> E
  E --> F[Recommendations]
```

*Figure: Method of the study.*

The capacity of each reach at bankfull depth was found with Manning's equation [@chow1959]:

$$
Q = \frac{1}{n}\, A\, R^{2/3}\, S^{1/2}
$$ {#eq:manning}

where $Q$ is discharge (m³/s), $n$ is Manning's roughness coefficient, $A$ is the flow area (m²), $R$ is the hydraulic radius (m) and $S$ is the bed slope. Roughness values were chosen from the bed material and vegetation observed in the field. Describe the survey methods, data sources and any hydraulic model you used.

# Findings {#sec:findings}

## Channel capacity

@tbl:capacity compares the bankfull capacity of each reach, from @eq:manning, with the 25-year flood.

| Reach | Width (m) | Bankfull depth (m) | $n$ | Slope | Capacity (m³/s) | Capacity / 25-year flood (%) |
|:--:|--:|--:|--:|--:|--:|--:|
| A | 60 | 3.0 | 0.030 | 0.0008 | 331 | 95 |
| B | 55 | 2.6 | 0.032 | 0.0006 | 195 | 56 |
| C | 70 | 3.2 | 0.030 | 0.0007 | 405 | 116 |

: Bankfull capacity of each reach against the 25-year flood of 350 m³/s. Sample data: replace with your measurements. {#tbl:capacity}

## Sediment

Describe where the sediment comes from and where it goes. Below a dam, the main river is usually starved of sediment and tends to cut down [@kondolf1997], while tributaries keep delivering gravel. Without the floods that used to move it on, this gravel can build up at confluences [@williams1984]. Give your sediment budget in a short table or list.

## Other observations

Note bank erosion, damaged structures, vegetation, or anything else the client should know.

# Recommendations {#sec:recommendations}

| No. | Recommendation | Priority | Indicative cost | Responsible |
|:--:|:--|:--:|--:|:--|
| R1 | Remove about [volume] m³ of gravel from the bar in reach B and reuse it below the dam | High | [cost] | [Client] |
| R2 | Agree a yearly flushing release from the dam of [discharge] for [duration] | High | [cost] | Dam operator |
| R3 | Survey cross-sections every year and after floods above [discharge] | Medium | [cost] | [Client] |
| R4 | Review the flood warning levels for the village in reach B | Medium | [cost] | Flood agency |

: Recommendations. {#tbl:recommendations}

# Limitations {-}

State the main uncertainties: survey accuracy, roughness values, flood estimates, and the period covered by the data.

# Appendices {-}

List the appendices: survey data, photos, calculations, sediment grain-size curves.

# References
