---
template-name: Field notes post
template-group: blog
template-description: A first-person story from the field, set up for a day measuring flow at a confluence.
title: Field Notes - A Day Measuring Flow Where Two Rivers Meet
author: Your Name
date: 2026-12-02
lang: en-US
keywords: fieldwork, ADCP, river confluence, discharge measurement, field notes
---

*How to use this template: tell the day in time order, with short time stamps. Keep it personal and concrete (what you saw, heard, got wrong). Replace every paragraph and every time with your own day.*

**06:00.** Replace with how the day started. For example: the alarm, the weather forecast checked one last time, the truck loaded the night before with the ADCP, the GPS base station, two life jackets and far too many snacks.

**07:30. Arrival at the confluence.** Describe the site as you first saw it: the color of each river, the line where they meet, the sound, the banks. Readers love this part, so give them one or two sharp details.

# The plan for the day

We wanted to measure the discharge and velocity in each river just above the junction and along five cross-sections through the confluence hydrodynamic zone. From the discharges $Q$ and mean velocities $V$ we can work out the momentum ratio, $M_r = (\rho Q_2 V_2)/(\rho Q_1 V_1)$, which tells us which river is "winning" today.

```mermaid
flowchart LR
  A[Tributary section] --> C[Five sections through the confluence]
  B[Main river section] --> C
  C --> D[Downstream section]
  D --> E[Back to the truck to check data]
```

*Figure: The order of the measurements.*

**08:15. Setting up.** Replace with the set-up: mounting the ADCP on its float or boat, calibrating the compass, setting up the GPS base, safety briefing. Mention anything that went wrong (it always does).

**09:00. First transect, the tributary.** Describe what the instrument showed and how it felt to be on the water.

**11:30. Into the confluence.** Describe the shear layer, the eddies, the slow water behind the downstream corner, and the deep scour hole showing up on the screen.

| Section | Discharge (m³/s) | Mean velocity (m/s) | Max depth (m) |
|:--|--:|--:|--:|
| Main river (1) | 42.0 | 0.85 | 2.1 |
| Tributary (2) | 18.0 | 1.10 | 1.4 |
| Downstream | 60.5 | 0.95 | 3.6 |

: The day's numbers. Sample data: replace with your measurements. {#tbl:day}

With these sample numbers, $M_r = (18.0 \times 1.10)/(42.0 \times 0.85) \approx 0.55$, so the main river still dominated. The downstream discharge is within 1 percent of the sum of the two inflows, a good check on the measurements.

**13:00. Lunch on the gravel bar.** A short, human moment: what you ate, what you talked about, what the local people asked you.

**15:00. The thing that went wrong.** Every field day has one. Replace with yours and how you fixed it.

**17:30. Packing up.** Describe the first look at the data and the drive home.

# What I learned

List two or three lessons, scientific or practical. For example:

- The shear layer moved several meters during the day as the tributary dropped.
- Always bring a spare battery for the GPS.
- Local fishers knew exactly where the deepest hole was before we measured it.

*Call to action: replace with an invitation, for example "Questions about fieldwork? Ask in the comments," or a link to the paper that will come from this data.*
