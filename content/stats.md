## @Q stats-01 | Statistics & Data Analytics | descriptive | 20 | Simple linear regression: advertising vs sales
### Question
A shop records advertising spend (X, in Rs. thousand) and weekly sales (Y, in units) for 5 weeks: (1, 12), (2, 15), (3, 19), (4, 22), (5, 27). (a) Compute the means X̄ and Ȳ. (b) Compute Σ(Xi − X̄)(Yi − Ȳ) and Σ(Xi − X̄)². (c) Compute the slope β₁. (d) Compute the intercept β₀ = Ȳ − β₁X̄. (e) State the best-fit line equation and interpret the slope. (f) Predict the weekly sales when Rs. 6 thousand is spent on advertising. (g) Compute the predicted value and the residual for week 5.
### Answer
**(a) Means.** X̄ = (1+2+3+4+5)/5 = 15/5 = **3**; Ȳ = (12+15+19+22+27)/5 = 95/5 = **19**.

**(b) Sums of products and squares**
| X | Y | X−X̄ | Y−Ȳ | (X−X̄)(Y−Ȳ) | (X−X̄)² |
|---|---|---|---|---|---|
| 1 | 12 | −2 | −7 | 14 | 4 |
| 2 | 15 | −1 | −4 | 4 | 1 |
| 3 | 19 | 0 | 0 | 0 | 0 |
| 4 | 22 | 1 | 3 | 3 | 1 |
| 5 | 27 | 2 | 8 | 16 | 4 |
| | | | **Σ** | **37** | **10** |

**(c) Slope.** β₁ = Σ(X−X̄)(Y−Ȳ) / Σ(X−X̄)² = 37/10 = **3.7**.

**(d) Intercept.** β₀ = Ȳ − β₁X̄ = 19 − 3.7×3 = 19 − 11.1 = **7.9**.

**(e) Best-fit line.** **Ŷ = 7.9 + 3.7X**. Interpretation: each additional Rs. 1 thousand spent on advertising is associated with an average increase of about **3.7 units** of weekly sales. The intercept 7.9 is the predicted sales with zero advertising.

**(f) Prediction at X = 6.** Ŷ = 7.9 + 3.7×6 = 7.9 + 22.2 = **30.1 units** (about 30 units). This is a mild extrapolation beyond the observed range (1–5), so treat it with some caution.

**(g) Week 5.** Predicted Ŷ = 7.9 + 3.7×5 = 7.9 + 18.5 = **26.4**. Residual = actual − predicted = 27 − 26.4 = **+0.6** (the model slightly under-predicted).

**Check.** The residuals of all five weeks should sum to 0: (12−11.6) + (15−15.3) + (19−19) + (22−22.7) + (27−26.4) = 0.4 − 0.3 + 0 − 0.7 + 0.6 = 0 ✓.

## @Q stats-02 | Statistics & Data Analytics | descriptive | 20 | Correlation and MLR assumptions
### Question
(a) (i) State the formula and range of the Pearson correlation coefficient r. (ii) Explain what r = +1, r = −1 and r = 0 each mean. (iii) A dataset gives r = 0; does this necessarily mean X and Y are independent? Explain. (b) (i) State the five assumptions of MLR. (ii) Explain what "no multicollinearity" means, in your own words. (iii) A model includes both "temperature in Celsius" and "temperature in Fahrenheit" as two separate predictors. Explain why this would violate the no-multicollinearity assumption.
### Answer
**(a)(i) Formula and range**
r = Σ(Xi − X̄)(Yi − Ȳ) / √[ Σ(Xi − X̄)² · Σ(Yi − Ȳ)² ] = Cov(X,Y) / (σX σY).
Range: **−1 ≤ r ≤ +1**. It is unit-free and measures the strength and direction of the **linear** relationship only.

**(a)(ii) Meaning**
- **r = +1**: perfect positive linear relationship; all points lie on an upward-sloping straight line.
- **r = −1**: perfect negative linear relationship; all points lie on a downward-sloping line.
- **r = 0**: no *linear* relationship; the scatter shows no straight-line trend.

**(a)(iii) Does r = 0 mean independence? No.** Independence implies r = 0, but the converse is false because r detects only linear association. Example: X = −2, −1, 0, 1, 2 and Y = X² = 4, 1, 0, 1, 4. Here Y is completely determined by X, yet Σ(X−X̄)(Y−Ȳ) = 0 so r = 0. (Only for jointly normal variables does zero correlation imply independence.)

