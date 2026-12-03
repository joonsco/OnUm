<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/7725fe32-62c1-44f0-811c-712c4ed878e6

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Desktop builds

Use Node.js 24 and `npm ci`. GitHub Actions publishes the desktop packages
under **Artifacts** on each successful build run.

| Platform | Build command | Output in `release/` |
| --- | --- | --- |
| Apple Silicon and Intel Mac | `npm run mac:app` | DMG and ZIP for arm64 and x64 |
| Windows 10 and 11 (64-bit Intel/AMD) | `npm run win:all` | Portable EXE and Setup EXE |
