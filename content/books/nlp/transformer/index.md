+++
title = "Transformer"
date = 2026-11-22
description = "Transformer archetecture as originally introduced in paper 'Attention is all you need'."
weight = 30
part = "Neural models"
+++


## Glossary

### Notation used throughout

 Symbols            | Description
--------------------|------------------------------------------------------------------------------------------
 $n, m$             | number of tokens (decoder / query side $(n)$, encoder / source side $(m)$)               
 $\mathcal{v}$      | set of all possible tokens
 $d_{\text{model}}$ | width of every token vector flowing between layers ($d$ for short)                       
 $d_k, d_v$         | width of a query/key vector, width of a value vector                                     
 $H$                | number of attention heads; with $d_k = d_v = d/H$                                        
 softmax            | always applied *row-wise*: each row of a score matrix becomes a probability distribution 
 $(a × b)$          | a matrix with $a$ rows and $b$ columns                                                   

### Mathematics Refresher

Topics           | Explanation   
---------------- | ---------------------------------------------------------------------------------------------
Dot product      | $a \cdot b = \sum_i a_i b_i = \lVert a \rVert \, \lVert b \rVert \cos \theta$. Large and positive when the vectors point the same way, near 0 when unrelated (orthogonal), negative when opposed. Attention uses it as a **similarity score**.                                                                
Matrix product   | $(a \times b)(b \times c) = (a \times c)$; entry $i,j$ is the dot product of row $i$ of the left matrix with column $j$ of the right. Row $i$ of $XW$ is $x_iW$: *multiplying on the right transforms each token separately.* $XX^\top$ contains every pairwise dot product, $(XX^\top)_{ij} = x_i \cdot x_j$.
Softmax          | $\text{softmax}(z)_i = e^{z_i} / \sum_j e^{z_j}$ turns any list of real scores into positive weights that sum to 1, keeping their order. Example: `softmax([2, 1, 0]) = [0.665, 0.245, 0.090]`. Bigger gaps between scores give a more peaked result.                                                         
Weighted average | $\sum_j w_j v_j$ with $w_j \ge 0$, $\sum_j w_j = 1$ (a **convex combination**). With softmax weights it blends vectors, favouring the high-scoring ones.                                                                                                                                                        

## Text to Embeddings

Text is converted to sequence of tokens (e.g., via BPE or SentencePiece). Each token has an ID
which is used to retrieve embeddings for that token.

Initially, the embedding matrix $E \in \mathbb{R}^{|\mathcal{V}|, d_{\text{model}}}$ is randomly
initialized and learned via backpropagation during training. However, it remains a static, context-free
dictionary; training merely optimizes each row to be the best generic "seed" – a blend of all the
meanings a token takes on in training data.

To achieve context-aware embedding representation, these static seed vectors are stacked into a matrix and
passed through the Transformer layers, which dynamically mixes information from surrounding tokens based on
the specific sentence.

A sentence of $n$ tokens becomes a matrix by stacking the vectors as rows. Consider following sentence:
> The cat sat

token | id | embedding retrieved from $E$
----- | -- | ----------------------------
the   | 0  | `[ 0.1, −0.3, 0.7, 0.0]`    
cat   | 1  | `[ 0.9, 0.4, −0.2, 0.5]`    
sat   | 2  | `[−0.4, 0.8, 0.1, 0.6]`    


```math
X = \begin{bmatrix} \text{---}\ x_1\ \text{---} \\
                    \text{---}\ x_2\ \text{---} \\
                    \text{---}\ x_3\ \text{---}
    \end{bmatrix}
  = \begin{bmatrix} 0.1 & -0.3 & 0.7 & 0.0 \\
                    0.9 & 0.4 & -0.2 & 0.5 \\
                    -0.4 & 0.8 & 0.1 & 0.6
    \end{bmatrix}
\in \mathbb{R}^{n \times d_{\text{model}}} = \mathbb{R}^{3 \times 4}.
```

Tokens are **rows**. Projections multiply on the right, $Q = XW_Q$, so a weight matrix has shape
(input width × output width). Projections are explained later.