**(b)(i) Five assumptions of multiple linear regression**
1. **Linearity**: Y is a linear function of the predictors (linear in parameters).
2. **Independence** of errors (no autocorrelation).
3. **Homoscedasticity**: constant variance of errors across fitted values.
4. **Normality** of the error terms (residuals).
5. **No multicollinearity**: predictors are not highly correlated with each other.

**(b)(ii) No multicollinearity (in simple words).** Each predictor should bring its own independent information. If one predictor can be (almost) predicted from the others, the model cannot separate their individual effects, so coefficients become unstable, have huge standard errors and may flip sign. It is detected with correlation matrices, VIF (VIF > 5–10 is a warning) or tolerance.

**(b)(iii) Celsius and Fahrenheit.** F = 1.8·C + 32 is an exact linear function, so the two columns have correlation **r = 1** (perfect multicollinearity). One variable adds no new information; the matrix XᵀX becomes singular (not invertible), so the OLS coefficients cannot be uniquely estimated. Fix: keep only one of the two temperature variables.

## @Q stats-03 | Statistics & Data Analytics | descriptive | 15 | Visualisation functions, scatter plot and heatmap
### Question
Proportions, Relations, Hierarchy, Correlation, Location, Distribution, Patterns. (a) Choose three of these functions, state one suitable technique for each, and explain in one sentence why that technique suits that function. (b) A scatter plot is used to reveal linear, non-linear or no relationship between two continuous variables and to spot outliers, while a heatmap encodes a two-dimensional table of values by colour intensity to reveal patterns and hot/cold spots. Design one original example scenario for each plot type and justify why that technique fits your scenario.
### Answer
**(a) Function → technique → reason (three chosen)**
| Function | Technique | Why it suits |
|---|---|---|
| **Proportions** | Pie / donut chart (or 100% stacked bar) | Each slice's angle/area shows a part's share of a whole that sums to 100%. |
| **Distribution** | Histogram (or box plot) | Bins show how values spread, their centre, skew and outliers for one variable. |
| **Location** | Choropleth / geographic map | Colour-coding regions by value keeps the spatial position, which is the point of the data. |

*Other pairings, for reference:* Relations → scatter plot or network graph; Hierarchy → treemap / dendrogram / sunburst; Correlation → scatter plot or correlation heatmap; Patterns → line chart (trend over time) or heatmap.

**(b) Scenario 1: scatter plot.** *A college analyses 200 students: daily study hours (X) vs exam score (Y).* Both variables are continuous and the question is whether more study goes with higher marks. Each student is one point, so the cloud shows whether the relation is linear (upward trend), non-linear (scores flatten after 6 hours) or absent, and an outlier (10 hours, low score) is visible immediately. A fitted line and r can then be added.

**Scenario 2: heatmap.** *A food-delivery company wants to know when orders peak:* rows = days of the week (Mon–Sun), columns = hours (0–23), cell value = number of orders, shown by colour intensity. The data is a two-dimensional table of counts, and the goal is spotting patterns: dark cells reveal hot spots (Friday and Saturday 7–9 pm), pale cells show cold spots (weekday mornings), which guides rider scheduling and promotions. A scatter plot cannot show this because the "variables" are categorical grids.

## @Q stats-04 | Statistics & Data Analytics | descriptive | 20 | Normal equations and degrees of freedom
### Question
(a) (i) State the normal equations obtained by setting the partial derivatives of SSE with respect to β₀ and β₁ to zero. (ii) Explain, in your own words, why setting these partial derivatives to zero is the correct approach to minimise SSE. (iii) Explain what would happen to the SSE if β₀ and β₁ were NOT chosen to satisfy these normal equations, compared with the OLS solution. (b) Explain the meaning of the degrees-of-freedom formulas: (i) for the test of independence, df = (rows − 1) × (columns − 1) — explain why 1 is subtracted from each dimension; (ii) for the goodness-of-fit test, df = (categories − 1) — explain why only 1 is subtracted.
### Answer
**(a)(i) Normal equations.** SSE = Σ(yᵢ − β₀ − β₁xᵢ)².
- ∂SSE/∂β₀ = −2Σ(yᵢ − β₀ − β₁xᵢ) = 0 ⇒ **Σy = nβ₀ + β₁Σx**
- ∂SSE/∂β₁ = −2Σxᵢ(yᵢ − β₀ − β₁xᵢ) = 0 ⇒ **Σxy = β₀Σx + β₁Σx²**

