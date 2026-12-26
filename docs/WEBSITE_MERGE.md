# Website and LMS merge: architecture, launch and rollback

The marketing website (freshkite.com, repository `FreshkiteWebsite`) now has a home inside the LMS frontend (www.freshkite.in). The database, login and mobile app did not change. The backend change is additive: `/catalog` also returns anonymous learner totals and the most-enrolled course order.

## How it fits together

- Public pages use `SiteShell` (`src/components/marketing/`). It supplies the navigation, footer, Inter font and a light theme. The app's dark theme does not reach these pages.
- `src/proxy.ts` lists the **protected** sections. Everything else is public. **A new private section must be added to `PROTECTED_SEGMENTS`**; `src/__tests__/proxy.test.ts` fails if a route folder is not classified.
- Course, bundle and price data come from the existing `/catalog` API and refresh every 60 seconds.
- `/` is the training landing page, `/training` has the full program detail and `/products` the software products. Programs, placements and testimonials live in `src/lib/marketing/content.ts` and `stories.ts`; edit them there, once.
- The free-training form writes to the website's existing Firebase project under its existing rules. The Apply form uses the website's EmailJS template.

## Environment variables

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://www.freshkite.in` |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Same as the website |
| `NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` | Same as the website |

Set them before the build. Without the Firebase or EmailJS values, that form is replaced by phone and WhatsApp links. If Firebase App Check is enforced for Firestore, or EmailJS restricts domains, allow www.freshkite.in first.

## Launch

0. Deploy the backend branch `website-merge` first. Until then the site works, but shows no learner totals and says "Featured" instead of "Popular" courses.
1. Deploy the branch to a preview and submit one test entry in each form. Confirm both arrive.
2. Release to www.freshkite.in. Check `/`, `/robots.txt`, `/sitemap.xml`, login for each role, and one checkout.
3. Leave freshkite.com running for a few days.
4. Then redirect freshkite.com to www.freshkite.in with 301s, same path to same path. The paths `/`, `/training` and `/register` match. The old `/projects` and `/projects/*` redirect to `/products` and `/products/*`. **Do not redirect `/admin`**: staff still read free-training registrations there.

## Rollback

- **LMS site:** promote the previous deployment (commit `bd93d6f`). No data needs reverting.
- **freshkite.com:** remove the redirect. Browsers cache 301s, so use a temporary 302 for the first week if you want an easy way back.
- The `FreshkiteWebsite` project is untouched. Keep it as the backup and for its `/admin` page.
