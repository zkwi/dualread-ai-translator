const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { STUDY_LESSON } = require("./fixtures/study-lesson.js");

const extensionDir = path.resolve(__dirname, "..");

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

async function main() {
  const browser = await chromium.launch({ headless: true });

  try {
    if (process.env.TEST_FILTER === "options-connection-layout") {
      await testOptionsGroupsConnectionSettingsTogether(browser);
      return;
    }
    if (process.env.TEST_FILTER === "streaming-settings") {
      await testOptionsOnlyShowsEssentialSettings(browser);
      await testOptionsEnterRunsApiTestWhenReady(browser);
      await testOptionsApiFallbackExplainsNonStreaming(browser);
      return;
    }
    if (process.env.TEST_FILTER === "settings-races") {
      await testOptionsIgnoresStaleApiTestResults(browser);
      await testOptionsApiTestFollowsCurrentUiLanguage(browser);
      return;
    }
    if (process.env.TEST_FILTER === "study") {
      await runStudyReaderTests(browser);
      return;
    }
    await testPopupDisablesVisibilityWithoutTranslations(browser);
    await testPopupShowsBrandAndConfigNotice(browser);
    await testPopupShowsProviderAndModelSummary(browser);
    await testPopupShowsThinkingStrategySummary(browser);
    await testPopupActionTitlesExplainEnabledActions(browser);
    await testPopupClearRequiresConfirm(browser);
    await testPopupShowsAutoSkipNotice(browser);
    await testPopupShowsAutoUnconfiguredNotice(browser);
    await testPopupAutoToggleSavesAndTriggersCurrentTab(browser);
    await testPopupAutoToggleSkipClearsActiveState(browser);
    await testPopupRerendersAfterStatsRefresh(browser);
    await testPopupActionFailureRestoresStoredState(browser);
    await testPopupInitFailureShowsRecoverableState(browser);
    await testPopupUnknownInitFailureShowsReadableMessage(browser);
    await testPopupEnglishLayoutDoesNotOverflow(browser);
    await testPopupLocalizedLayoutsDoNotOverflow(browser);
    await testPopupFourLocalesHeightAndStatsFit(browser);
    await testPopupDangerButtonStyleAndDarkContrast(browser);
    await testPopupActivePollingAndErrorStatus(browser);
    await testPopupKeepsStableChromePopupWidth(browser);
    await testPopupPrimaryButtonsShowPendingText(browser);
    await testPopupScanSkipKeepsIdleState(browser);
    await testPopupDisplayModeToggleSavesAndApplies(browser);
    await testPopupExplainsUnsupportedPages(browser);
    await testOptionsDisablesTestButtonWhilePending(browser);
    await testOptionsIgnoresStaleApiTestResults(browser);
    await testOptionsApiTestFollowsCurrentUiLanguage(browser);
    await testOptionsActionsKeepTestApiPrimary(browser);
    await testUiDefinesKeyboardFocusStyles(browser);
    await testOptionsSetupStatusGuidesConnection(browser);
    await testOptionsLoadFailureShowsDefaultsAndError(browser);
    await testOptionsSetupStatusShowsApiFailure(browser);
    await testOptionsEnterRunsApiTestWhenReady(browser);
    await testOptionsTestApiSavesSettingsBeforeRequest(browser);
    await testOptionsPersistsDetectedThinkingStrategy(browser);
    await testOptionsApiExceptionShowsFailureState(browser);
    await testOptionsUnknownApiExceptionShowsReadableMessage(browser);
    await testOptionsApiSuccessMessageIsCompact(browser);
    await testOptionsChangeEventSavesApiKey(browser);
    await testOptionsProviderPresetUpdatesConnection(browser);
    await testOptionsHelpTextUpdates(browser);
    await testOptionsProviderThinkingHints(browser);
    await testOptionsCanRevealAndHideApiKey(browser);
    await testOptionsDestructiveActionsRequireConfirm(browser);
    await testOptionsLanguageSelectionSaves(browser);
    await testOptionsLanguageStatusWarnsOnSameLanguage(browser);
    await testOptionsCanChangeInterfaceLanguage(browser);
    await testOptionsEnglishMicrocopyIsUserFacing(browser);
    await testOptionsLayoutDoesNotOverflow(browser);
    await testOptionsGroupsConnectionSettingsTogether(browser);
    await testOptionsOnlyShowsEssentialSettings(browser);
    await testOptionsPreservesHiddenStoredSettings(browser);
    await testOptionsDisplayModeAutoSaves(browser);
    await testOptionsAdvancedSettingsCanExpand(browser);
    await testOptionsPagehideFlushesPendingApiKey(browser);
    await testOptionsCleanPagehideDoesNotOverwriteStorage(browser);
    await testOptionsStorageOnChangedSyncsWithoutClobberingDirty(browser);
    await testOptionsLocalProviderAndUiLanguageStatusSync(browser);
    await testOptionsConcurrencyClampAndInvalidApiUrlGuard(browser);
    await testOptionsDarkModePrimaryButtonContrast(browser);
    await testOptionsSavesCustomTranslationPrompt(browser);
    await testOptionsResetPromptRequiresConfirm(browser);
    await testOptionsAutoSavesChangedSettings(browser);
    await runStudyReaderTests(browser);
  } finally {
    await browser.close();
  }

  console.log("ui fixture tests passed");
}

async function runStudyReaderTests(browser) {
  await testPopupStudyButtonOpensReader(browser);
  await testReaderStreamsLessonWithHighlights(browser);
  await testReaderKeepsSelectionWhileNotesStream(browser);
  await testReaderKeepsArticleDomDuringTranslationStream(browser);
  await testReaderDuplicateParagraphNumbersToggleIndependently(browser);
  await testReaderHotSyncsSettingsViaStorageOnChanged(browser);
  await testReaderParagraphTranslationAndVocabularyPopover(browser);
  await testReaderParagraphTranslationAndVocabularyPopover(browser, { width: 390, height: 844 });
  await testReaderPopoverFitsViewport(browser);
  await testReaderChapterLinksClearToolbar(browser);
  await testReaderLevelSwitchCancelsAndRestarts(browser);
  await testReaderShowsBlockingStates(browser);
  await testReaderStopAndNotices(browser);
  await testReaderWarnsOnIncompleteLessons(browser);
  await testReaderLayoutDoesNotOverflow(browser);
  await testReaderPrintsLesson(browser);
  await testReaderDarkModeContrast(browser);
}

async function testPopupStudyButtonOpensReader(browser) {
  const page = await createPopupPage(browser, {
    settings: { apiKey: "saved-key", model: "test-model" },
    pageStats: { ok: true, active: false, stats: { translated: 0, failed: 0, translationVisible: true } }
  });
  await page.waitForFunction(() => document.getElementById("study").disabled === false);
  assert.match(await page.locator("#study").getAttribute("title"), /新标签页/);
  await page.evaluate(() => {
    window.close = () => {
      window.__closed = true;
    };
  });
  await page.click("#study");
  await page.waitForFunction(() => window.__closed === true);
  const message = await page.evaluate(() => window.__runtimeMessages.find((item) => item.action === "open_study_mode"));
  assert.strictEqual(message.tab.id, 1);
  await page.close();

  const unsupported = await createPopupPage(browser, {
    tabUrl: "chrome://extensions/",
    settings: { apiKey: "saved-key", model: "test-model" },
    pageStats: { ok: true, active: false, stats: { translated: 0, failed: 0, translationVisible: true } }
  });
  await unsupported.waitForFunction(() => document.getElementById("status").textContent.includes("不支持翻译"));
  assert.strictEqual(await unsupported.locator("#study").isDisabled(), true);
  await unsupported.close();

  const unconfigured = await createPopupPage(browser, {
    settings: { apiKey: "", model: "test-model" },
    pageStats: { ok: true, active: false, stats: { translated: 0, failed: 0, translationVisible: true } }
  });
  await unconfigured.waitForFunction(() => document.getElementById("configNotice").hidden === false);
  assert.strictEqual(await unconfigured.locator("#study").isDisabled(), true);
  assert.match(await unconfigured.locator("#study").getAttribute("title"), /API Key/);
  await unconfigured.close();
}

async function testReaderStreamsLessonWithHighlights(browser) {
  const page = await createReaderPage(browser);
  const start = await waitForReaderStart(page);
  assert.strictEqual(start.sourceId, "source-1");
  assert.strictEqual(start.level, "cet6");
  assert.strictEqual(start.refresh, false);

  const splitAt = STUDY_LESSON.indexOf("## A long wait");
  await page.evaluate((partial) => {
    window.__emitForLastStart({ type: "source", title: "City opens new library - Example", url: "https://example.com/news", source: "page", chars: 900, cut: false });
    window.__emitForLastStart({ type: "started" });
    window.__emitForLastStart({ type: "delta", delta: partial });
  }, STUDY_LESSON.slice(0, splitAt));
  await page.waitForFunction(() => document.querySelector("#article p[data-n='1']"));
  assert.strictEqual(await page.locator("#article .typing").count(), 1, "正在写的段落应显示光标");
  assert.strictEqual(await page.locator("#progress").isVisible(), true);
  assert.match(await page.locator("#progressText").textContent(), /正在生成：正文/);
  assert.strictEqual(await page.locator("#actionButton").textContent(), "停止");
  assert.strictEqual(await page.locator("#study-VOCAB .pending").textContent(), "等待生成…");

  await page.evaluate(({ rest, lesson }) => {
    window.__emitForLastStart({ type: "delta", delta: rest });
    window.__emitForLastStart({ type: "done", text: lesson, finishReason: "stop" });
  }, { rest: STUDY_LESSON.slice(splitAt), lesson: STUDY_LESSON });
  await page.waitForFunction(() => document.querySelectorAll(".vocab-card").length === 4);

  assert.deepStrictEqual(
    await page.locator("#article mark.term").evaluateAll((marks) => marks.map((mark) => [mark.dataset.vocab, mark.textContent])),
    [["0", "council"], ["1", "campaigned"], ["2", "falling apart"], ["3", "host"]],
    "词汇表里的原形要在正文中按出现顺序标到变形上"
  );
  assert.strictEqual(await page.locator("#article strong.key").count(), 2);
  assert.strictEqual(await page.locator("#article strong.key mark.term").count(), 2, "关键句里的重点词要嵌套显示");
  assert.deepStrictEqual(await page.locator("#article .gloss").allTextContents(), ["市议会", "奔走争取", "破败", "举办"], "词汇后要旁注语境短义，漏写时取第一个义项");
  assert.strictEqual(await page.locator("#article h2").textContent(), "A long wait");
  assert.strictEqual(await page.locator("#title").textContent(), "City opens new library");
  assert.match(await page.locator("#source").textContent(), /example\.com/);
  assert.match(await page.locator("#meta").textContent(), /4 处重点词汇 · 2 句关键句/);
  assert.deepStrictEqual(
    await page.locator("#study-SENTENCES .label").allTextContents(),
    ["主干", "结构"],
    "模型输出的英文标签按界面语言显示，大小写不敏感"
  );
  assert.deepStrictEqual(
    await page.locator("#study-PARAGRAPHS .outline a").evaluateAll((links) => links.map((link) => [link.getAttribute("href"), link.textContent])),
    [["#p-1", "¶1–2"], ["#p-3", "¶3"]]
  );
  assert.strictEqual(await page.locator("#study-GRAMMAR blockquote mark").textContent(), "ending years of delays");
  assert.strictEqual(await page.locator("#study-TRANSLATION p[data-n]").count(), 3);
  assert.strictEqual(await page.locator("#study-TRANSLATION h3").textContent(), "漫长的等待");
  assert.strictEqual(await page.locator("#translationBody").isVisible(), false, "全文翻译默认折叠");
  assert.strictEqual(await page.locator("#article .zh:visible").count(), 0, "段落译文默认不显示");
  assert.strictEqual(await page.locator("#article [data-tr]").count(), 3);
  assert.strictEqual(await page.locator("#studyNav a").count(), 5);
  assert.strictEqual(await page.locator("#progress").isVisible(), false);
  assert.strictEqual(await page.locator("#actionButton").textContent(), "重新生成");
  assert.match(await page.locator("#footStatus").textContent(), /已完成 · 用时 \d+ 秒 · 模型：test-model/);
  assert.match(await page.title(), /^City opens new library - DualRead 学习模式$/);
  await page.close();
}

async function testReaderKeepsSelectionWhileNotesStream(browser) {
  const page = await createReaderPage(browser);
  await waitForReaderStart(page);
  const grammarStart = STUDY_LESSON.indexOf("@@GRAMMAR\n") + "@@GRAMMAR\n".length;
  await page.evaluate((partial) => {
    window.__emitForLastStart({ type: "started" });
    window.__emitForLastStart({ type: "delta", delta: partial });
  }, STUDY_LESSON.slice(0, grammarStart));
  await page.waitForFunction(() => document.querySelectorAll("#article mark.term").length === 4);
  await page.evaluate(() => {
    const paragraph = document.getElementById("p-2");
    paragraph.__marker = true;
    const range = document.createRange();
    range.selectNodeContents(paragraph);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });

  await page.evaluate((more) => window.__emitForLastStart({ type: "delta", delta: more }),
    STUDY_LESSON.slice(grammarStart, STUDY_LESSON.indexOf("@@SENTENCES")));
  await page.waitForFunction(() => document.querySelectorAll("#study-GRAMMAR .note-card").length === 1);
  await page.waitForTimeout(300);
  assert.strictEqual(await page.evaluate(() => document.getElementById("p-2").__marker === true), true, "笔记流式输出期间正文 DOM 不应反复重建");
  assert.match(await page.evaluate(() => getSelection().toString()), /Residents had campaigned/, "读者在正文里选中的文字不应被冲掉");
  assert.strictEqual(await page.locator("#study-GRAMMAR .typing").count(), 1, "正在写的一节显示光标");

  await page.evaluate((lesson) => window.__emitForLastStart({ type: "done", text: lesson, finishReason: "stop" }), STUDY_LESSON);
  await page.waitForFunction(() => document.getElementById("progress").hidden === true);
  assert.strictEqual(await page.locator(".typing").count(), 0, "生成结束后不能残留光标");
  await page.close();
}