Solving: β₁ = [nΣxy − ΣxΣy] / [nΣx² − (Σx)²] and β₀ = ȳ − β₁x̄.

**(a)(ii) Why set derivatives to zero.** SSE is a function of the two unknowns β₀, β₁. It is a quadratic "bowl" (convex paraboloid) because it is a sum of squares, so it has no maxima and exactly one lowest point when the x values are not all equal. At the bottom of a bowl the slope in every direction is zero, so solving ∂SSE/∂β₀ = ∂SSE/∂β₁ = 0 finds that unique minimum. (The second derivatives 2n and 2Σx² are positive, confirming a minimum.)

**(a)(iii) If not satisfied.** Any other (β₀, β₁) is a point away from the bottom of the bowl, so **SSE would be larger** than the OLS minimum: the line fits the data worse, residuals no longer sum to zero and are correlated with x, and predictions are less accurate. OLS gives the smallest possible SSE among all straight lines.

**(b)(i) Test of independence: df = (r − 1)(c − 1).** In an r × c contingency table the expected frequencies must reproduce the fixed **row totals and column totals**. Once you fill any (r − 1) rows and (c − 1) columns freely, the last row and last column cells are forced by the totals. Hence only (r − 1)(c − 1) cells are free. Example: a 3 × 4 table has (2)(3) = 6 degrees of freedom.

**(b)(ii) Goodness of fit: df = k − 1.** There is one constraint: the observed (and expected) frequencies of the k categories must add up to the same total n. After choosing k − 1 category counts, the last is determined by subtraction. (If the hypothesised distribution needs m parameters estimated from the data, df = k − 1 − m.) Example: a die with 6 faces has df = 5.

## @Q stats-05 | Statistics & Data Analytics | descriptive | 15 | Study hours and attendance
### Question
A student dataset records, for five students (101–105): Study_Hours = 2, 5, 1, 3, 0 and Attendance (%) = 75, 90, 60, 80, 50, with actual outcome Pass = Yes, Yes, No, Yes, No respectively. (a) Compute the mean and the range of Study_Hours. (b) Compute the mean and the range of Attendance (%). (c) For each student, state whether their Study_Hours and Attendance (%) are both above their respective means, both below, or mixed. (d) Based only on Study_Hours and Attendance (%) (not the actual Pass column), identify the two students you would predict are most likely to have Pass = "No". Compare your prediction to the actual Pass values and comment on whether the pattern holds.
### Answer
**(a) Study_Hours.** Mean = (2+5+1+3+0)/5 = 11/5 = **2.2 hours**. Range = max − min = 5 − 0 = **5**.

**(b) Attendance.** Mean = (75+90+60+80+50)/5 = 355/5 = **71 %**. Range = 90 − 50 = **40 percentage points**.

**(c) Comparison with the means (2.2 h and 71 %)**
| Student | Study_Hours | vs 2.2 | Attendance | vs 71 | Position |
|---|---|---|---|---|---|
| 101 | 2 | below | 75 | above | **Mixed** |
| 102 | 5 | above | 90 | above | **Both above** |
| 103 | 1 | below | 60 | below | **Both below** |
| 104 | 3 | above | 80 | above | **Both above** |
| 105 | 0 | below | 50 | below | **Both below** |

**(d) Prediction.** The two students below average on both measures are **103 and 105**, so they are the most likely "No". Actual outcomes: 103 = No, 105 = No, while 101 (mixed) = Yes and 102, 104 = Yes. The prediction matches **all five** actual results, so the pattern (higher study hours and attendance go with passing) holds in this data. Caveat: with only five students this is an observation, not proof; a larger sample and a model (e.g. logistic regression) are needed to generalise.

## @Q stats-06 | Statistics & Data Analytics | descriptive | 20 | Exit poll, inference, Cov(X,X)=Var(X)
### Question
(a) An exit poll surveys 2,000 voters: 920 say they voted for Party A, 780 for Party B and 300 for other parties. (i) Compute the sample proportion for each group. (ii) State which of these is a statistic and what parameter it estimates. (iii) Predict the winner of the election. (iv) Explain how this follows the four-step workflow of inferential statistics, and why the prediction is an estimate rather than a certainty. (b) Explain the relationship between Cov(X, X) and Var(X). Then, for the dataset X = [5, 8, 11] with mean 8, compute Cov(X, X) directly using the covariance formula, and verify that it equals Var(X) computed independently.
### Answer
**(a)(i) Sample proportions** p̂ = count / 2000
- Party A: 920/2000 = **0.46 (46 %)**
- Party B: 780/2000 = **0.39 (39 %)**
- Others: 300/2000 = **0.15 (15 %)** (sum = 1.00 ✓)

