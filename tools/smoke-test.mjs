// Headless smoke test: drive the launcher with "remote" keys the way a TV
// would, boot cores and make sure RetroArch renders without errors.
//
// Usage: node smoke-test.mjs <site url> <rom folder url> [tizenbrew-like url]
//   - scenario "menu": boot the first core straight into the RetroArch menu
//   - scenario "rom":  load a ROM through the network-folder browser
//   - scenario "remote-assets": served from 127.0.0.1 like TizenBrew, so
//     cores and the bundle come cross-origin from GitHub Pages
import { chromium } from "playwright";

const [siteUrl, romUrl, tbUrl, romFile] = process.argv.slice(2);
const browser = await chromium.launch();
let failed = false;

async function scenario(name, url, steps) {
   const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
   const logs = [];
   page.on("console", (m) => logs.push(`[${m.type()}] ${m.text()}`));
   page.on("pageerror", (e) => logs.push(`[pageerror] ${e.message}`));
   const shot = (n) => page.screenshot({ path: `shot-${name}-${n}.png` });
   try {
      // debug=1: RetroArch's verbose log, which the start check below reads
      await page.goto(url + (url.includes("?") ? "&" : "?") + "debug=1");
      await page.waitForSelector(".tile.focused");
      await steps(page, shot);
      const errors = await page.$eval("#errors", (e) => e.textContent);
      if (errors.trim()) throw new Error("on-screen errors:\n" + errors);
      if (!logs.some((l) => /\[INFO\] RetroArch|RetroArch: /.test(l))) throw new Error("RetroArch did not start");
      console.log(`PASS ${name}`);
   } catch (e) {
      failed = true;
      console.error(`FAIL ${name}: ${e.stack || e}`);
      await shot("error").catch(() => {});
   }
   console.log(`--- ${name} log (tail) ---\n` + logs.slice(-40).join("\n"));
   await page.close();
}

// Simulates a TV remote key (TV keys have keyCodes but no event.code).
async function remoteKey(page, keyCode) {
   const fire = (type) => page.evaluate(([type, keyCode]) => {
      const e = new KeyboardEvent(type, { bubbles: true });
      Object.defineProperty(e, "keyCode", { get: () => keyCode });
      window.dispatchEvent(e);
   }, [type, keyCode]);
   await fire("keydown");
   await page.waitForTimeout(150);
   await fire("keyup");
}

async function bootMenu(page, shot) {
   await shot("1-home");
   await page.keyboard.press("Enter"); // first system (FCEUmm)
   await page.waitForSelector("#screen-source.active");
   for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowDown"); // last entry: menu
   await page.keyboard.press("Enter");
   await page.waitForSelector("body.playing", { timeout: 180000 });
   await page.waitForTimeout(8000);
   await shot("2-menu");
   await page.keyboard.press("ArrowDown");
   await page.waitForTimeout(300);
   await page.keyboard.press("ArrowDown");
   await page.waitForTimeout(1000);
   await shot("3-menu-nav");
}

await scenario("menu", siteUrl, bootMenu);

await scenario("rom", siteUrl, async (page, shot) => {
   await page.keyboard.press("Enter"); // FCEUmm
   await page.waitForSelector("#screen-source.active");
   await page.keyboard.press("Enter"); // network folder (first entry without USB)
   await page.waitForSelector("#screen-url.active");
   await page.fill("#url-input", romUrl);
   await page.keyboard.press("Enter");
   await page.waitForSelector("#screen-browser.active .item.focused");
   await shot("1-browser");
   await page.keyboard.press("Enter"); // first ROM
   await page.waitForSelector("body.playing", { timeout: 180000 });
   await page.waitForTimeout(6000);
   await shot("2-game");
   // Red key on the remote opens the RetroArch menu
   const before = await page.screenshot();
   await remoteKey(page, 403);
   await page.waitForTimeout(1500);
   const after = await page.screenshot({ path: "shot-rom-3-quickmenu.png" });
   if (before.equals(after)) throw new Error("red key did not change the screen (menu not opened)");
});

if (tbUrl) await scenario("remote-assets", tbUrl, bootMenu);

await scenario("sample", siteUrl + "?fps=1", async (page, shot) => {
   await page.click("#btn-samples");
   await page.waitForSelector("#screen-samples.active .item.focused");
   await shot("1-list");
   const n = await page.$$eval("#samples-list .item", (e) => e.length);
   if (n < 5) throw new Error(`expected 5 sample games, got ${n}`);
   await page.keyboard.press("Enter"); // first sample (SNES)
   await page.waitForSelector("body.playing", { timeout: 180000 });
   await page.waitForTimeout(8000);
   await shot("2-game");
});

await scenario("n64", siteUrl + "?fps=1", async (page, shot) => {
   await page.click('.tile:has-text("Nintendo 64")');
   await page.waitForSelector("#screen-source.active");
   await page.keyboard.press("Enter"); // network folder
   await page.waitForSelector("#screen-url.active");
   await page.fill("#url-input", romUrl);
   await page.keyboard.press("Enter");
   await page.waitForSelector("#screen-browser.active .item.focused");
   await page.keyboard.press("Enter");
   await page.waitForSelector("body.playing", { timeout: 180000 });
   await page.waitForTimeout(15000);
   await shot("1-game");
   await page.waitForTimeout(30000);
   await shot("2-game-later");
   await remoteKey(page, 403); // red key -> RetroArch menu
   await page.waitForTimeout(2000);
   await shot("3-menu");
});

if (romFile) await scenario("phone", siteUrl, async (page, shot) => {
   await page.waitForSelector("#phone-panel svg", { timeout: 20000 });
   const phoneUrl = await page.$eval("#phone-url", (e) => e.textContent);
   await shot("1-qr");
   const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
   // the QR points at the TV's LAN address; in CI that is this runner
   await phone.goto(phoneUrl);
   await phone.setInputFiles("#file", romFile);
   await phone.screenshot({ path: "shot-phone-2-phone.png" });
   await phone.click("#send");
   await phone.waitForSelector("#status.ok", { timeout: 30000 });
   await phone.screenshot({ path: "shot-phone-3-phone-sent.png" });
   await page.waitForSelector("body.playing", { timeout: 180000 });
   await page.waitForTimeout(6000);
   await shot("4-game");
   await phone.close();
});

await browser.close();
process.exit(failed ? 1 : 0);