async function testReaderKeepsArticleDomDuringTranslationStream(browser) {
  const page = await createReaderPage(browser);
  await waitForReaderStart(page);
  const translationStart = STUDY_LESSON.indexOf("@@TRANSLATION\n");
  const translationBodyStart = translationStart + "@@TRANSLATION\n".length;
  const secondTranslationParagraph = STUDY_LESSON.indexOf("\n¶2 ", translationBodyStart);
  const grammarStart = STUDY_LESSON.indexOf("\n@@GRAMMAR\n");

  await page.evaluate((partial) => {
    window.__emitForLastStart({ type: "source", title: "City opens new library", url: "https://example.com/news", source: "page", chars: 900, cut: false });
    window.__emitForLastStart({ type: "started" });
    window.__emitForLastStart({ type: "delta", delta: partial });
  }, STUDY_LESSON.slice(0, translationStart));
  await page.waitForFunction(() => document.querySelectorAll("#article mark.term").length === 4);
  assert.strictEqual(await page.locator("#article [data-tr]").count(), 0);

  await page.click("#article mark.term[data-vocab='1']");
  await page.waitForFunction(() => document.getElementById("popover").hidden === false);
  await page.evaluate(() => {
    for (const id of ["p-1", "p-2", "p-3"]) {
      document.getElementById(id).__keepRef = id;
    }
    const activeMark = document.querySelector("#article mark.term[data-vocab='1']");
    activeMark.__keepMarkRef = true;
    const p1 = document.getElementById("p-1");
    const range = document.createRange();
    range.selectNodeContents(p1);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });

  await page.evaluate((chunk) => window.__emitForLastStart({ type: "delta", delta: chunk }),
    STUDY_LESSON.slice(translationStart, secondTranslationParagraph));
  await page.waitForFunction(() => Boolean(document.querySelector("#article [data-tr='1']")));

  await page.evaluate((chunk) => window.__emitForLastStart({ type: "delta", delta: chunk }),
    STUDY_LESSON.slice(secondTranslationParagraph, grammarStart));
  await page.waitForFunction(() => Boolean(document.querySelector("#article [data-tr='3']")));

  const preserved = await page.evaluate(() => {
    const activeMark = document.querySelector("#article mark.term[data-vocab='1']");
    return {
      p1: document.getElementById("p-1")?.__keepRef === "p-1",
      p2: document.getElementById("p-2")?.__keepRef === "p-2",
      p3: document.getElementById("p-3")?.__keepRef === "p-3",
      markSame: activeMark?.__keepMarkRef === true,
      markActive: activeMark?.classList.contains("active") === true,
      markExpanded: activeMark?.getAttribute("aria-expanded"),
      popoverHidden: document.getElementById("popover").hidden,
      selectionText: getSelection().toString()
    };
  });
  assert.strictEqual(preserved.p1 && preserved.p2 && preserved.p3, true, `@@TRANSLATION 流式追加期间正文段落 DOM 引用不能重建：${JSON.stringify(preserved)}`);
  assert.strictEqual(preserved.markSame, true, "流式译文阶段原有重点词节点不能被替换");
  assert.strictEqual(preserved.markActive, true, "流式译文阶段活跃词高亮态应保持");
  assert.strictEqual(preserved.markExpanded, "true");
  assert.strictEqual(preserved.popoverHidden, false, "流式译文阶段已打开的词汇弹层不能关闭");
  assert.match(preserved.selectionText, /city council/, "流式译文阶段正文选区不能丢失");

  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.getElementById("popover").hidden === true);
  assert.strictEqual(await page.locator("#article mark.term[data-vocab='1']").evaluate((mark) => mark === document.activeElement), true, "关闭弹层后焦点应回到未重建的原活跃词节点");

  await page.click("#article [data-tr='2']");
  assert.strictEqual(await page.locator("#zh-2").isVisible(), true);
  assert.match(await page.locator("#zh-2").textContent(), /居民们自 2019 年起/);
  await page.close();
}

async function testReaderDuplicateParagraphNumbersToggleIndependently(browser) {
  const duplicateLesson = [
    "@@TITLE",
    "Duplicate markers lesson",
    "@@ARTICLE",
    "¶1 First opening paragraph about local transit improvements.",
    "",
    "¶3 First third-numbered paragraph describing bus schedules.",
    "",
    "¶3 Second third-numbered paragraph describing evening trains.",
    "@@KEY",
    "- First opening paragraph about local transit improvements.",
    "@@VOCAB",
    "- ==transit== [公交] /ˈtrænzɪt/ n. 公共交通",
    "@@TRANSLATION",
    "¶1 关于本地公交改善的第一段。",
    "",
    "¶3 第一个标号为 3 的段落译文（公交时刻）。",
    "",
    "¶3 第二个标号为 3 的段落译文（晚间列车）。",
    "@@GRAMMAR",
    "### 1. 名词修饰",
    "> local ==transit== improvements",
    "- explain: 名词作定语。",
    "@@SENTENCES",
    "### 1. 句子结构",
    "> First opening paragraph about local transit improvements.",
    "- core: First opening paragraph",
    "@@PARAGRAPHS",
    "- ¶1: 开篇说明。",
    "@@END"
  ].join("\n");

  const page = await createReaderPage(browser);
  await finishReaderLesson(page, duplicateLesson);

  const ids = await page.evaluate(() => ({
    p3Count: document.querySelectorAll("[id='p-3']").length,
    p3SecondCount: document.querySelectorAll("[id='p-3-2']").length,
    zh3Count: document.querySelectorAll("[id='zh-3']").length,
    zh3SecondCount: document.querySelectorAll("[id='zh-3-2']").length,
    toggleKeys: Array.from(document.querySelectorAll("#article button[data-tr]")).map((button) => button.dataset.tr)
  }));
  assert.deepStrictEqual(ids, {
    p3Count: 1,
    p3SecondCount: 1,
    zh3Count: 1,
    zh3SecondCount: 1,
    toggleKeys: ["1", "3", "3-2"]
  }, "重复 ¶3 段号应分配唯一槽位 ID 且不冲突");

  await page.click("#article [data-tr='3']");
  assert.strictEqual(await page.locator("#zh-3").isVisible(), true);
  assert.strictEqual(await page.locator("#zh-3-2").isVisible(), false);
  assert.match(await page.locator("#zh-3").textContent(), /第一个标号为 3/);

  await page.click("#article [data-tr='3-2']");
  assert.strictEqual(await page.locator("#zh-3").isVisible(), true);
  assert.strictEqual(await page.locator("#zh-3-2").isVisible(), true);
  assert.match(await page.locator("#zh-3-2").textContent(), /第二个标号为 3/);

  await page.click("#article [data-tr='3']");
  assert.strictEqual(await page.locator("#zh-3").isVisible(), false);
  assert.strictEqual(await page.locator("#zh-3-2").isVisible(), true);
  await page.close();
}

async function testReaderHotSyncsSettingsViaStorageOnChanged(browser) {
  const page = await createReaderPage(browser, {
    settings: {
      apiUrl: "https://api.example.com/v1/chat/completions",
      model: "old-slow-model",
      disableThinking: true,
      thinkingStrategy: "auto",
      thinkingStrategyDetectionKey: ""
    }
  });
  await finishReaderLesson(page, STUDY_LESSON);

  await page.waitForFunction(() => document.getElementById("notices").textContent.includes("测试 API"));
  assert.match(await page.locator("#footStatus").textContent(), /模型：old-slow-model/);

  await page.evaluate(() => {
    Object.assign(window.__readerSettings, {
      model: "new-fast-model",
      detectedThinkingStrategy: "omit",
      thinkingStrategyDetectionKey: "https://api.example.com/v1/chat/completions\nnew-fast-model"
    });
    window.__emitStorageChange({
      model: { oldValue: "old-slow-model", newValue: "new-fast-model" },
      detectedThinkingStrategy: { oldValue: "", newValue: "omit" },
      thinkingStrategyDetectionKey: {
        oldValue: "",
        newValue: "https://api.example.com/v1/chat/completions\nnew-fast-model"
      }
    }, "local");
  });

  await page.waitForFunction(() => document.getElementById("footStatus").textContent.includes("模型：new-fast-model"));
  assert.doesNotMatch(await page.locator("#notices").textContent(), /测试 API/, "设置热同步后思考警告应立即清除");
  await page.close();
}

async function testReaderParagraphTranslationAndVocabularyPopover(browser, viewport) {
  const page = await createReaderPage(browser, { viewport });
  await finishReaderLesson(page, STUDY_LESSON);

  await page.click("#p-2", { position: { x: 6, y: 12 } });
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator("#zh-2").isVisible(), false, "点击原文不能展开译文");
  assert.strictEqual(await page.locator("#article [data-tr='2']").getAttribute("aria-expanded"), "false");
  await page.click("#p-1 strong.key", { position: { x: 6, y: 12 } });
  await page.locator("#article .gloss").first().click();
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator("#article .zh:visible").count(), 0, "点击关键句或词义旁注不能展开译文");

  await page.click("#article [data-tr='2']");
  assert.strictEqual(await page.locator("#zh-2").textContent(), "居民们自 2019 年起就为这个项目奔走，称旧馆已经破败不堪。");
  assert.strictEqual(await page.locator("#article [data-tr='2']").getAttribute("aria-expanded"), "true");
  assert.strictEqual(await page.locator("#article .zh:visible").count(), 1, "只展开点击「译」按钮的那一段");
  await page.click("#p-2", { position: { x: 6, y: 12 } });
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator("#zh-2").isVisible(), true, "点击原文也不能收起已展开的译文");
  await page.click("#article [data-tr='2']");
  assert.strictEqual(await page.locator("#zh-2").isVisible(), false, "再点「译」收起");
  await page.focus("#article [data-tr='1']");
  await page.keyboard.press("Enter");
  assert.strictEqual(await page.locator("#zh-1").isVisible(), true, "键盘也能展开译文");
  await page.keyboard.press("Space");
  assert.strictEqual(await page.locator("#zh-1").isVisible(), false, "空格键也能收起译文");
  await page.dblclick("#p-3", { position: { x: 6, y: 12 } });
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator("#zh-3").isVisible(), false, "双击选词时不切换译文");

  await page.click("#study-TRANSLATION .section-toggle");
  assert.strictEqual(await page.locator("#translationBody").isVisible(), true);
  assert.strictEqual(await page.locator("#study-TRANSLATION .section-toggle").getAttribute("aria-expanded"), "true");
  await page.click("#study-TRANSLATION .section-toggle");
  assert.strictEqual(await page.locator("#translationBody").isVisible(), false);
  await page.click("#studyNav a[href='#study-TRANSLATION']");
  assert.strictEqual(await page.locator("#translationBody").isVisible(), true, "从章节导航跳到全文翻译时自动展开");

  assert.strictEqual(await page.locator("#article .gloss").first().isVisible(), true);
  await page.uncheck("#glossToggle");
  assert.strictEqual(await page.locator("#article .gloss").first().isVisible(), false);
  assert.ok(await page.evaluate(() => window.__storageUpdates.some((update) => update.studyShowGloss === false)));
  await page.check("#glossToggle");

  await page.click("#article mark.term[data-vocab='2']");
  await page.waitForFunction(() => document.getElementById("popover").hidden === false);
  assert.match(await page.locator("#popover").textContent(), /fall apart/);
  await page.click("#p-3", { position: { x: 6, y: 12 } });
  await page.waitForTimeout(400);
  assert.strictEqual(await page.locator("#popover").isVisible(), false);
  assert.strictEqual(await page.locator("#zh-3").isVisible(), false, "弹层打开时点正文只关闭弹层");
  await page.click("#article mark.term[data-vocab='2']");
  await page.waitForFunction(() => document.getElementById("popover").hidden === false);
  await page.click("#popover [data-goto-vocab]");
  await page.waitForFunction(() => document.getElementById("popover").hidden === true);
  assert.strictEqual(await page.locator("#v-2").evaluate((card) => card.classList.contains("flash")), true);
  assert.strictEqual(await page.locator("#v-2").getAttribute("tabindex"), "-1");
  assert.strictEqual(await page.locator("#v-2").evaluate((card) => card === document.activeElement), true, "跳转词汇表后应聚焦目标词卡");

  await page.focus("#article mark.term[data-vocab='0']");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.getElementById("popover").hidden === false);
  assert.strictEqual(await page.locator("#popover [data-close-popover]").evaluate((button) => button === document.activeElement), true);
  assert.strictEqual(await page.locator("#article mark.term[data-vocab='0']").getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.getElementById("popover").hidden === true);
  assert.strictEqual(await page.locator("#article mark.term[data-vocab='0']").evaluate((mark) => mark === document.activeElement), true);
  assert.strictEqual(await page.locator("#article mark.term[data-vocab='0']").getAttribute("aria-expanded"), "false");
  await page.close();
}

async function testReaderPopoverFitsViewport(browser) {
  for (const viewport of [{ width: 1000, height: 420 }, { width: 320, height: 480 }]) {
    const page = await createReaderPage(browser, { viewport });
    const lesson = STUDY_LESSON.replace("v. 发起运动；争取", `v. 发起运动；争取 ${"A longer explanation that stays readable on a small screen. ".repeat(40)}`);
    await finishReaderLesson(page, lesson);
    const mark = page.locator("#article mark.term[data-vocab='1']");
    await mark.click();
    const box = await page.locator("#popover").boundingBox();
    assert.ok(box.x >= 8 && box.x + box.width <= viewport.width - 8);
    assert.ok(box.y >= 8 && box.y + box.height <= viewport.height - 8, `popover must fit the viewport: ${JSON.stringify(box)}`);
    assert.strictEqual(await page.locator("#popover").evaluate((node) => node.scrollHeight > node.clientHeight), true, "长释义应在弹层内滚动");
    await page.click("#popover [data-close-popover]");
    assert.strictEqual(await page.locator("#popover").isVisible(), false);
    assert.strictEqual(await mark.evaluate((node) => node === document.activeElement), true);
    // 超长释义在矮视口里会盖住词汇本身，这里直接派发点击，只验证“再点一次收起”的逻辑。
    await mark.dispatchEvent("click");
    await mark.dispatchEvent("click");
    assert.strictEqual(await page.locator("#popover").isVisible(), false, "再次点击词汇可收起释义");
    await page.close();
  }
}

async function testReaderChapterLinksClearToolbar(browser) {
  const page = await createReaderPage(browser, { viewport: { width: 320, height: 720 } });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await finishReaderLesson(page, STUDY_LESSON);
  await page.locator("#studyNav a[href='#study-GRAMMAR']").click();
  const bounds = await page.evaluate(() => ({
    heading: document.getElementById("study-GRAMMAR").getBoundingClientRect().top,
    toolbar: document.querySelector(".toolbar").getBoundingClientRect().bottom
  }));
  assert.ok(bounds.heading >= bounds.toolbar, `章节标题不能被固定工具栏挡住：${JSON.stringify(bounds)}`);
  await page.close();
}

async function testReaderLevelSwitchCancelsAndRestarts(browser) {
  const page = await createReaderPage(browser, { stored: { studyLevel: "b2" } });
  const first = await waitForReaderStart(page);
  assert.strictEqual(first.level, "b2", "应恢复上次选择的级别");
  assert.strictEqual(await page.locator("[data-level='b2']").getAttribute("aria-pressed"), "true");

  await page.evaluate(() => window.__emitForLastStart({ type: "started" }));
  await page.click("[data-level='c1']");
  await page.waitForFunction(() => window.__portMessages.filter((message) => message.type === "start").length === 2);
  const messages = await page.evaluate(() => window.__portMessages);
  assert.ok(messages.some((message) => message.type === "cancel" && message.requestId === first.requestId), "切换级别时要取消正在生成的旧请求");
  assert.strictEqual(messages.at(-1).level, "c1");
  assert.ok(await page.evaluate(() => window.__storageUpdates.some((update) => update.studyLevel === "c1")));

  await page.evaluate(({ requestId, lesson }) => {
    window.__emit({ requestId, type: "done", text: lesson });
  }, { requestId: first.requestId, lesson: STUDY_LESSON });
  await page.waitForTimeout(200);
  assert.strictEqual(await page.locator(".vocab-card").count(), 0, "旧请求的结果不能覆盖新级别");

  await finishReaderLesson(page, STUDY_LESSON, { skipStart: true });
  await page.click("#article [data-tr='1']");
  await page.click("#translationToggle");
  await page.click("#actionButton");
  await page.waitForFunction(() => window.__portMessages.filter((message) => message.type === "start").length === 3);
  assert.strictEqual(await page.evaluate(() => window.__portMessages.at(-1).refresh), true, "重新生成要跳过缓存");
  await finishReaderLesson(page, STUDY_LESSON, { skipStart: true });
  assert.strictEqual(await page.locator("#article .zh:visible").count(), 0, "重新生成后段落译文应收起");
  assert.strictEqual(await page.locator("#translationBody").isVisible(), false, "重新生成后全文翻译应收起");
  await page.click("#translationToggle");
  await page.click("[data-level='cet4']");
  await finishReaderLesson(page, STUDY_LESSON, { skipStart: true });
  assert.strictEqual(await page.locator("#translationBody").isVisible(), false, "切换级别后全文翻译应收起");
  await page.close();
}

