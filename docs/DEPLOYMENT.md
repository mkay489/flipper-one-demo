# Deployment guide

Flipper One Demo is a static Vite site. It has no server runtime, database,
environment variables or secrets. It can be published by an individual on
GitHub and imported into Vercel with the default build settings.

## 1. Publish the repository on GitHub

1. Create a new repository named `flipper-one-demo` under your own account
   (the reference repository is `mkay489/flipper-one-demo`, currently private).
2. Review what will be committed. `.gitignore` excludes the local research
   clones in `reference/`, `node_modules/`, `dist/`, screenshots not intended
   for publication, `.vercel/` and temporary archives.
3. Run the checks locally:

   ```bash
   npm ci
   npm run typecheck
   npm run build
   npm run preview
   ```

4. Complete the pre-release checklist below, then commit and push. Use a
   neutral author identity and e-mail if you do not want your personal address
   public (GitHub's noreply address works).
5. Add a repository description that does not imply affiliation, for example:
   *“An independent, simulation-only browser study of a pocket Linux handheld.”*
   Set the repository website to the Vercel URL after the first deploy.
6. Enable GitHub **Private vulnerability reporting** so `SECURITY.md` points to
   a working channel. Add topics such as `simulation`, `handheld`, `linux-handheld`,
   `interactive-demo`, `typescript`, `vite`.

## 2. Pre-release checklist

- [x] Consistent project identity everywhere: page `<title>`, meta description,
      top-bar brand, hero title, footer, About screen, package name, favicon,
      Vercel project name and domain use “Flipper One Demo” with a clear
      unofficial disclaimer.
- [x] `public/fonts/HaxrCorp-4089.woff2` removed and all references cleaned up;
      the UI mono font is `OpenMono` from the licensed `HaxrCorp4090-FlipCTL.ttf`.
- [x] `public/assets/device.png` shows the original Flipper One front render
      from the MIT-licensed `flipctl-slint` repository (cropped to 1740×743,
      source copy `brand/device-reference.png`), credited in `NOTICE` and
      `ASSET_SOURCES.md` with SHA-256; unofficial disclaimer kept.
- [x] Favicon and brand mark replaced with an original amber “F” monogram.
- [x] Footer and README show the unofficial-fan disclaimer.
- [x] No `reference/` clones, screenshots with personal data, `.env` files,
      analytics snippets or external tracking scripts are committed.
- [x] `LICENSES/ASSET-MANIFEST.sha256` regenerated after asset changes.
- [x] `npx tsc --noEmit && npm run build` passes (verified locally on Node 24
      and by the Vercel build on Node 26).
- [x] Pages load with no console errors; no outbound network requests besides
      local assets. Verified on the live deployment (73 files, HTTP 200).
- [x] License texts are served with the bundle: `/NOTICE`, `/LICENSE` and
      `/licenses/*` all return HTTP 200; the footer links to them.

## 3. Deploy on Vercel

1. Sign in to Vercel as an individual (Hobby plan is sufficient).
2. **Add New… → Project**, then import the GitHub repository.
3. Settings:
   - Framework preset: **Vite** (or “Other” with the values below)
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm ci`
   - Node.js version: **22.x**
   - Root directory: repository root
4. Do not add environment variables. Do not add a backend.
5. Deploy. Vercel serves `dist/` from its CDN. The included `vercel.json`
   already declares the framework, build command and output directory.
6. Verify the production URL:
   - the loader finishes and the boot menu appears;
   - assets load with HTTP 200 (JS, CSS, fonts, icons, device image);
   - browser console is free of errors;
   - keyboard and pointer controls work at desktop and mobile widths.
7. Name the Vercel project `flipper-one-demo` (Project → Settings → General)
   so the default domain is `https://flipper-one-demo.vercel.app`. The
   reference deployment uses this project and URL; the old
   `open-handheld-lab.vercel.app` domain redirects here.

### Optional: custom domain

Buy or use your own domain if you do not want the default `.vercel.app` URL.
In Vercel go to **Project → Settings → Domains**, add the domain and follow the
DNS instructions (A/CNAME). Update the README live link and repository website
field.

### Preview deployments

Pull requests get preview URLs automatically once the GitHub integration is
connected. The same no-secrets rule applies. If you enable Vercel Authentication
for previews, keep production public.

## 4. Alternative static hosts

The `dist/` folder is fully static. It also works on GitHub Pages, Cloudflare
Pages, Netlify or any static file server with SPA fallback to `index.html`.
When using a sub-path, set Vite's `base` option accordingly.

## 5. Post-deploy hygiene

- Keep the Vercel project under a personal account; avoid organization names
  that use third-party marks.
- Do not add donation, shop or affiliate links that suggest official status.
- Respond promptly to rights-holder requests (see `docs/LEGAL.md`).
- Tag releases (`v1.0.0`) and keep a changelog for a professional history.
- Rotate/remove any temporary hosting tokens used during manual deploys; never
  commit deploy keys or `.vercel/` credentials.

## 6. Publishing checklist for a fork

- [ ] Package name `flipper-one-demo`
- [ ] README links point to your repository and live URL
- [ ] GitHub Actions CI is green
- [ ] License, NOTICE, LICENSES, ASSET_SOURCES and docs updated
- [ ] Live URL checked in an incognito window
