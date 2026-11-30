# DongFunda Template CTA

Owner approved publishing the reviewed home-page CTA on 30 November 2026.

- Home hero adds the green “ทัก LINE ขอ Template ฟรี” link to the existing LINE Official Account, with instructions to provide an email in LINE for file delivery.
- Home contact bar uses “ขอ Template ฟรี”; all four channels remain. Other page labels are unchanged.
- Mobile hero buttons stack at 760px and below; the home contact label fits the four-channel mobile bar.
- `template_request_click` goes to the existing GA4 stream `G-F7YFJ2S9YL` through the existing Google tag, with `section_id` values `home_hero` and `contact_bar`. Existing channel intent tracking remains available. No second Google tag or page-view sender is installed.
- The event measures a click to LINE, not a confirmed conversation, email collection, or file delivery. It contains no submitted email or chat content. Internal links do not add UTM parameters.

Validation: production compilation/types/build passed; `node scripts/test-template-request.cjs` verifies direct/queued delivery, placement separation, unchanged source URL, SSR handling and home-only contact-bar changes. Live rollout, mobile and GA4 reception evidence is kept separately in the local release review folder.