async function testReaderShowsBlockingStates(browser) {
  const missing = await createReaderPage(browser);
  await waitForReaderStart(missing);
  await missing.evaluate(() => window.__emitForLastStart({ type: "error", code: "source-missing", error: "原网页内容已失效，请回到原网页重新打开学习模式。" }));
  await missing.waitForFunction(() => document.getElementById("statePanel").hidden === false);
  assert.strictEqual(await missing.locator("#stateTitle").textContent(), "原网页内容已失效");
  assert.strictEqual(await missing.locator("#stateRetry").isVisible(), false);
  assert.strictEqual(await missing.locator("#paper").isVisible(), false);
  assert.strictEqual(await missing.locator("#actionButton").isDisabled(), true);
  assert.deepStrictEqual(
    await missing.locator("[data-level]").evaluateAll((buttons) => buttons.map((button) => button.disabled)),
    [true, true, true, true],
    "source-missing 阻断态必须禁用全部级别按钮"
  );
  assert.strictEqual(await missing.locator("#study-VOCAB").isVisible(), false);
  await missing.close();

  const noSource = await createReaderPage(browser, { sourceId: null });
  await noSource.waitForFunction(() => document.getElementById("statePanel").hidden === false);
  assert.strictEqual(await noSource.evaluate(() => window.__portMessages.length), 0, "没有原文 ID 时不应发起请求");
  await noSource.close();

  const notEnglish = await createReaderPage(browser);
  await finishReaderLesson(notEnglish, "@@NOT_ENGLISH");
  await notEnglish.waitForFunction(() => document.getElementById("statePanel").hidden === false);
  assert.strictEqual(await notEnglish.locator("#stateTitle").textContent(), "这部分内容不是英文");
  await notEnglish.close();

  const malformed = await createReaderPage(browser);
  await finishReaderLesson(malformed, "@@TITLE\nCity opens new library\n@@VOCAB\n- ==council== n. 市议会");
  await malformed.waitForFunction(() => document.getElementById("statePanel").hidden === false);
  assert.match(await malformed.locator("#stateMessage").textContent(), /没有返回正文/, "格式异常、没有正文时不能留一页空白");
  assert.strictEqual(await malformed.locator("#stateRetry").isVisible(), true);
  await malformed.close();

  const failed = await createReaderPage(browser);
  await waitForReaderStart(failed);
  await failed.evaluate(() => window.__emitForLastStart({ type: "error", error: "API 请求失败：401 invalid key" }));
  await failed.waitForFunction(() => document.getElementById("statePanel").hidden === false);
  assert.strictEqual(await failed.locator("#stateMessage").textContent(), "API 请求失败：401 invalid key");
  await failed.click("#stateSettings");
  assert.strictEqual(await failed.evaluate(() => window.__openedOptions), true);
  await failed.click("#stateRetry");
  await failed.waitForFunction(() => window.__portMessages.filter((message) => message.type === "start").length === 2);
  assert.strictEqual(await failed.evaluate(() => window.__portMessages.at(-1).refresh), false);

  await failed.evaluate(() => window.__emitForLastStart({ type: "started" }));
  await failed.evaluate(() => window.__disconnect());
  await failed.waitForFunction(() => document.getElementById("statePanel").hidden === false);
  assert.match(await failed.locator("#stateMessage").textContent(), /连接中断/);
  await failed.close();
}

async function testReaderStopAndNotices(browser) {
  const page = await createReaderPage(browser, { settings: { thinkingStrategy: "auto" } });
  await waitForReaderStart(page);
  await page.evaluate((partial) => {
    window.__emitForLastStart({ type: "source", title: "Long page", url: "https://example.com/long", source: "page", chars: 50000, cut: true });
    window.__emitForLastStart({ type: "delta", delta: partial });
  }, STUDY_LESSON.slice(0, 200));
  await page.waitForFunction(() => document.querySelectorAll("#notices .notice").length === 2);
  assert.match(await page.locator("#notices").textContent(), /只精读了前一部分/);
  assert.match(await page.locator("#notices").textContent(), /测试 API/);
  await page.click("#notices [data-open-settings]");
  assert.strictEqual(await page.evaluate(() => window.__openedOptions), true);

  await page.click("#actionButton");
  await page.waitForFunction(() => window.__portMessages.some((message) => message.type === "cancel"));
  await page.waitForFunction(() => document.getElementById("notices").textContent.includes("已停止生成"));
  assert.strictEqual(await page.locator("#actionButton").textContent(), "重新生成");
  assert.strictEqual(await page.locator("#article p[data-n='1']").count(), 1, "停止后保留已生成的内容");
  for (const sectionId of ["#study-VOCAB", "#study-GRAMMAR", "#study-SENTENCES", "#study-PARAGRAPHS", "#study-TRANSLATION"]) {
    assert.strictEqual(await page.locator(sectionId).isVisible(), false, `手动停止后未生成的 ${sectionId} 应隐藏`);
  }
  assert.doesNotMatch(await page.locator("body").innerText(), /AI 没有返回这一部分/, "手动停止后不应误报 AI 没有返回章节");
  await page.close();

  const partialStop = await createReaderPage(browser);
  await waitForReaderStart(partialStop);
  const grammarIndex = STUDY_LESSON.indexOf("@@GRAMMAR\n");
  await partialStop.evaluate((partial) => {
    window.__emitForLastStart({ type: "source", title: "Partial lesson", url: "https://example.com/part", source: "page", chars: 900, cut: false });
    window.__emitForLastStart({ type: "started" });
    window.__emitForLastStart({ type: "delta", delta: partial });
  }, STUDY_LESSON.slice(0, grammarIndex));
  await partialStop.waitForFunction(() => document.querySelectorAll("#study-VOCAB .vocab-card").length === 4);
  await partialStop.click("#actionButton");
  await partialStop.waitForFunction(() => document.getElementById("notices").textContent.includes("已停止生成"));
  assert.strictEqual(await partialStop.locator("#study-VOCAB").isVisible(), true, "已生成的词汇章节停止后应保留");
  for (const sectionId of ["#study-GRAMMAR", "#study-SENTENCES", "#study-PARAGRAPHS"]) {
    assert.strictEqual(await partialStop.locator(sectionId).isVisible(), false, `未生成的 ${sectionId} 停止后应隐藏`);
  }
  await partialStop.close();

  const repeated = await createReaderPage(browser);
  await finishReaderLesson(repeated, STUDY_LESSON.replace("@@END", ""), { done: { finishReason: "repetition", repetition: true } });
  await repeated.waitForFunction(() => document.getElementById("notices").textContent.includes("出现重复"));
  await repeated.close();

  const truncated = await createReaderPage(browser);
  await finishReaderLesson(truncated, STUDY_LESSON.replace("@@TRANSLATION", "@@TRANSLATION").replace("@@END", ""), { done: { finishReason: "length" } });
  await truncated.waitForFunction(() => document.getElementById("notices").textContent.includes("输出不完整"));
  assert.doesNotMatch(await truncated.locator("#footStatus").textContent(), /已完成/);
  await truncated.close();
}

async function testReaderWarnsOnIncompleteLessons(browser) {
  const cases = [
    { text: STUDY_LESSON.replace("@@END", ""), finishReason: "" },
    { text: STUDY_LESSON.replace("¶3 官员表示，图书馆将开设课程并提供免费上网服务。", ""), finishReason: "stop" }
  ];
  for (const { text, finishReason } of cases) {
    const page = await createReaderPage(browser);
    await finishReaderLesson(page, text, { done: { finishReason } });
    assert.match(await page.locator("#notices").textContent(), /输出不完整/);
    assert.doesNotMatch(await page.locator("#footStatus").textContent(), /已完成/);
    assert.strictEqual(await page.locator("#article p[data-n]").count(), 3, "半成品也要保留正文");
    assert.strictEqual(await page.locator("#actionButton").textContent(), "重新生成");
    await page.close();
  }
}

async function testReaderPrintsLesson(browser) {
  const page = await createReaderPage(browser);
  await finishReaderLesson(page, STUDY_LESSON);
  await page.click("#article [data-tr='2']");
  await page.click("#article mark.term[data-vocab='1']");
  await page.focus("#article mark.term[data-vocab='1']");
  await page.keyboard.press("Enter");
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  for (const selector of [".toolbar", "#studyNav", "#popover", "#article [data-tr='1']", "#study-TRANSLATION .section-toggle", ".legend-translate"]) {
    assert.strictEqual(await page.locator(selector).isVisible(), false, `${selector} 不应出现在打印中`);
  }
  for (const selector of ["#paper", "#study-VOCAB", "#study-GRAMMAR", "#study-SENTENCES", "#study-PARAGRAPHS", "#study-TRANSLATION", "#translationBody", "#zh-2"]) {
    assert.strictEqual(await page.locator(selector).isVisible(), true, `${selector} 打印时应保留`);
  }
  const printStyle = await page.evaluate(() => {
    const term = getComputedStyle(document.querySelector("#article mark.term"));
    const p1 = document.querySelector("#article p[data-n='1']");
    const p1Style = getComputedStyle(p1);
    const p1Before = getComputedStyle(p1, "::before");
    const p1Rect = p1.getBoundingClientRect();
    const beforeLeft = parseFloat(p1Before.left);
    return {
      background: getComputedStyle(document.body).backgroundColor,
      termBackground: term.backgroundColor,
      printColorAdjust: term.printColorAdjust,
      hasKeyHighlight: getComputedStyle(document.querySelector("#article strong.key")).textDecorationLine.includes("underline"),
      termOutline: getComputedStyle(document.querySelector("#article mark.term.active")).outlineStyle,
      termShadow: getComputedStyle(document.querySelector("#article mark.term.active")).boxShadow,
      sectionBreak: getComputedStyle(document.querySelector(".study h2")).breakAfter,
      p1PaddingLeft: parseFloat(p1Style.paddingLeft),
      p1BeforeDisplay: p1Before.display,
      p1BeforeLeft: beforeLeft,
      p1BeforeViewportLeft: p1Rect.left + beforeLeft,
      translationBodyBreakInside: getComputedStyle(document.getElementById("translationBody")).breakInside,
      translationParagraphBreakInside: getComputedStyle(document.querySelector("#translationBody p")).breakInside,
      vocabCardBreakInside: getComputedStyle(document.querySelector(".vocab-card")).breakInside
    };
  });
  assert.deepStrictEqual({
    background: printStyle.background,
    termBackground: printStyle.termBackground,
    printColorAdjust: printStyle.printColorAdjust,
    hasKeyHighlight: printStyle.hasKeyHighlight,
    termOutline: printStyle.termOutline,
    termShadow: printStyle.termShadow,
    sectionBreak: printStyle.sectionBreak
  }, { background: "rgb(255, 255, 255)", termBackground: "rgb(242, 234, 216)", printColorAdjust: "exact", hasKeyHighlight: true, termOutline: "none", termShadow: "none", sectionBreak: "avoid" });
  assert.ok(printStyle.p1PaddingLeft >= 24, `打印态段落应预留段号左边距：${printStyle.p1PaddingLeft}`);
  assert.notStrictEqual(printStyle.p1BeforeDisplay, "none", "打印态段号不应被隐藏");
  assert.ok(printStyle.p1BeforeLeft >= 0 && printStyle.p1BeforeViewportLeft >= 0, `打印态段号 left 必须 >= 0 且不被裁切：${JSON.stringify(printStyle)}`);
  assert.notStrictEqual(printStyle.translationBodyBreakInside, "avoid", "#translationBody 不应设置 break-inside: avoid");
  assert.strictEqual(printStyle.translationParagraphBreakInside, "avoid");
  assert.strictEqual(printStyle.vocabCardBreakInside, "avoid");
  assert.strictEqual(await page.locator("#zh-1").isVisible(), false, "打印只带出已展开的段落译文");

  await page.setViewportSize({ width: 600, height: 800 });
  const narrowPrint = await page.evaluate(() => {
    const p1 = document.querySelector("#article p[data-n='1']");
    const before = getComputedStyle(p1, "::before");
    return {
      display: before.display,
      left: parseFloat(before.left),
      viewportLeft: p1.getBoundingClientRect().left + parseFloat(before.left)
    };
  });
  assert.notStrictEqual(narrowPrint.display, "none", "窄页打印态也应显示段号");
  assert.ok(narrowPrint.left >= 0 && narrowPrint.viewportLeft >= 0, `窄页打印态段号不应左裁切：${JSON.stringify(narrowPrint)}`);
  await page.close();
}

async function testReaderDarkModeContrast(browser) {
  const page = await createReaderPage(browser, { colorScheme: "dark" });
  await finishReaderLesson(page, STUDY_LESSON);

  const contrast = await measureElementContrast(page, [
    { name: "actionButton", selector: "#actionButton" },
    { name: "paragraphNumber", selector: "#article p[data-n='1']", pseudo: "::before", bgSelector: ".paper" }
  ]);
  for (const item of contrast) {
    assert.ok(item.minRatio >= 4.5, `reader dark mode ${item.name} contrast must be >= 4.5:1, got ${JSON.stringify(item)}`);
  }
  await page.close();
}

async function testReaderLayoutDoesNotOverflow(browser) {
  for (const viewport of [{ width: 1366, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 720 }]) {
    for (const uiLanguage of ["auto", "en", "ja"]) {
      const page = await createReaderPage(browser, {
        viewport,
        settings: { uiLanguage },
        localeMessages: uiLanguage === "auto" ? undefined : readAllLocaleMessages()[uiLanguage]
      });
      await finishReaderLesson(page, STUDY_LESSON);
      for (const toggle of await page.locator("#article [data-tr]").all()) await toggle.click();
      await page.click("#study-TRANSLATION .section-toggle");
      await page.click("#article mark.term[data-vocab='1']");
      const overflow = await page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        const offenders = Array.from(document.querySelectorAll(".toolbar-inner > *, .level-tabs, #actionButton, .paper, .card, #popover"))
          .filter((node) => !node.hidden && node.getBoundingClientRect().right > width + 1)
          .map((node) => node.id || node.className);
        return { scrollWidth: document.documentElement.scrollWidth, width, offenders };
      });
      assert.ok(overflow.scrollWidth <= overflow.width + 1, `reader overflows at ${viewport.width}px (${uiLanguage}): ${JSON.stringify(overflow)}`);
      assert.deepStrictEqual(overflow.offenders, [], `reader elements overflow at ${viewport.width}px (${uiLanguage})`);
      if (uiLanguage === "en") {
        assert.strictEqual(await page.locator("[data-level='cet4']").textContent(), "CET-4");
        assert.strictEqual(await page.locator("#study-SENTENCES .label").first().textContent(), "Core");
      }
      await page.close();
    }
  }
}

async function waitForReaderStart(page) {
  await page.waitForFunction(() => window.__portMessages.some((message) => message.type === "start"));
  return page.evaluate(() => window.__portMessages.filter((message) => message.type === "start").at(-1));
}

async function finishReaderLesson(page, text, options = {}) {
  if (!options.skipStart) await waitForReaderStart(page);
  await page.evaluate(({ text, done }) => {
    window.__emitForLastStart({ type: "source", title: "City opens new library", url: "https://example.com/news", source: "page", chars: 900, cut: false });
    window.__emitForLastStart({ type: "started" });
    window.__emitForLastStart({ type: "done", text, finishReason: "stop", ...(done || {}) });
  }, { text, done: options.done });
  await page.waitForFunction(() => document.getElementById("progress").hidden === true);
}

