# Minimal Scramjet test

This fork keeps the upstream Scramjet engine, controller, WebAssembly rewriter and original source. The active demo uses a plain URL input, Go button, status message and iframe. The upstream AGPL-3.0-only attribution remains in the original source and package metadata.

## GitHub Pages

GitHub Pages can serve the built frontend but does not run a WISP server. Configure an access-controlled WISP relay that you operate or have permission to use, with server-side egress restricted to your authorized test origin. Do not put passwords, tokens or private credentials into build variables; static assets are public.

In repository Settings > Secrets and variables > Actions > Variables, set WISP_URL to the authorized wss:// endpoint. Optionally set TEST_ORIGIN to an HTTPS origin you control or have permission to test; the default is https://example.com. In Settings > Pages, choose GitHub Actions as the source. Enable Actions on the fork if required, then run the CI workflow on main. The existing build, test and Pages jobs generate and deploy the static output. The page is expected at the repository's GitHub Pages URL only after successful deployment.

The URL field is intentionally limited to the configured test origin. The client-side checks are not an access-control boundary for the relay: enforce restrictions at the server. Do not use the test page to enter passwords or other sensitive information.

## Local development

Follow the upstream README for the Node/pnpm and Rust/WASM toolchain requirements. Build the upstream packages and use the existing development server for local authorized testing. The upstream local server supplies a local WISP endpoint. Keep local development services private. The static frontend will display an explicit startup error rather than use an unknown public relay when configuration is absent.

## Verification

Load the demo, wait for the engine-initialized status, then press Go for the configured test origin. Check the iframe content and browser developer console. The startup status indicates controller initialization, not successful network access; the relay must be reachable and authorized. Test a different origin to verify it is rejected. If the Pages workflow fails, inspect its Actions logs before treating the frontend as deployed.
