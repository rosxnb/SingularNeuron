+++
title = "Matrix product"
date = 2026-12-17T00:25:00+05:45
summary = "$(a \\times b)(b \\times c) = (a \\times c)$; entry $i,j$ is the [dot product](g:dot-product) of row $i$ of the left matrix with column $j$ of the right."
aka = ["matrix multiplication"]
domain = ["math"]
related = ["dot-product"]
+++

{{< context "/books/nlp/transformer" >}}
Row $i$ of $XW$ is $x_iW$: *multiplying on the right transforms each token separately.*
$XX^\top$ contains every pairwise [dot product](g:dot-product), $(XX^\top)_{ij} = x_i \cdot x_j$.
{{< /context >}}
