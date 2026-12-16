+++
title = "{{ replace .File.ContentBaseName "-" " " | title }}"
date = {{ .Date }}
draft = true
description = ""
# Chapters are ordered by weight. Leave gaps (10, 20, 30) so one can be inserted later.
weight = 100
# part = ""
+++

Glossary terms: [softmax](g:softmax). Figures: put the image beside this file, then
![What it shows](figure.png), or the fig shortcode for a caption.
Math: $inline$, and display math in a ```math block. Everything else: README.md, "Writing".
