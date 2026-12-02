const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const extensionDir = path.resolve(__dirname, "..");
const sharedSource = fs.readFileSync(path.join(extensionDir, "shared.js"), "utf8");
const contentSource = fs.readFileSync(path.join(extensionDir, "content.js"), "utf8");
const currentContentScriptVersion = getContentScriptVersion(contentSource);

function getContentScriptVersion(source) {
  const match = source.match(/CONTENT_SCRIPT_VERSION\s*=\s*"([^"]+)"/);
  assert.ok(match, "content script version should be declared");
  return match[1];
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  try {
    await testTranslationSessionLifetime(browser);
    if (process.env.TEST_FILTER === "opencode-session") return;
    await testStreamingTranslationUpdatesBeforeResponseCompletes(browser);
    if (process.env.TEST_FILTER === "streaming") return;
    if (process.env.TEST_FILTER === "streaming-core") {
      await testStreamingTranslationsUseLimitedConcurrency(browser);
      await testFarViewportCancelsStalePendingTranslations(browser);
      return;
    }
    if (process.env.TEST_FILTER === "streaming-manual") {
      await testManualTranslationShowsLoadingPlaceholderImmediately(browser);
      await testManualCurrentAreaUsesProvidedSettingsForImmediatePlaceholder(browser);
      await testStoppingTranslationClearsImmediateLoadingPlaceholder(browser);
      return;
    }
    if (process.env.TEST_FILTER === "layout-adapter") {
      await testViewportSupplementFindsVisibleListSiblings(browser);
      await testFlexAndGridCardsGiveTranslationsTheirOwnRow(browser);
      await testColumnFlexTweetKeepsTranslationInsidePost(browser);
      await testClippedRedditPreviewUsesSingleSafeTranslationUnit(browser);
      return;
    }
    if (process.env.TEST_FILTER === "layout-coverage") {
      await testViewportSupplementFindsVisibleListSiblings(browser);
      return;
    }
    if (process.env.TEST_FILTER === "layout-flex-grid") {
      await testFlexAndGridCardsGiveTranslationsTheirOwnRow(browser);
      await testColumnFlexTweetKeepsTranslationInsidePost(browser);
      return;
    }
    if (process.env.TEST_FILTER === "layout-reddit") {
      await testClippedRedditPreviewUsesSingleSafeTranslationUnit(browser);
      return;
    }
    if (process.env.TEST_FILTER === "selection-card") {
      await testShowsSelectionTranslationCard(browser);
      return;
    }
    if (process.env.TEST_FILTER === "translation-records") {
      await testReRenderedTweetDuringLoadingUsesOneRequest(browser);
      await testReRenderedTweetDuringStreamingUsesOneNode(browser);
      await testRepeatedTweetReplacementKeepsOneActiveTranslation(browser);
      return;
    }
    if (process.env.TEST_FILTER === "translation-rebind") {
      await testCompletedTranslationRebindsAfterSourceReplacement(browser);
      await testTranslationRebindKeepsControlsAfterTranslation(browser);
      await testArticleReplacementWithSamePermalinkReusesTranslation(browser);
      return;
    }
    if (process.env.TEST_FILTER === "content-units") {
      await testSameSectionDuplicateTextTranslatesEachCard(browser);
      await testSameCardSourceReplacementReusesTranslation(browser);
      await testDifferentPermalinksWithSameTextUseSeparateRecords(browser);
      return;
    }
    if (process.env.TEST_FILTER === "dynamic-source-updates") {
      await testCharacterDataUpdateRetranslatesSource(browser);
      await testReplacingChildTextNodeRetranslatesSource(browser);
      await testStreamingResponseCannotWriteAfterSourceChanges(browser);
      await testSourceUpdateReleasesAndReusesPageBudget(browser);
      return;
    }
    if (process.env.TEST_FILTER === "semantic-placement") {
      await testLongTableCellsKeepTranslationsInsideCells(browser);
      await testTableTranslationPreservesColumnStructure(browser);
      await testListTranslationKeepsMarkerCheckboxAndPrimaryLinkStable(browser);
      return;
    }
    if (process.env.TEST_FILTER === "layout-host-safety") {
      await testHorizontalFlexKeepsControlPositionAndStyles(browser);
      await testMultiColumnGridKeepsMenuPositionAndStyles(browser);
      return;
    }
    if (process.env.TEST_FILTER === "directional-layout") {
      await testArabicTranslationUsesRtlDirection(browser);
      await testMixedContentKeepsPlaintextBidiIsolation(browser);
      await testVerticalWritingModeIsInherited(browser);
      await testLogicalBorderVisibleInDarkTheme(browser);
      return;
    }
    if (process.env.TEST_FILTER === "adaptive-density") {
      await testMobileDensityAvoidsOverflowAndOverlap(browser);
      await testCompactDensityUsesReducedSpacing(browser);
      await testArticleDensityPreservesReadableSpacing(browser);
      await testDensityWorksInTranslationFirstMode(browser);
      return;
    }
    if (process.env.TEST_FILTER === "page-chrome") {
      await testNestedMainNavigationAndHeaderStayUntranslated(browser);
      return;
    }
    if (process.env.TEST_FILTER === "release-acceptance") {
      await testTranslationAccessibilityRelation(browser);
      await testHundredCardsStayBoundedAcrossRapidRerenders(browser);
      return;
    }
    if (process.env.TEST_FILTER === "retry") {
      await testRetrySuccessDoesNotDoubleCountStats(browser);
      await testRetryFailureStaysKeyboardAccessible(browser);
      return;
    }
    if (process.env.TEST_FILTER === "viewport-prefetch") {
      await testViewportBufferPrefetchesNextScreenBeforeScroll(browser);
      return;
    }
    if (process.env.TEST_FILTER === "ux-round2") {
      await testDarkSystemLightPageAndLightCardContrast(browser);
      await testPageNoticeErrorIsOpaqueInLightAndDarkThemes(browser);
      await testStoppedErrorRetryStaysInteractiveAndRecoversOnRestart(browser);
      await testErrorRetryPreventsParentLinkNavigationAndShowsFocusRing(browser);
      await testSelectionCardMultilinePositionRequestIdAndFallbackCopy(browser);
      await testTranslationFirstHiddenRestoresOpacityAndHostCssIsolation(browser);
      await testStorageOnChangedHotSyncsPageSettings(browser);
      return;
    }
    if (process.env.TEST_FILTER === "audit-round3") {
      await testClearTranslationsAllowsImmediateRetranslationWithoutReload(browser);
      await testSignificantScrollTranslatesSamplingGapsWhileMicroScrollStaysCheap(browser);
      await testTightNestedListsAndUntranslatableSemanticChildren(browser);
      await testInitiallyHiddenAccordionRefreshesTextCacheOnFirstExpand(browser);
      await testNoSpaceCjkChunkingAndTruncationPreservesKeepPlaceholderPrefix(browser);
      await testCompactAbsoluteAndEllipsisTableCellAvoidsOverlapAndShortLinkMistranslation(browser);
      await testDeepDomLargePageScrollPerformance(browser);
      return;
    }
    await testPreservesLineBreaksInTweetText(browser);
    await testMultipleTextBlocksUseIndependentStreamRequests(browser);
    await testBatchCharacterLimitDoesNotCombineStreamRequests(browser);
    await testMainContentPriorityBeatsEarlierSideCards(browser);
    await testContentScriptReinjectsWhenVersionChanges(browser);
    await testXPrimaryColumnIgnoresSidebarAndComposer(browser);
    await testXScreenReaderTitleIsNotTranslated(browser);
    await testNewsCardSkipsCreditsAndHiddenMetadata(browser);
    await testNewsCardKeepsHeadlineWhenUtilityLabelIsPresent(browser);
    await testCnnHomepageLeadCardSurvivesUtilityFiltering(browser);
    await testViewportSupplementFindsVisibleListSiblings(browser);
    await testFlexAndGridCardsGiveTranslationsTheirOwnRow(browser);
    await testColumnFlexTweetKeepsTranslationInsidePost(browser);
    await testArticleHeadlineLinkWithoutHeadingIsTranslated(browser);
    await testEmbeddedPlayerErrorsDoNotStealNewsBudget(browser);
    await testRedditPostTitleIsTranslatedWithoutMetadata(browser);
    await testRedditDetailTitleTranslationKeepsTitleSlotOrder(browser);
    await testTranslationInheritsInsertionTargetSlot(browser);
    await testRedditTextBodyUsesSafeTranslationAnchor(browser);
    await testClippedRedditPreviewUsesSingleSafeTranslationUnit(browser);
    await testLongRedditTextBodyFallsBackToParagraphs(browser);
    await testLongRedditThreadDoesNotFullWalkComments(browser);
    await testTranslatedViewportScrollScanDoesNotFullWalk(browser);
    await testProcessedSampledBlockDoesNotBlockViewportFallback(browser);
    await testScanExtractsEachCandidateTextOnce(browser);
    await testGitHubRepositoryFileListDoesNotStealTranslationBudget(browser);
    await testGitHubFlexRepositoryRowsDoNotReceiveTranslations(browser);
    await testDenseTableRowsDoNotReceiveBlockTranslations(browser);
    await testHackerNewsStoryTitlesReceiveTranslations(browser);
    await testShortUtilityLinkWithPunctuationDoesNotStealBudget(browser);
    await testMediaWikiSidebarDoesNotStealArticleBudget(browser);
    await testSkipsTargetLanguagePage(browser);
    await testPageLanguageModeTranslatesShortReadableLabels(browser);
    await testNonLatinSourceLanguagesTranslate(browser);
    await testTranslationUiResetsBidiStyles(browser);
    await testDarkThemeReadable(browser);
    await testLocalDarkSectionReadableOnLightPage(browser);
    await testTranslationFirstModeDimsOriginalText(browser);
    await testPageBudgetLimitsRequests(browser);
    await testRetrySuccessDoesNotDoubleCountStats(browser);
    await testRetryFailureStaysKeyboardAccessible(browser);
    await testContentMessageFailureReturnsReadableResponse(browser);
    await testStreamingTranslationsUseLimitedConcurrency(browser);
    await testFarViewportCancelsStalePendingTranslations(browser);
    await testAutoTranslationStartsEnglishContentWithTargetLocale(browser);
    await testDisabledAutoTranslationDoesNotWakeBackgroundForSettings(browser);
    await testVisibleElementsDoNotWaitForIntersectionObserver(browser);
    await testViewportBufferPrefetchesNextScreenBeforeScroll(browser);
    await testManualTranslationShowsLoadingPlaceholderImmediately(browser);
    await testManualCurrentAreaUsesProvidedSettingsForImmediatePlaceholder(browser);
    await testManualTriggerFlushesFirstBatchQuickly(browser);
    await testHtmlLangFastPathTrustsDeclaredForeignLanguage(browser);
    await testStoppingTranslationClearsImmediateLoadingPlaceholder(browser);
    await testDeclarativeAutoTranslationStartsOnLoad(browser);
    await testDeclarativeAutoTranslationSkipMarksBackgroundInactive(browser);
    await testAutoTranslationWaitsForDynamicEnglishContentWithTargetLocale(browser);
    await testDynamicContentTranslatesDuringContinuousMutations(browser);
    await testAutoTranslationSkipsTargetLanguagePage(browser);
    await testAutoTranslationSkipsTargetLanguageDominantPage(browser);
    await testAutoTranslationUsesCurrentViewportLanguageSample(browser);
    await testCanHideAndShowTranslations(browser);
    await testShowsSelectionTranslationCard(browser);
    await testPageLanguageModeSkipsTargetLanguageTweets(browser);
    await testTranslationNodeStaysStableWhenClipStateChangesMidStream(browser);
    await testReRenderedTweetDoesNotDuplicateTranslation(browser);
    await testReRenderedTweetDuringLoadingUsesOneRequest(browser);
    await testReRenderedTweetDuringStreamingUsesOneNode(browser);
    await testRepeatedTweetReplacementKeepsOneActiveTranslation(browser);
    await testCompletedTranslationRebindsAfterSourceReplacement(browser);
    await testTranslationRebindKeepsControlsAfterTranslation(browser);
    await testArticleReplacementWithSamePermalinkReusesTranslation(browser);
    await testSameSectionDuplicateTextTranslatesEachCard(browser);
    await testSameCardSourceReplacementReusesTranslation(browser);
    await testDifferentPermalinksWithSameTextUseSeparateRecords(browser);
    await testCharacterDataUpdateRetranslatesSource(browser);
    await testReplacingChildTextNodeRetranslatesSource(browser);
    await testStreamingResponseCannotWriteAfterSourceChanges(browser);
    await testSourceUpdateReleasesAndReusesPageBudget(browser);
    await testLongTableCellsKeepTranslationsInsideCells(browser);
    await testTableTranslationPreservesColumnStructure(browser);
    await testListTranslationKeepsMarkerCheckboxAndPrimaryLinkStable(browser);
    await testHorizontalFlexKeepsControlPositionAndStyles(browser);
    await testMultiColumnGridKeepsMenuPositionAndStyles(browser);
    await testArabicTranslationUsesRtlDirection(browser);
    await testMixedContentKeepsPlaintextBidiIsolation(browser);
    await testVerticalWritingModeIsInherited(browser);
    await testLogicalBorderVisibleInDarkTheme(browser);
    await testMobileDensityAvoidsOverflowAndOverlap(browser);
    await testCompactDensityUsesReducedSpacing(browser);
    await testArticleDensityPreservesReadableSpacing(browser);
    await testDensityWorksInTranslationFirstMode(browser);
    await testNestedMainNavigationAndHeaderStayUntranslated(browser);
    await testTranslationAccessibilityRelation(browser);
    await testHundredCardsStayBoundedAcrossRapidRerenders(browser);
    await testNestedBlockquoteAndListAvoidDuplicateTranslations(browser);
    await testInlineCodeNotranslateAndEmbeddedControlsExtraction(browser);
    await testFlexTableCellExplanatoryTableAndMobileRowCard(browser);
    await testOversizedNonClippedBlockSplitsIntoChunks(browser);
    await testCachedRefundsBudgetAndSpaRouteResetsBudget(browser);
    await testAutoDetectNonLatinScriptsDeltaOnlyAndDynamicFallback(browser);
    await testDeepDomLargePageScrollPerformance(browser);
    await testShowsPageNotice(browser);
    await testDarkSystemLightPageAndLightCardContrast(browser);
    await testPageNoticeErrorIsOpaqueInLightAndDarkThemes(browser);
    await testStoppedErrorRetryStaysInteractiveAndRecoversOnRestart(browser);
    await testErrorRetryPreventsParentLinkNavigationAndShowsFocusRing(browser);
    await testSelectionCardMultilinePositionRequestIdAndFallbackCopy(browser);
    await testTranslationFirstHiddenRestoresOpacityAndHostCssIsolation(browser);
    await testStorageOnChangedHotSyncsPageSettings(browser);
    await testClearTranslationsAllowsImmediateRetranslationWithoutReload(browser);
    await testSignificantScrollTranslatesSamplingGapsWhileMicroScrollStaysCheap(browser);
    await testTightNestedListsAndUntranslatableSemanticChildren(browser);
    await testInitiallyHiddenAccordionRefreshesTextCacheOnFirstExpand(browser);
    await testNoSpaceCjkChunkingAndTruncationPreservesKeepPlaceholderPrefix(browser);
    await testCompactAbsoluteAndEllipsisTableCellAvoidsOverlapAndShortLinkMistranslation(browser);
  } finally {
    await browser.close();
  }

  console.log("local fixture e2e tests passed");
}

async function testPreservesLineBreaksInTweetText(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <article>
          <div id="tweet">
            Mythos 6 Leaks: Already Exists?<br><br>
            - A new Mythos model has finished training internally.<br>
            - Despite Fable 5 and Mythos 5 restrictions, Anthropic has not stopped training.<br>
            - I just hope it launches globally without being stripped down.
          </div>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);

  assert.strictEqual(result.requestCount, 1);
  assert.match(result.requestedTexts[0], /Already Exists\?\n\n- A new Mythos model/);
  assert.match(result.requestedTexts[0], /\n- Despite Fable 5/);
  assert.ok(result.translatedTexts[0].includes("\n- A new Mythos model"));

  const whiteSpace = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    return getComputedStyle(node).whiteSpace;
  });
  assert.strictEqual(whiteSpace, "pre-wrap");

  await page.close();
}

async function testMultipleTextBlocksUseIndependentStreamRequests(browser) {
  const page = await createHarnessPage(browser, {
    batchSize: 6,
    html: `
      <main>
        <p>First article paragraph about market expectations today.</p>
        <p>Second article paragraph about policy changes this week.</p>
        <p>Third article paragraph about technology company earnings.</p>
      </main>
    `
  });

  const result = await runTranslation(page);
  const batchSizes = await page.evaluate(() => window.__mockTranslateBatchSizes);

  assert.deepStrictEqual(batchSizes, [1, 1, 1], "Each text block should use its own plain-text stream request.");
  assert.strictEqual(result.translationCount, 3);
  await page.close();
}

async function testBatchCharacterLimitDoesNotCombineStreamRequests(browser) {
  const page = await createHarnessPage(browser, {
    batchSize: 10,
    maxCharsPerBatch: 500,
    html: `
      <main>
        <p>First article paragraph about policy conditions across regions, market reaction, trade negotiations, energy prices, central bank expectations, investor positioning, and the difficult balance between economic growth and inflation control today.</p>
        <p>Second article paragraph about policy conditions across regions, market reaction, trade negotiations, energy prices, central bank expectations, investor positioning, and the difficult balance between economic growth and inflation control today.</p>
        <p>Third article paragraph about policy conditions across regions, market reaction, trade negotiations, energy prices, central bank expectations, investor positioning, and the difficult balance between economic growth and inflation control today.</p>
      </main>
    `
  });

  await runTranslation(page);
  const batchSizes = await page.evaluate(() => window.__mockTranslateBatchSizes);

  assert.deepStrictEqual(batchSizes, [1, 1, 1], "Legacy batch character limits should not combine stream requests.");
  await page.close();
}

async function testMainContentPriorityBeatsEarlierSideCards(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 1,
    html: `
      <section class="side-card">
        <p>Earlier secondary card text about celebrity events that appears before the main story.</p>
      </section>
      <main>
        <article>
          <p id="main-story">Primary article paragraph about diplomatic talks and regional security updates.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);

  assert.strictEqual(result.requestCount, 1);
  assert.match(result.requestedTexts[0], /Primary article paragraph/);
  assert.doesNotMatch(result.requestedTexts[0], /Earlier secondary card/);
  await page.close();
}

async function testContentScriptReinjectsWhenVersionChanges(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <p>This article paragraph should still translate after the content script is reinjected.</p>
      </main>
    `
  });

  assert.strictEqual(await page.evaluate(() => window.__listenerCount()), 1);
  assert.strictEqual(await page.evaluate(() => window.__storageListenerCount()), 1);
  await page.evaluate(() => {
    window.__llmBilingualTranslator.version = "0.3.19";
  });
  await page.evaluate(contentSource);

  assert.strictEqual(await page.evaluate(() => window.__listenerCount()), 1);
  assert.strictEqual(await page.evaluate(() => window.__storageListenerCount()), 1);
  assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.llmTranslatorVersion), currentContentScriptVersion);

  const result = await runTranslation(page);
  assert.strictEqual(result.requestCount, 1);
  await page.close();
}

async function testXPrimaryColumnIgnoresSidebarAndComposer(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main role="main">
        <div data-testid="primaryColumn">
          <h1>Post</h1>
          <section role="region" aria-label="Timeline: Conversation">
            <article data-testid="tweet" role="article">
              <div data-testid="tweetText">
                GPT 5.6 is marginally better than 5.5 and the benchmark comparison is still narrow.
              </div>
            </article>
            <div data-testid="tweetTextarea_0RichTextInputContainer">
              <div>Post your reply with an English placeholder that should not be translated.</div>
            </div>
            <article data-testid="tweet" role="article">
              <div data-testid="tweetText">
                Woah I would not say that because we have not been able to do our own evaluations yet.
              </div>
            </article>
          </section>
        </div>
        <aside role="complementary" aria-label="Relevant people">
          <h2>Relevant people</h2>
          <p>AI Researcher and creator currently building a profile sidebar that should not be translated.</p>
        </aside>
        <section role="region" aria-label="Timeline: Trending now">
          <h2>What is happening</h2>
          <p>Trending in United States with enough English text that should still be ignored.</p>
        </section>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.strictEqual(result.requestCount, 2);
  assert.match(requested, /GPT 5\.6 is marginally better/);
  assert.match(requested, /own evaluations yet/);
  assert.doesNotMatch(requested, /^Post$/m);
  assert.doesNotMatch(requested, /Post your reply/);
  assert.doesNotMatch(requested, /Relevant people/);
  assert.doesNotMatch(requested, /Trending in United States/);
  assert.strictEqual(await page.locator("aside .llm-bilingual-translation").count(), 0);
  assert.strictEqual(await page.locator("[aria-label='Timeline: Trending now'] .llm-bilingual-translation").count(), 0);

  await page.close();
}

async function testXScreenReaderTitleIsNotTranslated(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main role="main">
        <div data-testid="primaryColumn">
          <article data-testid="tweet" role="article">
            <div data-testid="tweetText">
              Mythos 6 Leaks: Already Exists?

              - A new Mythos model has finished training internally, and could launch as Mythos 5.1 or Mythos 6.
            </div>
          </article>
        </div>
        <div class="sr-only" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)">
          Pankaj Kumar on X: "Mythos 6 Leaks: Already Exists? - A new Mythos model has finished training internally, and could launch as Mythos 5.1 or Mythos 6." / X
        </div>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.strictEqual(result.requestCount, 1);
  assert.match(requested, /Mythos 6 Leaks/);
  assert.doesNotMatch(requested, /Pankaj Kumar on X/);
  assert.strictEqual(await page.locator(".sr-only .llm-bilingual-translation").count(), 0);
  await page.close();
}

async function testNewsCardSkipsCreditsAndHiddenMetadata(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <ul>
          <li class="card">
            <div style="display:none">Invisible social share text should not be translated.</div>
            <div class="image-credit">US Central Command/Handout/Reuters</div>
            <div>•</div>
            <div>Analysisby Stephen Collinson</div>
            <a href="/story">
              <span>Analysis: New US-Iran clashes revealed fragility of truce and why it may work</span>
            </a>
          </li>
        </ul>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.strictEqual(result.requestCount, 1);
  assert.match(requested, /New US-Iran clashes/);
  assert.doesNotMatch(requested, /US Central Command/);
  assert.doesNotMatch(requested, /Stephen Collinson/);
  assert.doesNotMatch(requested, /Invisible social share/);
  assert.doesNotMatch(requested, /^•$/m);

  await page.close();
}

async function testNewsCardKeepsHeadlineWhenUtilityLabelIsPresent(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <ul>
          <li class="card card--label-above-headline">
            <div>•</div>
            <div>LIVE UPDATES</div>
            <a href="/live-story">
              <div class="container__headline">
                <span class="container__headline-text">Trump and Iran issue conflicting statements about new talks</span>
              </div>
            </a>
          </li>
        </ul>
      </main>
    `
  });

  const result = await runTranslation(page);

  assert.strictEqual(result.requestCount, 1);
  assert.strictEqual(result.requestedTexts[0], "Trump and Iran issue conflicting statements about new talks");
  assert.doesNotMatch(result.requestedTexts[0], /LIVE UPDATES/i);
  await page.close();
}

async function testCnnHomepageLeadCardSurvivesUtilityFiltering(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 4,
    bodyStyle: "font:18px Arial;margin:0",
    html: `
      <main class="layout-homepage__main">
        <section class="container_ribbon">
          <a href="/topic">Live Updates: Iran latest</a>
          <a href="/topic">Trending: World Cup</a>
          <a href="/topic">E. Jean Carroll</a>
          <a href="/topic">CNN Underscored: Amazon deals</a>
        </section>
        <section class="layout__main" style="display:grid;grid-template-columns:320px 1fr 320px;gap:32px;margin-top:32px">
          <ul style="list-style:none;padding:0;margin:0">
            <li class="lead-card card--label-above-headline">
              <div>•</div>
              <div>LIVE UPDATES</div>
              <a id="cnn-lead-link" href="/2026/06/29/world/live-news/iran-war-strikes-trump">
                <div class="container__headline">
                  <span class="container__headline-text">Trump and Iran issue conflicting statements about new talks</span>
                </div>
              </a>
            </li>
            <li>
              <a href="/story">Speaker Johnson sends bipartisan housing bill to White House — but Trump says it’s a ‘yawn’</a>
            </li>
          </ul>
          <article>
            <h2>Takeaways as Supreme Court hands Trump wins and losses</h2>
            <p>The court expanded Trump’s power but snubbed other key efforts ahead of midterms.</p>
          </article>
          <aside>
            <h2>Catch up on today’s headlines</h2>
            <a href="/world-cup">Paraguay shocks Germany on penalty kicks to bounce the 4-time champions out of the tournament</a>
          </aside>
        </section>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /Trump and Iran issue conflicting statements about new talks/);
  assert.doesNotMatch(requested, /LIVE UPDATES/);
  assert.doesNotMatch(requested, /E\. Jean Carroll/);
  assert.strictEqual(await hasTranslationNear(page, ".lead-card"), true);
  assert.strictEqual(await hasTranslationNear(page, "#cnn-lead-link"), true);
  await page.close();
}

async function testViewportSupplementFindsVisibleListSiblings(browser) {
  const columns = Array.from({ length: 3 }, (_, columnIndex) => `
    <ul class="news-column">
      ${Array.from({ length: 5 }, (_, rowIndex) => {
        const number = columnIndex * 5 + rowIndex + 1;
        return `
          <li data-headline="headline-${number}">
            <a href="/story-${number}">
              Visible headline ${number} explains a distinct international news development today
            </a>
          </li>
        `;
      }).join("")}
    </ul>
  `).join("");

  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 24,
    bodyStyle: "font:18px Arial;margin:0",
    html: `
      <style>
        main { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
        .news-column { list-style: none; margin: 0; padding: 0; }
        .news-column li { box-sizing: border-box; height: 150px; padding: 12px; border-bottom: 1px solid #ddd; }
        .news-column a { color: #111; text-decoration: none; }
      </style>
      <main>${columns}</main>
    `
  });

  const expectedHeadlines = await page.locator("[data-headline]").evaluateAll((items) => (
    items.map((item) => item.textContent.replace(/\s+/g, " ").trim())
  ));
  const result = await runTranslation(page);

  for (const headline of expectedHeadlines) {
    assert.ok(
      result.requestedTexts.includes(headline),
      `Viewport supplement should include visible list sibling: ${headline}`
    );
  }

  await page.close();
}