{{< callout type="tip" title="Transformer is an context-aware embedder" >}}
A Transformer is a machine for turning these static, context-free vectors into contextual ones,
where each token's vector also carries the information from the rest of the sentence that it needs.
{{< /callout >}}


## Building Attention from Intuition: Queries, Keys, and Values

Consider the sentence:

> The animal didn't cross the street because it was too tired.

To understand `it`, a reader must connect it to `animal`. Change `tired` to `wide` and `it` now means
`street`. So which words provide context depends on the words themselves. We need a mechanism in which
each token decides, based on content, which other tokens to draw information from.

### Attempt 1: average the sentence, weighted by similarity

Give token $i$ a new vector that is a [weighted average](g:convex-combination) of all token vectors with weights representing
how similar each is to $x_i$.

```math
y_i = \sum_{j=1}^{n} w_{ij} \, x_j,
\qquad
w_{ij} = \frac{e^{x_i \cdot x_j}}{\sum_{j'} e^{x_i \cdot x_{j'}}}
\qquad
\Longleftrightarrow
\qquad
Y = \text{softmax}(XX^\top) \,X
```

This is a simple (parameter-free) form of attention, and each $y_i$ now mixes in context.\
It has problems though:

1. **The scores are symmetric.** $x_i \cdot x_j = x_j \cdot x_i$ so `it` would want `animal` exactly
   as much as `animal` wants `it`. Real relations are directed.

2. **One vector, three jobs.** $x_j$ is simultaneously what token $i$ searches with, what token $j$ is matched
   on, and what gets copied. These are different jobs and should use different features.

3. **It is non-parametric form of attention.** What counts as relevant cannot be changed via training because
   there is no weight matrix in formula.

### Attempt 2: give each jobs its own learned projection

Let every token produce three vectors through the learned matrices:

```math
\underbrace{q_i = x_iW_Q}_{\text{query: what am I looking for?}}
\qquad
\underbrace{k_j = x_jW_K}_{\text{key: what do I offer for matching?}}
\qquad
\underbrace{v_j = x_jW_V}_{\text{value: what do I hand over?}}
```

Relevance becomes $q_i \cdot k_j$, and what gets averaged is the values.

Stack the vectors as rows,\
$Q = XW_Q$\
$K = XW_K$\
$V = XW_V$

All query key [dot products](g:dot-product) are one [matrix product](g:matrix-product) $QK^\top$ (an $n \times n$ table of scores),
[softmax](g:softmax) runs along each row, and multiplying by $V$ forms every weighted average at once:

```math
\boxed{ \text{Attention}(Q,K,V) = \text{softmax} \left( \frac{QK^\top}{\sqrt{d_k}} \right) V }
```

Row $i$ of matrix weight matrix $A_{i, :}$ says how much token $i$ attends to each tokens.
The matrices $W_Q$, $W_K$, $W_V$ are learned by gradient descent like any other weights: training
discovers which questions are worth asking.

{{< callout type="tip" title="Self attention vs Cross attention" >}}
When $Q$, $K$, and $V$ all come from the same sequence this is **self-attention**
(tokens of one sentence reading each other). When the queries come from one sequence
and the keys and values from another, it is **cross-attention**, for example
a translation being written that reads the source sentence.
{{< /callout >}}

## Sinusoidal Positional Encoding

Self-attention score carries no information about the token order. Each token's output
is a weighted sum over all tokens in the sequence, and a sum does not depend on the
order of terms. Shuffling the input tokens simply shuffles the outputs, this is also
known as permutation-invariance. While a masked attention, like a casual (autoregressive)
masking, does leak some positional information, but only weakly.

To give each token explicit positional information, sinusoidal positional encoding can
be used. This encoding was introduced first in the original *Attention is all you need*
paper by its author. There has been newer methods to encode positional information, but
this method does serve as good starting point for understanding the topic and necessity
for positional information.

```math
\begin{aligned}
PE(pos, 2i)   &= \sin \left( \frac{pos}{10000^{\frac{2i}{d}}} \right) \\
PE(pos, 2i+1) &= \cos \left( \frac{pos}{10000^{\frac{2i}{d}}} \right)
\end{aligned}
```

