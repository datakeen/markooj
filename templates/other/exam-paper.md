---
template-name: Exam paper with solution key
template-group: other
template-description: An exam with marks per part and a full solution key, set up for open-channel hydraulics.
title: Open-Channel Hydraulics - Midterm Examination
author: Your Name
date: 2026-12-02
lang: en-US
keywords: exam, solution key, open-channel hydraulics, Manning, hydraulic jump
---

**Course:** CE [000] Open-Channel Hydraulics · **Semester:** [Fall 2026] · **Instructor:** Your Name\
**Time allowed:** 90 minutes · **Total marks:** 50

**Instructions**

1. Answer **all four** questions. Marks for each part are shown in square brackets.
2. Show all steps and give units in SI. Take $g = 9.81$ m/s² and $\rho = 1000$ kg/m³.
3. A non-programmable calculator is allowed. A formula sheet is given at the end of the paper.

*How to use this template: replace the questions and numbers with your own, keep the marks in brackets, and update the total. Delete the "Solution key" section (or save a copy without it) before printing the paper for students.*

# Question 1 – Uniform flow (12 marks) {-}

A rectangular concrete channel 5.0 m wide carries water at a uniform depth of 1.20 m. The bed slope is 0.001 and Manning's $n$ is 0.015.

(a) Find the flow area, wetted perimeter and hydraulic radius. **[3]**

(b) Find the discharge with Manning's equation. **[4]**

(c) Find the Froude number and state whether the flow is subcritical or supercritical. **[3]**

(d) Find Chezy's coefficient $C$ for this flow. **[2]**

# Question 2 – Specific energy (12 marks) {-}

A wide rectangular channel carries 2.5 m²/s per meter of width.

(a) Find the critical depth. **[2]**

(b) Find the minimum specific energy. **[2]**

(c) The flow depth at a section is 0.50 m. Find the specific energy and state the type of flow. **[4]**

(d) Find the alternate depth for the specific energy in part (c). **[4]**

# Question 3 – Hydraulic jump (13 marks) {-}

A hydraulic jump forms in a horizontal rectangular stilling basin below a gate. The discharge per unit width is 3.0 m²/s and the depth just before the jump is 0.30 m.

(a) Find the Froude number before the jump. **[3]**

(b) Find the sequent depth after the jump. **[4]**

(c) Find the head loss in the jump and the percentage of the incoming specific energy that is lost. **[4]**

(d) Find the power dissipated per meter of basin width. **[2]**

# Question 4 – Sediment transport (13 marks) {-}

A wide gravel-bed river flows at a depth of 1.5 m on a slope of 0.001. The median grain size is 10 mm and the sediment density is 2650 kg/m³.

(a) Find the bed shear stress. **[3]**

(b) Find the Shields parameter and say whether the bed is moving if the critical value is 0.047. **[4]**

(c) Use the Meyer-Peter and Müller formula to find the bedload rate per meter of width, in m²/s and in kg/(s·m). **[6]**

# Formula sheet {-}

| Quantity | Formula |
|:--|:--|
| Manning | $Q = \frac{1}{n} A R^{2/3} S^{1/2}$ |
| Chezy | $V = C \sqrt{R S}$ |
| Froude number | $Fr = V/\sqrt{g D}$ |
| Specific energy | $E = y + q^2/(2 g y^2)$ |
| Critical depth | $y_c = (q^2/g)^{1/3}$, $E_{min} = 1.5\, y_c$ |
| Sequent depth | $y_2/y_1 = \tfrac12\left(\sqrt{1 + 8 Fr_1^2} - 1\right)$ |
| Head loss in a jump | $\Delta E = (y_2 - y_1)^3/(4 y_1 y_2)$ |
| Shields parameter | $\theta = \tau_b/((\rho_s - \rho) g D)$, $\tau_b = \rho g h S$ |
| Meyer-Peter and Müller | $q^* = 8(\theta - 0.047)^{3/2}$, $q_b = q^* \sqrt{\Delta g D}\, D$, $\Delta = \rho_s/\rho - 1$ |

