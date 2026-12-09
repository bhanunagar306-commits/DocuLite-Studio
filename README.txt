DOCULITE STUDIO — WINDOWS PWA PACKAGE
====================================

WHAT IS INCLUDED
- index.html: DocuLite Studio web app
- manifest.json: installable PWA metadata
- service-worker.js: app-shell caching and runtime caching of CDN libraries
- icons/: Windows/PWA app icons

CURRENT IMPLEMENTED AREAS
- PDF, DOCX, XLSX, XLS, CSV and PPTX viewer (format support depends on browser libraries)
- PDF compression and Office package image optimization
- Image to PDF
- PDF merge and page extraction
- PDF page organizer: reorder, rotate, duplicate and delete pages
- PDF watermark, page numbers and text stamp
- PDF text extraction, OCR (English) and page PNG export
- PDF text-to-DOCX export (text only; original layout is not preserved)
- Drawn visual signature stamp (not a cryptographic digital signature)
- Searchable PDF text lookup
- DOCX text export and spreadsheet-to-CSV export
- Recent file metadata history (file contents are not saved)
- Light/dark theme
- PWA install support for Windows browsers

IMPORTANT LIMITATIONS / NOT YET CONNECTED
1. The rewarded-ad integration is intentionally fail-closed. It will NOT award Pro by waiting on a fake countdown. A genuine web rewarded-ad provider and its approved SDK must be connected. This is a client-side adapter hook, not secure server-side verification. For production-grade rewards, use the ad network’s server-side verification (SSV) or a trusted backend; localStorage can be edited by users. Each provider-verified completed rewarded ad adds 1 credit. Two consecutive completed rewarded ads unlock a 30-minute Pro Pass. If an ad is skipped or closed before completion, the two-ad Pro progress resets to 0/2; credits from ads already completed are retained. An unavailable ad does not reset progress. The app expects an adapter:

   window.DocuLiteRewardedAds = {
     showRewardedAd: async function () {
       // Open the provider's official rewarded ad experience.
       // Resolve true ONLY from the provider's verified reward callback.
       // Resolve { status: 'abandoned' } if user skips/closes before completion.
       // Resolve { status: 'unavailable' } if the ad could not be loaded (progress is kept).
       // Resolve { status: 'completed' } ONLY after provider-verified completion.
       return { status: 'unavailable' };
     }
   };

   Do not call the reward callback based on a timer or ordinary display-ad impression.
   Availability and approval of rewarded web inventory depend on the chosen ad network.

2. The app currently loads PDF.js, pdf-lib, Mammoth, SheetJS, JSZip, Tesseract OCR, Tailwind and fonts from CDNs. The service worker caches them after a successful online load. This is not a guaranteed first-launch offline install. For strict offline distribution, vendor the libraries locally and update the HTML script references.

3. True Word/PDF round-trip editing, advanced spreadsheet editing, cryptographic certificate signatures, full-fidelity Office conversion, and automated batch compression are not included in this build. The current text stamp is not a cryptographic digital signature.

4. PDF compression rasterizes pages to images, which can reduce searchability/accessibility and may alter selectable text. Keep the original file.

5. PDF page operations and exports need testing with encrypted, malformed, very large and unusual PDFs. Browser memory limits apply.

WINDOWS INSTALL
1. Upload the contents of this folder to an HTTPS static host (GitHub Pages, Cloudflare Pages, or another static host).
2. Open the HTTPS site in Microsoft Edge.
3. Use Edge menu > Apps > Install this site as an app (wording may vary).
4. Test install, file operations, offline behavior and updates on a clean Windows profile.
5. PWABuilder can package the hosted PWA for Microsoft Store submission after the live site is stable.

NO BUILD STEP REQUIRED
This is a static HTML/CSS/JavaScript PWA package. It does not require Electron or a local desktop build tool.