async function testFlexAndGridCardsGiveTranslationsTheirOwnRow(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 4,
    bodyStyle: "font:18px Arial;padding:24px",
    html: `
      <main>
        <ul style="list-style:none;margin:0;padding:0">
          <li id="flex-card" style="display:flex;flex-wrap:nowrap;align-items:flex-start;gap:12px;width:420px">
            <div id="flex-image" style="flex:0 0 140px;height:100px;background:#ddd">Product image</div>
            <a id="flex-title" href="/toothbrush" style="flex:1 1 auto;min-width:0;color:#111;text-decoration:none">
              Using an electric toothbrush is a great way to improve your oral hygiene
            </a>
          </li>
        </ul>
        <section id="grid-card" style="display:grid;grid-template-columns:120px 300px;gap:12px;width:432px;margin-top:32px">
          <div style="height:80px;background:#ddd">Travel image</div>
          <p id="grid-title" style="margin:0">A practical travel guide explains how passengers can prepare for changing conditions.</p>
        </section>
      </main>
    `
  });

  const before = await page.evaluate(() => ({
    flexTitleWidth: document.getElementById("flex-title").getBoundingClientRect().width,
    flexWrap: getComputedStyle(document.getElementById("flex-card")).flexWrap,
    gridTemplateColumns: getComputedStyle(document.getElementById("grid-card")).gridTemplateColumns
  }));

  await runTranslation(page);

  const layout = await page.evaluate(() => {
    const flexCard = document.getElementById("flex-card");
    const flexTitle = document.getElementById("flex-title");
    const flexTranslation = flexCard.nextElementSibling;
    const gridCard = document.getElementById("grid-card");
    const gridTranslation = gridCard.nextElementSibling;
    return {
      flexTitleWidth: flexTitle.getBoundingClientRect().width,
      flexWrap: getComputedStyle(flexCard).flexWrap,
      flexTranslationAfterCard: flexTranslation?.classList.contains("llm-bilingual-translation") || false,
      flexLayoutMarker: flexCard.dataset.llmTranslatorLayout || "",
      gridTemplateColumns: getComputedStyle(gridCard).gridTemplateColumns,
      gridTranslationAfterCard: gridTranslation?.classList.contains("llm-bilingual-translation") || false,
      gridLayoutMarker: gridCard.dataset.llmTranslatorLayout || ""
    };
  });

  assert.ok(layout.flexTitleWidth >= before.flexTitleWidth - 1, "Translation must not squeeze the original Flex title.");
  assert.strictEqual(layout.flexWrap, before.flexWrap);
  assert.strictEqual(layout.flexTranslationAfterCard, true);
  assert.strictEqual(layout.flexLayoutMarker, "");
  assert.strictEqual(layout.gridTemplateColumns, before.gridTemplateColumns);
  assert.strictEqual(layout.gridTranslationAfterCard, true);
  assert.strictEqual(layout.gridLayoutMarker, "");

  await page.evaluate(() => window.__sendContentMessage({ action: "clear_translation" }));
  const cleared = await page.evaluate(() => ({
    translationCount: document.querySelectorAll(".llm-bilingual-translation").length,
    flexLayoutMarker: document.getElementById("flex-card").dataset.llmTranslatorLayout || "",
    gridLayoutMarker: document.getElementById("grid-card").dataset.llmTranslatorLayout || ""
  }));
  assert.strictEqual(cleared.translationCount, 0);
  assert.strictEqual(cleared.flexLayoutMarker, "");
  assert.strictEqual(cleared.gridLayoutMarker, "");

  await page.close();
}

async function testColumnFlexTweetKeepsTranslationInsidePost(browser) {
  const page = await createHarnessPage(browser, {
    bodyStyle: "margin:0;font:18px Arial",
    html: `
      <main role="main" style="width:598px">
        <div data-testid="primaryColumn">
          <article data-testid="tweet" role="article" style="width:598px;overflow:hidden;padding:0 18px">
            <div style="margin-left:53px;min-width:0">
              <div id="tweet-content" style="display:flex;flex-direction:column;align-items:stretch;width:509px;min-width:0">
                <div data-testid="tweetText">Can my two RTX 3090 graphics cards run this model?</div>
              </div>
            </div>
          </article>
        </div>
      </main>
    `
  });

  await runTranslation(page);

  const layout = await page.evaluate(() => {
    const container = document.getElementById("tweet-content");
    const article = container.closest("article");
    const translation = container.querySelector(":scope > .llm-bilingual-translation");
    const containerRect = container.getBoundingClientRect();
    const articleRect = article.getBoundingClientRect();
    const translationRect = translation.getBoundingClientRect();
    return {
      containerLeft: containerRect.left,
      translationLeft: translationRect.left,
      translationRight: translationRect.right,
      articleRight: articleRect.right,
      containerScrollWidth: container.scrollWidth,
      containerClientWidth: container.clientWidth,
      layoutMarker: container.dataset.llmTranslatorLayout || "",
      flexWrap: getComputedStyle(container).flexWrap
    };
  });

  assert.ok(
    Math.abs(layout.translationLeft - layout.containerLeft) <= 1,
    `Column Flex translation should align with the post content: ${JSON.stringify(layout)}`
  );
  assert.ok(
    layout.translationRight <= layout.articleRight + 1,
    `Column Flex translation should stay inside the post: ${JSON.stringify(layout)}`
  );
  assert.ok(
    layout.containerScrollWidth <= layout.containerClientWidth + 1,
    `Column Flex translation should not create horizontal overflow: ${JSON.stringify(layout)}`
  );
  assert.strictEqual(layout.layoutMarker, "");
  assert.strictEqual(layout.flexWrap, "nowrap");

  await page.close();
}

async function testArticleHeadlineLinkWithoutHeadingIsTranslated(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 2,
    html: `
      <main>
        <article class="story-card">
          <a id="standalone-headline" class="headline-link" href="/story">
            Researchers reveal a practical way to audit complex agent coding sessions
          </a>
          <p>The report explains how teams can compare plans, implementation slices, and review notes.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /practical way to audit complex agent coding sessions/);
  assert.match(requested, /compare plans, implementation slices/);
  assert.strictEqual(await hasTranslationNear(page, "#standalone-headline"), true);

  await page.close();
}

async function testEmbeddedPlayerErrorsDoNotStealNewsBudget(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 3,
    html: `
      <main>
        <section class="video-resource">
          <div class="video-resource__wrapper">
            <div class="fave-player-container fave-bolt-player">
              <div id="overlay-root" role="group">
                <h2>DRM System Not Supported</h2>
                <p>It looks like your browser doesn't support the Digital Rights Management (DRM) system required to play this content. To stream on CNN, try restarting your browser or try a different browser. contact our Help Center.</p>
              </div>
            </div>
          </div>
        </section>
        <article>
          <h2>Takeaways as Supreme Court hands Trump wins and losses</h2>
          <p>The court expanded Trump’s power but snubbed other key efforts ahead of midterms.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /Takeaways as Supreme Court/);
  assert.match(requested, /The court expanded Trump/);
  assert.doesNotMatch(requested, /Digital Rights Management/);
  assert.doesNotMatch(requested, /DRM System Not Supported/);
  assert.strictEqual(await page.locator(".fave-player-container .llm-bilingual-translation").count(), 0);
  await page.close();
}

async function testRedditPostTitleIsTranslatedWithoutMetadata(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 4,
    html: `
      <style>
        article, shreddit-post, shreddit-post-text-body { display: block; }
        .post-meta { display: block; margin-bottom: 12px; }
        #post-title-t3_reset { display: block; font-size: 32px; font-weight: 700; margin: 16px 0; }
      </style>
      <main>
        <article>
          <shreddit-post post-type="text" post-language="en">
            <div class="post-meta">
              <span>r/codex</span>
              <span>Performance Tracker</span>
              <time>8 hr. ago</time>
            </div>
            <a id="post-title-t3_reset" slot="title" href="/r/codex/comments/example">
              How can I tell when my codex resets expire?
            </a>
            <shreddit-post-text-body slot="text-body">
              <div property="schema:articleBody">
                <p>This might be a dumb question but is there a way to check when your available resets expire?</p>
              </div>
            </shreddit-post-text-body>
          </shreddit-post>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /How can I tell when my codex resets expire/);
  assert.match(requested, /available resets expire/);
  assert.doesNotMatch(requested, /^r\/codex\s+Performance Tracker\s+8 hr\. ago$/m);
  assert.strictEqual(await hasTranslationNear(page, "#post-title-t3_reset"), true);
  assert.strictEqual(await page.locator("#post-title-t3_reset + .llm-bilingual-translation").getAttribute("slot"), "title");

  await page.close();
}

async function testRedditDetailTitleTranslationKeepsTitleSlotOrder(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 3,
    html: `
      <script>
        customElements.define("shreddit-post", class extends HTMLElement {
          connectedCallback() {
            if (this.shadowRoot) return;
            this.attachShadow({ mode: "open" }).innerHTML = \`
              <slot name="title"></slot>
              <slot name="post-flair"></slot>
              <slot name="text-body"></slot>
              <slot></slot>
            \`;
          }
        });
      </script>
      <style>
        shreddit-post, shreddit-post-text-body { display: block; }
        #post-title-t3_detail { display: block; font-size: 32px; font-weight: 700; margin: 0 0 12px; }
        shreddit-post-text-body { display: block; margin-top: 12px; }
      </style>
      <main>
        <shreddit-post post-type="text" post-language="en">
          <h1 id="post-title-t3_detail" slot="title">
            Suckerberg panic bought the entire AI chip supply and now he has no idea what to do with it
          </h1>
          <div slot="post-flair">Discussion</div>
          <shreddit-post-text-body slot="text-body">
            <div property="schema:articleBody">
              <p>So let me get this straight. Suckerberg spends tens of billions panic buying AI chips.</p>
              <p>But then again, the market normally inverses logic. So, Meta calls?</p>
            </div>
          </shreddit-post-text-body>
        </shreddit-post>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /entire AI chip supply/);
  assert.match(requested, /market normally inverses logic/);
  const layout = await page.evaluate(() => {
    const title = document.querySelector("#post-title-t3_detail");
    const titleTranslation = title?.nextElementSibling;
    const bodyTranslation = document.querySelector("shreddit-post-text-body + .llm-bilingual-translation");
    return {
      titleSlot: titleTranslation?.getAttribute("slot"),
      titleTranslationTop: Math.round(titleTranslation?.getBoundingClientRect().top || 0),
      bodyTranslationTop: Math.round(bodyTranslation?.getBoundingClientRect().top || 0)
    };
  });

  assert.strictEqual(layout.titleSlot, "title");
  assert.ok(
    layout.titleTranslationTop < layout.bodyTranslationTop,
    `title translation should render before body translation, got ${JSON.stringify(layout)}`
  );

  await page.close();
}

async function testTranslationInheritsInsertionTargetSlot(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <style>custom-card { display: block; }</style>
      <main>
        <custom-card>
          <p slot="body">This slotted paragraph has enough English words to be picked as a candidate.</p>
        </custom-card>
      </main>
    `
  });

  await runTranslation(page);

  const slot = await page.evaluate(() => {
    const target = document.querySelector("custom-card p[slot='body']");
    return target?.nextElementSibling?.classList.contains("llm-bilingual-translation")
      ? target.nextElementSibling.getAttribute("slot")
      : null;
  });
  assert.strictEqual(slot, "body", "译文节点应继承插入目标的 slot 属性");

  await page.close();
}

async function testRedditTextBodyUsesSafeTranslationAnchor(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 2,
    html: `
      <style>
        article, shreddit-post, shreddit-post-text-body { display: block; }
        .feed-card-text-preview { max-height: 92px; overflow: hidden; }
      </style>
      <article data-post-id="t3_redditlayout">
        <shreddit-post post-type="text" post-title="Praise for Codex goal" post-language="en">
          <a id="post-title-t3_redditlayout" slot="title" href="/r/codex/comments/example">
            Praise for Codex /goal: a 17.5-day run and a workflow that changed my work
          </a>
          <shreddit-post-text-body slot="text-body" post-id="t3_redditlayout">
            <a href="/r/codex/comments/example" class="pointer-events-none" slot="text-body">
              <div data-post-click-location="text-body">
                <div id="t3_redditlayout-post-rtjson-content" class="md feed-card-text-preview" property="schema:articleBody">
                  <p>I wanted to share a Codex appreciation post, because this run made me realize how different work has become.</p>
                  <p>Ten years ago, this project would not just have been hard for me. It basically would not have been realistic.</p>
                  <p>I had a messy historical workflow that was difficult to keep organized without modern coding agents.</p>
                </div>
              </div>
            </a>
          </shreddit-post-text-body>
        </shreddit-post>
      </article>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.strictEqual(result.requestCount, 2);
  assert.match(requested, /17\.5-day run/);
  assert.match(requested, /Codex appreciation post/);
  assert.strictEqual(await page.locator("#t3_redditlayout-post-rtjson-content .llm-bilingual-translation").count(), 0);
  assert.strictEqual(await page.locator("a[slot='text-body'] .llm-bilingual-translation").count(), 0);
  assert.strictEqual(await page.locator("shreddit-post-text-body > .llm-bilingual-translation").count(), 1);
  assert.strictEqual(await page.locator("shreddit-post-text-body > .llm-bilingual-translation").getAttribute("slot"), "text-body");
  const layout = await page.locator("shreddit-post-text-body > .llm-bilingual-translation").evaluate((node) => {
    const style = window.getComputedStyle(node);
    return {
      display: style.display,
      width: node.getBoundingClientRect().width,
      parentWidth: node.parentElement.getBoundingClientRect().width,
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth
    };
  });
  assert.strictEqual(layout.display, "block");
  assert.ok(layout.width <= layout.parentWidth + 1);
  assert.ok(layout.scrollWidth <= layout.clientWidth + 1);
  await page.close();
}

async function testClippedRedditPreviewUsesSingleSafeTranslationUnit(browser) {
  const paragraphs = Array.from({ length: 6 }, (_, index) => `
    <p>
      Preview paragraph ${index + 1} explains a long model comparison with enough English words to exceed the configured
      per-element limit while Reddit keeps most of the post hidden inside its compact feed card.
    </p>
  `).join("");

  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 8,
    maxTextLength: 320,
    bodyStyle: "font:18px Arial;padding:24px",
    html: `
      <style>
        shreddit-post, shreddit-post-text-body { display: block; width: 620px; }
        .feed-card-text-preview { display: flow-root; max-height: 96px; overflow: hidden; }
        .feed-card-text-preview p { display: inline; margin: 0; }
      </style>
      <main>
        <shreddit-post post-type="text" post-language="en">
          <shreddit-post-text-body slot="text-body">
            <a href="/r/codex/comments/clipped" class="pointer-events-none" slot="text-body">
              <div data-post-click-location="text-body">
                <div id="clipped-preview" class="md feed-card-text-preview" property="schema:articleBody">
                  ${paragraphs}
                </div>
              </div>
            </a>
          </shreddit-post-text-body>
        </shreddit-post>
      </main>
    `
  });

  const result = await runTranslation(page);
  const layout = await page.evaluate(() => ({
    insidePreview: document.querySelectorAll("#clipped-preview .llm-bilingual-translation").length,
    insideLink: document.querySelectorAll("a[slot='text-body'] .llm-bilingual-translation").length,
    safeBodyTranslations: document.querySelectorAll("shreddit-post-text-body > .llm-bilingual-translation").length
  }));

  assert.strictEqual(result.requestCount, 1, "A clipped Reddit preview should be one bounded translation unit.");
  assert.ok(result.requestedTexts[0].length <= 320, "The clipped preview request must honor maxTextLength.");
  assert.strictEqual(layout.insidePreview, 0);
  assert.strictEqual(layout.insideLink, 0);
  assert.strictEqual(layout.safeBodyTranslations, 1);

  await page.close();
}

async function testLongRedditTextBodyFallsBackToParagraphs(browser) {
  const paragraphs = Array.from({ length: 12 }, (_, index) => `
    <p id="long-post-paragraph-${index + 1}">
      Paragraph ${index + 1} describes an expensive local language model workstation with many GPUs,
      unusual cooling decisions, power supply changes, and enough English prose to be a useful
      translation candidate on its own without translating the entire Reddit post body at once.
    </p>
  `).join("");

  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 8,
    bodyStyle: "font:18px Arial;padding:24px",
    html: `
      <style>
        shreddit-post, shreddit-post-text-body { display: block; }
        shreddit-post-text-body p { margin: 0 0 12px; }
      </style>
      <main>
        <shreddit-post post-type="text" post-language="en">
          <a slot="title" href="/r/LocalLLaMA/comments/example">GLM5.2 on 5x Pro 6000s and a 5090, an expensive journey</a>
          <shreddit-post-text-body slot="text-body">
            <div property="schema:articleBody">${paragraphs}</div>
          </shreddit-post-text-body>
        </shreddit-post>
      </main>
    `
  });

  const result = await runTranslation(page);
  const layout = await page.evaluate(() => {
    const textBody = document.querySelector("shreddit-post-text-body");
    return {
      textBodyStatus: textBody?.dataset.llmTranslatorStatus || "",
      paragraphStatuses: Array.from(textBody.querySelectorAll("p"))
        .map((paragraph) => paragraph.dataset.llmTranslatorStatus || ""),
      translationCountInsideTextBody: textBody.querySelectorAll(".llm-bilingual-translation.is-done").length
    };
  });

  assert.strictEqual(layout.textBodyStatus, "", "Oversized Reddit post body should not be translated as one block.");
  assert.ok(layout.paragraphStatuses.filter((status) => status === "done").length >= 2);
  assert.ok(layout.translationCountInsideTextBody >= 2);
  assert.ok(result.requestedTexts.every((text) => text.length < 1600));
  assert.ok(result.requestedTexts.some((text) => /Paragraph 1 describes/.test(text)));

  await page.close();
}

async function testLongRedditThreadDoesNotFullWalkComments(browser) {
  const comments = Array.from({ length: 1200 }, (_, index) => `
    <shreddit-comment depth="0" thingid="t1_${index + 1}">
      <div slot="comment" class="md">
        <p>Comment ${index + 1} explains how the Codex plan behaved during a long coding session with many files and repeated updates.</p>
        <p>The author describes waiting for results, reviewing code changes, and comparing performance across several days of usage.</p>
      </div>
    </shreddit-comment>
  `).join("");

  const page = await createHarnessPage(browser, {
    batchSize: 100,
    countLayoutReads: true,
    countTreeWalker: true,
    html: `
      <style>
        shreddit-post, shreddit-post-text-body, shreddit-comment { display: block; }
        shreddit-comment { padding: 12px 0; border-bottom: 1px solid #ddd; }
      </style>
      <main>
        <shreddit-post post-type="text" post-language="en">
          <a slot="title" href="/r/codex/comments/example">This is what a long Codex plan looked like after many days of usage</a>
          <shreddit-post-text-body slot="text-body">
            <div property="schema:articleBody">
              <p>The original post includes a detailed report about long-running Codex usage, costs, and observed delays while translating dense pages.</p>
            </div>
          </shreddit-post-text-body>
        </shreddit-post>
        <section id="comments">${comments}</section>
      </main>
    `
  });

  const result = await page.evaluate(async () => {
    const response = await window.__sendContentMessage({ action: "scan_current_area" });
    await new Promise((resolve) => setTimeout(resolve, 250));
    return {
      count: response.count,
      feedbackCount: document.querySelectorAll(".llm-bilingual-translation.is-loading, .llm-bilingual-translation.is-streaming, .llm-bilingual-translation.is-done").length,
      rectCalls: window.__rectCalls,
      treeWalkerNextCalls: window.__treeWalkerNextCalls
    };
  });

  assert.ok(result.count > 0);
  assert.ok(result.feedbackCount > 0);
  assert.ok(result.rectCalls < 900, "Viewport scans should not measure every Reddit comment paragraph.");
  assert.ok(result.treeWalkerNextCalls < 120, "Viewport scans should not walk every Reddit comment text node.");

  await page.close();
}

async function testTranslatedViewportScrollScanDoesNotFullWalk(browser) {
  const comments = Array.from({ length: 800 }, (_, index) => `
    <shreddit-comment depth="0" thingid="t1_${index + 1}">
      <div slot="comment" class="md">
        <p>Comment ${index + 1} explains how the Codex plan behaved during a long coding session with many files.</p>
      </div>
    </shreddit-comment>
  `).join("");

  const page = await createHarnessPage(browser, {
    batchSize: 100,
    countLayoutReads: true,
    countTreeWalker: true,
    html: `
      <style>
        shreddit-post, shreddit-post-text-body, shreddit-comment { display: block; }
        shreddit-comment { padding: 12px 0; border-bottom: 1px solid #ddd; }
      </style>
      <main>
        <shreddit-post post-type="text" post-language="en">
          <a slot="title" href="/r/codex/comments/example">This is what a long Codex plan looked like after many days of usage</a>
          <shreddit-post-text-body slot="text-body">
            <div property="schema:articleBody">
              <p>The original post includes a detailed report about long-running Codex usage and observed delays.</p>
            </div>
          </shreddit-post-text-body>
        </shreddit-post>
        <section id="comments">${comments}</section>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(1500);

  const result = await page.evaluate(async () => {
    window.__treeWalkerNextCalls = 0;
    window.__rectCalls = 0;
    window.scrollBy(0, 40);
    await new Promise((resolve) => setTimeout(resolve, 700));
    return {
      treeWalkerNextCalls: window.__treeWalkerNextCalls,
      rectCalls: window.__rectCalls
    };
  });

  assert.strictEqual(
    result.treeWalkerNextCalls,
    0,
    `已翻译视口的滚动扫描不允许回退到全页 TreeWalker，实际 ${result.treeWalkerNextCalls} 次`
  );
  assert.ok(result.rectCalls < 400, `滚动扫描布局读取应有界，实际 ${result.rectCalls} 次`);

  await page.close();
}

async function testProcessedSampledBlockDoesNotBlockViewportFallback(browser) {
  const page = await createHarnessPage(browser, {
    deferIntersectionObserver: true,
    maxElementsPerScan: 1,
    bodyStyle: "font:20px Arial;margin:0",
    html: `
      <main style="position:relative;width:1000px;height:1500px">
        <p id="sampled-done" style="box-sizing:border-box;width:640px;min-height:1300px;margin:0 auto;padding-top:24px">
          This wide paragraph is translated first and still covers the viewport sample points after a small scroll.
        </p>
        <p id="missed-current" style="position:absolute;left:12px;top:850px;width:150px;margin:0">
          This narrow visible paragraph sits away from the sample columns and still needs translation after scrolling.
        </p>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForFunction(() => document.querySelector("#sampled-done[data-llm-translator-status='done']"));

  await page.evaluate(() => window.scrollTo(0, 220));
  await page.waitForTimeout(700);

  const result = await page.evaluate(() => ({
    sampledStatus: document.getElementById("sampled-done")?.dataset.llmTranslatorStatus || "",
    missedStatus: document.getElementById("missed-current")?.dataset.llmTranslatorStatus || "",
    requestedTexts: window.__mockItems
  }));

  assert.strictEqual(result.sampledStatus, "done");
  assert.strictEqual(
    result.missedStatus,
    "done",
    "A processed sampled block should not prevent selector fallback from finding an unsampled visible paragraph."
  );
  assert.ok(result.requestedTexts.some((text) => /narrow visible paragraph/.test(text)));

  await page.close();
}

async function testScanExtractsEachCandidateTextOnce(browser) {
  const paragraphs = Array.from({ length: 24 }, (_, index) => `
    <p>
      <span>Paragraph ${index + 1}</span>
      <span>contains enough English words</span>
      <span>to qualify as a translation candidate</span>
      <span>for the scan and batching pipeline.</span>
    </p>
  `).join("");

  const page = await createHarnessPage(browser, {
    countStyleReads: true,
    maxElementsPerScan: 24,
    html: `<main><article>${paragraphs}</article></main>`
  });

  const styleCalls = await page.evaluate(async () => {
    await window.__sendContentMessage({ action: "scan_current_area" });
    return window.__styleCalls;
  });
  assert.ok(styleCalls < 2200, `一次扫描的样式读取应有界（文本提取去重后），实际 ${styleCalls} 次`);

  await page.close();
}

async function testGitHubRepositoryFileListDoesNotStealTranslationBudget(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 4,
    html: `
      <main>
        <section>
          <table aria-labelledby="folders-and-files">
            <thead>
              <tr>
                <th>Name</th>
                <th>Last commit message</th>
                <th>Last commit date</th>
              </tr>
            </thead>
            <tbody>
              <tr data-testid="latest-commit">
                <td>zkwi</td>
                <td><span data-testid="latest-commit-html">Fix popup thinking summary placeholder</span></td>
                <td><relative-time datetime="2026-06-30T00:00:00Z">3 minutes ago</relative-time></td>
              </tr>
              <tr class="react-directory-row" id="folder-row-0">
                <td>_locales</td>
                <td>Fix popup thinking summary placeholder</td>
                <td>3 minutes ago</td>
              </tr>
              <tr class="react-directory-row" id="folder-row-1">
                <td>docs</td>
                <td>Improve translation UX and release readiness</td>
                <td>50 minutes ago</td>
              </tr>
            </tbody>
          </table>
        </section>
        <article id="readme">
          <h2>DualRead AI</h2>
          <p>DualRead AI is an open-source Chrome extension for bilingual webpage translation with viewport-first scanning, right-click translation, and OpenAI-compatible providers.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /open-source Chrome extension/);
  assert.doesNotMatch(requested, /Fix popup thinking summary placeholder/);
  assert.doesNotMatch(requested, /Improve translation UX/);
  assert.strictEqual(await page.locator("table[aria-labelledby='folders-and-files'] .llm-bilingual-translation").count(), 0);
  assert.strictEqual(await page.locator("#readme .llm-bilingual-translation").count(), 1);
  await page.close();
}

async function testGitHubFlexRepositoryRowsDoNotReceiveTranslations(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 5,
    html: `
      <main>
        <section aria-label="Repository files">
          <div class="Box-row d-flex flex-items-center" role="row">
            <div role="gridcell"><a href="/tree/main/docs">docs</a></div>
            <div role="gridcell"><a href="/commit/1"><span>Improve translation UX and release readiness</span></a></div>
            <div role="gridcell"><relative-time datetime="2026-06-30T01:00:00Z">50 minutes ago</relative-time></div>
          </div>
          <div class="Box-row d-flex flex-items-center" role="row">
            <div role="gridcell"><a href="/tree/main/scripts">scripts</a></div>
            <div role="gridcell"><a href="/commit/2"><span>Fix popup thinking summary placeholder</span></a></div>
            <div role="gridcell"><relative-time datetime="2026-06-30T01:10:00Z">3 minutes ago</relative-time></div>
          </div>
        </section>
        <article id="readme">
          <p>DualRead AI is an open-source Chrome extension for bilingual webpage translation with viewport-first scanning, right-click translation, and OpenAI-compatible providers.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /open-source Chrome extension/);
  assert.doesNotMatch(requested, /Improve translation UX/);
  assert.doesNotMatch(requested, /Fix popup thinking summary placeholder/);
  assert.strictEqual(await page.locator("[aria-label='Repository files'] .llm-bilingual-translation").count(), 0);
  assert.strictEqual(await page.locator("#readme .llm-bilingual-translation").count(), 1);
  await page.close();
}

async function testDenseTableRowsDoNotReceiveBlockTranslations(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 4,
    html: `
      <main>
        <table id="dense-file-table">
          <tbody>
            <tr>
              <td><a href="/commit/1">Fix popup thinking summary placeholder</a></td>
              <td><relative-time datetime="2026-06-30T00:00:00Z">3 minutes ago</relative-time></td>
            </tr>
            <tr>
              <td><a href="/commit/2">Improve translation UX and release readiness</a></td>
              <td><relative-time datetime="2026-06-30T01:00:00Z">50 minutes ago</relative-time></td>
            </tr>
          </tbody>
        </table>
        <article id="readme">
          <p>DualRead AI is an open-source Chrome extension for bilingual webpage translation with viewport-first scanning, right-click translation, and OpenAI-compatible providers.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /open-source Chrome extension/);
  assert.doesNotMatch(requested, /Fix popup thinking summary placeholder/);
  assert.doesNotMatch(requested, /Improve translation UX/);
  assert.strictEqual(await page.locator("#dense-file-table .llm-bilingual-translation").count(), 0);
  assert.strictEqual(await page.locator("#readme .llm-bilingual-translation").count(), 1);
  await page.close();
}

async function testHackerNewsStoryTitlesReceiveTranslations(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 4,
    html: `
      <center>
        <table id="hnmain">
          <tbody>
            <tr class="athing" id="story-1">
              <td class="title" align="right"><span class="rank">1.</span></td>
              <td class="votelinks"></td>
              <td class="title">
                <span class="titleline">
                  <a href="https://example.com/open-source-low-tech">Open Source Low Tech</a>
                  <span class="sitebit comhead"> (example.com)</span>
                </span>
              </td>
            </tr>
            <tr>
              <td colspan="2"></td>
              <td class="subtext">143 points by grep_it 4 hours ago | hide | 29 comments</td>
            </tr>
            <tr class="athing" id="story-2">
              <td class="title" align="right"><span class="rank">2.</span></td>
              <td class="votelinks"></td>
              <td class="title">
                <span class="titleline">
                  <a href="https://example.com/qwen">Qwen 3.6 27B is the sweet spot for local development</a>
                  <span class="sitebit comhead"> (example.com)</span>
                </span>
              </td>
            </tr>
            <tr>
              <td colspan="2"></td>
              <td class="subtext">85 points by localdev 2 hours ago | hide | 14 comments</td>
            </tr>
          </tbody>
        </table>
      </center>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /Open Source Low Tech/);
  assert.match(requested, /Qwen 3\.6 27B is the sweet spot/);
  assert.doesNotMatch(requested, /143 points by/);
  assert.strictEqual(await page.locator("#hnmain .subtext .llm-bilingual-translation").count(), 0);
  assert.strictEqual(await page.locator("#hnmain td.title > .titleline + .llm-bilingual-translation").count(), 2);
  await page.close();
}

async function testShortUtilityLinkWithPunctuationDoesNotStealBudget(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <section class="container_ribbon">
        <ul>
          <li class="card">
            <a href="/topic"><span class="container__headline-text">E. Jean Carroll</span></a>
          </li>
        </ul>
      </section>
      <main>
        <article>
          <p>Primary article paragraph about diplomatic talks and regional security updates.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /Primary article paragraph/);
  assert.doesNotMatch(requested, /E\. Jean Carroll/);
  await page.close();
}

async function testMediaWikiSidebarDoesNotStealArticleBudget(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 4,
    html: `
      <main>
        <nav class="vector-appearance-landmark">
          <div id="vector-appearance-pinned-container" class="vector-pinned-container">
            <div id="vector-appearance" class="vector-appearance vector-pinnable-element">
              <div class="vector-pinnable-header vector-appearance-pinnable-header vector-pinnable-header-pinned">
                <h2>Appearance</h2>
              </div>
              <fieldset>
                <legend>Text</legend>
                <label>Small</label>
                <label>Standard</label>
                <label>Large</label>
              </fieldset>
            </div>
          </div>
        </nav>
        <article>
          <div class="mw-parser-output">
            <table class="sidebar sidebar-collapse nomobile nowraplinks hlist">
              <tbody>
                <tr>
                  <td class="sidebar-content">
                    <div class="sidebar-list mw-collapsible mw-collapsed">
                      <div class="sidebar-list-content">
                        <ul>
                          <li><a href="/wiki/Taylor_Swift_deepfake_pornography_controversy">Taylor Swift deepfake pornography controversy</a></li>
                          <li><a href="/wiki/Google_Gemini_image_generation_controversy">Google Gemini image generation controversy</a></li>
                        </ul>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            <h1>Artificial intelligence</h1>
            <p>Artificial intelligence is the capability of computational systems to perform tasks typically associated with human intelligence, such as learning, reasoning, problem-solving, perception, and decision-making.</p>
            <p>High-profile applications of AI include advanced web search engines, chatbots, virtual assistants, autonomous vehicles, and analysis in strategy games.</p>
          </div>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /Artificial intelligence is the capability/);
  assert.match(requested, /High-profile applications of AI/);
  assert.doesNotMatch(requested, /Taylor Swift deepfake/);
  assert.doesNotMatch(requested, /Google Gemini image generation/);
  assert.doesNotMatch(requested, /Appearance/);
  assert.strictEqual(await page.locator("table.sidebar .llm-bilingual-translation").count(), 0);
  assert.strictEqual(await page.locator("#vector-appearance .llm-bilingual-translation").count(), 0);
  await page.close();
}

async function testNonLatinSourceLanguagesTranslate(browser) {
  const japanesePage = await createHarnessPage(browser, {
    sourceLanguage: "Japanese",
    targetLanguage: "简体中文",
    html: `
      <main>
        <p>これは新しいモデルの評価についての詳しい説明です。多くの読者が背景を理解できるように整理しています。</p>
      </main>
    `
  });
  const japaneseResult = await runTranslation(japanesePage);
  assert.strictEqual(japaneseResult.requestCount, 1);
  assert.match(japaneseResult.requestedTexts[0], /新しいモデル/);
  await japanesePage.close();

  const chinesePage = await createHarnessPage(browser, {
    sourceLanguage: "简体中文",
    targetLanguage: "English",
    html: `
      <main>
        <p>这是关于网页翻译体验的一段中文说明，用户切换为中译英时应该能够正常触发翻译。</p>
      </main>
    `
  });
  const chineseResult = await runTranslation(chinesePage);
  assert.strictEqual(chineseResult.requestCount, 1);
  assert.match(chineseResult.requestedTexts[0], /中译英/);
  await chinesePage.close();

  const englishDefaultPage = await createHarnessPage(browser, {
    html: `
      <main>
        <p>これは日本語の文章です。既定の英語ソース設定では翻訳候補に入れないでください。</p>
      </main>
    `
  });
  const englishDefaultResult = await runTranslation(englishDefaultPage);
  assert.strictEqual(englishDefaultResult.requestCount, 0);
  await englishDefaultPage.close();
}

async function testPageLanguageModeSkipsTargetLanguageTweets(browser) {
  // 复现 X 混排时间线：目标语言 zh，页面 lang=en，中文推文里夹杂 GPT/work 等拉丁词。
  const page = await createHarnessPage(browser, {
    htmlLang: "en",
    html: `
      <main>
        <article>
          <div data-testid="tweetText">how much reverse engineering are we talking about in this long system design thread</div>
        </article>
        <article>
          <div data-testid="tweetText">卡神，这个网页版的 GPT 来的是 work 模式还是 chat 模式？如果是 work 模式的话是不是跟 codex 共用一个额度池了啊？</div>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);

  assert.strictEqual(
    result.requestCount,
    1,
    `only the English tweet should be translated, requested: ${JSON.stringify(result.requestedTexts)}`
  );
  assert.match(result.requestedTexts[0], /reverse engineering/);

  const chineseTweetHasTranslation = await page.evaluate(() => {
    const articles = document.querySelectorAll("article");
    return !!articles[1].querySelector(".llm-bilingual-translation")
      || !!articles[1].nextElementSibling?.classList?.contains("llm-bilingual-translation");
  });
  assert.strictEqual(chineseTweetHasTranslation, false, "Chinese tweet must not receive a translation node");
  await page.close();
}

async function testTranslationNodeStaysStableWhenClipStateChangesMidStream(browser) {
  // 复现 X 流式翻译期间布局变化：loading 时未裁剪，done 前祖先变为 overflow 裁剪，
  // 插入锚点从元素自身漂移到裁剪祖先，旧实现会插入第二个译文节点。
  const page = await createHarnessPage(browser, {
    translateDelayMs: 400,
    html: `
      <main>
        <article>
          <div id="clip-wrap">
            <div data-testid="tweetText">The quoted status keeps its translation attached to the same anchor even when layout clipping changes during streaming.</div>
          </div>
        </article>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    const wrap = document.getElementById("clip-wrap");
    wrap.style.maxHeight = "24px";
    wrap.style.overflow = "hidden";
  });
  await page.waitForTimeout(900);

  const summary = await page.evaluate(() => ({
    total: document.querySelectorAll(".llm-bilingual-translation").length,
    done: document.querySelectorAll(".llm-bilingual-translation.is-done").length
  }));
  assert.strictEqual(summary.total, 1, `expected a single translation node, got ${summary.total}`);
  assert.strictEqual(summary.done, 1, "the single node should reach done state");
  await page.close();
}

async function testReRenderedTweetDoesNotDuplicateTranslation(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <article id="tweet-article">
          <div data-testid="tweetText">how much reverse engineering are we talking about in this system design thread</div>
        </article>
      </main>
    `
  });

  const first = await runTranslation(page);
  assert.strictEqual(first.requestCount, 1);

  // 模拟 X/React 重渲染：正文元素被替换（丢失 data-llm-translator-* 标记）且位置变化，
  // 译文节点存活在原位但不再紧邻新元素。
  await page.evaluate(() => {
    const article = document.getElementById("tweet-article");
    const old = article.querySelector("[data-testid=\"tweetText\"]");
    const fresh = document.createElement("div");
    fresh.setAttribute("data-testid", "tweetText");
    fresh.textContent = old.textContent;
    article.appendChild(fresh);
    old.remove();
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(1200);

  const summary = await page.evaluate(() => ({
    requestCount: window.__mockItems.length,
    nodes: document.getElementById("tweet-article").querySelectorAll(".llm-bilingual-translation").length
  }));
  assert.strictEqual(summary.nodes, 1, `expected 1 translation node after re-render, got ${summary.nodes}`);
  assert.strictEqual(summary.requestCount, 1, "re-rendered identical tweet must not trigger a second request");
  await page.close();
}

async function testReRenderedTweetDuringLoadingUsesOneRequest(browser) {
  const page = await createHarnessPage(browser, {
    translateDelayMs: 700,
    html: `
      <main>
        <article id="tweet-article">
          <a href="/example/status/101">Permalink</a>
          <div data-testid="tweetText">A loading translation must survive a React source-node replacement without starting another request.</div>
        </article>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(10);
  await replaceTweetSource(page);
  await page.waitForTimeout(1100);

  const summary = await getTweetTranslationSummary(page);
  assert.strictEqual(summary.logicalRequestCount, 1, `loading re-render should keep one request, got ${summary.logicalRequestCount}`);
  assert.strictEqual(summary.logicalNodeCount, 1, `loading re-render should keep one node, got ${summary.logicalNodeCount}`);
  assert.strictEqual(summary.logicalDoneCount, 1);
  await page.close();
}

async function testReRenderedTweetDuringStreamingUsesOneNode(browser) {
  const page = await createHarnessPage(browser, {
    translateDelayMs: 700,
    html: `
      <main>
        <article id="tweet-article">
          <a href="/example/status/102">Permalink</a>
          <div data-testid="tweetText">A streaming translation must keep its logical record when the visible source element is replaced.</div>
        </article>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(120);
  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-streaming").count(), 1);
  await replaceTweetSource(page);
  await page.waitForTimeout(1100);

  const summary = await getTweetTranslationSummary(page);
  assert.strictEqual(summary.logicalRequestCount, 1, `streaming re-render should keep one request, got ${summary.logicalRequestCount}`);
  assert.strictEqual(summary.logicalNodeCount, 1, `streaming re-render should keep one node, got ${summary.logicalNodeCount}`);
  assert.strictEqual(summary.logicalDoneCount, 1);
  await page.close();
}

async function testRepeatedTweetReplacementKeepsOneActiveTranslation(browser) {
  const page = await createHarnessPage(browser, {
    translateDelayMs: 1200,
    html: `
      <main>
        <article id="tweet-article">
          <a href="/example/status/103">Permalink</a>
          <div data-testid="tweetText">Ten rapid source replacements must still map to one active translation request and one visible translation node.</div>
        </article>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  for (let index = 0; index < 10; index += 1) {
    await page.waitForTimeout(45);
    await replaceTweetSource(page);
  }
  await page.waitForTimeout(1400);

  const summary = await getTweetTranslationSummary(page);
  assert.strictEqual(summary.logicalRequestCount, 1, `ten re-renders should keep one request, got ${summary.logicalRequestCount}`);
  assert.strictEqual(summary.logicalNodeCount, 1, `ten re-renders should keep one node, got ${summary.logicalNodeCount}`);
  assert.strictEqual(summary.logicalDoneCount, 1);
  await page.close();
}

async function replaceTweetSource(page) {
  await page.evaluate(() => {
    const oldSource = document.querySelector("#tweet-article [data-testid=\"tweetText\"]");
    const freshSource = document.createElement("div");
    freshSource.dataset.testid = "tweetText";
    freshSource.textContent = oldSource.textContent;
    oldSource.insertAdjacentElement("afterend", freshSource);
    oldSource.remove();
  });
}

async function getTweetTranslationSummary(page) {
  return page.evaluate(() => {
    const sourceText = document.querySelector("#tweet-article [data-testid=\"tweetText\"]")?.textContent.trim() || "";
    const sourceHash = window.LLMTranslatorShared.simpleHash(sourceText);
    const logicalNodes = Array.from(document.querySelectorAll("#tweet-article .llm-bilingual-translation"))
      .filter((node) => node.dataset.llmSourceHash === sourceHash);
    return {
      requestCount: window.__mockItems.length,
      logicalRequestCount: window.__mockItems.filter((text) => String(text).trim() === sourceText).length,
      nodeCount: document.querySelectorAll("#tweet-article .llm-bilingual-translation").length,
      logicalNodeCount: logicalNodes.length,
      doneCount: document.querySelectorAll("#tweet-article .llm-bilingual-translation.is-done").length,
      logicalDoneCount: logicalNodes.filter((node) => node.classList.contains("is-done")).length
    };
  });
}

async function testCompletedTranslationRebindsAfterSourceReplacement(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <article id="tweet-article">
          <a href="/example/status/201">Permalink</a>
          <div data-testid="tweetText">A completed translation should move behind the replacement source element after a React update.</div>
          <div id="tweet-controls">Reply · Repost · Like</div>
        </article>
      </main>
    `
  });
  await runTranslation(page);
  await page.evaluate(() => {
    const oldSource = document.querySelector("[data-testid=\"tweetText\"]");
    const freshSource = document.createElement("div");
    freshSource.dataset.testid = "tweetText";
    freshSource.textContent = oldSource.textContent;
    oldSource.remove();
    document.getElementById("tweet-controls").before(freshSource);
  });
  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(700);

  const order = await page.evaluate(() => {
    const source = document.querySelector("[data-testid=\"tweetText\"]");
    return {
      nextIsTranslation: source.nextElementSibling?.classList.contains("llm-bilingual-translation"),
      logicalRequestCount: window.__mockItems.filter((text) => String(text).trim() === source.textContent.trim()).length
    };
  });
  assert.strictEqual(order.nextIsTranslation, true, "translation should be rebound directly after the new source");
  assert.strictEqual(order.logicalRequestCount, 1);
  await page.close();
}

async function testTranslationRebindKeepsControlsAfterTranslation(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <article id="tweet-article">
          <a href="/example/status/202">Permalink</a>
          <div data-testid="tweetText">Rebinding must preserve the source, translation, and controls reading order inside the content unit.</div>
          <div id="tweet-controls">Reply · Repost · Like</div>
        </article>
      </main>
    `
  });
  await runTranslation(page);
  await page.evaluate(() => {
    const article = document.getElementById("tweet-article");
    const oldSource = article.querySelector("[data-testid=\"tweetText\"]");
    const freshSource = document.createElement("div");
    freshSource.dataset.testid = "tweetText";
    freshSource.textContent = oldSource.textContent;
    article.appendChild(freshSource);
    oldSource.remove();
  });
  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(700);

  const sequence = await page.evaluate(() => {
    const source = document.querySelector("[data-testid=\"tweetText\"]");
    const sourceHash = window.LLMTranslatorShared.simpleHash(source.textContent.trim());
    return Array.from(document.getElementById("tweet-article").children)
      .filter((element) => element === source
        || element.id === "tweet-controls"
        || element.dataset.llmSourceHash === sourceHash)
      .map((element) => {
        if (element === source) return "source";
        if (element.classList.contains("llm-bilingual-translation")) return "translation";
        return element.id;
      });
  });
  assert.deepStrictEqual(sequence, ["source", "translation", "tweet-controls"]);
  await page.close();
}

async function testArticleReplacementWithSamePermalinkReusesTranslation(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <article id="tweet-article">
          <a href="/example/status/203">Permalink</a>
          <div data-testid="tweetText">Replacing the complete article should reuse its logical translation when the permalink remains stable.</div>
          <div class="controls">Reply · Repost · Like</div>
        </article>
      </main>
    `
  });
  await runTranslation(page);
  await page.evaluate(() => {
    document.getElementById("tweet-article").outerHTML = `
      <article id="tweet-article">
        <a href="/example/status/203">Permalink</a>
        <div data-testid="tweetText">Replacing the complete article should reuse its logical translation when the permalink remains stable.</div>
        <div class="controls">Reply · Repost · Like</div>
      </article>
    `;
  });
  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(700);

  const summary = await getTweetTranslationSummary(page);
  assert.strictEqual(summary.logicalRequestCount, 1, "same permalink should reuse the completed translation request");
  assert.strictEqual(summary.logicalNodeCount, 1, "same permalink should reattach the existing translation node");
  assert.strictEqual(summary.logicalDoneCount, 1);
  await page.close();
}

async function testSameSectionDuplicateTextTranslatesEachCard(browser) {
  const repeatedText = "Read more stories from this publication and follow the authors you enjoy.";
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <section id="recommendations">
          <div class="recommendation-card"><p>${repeatedText}</p></div>
          <div class="recommendation-card"><p>${repeatedText}</p></div>
        </section>
      </main>
    `
  });
  await runTranslation(page);

  const summary = await page.evaluate((text) => ({
    logicalRequests: window.__mockItems.filter((item) => String(item).trim() === text).length,
    cardTranslationCounts: Array.from(document.querySelectorAll(".recommendation-card"))
      .map((card) => card.querySelectorAll(".llm-bilingual-translation.is-done").length)
  }), repeatedText);
  assert.strictEqual(summary.logicalRequests, 2, "identical text in two cards should create two logical requests");
  assert.deepStrictEqual(summary.cardTranslationCounts, [1, 1]);
  await page.close();
}

