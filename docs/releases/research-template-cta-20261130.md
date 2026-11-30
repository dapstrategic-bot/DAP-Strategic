# One Report and financial directory Template CTA

Owner approved the reviewed two-page mockup on 30 November 2026.

- Add the approved LINE Template button and supporting copy before stock search on both research directories, in Thai and English.
- Use “ขอ Template ฟรี” / “Free Template” in their existing four-channel contact bars.
- Preserve the research language switch and stock-search behavior; stock dashboards are excluded from the CTA insertion.
- Reuse `template_request_click` with the current page language/path and page-specific `cta_id`. Intro placements use `one_report_intro` and `financial_statements_intro`; contact-bar placement remains separate. No new Google tag or duplicate page-view sender.
- A click is request intent, not confirmed chat, email collection, or file delivery.

Validation: production build/types passed; expanded `scripts/test-template-request.cjs` passed against actual Thai/English directory templates and direct/queued GA4 dispatch. The unrelated existing `test-bilingual-parity.cjs` harness stops resolving `./dongfunda/research-catalog` before its assertions; live language/search checks are recorded separately with release evidence. Production rollout and Realtime reception are verified after deployment.
