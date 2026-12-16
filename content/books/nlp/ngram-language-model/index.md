+++
title = "N-Gram Language Model"
date = 2026-08-10T21:10:29+05:45
draft = true
description = ""
weight = 20
part = "Foundations"
+++

A **Language Model (LM)** is a machine learning model that predicts upcoming words. More formally, it assigns a
probability to a sequence of words, or a probability distribution over possible next words given a context. 

The fundamental driving insight of modern NLP is that a model trained simply to predict the next word over vast
amounts of text learns an enormous amount language, context, and the world.


## N-Gram Model

N-Gram model is the simplest language model.
- A **n-gram** is simply a sequence of $n$ words (e.g., a **bigram** is a 2-word sequence like "apple is",
  a **trigram** is a 3-word sequence like "apple is red").
- As a model, an n-gram estimates the probability of the next word by looking only at the previous $n - 1$ words.
