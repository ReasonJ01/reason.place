---
title: "Retries make everything weird"
date: 2026-05-10
updated: 2026-05-20
description: "On timeouts, duplicate requests, and why backend retries are less boring than they look."
tags: ["backend", "reliability"]
draft: false
---

Retries multiply ambiguous outcomes.

![A retry timeline showing a timeout followed by a duplicate request](/images/retry-timeline.svg)

```java
if (response.timedOut()) {
  queue.retry(idempotencyKey);
}
```
