TOOLNEST STARTER — READ THIS FIRST

What this is:
A static, browser-first website starter. It includes calculators, text helpers, developer utilities and basic image resizing/compression. Most processing happens locally in the visitor's browser. No server, database, login or payment processing is required.

IMPORTANT BEFORE PUBLISHING:
1. ToolNest is a working name only. Check trademark, business-name and domain availability before using it commercially.
2. Replace REPLACE_WITH_YOUR_EMAIL in index.html, privacy.html and terms.html.
3. Replace REPLACE_WITH_YOUR_SITE in robots.txt and sitemap.xml after your site URL is known.
4. Review and customise About, Privacy and Terms pages. These are starter templates, not legal advice.
5. Do NOT add AdSense code until your site has original, useful content and Google approves it.
6. This starter does not guarantee AdSense approval, visitors or income.
7. Add a real cookie/consent mechanism if required for the countries you target and your analytics/advertising setup.
8. Test calculations and tool outputs before relying on them.

FREE DEPLOYMENT — CLOUDFLARE PAGES:
1. Create a free GitHub account at https://github.com/
2. Create a new repository named toolnest.
3. Upload all files and folders from this ZIP to the repository root (index.html must be at the root).
4. Create a free Cloudflare account at https://dash.cloudflare.com/
5. Open Workers & Pages > Create > Pages > Connect to Git.
6. Select your GitHub repository.
7. Framework preset: None. Build command: leave blank. Build output directory: / (or the repository root as requested by the dashboard).
8. Deploy. Cloudflare will provide a pages.dev URL.
9. Test on phone and desktop.

ONGOING UPDATES:
Edit files in GitHub and commit changes. Cloudflare Pages automatically rebuilds and deploys.

AD SENSE:
1. Publish a complete site with original content, About, Contact, Privacy and Terms pages.
2. Add helpful explanatory text to each tool page; a tool grid alone may not provide enough original content.
3. Apply through https://adsense.google.com/
4. If approved, add the AdSense script in the <head> of index.html and add ad units in reserved placements. Use the code and publisher ID supplied by Google.
5. Do not click your own ads, encourage clicks, use invalid traffic, or place ads so they are mistaken for tool controls.
6. Complete Google identity, address, tax and payment verification. Add your own bank details only inside the official AdSense account.
7. Google pays only when the account meets its payment threshold and has no payment holds.

CURRENT TOOL NOTES:
- GST, percentage, average, margin, discount, EMI, word count, case conversion, JSON, Base64, URL encode/decode, basic SQL formatting, text comparison, UUID, date difference and CSV preview are included.
- Image resizer/compressor supports browser canvas output. Test browser compatibility and large image behaviour.
- PDF operations, AI tools and advanced Excel upload features are intentionally not included in this first MVP to avoid server costs, third-party API charges and privacy risks.
- Basic SQL formatting is not a SQL parser. Never execute generated output without reviewing it.