**(a)(ii)** Each p̂ is a **statistic** (a number computed from the sample). Each estimates the corresponding **population parameter**, the true proportion p of *all* voters who voted for that party (e.g. p̂_A estimates p_A).

**(a)(iii) Prediction.** Party A leads with 46 % against 39 %, so the poll predicts **Party A** to win the popular vote. Precision check: SE(p̂_A) = √(0.46×0.54/2000) ≈ 0.011, so the 95 % margin of error ≈ ±2.2 %, i.e. A is roughly 43.8 %–48.2 %, which stays above B's range (≈ 36.8 %–41.2 %).

**(a)(iv) Four-step workflow (as commonly taught)**
1. **Define population and take a sample**: all voters → 2,000 exit-poll voters.
2. **Compute sample statistics**: p̂_A = 0.46, p̂_B = 0.39, p̂_other = 0.15.
3. **Infer about the population parameters**: use the statistics (with margin of error) to estimate p_A, p_B.
4. **Draw a conclusion / prediction**: Party A is likely to win.

It is an **estimate, not a certainty** because a sample is only part of the population (sampling error), respondents may misreport or the sample may be biased (non-response, constituency mix), and conclusions carry a confidence level (e.g. 95 %), not 100 %.

**(b) Relationship.** Cov(X,Y) = E[(X − μX)(Y − μY)]. Putting Y = X gives Cov(X,X) = E[(X − μ)²] = **Var(X)**. So variance is the covariance of a variable with itself.

**Computation.** X = [5, 8, 11], mean = 8; deviations = −3, 0, 3.
- Σ(xᵢ − x̄)(xᵢ − x̄) = 9 + 0 + 9 = **18**
- Population version: Cov(X,X) = 18/3 = **6**; sample version: 18/(3−1) = **9**.

**Independent variance.** Var(X) = Σ(xᵢ − x̄)²/n = (9+0+9)/3 = **6** (population) and /(n−1) = **9** (sample). Using the shortcut E[X²] − μ² = (25+64+121)/3 − 64 = 70 − 64 = 6 ✓. Both Cov(X,X) and Var(X) match under the same divisor, which verifies the relationship.

## @Q stats-07 | Statistics & Data Analytics | descriptive | 15 | z-score and normal probability
### Question
Explain the concept of a z-score and its significance in the normal distribution. Derive the z-score transformation and explain how it converts a normal random variable into a standard normal variable. The scores of students in an examination are normally distributed with mean 70 and standard deviation 10. Find the z-score corresponding to a score of 85 and calculate the probability that a randomly selected student scores above 85.
### Answer
**Concept.** A z-score states how many standard deviations a value lies from the mean: **z = (x − μ)/σ**. Positive z is above the mean, negative below, 0 at the mean.

**Significance**
- Makes values on different scales comparable (marks vs height).
- Lets every normal distribution be handled with *one* table, the standard normal table.
- Identifies outliers (|z| > 3), and underlies percentiles, confidence intervals and hypothesis tests. Empirical rule: 68 % within |z| ≤ 1, 95 % within 1.96, 99.7 % within 3.

**Derivation.** Let X ~ N(μ, σ²) with density f(x) = (1/(σ√2π)) e^{−(x−μ)²/(2σ²)}. Define Z = (X − μ)/σ.
- Mean: E[Z] = (E[X] − μ)/σ = 0.
- Variance: Var(Z) = Var(X)/σ² = 1.
- Distribution: P(Z ≤ z) = P(X ≤ μ + σz) = ∫ from −∞ to μ+σz of f(x)dx. Substitute x = μ + σt (dx = σ dt): = ∫ from −∞ to z of (1/√2π) e^{−t²/2} dt, which is the CDF Φ(z) of N(0,1).
A linear transformation of a normal variable is normal, so **Z ~ N(0, 1)**.