async function createReaderPage(browser, options = {}) {
  const page = await browser.newPage({ viewport: options.viewport || { width: 1366, height: 900 } });
  if (options.colorScheme) {
    await page.emulateMedia({ colorScheme: options.colorScheme });
  }
  const html = readHtml("reader.html");
  // 阅读页依赖 location.search 里的原文 ID，用一个假地址托管页面，避免 about:blank 不能带查询参数。
  await page.route("https://reader.test/**", (route) => route.fulfill({
    status: 200,
    contentType: "text/html; charset=utf-8",
    body: route.request().url().includes("reader.html") ? html : ""
  }));
  const search = options.sourceId === null ? "" : `?source=${options.sourceId || "source-1"}`;
  await page.goto(`https://reader.test/reader.html${search}`);
  const allLocaleMessages = readAllLocaleMessages();
  await page.evaluate(({ allLocaleMessages, settings, stored, localeMessages }) => {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (url, fetchOptions) => {
      const match = String(url || "").match(/^locale:\/\/_locales\/([^/]+)\/messages\.json$/);
      if (match) {
        return new Response(JSON.stringify(allLocaleMessages[match[1]] || {}), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      return nativeFetch(url, fetchOptions);
    };
    const getLocaleMessage = (name, substitutions = []) => {
      const template = localeMessages?.[name]?.message || "";
      const values = Array.isArray(substitutions) ? substitutions : [substitutions];
      return template.replace(/\$(\d+)/g, (_, index) => values[Number(index) - 1] ?? "");
    };
    window.__readerSettings = { model: "test-model", disableThinking: true, thinkingStrategy: "omit", ...(settings || {}) };
    window.__storageChangeListeners = [];
    window.__emitStorageChange = (changes, areaName = "local") => {
      window.__storageChangeListeners.forEach((listener) => listener(changes, areaName));
    };
    window.__portMessages = [];
    window.__storageUpdates = [];
    window.__ports = [];
    window.__emit = (message) => window.__ports.at(-1)?.listeners.forEach((listener) => listener(message));
    window.__emitForLastStart = (message) => {
      const start = window.__portMessages.filter((item) => item.type === "start").at(-1);
      window.__emit({ requestId: start?.requestId, ...message });
    };
    window.__disconnect = () => window.__ports.at(-1)?.disconnectListeners.forEach((listener) => listener());
    window.chrome = {
      i18n: { getMessage: getLocaleMessage },
      storage: {
        onChanged: {
          addListener(listener) {
            window.__storageChangeListeners.push(listener);
          }
        },
        local: {
          async get(defaults) {
            return { ...defaults, ...(stored || {}) };
          },
          async set(updates) {
            window.__storageUpdates.push(updates);
          }
        }
      },
      runtime: {
        getURL(filePath) {
          return `locale://${filePath}`;
        },
        async sendMessage(request) {
          if (request.action === "get_settings") {
            return { ...window.__readerSettings };
          }
          return { ok: true };
        },
        connect({ name }) {
          const port = {
            name,
            listeners: [],
            disconnectListeners: [],
            onMessage: { addListener(listener) { port.listeners.push(listener); } },
            onDisconnect: { addListener(listener) { port.disconnectListeners.push(listener); } },
            postMessage(message) { window.__portMessages.push(message); }
          };
          window.__ports.push(port);
          return port;
        },
        openOptionsPage() {
          window.__openedOptions = true;
        }
      }
    };
  }, { allLocaleMessages, settings: options.settings, stored: options.stored, localeMessages: options.localeMessages });
  await page.evaluate(readText("shared.js"));
  await page.evaluate(readText("study.js"));
  await page.evaluate(readText("reader.js"));
  return page;
}

async function testPopupDisablesVisibilityWithoutTranslations(browser) {
  const page = await createPopupPage(browser, {
    pageStats: {
      ok: true,
      active: false,
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.getElementById("visibility").disabled === true);
  assert.strictEqual(await page.locator("#visibility").getAttribute("title"), "当前页面还没有译文。");
  assert.strictEqual(await page.locator("#clear").getAttribute("title"), "当前页面还没有译文。");
  await page.close();
}

async function testPopupShowsBrandAndConfigNotice(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      apiKey: "",
      model: "test-model"
    },
    pageStats: {
      ok: true,
      active: false,
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.querySelector("h1").textContent.includes("DualRead AI"));
  await page.waitForFunction(() => document.getElementById("configNotice").hidden === false);
  await page.waitForFunction(() => document.getElementById("status").textContent.includes("还不能翻译"));
  assert.strictEqual(await page.locator("#toggle").isDisabled(), true);
  assert.strictEqual(await page.locator("#scan").isDisabled(), true);
  assert.strictEqual(await page.locator("#autoTranslateToggle").isDisabled(), true);
  assert.strictEqual(await page.locator(".switch-row").evaluate((node) => node.classList.contains("is-disabled")), true);
  await page.close();
}

async function testPopupShowsProviderAndModelSummary(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      provider: "deepseek",
      apiKey: "saved-key",
      model: "deepseek-chat"
    },
    pageStats: {
      ok: true,
      active: false,
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.getElementById("configStatus").textContent.includes("DeepSeek"));
  await page.waitForFunction(() => document.getElementById("configStatus").textContent.includes("deepseek-chat"));
  assert.match(await page.locator("#configStatus").getAttribute("title"), /DeepSeek.*deepseek-chat/);
  await page.close();
}

async function testPopupShowsThinkingStrategySummary(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      provider: "custom",
      apiKey: "saved-key",
      apiUrl: "https://opencode.example/v1/chat/completions",
      model: "deepseek-v4-flash",
      disableThinking: true,
      thinkingStrategy: "auto",
      detectedThinkingStrategy: "thinking_disabled",
      thinkingStrategyDetectionKey: "https://opencode.example/v1/chat/completions\ndeepseek-v4-flash"
    },
    pageStats: {
      ok: true,
      active: false,
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.getElementById("thinkingSummary").textContent.includes("thinking.type=disabled"));
  assert.strictEqual(await page.locator(".summary-wide").isVisible(), true);
  await page.close();

  const disabledPage = await createPopupPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "test-model",
      disableThinking: false
    },
    pageStats: {
      ok: true,
      active: false,
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await disabledPage.waitForFunction(() => document.getElementById("thinkingSummary").textContent.includes("可能变慢"));
  await disabledPage.close();
}

async function testPopupActionTitlesExplainEnabledActions(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "test-model"
    },
    pageStats: {
      ok: true,
      active: true,
      stats: { translated: 2, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.getElementById("toggle").textContent === "停止翻译");
  assert.match(await page.locator("#toggle").getAttribute("title"), /停止继续翻译/);
  assert.match(await page.locator("#scan").getAttribute("title"), /当前可视区域/);
  assert.match(await page.locator("#visibility").getAttribute("title"), /临时隐藏/);
  assert.match(await page.locator("#clear").getAttribute("title"), /本地缓存不会被清空/);
  assert.match(await page.locator("#autoTranslateToggle").getAttribute("title"), /全局开关/);
  await page.close();
}

async function testPopupClearRequiresConfirm(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "test-model"
    },
    pageStats: {
      ok: true,
      active: true,
      stats: { translated: 2, failed: 0, translationVisible: true }
    }
  });

  await page.evaluate(() => {
    window.__confirmResult = false;
  });
  await page.click("#clear");
  assert.strictEqual(await page.evaluate(() => window.__confirmCalls.length), 1);
  assert.strictEqual(await page.evaluate(() => window.__runtimeMessages.some((message) => message.action === "clear_translation")), false);

  await page.evaluate(() => {
    window.__confirmResult = true;
  });
  await page.click("#clear");
  await page.waitForFunction(() => window.__runtimeMessages.some((message) => message.action === "clear_translation"));
  await page.close();
}

async function testPopupShowsAutoUnconfiguredNotice(browser) {
  const page = await createPopupPage(browser, {
    pageStats: {
      ok: true,
      active: false,
      notice: { reason: "unconfigured" },
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.getElementById("status").textContent.includes("API Key"));
  await page.close();
}

async function testPopupShowsAutoSkipNotice(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "test-model"
    },
    pageStats: {
      ok: true,
      active: false,
      notice: { reason: "target-language" },
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.getElementById("status").textContent.includes("目标语言"));
  await page.close();
}

async function testPopupAutoToggleSavesAndTriggersCurrentTab(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      autoTranslate: false,
      apiKey: "saved-key",
      model: "test-model"
    },
    autoTranslateResponse: {
      ok: true,
      active: true,
      content: { ok: true, count: 2 }
    },
    pageStats: [
      {
        ok: true,
        active: false,
        stats: { translated: 0, failed: 0, translationVisible: true }
      },
      {
        ok: true,
        active: true,
        stats: { translated: 2, failed: 0, translationVisible: true }
      }
    ]
  });

  await page.waitForFunction(() => document.getElementById("configStatus").textContent.includes("已关闭"));
  await page.click("#autoTranslateToggle");

  await page.waitForFunction(() => window.__storageUpdates?.some((updates) => updates.autoTranslate === true));
  await page.waitForFunction(() => window.__runtimeMessages?.some((message) => message.action === "auto_translate_tab"));

  const status = await page.locator("#status").textContent();
  assert.match(status, /已开启|发现 2 个候选/);
  await page.close();
}

async function testPopupAutoToggleSkipClearsActiveState(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      autoTranslate: false,
      apiKey: "saved-key",
      model: "test-model"
    },
    autoTranslateResponse: {
      ok: true,
      active: false,
      content: { ok: true, skipped: true, reason: "target-language" }
    },
    pageStats: [
      {
        ok: true,
        active: true,
        stats: { translated: 1, failed: 0, translationVisible: true }
      },
      {
        ok: true,
        active: false,
        notice: { type: "info", reason: "target-language" },
        stats: { translated: 1, failed: 0, translationVisible: true }
      }
    ]
  });

  await page.waitForFunction(() => document.getElementById("toggle").textContent === "停止翻译");
  await page.click("#autoTranslateToggle");
  await page.waitForFunction(() => document.getElementById("status").textContent.includes("已跳过"));

  assert.strictEqual(await page.locator("#toggle").textContent(), "开始翻译");
  assert.strictEqual(await page.locator("#stateBadge").textContent(), "已跳过");
  await page.close();
}

async function testPopupRerendersAfterStatsRefresh(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      autoTranslate: false,
      apiKey: "saved-key",
      model: "test-model"
    },
    autoTranslateResponse: {
      ok: true,
      active: true,
      content: { ok: true, count: 2 }
    },
    pageStats: [
      {
        ok: true,
        active: false,
        stats: { translated: 0, failed: 0, translationVisible: true }
      },
      {
        ok: true,
        active: false,
        stats: { translated: 0, failed: 0, translationVisible: true }
      }
    ]
  });

  await page.click("#autoTranslateToggle");
  await page.waitForFunction(() => window.__runtimeMessages?.some((message) => message.action === "auto_translate_tab"));
  await page.waitForFunction(() => document.getElementById("toggle").textContent === "开始翻译");

  assert.strictEqual(await page.locator("#stateBadge").textContent(), "待机");
  await page.close();
}

async function testPopupActionFailureRestoresStoredState(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      autoTranslate: false,
      apiKey: "saved-key",
      model: "test-model"
    },
    storageSetError: "Mock storage failure",
    pageStats: {
      ok: true,
      active: false,
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.getElementById("autoTranslateToggle").checked === false);
  await page.click("#autoTranslateToggle");
  await page.waitForFunction(() => document.getElementById("status").textContent.includes("Mock storage failure"));

  assert.match(await page.locator("#status").textContent(), /操作失败/);
  assert.strictEqual(await page.locator("#autoTranslateToggle").isChecked(), false);
  assert.strictEqual(await page.locator("#autoTranslateToggle").isDisabled(), false);
  await page.close();
}

async function testPopupInitFailureShowsRecoverableState(browser) {
  const page = await createPopupPage(browser, {
    runtimeErrorAction: "get_settings",
    runtimeErrorMessage: "Mock settings load failure"
  });

  await page.waitForFunction(() => document.getElementById("status").textContent.includes("Mock settings load failure"));

  assert.match(await page.locator("#status").textContent(), /操作失败/);
  assert.match(await page.locator("#actionHint").textContent(), /打开设置/);
  assert.doesNotMatch(await page.locator("#thinkingSummary").textContent(), /\$1/);
  assert.strictEqual(await page.locator("#toggle").isDisabled(), true);
  assert.strictEqual(await page.locator("#scan").isDisabled(), true);
  assert.strictEqual(await page.locator("#autoTranslateToggle").isDisabled(), true);
  assert.strictEqual(await page.locator("[data-display-mode='bilingual']").isDisabled(), true);
  await page.close();
}

async function testPopupUnknownInitFailureShowsReadableMessage(browser) {
  const page = await createPopupPage(browser, {
    runtimeErrorAction: "get_settings",
    runtimeThrowEmpty: true
  });

  await page.waitForFunction(() => document.getElementById("status").textContent.includes("未知错误"));

  assert.match(await page.locator("#status").textContent(), /操作失败/);
  assert.doesNotMatch(await page.locator("#thinkingSummary").textContent(), /\$1/);
  assert.strictEqual(await page.locator("#toggle").isDisabled(), true);
  await page.close();
}

async function testPopupEnglishLayoutDoesNotOverflow(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      uiLanguage: "en",
      apiKey: "saved-key",
      model: "deepseek-chat",
      provider: "deepseek",
      sourceLanguage: "English",
      targetLanguage: "Simplified Chinese",
      autoTranslate: true
    },
    pageStats: {
      ok: true,
      active: true,
      content: { count: 30 },
      stats: {
        translated: 0,
        cacheHits: 0,
        apiRequested: 0,
        skippedBudget: 0,
        failed: 0,
        translationVisible: true
      }
    }
  });

  await page.setViewportSize({ width: 344, height: 760 });
  await page.waitForFunction(() => document.getElementById("stateBadge").textContent === "Translating");
  await page.waitForFunction(() => document.getElementById("configStatus").textContent.includes("DeepSeek"));
  assert.strictEqual(await page.locator("#configStatus").textContent(), "On · DeepSeek · deepseek-chat");
  assert.strictEqual(await page.locator("#actionHint").textContent(), "Scroll to translate newly visible text. Hide translations to view the original page.");

  const overflow = await page.evaluate(() => {
    const body = document.body;
    const bodyRect = body.getBoundingClientRect();
    const selectors = [
      ".brand-bar",
      ".summary-panel",
      ".switch-row",
      ".mode-panel",
      ".stats",
      ".button-row",
      "#options"
    ];

    return {
      bodyClientWidth: body.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      offenders: selectors
        .flatMap((selector) => Array.from(document.querySelectorAll(selector)))
        .map((node) => ({ selector: node.id ? `#${node.id}` : node.className, right: node.getBoundingClientRect().right }))
        .filter((item) => item.right > bodyRect.right + 1)
    };
  });

  assert.ok(
    overflow.bodyScrollWidth <= overflow.bodyClientWidth + 1,
    `popup has horizontal overflow: ${JSON.stringify(overflow)}`
  );
  assert.deepStrictEqual(overflow.offenders, []);
  await page.close();
}

async function testPopupLocalizedLayoutsDoNotOverflow(browser) {
  for (const uiLanguage of ["zh_TW", "ja"]) {
    const page = await createPopupPage(browser, {
      settings: {
        uiLanguage,
        apiKey: "saved-key",
        model: "deepseek-chat",
        provider: "deepseek",
        sourceLanguage: "English",
        targetLanguage: "简体中文",
        autoTranslate: true
      },
      pageStats: {
        ok: true,
        active: true,
        content: { count: 30 },
        stats: {
          translated: 8,
          cacheHits: 1,
          apiRequested: 7,
          skippedBudget: 2,
          failed: 0,
          translationVisible: true
        }
      }
    });

    await page.setViewportSize({ width: 344, height: 760 });
    await page.waitForSelector(".brand-bar");

    const result = await page.evaluate(() => ({
      text: document.body.innerText,
      clientWidth: document.body.clientWidth,
      scrollWidth: document.body.scrollWidth
    }));

    assert.ok(
      result.scrollWidth <= result.clientWidth + 1,
      `${uiLanguage} popup has horizontal overflow: ${JSON.stringify(result)}`
    );
    assert.doesNotMatch(result.text, /Status No Tab|Auto Save|Viewport Only|Unsupported Hint/);
    await page.close();
  }
}

