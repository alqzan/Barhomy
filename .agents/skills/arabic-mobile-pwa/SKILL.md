---
name: arabic-mobile-pwa
description: Review an Arabic right-to-left installable family app on iPhone and Android. Use for PWA changes, Arabic UX, accessibility, privacy and mobile release checks.
---

# Mobile release review

Start from the intended user action. Walk the real path with synthetic records and a fresh profile. Read the project's README, manifest, service worker, privacy rules and tests. Never paste family records, credentials or identifiers into a report.

## Layout and language

- Check the initial view at 320, 360, 390 and 430 CSS pixels, landscape and a tablet. Test a long Arabic name, a large number, mixed Arabic/Latin text, 200% text, day/night and reduced motion. Inspect the rendering visually, including the screen keyboard, fixed navigation and safe areas. A horizontal list may scroll independently.
- Put lang and dir on the document. Isolate Latin strings and dates, use a named family timezone, set a Gregorian calendar when required, and test midnight and month-end. Keep culturally understood labels brief. Use logical positioning except for intentional time axes.
- Provide reachable 44px or larger controls, clear native labels, keyboard focus, polite status messages, and a text alternative for each graphical summary. Avoid disabling zoom or relying on color. A device clock or animated character should never repeatedly announce itself.

## Installability and release

- Verify HTTPS and status codes for all manifest and cache assets under the actual subpath. Match the start URL, scope, identity, Apple touch icon, 192px and 512px app icons. Check the masked crop, standalone layout and return navigation. Verify installation instructions in Safari and Chrome. Distinguish browser emulation from physical-device tests.
- On first load wait for service-worker activation, reload offline, and reconnect. Cache only the app shell. Version the cache with each release, exercise the upgrade path, and scope cleanup to this app. Ensure no other app on the same origin has access to real family data. Prefer a dedicated domain.
- Test real, demo and logged-out states separately. Only use sandbox accounts on a local emulator. Check cancellation, stale edits, duplicate taps, logout, account revocation, and an offline write. Report exactly what was tested.
- For this repository run tests/phone.py against an unconfigured local build. Review docs/firebase.md for the rules tests. Check src/main.js, src/waiting.js, src/care.js, src/vaccines.js and src/journal.js when changing an integration.

## Sources

[Apple web apps](https://support.apple.com/ar-sa/guide/iphone/iphea86e5236/ios) · [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) · [PWA design](https://web.dev/learn/pwa/app-design) · [MDN best practices](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Best_practices)
