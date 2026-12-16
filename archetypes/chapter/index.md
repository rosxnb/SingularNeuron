+++
title = "{{ replace .File.ContentBaseName "-" " " | title }}"
date = {{ .Date }}
draft = true
description = ""
# Chapters are ordered by weight. Leave gaps (10, 20, 30) so one can be inserted later.
weight = 100
# part = ""
# Earlier chapters of this book the reader should have read, by folder name.
# requires = ["tokenization"]
+++

Glossary terms: [softmax](g:softmax). Figures: put the image beside this file, then
![What it shows](figure.png "Caption"). Math: $inline$ and $$display$$.