async function testPopupFourLocalesHeightAndStatsFit(browser) {
  const allLocaleMessages = readAllLocaleMessages();
  for (const uiLanguage of ["zh_CN", "zh_TW", "en", "ja"]) {
    for (const configured of [false, true]) {
      const page = await createPopupPage(browser, {
        viewport: { width: 344, height: 600 },
        localeMessages: allLocaleMessages[uiLanguage],
        settings: configured
          ? {
            uiLanguage,
            provider: "deepseek",
            apiKey: "saved-key",
            model: "deepseek-chat",
            sourceLanguage: "English",
            targetLanguage: "简体中文",
            autoTranslate: true,
            disableThinking: true,
            thinkingStrategy: "auto"
          }
          : {
            uiLanguage,
            provider: "openai",
            apiKey: "",
            model: "gpt-4o-mini",
            sourceLanguage: "English",
            targetLanguage: "简体中文",
            autoTranslate: false,
            disableThinking: true,
            thinkingStrategy: "auto"
          },
        pageStats: configured
          ? {
            ok: true,
            active: true,
            stats: {
              translated: 12,
              cacheHits: 4,
              apiRequested: 8,
              skippedBudget: 2,
              failed: 1,
              translationVisible: true
            }
          }
          : {
            ok: true,
            active: false,
            stats: {
              translated: 0,
              cacheHits: 0,
              apiRequested: 0,
              skippedBudget: 0,
              failed: 0,
              translationVisible: true
            }
          }
      });

      await page.waitForFunction(() => document.querySelectorAll("#stats .stat").length === 5);
      await page.waitForFunction((isConfigured) => (
        document.getElementById("configNotice").hidden === isConfigured
      ), configured);

      const metrics = await page.evaluate(() => {
        const doc = document.documentElement;
        const bodyRect = document.body.getBoundingClientRect();
        const statsContainer = document.getElementById("stats");
        const statsRect = statsContainer.getBoundingClientRect();
        const statItems = Array.from(document.querySelectorAll("#stats .stat")).map((stat) => {
          const rect = stat.getBoundingClientRect();
          const label = stat.querySelector("span");
          const value = stat.querySelector("strong");
          return {
            label: label.textContent,
            value: value.textContent,
            labelScrollWidth: label.scrollWidth,
            labelClientWidth: label.clientWidth,
            labelHeight: Math.round(label.getBoundingClientRect().height * 10) / 10,
            valueScrollWidth: value.scrollWidth,
            valueClientWidth: value.clientWidth,
            insideContainer: rect.left >= statsRect.left - 1 && rect.right <= statsRect.right + 1
          };
        });
        const overflowSelectors = [
          ".brand-bar",
          ".config-notice",
          ".summary-panel",
          ".switch-row",
          ".mode-panel",
          ".stats",
          ".action-hint",
          ".button-row"
        ];
        const offenders = overflowSelectors
          .flatMap((selector) => Array.from(document.querySelectorAll(selector)))
          .filter((node) => !node.hidden && node.getBoundingClientRect().width > 0)
          .map((node) => ({
            selector: node.id ? `#${node.id}` : node.className,
            right: Math.round(node.getBoundingClientRect().right * 10) / 10
          }))
          .filter((item) => item.right > bodyRect.right + 1);
        return {
          docScrollHeight: doc.scrollHeight,
          docClientHeight: doc.clientHeight,
          bodyScrollHeight: document.body.scrollHeight,
          bodyHeight: Math.ceil(bodyRect.height),
          docClientWidth: doc.clientWidth,
          docScrollWidth: doc.scrollWidth,
          bodyClientWidth: document.body.clientWidth,
          bodyScrollWidth: document.body.scrollWidth,
          actionHintHidden: document.getElementById("actionHint").hidden,
          statItems,
          offenders
        };
      });

      const tag = `${uiLanguage}/${configured ? "configured" : "unconfigured"}`;
      assert.ok(metrics.bodyScrollHeight <= 585 && metrics.bodyHeight <= 585, `${tag} popup height must be <= 585px, got ${JSON.stringify(metrics)}`);
      assert.ok(metrics.docScrollHeight <= metrics.docClientHeight + 1, `${tag} popup must not require vertical scroll in 600px viewport: ${JSON.stringify(metrics)}`);
      assert.ok(metrics.docScrollWidth <= metrics.docClientWidth + 1 && metrics.bodyScrollWidth <= metrics.bodyClientWidth + 1, `${tag} popup horizontal overflow: ${JSON.stringify(metrics)}`);
      assert.deepStrictEqual(metrics.offenders, [], `${tag} popup children overflow: ${JSON.stringify(metrics.offenders)}`);
      assert.strictEqual(metrics.actionHintHidden, !configured, `${tag} actionHint visibility mismatch`);
      assert.strictEqual(metrics.statItems.length, 5, `${tag} must render 5 stats`);
      for (const item of metrics.statItems) {
        assert.strictEqual(item.insideContainer, true, `${tag} stat outside container: ${JSON.stringify(item)}`);
        assert.ok(item.labelScrollWidth <= item.labelClientWidth + 1, `${tag} stat label clipped: ${JSON.stringify(item)}`);
        assert.ok(item.labelHeight <= 18, `${tag} stat label wrapped unexpectedly: ${JSON.stringify(item)}`);
        assert.ok(item.valueScrollWidth <= item.valueClientWidth + 1, `${tag} stat value clipped: ${JSON.stringify(item)}`);
      }
      await page.close();
    }
  }
}

async function testPopupDangerButtonStyleAndDarkContrast(browser) {
  for (const colorScheme of ["light", "dark"]) {
    const page = await createPopupPage(browser, {
      viewport: { width: 344, height: 600 },
      colorScheme,
      settings: {
        provider: "deepseek",
        apiKey: "saved-key",
        model: "deepseek-chat"
      },
      pageStats: {
        ok: true,
        active: false,
        stats: { translated: 3, failed: 0, translationVisible: true }
      }
    });
    await page.waitForFunction(() => document.getElementById("clear").disabled === false);

    const dangerStyle = await page.locator("#clear").evaluate((button) => {
      const style = getComputedStyle(button);
      return {
        borderTopWidth: parseFloat(style.borderTopWidth),
        borderTopStyle: style.borderTopStyle,
        boxShadow: style.boxShadow
      };
    });
    assert.ok(dangerStyle.borderTopWidth >= 1 && dangerStyle.borderTopStyle !== "none", `${colorScheme} button.danger must have a visible border: ${JSON.stringify(dangerStyle)}`);
    assert.strictEqual(dangerStyle.boxShadow, "none", `${colorScheme} button.danger must not inherit blue shadow: ${JSON.stringify(dangerStyle)}`);

    if (colorScheme === "dark") {
      const contrast = await measureElementContrast(page, [
        { name: "idleBadge", selector: "#stateBadge" },
        { name: "primaryToggle", selector: "#toggle" }
      ]);
      for (const item of contrast) {
        assert.ok(item.minRatio >= 4.5, `popup dark mode ${item.name} contrast must be >= 4.5:1, got ${JSON.stringify(item)}`);
      }
    }
    await page.close();
  }

  const darkActive = await createPopupPage(browser, {
    viewport: { width: 344, height: 600 },
    colorScheme: "dark",
    settings: { apiKey: "saved-key", model: "deepseek-chat" },
    pageStats: { ok: true, active: true, stats: { translated: 2, failed: 0, translationVisible: true } }
  });
  await darkActive.waitForFunction(() => document.getElementById("stateBadge").classList.contains("is-active"));
  const [activeBadge] = await measureElementContrast(darkActive, [{ name: "activeBadge", selector: "#stateBadge" }]);
  assert.ok(activeBadge.minRatio >= 4.5, `popup dark active badge contrast must be >= 4.5:1, got ${JSON.stringify(activeBadge)}`);
  await darkActive.close();

  const darkUnconfigured = await createPopupPage(browser, {
    viewport: { width: 344, height: 600 },
    colorScheme: "dark",
    settings: { apiKey: "", model: "gpt-4o-mini" },
    pageStats: { ok: true, active: false, stats: { translated: 0, failed: 0, translationVisible: true } }
  });
  await darkUnconfigured.waitForFunction(() => document.getElementById("configNotice").hidden === false);
  const unconfiguredContrast = await measureElementContrast(darkUnconfigured, [
    { name: "warningBadge", selector: "#stateBadge" },
    { name: "quickOptionsButton", selector: "#quickOptions" }
  ]);
  for (const item of unconfiguredContrast) {
    assert.ok(item.minRatio >= 4.5, `popup dark unconfigured ${item.name} contrast must be >= 4.5:1, got ${JSON.stringify(item)}`);
  }
  await darkUnconfigured.close();
}

async function testPopupActivePollingAndErrorStatus(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "test-model"
    },
    actionResponses: {
      open_study_mode: { ok: false, error: "当前页面暂无可精读内容" }
    },
    pageStats: [
      {
        ok: true,
        active: true,
        stats: { translated: 0, cacheHits: 0, apiRequested: 0, skippedBudget: 0, failed: 0, translationVisible: true }
      },
      {
        ok: true,
        active: true,
        stats: { translated: 5, cacheHits: 2, apiRequested: 3, skippedBudget: 0, failed: 0, translationVisible: true }
      },
      {
        ok: true,
        active: false,
        stats: { translated: 5, cacheHits: 2, apiRequested: 3, skippedBudget: 0, failed: 0, translationVisible: true }
      }
    ]
  });

  await page.waitForFunction(() => document.getElementById("stateBadge").textContent === "翻译中");
  assert.strictEqual(await page.locator("#visibility").isDisabled(), true, "初始译文数为 0 时隐藏按钮应禁用");
  assert.strictEqual(await page.locator("#clear").isDisabled(), true, "初始译文数为 0 时清除按钮应禁用");
  assert.strictEqual(await page.locator("#stats .stat strong").first().textContent(), "0");

  await page.waitForFunction(() => document.querySelector("#stats .stat strong")?.textContent === "5", null, { timeout: 4000 });
  assert.strictEqual(await page.locator("#visibility").isDisabled(), false, "active 期间轮询刷新出译文后隐藏按钮应自动可用");
  assert.strictEqual(await page.locator("#clear").isDisabled(), false, "active 期间轮询刷新出译文后清除按钮应自动可用");

  await page.waitForFunction(() => document.getElementById("stateBadge").textContent === "待机", null, { timeout: 4000 });
  assert.strictEqual(await page.locator("#toggle").textContent(), "开始翻译");

  await page.click("#study");
  await page.waitForFunction(() => document.getElementById("status").classList.contains("is-error"));
  assert.match(await page.locator("#status").textContent(), /当前页面暂无可精读内容/);

  await page.click("[data-display-mode='translation-first']");
  await page.waitForFunction(() => !document.getElementById("status").classList.contains("is-error"));
  await page.close();
}

async function testPopupKeepsStableChromePopupWidth(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "test-model"
    },
    pageStats: {
      ok: true,
      active: false,
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.setViewportSize({ width: 80, height: 760 });
  await page.waitForSelector(".brand-bar");

  const size = await page.evaluate(() => ({
    bodyWidth: document.body.getBoundingClientRect().width,
    bodyScrollWidth: document.body.scrollWidth
  }));

  assert.strictEqual(size.bodyWidth, 344);
  assert.strictEqual(size.bodyScrollWidth, 344);
  await page.close();
}

async function testPopupPrimaryButtonsShowPendingText(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "test-model"
    },
    deferredAction: "toggle_translation",
    pageStats: [
      {
        ok: true,
        active: false,
        stats: { translated: 0, failed: 0, translationVisible: true }
      },
      {
        ok: true,
        active: true,
        stats: { translated: 1, failed: 0, translationVisible: true }
      }
    ]
  });

  await page.click("#toggle");
  await page.waitForFunction(() => document.getElementById("toggle").textContent === "启动中...");
  assert.strictEqual(await page.locator("#toggle").isDisabled(), true);

  await page.evaluate(() => window.__resolvePopupAction({ ok: true, active: true, content: { count: 1 } }));
  await page.waitForFunction(() => document.getElementById("toggle").textContent === "停止翻译");
  await page.close();
}

async function testPopupScanSkipKeepsIdleState(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "test-model"
    },
    deferredAction: "scan_current_area",
    pageStats: [
      {
        ok: true,
        active: false,
        stats: { translated: 0, failed: 0, translationVisible: true }
      },
      {
        ok: true,
        active: false,
        notice: { type: "info", reason: "target-language" },
        stats: { translated: 0, failed: 0, translationVisible: true }
      }
    ]
  });

  await page.click("#scan");
  await page.waitForFunction(() => document.getElementById("scan").textContent === "扫描中...");
  await page.evaluate(() => window.__resolvePopupAction({
    ok: true,
    active: false,
    content: { ok: true, skipped: true, reason: "target-language" }
  }));

  await page.waitForFunction(() => document.getElementById("status").textContent.includes("已跳过"));
  assert.strictEqual(await page.locator("#toggle").textContent(), "开始翻译");
  assert.strictEqual(await page.locator("#stateBadge").textContent(), "已跳过");
  await page.close();
}