: Formula sheet. {#tbl:formulas}

*End of the question paper.*

# Solution key {-}

*For the examiner only. Accept answers within about 2 percent caused by rounding. Give method marks for correct steps even if an earlier number is wrong.*

## Question 1

(a) $A = 5.0 \times 1.20 = 6.00$ m²; $P = 5.0 + 2 \times 1.20 = 7.40$ m; $R = 6.00/7.40 = 0.811$ m. **[1 + 1 + 1]**

(b) $Q = \frac{1}{0.015} \times 6.00 \times 0.811^{2/3} \times 0.001^{1/2} = 66.67 \times 6.00 \times 0.870 \times 0.0316 = 11.0$ m³/s. **[2 for the method, 2 for the answer]**

(c) $V = 11.0/6.00 = 1.83$ m/s; $D = y = 1.20$ m; $Fr = 1.83/\sqrt{9.81 \times 1.20} = 1.83/3.43 = 0.53$. $Fr < 1$, so the flow is **subcritical**. **[1 + 1 + 1]**

(d) $C = V/\sqrt{RS} = 1.83/\sqrt{0.811 \times 0.001} = 64.4$ m^1/2^/s (equal to $R^{1/6}/n$). **[2]**

## Question 2

(a) $y_c = (2.5^2/9.81)^{1/3} = (0.637)^{1/3} = 0.860$ m. **[2]**

(b) $E_{min} = 1.5 \times 0.860 = 1.29$ m. **[2]**

(c) $V = 2.5/0.50 = 5.0$ m/s; $E = 0.50 + 5.0^2/(2 \times 9.81) = 0.50 + 1.274 = 1.77$ m. Since $y = 0.50 < y_c = 0.860$ m (or $Fr = 5.0/\sqrt{9.81 \times 0.5} = 2.26 > 1$), the flow is **supercritical**. **[2 + 2]**

(d) Solve $y + 2.5^2/(2 \times 9.81\, y^2) = 1.774$ for the subcritical root: $y = 1.66$ m. Check: $1.658 + 0.3186/2.749 = 1.658 + 0.116 = 1.774$ m. **[2 for the equation, 2 for the answer]**

## Question 3

(a) $V_1 = 3.0/0.30 = 10.0$ m/s; $Fr_1 = 10.0/\sqrt{9.81 \times 0.30} = 10.0/1.716 = 5.83$. **[3]**

(b) $y_2 = 0.30 \times \tfrac12\left(\sqrt{1 + 8 \times 5.83^2} - 1\right) = 0.15 \times (16.52 - 1) = 2.33$ m. **[2 for the method, 2 for the answer]**

(c) $\Delta E = (2.33 - 0.30)^3/(4 \times 0.30 \times 2.33) = 8.36/2.79 = 2.99$ m (2.98 m with unrounded $y_2$). $E_1 = 0.30 + 10.0^2/(2 \times 9.81) = 5.40$ m, so the loss is $2.98/5.40 = 55$ percent. **[2 + 2]**

(d) $P = \rho\, g\, q\, \Delta E = 1000 \times 9.81 \times 3.0 \times 2.98 = 87.8 \times 10^3$ W, about **88 kW per meter** of width. **[2]**

## Question 4

(a) $\tau_b = \rho g h S = 1000 \times 9.81 \times 1.5 \times 0.001 = 14.7$ Pa. **[3]**

(b) $\theta = 14.7/((2650 - 1000) \times 9.81 \times 0.010) = 14.7/161.9 = 0.091$. Since $0.091 > 0.047$, the bed **is moving**. **[3 + 1]**

(c) $q^* = 8 \times (0.091 - 0.047)^{3/2} = 8 \times 0.0439^{1.5} = 0.0736$. **[2]**
$\Delta = 1.65$; $\sqrt{\Delta g D} = \sqrt{1.65 \times 9.81 \times 0.010} = 0.402$ m/s. **[1]**
$q_b = 0.0736 \times 0.402 \times 0.010 = 2.96 \times 10^{-4}$ m²/s. **[2]**
In mass: $2.96 \times 10^{-4} \times 2650 = 0.785$ kg/(s·m). **[1]**

*Total: 12 + 12 + 13 + 13 = 50 marks.*
