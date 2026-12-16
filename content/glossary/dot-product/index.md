+++
title = "Dot product"
date = 2026-12-17T00:25:00+05:45
summary = "$a \\cdot b = \\sum_i a_i b_i = \\lVert a \\rVert \\, \\lVert b \\rVert \\cos \\theta$: a single number that measures how much two vectors point the same way."
aka = ["inner product", "scalar product"]
domain = ["math"]
related = ["matrix-product", "softmax"]
+++

Large and positive when the vectors point the same way, near 0 when they are unrelated (orthogonal),
negative when they are opposed.

{{< context "/books/nlp/transformer" >}}
Attention uses it as a **similarity score**.
{{< /context >}}
