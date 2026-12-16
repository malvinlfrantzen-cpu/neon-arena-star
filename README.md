# Neon Arena

A browser-based first-person monster survival game. Play with WASD, Space, mouse look, and click to fire. Touch controls are available on mobile.

## Play

After GitHub Pages is enabled and the deployment workflow succeeds, the game will be available at:

<https://malvinlfrantzen-cpu.github.io/neon-arena-star/>

To enable it, open **Settings → Pages**, choose **GitHub Actions** as the build and deployment source, then run the **Deploy to GitHub Pages** workflow from the Actions tab. Later pushes to `main` deploy automatically.

## Run locally

Serve this folder over HTTP (ES modules do not work when opening `index.html` directly). For example:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

The game loads Three.js, Tailwind CSS, and its zombie model from external hosts, so an internet connection is required.

## Google Search

The site includes a sitemap and can be crawled once GitHub Pages is live. To monitor indexing or request indexing, add the Pages URL as a URL-prefix property in [Google Search Console](https://search.google.com/search-console/) and complete Google's ownership verification. Search appearance and timing are determined by Google and are not guaranteed.