async function testSameCardSourceReplacementReusesTranslation(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main><section><div id="stable-card" class="recommendation-card">
        <p id="card-source">The same card can replace its paragraph element without changing the logical content identity.</p>
      </div></section></main>
    `
  });
  await runTranslation(page);
  await page.evaluate(() => {
    const oldSource = document.getElementById("card-source");
    const freshSource = document.createElement("p");
    freshSource.id = "card-source";
    freshSource.textContent = oldSource.textContent;
    oldSource.replaceWith(freshSource);
  });
  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(700);

  const summary = await page.evaluate(() => ({
    requests: window.__mockItems.filter((item) => String(item).includes("same card can replace")).length,
    nodes: document.querySelectorAll("#stable-card .llm-bilingual-translation.is-done").length
  }));
  assert.strictEqual(summary.requests, 1);
  assert.strictEqual(summary.nodes, 1);
  await page.close();
}

async function testDifferentPermalinksWithSameTextUseSeparateRecords(browser) {
  const repeatedText = "Two independent posts may legitimately contain the same quoted sentence and both require translation.";
  const page = await createHarnessPage(browser, {
    html: `
      <main><section>
        <div class="post-card"><a href="/example/status/301">First</a><p>${repeatedText}</p></div>
        <div class="post-card"><a href="/example/status/302">Second</a><p>${repeatedText}</p></div>
      </section></main>
    `
  });
  await runTranslation(page);

  const summary = await page.evaluate((text) => ({
    requests: window.__mockItems.filter((item) => String(item).trim() === text).length,
    nodes: Array.from(document.querySelectorAll(".post-card"))
      .map((card) => card.querySelectorAll(".llm-bilingual-translation.is-done").length)
  }), repeatedText);
  assert.strictEqual(summary.requests, 2);
  assert.deepStrictEqual(summary.nodes, [1, 1]);
  await page.close();
}

async function testCharacterDataUpdateRetranslatesSource(browser) {
  const page = await createHarnessPage(browser, {
    html: `<main><article><p id="dynamic-source">The original paragraph describes the first version of a rapidly changing live update.</p></article></main>`
  });
  await runTranslation(page);
  await page.evaluate(() => {
    document.getElementById("dynamic-source").firstChild.textContent = "The updated paragraph describes the second version and must receive a fresh translation.";
  });
  await page.waitForTimeout(1200);

  const summary = await page.evaluate(() => ({
    requests: window.__mockItems,
    nodes: document.querySelectorAll(".llm-bilingual-translation.is-done").length,
    translation: document.querySelector(".llm-bilingual-translation.is-done")?.textContent || ""
  }));
  assert.strictEqual(summary.requests.length, 2);
  assert.match(summary.requests[1], /updated paragraph/);
  assert.strictEqual(summary.nodes, 1);
  assert.match(summary.translation, /updated paragraph/);
  await page.close();
}

async function testReplacingChildTextNodeRetranslatesSource(browser) {
  const page = await createHarnessPage(browser, {
    html: `<main><article><p id="dynamic-source">Replacing a child text node should invalidate the completed translation for this paragraph.</p></article></main>`
  });
  await runTranslation(page);
  await page.evaluate(() => {
    const source = document.getElementById("dynamic-source");
    source.replaceChild(
      document.createTextNode("A replacement child text node must be observed and translated as the new paragraph."),
      source.firstChild
    );
  });
  await page.waitForTimeout(1200);

  const summary = await page.evaluate(() => ({
    requests: window.__mockItems,
    nodes: document.querySelectorAll(".llm-bilingual-translation.is-done").length
  }));
  assert.strictEqual(summary.requests.length, 2);
  assert.match(summary.requests[1], /replacement child text node/);
  assert.strictEqual(summary.nodes, 1);
  await page.close();
}

async function testStreamingResponseCannotWriteAfterSourceChanges(browser) {
  const page = await createHarnessPage(browser, {
    translateDelayMs: 900,
    html: `<main><article><p id="dynamic-source">The old live update begins streaming before the publisher corrects the source paragraph.</p></article></main>`
  });
  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    document.getElementById("dynamic-source").textContent = "The corrected live update replaces the old source while its response is still streaming.";
  });
  await page.waitForTimeout(1700);

  const summary = await page.evaluate(() => ({
    requests: window.__mockItems,
    active: window.__inflightStreamRequests,
    nodes: Array.from(document.querySelectorAll(".llm-bilingual-translation.is-done")).map((node) => node.textContent)
  }));
  assert.strictEqual(summary.requests.length, 2);
  assert.match(summary.requests[1], /corrected live update/);
  assert.strictEqual(summary.active, 0);
  assert.strictEqual(summary.nodes.length, 1);
  assert.match(summary.nodes[0], /corrected live update/);
  assert.doesNotMatch(summary.nodes[0], /old live update/);
  await page.close();
}

async function testSourceUpdateReleasesAndReusesPageBudget(browser) {
  const page = await createHarnessPage(browser, {
    maxRequestsPerPage: 1,
    html: `<main><article><p id="dynamic-source">The first budgeted paragraph is translated before its source text changes in place.</p></article></main>`
  });
  await runTranslation(page);
  await page.evaluate(() => {
    document.getElementById("dynamic-source").textContent = "The second budgeted paragraph should translate after the previous record releases its reservation.";
  });
  await page.waitForTimeout(1200);

  const summary = await page.evaluate(() => ({
    requests: window.__mockItems.length,
    nodes: document.querySelectorAll(".llm-bilingual-translation.is-done").length,
    reservedRequests: window.__llmBilingualTranslator.budget.requests,
    translated: window.__llmBilingualTranslator.stats.translated
  }));
  assert.strictEqual(summary.requests, 2);
  assert.strictEqual(summary.nodes, 1);
  assert.strictEqual(summary.reservedRequests, 1);
  assert.strictEqual(summary.translated, 1);
  await page.close();
}

async function testLongTableCellsKeepTranslationsInsideCells(browser) {
  const longHeader = "A long semantic table header can contain explanatory prose that readers need translated without adding an invalid child to the table row, body, or table element, so the extension must keep the bilingual node inside this header cell throughout rendering.";
  const longCell = "A long table cell can contain a detailed explanation with history, terminology, practical examples, and enough prose to remain a useful translation candidate while still preserving the original table structure and column count.";
  const page = await createHarnessPage(browser, {
    html: `<main><table><tbody><tr><th id="long-header">${longHeader}</th><td id="long-cell">${longCell}</td></tr></tbody></table></main>`
  });
  await runTranslation(page);

  const summary = await page.evaluate(() => ({
    headerParent: document.querySelector("#long-header .llm-bilingual-translation")?.parentElement.id || "",
    cellParent: document.querySelector("#long-cell .llm-bilingual-translation")?.parentElement.id || "",
    invalidParents: Array.from(document.querySelectorAll(".llm-bilingual-translation"))
      .filter((node) => ["TR", "TBODY", "THEAD", "TFOOT", "TABLE"].includes(node.parentElement?.tagName)).length
  }));
  assert.strictEqual(summary.headerParent, "long-header");
  assert.strictEqual(summary.cellParent, "long-cell");
  assert.strictEqual(summary.invalidParents, 0);
  await page.close();
}

async function testTableTranslationPreservesColumnStructure(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main><table id="content-table" style="width:900px;table-layout:fixed"><tbody><tr id="content-row">
        <th style="width:240px">Definition</th>
        <td id="content-cell">This deliberately long table-cell description contains more than one hundred and eighty characters, including background, terminology, examples, and practical guidance, so it remains eligible for translation without becoming a new column in the surrounding row.</td>
      </tr></tbody></table></main>
    `
  });
  const before = await page.evaluate(() => ({
    cells: document.getElementById("content-row").cells.length,
    widths: Array.from(document.getElementById("content-row").cells).map((cell) => cell.getBoundingClientRect().width)
  }));
  await runTranslation(page);
  const after = await page.evaluate(() => ({
    cells: document.getElementById("content-row").cells.length,
    widths: Array.from(document.getElementById("content-row").cells).map((cell) => cell.getBoundingClientRect().width),
    translationInsideCell: !!document.querySelector("#content-cell > .llm-bilingual-translation")
  }));

  assert.strictEqual(after.cells, before.cells);
  assert.deepStrictEqual(after.widths.map(Math.round), before.widths.map(Math.round));
  assert.strictEqual(after.translationInsideCell, true);
  await page.close();
}

async function testListTranslationKeepsMarkerCheckboxAndPrimaryLinkStable(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main><ul><li id="task-item">
        <input id="task-checkbox" type="checkbox">
        <a id="task-link" href="/tasks/401">Review the pull request carefully and verify every visible behavior with an automated regression test.</a>
        <button id="task-menu">More</button>
      </li></ul></main>
    `
  });
  const before = await page.evaluate(() => {
    const checkbox = document.getElementById("task-checkbox").getBoundingClientRect();
    const link = document.getElementById("task-link").getBoundingClientRect();
    return {
      checkbox: { x: checkbox.x, y: checkbox.y },
      link: { x: link.x, y: link.y },
      listStyleType: getComputedStyle(document.getElementById("task-item")).listStyleType
    };
  });
  await runTranslation(page);
  const after = await page.evaluate(() => {
    const item = document.getElementById("task-item");
    const checkbox = document.getElementById("task-checkbox").getBoundingClientRect();
    const link = document.getElementById("task-link").getBoundingClientRect();
    const translation = item.querySelector(":scope > .llm-bilingual-translation");
    return {
      checkbox: { x: checkbox.x, y: checkbox.y },
      link: { x: link.x, y: link.y },
      listStyleType: getComputedStyle(item).listStyleType,
      sequence: Array.from(item.children).map((child) => (
        child.classList.contains("llm-bilingual-translation") ? "translation" : child.id
      )),
      translationInsideItem: !!translation
    };
  });

  assert.deepStrictEqual(after.checkbox, before.checkbox);
  assert.deepStrictEqual(after.link, before.link);
  assert.strictEqual(after.listStyleType, before.listStyleType);
  assert.strictEqual(after.translationInsideItem, true);
  assert.deepStrictEqual(after.sequence, ["task-checkbox", "task-link", "translation", "task-menu"]);
  await page.close();
}

async function testHorizontalFlexKeepsControlPositionAndStyles(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main><article>
        <div id="profile-row" style="display:flex;flex-wrap:nowrap;align-items:flex-start;gap:12px;width:720px">
          <p id="profile-source" style="flex:1;min-width:0;margin:0">We are hiring engineers to build reliable agent workflows, evaluation systems, and developer tooling for production teams.</p>
          <button id="follow-control" style="flex:0 0 auto">Follow</button>
        </div>
      </article></main>
    `
  });
  const before = await page.evaluate(() => {
    const row = document.getElementById("profile-row");
    const control = document.getElementById("follow-control").getBoundingClientRect();
    const style = getComputedStyle(row);
    return {
      control: { x: control.x, y: control.y },
      display: style.display,
      flexWrap: style.flexWrap,
      flexDirection: style.flexDirection
    };
  });
  await runTranslation(page);
  const after = await page.evaluate(() => {
    const row = document.getElementById("profile-row");
    const control = document.getElementById("follow-control").getBoundingClientRect();
    const style = getComputedStyle(row);
    return {
      control: { x: control.x, y: control.y },
      display: style.display,
      flexWrap: style.flexWrap,
      flexDirection: style.flexDirection,
      translationAfterRow: row.nextElementSibling?.classList.contains("llm-bilingual-translation"),
      marker: row.dataset.llmTranslatorLayout || ""
    };
  });

  assert.deepStrictEqual(after.control, before.control);
  assert.strictEqual(after.display, before.display);
  assert.strictEqual(after.flexWrap, before.flexWrap);
  assert.strictEqual(after.flexDirection, before.flexDirection);
  assert.strictEqual(after.translationAfterRow, true);
  assert.strictEqual(after.marker, "");
  await page.close();
}