Here,

- $pos$ is the index of the token in the sequence, $0, 1, \dots, n-1$, where $n$
  is the sequence length

- $d$ (also written $d_{model}$) is the dimension of the embedding vector

- $i$ indexes the dimension pairs, $0 \le i \le \frac{d}{2} - 1$. Dimensions $2i$
  (sine) and $2i + 1$ (cosine) form a pair that shares the same frequency
  $\omega_i = \frac{1}{10000^\frac{2i}{d}}$. Together, the pair describes a point
  on the unit circle at angle $\omega_i \cdot pos$, which rotates as $pos$ increases.

- Each pair repeats once its angle has advanced by a full turn ($2 \pi$ radians), so
  its wavelength is $\lambda_i = \frac{2 \pi}{\omega_i} = 2 \pi \cdot 10000^\frac{2i}{d}$
  tokens. The exponent $\frac{2i}{d}$ is $0$ for the first pair ($i = 0$), giving the
  shortest wavelength $2 \pi \approx 6$ tokens, and approaches $1$ for the last pair
  ($i = \frac{d}{2} - 1$), giving the longest wavelength $2 \pi \cdot 10000 \approx 63{,}800$
  tokens.

- The base $10{,}000$ therefore sets the longest wavelength. Short-wavelength pairs
  distinguish nearby positions, while long-wavelength pairs change slowly and steadily
  across the sequence, which keeps distant positions distinguishable. For typical sequence
  lengths (hundreds to a few thousand tokens), the slowest pairs never complete a cycle.

- The value $10{,}000$ is an empirical design choice. Rotary position embedding (**RoPE**)
  use the same base, and long-context models raise it (Llama 3 uses $500{,}000$) to stretch
  the wavelength further.


### Deriving the frequency of each dimension

Frequency of each pair is given by $\omega_i$, which mathematically is presented as:

```math
\begin{aligned}
\omega_i &= \frac{1}{10000^\frac{2i}{d}} \\
         &= 10000^\frac{-2i}{d} \\
         &= exp \left( \frac{-2i}{d} \ln(10000) \right)
\end{aligned}
```

When $i = 0$, the first pair,

```math
\begin{aligned}
\omega_0 &= 10000^\frac{-2i}{d} \\
         &= 10000^0 \\
         &= 1
\end{aligned}
```

When $i = \frac{d}{2} - 1$, the last pair, the exponent term is

```math
\begin{aligned}
\frac{2i}{d} &= \frac{2(\frac{d}{2} - 1)}{d} \\
             &= \frac{d - 2}{d}
\end{aligned}
```

So for the last pair,

```math
\begin{aligned}
\omega_{\frac{d}{2} - 1} &= 10000^{\frac{-2i}{d}} \\
                         &= 10000^{\frac{- d + 2}{d}} \\
                         &= 10000^{- 1 + \frac{2}{d}} \\
                         &= 10000^{-1} \cdot 10000^\frac{2}{d} \\
                         &\approx 10^{-4} \qquad \text{[as } d \to \infty, \ \tfrac{2}{d} \to 0 \text{]}
\end{aligned}
```

- **High frequency dimensions** (small $i$, left columns): the angle advances about 1
  radian per token, so the value changes a lot between neighbours. These dimensions
  help separate adjacent positions sharply, but they repeat every ~6 tokens, so on
  their own they cannot tell position 1 from position 7.

- **Low frequency dimensions** (large $i$, right columns): the angle advances by
  $\approx 10^{-4}$ per token, so the value is almost constant over a sentence.
  They carry coarse, slowly-varying "where in the document am I" information
  that never repeats.

{{< callout type="note" title="Frequencies fall geometrically" >}}
Consecutive pairs differ by a constant factor, $\omega_{i + 1} / \omega_{i} = 10000^{\frac{-2}{d}}$,
so the frequencies form a **geometric progression** falling from $\omega_0 = 1$ rad/position down to
$\omega_{\frac{d}{2} - 1} \approx 10^{-4}$. Wavelengths rise from $2 \pi$ positions to nearly
$2 \pi \cdot 10^4$ positions.
{{< /callout >}}
