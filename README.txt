TOOLNEST — PROJECT NOTES

OVERVIEW
ToolNest is a static, browser-first website. The current version includes 18 tools across calculators, text utilities, developer helpers, productivity and image processing. No application server, database, login or payment processing is required for these tools.

FILES
- index.html: homepage, navigation and tool dialog
- app.js: all 18 tool definitions and browser-side functionality
- styles.css: responsive styling
- about.html, privacy.html, terms.html: information and policy pages
- robots.txt: crawler rules; sitemap.xml will be added after the canonical production URL is confirmed
- tests/tool-tests.cjs: automated regression tests for tool logic
- .github/workflows/qa.yml: GitHub Actions QA workflow
- favicon.svg: site icon

DEPLOYMENT
The site is designed for Cloudflare Pages. Connect the GitHub repository and deploy the repository root. Keep index.html at the root. A new commit to the connected production branch triggers a deployment.

PRIVACY
Calculator, text, developer and image operations are designed to run in the visitor's browser. The website currently imports fonts from Google Fonts. Cloudflare Pages may process technical request information for hosting and security. The current starter code does not include an analytics script or active advertising code. Review the privacy policy whenever third-party services are added.

ADVERTISING
The homepage contains an advertisement placeholder only. Do not add advertising code until the site has original, useful content and has been reviewed against the advertising provider's policies. Never click your own ads or encourage visitors to click ads. No traffic or revenue is guaranteed.

QUALITY NOTES
- GST calculator supports adding GST and extracting GST from an inclusive price.
- EMI uses the standard reducing-balance formula and a monthly rate derived from the annual nominal rate.
- Profit margin is profit divided by selling price; markup is also displayed separately.
- Date difference is based on calendar dates; inclusive count is shown separately.
- CSV preview supports quoted fields and escaped double quotes, but is a lightweight preview, not a full spreadsheet import engine.
- SQL formatting is intentionally basic and is not a SQL parser. Review output before using a query.
- Image tools support JPG, PNG and WebP inputs up to 20 MB. Image processing happens locally using browser image and canvas APIs. Some browsers may have different format support.

BEFORE A PUBLIC LAUNCH
1. Confirm the canonical production URL, create sitemap.xml with that URL, and add the sitemap URL to robots.txt. A sitemap is not currently present.
2. Review the privacy policy for the exact services enabled on the live website.
3. Let the GitHub Actions QA workflow pass on each change.
4. Test the site on current desktop and mobile browsers, including image uploads and downloads.
5. Review accessibility, page performance and content quality.
6. Add analytics or advertising only after updating disclosures and any required consent controls.

IMPORTANT
The tools are general-purpose helpers, not professional advice. Independently verify results before relying on them for financial, tax, legal, medical or business decisions.