async function testMultiColumnGridKeepsMenuPositionAndStyles(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main><div id="video-card" style="display:grid;grid-template-columns:150px minmax(0,1fr) 42px;gap:12px;align-items:start;width:720px">
        <div style="height:86px;background:#ddd"></div>
        <h3 id="video-source" style="margin:0">A practical guide to building autonomous coding agents that can plan, test, and review their changes</h3>
        <button id="video-menu" aria-label="More">More</button>
      </div></main>
    `
  });
  const before = await page.evaluate(() => {
    const card = document.getElementById("video-card");
    const menu = document.getElementById("video-menu").getBoundingClientRect();
    const style = getComputedStyle(card);
    return {
      menu: { x: menu.x, y: menu.y },
      display: style.display,
      gridTemplateColumns: style.gridTemplateColumns
    };
  });
  await runTranslation(page);
  const after = await page.evaluate(() => {
    const card = document.getElementById("video-card");
    const menu = document.getElementById("video-menu").getBoundingClientRect();
    const style = getComputedStyle(card);
    return {
      menu: { x: menu.x, y: menu.y },
      display: style.display,
      gridTemplateColumns: style.gridTemplateColumns,
      translationAfterCard: card.nextElementSibling?.classList.contains("llm-bilingual-translation"),
      marker: card.dataset.llmTranslatorLayout || ""
    };
  });

  assert.deepStrictEqual(after.menu, before.menu);
  assert.strictEqual(after.display, before.display);
  assert.strictEqual(after.gridTemplateColumns, before.gridTemplateColumns);
  assert.strictEqual(after.translationAfterCard, true);
  assert.strictEqual(after.marker, "");
  await page.close();
}

async function testArabicTranslationUsesRtlDirection(browser) {
  const page = await createHarnessPage(browser, {
    targetLanguage: "Arabic",
    translationText: "هذا نص عربي لاختبار اتجاه الكتابة من اليمين إلى اليسار.",
    html: `<main><p>This English source is translated into Arabic to verify right-to-left layout behavior.</p></main>`
  });
  await runTranslation(page);
  const style = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    return { direction: getComputedStyle(node).direction, dir: node.dir };
  });
  assert.strictEqual(style.direction, "rtl");
  assert.strictEqual(style.dir, "auto");
  await page.close();
}

async function testMixedContentKeepsPlaintextBidiIsolation(browser) {
  const mixedTranslation = "مرحبا example.com/docs?v=2.0 — اختبار URL وعلامات الترقيم.";
  const page = await createHarnessPage(browser, {
    targetLanguage: "Arabic",
    translationText: mixedTranslation,
    html: `<main><p>This source contains a URL and punctuation that must remain readable in a mixed-direction translation.</p></main>`
  });
  await runTranslation(page);
  const result = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    const style = getComputedStyle(node);
    return { text: node.textContent, direction: style.direction, unicodeBidi: style.unicodeBidi };
  });
  assert.strictEqual(result.text, mixedTranslation);
  assert.strictEqual(result.direction, "rtl");
  assert.strictEqual(result.unicodeBidi, "plaintext");
  await page.close();
}

async function testVerticalWritingModeIsInherited(browser) {
  const page = await createHarnessPage(browser, {
    html: `<main style="writing-mode:vertical-rl;height:700px"><p>A vertical article should not have its bilingual translation forced back to horizontal writing mode.</p></main>`
  });
  await runTranslation(page);
  const writingMode = await page.evaluate(() => getComputedStyle(
    document.querySelector(".llm-bilingual-translation.is-done")
  ).writingMode);
  assert.strictEqual(writingMode, "vertical-rl");
  await page.close();
}

async function testLogicalBorderVisibleInDarkTheme(browser) {
  const page = await createHarnessPage(browser, {
    targetLanguage: "Arabic",
    translationText: "هذا نص عربي لاختبار الحد المنطقي في الوضع الداكن.",
    bodyStyle: "background:#000;color:#fff;font:20px Arial;padding:32px",
    html: `<main><p>A dark section with Arabic output should show its accent border on the logical reading-start side.</p></main>`
  });
  await runTranslation(page);
  const border = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector(".llm-bilingual-translation.is-done"));
    return {
      direction: style.direction,
      inlineStartWidth: style.borderInlineStartWidth,
      inlineStartStyle: style.borderInlineStartStyle,
      inlineStartColor: style.borderInlineStartColor,
      inlineEndWidth: style.borderInlineEndWidth
    };
  });
  assert.strictEqual(border.direction, "rtl");
  assert.strictEqual(border.inlineStartWidth, "2px");
  assert.strictEqual(border.inlineStartStyle, "solid");
  assert.notStrictEqual(border.inlineStartColor, "rgba(0, 0, 0, 0)");
  assert.strictEqual(border.inlineEndWidth, "1px");
  await page.close();
}

async function testMobileDensityAvoidsOverflowAndOverlap(browser) {
  const page = await createHarnessPage(browser, {
    viewport: { width: 390, height: 844 },
    bodyStyle: "margin:0;padding:8px;font:16px Arial",
    html: `
      <main style="width:374px">
        <article style="width:100%">
          <div id="mobile-row" style="display:flex;align-items:flex-start;gap:8px">
            <p style="flex:1;min-width:0;margin:0">A narrow mobile card should receive a compact translation without covering its nearby menu control.</p>
            <button id="mobile-menu">More</button>
          </div>
        </article>
      </main>
    `
  });
  await runTranslation(page);
  const summary = await page.evaluate(() => {
    const translation = document.querySelector(".llm-bilingual-translation.is-done");
    const menu = document.getElementById("mobile-menu").getBoundingClientRect();
    const translated = translation.getBoundingClientRect();
    const overlaps = Math.max(menu.x, translated.x) < Math.min(menu.right, translated.right)
      && Math.max(menu.y, translated.y) < Math.min(menu.bottom, translated.bottom);
    return {
      density: translation.dataset.llmTranslatorDensity || "",
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      overlaps
    };
  });
  assert.strictEqual(summary.density, "compact");
  assert.ok(summary.overflow <= 0);
  assert.strictEqual(summary.overlaps, false);
  await page.close();
}

async function testCompactDensityUsesReducedSpacing(browser) {
  const page = await createHarnessPage(browser, {
    viewport: { width: 390, height: 844 },
    bodyStyle: "margin:0;padding:8px;font:16px Arial",
    html: `<main><section style="width:330px"><p>A dense recommendation card needs smaller spacing and no decorative shadow on a narrow screen.</p></section></main>`
  });
  await runTranslation(page);
  const style = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    const computed = getComputedStyle(node);
    return {
      density: node.dataset.llmTranslatorDensity || "",
      paddingInlineStart: parseFloat(computed.paddingInlineStart),
      marginBlockStart: parseFloat(computed.marginBlockStart),
      borderStartEndRadius: parseFloat(computed.borderStartEndRadius),
      boxShadow: computed.boxShadow
    };
  });
  assert.strictEqual(style.density, "compact");
  assert.ok(style.paddingInlineStart <= 10);
  assert.ok(style.marginBlockStart <= 6);
  assert.ok(style.borderStartEndRadius <= 7);
  assert.strictEqual(style.boxShadow, "none");
  await page.close();
}

async function testArticleDensityPreservesReadableSpacing(browser) {
  const page = await createHarnessPage(browser, {
    viewport: { width: 1000, height: 800 },
    bodyStyle: "margin:0;padding:32px;font:18px Arial",
    html: `<main><article style="width:760px"><p>A wide article paragraph should retain comfortable bilingual spacing, line height, and visual separation for sustained reading on a desktop viewport.</p></article></main>`
  });
  await runTranslation(page);
  const style = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    const computed = getComputedStyle(node);
    return {
      density: node.dataset.llmTranslatorDensity || "",
      paddingInlineStart: parseFloat(computed.paddingInlineStart),
      lineHeight: parseFloat(computed.lineHeight)
    };
  });
  assert.strictEqual(style.density, "article");
  assert.ok(style.paddingInlineStart >= 12);
  assert.ok(style.lineHeight >= 26);
  await page.close();
}

async function testDensityWorksInTranslationFirstMode(browser) {
  const page = await createHarnessPage(browser, {
    viewport: { width: 390, height: 844 },
    displayMode: "translation-first",
    bodyStyle: "margin:0;padding:8px;font:16px Arial",
    html: `<main><article style="width:350px"><p id="priority-source">Translation-first mode should retain compact mobile layout while visually prioritizing the translated text.</p></article></main>`
  });
  await runTranslation(page);
  const summary = await page.evaluate(() => ({
    density: document.querySelector(".llm-bilingual-translation.is-done")?.dataset.llmTranslatorDensity || "",
    sourceOpacity: parseFloat(getComputedStyle(document.getElementById("priority-source")).opacity),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
  }));
  assert.strictEqual(summary.density, "compact");
  assert.ok(summary.sourceOpacity < 1);
  assert.ok(summary.overflow <= 0);
  await page.close();
}

async function testNestedMainNavigationAndHeaderStayUntranslated(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <nav><p id="nested-nav">This navigation description is long enough to look readable but remains page chrome and must stay untranslated.</p></nav>
        <header><p id="nested-header">This mobile header description is also page chrome even when the website nests it inside the main element.</p></header>
        <article><p id="article-body">The actual article paragraph should still be translated after nested navigation and header content are excluded.</p></article>
      </main>
    `
  });
  const result = await runTranslation(page);
  assert.doesNotMatch(result.requestedTexts.join("\n"), /navigation description|mobile header description/);
  assert.match(result.requestedTexts.join("\n"), /actual article paragraph/);
  assert.strictEqual(await hasTranslationNear(page, "#nested-nav"), false);
  assert.strictEqual(await hasTranslationNear(page, "#nested-header"), false);
  assert.strictEqual(await hasTranslationNear(page, "#article-body"), true);
  await page.close();
}

async function testTranslationAccessibilityRelation(browser) {
  const page = await createHarnessPage(browser, {
    translateDelayMs: 600,
    html: `
      <main>
        <article>
          <span id="existing-help">Existing context</span>
          <p id="accessible-source" aria-describedby="existing-help">This paragraph stays connected to its polite live translation throughout loading and completion.</p>
        </article>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(100);
  const loading = await page.evaluate(() => {
    const source = document.getElementById("accessible-source");
    const node = document.querySelector(".llm-bilingual-translation");
    return {
      nodeId: node?.id || "",
      live: node?.getAttribute("aria-live") || "",
      busy: node?.getAttribute("aria-busy") || "",
      describedBy: source?.getAttribute("aria-describedby") || ""
    };
  });
  assert.ok(loading.nodeId, "translation should have a stable accessibility id");
  assert.strictEqual(loading.live, "polite");
  assert.strictEqual(loading.busy, "true");
  assert.ok(loading.describedBy.split(/\s+/).includes("existing-help"));
  assert.ok(loading.describedBy.split(/\s+/).includes(loading.nodeId));

  await page.waitForFunction(() => document.querySelector(".llm-bilingual-translation")?.classList.contains("is-done"));
  assert.strictEqual(
    await page.locator(".llm-bilingual-translation").getAttribute("aria-busy"),
    "false"
  );

  await page.evaluate(() => window.__sendContentMessage({ action: "clear_translation" }));
  assert.strictEqual(
    await page.locator("#accessible-source").getAttribute("aria-describedby"),
    "existing-help"
  );
  await page.close();
}

async function testHundredCardsStayBoundedAcrossRapidRerenders(browser) {
  const cards = Array.from({ length: 100 }, (_, index) => `
    <article id="stress-card-${index}">
      <p class="stress-source">Card ${index} contains stable readable English content for translation record stress testing.</p>
    </article>
  `).join("");
  const page = await createHarnessPage(browser, {
    viewport: { width: 1200, height: 900 },
    maxElementsPerScan: 120,
    maxRequestsPerPage: 120,
    maxCharsPerPage: 120000,
    maxConcurrentBatches: 8,
    extraCss: `
      main { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 2px; }
      article, p { min-width: 0; margin: 0; font: 10px/1.1 Arial; }
    `,
    html: `<main>${cards}</main>`
  });

  await runTranslation(page, 3500);
  await page.evaluate(() => {
    for (let pass = 0; pass < 10; pass += 1) {
      document.querySelectorAll(".stress-source").forEach((source) => {
        const replacement = source.cloneNode(true);
        replacement.querySelectorAll(".llm-bilingual-translation").forEach((node) => node.remove());
        delete replacement.dataset.llmTranslatorId;
        delete replacement.dataset.llmTranslatorStatus;
        delete replacement.dataset.llmTranslatorPlacement;
        source.replaceWith(replacement);
      });
    }
  });
  await page.waitForTimeout(1800);
  for (let index = 0; index < 25; index += 1) {
    await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  }
  await page.waitForTimeout(400);

  const summary = await page.evaluate(async () => {
    const diagnostics = await window.__sendContentMessage({ action: "get_layout_diagnostics" });
    return {
      requests: window.__mockItems.length,
      translations: document.querySelectorAll(".llm-bilingual-translation.is-done").length,
      relatedSources: Array.from(document.querySelectorAll(".stress-source")).filter((source) => {
        const ids = String(source.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
        return ids.some((id) => document.getElementById(id)?.classList.contains("llm-bilingual-translation"));
      }).length,
      diagnostics
    };
  });
  assert.strictEqual(summary.requests, 100, "rapid same-content rerenders must not add requests");
  assert.strictEqual(summary.translations, 100, "each active card should keep exactly one translation");
  assert.strictEqual(summary.relatedSources, 100, "each rerendered source should retain its accessible translation relation");
  assert.ok(summary.diagnostics.recordCount <= 120, `record count should stay bounded, got ${summary.diagnostics.recordCount}`);
  assert.ok(summary.diagnostics.performance.scanP95Ms < 50, `scan p95 should stay below 50ms, got ${summary.diagnostics.performance.scanP95Ms}ms`);
  assert.ok(summary.diagnostics.performance.streamRenderP95Ms < 8, `stream render p95 should stay below 8ms, got ${summary.diagnostics.performance.streamRenderP95Ms}ms`);
  assert.ok(summary.diagnostics.records.length > 0);
  assert.deepStrictEqual(
    Object.keys(summary.diagnostics.records[0]).sort(),
    ["hash", "length", "rebindReason", "recordKey", "state", "strategy"]
  );
  assert.doesNotMatch(JSON.stringify(summary.diagnostics), /stable readable English|测试译文/);
  console.log(`release acceptance: records=${summary.diagnostics.recordCount} scanP95=${summary.diagnostics.performance.scanP95Ms}ms streamP95=${summary.diagnostics.performance.streamRenderP95Ms}ms`);
  await page.close();
}

async function testAutoTranslationWaitsForDynamicEnglishContentWithTargetLocale(browser) {
  const page = await createHarnessPage(browser, {
    htmlLang: "zh-CN",
    targetLanguage: "简体中文",
    html: `
      <main>
        <article id="dynamic-post"></article>
      </main>
    `
  });

  const response = await page.evaluate(() => window.__sendContentMessage({ action: "start_translation", auto: true }));
  await page.evaluate(() => {
    document.getElementById("dynamic-post").innerHTML = `
      <div>
        Mythos 6 Leaks: Already Exists?<br><br>
        - A new Mythos model has finished training internally.<br>
        - Anthropic is reportedly continuing to push it further.
      </div>
    `;
  });
  await page.waitForTimeout(2200);
  const stats = await page.evaluate(() => window.__sendContentMessage({ action: "get_page_stats" }));

  assert.notStrictEqual(response.skipped, true);
  assert.strictEqual(stats.active, true);
  assert.strictEqual(await page.evaluate(() => window.__mockItems.length), 1);
  assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.llmTranslatorAuto), "started");

  await page.close();
}

async function testDynamicContentTranslatesDuringContinuousMutations(browser) {
  const page = await createHarnessPage(browser, {
    translateDelayMs: 1200,
    html: `
      <main>
        <article id="feed"></article>
        <div id="noisy-state"></div>
      </main>
    `
  });

  await page.evaluate(async () => {
    await window.__sendContentMessage({
      action: "start_translation",
      settings: window.__mockSettings
    });
  });

  await page.waitForTimeout(120);

  await page.evaluate(() => {
    const paragraph = document.createElement("p");
    paragraph.textContent = "A dynamically loaded Reddit comment should start translating while the page keeps updating nearby UI state.";
    document.querySelector("#feed").appendChild(paragraph);

    const noisy = document.querySelector("#noisy-state");
    window.__dynamicMutationInterval = window.setInterval(() => {
      noisy.className = `state-${Date.now()}`;
    }, 80);
  });

  await page.waitForTimeout(720);
  const result = await page.evaluate(() => ({
    feedbackCount: document.querySelectorAll(".llm-bilingual-translation.is-loading, .llm-bilingual-translation.is-streaming, .llm-bilingual-translation.is-done").length,
    requestCount: window.__mockItems.length
  }));

  await page.evaluate(() => window.clearInterval(window.__dynamicMutationInterval));

  assert.ok(
    result.feedbackCount >= 1,
    `连续 DOM 变化时动态内容仍应及时出现翻译反馈，实际 feedback=${result.feedbackCount}, requests=${result.requestCount}`
  );

  await page.close();
}

async function testAutoTranslationStartsEnglishContentWithTargetLocale(browser) {
  const page = await createHarnessPage(browser, {
    htmlLang: "zh-CN",
    targetLanguage: "简体中文",
    html: `
      <main>
        <article>
          <div>
            Mythos 6 Leaks: Already Exists?<br><br>
            - A new Mythos model has finished training internally, and could launch soon.<br>
            - Despite Fable 5 and Mythos 5 restrictions, Anthropic has not stopped training.
          </div>
        </article>
      </main>
    `
  });

  const response = await page.evaluate(() => window.__sendContentMessage({ action: "start_translation", auto: true }));
  await page.waitForTimeout(1800);
  const stats = await page.evaluate(() => window.__sendContentMessage({ action: "get_page_stats" }));

  assert.notStrictEqual(response.skipped, true);
  assert.strictEqual(stats.active, true);
  assert.strictEqual(await page.evaluate(() => window.__mockItems.length), 1);

  await page.close();
}

async function testDisabledAutoTranslationDoesNotWakeBackgroundForSettings(browser) {
  const page = await createHarnessPage(browser, {
    autoTranslate: false,
    html: `
      <main>
        <article>
          <p>BBC reporters are following the latest developments from London and Washington.</p>
        </article>
      </main>
    `
  });

  await page.waitForFunction(() => document.documentElement.dataset.llmTranslatorAuto === "disabled");
  const messages = await page.evaluate(() => window.__runtimeMessages.map((message) => message.action));
  const storageGets = await page.evaluate(() => window.__storageGetCalls);

  assert.deepStrictEqual(messages, []);
  assert.deepStrictEqual(storageGets, [["autoTranslate", "apiKey", "model", "uiLanguage"]]);
  await page.close();
}

async function testVisibleElementsDoNotWaitForIntersectionObserver(browser) {
  const page = await createHarnessPage(browser, {
    deferIntersectionObserver: true,
    html: `
      <main>
        <article>
          <p>This visible article paragraph should translate immediately without waiting for a scroll event.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);

  assert.strictEqual(result.requestCount, 1);
  assert.match(result.requestedTexts[0], /visible article paragraph/);
  assert.strictEqual(result.translationCount, 1);

  await page.close();
}

async function testViewportBufferPrefetchesNextScreenBeforeScroll(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main style="position: relative; height: 1900px;">
        <p id="visible-story" style="position: absolute; top: 40px; margin: 0;">
          This visible paragraph should keep the highest translation priority.
        </p>
        <p id="prefetched-story" style="position: absolute; top: 1450px; margin: 0;">
          This next-screen paragraph should be translated before the reader scrolls down.
        </p>
      </main>
    `
  });

  const result = await runTranslation(page);
  const prefetchState = await page.evaluate(() => ({
    scrollY: window.scrollY,
    translated: document.querySelector("#prefetched-story + .llm-bilingual-translation")
      ?.classList.contains("is-done") === true
  }));

  assert.strictEqual(prefetchState.scrollY, 0);
  assert.strictEqual(prefetchState.translated, true, "next-screen content should be prefetched before scrolling");
  assert.ok(result.requestedTexts.some((text) => text.includes("next-screen paragraph")));

  await page.close();
}

async function testManualTranslationShowsLoadingPlaceholderImmediately(browser) {
  const page = await createHarnessPage(browser, {
    batchSize: 4,
    translateDelayMs: 1200,
    html: `
      <main>
        <article>
          <p>Users should see a loading placeholder immediately after manually starting translation.</p>
        </article>
      </main>
    `
  });

  const stateAfterStart = await page.evaluate(async () => {
    const response = await window.__sendContentMessage({ action: "scan_current_area" });
    return {
      count: response.count,
      loadingCount: document.querySelectorAll(".llm-bilingual-translation.is-loading, .llm-bilingual-translation.is-streaming").length,
      requestCount: window.__mockItems.length
    };
  });

  assert.strictEqual(stateAfterStart.count, 1);
  assert.strictEqual(stateAfterStart.loadingCount, 1, "Manual start should render loading feedback before the batch request flushes.");
  assert.strictEqual(stateAfterStart.requestCount, 1, "The first stream request should start immediately after the placeholder appears.");

  await page.close();
}

async function testManualCurrentAreaUsesProvidedSettingsForImmediatePlaceholder(browser) {
  const page = await createHarnessPage(browser, {
    batchSize: 4,
    settingsDelayMs: 900,
    translateDelayMs: 1200,
    html: `
      <main>
        <article>
          <p>Users should not wait for a repeated settings lookup before seeing loading feedback.</p>
        </article>
      </main>
    `
  });

  const stateAfterStart = await page.evaluate(async () => {
    const responsePromise = window.__sendContentMessage({
      action: "scan_current_area",
      settings: window.__mockSettings
    });
    await new Promise((resolve) => setTimeout(resolve, 120));
    const interim = {
      loadingCount: document.querySelectorAll(".llm-bilingual-translation.is-loading, .llm-bilingual-translation.is-streaming").length,
      getSettingsMessages: window.__runtimeMessages.filter((message) => message.action === "get_settings").length,
      requestCount: window.__mockItems.length
    };
    const response = await responsePromise;
    return { ...interim, count: response.count };
  });

  assert.strictEqual(stateAfterStart.count, 1);
  assert.strictEqual(stateAfterStart.loadingCount, 1, "Provided settings should allow current-area loading feedback without another settings round trip.");
  assert.strictEqual(stateAfterStart.getSettingsMessages, 0, "Current-area scan should reuse settings passed by the background script.");
  assert.strictEqual(stateAfterStart.requestCount, 1, "Provided settings should allow the stream request to start without another settings lookup.");

  await page.close();
}

async function testStreamingTranslationUpdatesBeforeResponseCompletes(browser) {
  const page = await createHarnessPage(browser, {
    translateDelayMs: 800,
    html: `
      <main>
        <p>The first visible paragraph should appear while the SSE response is still open.</p>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(180);

  const partialState = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation");
    return {
      className: node?.className || "",
      text: node?.textContent || "",
      done: !!node?.classList.contains("is-done"),
      batchMessages: window.__runtimeMessages.filter((message) => message.action === "translate_batch").length
    };
  });

  assert.match(partialState.className, /is-streaming/);
  assert.match(partialState.text, /测试译文/);
  assert.strictEqual(partialState.done, false);
  assert.strictEqual(partialState.batchMessages, 0);

  await page.waitForFunction(() => document.querySelector(".llm-bilingual-translation")?.classList.contains("is-done"));
  await page.close();
}

async function testManualTriggerFlushesFirstBatchQuickly(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <p>The first paragraph has enough English words to be translated by the extension.</p>
        <p>The second paragraph also has enough English words to become a candidate.</p>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(450);

  const doneCount = await page.evaluate(
    () => document.querySelectorAll(".llm-bilingual-translation.is-done").length
  );
  assert.ok(doneCount >= 1, `手动触发 450ms 内应已出现译文，实际 done=${doneCount}`);

  await page.close();
}

async function testHtmlLangFastPathTrustsDeclaredForeignLanguage(browser) {
  // 1) 骨架屏（尚无可见正文）时，依据声明的 lang=en-US 快速通道激活翻译，不误跳过。
  const skeletonPage = await createHarnessPage(browser, {
    htmlLang: "en-US",
    html: `<main id="skeleton-root"></main>`
  });
  const skeletonResponse = await skeletonPage.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  assert.strictEqual(skeletonResponse.ok, true);
  assert.notStrictEqual(skeletonResponse.skipped, true, "lang=en 骨架屏不应被判为目标语言页而跳过");
  await skeletonPage.close();

  // 2) 已有可见中文正文时，即便模板写死 lang=en-US，也应通过抽样复核判定为目标语言页并跳过。
  const chinesePage = await createHarnessPage(browser, {
    htmlLang: "en-US",
    html: `
      <main>
        <p>这是一段足够长的中文正文，用来验证即使页面模板写死英文语言属性，也会抽样复核实际正文语言。</p>
        <p>第二段中文正文继续增加目标语言字符数量，确保抽样复核能够稳定识别真实中文站点。</p>
        <p>第三段中文正文保证目标语言片段数达到判定阈值，防止误激活后错翻中文页面中的零散英文标签。</p>
      </main>
    `
  });
  const chineseResponse = await chinesePage.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  assert.strictEqual(chineseResponse.ok, true);
  assert.strictEqual(chineseResponse.skipped, true, "有可见中文正文时不应因错误 lang=en 跳过抽样复核");
  assert.strictEqual(chineseResponse.reason, "target-language");
  await chinesePage.close();
}

async function testStoppingTranslationClearsImmediateLoadingPlaceholder(browser) {
  const page = await createHarnessPage(browser, {
    batchSize: 4,
    translateDelayMs: 1200,
    html: `
      <main>
        <article>
          <p id="pending">Stopping quickly should remove the immediate loading placeholder.</p>
        </article>
      </main>
    `
  });

  await page.evaluate(async () => {
    await window.__sendContentMessage({ action: "scan_current_area" });
    await window.__sendContentMessage({ action: "stop_translation" });
  });

  const stoppedState = await page.evaluate(() => ({
    loadingCount: document.querySelectorAll(".llm-bilingual-translation.is-loading").length,
    status: document.getElementById("pending").dataset.llmTranslatorStatus || ""
  }));

  assert.strictEqual(stoppedState.loadingCount, 0);
  assert.strictEqual(stoppedState.status, "");

  await page.close();
}

