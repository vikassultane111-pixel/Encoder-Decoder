# DecoderX Pro

Static browser workspace for formatting JSON, encoding text, comparing documents and converting dates. The application uses local scripts, styles and fonts. The current editor does not upload documents or make conversion requests.

## Run and verify

Serve the repository root with `python3 -m http.server 8000` and visit [localhost](http://localhost:8000). No package installation or build is needed. Use HTTPS or localhost for the clipboard and Web Crypto APIs.

Run `node tests/verify.mjs` and `node tests/workspace.mjs` with Node 24. The first suite checks the conversion functions. The second checks the workspace state with lightweight DOM stubs. Use the Cloudflare Pages branch preview to check layout and browser interactions before updating main.

## Editor

- Open the tool picker with Ctrl or Command + K. Pick a category in the sidebar to filter it. Click the DecoderX logo to collapse or expand the sidebar.
- Use Alt + B to beautify JSON, Alt + M to minify it, Alt + S to swap panels and Alt + N for a blank tab. Double-click the current tab to rename it.
- The editor uses JetBrains Mono and defaults to four spaces per indentation level. Settings lets you adjust the font size and choose two spaces, four spaces or tabs. Animations follow the reduced motion preference on your device.
- The JSON formatter reformats the original tokens to preserve key order, duplicate keys, escapes and number precision. The middle buttons apply to output in the JSON formatter. In other tools, the tooltip indicates when formatting applies to input.
- Paste replaces an untouched example. Import accepts UTF-8 text files up to 5 MiB and opens a separate tab if the current input has been edited. Large documents may display without line numbers and highlighting.
- Editor preferences are stored locally. New drafts default to memory only. Remember drafts is optional and uses local storage on this origin. Avoid enabling this on shared devices or when processing sensitive text. The settings dialog offers a one-way import when compatible previous workspace data is present. It leaves the original data untouched.
- The cURL view summarizes text locally and never executes commands. The Diff view compares matching line positions. For workflows such as QR export, Settings includes a link to the previous release, which runs on its own origin.

## Project structure

The page shell and script order live in `index.html`. Styles are grouped by theme, workspace, dialogs and responsive rules. The files in `scripts` separate the layout, workspace state, storage, editor events, formatting, conversion functions and inspectors. Font licenses are included in `fonts`.