**Numerical part.** μ = 70, σ = 10, x = 85.
- z = (85 − 70)/10 = **1.5**.
- From tables Φ(1.5) = 0.9332.
- P(X > 85) = P(Z > 1.5) = 1 − 0.9332 = **0.0668 ≈ 6.68 %**.

**Interpretation.** About 6.7 % of students (roughly 1 in 15) score above 85; a score of 85 is 1.5 standard deviations above the class average.

## @Q stats-08 | Statistics & Data Analytics | descriptive | 20 | Stratified sampling and linearisation
### Question
(a) A college has 1,800 arts, 1,200 science and 600 commerce students. (i) Define sampling and state the Population → Sample → Statistic → Parameter relationship. (ii) A proportional stratified sample of 120 students is required; how many should be chosen from each stream? (iii) The sample mean daily study hours are 3.2 (arts), 4.0 (science) and 2.5 (commerce). Estimate the mean daily study hours of all students. (iv) State which quantity in (iii) is a statistic and which is the parameter being estimated. (b) A model is believed to follow the reciprocal form xy = β₀ + β₁x. The data are: (x = 1, y = 7), (x = 2, y = 5), (x = 4, y = 4), (x = 8, y = 3.5). (i) Verify that xy = β₀ + β₁x holds for β₀ = 4, β₁ = 3 by checking each data point. (ii) Apply the substitution X = 1/x to compute X for each data point. (iii) State the linearised model y = β₀·X + β₁ to be fitted.
### Answer
**(a)(i) Sampling.** Sampling is selecting a subset of a population to study, because measuring everyone is costly or impossible. Relationship: the **population** (all students) has a fixed **parameter** (e.g. true mean μ); we draw a **sample**, calculate a **statistic** (e.g. sample mean x̄) from it, and use the statistic to **estimate the parameter**: Population → Sample → Statistic → (estimates) Parameter.

**(a)(ii) Proportional allocation.** Total N = 1800 + 1200 + 600 = 3600; sampling fraction = 120/3600 = 1/30.
- Arts: 1800/30 = **60**
- Science: 1200/30 = **40**
- Commerce: 600/30 = **20** (60 + 40 + 20 = 120 ✓)

**(a)(iii) Estimated overall mean (weighted by stream size)**
x̄ = (1800×3.2 + 1200×4.0 + 600×2.5)/3600 = (5760 + 4800 + 1500)/3600 = 12060/3600 = **3.35 hours/day**.
(An unweighted average of 3.2, 4.0, 2.5 would give 3.23, which is wrong because the streams have different sizes.)

**(a)(iv)** The stream sample means (3.2, 4.0, 2.5) and the combined estimate **3.35 h** are **statistics** (computed from the sample). The **parameter** being estimated is the true mean daily study hours of **all 3,600 students (μ)**.

**(b)(i) Verification with β₀ = 4, β₁ = 3 (RHS = 4 + 3x)**
| x | y | xy | 4 + 3x | Holds? |
|---|---|---|---|---|
| 1 | 7 | 7 | 7 | ✓ |
| 2 | 5 | 10 | 10 | ✓ |
| 4 | 4 | 16 | 16 | ✓ |
| 8 | 3.5 | 28 | 28 | ✓ |

**(b)(ii) Substitution X = 1/x:** x = 1, 2, 4, 8 gives **X = 1, 0.5, 0.25, 0.125**.

**(b)(iii) Linearisation.** Divide xy = β₀ + β₁x by x: y = β₀(1/x) + β₁, so **y = β₀·X + β₁** with X = 1/x. This is a straight line in (X, y): slope β₀ and intercept β₁, so ordinary least squares can be applied to the pairs (X, y). Check: y = 4X + 3 gives 7, 5, 4, 3.5 ✓.

## @Q stats-09 | Statistics & Data Analytics | descriptive | 15 | Classical vs empirical probability, CDF
### Question
(a) Compare the classical and empirical methods of determining probability: define each, state the type of scenario each is used for, and give one worked example of each (for example, using a coin). (b) Apply the concept of the Cumulative Distribution Function (CDF) to determine the probability that a randomly chosen continuous random variable is less than or equal to a specific value. Provide an example to illustrate your explanation.
### Answer
**(a) Classical (theoretical / a priori) probability**
- *Definition*: P(A) = number of favourable outcomes / total number of **equally likely** outcomes.
- *Used when*: the sample space is known and outcomes are symmetric (fair coin, fair die, cards), no experiment needed.
- *Example*: fair coin, P(Head) = 1/2 = 0.5; for a die, P(even) = 3/6 = 0.5.

