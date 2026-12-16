+++
title = "Softmax"
date = 2026-12-17T00:25:00+05:45
summary = "$\\text{softmax}(z)_i = e^{z_i} / \\sum_j e^{z_j}$ turns any list of real scores into positive weights that sum to 1, keeping their order."
aka = ["normalized exponential"]
domain = ["math", "ml"]
related = ["convex-combination", "dot-product", "temperature"]
+++

Example: `softmax([2, 1, 0]) = [0.665, 0.245, 0.090]`. Bigger gaps between scores give a more
peaked result.
