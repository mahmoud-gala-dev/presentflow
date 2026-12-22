# PresentFlow 1.1.0

مساعد لشرح المواقع في الاجتماعات على Windows. تظهر الملاحظات وبطاقات Markdown في نوافذ مستقلة، وتتغيّر حسب رابط الصفحة عند تفعيل إضافة المتصفح.

**[تنزيل السورس الكامل ZIP](https://github.com/mahmoud-gala-dev/presentflow/archive/refs/heads/main.zip)** · **[التقرير العربي ودليل الإعداد](PresentFlow-Report-AR.md)** · **[برومبت الاختبار والإصلاح](PresentFlow-Audit-Fix.md)**

## ابدأ من هنا

1. نزّل السورس وفك الضغط بالكامل. ثبّت Node.js LTS بإصدار 22.12 أو أحدث مع npm. يحتاج التشغيل الأول إلى اتصال بالإنترنت.
2. شغّل **[RUN-PRESENTFLOW.cmd](RUN-PRESENTFLOW.cmd)** من مجلد المشروع على جهازك.
3. لمتابعة روابط الموقع تلقائيًا، حمّل [مجلد الإضافة](extension) في Chrome أو Edge ثم اتبع خطوات الربط في [الدليل العربي](PresentFlow-Report-AR.md).
4. شارك تبويب الموقع وحده وجرّب «بروفة الخصوصية» من جهاز ثانٍ قبل عرض أي ملاحظات حساسة. لم تُختبر مشاركة Meet فعليًا أثناء تجهيز هذه النسخة.

| المهمة | الملف |
|---|---|
| تشغيل الاختبارات المحلية من السورس | [TEST-ALL.cmd](TEST-ALL.cmd) |
| فحص اتصال وسيط Windows بعد تسجيله | [CHECK-BRIDGE.cmd](scripts/native/CHECK-BRIDGE.cmd) |
| بناء مجلد Windows x64 المحمول محليًا | [BUILD-WINDOWS.cmd](BUILD-WINDOWS.cmd) |
| مراجعة نتائج الاختبارات السابقة | [evidence](evidence) |

ملف ZIP الخاص بالمستودع يحتوي على السورس. لبناء النسخة المحمولة شغّل أمر البناء أعلاه ثم افتح مجلد **dist/PresentFlow-Windows-x64**. يمكنك نقل المجلد بالكامل إلى جهاز Windows x64 آخر دون تثبيت Node.js عليه.

## Windows x64 portable

Extract the whole portable ZIP. Start RUN-PRESENTFLOW.cmd or PresentFlow.exe. The folder includes Electron, the project code, resources/extension and resources/native. Keep the folder in a stable location. The application has no trial limit and needs no subscription, login or API key. This distribution has no publisher signature from the project owner. Verify the source and package before execution.

## Source

Use Node.js LTS 22.12+ with npm. RUN-PRESENTFLOW.cmd installs the dependencies from the lockfile on first run, checks syntax and tests, then starts Electron. Re-run after extracting a fresh copy to upgrade. TEST-ALL.cmd runs unit and Electron integration tests in an isolated app profile and writes logs under evidence. BUILD-WINDOWS.cmd creates dist/PresentFlow-Windows-x64, preserving the Electron license and third-party notices. Move any previous output first. This is a portable directory. A signing certificate and NSIS installer are not provided.

Run from the project root on a development machine with GUI support.

~~~sh
npm ci
node node_modules/electron/install.js
npm run check
npm test
npm run test:desktop
npm start
npm run pack:win
~~~

## Browser connection

1. Use the app's extension-folder button. In chrome://extensions or edge://extensions enable Developer mode, load that unpacked folder and copy its 32-letter ID.
2. Open the Windows bridge folder from the app. Read and run REGISTER.cmd once with that ID. It compiles Host.cs locally in Windows PowerShell 5.1 and sets per-user native messaging registration. Run CHECK-BRIDGE.cmd while the desktop app is open. Use UNREGISTER.ps1 to remove the registration and dedicated relay files when no longer needed.
3. Select the target project. Set the identical base URL in the extension and project. Enable sync, save on the site tab and choose Auto sync in the desktop workspace. Moving an unpacked extension may change its ID. Register it again if needed.
4. The website is not modified. The extension follows the active browser tab, not the audience's selection. When switching tabs, explicitly check the meeting's sharing target.

## Privacy

Use Privacy rehearsal and join the meeting from a second device before displaying any real notes. Share only the website tab. Verify the separate numbered point, open card, workspace and presenter are absent on that device. Windows capture protection is a best-effort request. A local PASS, the application's status and a successful bridge ping cannot establish viewer privacy. If anything leaks, stop sharing. Ctrl+Shift+F8 hides all app windows, Ctrl+Shift+M restores the manager. Opening the application again also restores the manager.

The app stores projects and progress in IndexedDB and quick notes separately in localStorage. Export JSON includes private slide notes, points and local images. It excludes meeting scratch notes and completion state. Treat exports as confidential. The reference fixture in examples/ is used by tests and is never automatically imported.
