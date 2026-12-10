---
name: campaign-report
description: Report on a finished campaign (giveaway or dynamic). Takes a Meta Ads export plus Oscar's funnel counts (or the /admin Resultados export), computes per-step conversion and cost per booking, compares with past campaigns, and proposes 2–3 tests. Writes results ONLY to Oscar's private Drive doc, never to the repo. Usage /campaign-report <campaign slug>.
---

# Campaign report

**Privacy: this repo is public.** Leads are anonymous lead codes (ADR 0011); never ask for or write
couples' names. Real figures (spend, entries, bookings, rates) never go
into the repo, a commit, a PR or a public artifact. Read from and write to Drive only.

## Input
1. **Meta Ads export** (CSV pasted or uploaded): campaign, ad set, ad, amount spent, results
   (leads), cost per result, impressions, link clicks.
2. **Funnel counts** for the campaign: entries, winners, replied, video calls, sessions, booked,
   booked value, lost reasons, % "Sí" on the video question, counted by lead code. Best source:
   the `/admin` Resultados CSV (spec in `docs/marketing/results-dashboard.md`). Otherwise Oscar's numbers.
3. **Visits** (optional): Cloudflare Web Analytics for the landing page (no Google Analytics).
4. **Past campaigns**: read from the Drive doc "Números del negocio" (folder
   `Recursos para negocio / Estrategia y docs del sitio (antes en GitHub)`).

If something is missing, ask once; then report with what exists and mark gaps.

## Procedure
1. Check the numbers add up (each step ≤ the one before; Meta leads ≈ entries in /admin).
   Flag differences > 20 % (tracking or form issue).
2. Compute per step: conversion %, and cost per entry / per call / per booking (spend ÷ count).
3. Compare with the previous campaigns and with the campaign of the same type (engagement vs
   concept alternate). Small numbers: say so; one campaign is a signal, not proof.
4. Find the step with the biggest drop and the top lost reason. Look at ad-level results for the
   best and worst angle.
5. Propose **2–3 changes to test next**, each with: what changes, the metric, the expected
   direction, and how to tell after one campaign. One change per funnel step at most.

## Output
- Write to Drive: append a section "<slug> – <dates>" to "Números del negocio" (or the dashboard
  doc Oscar names) with the funnel table, costs, comparison and the tests. Create nothing in the repo.
- In chat: a 5-line summary for Oscar (result, biggest leak, best ad, the tests).

## Example (fake numbers, for format only)
| Step | Count | Conversion | Cost each |
|---|---|---|---|
| Entries | 40 | — | 25 |
| Replied | 30 | 75 % | 33 |
| Calls | 20 | 67 % | 50 |
| Sessions | 18 | 90 % | 56 |
| Booked | 6 | 33 % | 167 |
Spend: 1,000 (fake). Test next: "two call times in the congratulations message" → calls/replied up.
