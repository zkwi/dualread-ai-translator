const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { createHarnessPage, runTranslation } = require("./e2e-local-fixtures");
const { BASE_CSS, VIEWPORTS, fixtures } = require("./fixtures/layout-sites");
const {
  classifyLayoutMetrics,
  collectLayoutMetrics,
  recordLayoutSnapshot
} = require("./helpers/layout-assertions");

const outputDir = path.resolve(__dirname, "..", "test-results", "layout");

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

async function main() {
  fs.mkdirSync(outputDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const results = [];

  try {
    for (const fixture of fixtures) {
      for (const viewport of VIEWPORTS) {
        const page = await createHarnessPage(browser, {
          html: fixture.html,
          viewport: { width: viewport.width, height: viewport.height },
          bodyStyle: fixture.bodyStyle || "margin:0;padding:0",
          extraCss: `${BASE_CSS}\n${fixture.extraCss || ""}`,
          maxElementsPerScan: 60,
          maxRequestsPerPage: 100,
          targetLanguage: fixture.targetLanguage || "简体中文",
          translationText: fixture.translationText || "",
          translateDelayMs: fixture.scenario === "x-rerender" ? 500 : 0
        });

        try {
          if (fixture.colorScheme) {
            await page.emulateMedia({ colorScheme: fixture.colorScheme });
          }
          await page.waitForTimeout(60);
          const before = await recordLayoutSnapshot(page);
          if (fixture.scenario === "x-rerender") {
            await runXRerenderScenario(page);
          } else {
            await runTranslation(page, 700);
          }

          const metrics = await collectLayoutMetrics(page, before);
          const themeChecks = await collectThemeDiagnostics(page);
          if (themeChecks.length > 0) {
            metrics.themeChecks = themeChecks;
          }
          const classification = classifyLayoutMetrics(metrics);
          if (fixture.scenario === "x-rerender" && metrics.logicalRequestCount !== 2) {
            classification.status = "FAIL";
            classification.issues.push(`逻辑内容请求数应为 2，实际为 ${metrics.logicalRequestCount}`);
          }
          if (fixture.exactTranslationCount && metrics.translationCount !== metrics.sourceCount) {
            classification.status = "FAIL";
            classification.issues.push(`译文节点数应等于目标源块数 ${metrics.sourceCount}，实际为 ${metrics.translationCount}`);
          }
          for (const check of themeChecks) {
            if (check.localTheme !== check.expectedLocalTheme) {
              classification.status = "FAIL";
              classification.issues.push(`${check.id} 局部主题应为 ${check.expectedLocalTheme}，实际为 ${check.localTheme}`);
            }
            if (!(check.contrastRatio >= 4.5)) {
              classification.status = "FAIL";
              classification.issues.push(`${check.id} 译文对比度应 >= 4.5，实际为 ${check.contrastRatio}`);
            }
          }

          const screenshot = `${fixture.key}-${viewport.name}.png`;
          await page.screenshot({ path: path.join(outputDir, screenshot), fullPage: true });
          results.push({
            key: fixture.key,
            site: fixture.site,
            archetype: fixture.archetype,
            viewport: viewport.name,
            viewportSize: `${viewport.width}x${viewport.height}`,
            status: classification.status,
            issues: classification.issues,
            metrics,
            screenshot
          });
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(outputDir, "results.json"), `${JSON.stringify(results, null, 2)}\n`);
  const summary = {
    total: results.length,
    pass: results.filter((result) => result.status === "PASS").length,
    fail: results.filter((result) => result.status === "FAIL").length,
    failures: results
      .filter((result) => result.status === "FAIL")
      .map((result) => `${result.site}/${result.viewport}: ${result.issues.join("；")}`)
  };
  console.log(JSON.stringify(summary, null, 2));
  if (summary.fail > 0) process.exitCode = 1;
}

async function runXRerenderScenario(page) {
  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    const oldSource = document.getElementById("x-inflight-source");
    const freshSource = document.createElement("div");
    freshSource.id = "x-inflight-source-fresh";
    freshSource.dataset.testSource = "";
    freshSource.dataset.testid = "tweetText";
    freshSource.textContent = oldSource.textContent;
    oldSource.insertAdjacentElement("afterend", freshSource);
    oldSource.remove();
  });
  await page.waitForTimeout(850);
  await page.evaluate(() => {
    const oldSource = document.getElementById("x-done-source");
    const freshSource = document.createElement("div");
    freshSource.id = "x-done-source-fresh";
    freshSource.dataset.testSource = "";
    freshSource.dataset.testid = "tweetText";
    freshSource.textContent = oldSource.textContent;
    oldSource.parentElement.appendChild(freshSource);
    oldSource.remove();
  });
  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(850);
}

async function collectThemeDiagnostics(page) {
  return page.evaluate(() => {
    const parseColor = (raw) => {
      const match = String(raw || "").match(/rgba?\(([^)]+)\)/i);
      if (!match) return null;
      const parts = match[1].replace(/\//g, " ").split(/[,\s]+/).filter(Boolean).map(Number);
      if (parts.length < 3 || parts.some((value) => Number.isNaN(value))) return null;
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length >= 4 ? parts[3] : 1 };
    };
    const composite = (fg, bg) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
      a: 1
    });
    const luminance = ({ r, g, b }) => {
      const channel = (v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    };
    const resolveBg = (element) => {
      const chain = [];
      for (let node = element; node && node.nodeType === Node.ELEMENT_NODE; node = node.parentElement) {
        chain.unshift(node);
      }
      let bg = { r: 255, g: 255, b: 255, a: 1 };
      for (const node of chain) {
        const parsed = parseColor(getComputedStyle(node).backgroundColor);
        if (parsed && parsed.a > 0) bg = composite(parsed, bg);
      }
      return bg;
    };

    const rootTheme = document.documentElement.dataset.llmTranslatorTheme || "";
    return Array.from(document.querySelectorAll("[data-expected-local-theme]")).map((container, index) => {
      const node = container.querySelector(".llm-bilingual-translation");
      if (!node) {
        return {
          id: container.id || `theme-unit-${index}`,
          rootTheme,
          expectedLocalTheme: container.dataset.expectedLocalTheme,
          localTheme: "",
          color: "",
          contrastRatio: 0
        };
      }
      const style = getComputedStyle(node);
      const fg = parseColor(style.color) || { r: 0, g: 0, b: 0, a: 1 };
      const bg = resolveBg(node);
      const l1 = luminance(fg.a < 1 ? composite(fg, bg) : fg);
      const l2 = luminance(bg);
      return {
        id: container.id || `theme-unit-${index}`,
        rootTheme,
        expectedLocalTheme: container.dataset.expectedLocalTheme,
        localTheme: node.dataset.llmTranslatorLocalTheme || "",
        color: style.color,
        contrastRatio: Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100
      };
    });
  });
}