async function testStreamingTranslationsUseLimitedConcurrency(browser) {
  const page = await createHarnessPage(browser, {
    batchSize: 2,
    maxConcurrentBatches: 2,
    translateDelayMs: 250,
    html: `
      <main>
        <p>Market conditions changed after the morning briefing.</p>
        <p>Officials said the new policy would be reviewed next month.</p>
        <p>Technology shares moved higher as investors watched earnings.</p>
        <p>Analysts expect more details after the conference call.</p>
        <p>The company said demand remained steady across regions.</p>
        <p>Several teams are preparing updated forecasts for July.</p>
      </main>
    `
  });

  await runTranslation(page);

  const maxConcurrent = await page.evaluate(() => window.__maxConcurrentStreamRequests);
  assert.strictEqual(maxConcurrent, 2, "Plain-text stream requests should use the configured small concurrency.");
  await page.close();
}

async function testFarViewportCancelsStalePendingTranslations(browser) {
  const page = await createHarnessPage(browser, {
    batchSize: 1,
    maxConcurrentBatches: 1,
    translateDelayMs: 1200,
    html: `
      <main>
        <p id="top-story">First viewport paragraph is slow to translate and should be abandoned after a far scroll.</p>
        <div style="height:2600px"></div>
        <p id="bottom-story">Second viewport paragraph should be translated after the user scrolls to the new reading area.</p>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForFunction(() => window.__mockItems.length === 1);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForFunction(() => window.__mockItems.length >= 2);
  await page.waitForFunction(() => document.querySelector("#bottom-story + .llm-bilingual-translation.is-done"));
  await page.waitForTimeout(200);

  const result = await page.evaluate(() => ({
    requests: window.__mockItems,
    topDone: !!document.querySelector("#top-story + .llm-bilingual-translation.is-done"),
    topLoading: !!document.querySelector("#top-story + .llm-bilingual-translation.is-loading"),
    bottomDone: !!document.querySelector("#bottom-story + .llm-bilingual-translation.is-done")
  }));

  assert.match(result.requests[0], /First viewport paragraph/);
  assert.match(result.requests[1], /Second viewport paragraph/);
  assert.strictEqual(result.topDone, false, "Stale first-viewport response should not be applied after a far scroll.");
  assert.strictEqual(result.topLoading, false, "Old first-viewport loading block should be removed after a far scroll.");
  assert.strictEqual(result.bottomDone, true, "The new viewport should translate without waiting for the old request.");

  await page.close();
}

async function testRetrySuccessDoesNotDoubleCountStats(browser) {
  const page = await createHarnessPage(browser, {
    failFirstTranslate: true,
    html: `
      <main>
        <p>This paragraph fails once and then succeeds when the user retries it.</p>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-error").length === 1);

  const failedStats = await page.evaluate(async () => {
    const response = await window.__sendContentMessage({ action: "get_page_stats" });
    return response.stats;
  });
  assert.strictEqual(failedStats.failed, 1);
  assert.strictEqual(failedStats.translated, 0);
  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-error").getAttribute("role"), "button");
  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-error").getAttribute("tabindex"), "0");

  await page.focus(".llm-bilingual-translation.is-error");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-done").length === 1);
  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-done").getAttribute("role"), "status");
  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-done").getAttribute("aria-busy"), "false");
  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-done").getAttribute("tabindex"), null);

  const retriedStats = await page.evaluate(async () => {
    const response = await window.__sendContentMessage({ action: "get_page_stats" });
    return {
      stats: response.stats,
      requestCount: window.__mockItems.length
    };
  });

  assert.strictEqual(retriedStats.requestCount, 2);
  assert.strictEqual(retriedStats.stats.failed, 0);
  assert.strictEqual(retriedStats.stats.translated, 1);
  await page.close();
}

async function testRetryFailureStaysKeyboardAccessible(browser) {
  const page = await createHarnessPage(browser, {
    failFirstTranslate: true,
    html: `
      <main>
        <p>This paragraph keeps a usable retry block if settings cannot be read during retry.</p>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-error").length === 1);

  await page.evaluate(() => {
    window.__failGetSettings = true;
  });
  await page.focus(".llm-bilingual-translation.is-error");
  await page.keyboard.press("Space");
  await page.waitForFunction(() => document.querySelector(".llm-bilingual-translation.is-error")?.textContent.includes("Mock settings failure"));

  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-error").getAttribute("role"), "button");
  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-error").getAttribute("tabindex"), "0");
  const stats = await page.evaluate(async () => (await window.__sendContentMessage({ action: "get_page_stats" })).stats);
  assert.strictEqual(stats.failed, 1);
  assert.strictEqual(stats.translated, 0);
  await page.close();
}

async function testContentMessageFailureReturnsReadableResponse(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <p>This paragraph should not leave the popup waiting if settings fail to load.</p>
      </main>
    `
  });

  await page.evaluate(() => {
    window.__failGetSettings = true;
  });

  const response = await page.evaluate(() => Promise.race([
    window.__sendContentMessage({ action: "start_translation" }),
    new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), 600))
  ]));

  assert.strictEqual(response.timedOut, undefined);
  assert.strictEqual(response.ok, false);
  assert.match(response.error, /Mock settings failure/);

  const stats = await page.evaluate(async () => (await window.__sendContentMessage({ action: "get_page_stats" })).stats);
  assert.strictEqual(stats.translated, 0);
  assert.strictEqual(stats.failed, 0);
  await page.close();
}

async function testDeclarativeAutoTranslationStartsOnLoad(browser) {
  const page = await createHarnessPage(browser, {
    autoTranslate: true,
    targetLanguage: "简体中文",
    html: `
      <main>
        <article>
          <p>BBC reporters are following the latest developments from London and Washington.</p>
        </article>
      </main>
    `
  });

  await page.waitForFunction(() => document.documentElement.dataset.llmTranslatorAuto === "started");
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-done").length === 1);

  assert.strictEqual(await page.evaluate(() => window.__mockItems.length), 1);
  await page.close();
}

async function testDeclarativeAutoTranslationSkipMarksBackgroundInactive(browser) {
  const page = await createHarnessPage(browser, {
    autoTranslate: true,
    htmlLang: "zh-CN",
    targetLanguage: "简体中文",
    html: `
      <main>
        <article>
          <p>这是一段中文页面正文，用户已经可以直接阅读，不需要自动翻译。</p>
          <p>这里还有一段中文内容，只包含 DualRead AI 这样的英文产品名称。</p>
        </article>
      </main>
    `
  });

  await page.waitForFunction(() => document.documentElement.dataset.llmTranslatorAuto === "skipped:target-language");
  const markMessages = await page.evaluate(() => window.__runtimeMessages.filter((message) => message.action === "mark_tab_active"));

  assert.strictEqual(markMessages.length, 1);
  assert.strictEqual(markMessages[0].active, false);
  assert.strictEqual(markMessages[0].reason, "target-language");
  assert.strictEqual(await page.evaluate(() => window.__mockItems.length), 0);
  await page.close();
}

async function testSkipsTargetLanguagePage(browser) {
  const page = await createHarnessPage(browser, {
    targetLanguage: "简体中文",
    html: `
      <main>
        <p id="zh">这是一段已经是中文的内容，不需要再翻译。</p>
        <p id="mixed">这是 OpenAI 发布的新模型说明，当前内容已经主要是中文。</p>
        <p id="en">Grok 4.5 is now in private beta at SpaceX and Tesla, with early evaluations showing strong performance.</p>
      </main>
    `
  });

  const result = await runTranslation(page);

  assert.strictEqual(result.requestCount, 0, "Target-language dominant pages should be skipped before block-level filtering.");
  assert.strictEqual(result.translatedTexts.length, 0);
  assert.strictEqual(await hasTranslationNear(page, "#zh"), false);
  assert.strictEqual(await hasTranslationNear(page, "#mixed"), false);
  assert.strictEqual(await hasTranslationNear(page, "#en"), false);

  await page.close();
}

async function testPageLanguageModeTranslatesShortReadableLabels(browser) {
  const page = await createHarnessPage(browser, {
    htmlLang: "en",
    targetLanguage: "简体中文",
    html: `
      <main>
        <article>
          <h2 id="world-cup">WORLD CUP</h2>
          <h3 id="weather">Weather</h3>
          <p id="story">A strong summer storm system is expected to affect travel across several states this week.</p>
        </article>
      </main>
    `
  });

  const result = await runTranslation(page);
  const requested = result.requestedTexts.join("\n");

  assert.match(requested, /WORLD CUP/);
  assert.match(requested, /Weather/);
  assert.match(requested, /strong summer storm/);
  assert.strictEqual(await hasTranslationNear(page, "#world-cup"), true);
  assert.strictEqual(await hasTranslationNear(page, "#weather"), true);

  await page.close();
}

async function testTranslationUiResetsBidiStyles(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main style="direction: rtl; unicode-bidi: bidi-override">
        <p id="google-like">This result should display a plugin error without reversed text.</p>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({
    action: "show_page_notice",
    text: "ignore"
  }));
  await page.evaluate(() => {
    const node = document.createElement("div");
    node.className = "llm-bilingual-translation is-error";
    node.dir = "auto";
    node.textContent = "翻译失败：API 请求超时（45 秒）。（点击重试）";
    document.getElementById("google-like").insertAdjacentElement("afterend", node);
  });

  const style = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-error");
    const computed = getComputedStyle(node);
    return {
      direction: computed.direction,
      unicodeBidi: computed.unicodeBidi,
      writingMode: computed.writingMode,
      textAlign: computed.textAlign,
      dir: node.getAttribute("dir")
    };
  });

  assert.strictEqual(style.direction, "ltr");
  assert.strictEqual(style.unicodeBidi, "plaintext");
  assert.strictEqual(style.writingMode, "horizontal-tb");
  assert.strictEqual(style.dir, "auto");

  await page.close();
}

async function testDarkThemeReadable(browser) {
  const page = await createHarnessPage(browser, {
    bodyStyle: "background:#000;color:#fff;font:24px Arial;padding:40px",
    html: `
      <main>
        <article>
          <p>Grok 4.5 is now in private beta at SpaceX and Tesla.</p>
        </article>
      </main>
    `
  });

  await runTranslation(page);

  const style = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    const computed = getComputedStyle(node);
    return {
      theme: document.documentElement.dataset.llmTranslatorTheme,
      color: computed.color
    };
  });

  assert.strictEqual(style.theme, "dark");
  assert.strictEqual(style.color, "rgb(248, 250, 252)");

  await page.close();
}

async function testLocalDarkSectionReadableOnLightPage(browser) {
  const page = await createHarnessPage(browser, {
    bodyStyle: "background:#fff;color:#111;font:24px Arial;padding:40px",
    html: `
      <main>
        <section style="background:#080808;color:#fff;padding:24px">
          <p>CNN streaming cards often sit inside a dark section on an otherwise light home page.</p>
        </section>
      </main>
    `
  });

  await runTranslation(page);

  const style = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    const computed = getComputedStyle(node);
    return {
      pageTheme: document.documentElement.dataset.llmTranslatorTheme,
      localTheme: node.dataset.llmTranslatorLocalTheme,
      color: computed.color
    };
  });

  assert.strictEqual(style.pageTheme, "light");
  assert.strictEqual(style.localTheme, "dark");
  assert.strictEqual(style.color, "rgb(248, 250, 252)");

  await page.close();
}

async function testTranslationFirstModeDimsOriginalText(browser) {
  const page = await createHarnessPage(browser, {
    displayMode: "translation-first",
    html: `
      <main>
        <p id="story">This article paragraph should be visually secondary after translation.</p>
      </main>
    `
  });

  await runTranslation(page);

  const styles = await page.evaluate(() => {
    const story = document.getElementById("story");
    const translation = document.querySelector(".llm-bilingual-translation.is-done");
    return {
      mode: document.documentElement.dataset.llmTranslatorMode,
      originalOpacity: getComputedStyle(story).opacity,
      translationFontSize: getComputedStyle(translation).fontSize
    };
  });

  assert.strictEqual(styles.mode, "translation-first");
  assert.strictEqual(styles.originalOpacity, "0.52");
  assert.ok(Number.parseFloat(styles.translationFontSize) > 0);
  await page.close();
}

async function testPageBudgetLimitsRequests(browser) {
  const page = await createHarnessPage(browser, {
    maxRequestsPerPage: 1,
    maxCharsPerPage: 1000,
    html: `
      <main>
        <p id="one">First paragraph has enough English text to be translated by the extension.</p>
        <p id="two">Second paragraph also has enough English text to be translated by the extension.</p>
        <p id="three">Third paragraph also has enough English text to be translated by the extension.</p>
      </main>
    `
  });

  const result = await runTranslation(page);

  assert.strictEqual(result.requestCount, 1, "maxRequestsPerPage=1 should limit API requests.");
  assert.strictEqual(result.translationCount, 1);
  assert.strictEqual(result.stats.apiRequested, 1);
  assert.ok(result.stats.skippedBudget >= 1, "Budget skipped count should be tracked.");

  await page.close();
}

async function testAutoTranslationSkipsTargetLanguagePage(browser) {
  const page = await createHarnessPage(browser, {
    htmlLang: "zh-CN",
    targetLanguage: "简体中文",
    html: `
      <main>
        <p>这是一段已经是中文的页面正文，不应该触发自动翻译。</p>
        <p>这段内容也主要是中文，只包含 OpenAI 这样的英文名称。</p>
      </main>
    `
  });

  const response = await page.evaluate(() => window.__sendContentMessage({ action: "start_translation", auto: true }));
  await page.waitForTimeout(600);
  const stats = await page.evaluate(() => window.__sendContentMessage({ action: "get_page_stats" }));

  assert.strictEqual(response.skipped, true);
  assert.strictEqual(stats.active, false);
  assert.strictEqual(await page.evaluate(() => window.__mockItems.length), 0);

  await page.close();
}

async function testAutoTranslationSkipsTargetLanguageDominantPage(browser) {
  const page = await createHarnessPage(browser, {
    htmlLang: "zh-CN",
    targetLanguage: "简体中文",
    html: `
      <main>
        <article>
          <p>这是一段中文页面正文，介绍产品功能和使用方式，用户已经可以直接阅读。</p>
          <p>第二段继续说明当前页面的主要内容，整体语言仍然是中文。</p>
          <p>第三段补充更多中文说明，只有少量外文引用不应该触发整页自动翻译。</p>
          <p>A short English quote appears here for context and should not start page translation by itself.</p>
        </article>
      </main>
    `
  });

  const response = await page.evaluate(() => window.__sendContentMessage({ action: "start_translation", auto: true }));
  await page.waitForTimeout(600);
  const stats = await page.evaluate(() => window.__sendContentMessage({ action: "get_page_stats" }));

  assert.strictEqual(response.skipped, true);
  assert.strictEqual(stats.active, false);
  assert.strictEqual(await page.evaluate(() => window.__mockItems.length), 0);

  await page.close();
}

async function testAutoTranslationUsesCurrentViewportLanguageSample(browser) {
  const englishParagraphs = Array.from({ length: 12 }, (_, index) => (
    `<p>Offscreen English article paragraph ${index + 1} describes a different section and should not decide whether the current Chinese viewport needs automatic translation.</p>`
  )).join("");
  const page = await createHarnessPage(browser, {
    targetLanguage: "简体中文",
    html: `
      <main>
        <section id="visible-chinese">
          <p>这是当前屏幕中用户正在阅读的中文正文，页面不应该因为远处的英文模块而自动翻译。</p>
          <p>这一段继续提供中文上下文，只有当前可视区域附近的语言才应该决定自动翻译是否启动。</p>
          <p>少量 OpenAI 英文名称不应该改变当前页面以中文为主的判断。</p>
        </section>
        <section id="offscreen-english" style="margin-top: 2600px">
          ${englishParagraphs}
        </section>
      </main>
    `
  });

  const response = await page.evaluate(() => window.__sendContentMessage({ action: "start_translation", auto: true }));
  await page.waitForTimeout(600);
  const stats = await page.evaluate(() => window.__sendContentMessage({ action: "get_page_stats" }));

  assert.strictEqual(response.skipped, true);
  assert.strictEqual(response.reason, "target-language");
  assert.strictEqual(stats.active, false);
  assert.strictEqual(await page.evaluate(() => window.__mockItems.length), 0);
  await page.close();
}

async function testCanHideAndShowTranslations(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <p>The extension should allow users to hide translated text and show it again later.</p>
      </main>
    `
  });

  await runTranslation(page);
  assert.strictEqual(await page.locator(".llm-bilingual-translation.is-done").count(), 1);

  await page.evaluate(() => window.__sendContentMessage({ action: "set_translation_visibility", visible: false }));
  const hidden = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    return getComputedStyle(node).display === "none";
  });
  assert.strictEqual(hidden, true);

  await page.evaluate(() => window.__sendContentMessage({ action: "set_translation_visibility", visible: true }));
  const visible = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    return getComputedStyle(node).display !== "none";
  });
  const stats = await page.evaluate(() => window.__sendContentMessage({ action: "get_page_stats" }));

  assert.strictEqual(visible, true);
  assert.strictEqual(stats.stats.translationVisible, true);

  await page.close();
}

async function testShowsPageNotice(browser) {
  const page = await createHarnessPage(browser, {
    bodyStyle: "background:#000;color:#fff;font:20px Arial;padding:32px",
    html: "<main><p>English text exists on this page.</p></main>"
  });

  const response = await page.evaluate(() => window.__sendContentMessage({
    action: "show_page_notice",
    text: "请先在选项页填写 API Key。",
    isError: true
  }));

  assert.strictEqual(response.ok, true);
  await page.waitForSelector(".llm-bilingual-page-notice.is-error");
  const noticeText = await page.locator(".llm-bilingual-page-notice").textContent();
  assert.match(noticeText, /API Key/);

  await page.close();
}

async function testShowsSelectionTranslationCard(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <p id="selectable">This page contains text that can be selected and translated into a floating card.</p>
      </main>
    `
  });

  await selectTextInElement(page, "#selectable");
  const response = await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    originalText: "This page contains text.",
    translatedText: "这个页面包含文本。"
  }));

  assert.strictEqual(response.ok, true);
  await page.waitForSelector(".llm-bilingual-selection-card");
  const cardText = await page.locator(".llm-bilingual-selection-card").innerText();
  assert.ok(cardText.includes("原文"));
  assert.ok(cardText.includes("译文"));
  assert.ok(cardText.includes("This page contains text."));
  assert.ok(cardText.includes("这个页面包含文本。"));
  assert.strictEqual(await page.locator(".llm-bilingual-selection-card [data-action='copy']").textContent(), "复制译文");
  assert.strictEqual(await page.locator(".llm-bilingual-selection-card [data-action='close']").getAttribute("aria-label"), "关闭选中文本翻译");
  const cardPosition = await page.locator(".llm-bilingual-selection-card").evaluate((node) => ({
    left: node.style.left,
    top: node.style.top,
    right: node.style.right,
    bottom: node.style.bottom,
    height: node.getBoundingClientRect().height
  }));
  assert.match(cardPosition.left, /px$/);
  assert.match(cardPosition.top, /px$/);
  assert.strictEqual(cardPosition.right, "auto");
  assert.strictEqual(cardPosition.bottom, "auto");
  assert.ok(cardPosition.height < 260, `selection card should fit content, got ${cardPosition.height}px`);

  await page.evaluate(() => {
    window.__copiedSelectionText = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        async writeText(text) {
          window.__copiedSelectionText = text;
        }
      }
    });
  });
  await page.click(".llm-bilingual-selection-card [data-action='copy']");
  await page.waitForFunction(() => window.__copiedSelectionText === "这个页面包含文本。");
  await page.waitForFunction(() => document.querySelector(".llm-bilingual-selection-card__status")?.textContent.includes("已复制"));

  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-selection-card").length === 0);

  await selectTextInElement(page, "#selectable");
  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    originalText: "This page contains text.",
    translatedText: "这个页面包含文本。"
  }));
  await page.waitForSelector(".llm-bilingual-selection-card");
  await page.waitForTimeout(50);
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-selection-card").length === 0);

  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    originalText: "This page contains text.",
    translatedText: "这个页面包含文本。"
  }));
  await page.waitForSelector(".llm-bilingual-selection-card");
  await page.click(".llm-bilingual-selection-card [data-action='close']");
  assert.strictEqual(await page.locator(".llm-bilingual-selection-card").count(), 0);

  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    originalText: "这段文字已经是中文。",
    notice: "选中文本已是目标语言，无需翻译。"
  }));
  await page.waitForSelector(".llm-bilingual-selection-card");
  assert.strictEqual(await page.locator(".llm-bilingual-selection-card [data-action='copy']").isDisabled(), true);
  const noticeCardText = await page.locator(".llm-bilingual-selection-card").innerText();
  assert.ok(noticeCardText.includes("提示"));
  assert.ok(noticeCardText.includes("无需翻译"));

  // 右键翻译要先出现进行中卡片，再被最终译文替换。
  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    originalText: "This selection is still being translated.",
    loading: true
  }));
  await page.waitForSelector(".llm-bilingual-selection-card.is-loading");
  assert.strictEqual(await page.locator(".llm-bilingual-selection-card [data-action='copy']").isDisabled(), true);
  assert.strictEqual(
    await page.locator(".llm-bilingual-selection-card__result").getAttribute("aria-busy"),
    "true"
  );
  assert.ok((await page.locator(".llm-bilingual-selection-card").innerText()).includes("正在翻译选中文本"));

  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    originalText: "This selection is still being translated.",
    translatedText: "这段选中文本翻译完成。"
  }));
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-selection-card.is-loading").length === 0);
  assert.strictEqual(await page.locator(".llm-bilingual-selection-card").count(), 1);
  assert.ok((await page.locator(".llm-bilingual-selection-card").innerText()).includes("这段选中文本翻译完成。"));
  assert.strictEqual(await page.locator(".llm-bilingual-selection-card [data-action='copy']").isDisabled(), false);

  await page.close();
}

async function selectTextInElement(page, selector) {
  await page.evaluate((targetSelector) => {
    const target = document.querySelector(targetSelector);
    const range = document.createRange();
    range.selectNodeContents(target);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }, selector);
}

async function testTranslationSessionLifetime(browser) {
  const options = { html: "<p>First English paragraph for translation.</p><p>Second English paragraph for translation.</p>" };
  const page = await createHarnessPage(browser, options);
  const otherPage = await createHarnessPage(browser, options);
  try {
    await runTranslation(page, 100);
    await page.waitForFunction(() => window.__streamRequests.length >= 2);
    const sessions = await page.evaluate(() => window.__streamRequests.map((request) => request.sessionId));
    assert.match(sessions[0], /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.ok(sessions.every((session) => session === sessions[0]));

    await page.evaluate(() => {
      window.__llmBilingualTranslator.translationPort.disconnect();
      const paragraph = document.createElement("p");
      paragraph.textContent = "New paragraph after reconnecting the background port.";
      document.body.append(paragraph);
    });
    await runTranslation(page, 100);
    await page.waitForFunction(() => window.__streamRequests.length >= 3);
    assert.strictEqual(await page.evaluate(() => window.__streamRequests.at(-1).sessionId), sessions[0]);

    await runTranslation(otherPage, 100);
    await otherPage.waitForFunction(() => window.__streamRequests.length >= 2);
    assert.notStrictEqual(await otherPage.evaluate(() => window.__streamRequests[0].sessionId), sessions[0]);

    await page.evaluate(() => window.__sendContentMessage({ action: "clear_translation" }));
    await page.evaluate(() => {
      const paragraph = document.createElement("p");
      paragraph.textContent = "Fresh text for the next translation task.";
      document.body.append(paragraph);
    });
    await runTranslation(page, 100);
    await page.waitForFunction((previous) => window.__streamRequests.at(-1).sessionId !== previous, sessions[0]);
    assert.notStrictEqual(await page.evaluate(() => window.__streamRequests.at(-1).sessionId), sessions[0]);
    assert.ok(await page.locator(".llm-bilingual-translation.is-done").count() > 0);
  } finally {
    await page.close();
    await otherPage.close();
  }
}

async function testNestedBlockquoteAndListAvoidDuplicateTranslations(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 20,
    html: `
      <main>
        <blockquote id="multi-quote">
          <p id="quote-p1">The first quoted paragraph discusses system latency and caching trade-offs in browser extensions.</p>
          <p id="quote-p2">The second quoted paragraph explains why parent containers must not duplicate child translations.</p>
        </blockquote>
        <ul>
          <li id="outer-li">
            <p id="outer-li-p">Outer list item explains the high-level rollout plan for our content script improvements.</p>
            <ul>
              <li id="inner-li-1">First nested list item verifies child bullet items receive one clean translation each.</li>
              <li id="inner-li-2">Second nested list item ensures no duplicate translation wraps the entire parent list item.</li>
            </ul>
          </li>
        </ul>
        <table><tbody><tr>
          <td id="nested-td">
            <p id="td-p1">First explanatory paragraph inside a table cell should be translated cleanly on its own.</p>
            <p id="td-p2">Second explanatory paragraph inside the same table cell should also translate without duplication.</p>
          </td>
        </tr></tbody></table>
      </main>
    `
  });

  const result = await runTranslation(page);
  const summary = await page.evaluate(() => ({
    quoteStatus: document.getElementById("multi-quote").dataset.llmTranslatorStatus || "",
    outerLiStatus: document.getElementById("outer-li").dataset.llmTranslatorStatus || "",
    nestedTdStatus: document.getElementById("nested-td").dataset.llmTranslatorStatus || "",
    childDoneIds: ["quote-p1", "quote-p2", "outer-li-p", "inner-li-1", "inner-li-2", "td-p1", "td-p2"]
      .filter((id) => document.getElementById(id)?.dataset.llmTranslatorStatus === "done"),
    nestedTranslations: Array.from(document.querySelectorAll(".llm-bilingual-translation"))
      .filter((node) => !!node.parentElement?.closest(".llm-bilingual-translation")).length,
    totalTranslations: document.querySelectorAll(".llm-bilingual-translation.is-done").length
  }));

  assert.strictEqual(summary.quoteStatus, "", "Parent blockquote with readable paragraphs must not translate as an aggregate.");
  assert.strictEqual(summary.outerLiStatus, "", "Parent li with readable child blocks must not translate as an aggregate.");
  assert.strictEqual(summary.nestedTdStatus, "", "Parent td with readable child paragraphs must not translate as an aggregate.");
  assert.deepStrictEqual(
    summary.childDoneIds,
    ["quote-p1", "quote-p2", "outer-li-p", "inner-li-1", "inner-li-2", "td-p1", "td-p2"]
  );
  assert.strictEqual(summary.nestedTranslations, 0);
  assert.strictEqual(summary.totalTranslations, 7);
  assert.strictEqual(result.requestCount, 7);
  await page.close();
}

