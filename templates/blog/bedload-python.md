---
template-name: How-to post with code
template-group: blog
template-description: A step-by-step tutorial with runnable code, set up for bedload with Python.
title: Estimate Bedload with Meyer-Peter and Müller in a Few Lines of Python
author: Your Name
date: 2026-12-02
lang: en-US
keywords: bedload, Meyer-Peter and Müller, Shields parameter, Python, numpy, tutorial
bibliography: references.bib
---

*Replace this opening with why a reader would want this, for example: "You have a gravel river, a depth and a slope, and you want a first guess of how much gravel moves in a flood."*

In this post we turn one of the oldest formulas in river engineering into a short Python script. You need Python 3 and numpy, nothing else. It takes about ten minutes.

# What you need

- The median grain size of the bed, $D_{50}$ (m).
- The energy slope $S$ (m/m), often close to the water-surface slope.
- One or more flow depths $h$ (m).
- The width of the channel where the bed is moving, $B$ (m).

# Step 1: How hard does the water push?

For a wide channel, the bed shear stress is $\tau_b = \rho g h S$, with $\rho = 1000$ kg/m³ and $g = 9.81$ m/s². To compare it with the weight of a grain, we use the Shields parameter [@shields1936]:

$$
\theta = \frac{\tau_b}{(\rho_s - \rho)\, g\, D}
$$ {#eq:shields}

where $\rho_s = 2650$ kg/m³ is the density of quartz sediment.

# Step 2: Apply the formula

@meyerpeter1948 fitted their flume data with

$$
q^* = 8\,\left(\theta - 0.047\right)^{3/2}
$$ {#eq:mpm}

When $\theta$ is below 0.047, no bedload is predicted. $q^*$ is dimensionless; to get the volume of gravel per second per meter of width, multiply by $\sqrt{\Delta g D}\,D$, where $\Delta = \rho_s/\rho - 1 = 1.65$.

# Step 3: The code

Copy this into a file called `bedload.py` and run `python bedload.py`.

```python
import numpy as np

# Inputs (SI units). Replace these with your river.
g = 9.81           # gravity, m/s^2
rho = 1000.0       # water density, kg/m^3
rho_s = 2650.0     # sediment density, kg/m^3
D = 0.004          # median grain size D50, m (4 mm gravel)
S = 0.0015         # energy slope, m/m
B = 30.0           # active channel width, m
h = np.array([0.3, 0.6, 0.9, 1.2])  # flow depths to test, m

# 1. Bed shear stress for a wide channel (hydraulic radius ~ depth)
tau_b = rho * g * h * S

# 2. Shields parameter
theta = tau_b / ((rho_s - rho) * g * D)

# 3. Meyer-Peter and Mueller: q* = 8 (theta - 0.047)^(3/2), zero below threshold
excess = np.clip(theta - 0.047, 0.0, None)
q_star = 8.0 * excess**1.5

# 4. Back to dimensional units
Delta = rho_s / rho - 1.0
q_b = q_star * np.sqrt(Delta * g * D) * D   # m^2/s per meter of width
Q_b = q_b * B * rho_s                        # kg/s across the channel

for hi, th, qs, Qb in zip(h, theta, q_star, Q_b):
    print(f"h = {hi:4.1f} m   theta = {th:5.3f}   q* = {qs:6.4f}   bedload = {Qb:7.2f} kg/s")
```

# Step 4: Read the result

The script prints:

```
h =  0.3 m   theta = 0.068   q* = 0.0247   bedload =    2.00 kg/s
h =  0.6 m   theta = 0.136   q* = 0.2137   bedload =   17.29 kg/s
h =  0.9 m   theta = 0.205   q* = 0.5003   bedload =   40.48 kg/s
h =  1.2 m   theta = 0.273   q* = 0.8580   bedload =   69.42 kg/s
```

These are sample inputs, not a real river: replace them with your own. Notice how fast the load grows. Doubling the depth from 0.6 to 1.2 m multiplies the bedload by about four, because of the power of 3/2 in @eq:mpm and the threshold.

# Three things to watch

1. **Near the threshold the answer is fragile.** A small error in slope or depth changes $\theta - 0.047$ a lot, and the load with it.
2. **Use a corrected version if you can.** @wong2006 reanalyzed the original data and suggest $q^* = 3.97\,(\theta - 0.0495)^{3/2}$. Try swapping it in: change the 8.0 and 0.047 in the code.
3. **Real beds are mixtures.** The formula uses one grain size. For armored gravel beds, surface-based methods do better.

# Your turn

*Call to action: replace with an invitation, for example "Run it for your river and tell me in the comments how it compares with your measurements," or a link to the next post in the series.*

# References
