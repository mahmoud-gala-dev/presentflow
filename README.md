# PresentFlow — Private website presentation assistant

Windows desktop presenter notes + Chrome/Edge Manifest V3 route synchronization. The live website is the presentation; the movable desktop window contains the private notes. No remote backend, SQL database, external API, or login. Project content stays in Electron's Chromium IndexedDB. The extension stores only sync configuration in Chrome storage.

## Quick start — Windows 10 2004+ / Windows 11

1. Install current Node.js LTS (with npm), then download/clone this repository.
2. Run **SETUP.cmd**, then **START.cmd**.
3. In Chrome open `chrome://extensions` (Edge: `edge://extensions`), enable Developer mode, choose **Load unpacked** and select the repository's `extension` directory. Copy its extension ID.
4. Run `scripts/native/REGISTER.cmd` and enter this ID. This compiles the native message relay with Windows PowerShell and registers it for the current user. If Chrome and Edge generate different IDs, register the browser you intend to use. No administrator access is expected.
5. Open the extension popup, enter the same website base URL as the PresentFlow project, enable synchronization, then **Save & sync** while PresentFlow is running.
6. In PresentFlow enter the name and base URL, click Generate prompt, copy the English prompt into a coding agent with access to the running site/source. Import its Arabic `presentflow.json` result. There is a demo project and `examples/demo.json` showing the format (illustrative, not inspected website data).
7. Start presenting, after completing the privacy test below. Navigate through the configured website; the matched notes change automatically.

You can also use manual URL matching without the extension. No account is required. Export JSON to back up your project.

## Privacy acceptance — do this BEFORE a real meeting

**Do not assume capture exclusion is a security boundary.** On supported Windows, the independent presenter and workspace windows request Electron content protection (Windows WDA_EXCLUDEFROMCAPTURE). This is best-effort, OS/capture-method dependent, not guaranteed. The status reflects the requested protection, not observed Google Meet output.

- Open a real Google Meet with a second participant/device. Choose **A Chrome tab** sharing for the strongest separation: the overlay is not injected into website DOM. If changing tabs, use Meet's “Share this tab instead.”
- Open the presenter with harmless test text. The second participant must confirm that only the intended site is visible while you move, resize, and read the notes.
- Repeat independently for window sharing and entire-screen sharing if needed. If any notes, black rectangles, or workspace appear unexpectedly, stop sharing and use tab sharing. Do not use full-screen mode until it passes on your computer.
- The extension does not record or transmit website content. It sends configured-site URLs locally, removing common sensitive query parameters; still avoid sites that embed secrets in URLs. On unrelated tabs the presenter receives an empty URL, so auto mode clears notes.
- All manual images are local PNG/JPEG/WebP/GIF data URLs. Markdown is rendered with text nodes; raw HTML/active links and external media are not executed or fetched.
- Uninstall native bridge with `scripts/native/UNREGISTER.ps1`.

## Features

- Embedded English prompt generator with configurable base URL, language, and duration; Arabic output by default. Import/export versioned JSON, validate routes, duplicate IDs, cross-references, image types and size.
- Editable projects, pages, slides, Markdown preview, notes and checklists, optional manual local images, auto-save, local storage, Arabic/English labels and RTL/LTR themes.
- Match exact paths, dynamic `:id` segments, terminal wildcards, query constraints and hash. Base URL restricts the origin and optional path prefix.
- Independent draggable/resizable presenter, opacity/font/scroll speed, focus and teleprompter views, timer, slide navigation and completion checklist.
- Optional click-through and global shortcuts: Ctrl+Shift+P presenter toggle, Ctrl+Shift+M workspace, Ctrl+Shift+X click-through, Ctrl+Shift+Left/Right slide navigation. If a shortcut conflicts with another app, it may not register; use on-screen controls.

## Arabic instructions

١. شغّل SETUP.cmd ثم START.cmd. ٢. حمّل مجلد extension من صفحة إضافات Chrome. ٣. سجّل ID الإضافة عبر REGISTER.cmd. ٤. افتح الموقع وأضف عنوانه الأساسي نفسه في الإضافة وPresentFlow. ٥. انسخ البرومبت الإنجليزي إلى وكيل التطوير ثم استورد ملف JSON العربي. ٦. اختبر اجتماع Google Meet حقيقيًا مع شخص آخر قبل العرض. مشاركة تبويب Chrome هي الخيار المفضل.

## Development

```bash
npm install
npm run check
npm test
npm start
npm run pack:win
```

The Windows installer is unsigned unless you configure code signing separately. The installer includes the unpacked extension and native registration scripts; use the workspace buttons to locate them. Windows runtime, native relay, actual Google Meet exclusion and installer require validation on a Windows computer. Unit tests do not establish those outcomes. Non-Windows runs are for development/manual review only. The Markdown renderer supports headings, paragraphs, emphasis, lists, tables, quotes, inline code and fenced code; it is not a full CommonMark engine, Mermaid/LaTeX rendering is not included. The UI is intentionally local-first and does not auto-generate presentation content by itself: an external agent performs the inspection.

## Data contract

`shared/schema.json` documents the JSON structure. `shared/core.js` performs additional validation including unique IDs, route matching syntax and nextRoute references. Base path is relative to the application base URL. The actual site is never embedded or modified by PresentFlow. JSON export includes project content, not session checklist progress.