async function testInlineCodeNotranslateAndEmbeddedControlsExtraction(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 6,
    html: `
      <main>
        <article>
          <p id="code-para">
            Call <code>fetchData($1)</code> with <kbd>Ctrl+K</kbd> and <span translate="no">DualReadAI</span>
            <button type="button">Copy</button>
            <svg width="10" height="10"><title>IconLabel</title></svg>
            <ruby>Kanji<rt>furigana</rt><rp>(</rp></ruby>
            to load results cleanly.
          </p>
          <p id="plain-para">Ordinary prose paragraph without any inline code stays completely unchanged.</p>
        </article>
      </main>
    `
  });

  await page.evaluate(() => {
    window.__mockTranslateOverride = (text) => {
      if (text.includes("⟦KEEP_0⟧")) {
        return "调用 [KEEP_0] 配合 ⟦ KEEP_1 ⟧ 与 【KEEP_2】 加载结果。";
      }
      return `普通译文：${text}`;
    };
  });

  const result = await runTranslation(page);
  const summary = await page.evaluate(() => ({
    codeTranslation: document.getElementById("code-para").nextElementSibling?.textContent || "",
    plainTranslation: document.getElementById("plain-para").nextElementSibling?.textContent || ""
  }));

  const codeRequest = result.requestedTexts.find((text) => text.includes("⟦KEEP_0⟧")) || "";
  const plainRequest = result.requestedTexts.find((text) => text.includes("Ordinary prose paragraph")) || "";

  assert.match(codeRequest, /⟦KEEP_0⟧.*⟦KEEP_1⟧.*⟦KEEP_2⟧/);
  assert.doesNotMatch(codeRequest, /Copy|IconLabel|furigana|\(/);
  assert.strictEqual(summary.codeTranslation, "调用 fetchData($1) 配合 Ctrl+K 与 DualReadAI 加载结果。");
  assert.strictEqual(plainRequest, "Ordinary prose paragraph without any inline code stays completely unchanged.");
  assert.doesNotMatch(plainRequest, /KEEP_/);
  assert.strictEqual(summary.plainTranslation, "普通译文：Ordinary prose paragraph without any inline code stays completely unchanged.");
  await page.close();
}

async function testFlexTableCellExplanatoryTableAndMobileRowCard(browser) {
  const page = await createHarnessPage(browser, {
    viewport: { width: 390, height: 844 },
    maxElementsPerScan: 10,
    html: `
      <main>
        <table id="doc-table" style="width:100%">
          <tbody>
            <tr id="doc-row">
              <td><code>apiTimeoutMs</code></td>
              <td id="flex-td" style="display:flex;flex-direction:row;align-items:center;gap:8px">
                Controls how long the extension waits before aborting a stalled network request safely.
              </td>
            </tr>
          </tbody>
        </table>
        <div class="row" style="width:340px">
          <div class="col">
            <p id="mobile-row-card">This compact mobile card sits inside a Bootstrap row container and should still translate.</p>
            <a href="/details">Details</a>
          </div>
        </div>
      </main>
    `
  });

  const result = await runTranslation(page);
  const summary = await page.evaluate(() => ({
    flexTdParent: document.querySelector("#flex-td .llm-bilingual-translation")?.parentElement?.id || "",
    invalidTableParents: Array.from(document.querySelectorAll(".llm-bilingual-translation"))
      .filter((node) => ["TR", "TBODY", "THEAD", "TFOOT", "TABLE"].includes(node.parentElement?.tagName)).length,
    mobileCardTranslated: document.getElementById("mobile-row-card")?.dataset.llmTranslatorStatus === "done",
    codeCellTranslated: !!document.querySelector("#doc-row td:first-child .llm-bilingual-translation")
  }));

  assert.strictEqual(summary.flexTdParent, "flex-td", "display:flex td must keep translation inside the cell.");
  assert.strictEqual(summary.invalidTableParents, 0, "Translation nodes must never be inserted directly into tr/table.");
  assert.strictEqual(summary.codeCellTranslated, false, "Short code-only table cells should remain untranslated.");
  assert.strictEqual(summary.mobileCardTranslated, true, "Mobile .row card prose must not be misclassified as a dense table row.");
  assert.strictEqual(result.requestCount, 2);
  await page.close();
}

async function testOversizedNonClippedBlockSplitsIntoChunks(browser) {
  const sentences = Array.from({ length: 18 }, (_, index) => (
    `Sentence ${index + 1} explains how long non-clipped posts should split cleanly across sentence boundaries without being dropped.`
  ));
  const longText = `${sentences.slice(0, 9).join(" ")}\n\n${sentences.slice(9).join(" ")}`;

  const page = await createHarnessPage(browser, {
    maxTextLength: 600,
    maxRequestsPerPage: 10,
    maxCharsPerPage: 20000,
    html: `
      <main>
        <article>
          <div id="long-tweet" data-testid="tweetText">${longText.replace(/\n\n/g, "<br><br>")}</div>
        </article>
      </main>
    `
  });

  await page.evaluate(() => {
    window.__mockTranslateOverride = (text, index) => `[段${index + 1}]${text.slice(0, 18)}`;
  });

  const result = await runTranslation(page, 1800);
  const summary = await page.evaluate(() => {
    const tweet = document.getElementById("long-tweet");
    const nodes = document.querySelectorAll(".llm-bilingual-translation.is-done");
    return {
      status: tweet.dataset.llmTranslatorStatus || "",
      nodeCount: nodes.length,
      text: nodes[0]?.textContent || ""
    };
  });

  assert.ok(result.requestCount >= 3, `Expected oversized block to split into >= 3 chunks, got ${result.requestCount}`);
  assert.ok(result.requestedTexts.every((text) => text.length <= 600), "Each chunk request must respect maxTextLength.");
  assert.strictEqual(summary.status, "done");
  assert.strictEqual(summary.nodeCount, 1, "Chunked translation should render into a single combined translation node.");
  assert.match(summary.text, /\[段1\]/);
  assert.match(summary.text, /\[段2\]/);
  assert.match(summary.text, /\[段3\]/);
  await page.close();
}

async function testCachedRefundsBudgetAndSpaRouteResetsBudget(browser) {
  const page = await createHarnessPage(browser, {
    url: "https://spa.example.test/post/1",
    maxRequestsPerPage: 1,
    maxCharsPerPage: 1000,
    cachedResponsesRemaining: 2,
    html: `
      <main id="app">
        <article>
          <p id="cached-1">First cached paragraph hits local cache and must refund its reserved page budget.</p>
          <p id="cached-2">Second cached paragraph also hits local cache and leaves budget available for fresh content.</p>
          <p id="fresh-3">Third paragraph requires a live API call and should still succeed within maxRequestsPerPage=1.</p>
          <p id="over-budget-4">Fourth paragraph exceeds the remaining budget on the first SPA route.</p>
        </article>
      </main>
    `
  });

  const firstRoute = await runTranslation(page, 1800);
  assert.strictEqual(firstRoute.stats.cacheHits, 2, "First two paragraphs should hit cache.");
  assert.strictEqual(firstRoute.stats.apiRequested, 1, "Third paragraph should use the refunded budget slot.");
  assert.strictEqual(firstRoute.translationCount, 3, "Both cached paragraphs and one fresh paragraph should render.");
  assert.ok(firstRoute.stats.skippedBudget >= 1, "Fourth paragraph should hit route budget.");

  // 1) 模拟 SPA 路由切换（pushState + 后台 url_changed 通知），预算应重置且已断开记录被回收。
  await page.evaluate(async () => {
    window.history.pushState({}, "", "/post/2");
    document.getElementById("app").innerHTML = `
      <article>
        <p id="route2-p1">New route paragraph should translate after SPA navigation resets the page budget.</p>
      </article>
    `;
    await window.__sendContentMessage({ type: "url_changed", url: window.location.href });
  });
  await page.waitForTimeout(1000);

  const secondRoute = await page.evaluate(() => ({
    route2Status: document.getElementById("route2-p1")?.dataset.llmTranslatorStatus || "",
    route2Translation: document.querySelector("#route2-p1 + .llm-bilingual-translation.is-done")?.textContent || "",
    budgetRequests: window.__llmBilingualTranslator.budget.requests,
    recordCount: window.__llmBilingualTranslator.translationRecordsByKey.size
  }));

  assert.strictEqual(secondRoute.route2Status, "done", "New SPA route content should translate after budget reset.");
  assert.match(secondRoute.route2Translation, /测试译文/);
  assert.strictEqual(secondRoute.budgetRequests, 1, "Budget should reflect only the new SPA route.");
  assert.strictEqual(secondRoute.recordCount, 1, "Disconnected records from the previous route should be pruned.");

  // 2) 不依赖后台通知，仅靠页面 pushState + DOM 变更也应自动检测路由变化并重置预算。
  await page.evaluate(() => {
    window.history.pushState({}, "", "/post/3");
    document.getElementById("app").innerHTML = `
      <article>
        <p id="route3-p1">Third SPA route paragraph should translate purely via location change detection.</p>
      </article>
    `;
  });
  await page.waitForTimeout(1200);

  const thirdRoute = await page.evaluate(() => ({
    route3Status: document.getElementById("route3-p1")?.dataset.llmTranslatorStatus || "",
    budgetRequests: window.__llmBilingualTranslator.budget.requests
  }));
  assert.strictEqual(thirdRoute.route3Status, "done", "Direct pushState route change should also reset budget and translate.");
  assert.strictEqual(thirdRoute.budgetRequests, 1);
  await page.close();
}

async function testAutoDetectNonLatinScriptsDeltaOnlyAndDynamicFallback(browser) {
  const page = await createHarnessPage(browser, {
    sourceLanguage: "Auto detect",
    targetLanguage: "简体中文",
    deltaOnly: true,
    translateDelayMs: 120,
    html: `
      <main style="position:relative;width:1000px;height:900px">
        <p id="ru-para">Привет, это подробный обзор новой архитектуры браузерного расширения для перевода страниц.</p>
        <p id="ar-para">هذا نص عربي مفصل يوضح كيفية عمل الترجمة التلقائية للمحتوى متعدد اللغات في المتصفح.</p>
        <div id="dynamic-slot" style="position:absolute;left:12px;top:620px;width:140px"></div>
      </main>
    `
  });

  const initial = await runTranslation(page, 1200);
  assert.strictEqual(initial.translationCount, 2, "Auto detect should translate Cyrillic and Arabic with delta-only streaming.");
  assert.ok(initial.requestedTexts.some((text) => text.includes("Привет")));
  assert.ok(initial.requestedTexts.some((text) => text.includes("هذا نص عربي")));

  // 动态插入落在固定采样列缝隙中的小段落，scheduleDynamicScan 局部允许选择器兜底不应漏翻。
  await page.evaluate(() => {
    const p = document.createElement("p");
    p.id = "gap-dynamic";
    p.textContent = "A narrow dynamically inserted paragraph between fixed sample columns should still translate.";
    document.getElementById("dynamic-slot").appendChild(p);
  });
  await page.waitForTimeout(1200);

  const dynamicStatus = await page.evaluate(() => document.getElementById("gap-dynamic")?.dataset.llmTranslatorStatus || "");
  assert.strictEqual(dynamicStatus, "done", "Dynamic scan should translate nodes inserted between viewport sample columns.");
  await page.close();
}

async function testDeepDomLargePageScrollPerformance(browser) {
  const wrapDeep = (inner, depth) => {
    let html = inner;
    for (let i = 0; i < depth; i += 1) {
      html = `<div class="nest-${i}">${html}</div>`;
    }
    return html;
  };
  const cards = Array.from({ length: 500 }, (_, index) => wrapDeep(`
    <article class="deep-card" data-idx="${index}">
      <p>
        <span>Deep article paragraph ${index + 1}</span>
        <span>discusses realistic browser layout cost</span>
        <span>across deeply nested SPA wrappers</span>
        <span>and inline formatting elements.</span>
      </p>
    </article>
  `, 16)).join("");

  const page = await createHarnessPage(browser, {
    countLayoutReads: true,
    countStyleReads: true,
    countPrimaryColumnQueries: true,
    maxElementsPerScan: 12,
    html: `<main>${cards}</main>`
  });

  await runTranslation(page, 1400);

  const metrics = await page.evaluate(async () => {
    window.__rectCalls = 0;
    window.__styleCalls = 0;
    window.__primaryColumnQueries = 0;
    const beforeRequests = window.__mockItems.length;

    // 模拟已译页面上的微滚、鼠标垂直移动与高频悬停/虚拟列表样式变更。
    window.scrollBy(0, 60);
    window.dispatchEvent(new MouseEvent("mousemove", { clientY: 100 }));
    window.dispatchEvent(new MouseEvent("mousemove", { clientY: 260 }));
    const firstCard = document.querySelector(".deep-card");
    for (let step = 0; step < 30; step += 1) {
      firstCard.className = `deep-card hover-${step}`;
      firstCard.style.transform = `translateY(${step}px)`;
    }
    await new Promise((resolve) => setTimeout(resolve, 900));
    const diagnostics = await window.__sendContentMessage({ action: "get_layout_diagnostics" });
    return {
      rectCalls: window.__rectCalls,
      styleCalls: window.__styleCalls,
      primaryColumnQueries: window.__primaryColumnQueries,
      extraRequests: window.__mockItems.length - beforeRequests,
      scanP95Ms: diagnostics.performance.scanP95Ms
    };
  });

  console.log(
    `deep dom scroll perf: scanP95=${metrics.scanP95Ms}ms rects=${metrics.rectCalls} styles=${metrics.styleCalls} primaryColQueries=${metrics.primaryColumnQueries}`
  );
  assert.ok(metrics.scanP95Ms < 50, `Deep DOM scan P95 should stay under 50ms, got ${metrics.scanP95Ms}ms`);
  assert.ok(metrics.primaryColumnQueries <= 2, `getPrimaryContentColumn should be cached per epoch, got ${metrics.primaryColumnQueries} queries`);
  assert.ok(metrics.rectCalls < 500, `Deep DOM scroll+mousemove rect reads should stay bounded, got ${metrics.rectCalls}`);
  assert.ok(metrics.styleCalls < 1200, `Deep DOM scroll+mousemove style reads should stay bounded, got ${metrics.styleCalls}`);
  await page.close();
}

function parseRgbString(colorString) {
  const match = String(colorString || "").match(/rgba?\(([^)]+)\)/i);
  assert.ok(match, `expected rgb/rgba color, got ${colorString}`);
  const parts = match[1].replace(/\//g, " ").split(/[,\s]+/).filter(Boolean).map(Number);
  return { r: parts[0], g: parts[1], b: parts[2], a: parts.length >= 4 ? parts[3] : 1 };
}

function compositeOver(foreground, background) {
  const alpha = Math.max(0, Math.min(1, foreground.a ?? 1));
  return {
    r: foreground.r * alpha + background.r * (1 - alpha),
    g: foreground.g * alpha + background.g * (1 - alpha),
    b: foreground.b * alpha + background.b * (1 - alpha),
    a: 1
  };
}

function relativeLuminance(rgb) {
  const linear = [rgb.r, rgb.g, rgb.b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(fgString, bgString, baseRgb = { r: 255, g: 255, b: 255, a: 1 }) {
  const bg = compositeOver(parseRgbString(bgString), baseRgb);
  const fg = compositeOver(parseRgbString(fgString), bg);
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

async function testDarkSystemLightPageAndLightCardContrast(browser) {
  // 1) 系统暗黑模式下，未显式声明 color-scheme: dark 的默认白画布页必须判为 light，译文保持深字高对比度。
  const defaultWhitePage = await createHarnessPage(browser, {
    colorScheme: "dark",
    bodyStyle: "font:20px Arial;padding:32px",
    html: `<main><p id="plain-white">A default white canvas page without explicit background should stay light even under OS dark mode.</p></main>`
  });
  await runTranslation(defaultWhitePage);
  const whiteInfo = await defaultWhitePage.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-done");
    const style = getComputedStyle(node);
    return {
      pageTheme: document.documentElement.dataset.llmTranslatorTheme,
      localTheme: node.dataset.llmTranslatorLocalTheme,
      color: style.color,
      backgroundColor: style.backgroundColor
    };
  });
  assert.strictEqual(whiteInfo.pageTheme, "light");
  assert.strictEqual(whiteInfo.localTheme, "light");
  const whiteContrast = contrastRatio(whiteInfo.color, whiteInfo.backgroundColor, { r: 255, g: 255, b: 255, a: 1 });
  assert.ok(whiteContrast >= 7, `default light page in dark OS should have >=7:1 contrast, got ${whiteContrast.toFixed(2)}`);
  await defaultWhitePage.close();

  // 2) 系统暗黑 + 深色页面中的白色卡片：bilingual 与 translation-first（以及 loading/error）均必须覆写为深字高对比度。
  const darkPageWithWhiteCard = await createHarnessPage(browser, {
    colorScheme: "dark",
    bodyStyle: "background:#0f172a;color:#f8fafc;font:20px Arial;padding:32px",
    html: `
      <main>
        <section id="dark-card" style="background:#0f172a;color:#f8fafc;padding:20px;margin-bottom:20px">
          <p id="dark-p">This dark card keeps light translation text on a dark surface.</p>
        </section>
        <section id="light-card" style="background:#ffffff;color:#111827;padding:20px">
          <p id="light-p">This white card inside a dark page must use dark readable translation text.</p>
        </section>
      </main>
    `
  });
  await runTranslation(darkPageWithWhiteCard);

  const bilingualMetrics = await darkPageWithWhiteCard.evaluate(() => {
    const read = (selector) => {
      const node = document.querySelector(selector);
      const style = getComputedStyle(node);
      return {
        localTheme: node.dataset.llmTranslatorLocalTheme,
        color: style.color,
        backgroundColor: style.backgroundColor
      };
    };
    return {
      pageTheme: document.documentElement.dataset.llmTranslatorTheme,
      darkCard: read("#dark-card .llm-bilingual-translation.is-done"),
      lightCard: read("#light-card .llm-bilingual-translation.is-done")
    };
  });
  assert.strictEqual(bilingualMetrics.pageTheme, "dark");
  assert.strictEqual(bilingualMetrics.darkCard.localTheme, "dark");
  assert.strictEqual(bilingualMetrics.lightCard.localTheme, "light");
  assert.strictEqual(bilingualMetrics.lightCard.color, "rgb(24, 49, 83)");
  const lightCardBilingualContrast = contrastRatio(
    bilingualMetrics.lightCard.color,
    bilingualMetrics.lightCard.backgroundColor,
    { r: 255, g: 255, b: 255, a: 1 }
  );
  assert.ok(
    lightCardBilingualContrast >= 7,
    `white card in dark page (bilingual) contrast should be >=7:1, got ${lightCardBilingualContrast.toFixed(2)}`
  );
  const darkCardContrast = contrastRatio(
    bilingualMetrics.darkCard.color,
    bilingualMetrics.darkCard.backgroundColor,
    { r: 15, g: 23, b: 42, a: 1 }
  );
  assert.ok(darkCardContrast >= 7, `dark card contrast should be >=7:1, got ${darkCardContrast.toFixed(2)}`);

  // 切换到 translation-first，再核查白色卡片完成态、加载态与错误态对比度。
  await darkPageWithWhiteCard.evaluate(() => window.__sendContentMessage({
    action: "set_display_mode",
    displayMode: "translation-first"
  }));
  const tfLightMetrics = await darkPageWithWhiteCard.evaluate(() => {
    const node = document.querySelector("#light-card .llm-bilingual-translation");
    const doneStyle = getComputedStyle(node);
    const done = { color: doneStyle.color, backgroundColor: doneStyle.backgroundColor };
    node.className = "llm-bilingual-translation is-loading";
    const loadingStyle = getComputedStyle(node);
    const loading = { color: loadingStyle.color, backgroundColor: loadingStyle.backgroundColor };
    node.className = "llm-bilingual-translation is-error";
    const errorStyle = getComputedStyle(node);
    const error = { color: errorStyle.color, backgroundColor: errorStyle.backgroundColor };
    node.className = "llm-bilingual-translation is-done";
    return { done, loading, error };
  });
  const whiteBase = { r: 255, g: 255, b: 255, a: 1 };
  const tfDoneContrast = contrastRatio(tfLightMetrics.done.color, tfLightMetrics.done.backgroundColor, whiteBase);
  const tfLoadingContrast = contrastRatio(tfLightMetrics.loading.color, tfLightMetrics.loading.backgroundColor, whiteBase);
  const tfErrorContrast = contrastRatio(tfLightMetrics.error.color, tfLightMetrics.error.backgroundColor, whiteBase);
  assert.ok(tfDoneContrast >= 7, `white card translation-first done contrast should be >=7:1, got ${tfDoneContrast.toFixed(2)}`);
  assert.ok(tfLoadingContrast >= 4.5, `white card loading contrast should be >=4.5:1, got ${tfLoadingContrast.toFixed(2)}`);
  assert.ok(tfErrorContrast >= 4.5, `white card error contrast should be >=4.5:1, got ${tfErrorContrast.toFixed(2)}`);
  await darkPageWithWhiteCard.close();

  // 3) 显式声明 color-scheme: light dark + 暗黑系统：画布应识别为 dark，但深色文字的透明祖先段落推断为 light。
  const schemePage = await createHarnessPage(browser, {
    colorScheme: "dark",
    extraCss: "html { color-scheme: light dark; }",
    bodyStyle: "font:20px Arial;padding:32px",
    html: `
      <main>
        <p id="light-ink" style="color:#f8fafc">Light ink text on an explicit dark color-scheme canvas keeps dark local theme.</p>
        <p id="dark-ink" style="color:#111111">Dark ink text over a transparent surface should infer light local theme automatically.</p>
      </main>
    `
  });
  await runTranslation(schemePage);
  const schemeMetrics = await schemePage.evaluate(() => ({
    pageTheme: document.documentElement.dataset.llmTranslatorTheme,
    lightInkTheme: document.querySelector("#light-ink + .llm-bilingual-translation")?.dataset.llmTranslatorLocalTheme,
    darkInkTheme: document.querySelector("#dark-ink + .llm-bilingual-translation")?.dataset.llmTranslatorLocalTheme,
    darkInkColor: getComputedStyle(document.querySelector("#dark-ink + .llm-bilingual-translation")).color
  }));
  assert.strictEqual(schemeMetrics.pageTheme, "dark");
  assert.strictEqual(schemeMetrics.lightInkTheme, "dark");
  assert.strictEqual(schemeMetrics.darkInkTheme, "light");
  assert.strictEqual(schemeMetrics.darkInkColor, "rgb(24, 49, 83)");
  await schemePage.close();
}

async function testPageNoticeErrorIsOpaqueInLightAndDarkThemes(browser) {
  for (const scenario of [
    { name: "light", bodyStyle: "background:#ffffff;color:#111;font:20px Arial;padding:32px", expectedBg: "rgb(255, 241, 242)" },
    { name: "dark", bodyStyle: "background:#000000;color:#fff;font:20px Arial;padding:32px", expectedBg: "rgb(58, 17, 20)" }
  ]) {
    const page = await createHarnessPage(browser, {
      bodyStyle: scenario.bodyStyle,
      html: "<main><p>English content ensures content script styles are injected before page notice renders.</p></main>"
    });
    await runTranslation(page);
    await page.evaluate(() => window.__sendContentMessage({
      action: "show_page_notice",
      text: "API 请求失败：请检查设置。",
      isError: true
    }));
    await page.waitForSelector(".llm-bilingual-page-notice.is-error");
    const noticeStyle = await page.evaluate(() => {
      const notice = document.querySelector(".llm-bilingual-page-notice.is-error");
      const computed = getComputedStyle(notice);
      return {
        theme: document.documentElement.dataset.llmTranslatorTheme,
        backgroundColor: computed.backgroundColor,
        color: computed.color,
        borderLeftColor: computed.borderLeftColor
      };
    });
    const parsedBg = parseRgbString(noticeStyle.backgroundColor);
    assert.strictEqual(noticeStyle.theme, scenario.name);
    assert.strictEqual(parsedBg.a, 1, `${scenario.name} error page notice must be opaque, got ${noticeStyle.backgroundColor}`);
    assert.strictEqual(noticeStyle.backgroundColor, scenario.expectedBg);
    const ratio = contrastRatio(noticeStyle.color, noticeStyle.backgroundColor);
    assert.ok(ratio >= 4.5, `${scenario.name} error page notice contrast should be >=4.5:1, got ${ratio.toFixed(2)}`);
    await page.close();
  }
}

async function testStoppedErrorRetryStaysInteractiveAndRecoversOnRestart(browser) {
  const page = await createHarnessPage(browser, {
    failFirstTranslate: true,
    deferIntersectionObserver: true,
    html: `
      <main style="position:relative;height:2200px">
        <p id="visible-err">This visible paragraph fails once, is clicked while stopped, and must recover on restart.</p>
        <p id="offscreen-err" style="position:absolute;top:1700px;margin:0">This offscreen paragraph stays recoverable too.</p>
      </main>
    `
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-error").length === 1);

  await page.evaluate(() => window.__sendContentMessage({ action: "stop_translation" }));
  await page.click(".llm-bilingual-translation.is-error");

  const stoppedState = await page.evaluate(() => {
    const node = document.querySelector(".llm-bilingual-translation.is-error");
    return {
      text: node?.textContent || "",
      role: node?.getAttribute("role") || "",
      tabindex: node?.getAttribute("tabindex") || "",
      hasOnClick: typeof node?.onclick === "function",
      hasOnKeyDown: typeof node?.onkeydown === "function",
      sourceStatus: document.getElementById("visible-err")?.dataset.llmTranslatorStatus || ""
    };
  });
  assert.match(stoppedState.text, /已停止|开始翻译/);
  assert.strictEqual(stoppedState.role, "button", "Clicking error block while stopped must keep button role");
  assert.strictEqual(stoppedState.tabindex, "0", "Clicking error block while stopped must keep tabindex");
  assert.strictEqual(stoppedState.hasOnClick, true, "Clicking error block while stopped must preserve onclick handler");
  assert.strictEqual(stoppedState.hasOnKeyDown, true, "Clicking error block while stopped must preserve onkeydown handler");
  assert.strictEqual(stoppedState.sourceStatus, "error");

  // 重新启动翻译：应自动恢复页内已有 error 段落，不再卡死。
  await page.evaluate(() => window.__sendContentMessage({ action: "start_translation" }));
  await page.waitForFunction(() => document.querySelector("#visible-err[data-llm-translator-status='done']"));
  const recovered = await page.evaluate(async () => {
    const statsResp = await window.__sendContentMessage({ action: "get_page_stats" });
    return {
      doneCount: document.querySelectorAll("#visible-err + .llm-bilingual-translation.is-done").length,
      errorCount: document.querySelectorAll(".llm-bilingual-translation.is-error").length,
      stats: statsResp.stats
    };
  });
  assert.strictEqual(recovered.doneCount, 1);
  assert.strictEqual(recovered.errorCount, 0);
  assert.strictEqual(recovered.stats.translated, 1);
  assert.strictEqual(recovered.stats.failed, 0);

  // 再验证：重启后即使某次仍失败，交互监听仍可用，手动点击重试可恢复。
  await page.evaluate(() => {
    window.__mockTranslateFailuresRemaining = 1;
    const p = document.createElement("p");
    p.id = "second-err";
    p.textContent = "A second paragraph fails once, then stops, then fails again, then retries cleanly by click.";
    document.querySelector("main").prepend(p);
  });
  await page.waitForFunction(() => document.querySelector("#second-err[data-llm-translator-status='error']"));
  await page.evaluate(() => window.__sendContentMessage({ action: "stop_translation" }));
  await page.click("#second-err + .llm-bilingual-translation.is-error");
  await page.evaluate(() => {
    window.__mockTranslateFailuresRemaining = 1;
    return window.__sendContentMessage({ action: "start_translation" });
  });
  await page.waitForFunction(() => (
    document.querySelector("#second-err + .llm-bilingual-translation.is-error")?.textContent.includes("点击重试")
  ));
  await page.click("#second-err + .llm-bilingual-translation.is-error");
  await page.waitForFunction(() => document.querySelector("#second-err[data-llm-translator-status='done']"));
  await page.close();
}

async function testErrorRetryPreventsParentLinkNavigationAndShowsFocusRing(browser) {
  const page = await createHarnessPage(browser, {
    failFirstTranslate: true,
    html: `
      <main>
        <ul style="list-style:none;padding:0;margin:0">
          <li id="card-item-1" style="padding:12px;border:1px solid #ddd;cursor:pointer">
            <a id="card-link-1" href="#navigated-click">
              <div id="link-story-1">Clicking retry inside a clickable news or social card must never navigate the parent link.</div>
            </a>
          </li>
        </ul>
      </main>
    `
  });

  await page.evaluate(() => {
    window.__parentClickCount = 0;
    window.__parentKeydownCount = 0;
    const item = document.getElementById("card-item-1");
    const link = document.getElementById("card-link-1");
    item.addEventListener("click", () => { window.__parentClickCount += 1; });
    item.addEventListener("keydown", () => { window.__parentKeydownCount += 1; });
    link.addEventListener("click", () => { window.__parentClickCount += 1; });
  });

  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-error").length === 1);

  // 用鼠标点击错误重试块：不能冒泡到父 li / a，也不能触发 hash 跳转。
  await page.click(".llm-bilingual-translation.is-error");
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-done").length === 1);
  const clickResult = await page.evaluate(() => ({
    parentClicks: window.__parentClickCount,
    hash: window.location.hash
  }));
  assert.strictEqual(clickResult.parentClicks, 0, "Clicking error retry must stopPropagation and not trigger parent card/link handlers");
  assert.strictEqual(clickResult.hash, "", "Clicking error retry must preventDefault and not navigate parent <a>");

  // 添加第二个失败卡片，通过键盘 Tab 触发 :focus-visible 焦点环并按 Enter 重试。
  await page.evaluate(() => {
    window.__mockTranslateFailuresRemaining = 1;
    const ul = document.querySelector("ul");
    const li = document.createElement("li");
    li.id = "card-item-2";
    li.innerHTML = `<a id="card-link-2" href="#navigated-key">Keyboard retry on a failed translation block must show a focus ring and never bubble keydown.</a>`;
    li.addEventListener("keydown", () => { window.__parentKeydownCount += 1; });
    ul.appendChild(li);
  });
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-error").length === 1);

  await page.focus("#card-link-2");
  await page.keyboard.press("Tab");
  const errorFocusStyle = await page.evaluate(() => {
    const active = document.activeElement;
    const style = active ? getComputedStyle(active) : null;
    return {
      isErrorNode: !!active?.classList?.contains("is-error"),
      matchesFocusVisible: !!active?.matches?.(":focus-visible"),
      outlineStyle: style?.outlineStyle || "",
      outlineWidth: parseFloat(style?.outlineWidth || "0")
    };
  });
  assert.strictEqual(errorFocusStyle.isErrorNode, true);
  assert.strictEqual(errorFocusStyle.matchesFocusVisible, true);
  assert.notStrictEqual(errorFocusStyle.outlineStyle, "none");
  assert.ok(errorFocusStyle.outlineWidth >= 2, `Error focus ring should be >= 2px, got ${errorFocusStyle.outlineWidth}`);

  await page.evaluate(() => {
    window.__parentKeydownCount = 0;
  });
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-error").length === 0);
  const keyResult = await page.evaluate(() => ({
    parentKeydowns: window.__parentKeydownCount,
    hash: window.location.hash
  }));
  assert.strictEqual(keyResult.parentKeydowns, 0, "Keydown Enter on error retry must stopPropagation");
  assert.strictEqual(keyResult.hash, "", "Keydown Enter on error retry must prevent parent navigation");

  // 验证划词浮窗按钮 :focus-visible 焦点环。
  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 1,
    originalText: "Focus test.",
    translatedText: "焦点测试。"
  }));
  await page.waitForSelector(".llm-bilingual-selection-card");
  await page.locator(".llm-bilingual-selection-card [data-action='copy']").focus();
  await page.keyboard.press("Tab");
  const buttonFocusStyle = await page.evaluate(() => {
    const active = document.activeElement;
    const style = active ? getComputedStyle(active) : null;
    return {
      isCloseBtn: active?.dataset?.action === "close",
      matchesFocusVisible: !!active?.matches?.(":focus-visible"),
      outlineStyle: style?.outlineStyle || "",
      outlineWidth: parseFloat(style?.outlineWidth || "0")
    };
  });
  assert.strictEqual(buttonFocusStyle.isCloseBtn, true);
  assert.strictEqual(buttonFocusStyle.matchesFocusVisible, true);
  assert.notStrictEqual(buttonFocusStyle.outlineStyle, "none");
  assert.ok(buttonFocusStyle.outlineWidth >= 2, `Selection card button focus ring should be >= 2px, got ${buttonFocusStyle.outlineWidth}`);

  await page.close();
}

