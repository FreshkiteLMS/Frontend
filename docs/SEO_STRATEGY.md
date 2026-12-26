# SEO strategy: www.freshkite.in

Last updated 2026-12-26.

**Search volume, keyword difficulty and current rankings are unknown.** No paid keyword tool was available. "Seen in autocomplete" means Google suggested the phrase for India on 2026-12-26. That shows people type it, not how many. Add real numbers from Search Console or Keyword Planner before ordering the backlog.

## One page per search intent

| Cluster | Page | Intent | Seen in autocomplete | Metrics |
|---|---|---|---|---|
| online learning platform, learn programming | `/` | Mixed | learn programming, learn programming from scratch | Unknown |
| online programming courses | `/catalog` | Commercial | online programming courses, programming courses online for beginners | Unknown |
| java programming course | `/learn/java-programming-course` | Commercial | java course online, java course for beginners, java programming course online | Unknown |
| full stack web development course | `/learn/web-development-course` | Commercial | full stack web development course, web development courses online | Unknown |
| data structures and algorithms course | `/learn/data-structures-and-algorithms` | Commercial | dsa course online, dsa course in java, dsa in java | Unknown |
| c programming course | `/learn/c-programming-course` | Commercial | c programming course online, c programming for beginners | Unknown |
| coding practice platform | `/learn/coding-practice` | Commercial | coding practice platform, java coding practice online | Unknown |
| ai interview practice | `/learn/ai-interview-practice` | Commercial | ai interview practice, ai interview practice voice | Unknown |
| free java training | `/register` | Transactional | free java course, free java course for beginners | Unknown |
| software training with placement | `/training` | Commercial, local | software training with placement; software training institute in cuddalore | Unknown |
| learning management system for institutes | `/products/freshkite-lms` | Commercial, B2B | learning management system for training, … for colleges | Unknown |
| school erp | `/products/school-erp` | Commercial, B2B | school erp software, school erp india | Unknown |
| ai mock interview | `/products/prephire` | Commercial | ai mock interview, ai mock interview platforms | Unknown |
| [course name] course online | `/catalog/[courseId]` | Transactional | spring boot course | Unknown |
| freshkite, reviews, team | `/success-stories`, `/team`, `/contact` | Brand | not checked | Unknown |

`/learn/ai-interview-practice` covers spoken practice inside courses. `/products/prephire` covers the separate PrepHire product. Keep the wording distinct so they don't compete.

## Article backlog (nothing is published yet)

Each article links to the page in the last column.

| Topic | Phrase seen in autocomplete | Links to |
|---|---|---|
| Java roadmap for beginners | java roadmap for beginners to advanced | Java |
| C vs Java: which to learn first | c vs java, c vs java which is harder | C, Java |
| How to learn DSA from scratch | how to learn dsa from scratch, how to learn dsa in java | DSA |
| DSA syllabus and order of topics | data structures and algorithms course syllabus | DSA |
| Java practice questions for beginners | java coding practice questions | Coding practice |
| How to practise for a technical interview aloud | ai interview practice voice | AI interview practice |
| Choosing a school ERP | school management software price in india | School ERP |

**Python:** "python course" and "python for beginners" have clear autocomplete demand, but Freshkite has no Python course. There is no Python page on purpose. Add one when a course is published.

**"Free with certificate"** appears across the Java, C and web phrases. Only target it if a free course that issues a certificate exists.

## What is in place

- Unique title, description and canonical URL on every public page. Canonicals always use `https://www.freshkite.in`, even if the environment says localhost.
- `/robots.txt` and `/sitemap.xml`. The sitemap follows the published catalog. Preview deployments block crawlers.
- Structured data: organisation, website, course, breadcrumb and item list. There are no ratings or reviews in it, because we have no verified ones.
- Unknown URLs return 404. Before, they redirected to the login page.
- Private areas need a login, are blocked in `robots.txt`, and send an `X-Robots-Tag: noindex` header. Individual certificate pages are `noindex`.
- If the backend is down, the last complete sitemap keeps being served and course pages are not marked `noindex`. If it is down during a build, the sitemap starts with the 18 fixed pages and adds courses on the next successful refresh.

New landing pages go in `src/lib/marketing/topics.ts`. The sitemap picks them up automatically.

## After launch

1. Verify `www.freshkite.in` and `freshkite.com` in Google Search Console and submit the sitemap.
2. Check a course page and `/training` in Google's Rich Results Test.
3. After 4 to 6 weeks, use Search Console queries to replace "Unknown" above and to order the backlog.
