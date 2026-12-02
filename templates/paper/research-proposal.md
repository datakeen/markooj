---
template-name: Research proposal
template-group: paper
template-description: A grant or PhD proposal with aims, method, timeline and budget.
title: Recovery of Post-Confluence Channels After Large Floods - A Research Proposal
author: Your Name
date: 2026-12-02
lang: en-US
keywords: post-confluence channel, river confluence, flood recovery, morphodynamics, momentum ratio
abstract: Replace this one-line summary with the problem, the aim, the approach and the expected outcome in plain words a reviewer from another field can follow.
bibliography: references.bib
---

# Summary {-}

Replace this paragraph (about 200 words) with the proposal in brief. Many funders show only this part to the first reviewers, so make it stand on its own: what the problem is, what you will do, how, and why it matters.

# Background and rationale {#sec:background}

Replace these paragraphs with the case for the work. At a river confluence the tributary and main channel meet in a confluence hydrodynamic zone (CHZ) with a scour hole, bars and a strong shear layer [@best1987; @best1988]. Downstream, the post-confluence channel must carry the combined water and sediment. After a large flood, the bed of this channel can change sharply, and it is not well known how long it takes to recover or what controls the speed of recovery.

Field studies have shown that the flow structure moves with the balance of the two inflows [@rhoads1995]. That balance is measured by the momentum ratio,

$$
M_r = \frac{\rho\, Q_2\, V_2}{\rho\, Q_1\, V_1}
$$ {#eq:momentum}

where $Q$ is discharge (m³/s), $V$ is mean velocity (m/s), and 1 and 2 mark the main channel and the tributary.

State the gap clearly in one sentence, for example: "No study has followed the post-confluence bed through a full cycle of flood damage and recovery."

# Aim and objectives {#sec:aims}

**Aim:** Replace with one sentence, for example "to explain and predict how post-confluence channels recover after large floods."

**Objectives:**

1. Measure bed change in the post-confluence channel of [river] before and after floods.
2. Relate the rate of recovery to $M_r$ from @eq:momentum and to the bed shear stress.
3. Test a morphodynamic model and use it to give guidance to river managers.

# Methods {#sec:methods}

## Field surveys

Describe the site, the survey methods (for example RTK GPS, multibeam or drone photogrammetry for the bed, ADCP for flow), how often you will survey, and how you will sample the bed material.

## Sediment transport

Bed mobility will be expressed with the Shields parameter,

$$
\theta = \frac{\tau_b}{(\rho_s - \rho)\, g\, D_{50}}
$$ {#eq:shields}

and bedload will be estimated with the relation of @wong2006, $q^* = 3.97\,(\theta - 0.0495)^{3/2}$.

## Modeling

Describe the model (for example a 2D depth-averaged morphodynamic model), the calibration data and the scenarios you will run.

## Work packages

```mermaid
flowchart LR
  WP1[WP1 Field surveys] --> WP3[WP3 Modeling]
  WP2[WP2 Sediment sampling] --> WP3
  WP3 --> WP4[WP4 Guidance and outreach]
```

*Figure: Work packages and how they feed each other.*

# Timeline {#sec:timeline}

The project runs for three years. Change the dates and tasks to match your plan.

```mermaid
gantt
  title Project timeline
  dateFormat YYYY-MM-DD
  axisFormat %b %Y
  section WP1 Field surveys
  Site set-up and baseline survey   :wp1a, 2027-01-01, 120d
  Post-flood surveys                :wp1b, after wp1a, 540d
  section WP2 Sediment
  Bed sampling and grain sizes      :wp2a, 2027-03-01, 365d
  section WP3 Modeling
  Model build and calibration       :wp3a, 2027-09-01, 270d
  Scenario runs                     :wp3b, after wp3a, 240d
  section WP4 Outreach
  Papers and guidance note          :wp4a, 2029-01-01, 300d
  Final report                      :milestone, 2029-12-15, 0d
```

*Figure: Gantt chart of the project.*

# Budget {#sec:budget}

@tbl:budget lists the costs. Replace the items, amounts and currency with your own and follow the funder's cost rules.

| Item | Year 1 | Year 2 | Year 3 | Total |
|:--|--:|--:|--:|--:|
| Research assistant (salary) | 18,000 | 18,000 | 18,000 | 54,000 |
| Field equipment (ADCP rental, GPS) | 12,000 | 3,000 | 1,000 | 16,000 |
| Travel to the field site | 2,500 | 2,500 | 1,500 | 6,500 |
| Laboratory analysis of sediment | 1,500 | 1,500 | 500 | 3,500 |
| Computing and software | 1,000 | 1,000 | 500 | 2,500 |
| Publication and conference fees | 0 | 1,500 | 3,000 | 4,500 |
| **Total (USD)** | **35,000** | **27,500** | **24,500** | **87,000** |

: Budget by year in US dollars. Sample data: replace with your own costs. {#tbl:budget}

Add one or two sentences that justify the larger items.

# Expected outcomes and impact {#sec:impact}

List what the project will deliver (data, papers, a model, a guidance note, trained students) and who will use it. Explain the benefit for flood management, river restoration or infrastructure safety.

# Risks and how they will be managed {#sec:risks}

List the main risks (for example no large flood during the project, equipment loss, access to the site) and your plan B for each.

# Ethics and data management {-}

Say how data will be stored, shared and archived, and whether any permits or ethics approvals are needed.

# References