async function testSelectionCardMultilinePositionRequestIdAndFallbackCopy(browser) {
  const page = await createHarnessPage(browser, {
    viewport: { width: 900, height: 640 },
    bodyStyle: "margin:0;padding:24px;font:18px/1.6 Arial",
    html: `
      <main>
        <p id="multiline-top" style="width:260px;margin:20px 0 0 40px">
          Line one starts a long multi-line selection that wraps cleanly onto line two, line three, and line four so the floating card must clear the full bounding box.
        </p>
        <div style="height:260px"></div>
        <p id="multiline-bottom" style="width:260px;margin:0 0 0 40px">
          Bottom multi-line selection near the lower edge of the viewport must flip the floating card above line one without covering the selected text.
        </p>
      </main>
    `
  });

  // 1) 多行选区包围盒定位：loading 与长译文 done 均不得覆盖第 2 行起正文，也不得骤跳右下角。
  await selectTextInElement(page, "#multiline-top");
  const topSelectionRect = await page.evaluate(() => {
    const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height };
  });
  assert.ok(topSelectionRect.height >= 80, `Expected multi-line selection height >= 80px, got ${topSelectionRect.height}`);

  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 1,
    originalText: "Line one starts a long multi-line selection.",
    loading: true
  }));
  await page.waitForSelector(".llm-bilingual-selection-card.is-loading");
  const loadingLayout = await page.locator(".llm-bilingual-selection-card").evaluate((card) => {
    const rect = card.getBoundingClientRect();
    return {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      rightStyle: card.style.right,
      bottomStyle: card.style.bottom
    };
  });
  assert.ok(
    loadingLayout.top >= topSelectionRect.bottom - 1,
    `Loading card must sit below full multi-line selection (${topSelectionRect.bottom}), got top=${loadingLayout.top}`
  );
  assert.strictEqual(loadingLayout.rightStyle, "auto");
  assert.strictEqual(loadingLayout.bottomStyle, "auto");

  const longTranslation = Array.from({ length: 10 }, (_, idx) => (
    `第 ${idx + 1} 段较长译文内容，用来验证高度变大后浮窗仍锚定在选区附近且绝不会骤跳到屏幕右下角。`
  )).join("\n");
  await page.evaluate((translatedText) => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 1,
    originalText: "Line one starts a long multi-line selection.",
    translatedText
  }), longTranslation);
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-selection-card.is-loading").length === 0);
  const doneLayout = await page.locator(".llm-bilingual-selection-card").evaluate((card) => {
    const rect = card.getBoundingClientRect();
    return {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      rightStyle: card.style.right,
      bottomStyle: card.style.bottom
    };
  });
  const overlapsTopSelection = !(doneLayout.top >= topSelectionRect.bottom - 1 || doneLayout.bottom <= topSelectionRect.top + 1);
  assert.strictEqual(overlapsTopSelection, false, `Done card must not cover multi-line selection: sel=${JSON.stringify(topSelectionRect)}, card=${JSON.stringify(doneLayout)}`);
  assert.strictEqual(doneLayout.rightStyle, "auto", "Done card must not jump to bottom-right fallback");
  assert.strictEqual(doneLayout.bottomStyle, "auto", "Done card must not jump to bottom-right fallback");
  assert.ok(Math.abs(doneLayout.left - loadingLayout.left) <= 2, "Done card should stay horizontally anchored near selection");

  // 视口底部的多行选区：应自动向上翻转到选区上方，不遮挡选区。
  await selectTextInElement(page, "#multiline-bottom");
  const bottomSelectionRect = await page.evaluate(() => {
    const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, left: rect.left, height: rect.height };
  });
  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 2,
    originalText: "Bottom multi-line selection.",
    translatedText: "底部选区译文，应翻转到选区上方显示。"
  }));
  await page.waitForSelector(".llm-bilingual-selection-card");
  const flippedLayout = await page.locator(".llm-bilingual-selection-card").evaluate((card) => {
    const rect = card.getBoundingClientRect();
    return { top: rect.top, bottom: rect.bottom, rightStyle: card.style.right, bottomStyle: card.style.bottom };
  });
  assert.ok(
    flippedLayout.bottom <= bottomSelectionRect.top + 1,
    `Bottom selection card should flip above selection (${bottomSelectionRect.top}), got bottom=${flippedLayout.bottom}`
  );
  assert.strictEqual(flippedLayout.rightStyle, "auto");
  assert.strictEqual(flippedLayout.bottomStyle, "auto");

  // 2) requestId 关闭防重弹 & 过期旧请求不覆盖新选区。
  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 10,
    originalText: "Request ten is loading.",
    loading: true
  }));
  await page.waitForSelector(".llm-bilingual-selection-card.is-loading");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-selection-card").length === 0);

  const dismissedResp = await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 10,
    originalText: "Request ten is loading.",
    translatedText: "已关闭请求的迟到译文。"
  }));
  assert.strictEqual(dismissedResp.ignored, true);
  assert.strictEqual(await page.locator(".llm-bilingual-selection-card").count(), 0, "Dismissed selection request must not reopen card");

  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 11,
    originalText: "Older slow selection.",
    loading: true
  }));
  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 12,
    originalText: "Newer fast selection.",
    loading: true
  }));
  await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 12,
    originalText: "Newer fast selection.",
    translatedText: "最新选区的译文。"
  }));
  const staleResp = await page.evaluate(() => window.__sendContentMessage({
    action: "show_selection_translation",
    requestId: 11,
    originalText: "Older slow selection.",
    translatedText: "过期旧选区的迟到译文。"
  }));
  assert.strictEqual(staleResp.ignored, true);
  const visibleCardText = await page.locator(".llm-bilingual-selection-card").innerText();
  assert.ok(visibleCardText.includes("最新选区的译文。"));
  assert.ok(!visibleCardText.includes("过期旧选区"));

  // 3) HTTP 页面无 navigator.clipboard 时降级 execCommand("copy")，且双方均失败时显式报复制失败。
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    window.__execCommandCopies = [];
    window.__execCommandShouldSucceed = true;
    document.execCommand = (command) => {
      if (command !== "copy") return false;
      window.__execCommandCopies.push(document.activeElement?.value || "");
      return window.__execCommandShouldSucceed;
    };
  });
  await page.click(".llm-bilingual-selection-card [data-action='copy']");
  await page.waitForFunction(() => document.querySelector(".llm-bilingual-selection-card__status")?.textContent.includes("已复制"));
  const fallbackCopied = await page.evaluate(() => window.__execCommandCopies);
  assert.deepStrictEqual(fallbackCopied, ["最新选区的译文。"]);

  await page.evaluate(() => {
    window.__execCommandShouldSucceed = false;
  });
  await page.click(".llm-bilingual-selection-card [data-action='copy']");
  await page.waitForFunction(() => document.querySelector(".llm-bilingual-selection-card [data-action='copy']")?.textContent === "复制失败");
  const failedStatus = await page.locator(".llm-bilingual-selection-card__status").textContent();
  assert.match(failedStatus, /复制失败/);

  // navigator.clipboard.writeText 抛错时同样自动降级到 execCommand("copy")。
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        async writeText() {
          throw new Error("NotAllowedError");
        }
      }
    });
    window.__execCommandShouldSucceed = true;
  });
  await page.click(".llm-bilingual-selection-card [data-action='copy']");
  await page.waitForFunction(() => document.querySelector(".llm-bilingual-selection-card__status")?.textContent.includes("已复制"));
  assert.strictEqual(await page.evaluate(() => window.__execCommandCopies.length), 3);

  await page.close();
}

async function testTranslationFirstHiddenRestoresOpacityAndHostCssIsolation(browser) {
  const page = await createHarnessPage(browser, {
    displayMode: "translation-first",
    extraCss: `
      #aggressive-host {
        text-transform: uppercase;
        letter-spacing: 6px;
        text-indent: 40px;
        text-decoration: underline;
        text-shadow: 2px 2px 4px rgba(255, 0, 0, 0.8);
      }
      #aggressive-host * {
        text-decoration: underline;
      }
    `,
    html: `
      <main id="aggressive-host">
        <p id="styled-story">This host container applies aggressive typography styles that must not leak into translations.</p>
      </main>
    `
  });

  await runTranslation(page);

  const visibleState = await page.evaluate(() => {
    const source = document.getElementById("styled-story");
    const translation = document.querySelector(".llm-bilingual-translation.is-done");
    const tStyle = getComputedStyle(translation);
    return {
      sourceOpacity: getComputedStyle(source).opacity,
      textTransform: tStyle.textTransform,
      letterSpacing: tStyle.letterSpacing,
      textIndent: tStyle.textIndent,
      textDecorationLine: tStyle.textDecorationLine,
      textShadow: tStyle.textShadow,
      boxSizing: tStyle.boxSizing,
      overflowWrap: tStyle.overflowWrap
    };
  });

  assert.strictEqual(visibleState.sourceOpacity, "0.52");
  assert.strictEqual(visibleState.textTransform, "none");
  assert.strictEqual(visibleState.letterSpacing, "normal");
  assert.strictEqual(visibleState.textIndent, "0px");
  assert.strictEqual(visibleState.textDecorationLine, "none");
  assert.strictEqual(visibleState.textShadow, "none");
  assert.strictEqual(visibleState.boxSizing, "border-box");
  assert.strictEqual(visibleState.overflowWrap, "anywhere");

  // 译文优先模式下隐藏译文：原文必须立即恢复 100% 不透明。
  await page.evaluate(() => window.__sendContentMessage({ action: "set_translation_visibility", visible: false }));
  const hiddenState = await page.evaluate(() => ({
    sourceOpacity: getComputedStyle(document.getElementById("styled-story")).opacity,
    translationDisplay: getComputedStyle(document.querySelector(".llm-bilingual-translation.is-done")).display
  }));
  assert.strictEqual(hiddenState.translationDisplay, "none");
  assert.strictEqual(hiddenState.sourceOpacity, "1", "Hiding translations in translation-first mode must restore source opacity to 1");

  // 再次显示译文：原文恢复 0.52 弱化态（等待 160ms 透明度过渡完成）。
  await page.evaluate(() => window.__sendContentMessage({ action: "set_translation_visibility", visible: true }));
  await page.waitForFunction(() => getComputedStyle(document.getElementById("styled-story")).opacity === "0.52");
  const restoredOpacity = await page.evaluate(() => getComputedStyle(document.getElementById("styled-story")).opacity);
  assert.strictEqual(restoredOpacity, "0.52");

  await page.close();
}

async function testStorageOnChangedHotSyncsPageSettings(browser) {
  const enLocaleMessages = JSON.parse(
    fs.readFileSync(path.join(extensionDir, "_locales", "en", "messages.json"), "utf8")
  );
  const page = await createHarnessPage(browser, {
    displayMode: "bilingual",
    maxConcurrentBatches: 1,
    translateDelayMs: 320,
    uiLanguage: "zh_CN",
    sourceLanguage: "English",
    targetLanguage: "简体中文",
    localeMessages: { en: enLocaleMessages },
    html: `
      <main id="sync-main">
        <p id="p1">First paragraph starts under concurrency one before settings hot-sync raises the limit.</p>
        <p id="p2">Second paragraph waits in queue until maxConcurrentBatches increases via storage change.</p>
        <p id="p3">Third paragraph also benefits from live concurrency synchronization without page reload.</p>
        <p id="p4">Fourth paragraph completes the initial English set cleanly.</p>
      </main>
    `
  });

  // 1) 启动翻译（初始并发 1，模式 bilingual），在队列排队期间触发 storage.onChanged 同步 displayMode、maxConcurrentBatches 与 uiLanguage。
  await page.evaluate(() => window.__sendContentMessage({ action: "start_translation" }));
  await page.waitForTimeout(40);
  const beforeSync = await page.evaluate(() => ({
    mode: document.documentElement.dataset.llmTranslatorMode,
    maxConcurrent: window.__maxConcurrentStreamRequests
  }));
  assert.strictEqual(beforeSync.mode, "bilingual");
  assert.strictEqual(beforeSync.maxConcurrent, 1);

  await page.evaluate(() => {
    window.__emitStorageChange({
      displayMode: { oldValue: "bilingual", newValue: "translation-first" },
      maxConcurrentBatches: { oldValue: 1, newValue: 3 },
      uiLanguage: { oldValue: "zh_CN", newValue: "en" }
    });
  });

  await page.waitForFunction(() => window.__maxConcurrentStreamRequests >= 2);
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-done").length === 4);

  const syncedState = await page.evaluate(async () => {
    const statsResp = await window.__sendContentMessage({ action: "get_page_stats" });
    await window.__sendContentMessage({
      action: "show_selection_translation",
      requestId: 1,
      originalText: "Synced locale check.",
      translatedText: "语言同步检查。"
    });
    const card = document.querySelector(".llm-bilingual-selection-card");
    return {
      mode: document.documentElement.dataset.llmTranslatorMode,
      statsMode: statsResp.stats.displayMode,
      maxConcurrent: window.__maxConcurrentStreamRequests,
      cardTitle: card?.querySelector("[data-role='title']")?.textContent || "",
      copyText: card?.querySelector("[data-action='copy']")?.textContent || "",
      closeText: card?.querySelector("[data-action='close']")?.textContent || ""
    };
  });
  assert.strictEqual(syncedState.mode, "translation-first");
  assert.strictEqual(syncedState.statsMode, "translation-first");
  assert.ok(syncedState.maxConcurrent >= 2, `Expected live concurrency ramp-up >= 2, got ${syncedState.maxConcurrent}`);
  assert.strictEqual(syncedState.cardTitle, "Selected text translation");
  assert.strictEqual(syncedState.copyText, "Copy translation");
  assert.strictEqual(syncedState.closeText, "Close");

  // 2) 热同步 sourceLanguage / targetLanguage 后，新增日文段落自动按新语言方向翻译。
  await page.evaluate(() => {
    window.__emitStorageChange({
      sourceLanguage: { oldValue: "English", newValue: "Japanese" },
      targetLanguage: { oldValue: "简体中文", newValue: "English" }
    });
    const jp = document.createElement("p");
    jp.id = "ja-after-sync";
    jp.textContent = "これは設定のリアルタイム同期後に追加された日本語の段落です。翻訳されるべきです。";
    document.getElementById("sync-main").appendChild(jp);
  });
  await page.waitForFunction(() => document.getElementById("ja-after-sync")?.dataset.llmTranslatorStatus === "done", { timeout: 4000 });
  const requestedJapanese = await page.evaluate(() => (
    window.__mockItems.some((item) => item.includes("リアルタイム同期"))
  ));
  assert.strictEqual(requestedJapanese, true, "Updated sourceLanguage/targetLanguage via storage.onChanged should translate newly added Japanese text");

  await page.close();
}

async function testClearTranslationsAllowsImmediateRetranslationWithoutReload(browser) {
  const page = await createHarnessPage(browser, {
    html: `
      <main>
        <article>
          <p id="clear-p1">First paragraph explains why clearing translations must also purge element WeakMap records.</p>
          <p id="clear-p2">Second paragraph verifies starting translation again re-renders every paragraph without reloading.</p>
        </article>
      </main>
    `
  });

  const firstRun = await runTranslation(page);
  assert.strictEqual(firstRun.translationCount, 2);
  assert.strictEqual(firstRun.requestCount, 2);

  await page.evaluate(() => window.__sendContentMessage({ action: "clear_translation" }));
  const clearedState = await page.evaluate(() => ({
    translationNodes: document.querySelectorAll(".llm-bilingual-translation").length,
    markedIds: document.querySelectorAll("[data-llm-translator-id]").length,
    markedStatuses: document.querySelectorAll("[data-llm-translator-status]").length,
    ariaDescribedByCount: document.querySelectorAll("[aria-describedby]").length,
    recordMapSize: window.__llmBilingualTranslator.translationRecordsByKey.size
  }));
  assert.strictEqual(clearedState.translationNodes, 0);
  assert.strictEqual(clearedState.markedIds, 0);
  assert.strictEqual(clearedState.markedStatuses, 0);
  assert.strictEqual(clearedState.ariaDescribedByCount, 0);
  assert.strictEqual(clearedState.recordMapSize, 0);

  // 不刷新页面直接再次点击“开始翻译”，所有曾译段落必须立即重翻并重新挂载译文节点。
  await page.evaluate(() => window.__sendContentMessage({ action: "start_translation" }));
  await page.waitForFunction(() => document.querySelectorAll(".llm-bilingual-translation.is-done").length === 2, { timeout: 4000 });
  const secondRun = await page.evaluate(() => ({
    p1Status: document.getElementById("clear-p1")?.dataset.llmTranslatorStatus || "",
    p2Status: document.getElementById("clear-p2")?.dataset.llmTranslatorStatus || "",
    p1NodeText: document.querySelector("#clear-p1 + .llm-bilingual-translation.is-done")?.textContent || "",
    p2NodeText: document.querySelector("#clear-p2 + .llm-bilingual-translation.is-done")?.textContent || "",
    totalNodes: document.querySelectorAll(".llm-bilingual-translation.is-done").length,
    totalRequests: window.__mockItems.length
  }));
  assert.strictEqual(secondRun.p1Status, "done");
  assert.strictEqual(secondRun.p2Status, "done");
  assert.match(secondRun.p1NodeText, /测试译文/);
  assert.match(secondRun.p2NodeText, /测试译文/);
  assert.strictEqual(secondRun.totalNodes, 2);
  assert.strictEqual(secondRun.totalRequests, 4, "Retranslating after clear must issue fresh translation requests for previously cleared paragraphs.");

  await page.close();
}

async function testSignificantScrollTranslatesSamplingGapsWhileMicroScrollStaysCheap(browser) {
  // 1) 首屏启动后立即触发微滚与 mousemove，不得误取消首屏 deferFullScan 导致采样缝隙漏翻。
  const firstScreenPage = await createHarnessPage(browser, {
    viewport: { width: 1000, height: 800 },
    maxElementsPerScan: 12,
    bodyStyle: "margin:0;font:16px/1.4 Arial",
    html: `
      <main style="position:relative;width:1000px;height:1600px">
        <p id="top-wide" style="width:760px;margin:24px auto">
          Opening paragraph sits squarely across the central viewport sample points at the top of the document.
        </p>
        <p id="gap-left" style="position:absolute;left:12px;top:360px;width:180px;margin:0">
          Narrow first-screen sidebar prose sits completely outside the fixed sample columns and relies on deferFullScan.
        </p>
        <p id="bottom-wide" style="position:absolute;left:120px;top:620px;width:760px;margin:0">
          Lower visible paragraph ensures initial sampling already finds candidates before deferFullScan runs.
        </p>
      </main>
    `
  });

  await firstScreenPage.evaluate(async () => {
    await window.__sendContentMessage({ action: "start_translation" });
    // 在 2 帧 deferFullScan 尚未触发前发起微滚（20px < 阈值）与 mousemove，不应取消首屏补扫。
    window.scrollBy(0, 20);
    window.dispatchEvent(new MouseEvent("mousemove", { clientY: 120 }));
    window.dispatchEvent(new MouseEvent("mousemove", { clientY: 280 }));
  });
  await firstScreenPage.waitForFunction(
    () => document.getElementById("gap-left")?.dataset.llmTranslatorStatus === "done",
    { timeout: 4000 }
  );
  assert.strictEqual(
    await firstScreenPage.evaluate(() => document.getElementById("gap-left")?.dataset.llmTranslatorStatus || ""),
    "done",
    "Micro-scroll and mousemove right after start_translation must not cancel initial deferFullScan."
  );
  await firstScreenPage.close();

  // 2) 模拟 Hacker News 30 条列表 + 真实向下滚屏大位移：新视口全部条目（含采样缝隙）100% 翻译，随后微滚/悬停保持低开销。
  const hnRows = Array.from({ length: 30 }, (_, index) => {
    const rank = index + 1;
    return `
      <tr class="athing" id="story-${rank}">
        <td align="right" class="title" style="width:28px"><span class="rank">${rank}.</span></td>
        <td class="title" id="hn-title-${rank}" style="padding:8px 4px">
          <span class="titleline">
            <a href="https://example.test/story-${rank}">
              Hacker News story number ${rank} explores compiler optimizations and browser scheduling internals
            </a>
          </span>
        </td>
      </tr>
      <tr>
        <td></td>
        <td class="subtext" style="font-size:12px;color:#666;padding-bottom:8px">
          ${100 + rank} points by author${rank} 2 hours ago | ${10 + rank} comments
        </td>
      </tr>
    `;
  }).join("");

  const hnPage = await createHarnessPage(browser, {
    viewport: { width: 1200, height: 800 },
    maxElementsPerScan: 20,
    maxRequestsPerPage: 80,
    countLayoutReads: true,
    countStyleReads: true,
    countTreeWalker: true,
    bodyStyle: "margin:0;padding:12px;font:15px/1.35 Arial",
    html: `<main><table id="hnmain" style="width:100%"><tbody>${hnRows}</tbody></table></main>`
  });

  await runTranslation(hnPage, 1000);
  await hnPage.evaluate(() => window.scrollBy(0, Math.round(window.innerHeight * 0.95)));
  await hnPage.waitForTimeout(900);
  await hnPage.evaluate(() => window.scrollBy(0, Math.round(window.innerHeight * 0.95)));
  await hnPage.waitForTimeout(900);

  const hnCoverage = await hnPage.evaluate(() => {
    const visibleTitles = Array.from(document.querySelectorAll("td[id^='hn-title-']")).filter((cell) => {
      const rect = cell.getBoundingClientRect();
      return rect.bottom >= 0 && rect.top <= window.innerHeight;
    });
    const missedVisible = visibleTitles
      .filter((cell) => cell.dataset.llmTranslatorStatus !== "done")
      .map((cell) => cell.id);
    const totalDone = document.querySelectorAll("td[id^='hn-title-'][data-llm-translator-status='done']").length;
    return {
      visibleCount: visibleTitles.length,
      missedVisible,
      totalDone
    };
  });
  assert.ok(hnCoverage.visibleCount >= 4, `Expected visible HN stories after scroll, got ${hnCoverage.visibleCount}`);
  assert.deepStrictEqual(hnCoverage.missedVisible, [], "All visible HN stories after significant scroll must be translated without sampling gaps.");
  assert.ok(hnCoverage.totalDone >= 25, `Expected nearly all 30 HN stories translated across scroll, got ${hnCoverage.totalDone}`);

  // 滚屏补扫完成后在同一区域执行微滚（50px < 阈值）+ mousemove，不应触发 TreeWalker 或高额布局读取。
  const microMetrics = await hnPage.evaluate(async () => {
    window.__rectCalls = 0;
    window.__styleCalls = 0;
    window.__treeWalkerNextCalls = 0;
    window.scrollBy(0, 50);
    window.dispatchEvent(new MouseEvent("mousemove", { clientY: 140 }));
    window.dispatchEvent(new MouseEvent("mousemove", { clientY: 320 }));
    await new Promise((resolve) => setTimeout(resolve, 700));
    return {
      rectCalls: window.__rectCalls,
      styleCalls: window.__styleCalls,
      treeWalkerNextCalls: window.__treeWalkerNextCalls
    };
  });
  assert.strictEqual(microMetrics.treeWalkerNextCalls, 0);
  assert.ok(microMetrics.rectCalls < 400, `Micro-scroll rect reads should stay bounded, got ${microMetrics.rectCalls}`);
  assert.ok(microMetrics.styleCalls < 800, `Micro-scroll style reads should stay bounded, got ${microMetrics.styleCalls}`);

  await hnPage.close();
}

