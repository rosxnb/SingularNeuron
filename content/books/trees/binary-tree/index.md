+++
title = "Binary Tree Structure"
date = 2026-02-21T18:39:16+05:45
description = "Binary Tree Structure"
weight = 30
+++


## Binary Tree Structure

```mermaid
graph TD
    A[" "]
    B[" "]
    C[" "]
    D[" "]
    E[" "]

    A --> B
    A --> C
    B --> D
    B --> E
    C --> F[" "]
```
<br />

A **Binary Tree** is a special case of an N-ary tree where $N = 2$.

Each node can have **at most two children**, commonly referred to as:

- Left child  
- Right child  

```mermaid
graph TD
    A[" "]
    B[" "]
    C[" "]
    D[" "]
    E[" "]

    A --> B
    A --> C
    B --> D
    B --> E
```
<br />

A **Strict Binary Tree** (also called Full Binary Tree) is a binary tree in which every node has either:

- Degree $0$ (leaf), or  
- Degree $2$  

No node is allowed to have exactly one child.

---

## Number of Binary Trees with Unlabelled Nodes

For a given $n$ nodes, the number of distinct **binary tree structures** is:

```math
T(n) = \frac{1}{n+1} {2n \choose n}
```

This is the $n^{th}$ [**Catalan number**](https://cp-algorithms.com/combinatorics/catalan-numbers.html).

{{< callout type="tip" title="Maximum Height Trees" >}}
Among the $T(n)$ possible trees, exactly $2^{n-1}$ trees have maximum height ($h = n - 1$).
{{< /callout >}}

---

## Binary Trees with Labelled Nodes

The Catalan number counts only **structures**.

If nodes are labelled, each structure can be arranged in $n!$ ways.

Therefore,

```math
T(n) = \frac{1}{n+1} {2n \choose n} \cdot n!
```

{{< callout type="note" title="Note" >}}
- Catalan number → counts structures  
- Multiply by $n!$ → counts labelled trees  
{{< /callout >}}

---

## Height vs Number of Nodes

Following calculations apply to normal binary trees and implicitly to strict binary trees as well.
The binary tree don't have to be strict. Analysis of a strict binary tree can be derived looking at
[Analysis of Strict N-ary Tree](../general-tree/#analysis-of-strict-n-ary-tree).

---

### Given height $h$, Find #nodes $n$ in the binary tree

For a binary tree of height $h$:

- **Minimum nodes** (skewed tree):
  ```math
  n_{min} = h + 1
  ```

- **Maximum nodes** (perfect binary tree):
  ```math
  n_{max} = 2^{h+1} - 1
  ```

Hence,

```math
h + 1 \leq n \leq 2^{h+1} - 1
```

---

### Given #nodes $n$, Find $h$ of binary tree

For a binary tree with $n$ nodes:

- **Minimum height** (most balanced case):
  ```math
  h_{min} = \left\lceil \log_2(n + 1) \right\rceil - 1
  ```

- **Maximum height** (completely skewed):
  ```math
  h_{max} = n - 1
  ```

Thus,

```math
\left\lceil \log_2(n + 1) \right\rceil - 1 \leq h \leq n - 1
```

---

{{< callout type="note" title="Key Insight" >}}

- Maximum height → tree behaves like a linked list.  
- Minimum height → tree is as balanced as possible.  
- Maximum nodes for height $h$ follow geometric progression:

  ```math
  1 + 2 + 4 + \dots + 2^h = 2^{h+1} - 1
  ```

{{< /callout >}}