**Empirical (experimental / relative-frequency) probability**
- *Definition*: P(A) ≈ number of times A occurred / total number of trials.
- *Used when*: outcomes are not known to be equally likely or the process is complex (a possibly biased coin, defect rates, weather, customer behaviour).
- *Example*: a coin is tossed 500 times and lands heads 262 times, so P(Head) ≈ 262/500 = 0.524. By the Law of Large Numbers the estimate approaches the true value as trials increase.

| | Classical | Empirical |
|---|---|---|
| Basis | Reasoning about symmetry | Observed data |
| Needs experiment? | No | Yes |
| Result | Exact | Approximate, improves with more trials |
| Assumption | Equally likely outcomes | Repeatable trials |

**(b) CDF for a continuous variable.** F(x) = P(X ≤ x) = ∫ from −∞ to x of f(t) dt, where f is the probability density function. F is non-decreasing, runs from 0 to 1, and for a continuous variable P(X = x) = 0, so P(X ≤ x) = P(X < x). Also P(a < X ≤ b) = F(b) − F(a).

*Example (exponential, waiting time with rate λ = 0.5 per minute):* f(t) = 0.5e^{−0.5t}, so F(x) = 1 − e^{−0.5x}. The probability that the waiting time is at most 2 minutes is P(X ≤ 2) = F(2) = 1 − e^{−1} = 1 − 0.3679 = **0.6321**. *Simple alternative:* X ~ Uniform(0,10): F(4) = 4/10 = 0.4.

## @Q stats-10 | Statistics & Data Analytics | descriptive | 20 | SLR assumptions and ANOVA
### Question
(a) (i) State the four assumptions of simple linear regression. (ii) Explain, in your own words, what homoscedasticity means. (iii) Explain what could go wrong with the model's reliability if the homoscedasticity assumption were violated (i.e. if the variance of errors changed substantially across different values of X). (b) (i) Define the dependent and independent variables in ANOVA, noting that the independent variable must have at least three categories. (ii) A study investigates whether the choice of one of four fertilisers affects crop yield; identify the dependent and independent variables. (iii) Explain why this study calls for ANOVA rather than a simple t-test.
### Answer
**(a)(i) Four assumptions of simple linear regression (LINE)**
1. **L**inearity: the mean of Y is a straight-line function of X.
2. **I**ndependence: the errors are independent of each other (no autocorrelation).
3. **N**ormality: the errors are normally distributed with mean 0.
4. **E**qual variance (**homoscedasticity**): the error variance is constant for all X.

**(a)(ii) Homoscedasticity.** "Same scatter everywhere": the spread of the points around the regression line is about the same whether X is small or large. In a residual-vs-fitted plot it looks like an even horizontal band. (Opposite: heteroscedasticity, a funnel shape.)

**(a)(iii) If violated.**
- OLS coefficients remain unbiased but are **no longer efficient** (not the minimum-variance estimates).
- The usual **standard errors are wrong** (often too small), so t-tests, p-values and confidence intervals become unreliable, with false "significant" results.
- **Prediction intervals** are too wide in some regions and too narrow in others, so the model's stated precision cannot be trusted.
Remedies: transform Y (log or square-root), use weighted least squares or robust standard errors; detect with residual plots or the Breusch–Pagan test.

**(b)(i) ANOVA variables.** The **dependent variable** is the continuous numerical outcome being measured. The **independent variable (factor)** is a categorical variable whose groups (levels) are compared; for ANOVA it has **three or more** categories. ANOVA tests H₀: all group means are equal against H₁: at least one mean differs, using the F-ratio = (between-group variance)/(within-group variance).

**(b)(ii) Fertiliser study.** Dependent variable: **crop yield** (e.g. kg per plot). Independent variable: **type of fertiliser**, with four levels (A, B, C, D).

**(b)(iii) Why ANOVA, not a t-test.** A t-test compares only **two** means. Comparing four groups with t-tests needs C(4,2) = 6 pairwise tests; each at α = 0.05 inflates the overall chance of a false positive to 1 − 0.95⁶ ≈ **26.5 %**. ANOVA tests all four means in **one** F-test, keeping α at 5 %. If it is significant, post-hoc tests (e.g. Tukey's HSD) show which fertilisers differ.
