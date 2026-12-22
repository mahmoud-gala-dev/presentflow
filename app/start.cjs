const { app } = require("electron");
if (!app.requestSingleInstanceLock()) app.quit();
else require("./main.cjs")();
