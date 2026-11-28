# GTM Container Audit

Upload a Google Tag Manager container export and get a prioritised list of what to clean up. This is the first check I run when I take over an account: it takes seconds, and it usually explains why the conversion numbers look wrong.

**[Try it live](https://jobairmahmud.github.io/gtm-container-audit/)**. The file is read in your browser and never uploaded. There is a sample container to try if you don't have one to hand.

![Screenshot of the audit](screenshot.png)

## What it finds

| Check | Level |
|---|---|
| Tags with no firing trigger (they never run) | Error |
| Two active GA4 or Google tags loading the same measurement ID (double-counted page views) | Error |
| Universal Analytics tags (UA stopped processing data in 2024) | Error |
| Paused tags left in the container | Warning |
| GA4, Google Ads and Custom HTML tags with no consent settings (Consent Mode v2) | Warning |
| Custom HTML tags that load vendor pixels such as `fbq` or `gtag` | Warning |
| Triggers that no tag uses | Warning |
| Variables that nothing references | Warning |

It also counts tags by type, so you can see the container's makeup at a glance.

## How to export your container

In GTM, open **Admin**, choose **Export Container**, pick the published version and download the JSON file.

## Use it in code

```js
const { audit } = require('./audit.js');
const report = audit(require('fs').readFileSync('GTM-XXXX.json', 'utf8'));
console.table(report.findings);
```

Run the tests with `node test.js`. They use `sample-container.json`.

## About

Built by [Jobair Mahmud](https://jobairmahmud.com/), a GA4, server-side GTM and Meta CAPI tracking consultant. Want a full manual audit with a fix plan? [Book a tracking audit](https://jobairmahmud.com/tracking-audit/).

MIT licensed.