async function testTightNestedListsAndUntranslatableSemanticChildren(browser) {
  const page = await createHarnessPage(browser, {
    maxElementsPerScan: 24,
    html: `
      <main>
        <ul id="tight-list">
          <li id="tight-parent">
            Parent tight list item explains the high-level architecture before listing nested sub-items.
            <ul id="tight-sublist">
              <li id="tight-child-1">First nested child item explains streaming token buffering in detail.</li>
              <li id="tight-child-2">
                Second nested child item introduces another nested ordered list level.
                <ol id="tight-grandlist">
                  <li id="tight-grandchild">Grandchild ordered item confirms multi-level tight lists translate independently.</li>
                </ol>
              </li>
            </ul>
          </li>
        </ul>
        <blockquote id="bq-with-zh-child">
          This English blockquote contains meaningful prose that must not be suppressed by a Chinese citation paragraph.
          <p id="bq-zh-child">中文出处标注与参考说明</p>
        </blockquote>
        <table><tbody><tr>
          <td id="td-with-short-link-child">
            This explanatory table cell describes the configuration option thoroughly alongside a short link note.
            <p id="td-short-link-child"><a href="/docs">See docs</a></p>
          </td>
        </tr></tbody></table>
      </main>
    `
  });

  const result = await runTranslation(page);
  const summary = await page.evaluate(() => {
    const parentLi = document.getElementById("tight-parent");
    const sublist = document.getElementById("tight-sublist");
    const parentTrans = Array.from(parentLi.children).find((el) => el.classList.contains("llm-bilingual-translation"));
    const child2 = document.getElementById("tight-child-2");
    const grandlist = document.getElementById("tight-grandlist");
    const child2Trans = Array.from(child2.children).find((el) => el.classList.contains("llm-bilingual-translation"));
    return {
      tightParentStatus: parentLi.dataset.llmTranslatorStatus || "",
      tightChild1Status: document.getElementById("tight-child-1").dataset.llmTranslatorStatus || "",
      tightChild2Status: child2.dataset.llmTranslatorStatus || "",
      tightGrandchildStatus: document.getElementById("tight-grandchild").dataset.llmTranslatorStatus || "",
      parentTransText: parentTrans?.textContent || "",
      parentTransBeforeSublist: !!(parentTrans && sublist && (parentTrans.compareDocumentPosition(sublist) & Node.DOCUMENT_POSITION_FOLLOWING)),
      child2TransBeforeGrandlist: !!(child2Trans && grandlist && (child2Trans.compareDocumentPosition(grandlist) & Node.DOCUMENT_POSITION_FOLLOWING)),
      bqStatus: document.getElementById("bq-with-zh-child").dataset.llmTranslatorStatus || "",
      bqZhChildStatus: document.getElementById("bq-zh-child").dataset.llmTranslatorStatus || "",
      tdStatus: document.getElementById("td-with-short-link-child").dataset.llmTranslatorStatus || "",
      tdShortLinkChildStatus: document.getElementById("td-short-link-child").dataset.llmTranslatorStatus || "",
      totalTranslations: document.querySelectorAll(".llm-bilingual-translation.is-done").length
    };
  });

  assert.strictEqual(summary.tightParentStatus, "done", "Tight nested parent <li> must translate.");
  assert.strictEqual(summary.tightChild1Status, "done", "Tight nested child <li> must translate.");
  assert.strictEqual(summary.tightChild2Status, "done", "Tight nested middle <li> must translate.");
  assert.strictEqual(summary.tightGrandchildStatus, "done", "Tight nested grandchild <li> must translate.");
  assert.strictEqual(summary.parentTransBeforeSublist, true, "Parent <li> translation must be inserted before its direct child <ul>.");
  assert.strictEqual(summary.child2TransBeforeGrandlist, true, "Middle <li> translation must be inserted before its direct child <ol>.");
  assert.doesNotMatch(summary.parentTransText, /streaming token buffering/, "Parent <li> extraction must skip nested <ul>/<li> text.");
  assert.strictEqual(summary.bqStatus, "done", "Blockquote with untranslatable target-language child must still translate.");
  assert.strictEqual(summary.bqZhChildStatus, "", "Target-language child inside blockquote must stay untranslated.");
  assert.strictEqual(summary.tdStatus, "done", "Table cell with short-link child must still translate.");
  assert.strictEqual(summary.tdShortLinkChildStatus, "", "Short-link child inside table cell must stay untranslated.");
  assert.strictEqual(summary.totalTranslations, 6);
  assert.strictEqual(result.requestCount, 6);

  await page.close();
}

async function testInitiallyHiddenAccordionRefreshesTextCacheOnFirstExpand(browser) {
  const page = await createHarnessPage(browser, {
    extraCss: `.is-collapsed { display: none; }`,
    html: `
      <main>
        <p id="visible-intro">Visible introduction paragraph starts translation while accordion panels remain collapsed.</p>
        <section id="accordion-section" class="is-collapsed">
          <p id="accordion-body">This initially collapsed accordion section becomes visible on first user expansion and must translate.</p>
        </section>
        <blockquote id="accordion-quote">
          <p id="accordion-quote-child" class="is-collapsed">Hidden nested blockquote child must invalidate parent semantic child cache on first reveal.</p>
        </blockquote>
        <div id="accordion-tabpanel" role="tabpanel" class="is-collapsed">
          <p id="accordion-tab-body">Initially hidden ARIA tabpanel content should also translate immediately when revealed.</p>
        </div>
      </main>
    `
  });

  const initial = await runTranslation(page);
  assert.strictEqual(initial.translationCount, 1);

  // 首次展开初始隐藏面板（这些目标从未经历“显 -> 隐”，不在 previouslyHiddenAttributeTargets 中）。
  await page.evaluate(() => {
    document.getElementById("accordion-section").classList.remove("is-collapsed");
    document.getElementById("accordion-quote-child").classList.remove("is-collapsed");
    document.getElementById("accordion-tabpanel").classList.remove("is-collapsed");
  });

  await page.waitForFunction(() => (
    document.getElementById("accordion-body")?.dataset.llmTranslatorStatus === "done"
    && document.getElementById("accordion-quote-child")?.dataset.llmTranslatorStatus === "done"
    && document.getElementById("accordion-tab-body")?.dataset.llmTranslatorStatus === "done"
  ), { timeout: 4000 });

  const afterExpand = await page.evaluate(() => ({
    sectionStatus: document.getElementById("accordion-body")?.dataset.llmTranslatorStatus || "",
    quoteChildStatus: document.getElementById("accordion-quote-child")?.dataset.llmTranslatorStatus || "",
    quoteParentStatus: document.getElementById("accordion-quote")?.dataset.llmTranslatorStatus || "",
    tabBodyStatus: document.getElementById("accordion-tab-body")?.dataset.llmTranslatorStatus || "",
    totalDone: document.querySelectorAll(".llm-bilingual-translation.is-done").length
  }));
  assert.strictEqual(afterExpand.sectionStatus, "done");
  assert.strictEqual(afterExpand.quoteChildStatus, "done");
  assert.strictEqual(afterExpand.quoteParentStatus, "", "Parent blockquote should defer to newly revealed child paragraph.");
  assert.strictEqual(afterExpand.tabBodyStatus, "done");
  assert.strictEqual(afterExpand.totalDone, 4);

  await page.close();
}

async function testNoSpaceCjkChunkingAndTruncationPreservesKeepPlaceholderPrefix(browser) {
  const prefixJapanese = "あ".repeat(198);
  const clippedPrefixJapanese = "う".repeat(198);
  const suffixJapanese = "い".repeat(160);
  const page = await createHarnessPage(browser, {
    sourceLanguage: "Japanese",
    targetLanguage: "简体中文",
    maxTextLength: 200,
    maxRequestsPerPage: 10,
    maxCharsPerPage: 20000,
    html: `
      <main>
        <article>
          <p id="cjk-chunked">${prefixJapanese}<code>SymbolAlpha()</code>${suffixJapanese}</p>
          <p id="cjk-clipped" style="max-height:36px;overflow:hidden;line-height:24px">${clippedPrefixJapanese}<code>SymbolBeta()</code>${suffixJapanese}</p>
        </article>
      </main>
    `
  });

  await page.evaluate(() => {
    window.__mockTranslateOverride = (text) => `译文:${text}`;
  });

  const result = await runTranslation(page, 1800);
  const summary = await page.evaluate(() => ({
    chunkedText: document.querySelector("#cjk-chunked + .llm-bilingual-translation.is-done")?.textContent || "",
    clippedText: document.querySelector("#cjk-clipped + .llm-bilingual-translation.is-done")?.textContent || "",
    requestedTexts: window.__mockItems.slice()
  }));

  // 切块点（200）恰好落在 ⟦KEEP_0⟧（位于索引 198..206）的 "⟦K" 前缀内部：绝不能劈开占位符。
  const brokenRequests = summary.requestedTexts.filter((text) => (
    /⟦(?:K(?:E(?:E(?:P(?:_\d*)?)?)?)?)?$/.test(text)
    || /^(?:K?E?E?P?_\d+|E?E?P?_\d+|E?P?_\d+|P?_\d+|_\d+|\d+)⟧/.test(text)
  ));
  assert.deepStrictEqual(
    brokenRequests,
    [],
    `No chunk or truncated request may split a ⟦KEEP_N⟧ placeholder prefix, got: ${JSON.stringify(summary.requestedTexts)}`
  );
  assert.ok(
    summary.requestedTexts.some((text) => text.includes("⟦KEEP_0⟧")),
    "Chunked CJK text must preserve an intact ⟦KEEP_0⟧ placeholder."
  );
  assert.ok(
    summary.requestedTexts.includes(clippedPrefixJapanese),
    "Clipped CJK block should truncate cleanly right before ⟦KEEP_0⟧ without leaving a partial prefix."
  );
  assert.ok(summary.chunkedText.includes("SymbolAlpha()"), "Restored chunked translation must contain SymbolAlpha().");
  assert.doesNotMatch(summary.chunkedText, /⟦|⟧|KEEP_/, "Restored chunked translation must not leak placeholder fragments.");
  assert.ok(summary.clippedText.includes("ううう"), "Clipped CJK block must render its truncated translation.");
  assert.doesNotMatch(summary.clippedText, /⟦|⟧|KEEP_/, "Truncated clipped translation must not leak partial placeholder prefixes.");
  assert.ok(result.requestCount >= 3, `Expected >= 3 requests (2+ chunks + 1 clipped), got ${result.requestCount}`);

  await page.close();
}

async function testCompactAbsoluteAndEllipsisTableCellAvoidsOverlapAndShortLinkMistranslation(browser) {
  const page = await createHarnessPage(browser, {
    viewport: { width: 390, height: 844 },
    maxElementsPerScan: 16,
    bodyStyle: "margin:0;padding:12px;font:14px/1.4 Arial",
    html: `
      <main>
        <section id="ticket-shelf">
          <h1 id="ticket-heading">Rick Astley - Event Tickets</h1>
          <table id="ticket-table" style="width:100%;border-collapse:collapse">
            <tbody>
              <tr>
                <td style="width:56px">May 28</td>
                <td id="ticket-row-1" style="position:relative;height:20px;padding:4px 0">
                  <div style="position:absolute;top:4px;left:8px;right:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    <div style="display:flex;flex-direction:row;white-space:nowrap;gap:4px">
                      <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Halifax, United Kingdom · The Piece Hall</div>
                      <b>·</b>
                      <a href="javascript:void(0)">View tickets</a>
                    </div>
                  </div>
                </td>
              </tr>
              <tr>
                <td style="width:56px">May 29</td>
                <td id="ticket-row-2" style="position:relative;height:20px;padding:4px 0">
                  <div style="position:absolute;top:4px;left:8px;right:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                    <div style="display:flex;flex-direction:row;white-space:nowrap;gap:4px">
                      <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Chipping Sodbury, Bristol, United Kingdom · The Ridings</div>
                      <b>·</b>
                      <a href="javascript:void(0)">Bandsintown</a>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
        <table id="normal-doc-table" style="width:100%;margin-top:24px">
          <tbody>
            <tr>
              <td><code>timeout</code></td>
              <td id="normal-explain-cell">
                Specifies how many milliseconds the extension waits for a streaming translation response before reporting a timeout error.
              </td>
            </tr>
          </tbody>
        </table>
      </main>
    `
  });

  const result = await runTranslation(page);
  const summary = await page.evaluate(() => ({
    headingStatus: document.getElementById("ticket-heading")?.dataset.llmTranslatorStatus || "",
    ticketTranslations: document.querySelectorAll("#ticket-table .llm-bilingual-translation").length,
    normalCellStatus: document.getElementById("normal-explain-cell")?.dataset.llmTranslatorStatus || "",
    normalCellTranslationCount: document.querySelectorAll("#normal-explain-cell .llm-bilingual-translation.is-done").length,
    requestedTexts: window.__mockItems.slice()
  }));

  assert.strictEqual(summary.headingStatus, "done", "Shelf heading should still translate cleanly.");
  assert.strictEqual(summary.ticketTranslations, 0, "Compact absolute/ellipsis ticket rows must not receive overlapping inside-cell translations.");
  assert.strictEqual(
    summary.requestedTexts.some((text) => /View tickets|Bandsintown/.test(text)),
    false,
    "Short action/vendor links inside compact ticket rows must not be mistranslated."
  );
  assert.strictEqual(summary.normalCellStatus, "done", "Normal explanatory documentation table cells must continue translating.");
  assert.strictEqual(summary.normalCellTranslationCount, 1);
  assert.strictEqual(result.requestCount, 2);

  await page.close();
}

async function createHarnessPage(browser, options = {}) {
  const page = await browser.newPage({ viewport: options.viewport || { width: 1000, height: 800 } });
  if (options.colorScheme) {
    await page.emulateMedia({ colorScheme: options.colorScheme });
  }
  const bodyStyle = options.bodyStyle || "font:20px Arial;padding:32px";

  const docHtml = `<!doctype html>
    <html>
      <head><meta charset="utf-8"><style>${options.extraCss || ""}</style></head>
      <body style="${bodyStyle}">${options.html || ""}</body>
    </html>`;
  if (options.url) {
    await page.route(options.url, (route) => route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: docHtml
    }));
    await page.goto(options.url, { waitUntil: "domcontentloaded" });
  } else {
    await page.setContent(docHtml);
  }

  if (options.htmlLang) {
    await page.evaluate((htmlLang) => {
      document.documentElement.lang = htmlLang;
    }, options.htmlLang);
  }

  if (options.deferIntersectionObserver) {
    await page.evaluate(() => {
      window.__observedElements = [];
      window.IntersectionObserver = class {
        constructor(callback, options) {
          this.callback = callback;
          this.options = options;
        }

        observe(element) {
          window.__observedElements.push(element);
        }

        unobserve() {}
        disconnect() {}
      };
    });
  }

  if (options.countTreeWalker) {
    await page.evaluate(() => {
      window.__treeWalkerCalls = 0;
      window.__treeWalkerNextCalls = 0;
      const originalCreateTreeWalker = document.createTreeWalker.bind(document);
      document.createTreeWalker = (...args) => {
        window.__treeWalkerCalls += 1;
        const walker = originalCreateTreeWalker(...args);
        const originalNextNode = walker.nextNode.bind(walker);
        walker.nextNode = () => {
          window.__treeWalkerNextCalls += 1;
          return originalNextNode();
        };
        return walker;
      };
    });
  }

  if (options.countLayoutReads) {
    await page.evaluate(() => {
      window.__rectCalls = 0;
      const originalGetBoundingClientRect = Element.prototype.getBoundingClientRect;
      Element.prototype.getBoundingClientRect = function (...args) {
        window.__rectCalls += 1;
        return originalGetBoundingClientRect.apply(this, args);
      };
    });
  }

  if (options.countStyleReads) {
    await page.evaluate(() => {
      window.__styleCalls = 0;
      const originalGetComputedStyle = window.getComputedStyle.bind(window);
      window.getComputedStyle = (...args) => {
        window.__styleCalls += 1;
        return originalGetComputedStyle(...args);
      };
    });
  }

  if (options.countPrimaryColumnQueries) {
    await page.evaluate(() => {
      window.__primaryColumnQueries = 0;
      const originalQuerySelector = document.querySelector.bind(document);
      document.querySelector = (selector, ...rest) => {
        if (String(selector || "").includes("primaryColumn")) {
          window.__primaryColumnQueries += 1;
        }
        return originalQuerySelector(selector, ...rest);
      };
    });
  }

  await page.evaluate(({
    settings,
    settingsDelayMs,
    translateDelayMs,
    failFirstTranslate,
    translationText,
    cachedResponsesRemaining,
    deltaOnly,
    localeMessages
  }) => {
    const listeners = [];
    const storageListeners = [];
    const originalFetch = typeof window.fetch === "function" ? window.fetch.bind(window) : null;

    if (localeMessages && Object.keys(localeMessages).length > 0) {
      window.fetch = async (url, ...rest) => {
        const match = String(url || "").match(/^mock-ext:\/\/_locales\/([^/]+)\/messages\.json$/);
        if (match && localeMessages[match[1]]) {
          return {
            ok: true,
            async json() {
              return localeMessages[match[1]];
            }
          };
        }
        if (originalFetch) return originalFetch(url, ...rest);
        throw new Error(`Unexpected fetch: ${url}`);
      };
    }

    window.__mockSettings = settings;
    window.__mockItems = [];
    window.__runtimeMessages = [];
    window.__storageGetCalls = [];
    window.__inflightTranslateBatches = 0;
    window.__maxConcurrentTranslateBatches = 0;
    window.__mockTranslateBatchSizes = [];
    window.__mockTranslateFailuresRemaining = failFirstTranslate ? 1 : 0;
    window.__mockCachedResponsesRemaining = cachedResponsesRemaining || 0;
    window.__streamRequests = [];
    window.__portPingCount = 0;
    window.__inflightStreamRequests = 0;
    window.__maxConcurrentStreamRequests = 0;
    window.chrome = {
      storage: {
        local: {
          async get(keys) {
            const normalizedKeys = Array.isArray(keys) ? keys : [keys];
            window.__storageGetCalls.push(normalizedKeys);
            return Object.fromEntries(normalizedKeys.map((key) => [key, settings[key]]));
          }
        },
        onChanged: {
          addListener(listener) {
            storageListeners.push(listener);
          },
          removeListener(listener) {
            const index = storageListeners.indexOf(listener);
            if (index >= 0) storageListeners.splice(index, 1);
          }
        }
      },
      runtime: {
        getURL(relPath) {
          return `mock-ext://${String(relPath || "").replace(/^\/+/, "")}`;
        },
        connect({ name } = {}) {
          const messageListeners = [];
          const disconnectListeners = [];
          const pending = new Map();
          let disconnected = false;

          const emit = (message) => {
            if (disconnected) return;
            messageListeners.forEach((listener) => listener(message));
          };

          return {
            name,
            onMessage: {
              addListener(listener) {
                messageListeners.push(listener);
              }
            },
            onDisconnect: {
              addListener(listener) {
                disconnectListeners.push(listener);
              }
            },
            postMessage(message) {
              if (disconnected) throw new Error("Port is disconnected.");
              if (message.type === "ping") {
                window.__portPingCount += 1;
                return;
              }
              if (message.type === "cancel") {
                const timers = pending.get(message.requestId) || [];
                timers.forEach((timer) => clearTimeout(timer));
                if (pending.delete(message.requestId)) {
                  window.__inflightStreamRequests = Math.max(0, window.__inflightStreamRequests - 1);
                }
                return;
              }
              if (message.type !== "translate") return;

              const item = message.item || {};
              const requestIndex = window.__mockItems.length;
              window.__streamRequests.push(message);
              window.__mockItems.push(String(item.text || ""));
              window.__mockTranslateBatchSizes.push(1);
              window.__inflightStreamRequests += 1;
              window.__maxConcurrentStreamRequests = Math.max(
                window.__maxConcurrentStreamRequests,
                window.__inflightStreamRequests
              );

              const translation = typeof window.__mockTranslateOverride === "function"
                ? window.__mockTranslateOverride(String(item.text || ""), requestIndex, item)
                : (translationText || `测试译文：${String(item.text || "").slice(0, 80)}`);

              if (window.__mockCachedResponsesRemaining > 0) {
                window.__mockCachedResponsesRemaining -= 1;
                const timers = [setTimeout(() => {
                  emit({
                    type: "cached",
                    requestId: message.requestId,
                    runId: message.runId,
                    id: item.id,
                    text: translation
                  });
                  pending.delete(message.requestId);
                  window.__inflightStreamRequests = Math.max(0, window.__inflightStreamRequests - 1);
                }, 0)];
                pending.set(message.requestId, timers);
                return;
              }

              const firstDelta = translation.slice(0, Math.max(1, Math.min(5, translation.length)));
              const secondDelta = translation.slice(firstDelta.length);
              const firstDelay = translateDelayMs > 0 ? Math.min(60, Math.max(10, Math.floor(translateDelayMs / 4))) : 0;
              const completeDelay = translateDelayMs > 0 ? translateDelayMs : 0;
              const timers = [];
              timers.push(setTimeout(() => {
                emit(deltaOnly
                  ? {
                    type: "delta",
                    requestId: message.requestId,
                    runId: message.runId,
                    id: item.id,
                    delta: firstDelta
                  }
                  : {
                    type: "delta",
                    requestId: message.requestId,
                    runId: message.runId,
                    id: item.id,
                    delta: firstDelta,
                    text: firstDelta
                  });
              }, firstDelay));
              timers.push(setTimeout(() => {
                if (window.__mockTranslateFailuresRemaining > 0) {
                  window.__mockTranslateFailuresRemaining -= 1;
                  emit({
                    type: "error",
                    requestId: message.requestId,
                    runId: message.runId,
                    id: item.id,
                    error: "Mock translation failure."
                  });
                } else {
                  if (secondDelta) {
                    emit(deltaOnly
                      ? {
                        type: "delta",
                        requestId: message.requestId,
                        runId: message.runId,
                        id: item.id,
                        delta: secondDelta
                      }
                      : {
                        type: "delta",
                        requestId: message.requestId,
                        runId: message.runId,
                        id: item.id,
                        delta: secondDelta,
                        text: translation
                      });
                  }
                  emit({
                    type: "done",
                    requestId: message.requestId,
                    runId: message.runId,
                    id: item.id,
                    text: translation,
                    streamed: true,
                    fallback: false
                  });
                }
                pending.delete(message.requestId);
                window.__inflightStreamRequests = Math.max(0, window.__inflightStreamRequests - 1);
              }, completeDelay));
              pending.set(message.requestId, timers);
            },
            disconnect() {
              if (disconnected) return;
              disconnected = true;
              pending.forEach((timers) => timers.forEach((timer) => clearTimeout(timer)));
              pending.clear();
              window.__inflightStreamRequests = 0;
              disconnectListeners.forEach((listener) => listener());
            }
          };
        },
        onMessage: {
          addListener(listener) {
            listeners.push(listener);
          },
          removeListener(listener) {
            const index = listeners.indexOf(listener);
            if (index >= 0) listeners.splice(index, 1);
          }
        },
        async sendMessage(request) {
          window.__runtimeMessages.push(request);
          if (request.action === "mark_tab_active") {
            return { ok: true, active: request.active !== false };
          }
          if (request.action === "get_settings") {
            if (settingsDelayMs > 0) {
              await new Promise((resolve) => setTimeout(resolve, settingsDelayMs));
            }
            if (window.__failGetSettings) throw new Error("Mock settings failure");
            return settings;
          }

          if (request.action === "translate_batch") {
            const items = request.items || [];
            window.__mockTranslateBatchSizes.push(items.length);
            window.__inflightTranslateBatches += 1;
            window.__maxConcurrentTranslateBatches = Math.max(
              window.__maxConcurrentTranslateBatches,
              window.__inflightTranslateBatches
            );
            window.__mockItems.push(...items.map((item) => item.text));
            try {
              if (translateDelayMs > 0) {
                await new Promise((resolve) => setTimeout(resolve, translateDelayMs));
              }
              if (window.__mockTranslateFailuresRemaining > 0) {
                window.__mockTranslateFailuresRemaining -= 1;
                return {
                  ok: false,
                  error: "Mock translation failure.",
                  meta: { requested: items.length, cacheHits: 0 },
                  results: items.map((item) => ({
                    id: item.id,
                    error: "Mock translation failure."
                  }))
                };
              }
              return {
                ok: true,
                meta: { requested: items.length, cacheHits: 0 },
                results: items.map((item) => ({
                  id: item.id,
                  text: translationText || `测试译文：${String(item.text || "").slice(0, 80)}`
                }))
              };
            } finally {
              window.__inflightTranslateBatches -= 1;
            }
          }

          throw new Error(`Unhandled runtime message: ${request.action}`);
        }
      }
    };

    window.__listenerCount = () => listeners.length;
    window.__storageListenerCount = () => storageListeners.length;
    window.__emitStorageChange = (changes, areaName = "local") => {
      if (areaName === "local" && changes && typeof changes === "object") {
        for (const [key, change] of Object.entries(changes)) {
          if (change && Object.prototype.hasOwnProperty.call(change, "newValue")) {
            settings[key] = change.newValue;
          }
        }
      }
      storageListeners.slice().forEach((listener) => listener(changes, areaName));
    };
    window.__sendContentMessage = (request) => new Promise((resolve, reject) => {
      if (listeners.length === 0) {
        reject(new Error("No content listener registered."));
        return;
      }

      const sendResponse = (response) => resolve(response);
      const result = listeners[0](request, {}, sendResponse);
      if (result !== true) {
        resolve(result);
      }
    });
  }, {
    settings: {
      apiUrl: "http://127.0.0.1/mock/v1/chat/completions",
      apiKey: "mock-key",
      model: "mock-model",
      uiLanguage: options.uiLanguage || "auto",
      sourceLanguage: options.sourceLanguage || "English",
      targetLanguage: options.targetLanguage || "简体中文",
      batchSize: options.batchSize ?? 4,
      maxElementsPerScan: options.maxElementsPerScan ?? 12,
      maxTextLength: options.maxTextLength ?? 1600,
      maxRequestsPerPage: options.maxRequestsPerPage ?? 80,
      maxCharsPerPage: options.maxCharsPerPage ?? 60000,
      maxCharsPerBatch: options.maxCharsPerBatch ?? 6000,
      maxConcurrentBatches: options.maxConcurrentBatches ?? 2,
      maxCacheEntries: options.maxCacheEntries ?? 2000,
      autoTranslate: options.autoTranslate === true,
      displayMode: options.displayMode || "bilingual",
      viewportOnly: true
    },
    settingsDelayMs: options.settingsDelayMs || 0,
    translateDelayMs: options.translateDelayMs || 0,
    failFirstTranslate: options.failFirstTranslate === true,
    translationText: options.translationText || "",
    cachedResponsesRemaining: options.cachedResponsesRemaining || 0,
    deltaOnly: options.deltaOnly === true,
    localeMessages: options.localeMessages || null
  });

  await page.evaluate(sharedSource);
  await page.evaluate(contentSource);
  return page;
}

async function runTranslation(page, waitMs = 1800) {
  await page.evaluate(() => window.__sendContentMessage({ action: "scan_current_area" }));
  await page.waitForTimeout(waitMs);

  return page.evaluate(async () => {
    const statsResponse = await window.__sendContentMessage({ action: "get_page_stats" });
    return {
      requestCount: window.__mockItems.length,
      requestedTexts: window.__mockItems,
      translationCount: document.querySelectorAll(".llm-bilingual-translation.is-done").length,
      translatedTexts: Array.from(document.querySelectorAll(".llm-bilingual-translation.is-done")).map((node) => node.textContent),
      stats: statsResponse.stats
    };
  });
}

module.exports = {
  createHarnessPage,
  runTranslation
};

async function hasTranslationNear(page, selector) {
  return page.evaluate((targetSelector) => {
    const target = document.querySelector(targetSelector);
    if (!target) return false;
    return target.nextElementSibling?.classList.contains("llm-bilingual-translation")
      || !!target.querySelector(".llm-bilingual-translation");
  }, selector);
}
