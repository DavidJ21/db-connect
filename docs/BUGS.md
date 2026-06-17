# BUGS — DB Connect

Running log of bugs found during development, their root cause, and the fix deployed.

---

## Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Fixed — deployed |
| 🔧 | Fix known — pending deploy |
| ❌ | Open — no fix yet |

---

## BUG-001: Clerk sign-up fails for Australian phone numbers

**Status:** ✅ Fixed — Clerk dashboard config updated  
**Discovered:** Phase 3 — first sign-up attempt  
**Linear:** DB-1

**Symptom:**
> "Phone numbers from this country (Australia) are currently not supported."

**Root cause:**
Clerk's default sign-up flow requires phone number verification. Clerk does not support Australian (+61) phone numbers for SMS OTP. Since our users are Australian merchants, this blocks all sign-ups.

**Fix:**
Disable phone number as an identifier in Clerk dashboard. Use email + password only.

1. Clerk Dashboard → **User & Authentication → Email, Phone, Username**
2. Turn **Phone number** OFF (toggle to disabled)
3. Ensure **Email address** is ON and set as the primary identifier
4. Save

No code changes needed — Clerk's `<SignUp />` component automatically reflects dashboard configuration.

---

## BUG-002: CSP blocked Clerk JS from loading (`*.clerk.accounts.dev`)

**Status:** ✅ Fixed — `next.config.ts` updated  
**Discovered:** Phase 3 — first page load after adding Clerk keys  
**Linear:** DB-2

**Symptom:**
> "Clerk: Failed to load Clerk JS, failed to load script: https://normal-colt-42.clerk.accounts.dev/npm/@clerk/clerk-js@6/dist/clerk.browser.js"

**Root cause:**
The CSP `script-src` directive only allowed `*.clerk.com` — it did not include `*.clerk.accounts.dev`, which is the domain Clerk uses for development tenant JS bundles, styles, fonts, and images.

**Fix deployed:**
Added `https://*.clerk.accounts.dev` to `script-src`, `style-src`, `img-src`, `font-src`, and `frame-src` in `next.config.ts`.

---

## BUG-003: CSP blocked Cloudflare Turnstile CAPTCHA

**Status:** ✅ Fixed — `next.config.ts` updated  
**Discovered:** Phase 3 — sign-up attempt  
**Linear:** DB-3

**Symptom:**
> "The CAPTCHA failed to load. This may be due to an unsupported browser or a browser extension."

**Root cause:**
Clerk uses Cloudflare Turnstile for bot protection. The Turnstile widget loads scripts and renders in an iframe from `https://challenges.cloudflare.com`, which was not in the CSP.

**Fix deployed:**
Added `https://challenges.cloudflare.com` to `script-src`, `connect-src`, and `frame-src` in `next.config.ts`.

---