async function testPopupDisplayModeToggleSavesAndApplies(browser) {
  const page = await createPopupPage(browser, {
    settings: {
      displayMode: "bilingual",
      apiKey: "saved-key",
      model: "test-model"
    },
    pageStats: {
      ok: true,
      active: true,
      stats: { translated: 1, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.querySelector("[data-display-mode='bilingual']").classList.contains("is-selected"));
  await page.click("[data-display-mode='translation-first']");

  await page.waitForFunction(() => window.__storageUpdates?.some((updates) => updates.displayMode === "translation-first"));
  await page.waitForFunction(() => window.__runtimeMessages?.some((message) => (
    message.action === "set_display_mode" && message.displayMode === "translation-first"
  )));
  assert.strictEqual(await page.locator("[data-display-mode='translation-first']").getAttribute("aria-pressed"), "true");
  await page.close();
}

async function testPopupExplainsUnsupportedPages(browser) {
  const page = await createPopupPage(browser, {
    tabUrl: "chrome://extensions/",
    settings: {
      apiKey: "saved-key",
      model: "test-model"
    },
    pageStats: {
      ok: true,
      active: false,
      stats: { translated: 0, failed: 0, translationVisible: true }
    }
  });

  await page.waitForFunction(() => document.getElementById("status").textContent.includes("不支持翻译"));
  assert.strictEqual(await page.locator("#toggle").isDisabled(), true);
  assert.strictEqual(await page.locator("#scan").isDisabled(), true);
  assert.strictEqual(await page.locator("#autoTranslateToggle").isDisabled(), false);
  assert.match(await page.locator("#autoTranslateToggle").getAttribute("title"), /全局设置/);

  await page.click("#autoTranslateToggle");
  await page.waitForFunction(() => window.__storageUpdates?.some((updates) => updates.autoTranslate === true));
  assert.strictEqual(await page.evaluate(() => window.__runtimeMessages.some((message) => message.action === "auto_translate_tab")), false);
  await page.waitForFunction(() => document.getElementById("status").textContent.includes("打开普通外文网页"));

  await page.click("[data-display-mode='translation-first']");
  await page.waitForFunction(() => window.__storageUpdates?.some((updates) => updates.displayMode === "translation-first"));
  assert.strictEqual(await page.evaluate(() => window.__runtimeMessages.some((message) => message.action === "set_display_mode")), false);
  await page.waitForFunction(() => document.getElementById("status").textContent.includes("打开普通网页后生效"));
  await page.close();
}

async function testOptionsTestApiSavesSettingsBeforeRequest(browser) {
  const page = await createOptionsPage(browser);

  await page.fill("#apiKey", "test-key-from-form");
  await page.click("#test");

  await page.waitForFunction(() => window.__setCalls?.some((call) => call.apiKey === "test-key-from-form"));
  const savedBeforeTest = await page.evaluate(() => {
    const testIndex = window.__events.findIndex((event) => event === "test_api");
    const saveIndex = window.__events.findIndex((event) => event === "set:test-key-from-form");
    return saveIndex >= 0 && testIndex >= 0 && saveIndex < testIndex;
  });

  assert.strictEqual(savedBeforeTest, true);
  await page.evaluate(() => window.__resolveTestApi({ ok: true, text: "你好" }));
  await page.close();
}

async function testOptionsPersistsDetectedThinkingStrategy(browser) {
  const page = await createOptionsPage(browser);

  await page.fill("#apiKey", "thinking-detection-key");
  await page.click("#test");
  await page.evaluate(() => window.__resolveTestApi({
    ok: true,
    text: "你好",
    detectedThinkingStrategy: "thinking_disabled",
    thinkingStrategyDetectionKey: "https://api.example.com/v1/chat/completions\ntest-model"
  }));

  await page.waitForFunction(() => window.__setCalls?.some((call) => (
    call.detectedThinkingStrategy === "thinking_disabled" &&
    call.thinkingStrategyDetectionKey === "https://api.example.com/v1/chat/completions\ntest-model"
  )));
  await page.close();
}

async function testOptionsApiExceptionShowsFailureState(browser) {
  const page = await createOptionsPage(browser, {
    runtimeErrorAction: "test_api",
    runtimeErrorMessage: "Mock test failure"
  });

  await page.fill("#apiKey", "test-key");
  await page.click("#test");
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("Mock test failure"));

  assert.strictEqual(await page.locator("#test").isDisabled(), false);
  assert.match(await page.locator("#message").textContent(), /操作失败/);
  assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-testing")), false);
  assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-error")), true);
  assert.match(await page.locator("#setupStatus").textContent(), /API 测试失败/);
  assert.match(await page.locator("#setupStatus").textContent(), /Mock test failure/);
  await page.close();
}

async function testOptionsUnknownApiExceptionShowsReadableMessage(browser) {
  const page = await createOptionsPage(browser, {
    runtimeErrorAction: "test_api",
    runtimeThrowEmpty: true
  });

  await page.fill("#apiKey", "test-key");
  await page.click("#test");
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("未知错误"));

  assert.match(await page.locator("#message").textContent(), /操作失败/);
  assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-error")), true);
  await page.close();
}

async function testOptionsApiSuccessMessageIsCompact(browser) {
  const page = await createOptionsPage(browser);

  await page.fill("#apiKey", "long-success-key");
  await page.click("#test");
  await page.evaluate(() => window.__resolveTestApi({
    ok: true,
    text: "This is a deliberately long translation result. ".repeat(12)
  }));
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("API 可用"));

  const message = await page.locator("#message").textContent();
  const lineClamp = await page.locator("#message").evaluate((node) => getComputedStyle(node).webkitLineClamp);
  assert.ok(message.length < 180, `API success message should stay compact: ${message.length}`);
  assert.match(message, /…$/);
  assert.strictEqual(lineClamp, "2");
  await page.close();
}

async function testOptionsApiFallbackExplainsNonStreaming(browser) {
  const page = await createOptionsPage(browser);

  await page.fill("#apiKey", "fallback-test-key");
  await page.click("#test");
  await page.evaluate(() => window.__resolveTestApi({
    ok: true,
    text: "你好",
    streamed: false,
    fallback: true
  }));
  await page.waitForFunction(() => document.getElementById("message").textContent.includes("API 可用"));

  assert.match(await page.locator("#message").textContent(), /非流式/);
  await page.close();
}

async function testOptionsChangeEventSavesApiKey(browser) {
  const page = await createOptionsPage(browser);

  await page.evaluate(() => {
    const apiKey = document.getElementById("apiKey");
    apiKey.value = "key-from-change-event";
    apiKey.dispatchEvent(new Event("change", { bubbles: true }));
  });

  await page.waitForFunction(() => window.__lastSavedSettings?.apiKey === "key-from-change-event");
  await page.close();
}

async function testOptionsProviderPresetUpdatesConnection(browser) {
  const page = await createOptionsPage(browser);

  await page.selectOption("#thinkingStrategy", "dashscope_enable_thinking");
  await page.selectOption("#provider", "deepseek");
  await page.waitForFunction(() => document.getElementById("apiUrl").value === "https://api.deepseek.com/chat/completions");
  await page.waitForFunction(() => window.__lastSavedSettings?.provider === "deepseek");
  assert.strictEqual(await page.locator("#model").inputValue(), "deepseek-v4-flash");
  assert.strictEqual(await page.locator("#disableThinking").isChecked(), true);
  assert.strictEqual(await page.locator("#thinkingStrategy").inputValue(), "auto");
  assert.strictEqual(await page.evaluate(() => window.__lastSavedSettings?.thinkingStrategy), "auto");
  await page.close();
}

async function testOptionsHelpTextUpdates(browser) {
  const page = await createOptionsPage(browser);

  await page.selectOption("#provider", "dashscope");
  await page.waitForFunction(() => document.getElementById("providerHint").textContent.includes("DashScope"));
  await page.close();
}

async function testOptionsProviderThinkingHints(browser) {
  const page = await createOptionsPage(browser);

  await page.waitForFunction(() => document.getElementById("thinkingHint").textContent.includes("不会添加"));
  assert.strictEqual(await page.locator("#disableThinking").isChecked(), true);
  assert.strictEqual(await page.locator("#disableThinking").isDisabled(), false);
  assert.strictEqual(await page.locator("#thinkingStrategy").isDisabled(), false);
  assert.strictEqual(await page.locator(".thinking-settings").evaluate((node) => node.classList.contains("is-recommended")), true);
  assert.strictEqual(await page.locator(".thinking-settings").evaluate((node) => node.classList.contains("is-warning")), false);

  await page.selectOption("#provider", "dashscope");
  await page.waitForFunction(() => document.getElementById("thinkingHint").textContent.includes("测试 API"));
  assert.strictEqual(await page.locator("#disableThinking").isChecked(), true);
  assert.strictEqual(await page.locator("#disableThinking").isDisabled(), false);

  await page.selectOption("#provider", "openai");
  await page.waitForFunction(() => document.getElementById("thinkingHint").textContent.includes("不会添加"));
  assert.strictEqual(await page.locator("#disableThinking").isChecked(), true);
  assert.strictEqual(await page.locator("#disableThinking").isDisabled(), false);
  assert.strictEqual(await page.locator(".compact-checkbox").evaluate((node) => node.classList.contains("is-disabled")), false);

  await page.locator("#disableThinking").uncheck();
  await page.waitForFunction(() => document.getElementById("thinkingHint").textContent.includes("可能明显变慢"));
  assert.strictEqual(await page.locator("#thinkingStrategy").isDisabled(), true);
  assert.strictEqual(await page.locator(".thinking-settings").evaluate((node) => node.classList.contains("is-recommended")), false);
  assert.strictEqual(await page.locator(".thinking-settings").evaluate((node) => node.classList.contains("is-warning")), true);
  await page.close();

  const savedDeepSeekPage = await createOptionsPage(browser, {
    settings: {
      provider: "custom",
      apiUrl: "https://opencode.example/v1/chat/completions",
      model: "deepseek-v4-flash",
      disableThinking: true
    }
  });

  await savedDeepSeekPage.waitForFunction(() => document.getElementById("provider").value === "custom");
  await savedDeepSeekPage.waitForFunction(() => document.getElementById("thinkingHint").textContent.includes("测试 API"));
  assert.strictEqual(await savedDeepSeekPage.locator("#disableThinking").isChecked(), true);
  assert.strictEqual(await savedDeepSeekPage.locator("#disableThinking").isDisabled(), false);
  await savedDeepSeekPage.close();
}

async function testOptionsCanRevealAndHideApiKey(browser) {
  const page = await createOptionsPage(browser);

  assert.strictEqual(await page.locator("#apiKey").getAttribute("type"), "password");
  assert.strictEqual(await page.locator("#toggleApiKey").getAttribute("aria-pressed"), "false");
  assert.strictEqual(await page.locator("#toggleApiKey").getAttribute("title"), "显示 API Key");
  await page.click("#toggleApiKey");
  assert.strictEqual(await page.locator("#apiKey").getAttribute("type"), "text");
  assert.strictEqual(await page.locator("#toggleApiKey").getAttribute("aria-pressed"), "true");
  assert.strictEqual(await page.locator("#toggleApiKey").getAttribute("title"), "隐藏 API Key");
  await page.click("#toggleApiKey");
  assert.strictEqual(await page.locator("#apiKey").getAttribute("type"), "password");
  assert.strictEqual(await page.locator("#toggleApiKey").getAttribute("aria-pressed"), "false");
  await page.close();
}

async function testOptionsDestructiveActionsRequireConfirm(browser) {
  const page = await createOptionsPage(browser);

  await page.click("#advancedSettings summary");
  assert.strictEqual(await page.locator(".actions #clearCache").count(), 0);
  assert.strictEqual(await page.locator(".actions #reset").count(), 0);
  assert.strictEqual(await page.locator(".maintenance-actions #clearCache").count(), 1);
  assert.strictEqual(await page.locator(".maintenance-actions #reset").count(), 1);
  assert.strictEqual(await page.locator("#reset").textContent(), "恢复全部默认设置");
  assert.ok(await page.locator("#clearCache").evaluate((node) => node.classList.contains("danger")));
  assert.ok(await page.locator("#reset").evaluate((node) => node.classList.contains("danger")));

  await page.evaluate(() => {
    window.__confirmResult = false;
  });
  await page.click("#clearCache");
  await page.click("#reset");
  assert.strictEqual(await page.evaluate(() => window.__confirmCalls.length), 2);
  assert.match(await page.evaluate(() => window.__confirmCalls[1]), /恢复全部默认设置/);
  assert.strictEqual(await page.evaluate(() => window.__runtimeMessages.filter((message) => message.action === "clear_cache").length), 0);
  assert.strictEqual(await page.evaluate(() => window.__setCalls.length), 0);

  await page.evaluate(() => {
    window.__confirmResult = true;
  });
  await page.click("#clearCache");
  await page.waitForFunction(() => window.__runtimeMessages.some((message) => message.action === "clear_cache"));
  await page.close();
}

async function testOptionsLanguageSelectionSaves(browser) {
  const page = await createOptionsPage(browser);

  await page.selectOption("#targetLanguage", "English");
  await page.waitForFunction(() => window.__lastSavedSettings?.targetLanguage === "English");
  assert.strictEqual(await page.locator("#targetLanguage").inputValue(), "English");
  await page.close();
}

async function testOptionsLanguageStatusWarnsOnSameLanguage(browser) {
  const page = await createOptionsPage(browser);

  await page.waitForFunction(() => document.getElementById("languageStatus").textContent.includes("英语 -> 简体中文"));
  await page.selectOption("#targetLanguage", "English");
  await page.waitForFunction(() => document.getElementById("languageStatus").textContent.includes("通常不会产生有效翻译"));
  assert.strictEqual(await page.locator("#languageStatus").evaluate((node) => node.classList.contains("is-warning")), true);

  await page.selectOption("#sourceLanguage", "Auto detect");
  await page.waitForFunction(() => document.getElementById("languageStatus").textContent.includes("自动检测 -> 英语"));
  assert.strictEqual(await page.locator("#languageStatus").evaluate((node) => node.classList.contains("is-warning")), false);
  await page.close();
}

async function testOptionsCanChangeInterfaceLanguage(browser) {
  const page = await createOptionsPage(browser);

  await page.click("#advancedSettings summary");
  assert.strictEqual(await page.locator("#uiLanguage").inputValue(), "auto");
  await page.selectOption("#uiLanguage", "en");
  await page.waitForFunction(() => document.querySelector("[data-i18n='optionsTitle']").textContent === "DualRead AI Settings");
  await page.waitForFunction(() => window.__lastSavedSettings?.uiLanguage === "en");

  assert.strictEqual(await page.locator("#sourceLanguage").inputValue(), "English");
  assert.strictEqual(await page.locator("#targetLanguage").inputValue(), "简体中文");
  await page.close();
}

async function testOptionsEnglishMicrocopyIsUserFacing(browser) {
  const page = await createOptionsPage(browser, { settings: { uiLanguage: "en" } });

  await page.waitForFunction(() => document.querySelector("[data-i18n='optionsConnectionDesc']").textContent.includes("provider"));
  await page.fill("#apiKey", "english-copy-key");
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("Connection looks ready"));

  const visibleText = await page.locator("body").innerText();
  assert.match(visibleText, /Changes are saved automatically/);
  assert.match(visibleText, /Translation languages/);
  assert.match(visibleText, /Auto start translation on foreign-language pages/);
  assert.doesNotMatch(visibleText, /Auto Save Message|Ready Ready|Viewport Only/);
  await page.close();
}

async function testOptionsLayoutDoesNotOverflow(browser) {
  const cases = [
    { width: 980, height: 900, uiLanguage: "zh_CN" },
    { width: 390, height: 900, uiLanguage: "en" }
  ];

  for (const testCase of cases) {
    const page = await createOptionsPage(browser, {
      settings: {
        uiLanguage: testCase.uiLanguage,
        provider: "custom",
        apiUrl: "https://example.com/v1/chat/completions",
        apiKey: "saved-key",
        model: "deepseek-v4-flash",
        disableThinking: true
      }
    });

    try {
      await page.setViewportSize({ width: testCase.width, height: testCase.height });
      await page.waitForFunction(() => document.getElementById("setupStatus").textContent.trim().length > 0);

      const result = await page.evaluate(() => {
        const doc = document.documentElement;
        const selectors = [
          "main",
          ".page-header",
          ".setup-status",
          ".secret-row",
          ".thinking-settings",
          ".actions"
        ];
        const offenders = selectors
          .flatMap((selector) => Array.from(document.querySelectorAll(selector)).map((node) => ({ selector, node })))
          .filter(({ node }) => node.getClientRects().length > 0)
          .map(({ selector, node }) => {
            const rect = node.getBoundingClientRect();
            return { selector, left: rect.left, right: rect.right };
          })
          .filter((item) => item.left < -1 || item.right > doc.clientWidth + 1);

        return {
          clientWidth: doc.clientWidth,
          scrollWidth: doc.scrollWidth,
          offenders
        };
      });

      assert.ok(
        result.scrollWidth <= result.clientWidth + 1,
        `options page has horizontal overflow: ${JSON.stringify(result)}`
      );
      assert.deepStrictEqual(result.offenders, []);
    } finally {
      await page.close();
    }
  }
}

async function testOptionsGroupsConnectionSettingsTogether(browser) {
  const page = await createOptionsPage(browser, {
    settings: {
      provider: "custom",
      apiUrl: "https://example.com/v1/chat/completions",
      apiKey: "saved-key",
      model: "custom-model"
    }
  });

  await page.waitForFunction(() => document.getElementById("provider").value === "custom");
  assert.strictEqual(await page.locator(".setup-section #apiUrl").count(), 1);
  assert.strictEqual(await page.locator(".setup-section #disableThinking").count(), 1);
  assert.strictEqual(await page.locator(".setup-section #thinkingStrategy").count(), 1);
  assert.strictEqual(await page.locator(".advanced-section #apiUrl").count(), 0);
  assert.strictEqual(await page.locator("#customEndpointFields").isVisible(), true);
  assert.strictEqual(await page.locator("#advancedSettings").getAttribute("open"), null);

  await page.selectOption("#provider", "openai");
  assert.strictEqual(await page.locator("#customEndpointFields").isVisible(), false);
  assert.strictEqual(await page.locator(".setup-section #thinkingStrategy").isVisible(), true);

  await page.selectOption("#provider", "custom");
  assert.strictEqual(await page.locator("#customEndpointFields").isVisible(), true);
  assert.strictEqual(await page.locator("#advancedSettings").getAttribute("open"), null);
  await page.close();
}

