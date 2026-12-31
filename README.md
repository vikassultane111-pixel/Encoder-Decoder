# DecoderX Pro

Static browser workspace for formatting JSON, encoding text, comparing documents and converting dates. The application uses local scripts, styles and fonts. The current editor does not upload documents or make conversion requests.

## Run and verify

Serve the repository root with `python3 -m http.server 8000` and visit [localhost](http://localhost:8000). No packages are needed for local editing. Use HTTPS or localhost for the clipboard and Web Crypto APIs.

Run `node tests/verify.mjs` and `node tests/workspace.mjs` with Node 24. The first suite checks the conversion functions. The second checks the workspace state with lightweight DOM stubs. Use the Cloudflare Pages branch preview to check layout and browser interactions before updating main.

## Publishing

Cloudflare Pages runs `node build.mjs` and publishes only `dist`. Run `node tests/releases.mjs` after building to check the release. The build generates a content-based release ID, an uncached version manifest, and immutable URLs for scripts, styles, fonts and icons. The editor shell is served with no-store. Share [the production site](https://decoderx.pages.dev/) to follow main. A deployment-specific preview URL stays on its own snapshot.

Visible tabs check for a release every two minutes and when users return. An idle tab can reload after 16 seconds. If the editor has focus, a dialog is open, or data may be lost, the update waits. Reload now asks for confirmation before discarding session-only data. Older pages without this check need a normal navigation to the production URL.

## Editor

- Main Payload is permanent. New workspaces start in Base64 Decode. Closing a populated secondary tab asks for confirmation. Clear all tabs resets the current workspace and keeps preferences.
- Open the tool picker with Ctrl or Command + K. Pick a category in the sidebar to filter it. Select the DecoderX name to collapse the sidebar and use the panel icon to expand it.
- Use Alt + B to beautify JSON, Alt + M to minify it, Alt + S to swap panels and Alt + N for a blank tab. Double-click the current tab to rename it.
- The editor uses JetBrains Mono and defaults to four spaces per indentation level. Settings lets you adjust the font size and choose two spaces, four spaces or tabs. Animations follow the reduced motion preference on your device.
- The JSON formatter reformats the original tokens to preserve key order, duplicate keys, escapes and number precision. The middle buttons apply to output in the JSON formatter. In other tools, the tooltip indicates when formatting applies to input.
- Paste replaces an untouched example. Import accepts UTF-8 text files up to 5 MiB and opens a separate tab if the current input has been edited. Large documents may display without line numbers and highlighting.
- Draft autosave is on by default. A saved preference to turn it off is respected. Input, selected tools, tab names, active tab and modes are saved in local storage. Results are recomputed on reload. Examples, key fields, JWT, cURL, AES, HMAC and password tool drafts are excluded. Other inputs may contain private information. Turn off Remember drafts in Settings on shared devices.
- The first launch without a saved session can import compatible v3 workspaces and their theme on the same origin. Older backups are left untouched. Preview and production domains have separate browser storage.
- The cURL view summarizes text locally and never executes commands. The Diff view compares matching line positions. Select a detected format label to open the matching tool. Chain reuses the output without reversing the mode. The QR button renders locally with Kazuhiko Arase's QR Code Generator under the MIT license in `vendor`.
- Choose My IP in the sidebar or triple-click the shield. Your address is read from Cloudflare’s same-origin trace endpoint only while using this dialog. DecoderX does not track visitors, store addresses or broadcast data between browsers.
- Feedback opens a WhatsApp draft only after the user fills the form and clicks Open WhatsApp. It does not include editor content.

## Project structure

The page shell and script order live in `index.html`. Styles are grouped by theme, workspace, dialogs and responsive rules. The files in `scripts` separate the layout, workspace state, storage, editor events, formatting, conversion functions and inspectors. Font licenses are included in `fonts`.
