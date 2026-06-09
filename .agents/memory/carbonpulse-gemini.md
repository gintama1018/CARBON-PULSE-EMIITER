---
name: CarbonPulse Gemini model
description: Correct Gemini model name to use with @google/generative-ai SDK and direct API key
---

`gemini-1.5-flash` returns 404 "not found for API version v1beta" with @google/generative-ai v0.24.1.

Use `gemini-2.0-flash` instead.

**Why:** gemini-1.5-flash was deprecated/removed from v1beta endpoint. gemini-2.0-flash is the current stable flash model.

**How to apply:** In `artifacts/api-server/src/services/gemini.ts`, use `genAI.getGenerativeModel({ model: "gemini-2.0-flash" })`. The service has a fallback insight so failures are graceful.
