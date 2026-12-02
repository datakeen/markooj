---
template-name: Case study (flood forecasting and early warning)
template-group: paper
template-description: A case study of one place or event, set up for a basin flood warning system.
title: Flood Forecasting and Early Warning for the [River Name] Basin - A Case Study
author: Your Name
date: 2026-12-02
lang: en-US
keywords: flood forecasting, early warning, Saint-Venant equations, lead time, Nash-Sutcliffe efficiency
abstract: Replace this one-line abstract with the basin, the forecasting chain you built or tested, the flood events used, the skill at each lead time and the main lesson for the warning service.
bibliography: references.bib
---

# Highlights {-}

- Replace each bullet with one finding, under 85 characters.
- A coupled rainfall-runoff and routing model gave 24 h of useful lead time.
- Forecast skill fell quickly beyond 48 h without rainfall forecasts.
- Clear warning levels linked to gauge readings helped local responders.

# Introduction {#sec:intro}

Replace this paragraph with the flood problem in the basin: who lives in the floodplain, recent damaging floods and what warning exists today. Then state the aim of the case study in one or two sentences, for example: "We test how much lead time a simple forecasting chain can give for the town of [name]."

# Study basin {#sec:basin}

Describe the basin: area (km²), main river and tributaries, climate and flood season, land use, dams and barrages, and the gauging and rain-gauge network. A short table of the stations used is helpful.

# Forecasting system {#sec:system}

## Model chain

The diagram below shows the chain from observed and forecast rainfall to a warning message. Edit the boxes to match your own system.

```mermaid
flowchart LR
  A[Rain gauges and radar] --> C[Rainfall-runoff model]
  B[Weather forecast] --> C
  C --> D[Hydraulic routing model]
  E[Upstream gauges] --> D
  D --> F[Forecast stage and discharge]
  F --> G{Above a warning level?}
  G -- Yes --> H[Warning to agencies and public]
  G -- No --> I[Keep watching]
```

*Figure: The forecasting and warning chain.*

Describe the rainfall-runoff model [@beven2012] and how it was calibrated.

## Hydraulic routing

Flood waves in the main river were routed with the one-dimensional Saint-Venant equations [@saintvenant1871; @chow1988]. Continuity is

$$
\frac{\partial A}{\partial t} + \frac{\partial Q}{\partial x} = q_l
$$ {#eq:continuity}

and momentum is

$$
\frac{\partial Q}{\partial t} + \frac{\partial}{\partial x}\left(\frac{Q^2}{A}\right) + g A \left(\frac{\partial y}{\partial x} - S_0 + S_f\right) = 0
$$ {#eq:momentum}

where $A$ is the flow area (m²), $Q$ the discharge (m³/s), $q_l$ the lateral inflow per unit length (m²/s), $y$ the depth (m), $S_0$ the bed slope and $S_f$ the friction slope, here taken from Manning's equation. Describe the cross-sections, boundary conditions and the time step.

## Skill measures

Forecasts were compared with observed discharge using the Nash-Sutcliffe efficiency [@nash1970]:

$$
NSE = 1 - \frac{\sum_{t}\left(Q_{o,t} - Q_{f,t}\right)^2}{\sum_{t}\left(Q_{o,t} - \bar{Q}_o\right)^2}
$$ {#eq:nse}

where $Q_o$ is observed, $Q_f$ is forecast and $\bar{Q}_o$ is the mean observed discharge. Add any other measures you used, such as peak error, timing error, or hit and false-alarm rates.

# Results {#sec:results}

@tbl:skill shows the forecast skill for the test events at each lead time, using @eq:nse.

| Lead time (h) | NSE | Peak discharge error (%) | Peak timing error (h) | Warnings issued on time |
|------:|-----:|------:|------:|:-----:|
| 6  | 0.94 | -4  | 1 | 5 of 5 |
| 12 | 0.89 | -8  | 2 | 5 of 5 |
| 24 | 0.78 | -15 | 3 | 4 of 5 |
| 48 | 0.52 | -27 | 6 | 2 of 5 |

: Forecast skill by lead time for the test events. Sample data: replace with your measurements. {#tbl:skill}

Describe one flood event in detail: the hydrograph, when warnings were issued, and what happened on the ground.

# Discussion {#sec:discussion}

Replace this section with what the case teaches. Discuss the sources of error (rainfall input, rating curves, model structure), the value of ensemble forecasts for showing uncertainty [@cloke2009], and the human side of warnings: who receives them, how they are worded and whether people act on them. Say what could be transferred to other basins.

# Conclusions and recommendations {#sec:conclusions}

List three to five conclusions and practical recommendations for the warning service.

# Data availability {-}

Replace with where the gauge, rainfall and model data can be obtained, and any limits set by the data owners.

# CRediT author contributions {-}

**Your Name:** Conceptualization, Software, Validation, Writing – original draft. **Co-author Name:** Data curation, Writing – review and editing.

# Competing interests {-}

The authors declare no competing interests.

# Acknowledgments {-}

Thank the hydrological and meteorological services that shared data, and the local disaster management staff.

# References