async function testOptionsOnlyShowsEssentialSettings(browser) {
  const page = await createOptionsPage(browser);

  for (const id of ["provider", "model", "apiUrl", "apiKey", "disableThinking", "thinkingStrategy", "test", "sourceLanguage", "targetLanguage", "autoTranslate", "displayMode"]) {
    assert.strictEqual(await page.locator(`#${id}`).count(), 1, `${id} should remain available`);
  }
  for (const id of ["save", "costProfile", "viewportOnly", "apiTimeoutMs", "maxElementsPerScan", "maxTextLength", "maxRequestsPerPage", "maxCharsPerPage", "cacheTtlDays", "maxCacheEntries"]) {
    assert.strictEqual(await page.locator(`#${id}`).count(), 0, `${id} should be removed from the UI`);
  }
  assert.strictEqual(await page.locator("[data-language-preset]").count(), 0);
  assert.strictEqual(await page.locator(".setup-steps").count(), 0);
  for (const id of ["uiLanguage", "translationPrompt", "maxConcurrentBatches", "clearCache", "reset"]) {
    assert.strictEqual(await page.locator(`#${id}`).count(), 1, `${id} should remain in advanced settings`);
  }
  await page.close();
}

async function testOptionsPreservesHiddenStoredSettings(browser) {
  const page = await createOptionsPage(browser, {
    settings: {
      apiTimeoutMs: 299000,
      costProfile: "custom",
      viewportOnly: false,
      maxElementsPerScan: 33,
      maxTextLength: 2300,
      maxRequestsPerPage: 111,
      maxCharsPerPage: 99000,
      cacheTtlDays: 90,
      maxCacheEntries: 4200
    }
  });

  await page.selectOption("#targetLanguage", "繁體中文");
  await page.waitForFunction(() => window.__lastSavedSettings?.targetLanguage === "繁體中文");
  const savedKeys = await page.evaluate(() => Object.keys(window.__lastSavedSettings));
  for (const hiddenKey of ["apiTimeoutMs", "costProfile", "viewportOnly", "maxElementsPerScan", "maxTextLength", "maxRequestsPerPage", "maxCharsPerPage", "cacheTtlDays", "maxCacheEntries"]) {
    assert.strictEqual(savedKeys.includes(hiddenKey), false, `${hiddenKey} should not be overwritten by the simplified form`);
  }
  await page.close();
}

async function testOptionsDisplayModeAutoSaves(browser) {
  const page = await createOptionsPage(browser);

  await page.selectOption("#displayMode", "translation-first");
  await page.waitForFunction(() => window.__lastSavedSettings?.displayMode === "translation-first");
  assert.strictEqual(await page.locator("#displayMode").inputValue(), "translation-first");
  await page.close();
}

async function testOptionsAdvancedSettingsCanExpand(browser) {
  const page = await createOptionsPage(browser);

  assert.strictEqual(await page.locator("#advancedSettings").getAttribute("open"), null);
  assert.doesNotMatch(await page.locator("#advancedSettings summary").evaluate((node) => window.getComputedStyle(node, "::after").content), /展开|收起/);
  await page.click("#advancedSettings summary");
  assert.strictEqual(await page.locator("#advancedSettings").getAttribute("open"), "");
  await page.click("#advancedSettings summary");
  assert.strictEqual(await page.locator("#advancedSettings").getAttribute("open"), null);
  await page.selectOption("#provider", "custom");
  assert.strictEqual(await page.locator("#advancedSettings").getAttribute("open"), null);
  assert.strictEqual(await page.locator("#apiUrl").isVisible(), true);
  await page.close();
}

async function testOptionsPagehideFlushesPendingApiKey(browser) {
  const page = await createOptionsPage(browser);

  await page.fill("#apiKey", "key-before-pagehide");
  await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));

  await page.waitForFunction(() => window.__lastSavedSettings?.apiKey === "key-before-pagehide");
  await page.close();
}

async function testOptionsCleanPagehideDoesNotOverwriteStorage(browser) {
  const page = await createOptionsPage(browser, {
    settings: {
      apiKey: "saved-key",
      autoTranslate: false,
      displayMode: "bilingual"
    }
  });

  await page.waitForFunction(() => document.getElementById("apiKey").value === "saved-key");
  assert.strictEqual(await page.evaluate(() => window.__setCalls.length), 0);

  await page.evaluate(() => {
    window.dispatchEvent(new Event("pagehide"));
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(100);

  assert.strictEqual(await page.evaluate(() => window.__setCalls.length), 0, "未编辑选项页触发 pagehide/hidden 不应回写覆盖外部存储改动");
  await page.close();
}

async function testOptionsStorageOnChangedSyncsWithoutClobberingDirty(browser) {
  const page = await createOptionsPage(browser, {
    settings: {
      apiKey: "saved-key",
      model: "gpt-4o-mini",
      autoTranslate: false,
      displayMode: "bilingual"
    }
  });

  await page.waitForFunction(() => document.getElementById("model").value === "gpt-4o-mini");
  assert.strictEqual(await page.locator("#autoTranslate").isChecked(), false);
  assert.strictEqual(await page.locator("#displayMode").inputValue(), "bilingual");

  await page.evaluate(() => {
    const modelInput = document.getElementById("model");
    modelInput.value = "unsaved-local-model";
    modelInput.dispatchEvent(new Event("input", { bubbles: true }));
    window.__emitStorageChange({
      autoTranslate: { oldValue: false, newValue: true },
      displayMode: { oldValue: "bilingual", newValue: "translation-first" },
      model: { oldValue: "gpt-4o-mini", newValue: "external-model" }
    }, "local");
  });

  await page.waitForFunction(() => (
    document.getElementById("autoTranslate").checked === true
    && document.getElementById("displayMode").value === "translation-first"
  ));
  assert.strictEqual(await page.locator("#model").inputValue(), "unsaved-local-model", "外部 storage.onChanged 不得覆盖用户未保存的脏字段");

  await page.evaluate(() => {
    window.__emitStorageChange({
      autoTranslate: { oldValue: true, newValue: false }
    }, "sync");
  });
  await page.waitForTimeout(80);
  assert.strictEqual(await page.locator("#autoTranslate").isChecked(), true, "非 local 区域的 storage.onChanged 应忽略");
  await page.close();
}

async function testOptionsLocalProviderAndUiLanguageStatusSync(browser) {
  const page = await createOptionsPage(browser);

  assert.strictEqual(await page.locator("#customEndpointFields").isVisible(), false);
  await page.selectOption("#provider", "local");
  assert.strictEqual(await page.locator("#customEndpointFields").isVisible(), true, "选择 local 必须显示 #customEndpointFields");
  assert.strictEqual(await page.locator("#apiUrl").inputValue(), "http://localhost:8000/v1/chat/completions");
  assert.strictEqual(await page.locator("#model").inputValue(), "Qwen/Qwen3-8B");
  assert.strictEqual(await page.locator("#advancedSettings").getAttribute("open"), null);

  await page.selectOption("#provider", "deepseek");
  assert.strictEqual(await page.locator("#customEndpointFields").isVisible(), false);

  await page.selectOption("#sourceLanguage", "Japanese");
  await page.selectOption("#targetLanguage", "简体中文");
  await page.waitForFunction(() => document.getElementById("languageStatus").textContent.includes("日语 -> 简体中文"));

  await page.click("#advancedSettings summary");
  await page.selectOption("#uiLanguage", "en");
  await page.waitForFunction(() => document.querySelector("[data-i18n='optionsTitle']").textContent === "DualRead AI Settings");
  const enDirection = await page.locator("#languageStatus").textContent();
  assert.match(enDirection, /Japanese -> Simplified Chinese/, `切换界面语言后 #languageStatus 不应被初始占位覆盖：${enDirection}`);

  await page.selectOption("#sourceLanguage", "English");
  await page.selectOption("#targetLanguage", "English");
  await page.waitForFunction(() => document.getElementById("languageStatus").classList.contains("is-warning"));
  await page.selectOption("#uiLanguage", "ja");
  await page.waitForFunction(() => document.querySelector("[data-i18n='optionsTitle']").textContent === "DualRead AI 設定");
  assert.strictEqual(await page.locator("#languageStatus").evaluate((node) => node.classList.contains("is-warning")), true, "切换界面语言后应保留同语种告警状态");
  assert.match(await page.locator("#languageStatus").textContent(), /英語/);
  await page.close();

  const savedLocalPage = await createOptionsPage(browser, {
    settings: {
      provider: "local",
      apiUrl: "http://127.0.0.1:11434/v1/chat/completions",
      model: "qwen3:8b"
    }
  });
  await savedLocalPage.waitForFunction(() => document.getElementById("provider").value === "local");
  assert.strictEqual(await savedLocalPage.locator("#customEndpointFields").isVisible(), true, "已保存 local 配置加载后应直接显示 #customEndpointFields");
  await savedLocalPage.close();
}

async function testOptionsConcurrencyClampAndInvalidApiUrlGuard(browser) {
  const page = await createOptionsPage(browser, {
    settings: {
      provider: "custom",
      apiUrl: "https://api.example.com/v1/chat/completions",
      apiKey: "saved-key",
      model: "test-model"
    }
  });

  await page.waitForFunction(() => document.getElementById("provider").value === "custom");
  await page.click("#advancedSettings summary");

  await page.evaluate(() => {
    const input = document.getElementById("maxConcurrentBatches");
    input.value = "0";
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForFunction(() => window.__lastSavedSettings?.maxConcurrentBatches === 1);
  assert.strictEqual(await page.locator("#maxConcurrentBatches").inputValue(), "1", "并发数输入 0 应回写为 1");

  await page.evaluate(() => {
    const input = document.getElementById("maxConcurrentBatches");
    input.value = "5";
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForFunction(() => window.__lastSavedSettings?.maxConcurrentBatches === 3);
  assert.strictEqual(await page.locator("#maxConcurrentBatches").inputValue(), "3", "并发数输入 5 应回写为 3");

  await page.evaluate(() => {
    window.__setCalls.length = 0;
    window.__runtimeMessages.length = 0;
  });

  for (const invalidUrl of ["ftp://bad.example/v1/chat/completions", "api.example.com/v1/chat/completions"]) {
    await page.evaluate((value) => {
      const input = document.getElementById("apiUrl");
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, invalidUrl);

    await page.waitForFunction(() => document.getElementById("message").classList.contains("is-error"));
    assert.strictEqual(await page.locator("#apiUrl").getAttribute("aria-invalid"), "true", `非法 apiUrl (${invalidUrl}) 应标记 aria-invalid`);
    assert.strictEqual(await page.locator("#test").isDisabled(), true, `非法 apiUrl (${invalidUrl}) 必须禁用测试按钮`);
    assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-incomplete")), true);
    assert.match(await page.locator("#message").textContent(), /http:\/\/|https:\/\//);
    assert.strictEqual(await page.locator("#message").evaluate((node) => node.classList.contains("is-expanded")), true);
    assert.strictEqual(await page.evaluate(() => window.__setCalls.length), 0, `非法 apiUrl (${invalidUrl}) 不得落盘保存`);

    await page.focus("#apiUrl");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(80);
    assert.strictEqual(await page.evaluate(() => window.__runtimeMessages.some((message) => message.action === "test_api")), false, "非法 apiUrl 下按 Enter 不得发起 test_api");
  }

  await page.evaluate(() => {
    const input = document.getElementById("apiUrl");
    input.value = "https://valid.example/v1/chat/completions";
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForFunction(() => window.__lastSavedSettings?.apiUrl === "https://valid.example/v1/chat/completions");
  assert.strictEqual(await page.locator("#apiUrl").getAttribute("aria-invalid"), "false");
  assert.strictEqual(await page.locator("#test").isDisabled(), false);
  await page.close();
}

async function testOptionsDarkModePrimaryButtonContrast(browser) {
  const page = await createOptionsPage(browser, {
    colorScheme: "dark",
    settings: {
      apiKey: "saved-key",
      model: "gpt-4o-mini"
    }
  });
  await page.waitForFunction(() => document.getElementById("test").disabled === false);

  const [primaryButton] = await measureElementContrast(page, [
    { name: "testApiButton", selector: "#test" }
  ]);
  assert.ok(primaryButton.minRatio >= 4.5, `options dark mode primary button contrast must be >= 4.5:1, got ${JSON.stringify(primaryButton)}`);
  await page.close();
}

async function testOptionsDisablesTestButtonWhilePending(browser) {
  const page = await createOptionsPage(browser);

  await page.fill("#apiKey", "test-key");
  await page.click("#test");
  const disabled = await page.locator("#test").isDisabled();

  assert.strictEqual(disabled, true);
  assert.strictEqual(await page.locator("#test").textContent(), "测试中...");
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("正在测试 API"));
  assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-testing")), true);
  await page.evaluate(() => window.__resolveTestApi({ ok: true, text: "你好" }));
  await page.waitForFunction(() => document.getElementById("test").disabled === false);
  assert.strictEqual(await page.locator("#test").textContent(), "测试 API");
  await page.close();
}

async function testOptionsIgnoresStaleApiTestResults(browser) {
  for (const response of [{ ok: true, text: "旧连接译文", detectedThinkingStrategy: "omit", thinkingStrategyDetectionKey: "old-connection" }, { ok: false, error: "旧连接失败" }, null]) {
    const page = await createOptionsPage(browser);
    await page.fill("#apiKey", "first-key");
    await page.click("#test");
    await page.waitForFunction(() => window.__runtimeMessages.some((message) => message.action === "test_api"));
    await page.fill("#model", "new-model");
    await page.evaluate((result) => {
      if (result) window.__resolveTestApi(result);
      else window.__rejectTestApi(new Error("旧连接网络失败"));
    }, response);
    await page.waitForFunction(() => document.getElementById("test").disabled === false);
    assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-ready")), true, "旧连接的结果不能更改新连接的测试状态");
    assert.doesNotMatch(await page.locator("#message").textContent(), /旧连接/);
    assert.strictEqual(await page.evaluate(() => window.__setCalls.some((update) => update.thinkingStrategyDetectionKey === "old-connection")), false, "不能保存过期的 Thinking 探测结果");
    await page.waitForFunction(() => window.__lastSavedSettings?.model === "new-model");
    await page.close();
  }
}

async function testOptionsApiTestFollowsCurrentUiLanguage(browser) {
  const page = await createOptionsPage(browser);
  await page.fill("#apiKey", "test-key");
  await page.click("#test");
  await page.waitForFunction(() => window.__runtimeMessages.some((message) => message.action === "test_api"));
  await page.click("#advancedSettings summary");
  await page.selectOption("#uiLanguage", "en");
  await page.waitForFunction(() => document.querySelector("[data-i18n='optionsTitle']").textContent === "DualRead AI Settings");
  await page.evaluate(() => window.__resolveTestApi({ ok: true, text: "Hello" }));
  await page.waitForFunction(() => document.getElementById("test").disabled === false);
  assert.strictEqual(await page.locator("#test").textContent(), "Test API", "测试结束后按钮应使用当前界面语言");
  await page.close();
}

async function testOptionsActionsKeepTestApiPrimary(browser) {
  const page = await createOptionsPage(browser);

  assert.strictEqual(await page.locator(".actions button").count(), 1);
  assert.strictEqual(await page.locator(".setup-section > .actions").count(), 1);
  assert.strictEqual(await page.locator(".actions").evaluate((node) => getComputedStyle(node).position), "static");
  assert.strictEqual(await page.locator("#save").count(), 0);
  assert.strictEqual(await page.locator("#test").evaluate((node) => node.classList.contains("secondary")), false);
  await page.close();
}

async function testUiDefinesKeyboardFocusStyles(browser) {
  assert.match(readText("popup.css"), /button:focus-visible[\s\S]*outline/);
  assert.match(readText("popup.css"), /input:focus-visible[\s\S]*outline/);
  assert.match(readText("options.css"), /button:focus-visible[\s\S]*summary:focus-visible[\s\S]*outline/);
  assert.match(readText("options.css"), /input\[type="checkbox"\]:focus-visible[\s\S]*outline/);
}

async function testOptionsSetupStatusGuidesConnection(browser) {
  const page = await createOptionsPage(browser);

  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("API Key"));
  assert.strictEqual(await page.locator("#test").isDisabled(), true);

  await page.fill("#apiKey", "status-test-key");
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("配置看起来完整"));
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("Enter"));
  assert.strictEqual(await page.locator("#test").isDisabled(), false);

  await page.click("#test");
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("正在测试 API"));
  await page.evaluate(() => window.__resolveTestApi({ ok: true, text: "你好" }));
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("API 测试通过"));
  await page.close();
}

async function testOptionsLoadFailureShowsDefaultsAndError(browser) {
  const page = await createOptionsPage(browser, {
    storageGetError: "Mock options load failure"
  });

  await page.waitForFunction(() => document.getElementById("message").textContent.includes("Mock options load failure"));

  assert.match(await page.locator("#message").textContent(), /操作失败/);
  assert.strictEqual(await page.locator("#provider").inputValue(), "openai");
  assert.strictEqual(await page.locator("#model").inputValue(), "gpt-4o-mini");
  assert.strictEqual(await page.locator("#test").isDisabled(), true);
  assert.strictEqual(await page.locator("#saveState").evaluate((node) => node.classList.contains("is-error")), true);
  assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-incomplete")), true);
  await page.close();
}

async function testOptionsSetupStatusShowsApiFailure(browser) {
  const page = await createOptionsPage(browser);

  await page.fill("#apiKey", "bad-key");
  await page.click("#test");
  await page.evaluate(() => window.__resolveTestApi({ ok: false, error: "401 Unauthorized" }));

  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("API 测试失败"));
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("401 Unauthorized"));
  assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-error")), true);
  assert.strictEqual(await page.locator("#saveState").textContent(), "测试失败");

  await page.fill("#apiKey", "fixed-key");
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("配置看起来完整"));
  assert.strictEqual(await page.locator("#setupStatus").evaluate((node) => node.classList.contains("is-error")), false);
  await page.close();
}

async function testOptionsEnterRunsApiTestWhenReady(browser) {
  const page = await createOptionsPage(browser);

  await page.fill("#apiKey", "enter-test-key");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => window.__runtimeMessages.some((message) => message.action === "test_api"));

  const savedBeforeTest = await page.evaluate(() => {
    const testIndex = window.__events.findIndex((event) => event === "test_api");
    const saveIndex = window.__events.findIndex((event) => event === "set:enter-test-key");
    return saveIndex >= 0 && testIndex >= 0 && saveIndex < testIndex;
  });

  assert.strictEqual(savedBeforeTest, true);
  await page.evaluate(() => window.__resolveTestApi({ ok: true, text: "你好" }));
  await page.waitForFunction(() => document.getElementById("setupStatus").textContent.includes("API 测试通过"));
  await page.close();
}

async function testOptionsAutoSavesChangedSettings(browser) {
  const page = await createOptionsPage(browser);

  await page.selectOption("#targetLanguage", "繁體中文");
  await page.waitForFunction(() => window.__lastSavedSettings?.targetLanguage === "繁體中文");

  const message = await page.locator("#message").textContent();
  assert.match(message, /自动保存/);
  await page.close();
}

async function testOptionsSavesCustomTranslationPrompt(browser) {
  const page = await createOptionsPage(browser);

  await page.click("#advancedSettings summary");
  await page.waitForSelector("#translationPrompt");
  const defaultPrompt = await page.locator("#translationPrompt").inputValue();
  assert.match(defaultPrompt, /line breaks/i);
  assert.doesNotMatch(defaultPrompt, /JSON array/i);

  await page.fill("#translationPrompt", "Translate from {{sourceLanguage}} to {{targetLanguage}} in a concise style.");
  await page.waitForFunction(() => window.__lastSavedSettings?.translationPrompt?.includes("concise style"));

  const savedPrompt = await page.evaluate(() => window.__lastSavedSettings.translationPrompt);
  assert.strictEqual(savedPrompt, "Translate from {{sourceLanguage}} to {{targetLanguage}} in a concise style.");
  await page.close();
}

async function testOptionsResetPromptRequiresConfirm(browser) {
  const page = await createOptionsPage(browser);

  await page.click("#advancedSettings summary");
  assert.strictEqual(await page.locator("#resetPrompt").textContent(), "恢复默认提示词");

  await page.fill("#translationPrompt", "Custom prompt");
  await page.evaluate(() => {
    window.__confirmResult = false;
  });
  await page.click("#resetPrompt");
  assert.strictEqual(await page.evaluate(() => window.__confirmCalls.length), 1);
  assert.strictEqual(await page.locator("#translationPrompt").inputValue(), "Custom prompt");

  await page.evaluate(() => {
    window.__confirmResult = true;
  });
  await page.click("#resetPrompt");
  await page.waitForFunction(() => document.getElementById("translationPrompt").value.includes("line breaks"));
  await page.waitForFunction(() => window.__lastSavedSettings?.translationPrompt?.includes("line breaks"));
  assert.doesNotMatch(await page.locator("#translationPrompt").inputValue(), /JSON array/i);
  await page.close();
}

async function createPopupPage(browser, options = {}) {
  const page = await browser.newPage(options.viewport ? { viewport: options.viewport } : undefined);
  if (options.colorScheme) {
    await page.emulateMedia({ colorScheme: options.colorScheme });
  }
  await page.setContent(readHtml("popup.html"));
  const allLocaleMessages = readAllLocaleMessages();
  await page.evaluate(({ pageStats, settings, autoTranslateResponse, actionResponses, tabUrl, deferredAction, storageSetError, runtimeErrorAction, runtimeErrorMessage, runtimeThrowEmpty, localeMessages, allLocaleMessages }) => {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (url, fetchOptions) => {
      const match = String(url || "").match(/^locale:\/\/_locales\/([^/]+)\/messages\.json$/);
      if (match) {
        return new Response(JSON.stringify(allLocaleMessages[match[1]] || {}), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      return nativeFetch(url, fetchOptions);
    };
    window.__popupSettings = {
      autoTranslate: false,
      apiKey: "",
      model: "test-model",
      ...(settings || {})
    };
    window.__pageStatsQueue = Array.isArray(pageStats) ? pageStats.slice() : null;
    window.__storageUpdates = [];
    window.__runtimeMessages = [];
    window.__confirmCalls = [];
    window.__confirmResult = true;
    const getLocaleMessage = (name, substitutions = []) => {
      const template = localeMessages?.[name]?.message || "";
      const values = Array.isArray(substitutions) ? substitutions : [substitutions];
      return template.replace(/\$(\d+)/g, (_, index) => values[Number(index) - 1] ?? "");
    };
    window.confirm = (message) => {
      window.__confirmCalls.push(message);
      return window.__confirmResult;
    };
    window.chrome = {
      storage: {
        local: {
          async set(updates) {
            if (storageSetError) throw new Error(storageSetError);
            window.__storageUpdates.push(updates);
            Object.assign(window.__popupSettings, updates);
          }
        }
      },
      tabs: {
        async query() {
          return [{ id: 1, url: tabUrl || "https://example.com" }];
        }
      },
      i18n: {
        getMessage: getLocaleMessage
      },
      runtime: {
        getURL(filePath) {
          return `locale://${filePath}`;
        },
        async sendMessage(request) {
          window.__runtimeMessages.push(request);
          if (runtimeErrorAction && request.action === runtimeErrorAction) {
            if (runtimeThrowEmpty) throw undefined;
            throw new Error(runtimeErrorMessage || "Mock runtime failure");
          }
          if (request.action === "get_settings") return window.__popupSettings;
          if (request.action === "get_page_stats") {
            if (window.__pageStatsQueue?.length > 1) return window.__pageStatsQueue.shift();
            if (window.__pageStatsQueue?.length === 1) return window.__pageStatsQueue[0];
            return pageStats;
          }
          if (deferredAction && request.action === deferredAction) {
            return new Promise((resolve) => {
              window.__resolvePopupAction = resolve;
            });
          }
          if (actionResponses && Object.prototype.hasOwnProperty.call(actionResponses, request.action)) {
            return actionResponses[request.action];
          }
          if (request.action === "auto_translate_tab") return autoTranslateResponse || { ok: true, active: true, content: { count: 0 } };
          return { ok: true, active: false, content: { count: 0 } };
        },
        openOptionsPage() {}
      }
    };
  }, {
    pageStats: options.pageStats,
    settings: options.settings,
    autoTranslateResponse: options.autoTranslateResponse,
    actionResponses: options.actionResponses,
    tabUrl: options.tabUrl,
    deferredAction: options.deferredAction,
    storageSetError: options.storageSetError,
    runtimeErrorAction: options.runtimeErrorAction,
    runtimeErrorMessage: options.runtimeErrorMessage,
    runtimeThrowEmpty: options.runtimeThrowEmpty,
    localeMessages: options.localeMessages,
    allLocaleMessages
  });
  await page.evaluate(readText("shared.js"));
  await page.evaluate(readText("popup.js"));
  return page;
}

async function createOptionsPage(browser, options = {}) {
  const page = await browser.newPage(options.viewport ? { viewport: options.viewport } : undefined);
  if (options.colorScheme) {
    await page.emulateMedia({ colorScheme: options.colorScheme });
  }
  await page.setContent(readHtml("options.html"));
  const allLocaleMessages = readAllLocaleMessages();
  await page.evaluate(({ allLocaleMessages, runtimeErrorAction, runtimeErrorMessage, runtimeThrowEmpty, storageGetError, settings }) => {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (url, fetchOptions) => {
      const match = String(url || "").match(/^locale:\/\/_locales\/([^/]+)\/messages\.json$/);
      if (match) {
        return new Response(JSON.stringify(allLocaleMessages[match[1]] || {}), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      }
      return nativeFetch(url, fetchOptions);
    };
    let resolveTestApi;
    let rejectTestApi;
    window.__events = [];
    window.__setCalls = [];
    window.__runtimeMessages = [];
    window.__confirmCalls = [];
    window.__confirmResult = true;
    window.__storageChangeListeners = [];
    window.__emitStorageChange = (changes, areaName = "local") => {
      window.__storageChangeListeners.forEach((listener) => listener(changes, areaName));
    };
    window.__resolveTestApi = (response) => resolveTestApi(response);
    window.__rejectTestApi = (error) => rejectTestApi(error);
    window.confirm = (message) => {
      window.__confirmCalls.push(message);
      return window.__confirmResult;
    };
    window.chrome = {
      storage: {
        onChanged: {
          addListener(listener) {
            window.__storageChangeListeners.push(listener);
          }
        },
        local: {
          async get(defaults) {
            if (storageGetError) throw new Error(storageGetError);
            return { ...defaults, ...(settings || {}) };
          },
          async set(updates) {
            window.__events.push(`set:${updates.apiKey || ""}`);
            window.__setCalls.push(updates);
            window.__lastSavedSettings = updates;
          }
        }
      },
      runtime: {
        getURL(filePath) {
          return `locale://${filePath}`;
        },
        async sendMessage(request) {
          window.__runtimeMessages.push(request);
          if (runtimeErrorAction && request.action === runtimeErrorAction) {
            if (runtimeThrowEmpty) throw undefined;
            throw new Error(runtimeErrorMessage || "Mock runtime failure");
          }
          if (request.action === "test_api") {
            window.__events.push("test_api");
            return new Promise((resolve, reject) => {
              resolveTestApi = resolve;
              rejectTestApi = reject;
            });
          }
          return { ok: true, count: 0 };
        }
      }
    };
  }, {
    allLocaleMessages,
    runtimeErrorAction: options.runtimeErrorAction,
    runtimeErrorMessage: options.runtimeErrorMessage,
    runtimeThrowEmpty: options.runtimeThrowEmpty,
    storageGetError: options.storageGetError,
    settings: options.settings
  });
  await page.evaluate(readText("shared.js"));
  await page.evaluate(readText("options.js"));
  return page;
}

async function measureElementContrast(page, specs) {
  return page.evaluate((items) => {
    const parseColor = (raw) => {
      const match = String(raw || "").match(/rgba?\(([^)]+)\)/i);
      if (!match) return null;
      const parts = match[1].replace(/\//g, " ").split(/[,\s]+/).filter(Boolean).map(Number);
      if (parts.length < 3 || parts.some((value) => Number.isNaN(value))) return null;
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length >= 4 ? parts[3] : 1 };
    };
    const extractLinearGradientStops = (bgImage) => {
      const text = String(bgImage || "");
      const linearMatch = text.match(/linear-gradient\(([^)]*(?:\([^)]*\)[^)]*)*)\)/i);
      if (!linearMatch) return [];
      const colors = [];
      const matches = linearMatch[1].matchAll(/rgba?\([^)]+\)/gi);
      for (const found of matches) {
        const parsed = parseColor(found[0]);
        if (parsed && parsed.a > 0) colors.push(parsed);
      }
      return colors;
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
    const ratio = (c1, c2) => {
      const l1 = luminance(c1);
      const l2 = luminance(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const resolveBackgroundCandidates = (element) => {
      const chain = [];
      for (let node = element; node && node.nodeType === Node.ELEMENT_NODE; node = node.parentElement) {
        chain.unshift(node);
      }
      const isDark = window.matchMedia?.("(prefers-color-scheme: dark)")?.matches;
      let candidates = [isDark ? { r: 9, g: 17, b: 30, a: 1 } : { r: 255, g: 255, b: 255, a: 1 }];
      for (const node of chain) {
        const style = getComputedStyle(node);
        const bgColor = parseColor(style.backgroundColor);
        const gradientStops = extractLinearGradientStops(style.backgroundImage);
        const layers = [];
        if (bgColor && bgColor.a > 0) layers.push(bgColor);
        if (gradientStops.length > 0) {
          const next = [];
          for (const stop of gradientStops) {
            for (const base of candidates) {
              const withSolid = bgColor && bgColor.a > 0 ? composite(bgColor, base) : base;
              next.push(composite(stop, withSolid));
            }
          }
          candidates = next;
        } else if (layers.length > 0) {
          candidates = candidates.map((base) => composite(layers[0], base));
        }
      }
      return candidates;
    };

    return items.map((spec) => {
      const target = document.querySelector(spec.selector);
      if (!target) throw new Error(`Missing contrast target: ${spec.selector}`);
      const fgStyle = spec.pseudo ? getComputedStyle(target, spec.pseudo) : getComputedStyle(target);
      const fg = parseColor(fgStyle.color);
      const bgNode = spec.bgSelector ? document.querySelector(spec.bgSelector) : target;
      const bgs = resolveBackgroundCandidates(bgNode);
      const ratios = bgs.map((bg) => {
        const effectiveFg = fg.a < 1 ? composite(fg, bg) : fg;
        return Math.round(ratio(effectiveFg, bg) * 100) / 100;
      });
      return {
        name: spec.name,
        fg: fgStyle.color,
        minRatio: Math.min(...ratios),
        ratios
      };
    });
  }, specs);
}

function readAllLocaleMessages() {
  return Object.fromEntries(["zh_CN", "zh_TW", "en", "ja"].map((locale) => [
    locale,
    JSON.parse(readText(path.join("_locales", locale, "messages.json")))
  ]));
}

function readHtml(fileName) {
  return fs.readFileSync(path.join(extensionDir, fileName), "utf8")
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, stylesheet) => `<style>\n${readText(stylesheet)}\n</style>`)
    .replace(/<script src="[^"]+"><\/script>/g, "");
}

function readText(fileName) {
  return fs.readFileSync(path.join(extensionDir, fileName), "utf8");
}
