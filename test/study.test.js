const assert = require("assert");
require("../shared.js");
const study = require("../study.js");
const { STUDY_LESSON: LESSON } = require("./fixtures/study-lesson.js");

testLevelsAndSourcePreparation();
testEnglishDetection();
testPromptMessages();
testLocalSelectionArticleMode();
testCacheKey();
testParseOutputSectionsAndFlags();
testParseArticleBlocks();
testParseListsAndNotes();
testHighlightRanges();
testRepetitionLoop();
console.log("study helper tests passed");

function testLevelsAndSourcePreparation() {
  assert.deepStrictEqual(study.STUDY_LEVEL_IDS, ["cet4", "cet6", "b2", "c1"]);
  assert.strictEqual(study.normalizeStudyLevel("C1"), "c1");
  assert.strictEqual(study.normalizeStudyLevel("unknown"), study.DEFAULT_STUDY_LEVEL);

  const short = study.prepareStudySource("  Line one.\r\n\r\n\r\n\r\nLine two.\u00a0 \n");
  assert.deepStrictEqual(short, { text: "Line one.\n\nLine two.", cut: false });

  const line = "A sentence that keeps the reading going for a while.\n";
  const long = study.prepareStudySource(line.repeat(400));
  assert.strictEqual(long.cut, true);
  assert.ok(long.text.length <= study.STUDY_SOURCE_MAX_CHARS);
  assert.ok(long.text.endsWith("for a while."), "长文应在行边界截断，不能切在句子中间");
}

function testEnglishDetection() {
  assert.strictEqual(study.isMostlyEnglishText("The city council opened a new public library on Monday, ending years of delays."), true);
  assert.strictEqual(study.isMostlyEnglishText("咖啡是一种用烘焙过的咖啡豆制作的饮料，是世界上最流行的饮品之一。It is popular."), false);
  assert.strictEqual(study.isMostlyEnglishText("Short."), false, "太短的文字不足以判断，也不值得生成课程");
  assert.strictEqual(study.isMostlyEnglishText("Officials said the library would host classes."), true, "右键精读一句话时不能被误判成非英文");
}

function testPromptMessages() {
  const messages = study.buildStudyMessages({
    title: "City opens new library",
    url: "https://example.com/news",
    text: "Raw page text",
    source: "page",
    cut: true,
    level: "cet4",
    targetLanguage: "繁體中文"
  });
  assert.strictEqual(messages.length, 2);
  assert.strictEqual(messages[0].role, "system");
  const prompt = messages[1].content;
  assert.match(prompt, /CET-4/);
  assert.match(prompt, /The learner's language: 繁體中文/);
  assert.match(prompt, /Find the main article/);
  assert.match(prompt, /@@TRUNCATED/);
  assert.match(prompt, /¶1, ¶2/);
  assert.match(prompt, /@@NOT_ENGLISH/);
  assert.match(prompt, /<<<\nRaw page text\n>>>$/);
  assert.match(prompt, /Page site: example\.com\n/);
  assert.doesNotMatch(prompt, /example\.com\/news/, "不发送完整 URL，路径和查询参数可能含隐私信息");
  assert.doesNotMatch(prompt, /Typical grammar/, "级别说明不能点名语法结构，实测会诱导模型硬套倒装、虚拟语气");
  assert.match(prompt, /short passage needs only a few items/, "短段落不能按固定条数硬凑");
  assert.match(prompt, /vocabulary list is the heart of the lesson/, "词汇标注是重点，语法等只是补充");
  assert.match(prompt, /\[short gloss\]/, "词条要带可旁注在原文里的语境短义");
  assert.match(prompt, /1-2 grammar points/);
  assert.match(prompt, /1-2 of the hardest sentences/);
  assert.match(prompt, /outline of the article in 2-5 lines/);
  const order = ["@@ARTICLE", "@@KEY", "@@VOCAB", "@@TRANSLATION", "@@GRAMMAR", "@@SENTENCES", "@@PARAGRAPHS", "@@END"].map((marker) => prompt.indexOf(`\n${marker}\n`));
  assert.ok(order.every((index, i) => index > 0 && (i === 0 || index > order[i - 1])), "译文要排在语法等补充内容之前，正文点击看译文才能尽早可用");

  const selection = study.buildStudyMessages({ text: "Picked text", source: "selection", level: "c1" })[1].content;
  assert.match(selection, /passage the learner selected/);
  assert.match(selection, /Selected text:/);
  assert.doesNotMatch(selection, /@@TRUNCATED right after/);
  assert.match(selection, /The learner's language: 简体中文/);
}

function testLocalSelectionArticleMode() {
  assert.strictEqual(study.STUDY_PROMPT_VERSION, "3", "跳过选中原文复写后应递增提示词版本以刷新旧缓存");

  assert.strictEqual(study.formatLocalStudyArticle("   \r\n\t "), "");
  assert.strictEqual(
    study.formatLocalStudyArticle("  The city council  opened a library.\r\n\r\n\r\nResidents\u00a0cheered\tand smiled.  "),
    "¶1 The city council opened a library.\n\n¶2 Residents cheered and smiled."
  );
  assert.strictEqual(
    study.formatLocalStudyArticle("First line\nwrapped here.\n\nSecond paragraph."),
    "¶1 First line wrapped here.\n\n¶2 Second paragraph."
  );
  assert.strictEqual(
    study.formatLocalStudyArticle("First paragraph.\nSecond paragraph."),
    "¶1 First paragraph.\n\n¶2 Second paragraph.",
    "无空行但按单换行分段时应拆成独立编号段落"
  );
  assert.strictEqual(
    study.formatLocalStudyArticle("The city council opened a new\npublic library on Monday."),
    "¶1 The city council opened a new public library on Monday.",
    "无空行且句中折行应拼回同一段"
  );

  const rawSelection = [
    "The city council opened a new public library on Monday, ending years of delays.",
    "",
    "Residents had campaigned for the project since 2019, arguing that the old building was falling apart."
  ].join("\n");
  const localArticleText = study.getLocalSelectionArticle("selection", rawSelection);
  assert.strictEqual(
    localArticleText,
    [
      "¶1 The city council opened a new public library on Monday, ending years of delays.",
      "",
      "¶2 Residents had campaigned for the project since 2019, arguing that the old building was falling apart."
    ].join("\n")
  );
  assert.strictEqual(study.getLocalSelectionArticle("page", rawSelection), "");
  assert.strictEqual(study.getLocalSelectionArticle("selection", "Picked text"), "");
  assert.strictEqual(study.getLocalSelectionArticle("selection", "这是一段中文选区，不是英文段落。".repeat(3)), "");

  const prompt = study.buildStudyMessages({
    title: "Library news",
    url: "https://example.com/news",
    text: rawSelection,
    source: "selection",
    cut: true,
    level: "cet6",
    targetLanguage: "简体中文"
  })[1].content;
  assert.match(prompt, /skip @@ARTICLE/i);
  assert.strictEqual(prompt.includes("\n@@ARTICLE\n"), false, "选中文本精读提示词不应要求模型输出 @@ARTICLE 段");
  assert.match(prompt, /@@NOT_ENGLISH/);
  assert.match(prompt, /Put the line @@TRUNCATED right after @@TITLE\./);
  assert.ok(prompt.includes(`<<<\n${localArticleText}\n>>>`), "提示词中应直接给出本地已编号的 ¶1/¶2 原文");
  const order = ["@@TITLE", "@@KEY", "@@VOCAB", "@@TRANSLATION", "@@GRAMMAR", "@@SENTENCES", "@@PARAGRAPHS", "@@END"]
    .map((marker) => prompt.indexOf(`\n${marker}\n`));
  assert.ok(order.every((index, i) => index > 0 && (i === 0 || index > order[i - 1])), "跳过 @@ARTICLE 后的章节顺序必须保持一致");

  // 0ms 首屏：模型尚未输出任何 token 时，应立即用 localArticleText 渲染正文。
  const instant = study.parseStudyOutput("", false, { localArticleText });
  assert.strictEqual(instant.sections.ARTICLE, localArticleText);
  assert.strictEqual(instant.current, "");

  const selectionOutput = [
    "@@TITLE",
    "City opens new library",
    "@@KEY",
    "- The city council opened a new public library on Monday, ending years of delays.",
    "@@VOCAB",
    "- ==council== [市议会] /ˈkaʊnsl/ n. 市议会",
    "@@TRANSLATION",
    "¶1 市议会周一开放了一座新的公共图书馆，结束了多年的拖延。",
    "",
    "¶2 居民们自 2019 年起就为这个项目奔走，称旧馆已经破败不堪。",
    "@@GRAMMAR",
    "### 现在分词作结果状语",
    "> The city council opened a new public library on Monday, ==ending years of delays==.",
    "- Explain: 引出结果。",
    "@@SENTENCES",
    "### 伴随状语",
    "> Residents had campaigned for the project since 2019, arguing that the old building was falling apart.",
    "- Core: Residents had campaigned for the project",
    "- Structure: arguing that ... 作伴随状语",
    "@@PARAGRAPHS",
    "- ¶1-2: 图书馆在居民奔走后终于开放。",
    "@@END"
  ].join("\n");

  const parsedSelection = study.parseStudyOutput(selectionOutput, true, { localArticleText });
  assert.strictEqual(parsedSelection.sections.ARTICLE, localArticleText);
  assert.strictEqual(parsedSelection.sections.TITLE, "City opens new library");
  assert.strictEqual(study.isCompleteStudyOutput(selectionOutput, { localArticleText }), true);
  assert.strictEqual(study.isCompleteStudyOutput(selectionOutput), false, "未提供本地选文时，缺少 @@ARTICLE 的输出不能被判完整");
  assert.strictEqual(
    study.isCompleteStudyOutput(selectionOutput.replace("¶2 居民们自 2019 年起就为这个项目奔走，称旧馆已经破败不堪。", ""), { localArticleText }),
    false,
    "选区精读漏译段落时不能判完整"
  );

  // 落盘前自动在 @@TITLE 后合入 @@ARTICLE，使缓存格式单一统一。
  const merged = study.mergeLocalStudyArticle(selectionOutput, localArticleText);
  assert.ok(merged.includes(`@@TITLE\nCity opens new library\n@@ARTICLE\n${localArticleText}\n@@KEY`));
  assert.strictEqual(study.isCompleteStudyOutput(merged), true, "合入 @@ARTICLE 后的缓存文本应直接通过常规完整度检查");

  const withTruncated = selectionOutput.replace("@@KEY", "@@TRUNCATED\n@@KEY");
  const mergedTruncated = study.mergeLocalStudyArticle(withTruncated, localArticleText);
  const parsedTruncated = study.parseStudyOutput(mergedTruncated, true);
  assert.strictEqual(parsedTruncated.sections.ARTICLE, localArticleText);
  assert.strictEqual(parsedTruncated.flags.has("TRUNCATED"), true);
  assert.strictEqual(study.isCompleteStudyOutput(mergedTruncated), true);

  const withEmptyArticle = selectionOutput.replace("@@KEY", "@@ARTICLE\n@@KEY");
  const mergedEmptyArticle = study.mergeLocalStudyArticle(withEmptyArticle, localArticleText);
  assert.strictEqual((mergedEmptyArticle.match(/^@@ARTICLE$/gm) || []).length, 1);
  assert.strictEqual(study.parseStudyOutput(mergedEmptyArticle, true).sections.ARTICLE, localArticleText);

  // 模型出于习惯仍输出 @@ARTICLE 时完全兼容，不覆写也不重复插入。
  const modelArticle = "¶1 Model custom copy of the paragraph.";
  const withModelArticle = [
    "@@TITLE",
    "City opens new library",
    "@@ARTICLE",
    modelArticle,
    "@@TRANSLATION",
    "¶1 模型自定义段落译文。",
    "@@END"
  ].join("\n");
  assert.strictEqual(study.parseStudyOutput(withModelArticle, true, { localArticleText }).sections.ARTICLE, modelArticle);
  assert.strictEqual(study.mergeLocalStudyArticle(withModelArticle, localArticleText), withModelArticle);

  // 非英文 / 无正文标记出现时不得回填本地选文。
  const notEnglish = study.parseStudyOutput("@@NOT_ENGLISH", true, { localArticleText });
  assert.strictEqual(notEnglish.flags.has("NOT_ENGLISH"), true);
  assert.strictEqual(notEnglish.sections.ARTICLE, undefined);
  assert.strictEqual(study.mergeLocalStudyArticle("@@NOT_ENGLISH", localArticleText), "@@NOT_ENGLISH");

  const noContent = study.parseStudyOutput("@@NO_CONTENT", true, { localArticleText });
  assert.strictEqual(noContent.flags.has("NO_CONTENT"), true);
  assert.strictEqual(noContent.sections.ARTICLE, undefined);
  assert.strictEqual(study.mergeLocalStudyArticle("@@NO_CONTENT", localArticleText), "@@NO_CONTENT");
}

function testCacheKey() {
  const settings = { apiUrl: "https://api.example.com/v1", model: "m", targetLanguage: "简体中文" };
  const key = study.createStudyCacheKey(settings, "cet6", "Text", "page");
  assert.ok(key.startsWith("llm_translator_cache:study:"), "课程缓存要落在翻译缓存前缀下，设置页清缓存才会一并清掉");
  assert.strictEqual(key, study.createStudyCacheKey({ ...settings, apiUrl: "https://api.example.com/v1/chat/completions" }, "cet6", "Text", "page"));
  assert.notStrictEqual(key, study.createStudyCacheKey(settings, "c1", "Text", "page"));
  assert.notStrictEqual(key, study.createStudyCacheKey({ ...settings, model: "other" }, "cet6", "Text", "page"));
  assert.notStrictEqual(key, study.createStudyCacheKey(settings, "cet6", "Text", "selection"));
  assert.notStrictEqual(key, study.createStudyCacheKey(settings, "cet6", "Other text", "page"));
}

function testParseOutputSectionsAndFlags() {
  const parsed = study.parseStudyOutput(LESSON);
  assert.deepStrictEqual(Object.keys(parsed.sections), ["TITLE", "ARTICLE", "KEY", "VOCAB", "TRANSLATION", "GRAMMAR", "SENTENCES", "PARAGRAPHS"]);
  assert.ok(parsed.flags.has("END"));
  assert.strictEqual(parsed.sections.TITLE, "City opens new library");
  assert.strictEqual(study.isCompleteStudyOutput(LESSON), true);
  assert.strictEqual(study.isCompleteStudyOutput(LESSON.replace("@@END", "")), false, "没有结束标记的半成品不能当作完整课程");
  assert.strictEqual(study.isCompleteStudyOutput(LESSON.replace("¶3 官员表示，图书馆将开设课程并提供免费上网服务。", "")), false, "漏译一段时不能缓存");
  assert.strictEqual(study.isCompleteStudyOutput(LESSON.replace("¶3 官员表示", "¶4 官员表示")), false, "正文和译文段号必须逐段对应");
  assert.strictEqual(study.isCompleteStudyOutput(LESSON.replaceAll("¶3 ", "¶2 ")), false, "两边都重复段号时也不能缓存，否则段落对照会串段");
  assert.strictEqual(study.isCompleteStudyOutput(LESSON.replace("@@END", "@@TRUNCATED\n@@END")), true, "原文截断后生成的课程仍可完整结束");

  const streaming = study.parseStudyOutput("@@TITLE\nCity\n@@ARTICLE\n¶1 First paragraph.\n@@VOC", false);
  assert.strictEqual(streaming.current, "ARTICLE");
  assert.strictEqual(streaming.sections.ARTICLE, "¶1 First paragraph.", "写到一半的分段标记不能混进正文");
  assert.strictEqual(study.isCompleteStudyOutput("@@TITLE\nCity\n@@ARTICLE\n¶1 First paragraph."), false);

  const flagged = study.parseStudyOutput("@@NOT_ENGLISH");
  assert.ok(flagged.flags.has("NOT_ENGLISH"));
  assert.deepStrictEqual(flagged.sections, {});
  assert.ok(study.parseStudyOutput("@@ARTICLE\n¶1 Text.\n@@TRUNCATED\n@@KEY\n- Text.").flags.has("TRUNCATED"));

  // <think> / <thinking> 思考块（含内部草拟标记、流式未闭合与模板预填残余）均应剥离，避免污染协议解析。
  const withThink = `<think>\nDraft check: @@NOT_ENGLISH\n@@TITLE\nWrong\n@@END\n</think>\n${LESSON}`;
  const parsedWithThink = study.parseStudyOutput(withThink);
  assert.strictEqual(parsedWithThink.flags.has("NOT_ENGLISH"), false);
  assert.strictEqual(parsedWithThink.sections.TITLE, "City opens new library");
  assert.strictEqual(study.isCompleteStudyOutput(withThink), true);

  const unclosedThink = "<thinking>Still thinking...\n@@NO_CONTENT\n@@TITLE\nDraft";
  const parsedUnclosed = study.parseStudyOutput(unclosedThink, false);
  assert.strictEqual(parsedUnclosed.flags.size, 0);
  assert.deepStrictEqual(parsedUnclosed.sections, {});

  const prefilledThink = "Let me check @@NOT_ENGLISH first.\n</think>\n@@TITLE\nClean title\n@@ARTICLE\n¶1 Real body.";
  const parsedPrefilled = study.parseStudyOutput(prefilledThink);
  assert.strictEqual(parsedPrefilled.flags.has("NOT_ENGLISH"), false);
  assert.strictEqual(parsedPrefilled.sections.TITLE, "Clean title");
  assert.strictEqual(parsedPrefilled.sections.ARTICLE, "¶1 Real body.");
}

function testParseArticleBlocks() {
  const { sections } = study.parseStudyOutput(LESSON);
  const blocks = study.parseArticleBlocks(sections.ARTICLE);
  assert.deepStrictEqual(blocks.map((block) => [block.type, block.n]), [
    ["paragraph", 1],
    ["heading", undefined],
    ["paragraph", 2],
    ["paragraph", 3]
  ]);
  assert.strictEqual(blocks[1].text, "A long wait");
  assert.ok(blocks[0].text.startsWith("The city council"), "段号前缀要去掉");

  const translation = study.parseArticleBlocks(sections.TRANSLATION);
  assert.deepStrictEqual(translation.filter((block) => block.type === "paragraph").map((block) => block.n), [1, 2, 3]);

  const unnumbered = study.parseArticleBlocks("First ==marked== text\ncontinues here.\n\n**Second** paragraph.\n\n¶7 Seventh.\n\nNext one.");
  assert.deepStrictEqual(unnumbered.map((block) => [block.n, block.text]), [
    [1, "First marked text continues here."],
    [2, "Second paragraph."],
    [7, "Seventh."],
    [8, "Next one."]
  ]);

  // 模型在正文或译文里未留空行、单换行紧跟 ¶n 或 ## 小标题时，也必须正确切块以对齐段落。
  const tightBlocks = study.parseArticleBlocks(
    "¶1 First line\nwrapped continuation.\n¶2 Second paragraph.\n## Mid heading\n¶3 Third paragraph."
  );
  assert.deepStrictEqual(tightBlocks, [
    { type: "paragraph", n: 1, text: "First line wrapped continuation." },
    { type: "paragraph", n: 2, text: "Second paragraph." },
    { type: "heading", text: "Mid heading" },
    { type: "paragraph", n: 3, text: "Third paragraph." }
  ]);
  const tightTranslationLesson = LESSON.replace(
    "¶1 市议会周一开放了一座新的公共图书馆，结束了多年的拖延。\n\n## 漫长的等待\n\n¶2 居民们自 2019 年起就为这个项目奔走，称旧馆已经破败不堪。\n\n¶3 官员表示，图书馆将开设课程并提供免费上网服务。",
    "¶1 市议会周一开放了一座新的公共图书馆，结束了多年的拖延。\n## 漫长的等待\n¶2 居民们自 2019 年起就为这个项目奔走，称旧馆已经破败不堪。\n¶3 官员表示，图书馆将开设课程并提供免费上网服务。"
  );
  assert.strictEqual(study.isCompleteStudyOutput(tightTranslationLesson), true, "单换行分段译文应与正文完整对齐");
}

function testParseListsAndNotes() {
  const { sections } = study.parseStudyOutput(LESSON);
  const keys = study.parseKeySentences(sections.KEY);
  assert.strictEqual(keys.length, 2);
  assert.deepStrictEqual(study.parseKeySentences("- ¶3 But officials said so.\n- **Bold claim.**"), ["But officials said so.", "Bold claim."]);
  assert.strictEqual(study.parseTitle("## **City opens new library**\nextra line"), "City opens new library");

  const vocab = study.parseVocabItems(sections.VOCAB);
  assert.deepStrictEqual(vocab[0], {
    term: "council",
    gloss: "市议会",
    base: "",
    ipa: "ˈkaʊnsl",
    meaning: "n. 委员会；市政会",
    note: "city council 市议会"
  });
  assert.strictEqual(vocab[3].base, "", "与词条相同的原形不重复显示");
  assert.strictEqual(vocab[3].note, "");
  assert.strictEqual(vocab[2].gloss, "破败", "全角方括号的短义也要识别");
  assert.strictEqual(vocab[3].gloss, "举办", "漏写短义时取释义的第一个义项");
  assert.strictEqual(study.parseVocabItems("- ==resilient== /rɪˈzɪliənt/ adj. able to recover quickly; 有韧性的")[0].gloss, "", "英文释义不硬取短义，避免旁注过长");
  assert.strictEqual(study.parseVocabItems("- ==mar== (mar) v./n. 损害；破坏")[0].gloss, "损害");

  // 顺序无关解析 [gloss] / (base) / /ipa/，并兼容 —— / -- / - 分隔符而不破坏连字符词。
  const reordered = study.parseVocabItems([
    "- ==campaigned== (campaign) /kæmˈpeɪn/ [奔走争取] v. 发起运动 —— campaign for sth",
    "- ==well-known== /ˌwel ˈnəʊn/ [著名] (well-known) adj. well-known 著名的 -- a well-known author",
    "- ==fallback== /ˈfɔːlbæk/ (fall back) [退路] n. 备用方案 - fallback plan"
  ].join("\n"));
  assert.deepStrictEqual(reordered[0], {
    term: "campaigned",
    gloss: "奔走争取",
    base: "campaign",
    ipa: "kæmˈpeɪn",
    meaning: "v. 发起运动",
    note: "campaign for sth"
  });
  assert.deepStrictEqual(reordered[1], {
    term: "well-known",
    gloss: "著名",
    base: "",
    ipa: "ˌwel ˈnəʊn",
    meaning: "adj. well-known 著名的",
    note: "a well-known author"
  });
  assert.deepStrictEqual(reordered[2], {
    term: "fallback",
    gloss: "退路",
    base: "fall back",
    ipa: "ˈfɔːlbæk",
    meaning: "n. 备用方案",
    note: "fallback plan"
  });

  assert.deepStrictEqual(study.parseOutlineItems(sections.PARAGRAPHS), [
    { from: 1, to: 2, text: "图书馆在长期争取后终于开放。" },
    { from: 3, to: 3, text: "官员介绍新馆的用途。" }
  ]);
  assert.deepStrictEqual(study.parseOutlineItems("- ¶4–¶6 Middle part\n- No number"), [
    { from: 4, to: 6, text: "Middle part" },
    { from: 0, to: 0, text: "No number" }
  ]);

  const grammar = study.parseNoteItems(sections.GRAMMAR);
  assert.strictEqual(grammar.length, 1);
  assert.match(grammar[0].title, /Participle clause/);
  assert.deepStrictEqual(study.parseLabeledLine("structure: arguing that"), { label: "structure", text: "arguing that" });
  assert.deepStrictEqual(study.parseLabeledLine("Gist：大意"), { label: "gist", text: "大意" });
  assert.deepStrictEqual(study.parseLabeledLine("https://example.com"), { label: "", text: "https://example.com" });
}

function testHighlightRanges() {
  const { sections } = study.parseStudyOutput(LESSON);
  const paragraphs = study.parseArticleBlocks(sections.ARTICLE)
    .filter((block) => block.type === "paragraph")
    .map((block) => block.text);
  const ranges = study.buildParagraphHighlights(
    paragraphs,
    study.parseKeySentences(sections.KEY),
    study.parseVocabItems(sections.VOCAB)
  );
  const slice = (p, range) => paragraphs[p].slice(range.start, range.end);

  assert.deepStrictEqual(ranges[0].filter((r) => r.kind === "key").map((r) => slice(0, r)), [paragraphs[0]]);
  assert.deepStrictEqual(ranges[2].filter((r) => r.kind === "key").map((r) => slice(2, r)), [paragraphs[2]], "带弯引号的关键句也要能对上原文");

  const terms = ranges.flatMap((list, p) => list.filter((r) => r.kind === "term").map((r) => [r.index, p, slice(p, r)]));
  assert.deepStrictEqual(terms, [
    [0, 0, "council"],
    [1, 1, "campaigned"],
    [2, 1, "falling apart"],
    [3, 2, "host"]
  ], "原形词条要匹配到正文里的变形，并按出现顺序定位");

  const discontinuous = study.buildParagraphHighlights(
    ["Police tried to prevent the protests from spreading, and critics levelled the blame at Macron."],
    [],
    [{ term: "prevent ... from" }, { term: "level the blame at sb" }]
  );
  assert.deepStrictEqual(
    discontinuous[0].map((r) => "Police tried to prevent the protests from spreading, and critics levelled the blame at Macron.".slice(r.start, r.end)),
    ["prevent", "levelled the blame at"],
    "不连续搭配退回到省略号或占位词之前的部分来定位"
  );

  const ordered = study.buildParagraphHighlights(
    ["A record low.", "They will record it again later."],
    [],
    [{ term: "low" }, { term: "record" }]
  );
  assert.deepStrictEqual(ordered[1].map((r) => r.index), [1], "后一个词条应在前一个词条之后的位置找，而不是回到开头");

  // 屈折白名单应消除 cite->city、rate->ratio、case->cash、bare->bar、fare->farm 等假阳性，同时保留正当屈折变化。
  const falsePositiveParagraph = "The city citizen checked the ratio rather carefully, paid cash for a cast, passed the bar barrier, and left the farm far behind.";
  const falsePositiveRanges = study.buildParagraphHighlights(
    [falsePositiveParagraph],
    [],
    [{ term: "cite" }, { term: "rate" }, { term: "case" }, { term: "bare" }, { term: "fare" }]
  );
  assert.deepStrictEqual(falsePositiveRanges[0], [], "屈折模糊匹配不能误标无关形近词");

  const validInflectionParagraph = "Officials cited the report, rated the proposal, studied the cases, bared the wires, marred the finish, complied quickly, panicked briefly, and watched the flames dying.";
  const validInflectionRanges = study.buildParagraphHighlights(
    [validInflectionParagraph],
    [],
    [
      { term: "cite" },
      { term: "rate" },
      { term: "case" },
      { term: "bare" },
      { term: "mar" },
      { term: "comply" },
      { term: "panic" },
      { term: "die" }
    ]
  );
  assert.deepStrictEqual(
    validInflectionRanges[0].map((r) => validInflectionParagraph.slice(r.start, r.end)),
    ["cited", "rated", "cases", "bared", "marred", "complied", "panicked", "dying"]
  );

  // 退化单动词 head 应排在完整词条模糊匹配之后，并避开高频停用词。
  const priorityParagraph = "We call it a day before calling off the strike, and they take the bus home.";
  const priorityRanges = study.buildParagraphHighlights(
    [priorityParagraph],
    [],
    [
      { term: "call sth off", base: "call off" },
      { term: "take ... for granted" }
    ]
  );
  assert.deepStrictEqual(
    priorityRanges[0].map((r) => [r.index, priorityParagraph.slice(r.start, r.end)]),
    [[0, "calling off"]],
    "完整词条模糊匹配优先于退化词头，且高频轻动词不单独作为退化词头误标"
  );
}

function testRepetitionLoop() {
  const looped = `- ==clashes== n. 冲突；冲突事件；${"冲突；".repeat(60)}`;
  assert.strictEqual(study.hasRepetitionLoop(looped), true);
  assert.strictEqual(study.trimRepetitionLoop(looped), "- ==clashes== n. 冲突；冲突事件；冲突；");
  assert.strictEqual(study.hasRepetitionLoop(LESSON), false);
  assert.strictEqual(study.hasRepetitionLoop("…".repeat(30)), false, "短的重复符号不算复读");
  assert.strictEqual(study.trimRepetitionLoop(LESSON), LESSON);

  // 超过 400 字符乃至超过 1600 字符的长复读必须彻底剥离，不留前半段残余。
  const ultraLong = `- ==clashes== n. 冲突；冲突事件；${"冲突；".repeat(700)}`;
  assert.strictEqual(study.hasRepetitionLoop(ultraLong), true);
  assert.strictEqual(study.trimRepetitionLoop(ultraLong), "- ==clashes== n. 冲突；冲突事件；冲突；");

  // 超过 40 字符的整句/词条复读（上限 120 字符）以及半句截断复读均应检出并裁剪。
  const sentenceUnit = "The city council decided to delay the library expansion for another year. ";
  const sentenceLoop = `Intro paragraph.\n${sentenceUnit.repeat(6)}`;
  assert.strictEqual(study.hasRepetitionLoop(sentenceLoop), true);
  assert.strictEqual(study.trimRepetitionLoop(sentenceLoop), `Intro paragraph.\n${sentenceUnit.trimEnd()}`);

  const vocabLine = "- ==resilient== [有韧性] /rɪˈzɪliənt/ adj. able to recover quickly from difficulties\n";
  const vocabLoop = `@@VOCAB\n${vocabLine.repeat(5)}${vocabLine.slice(0, 32)}`;
  assert.strictEqual(study.hasRepetitionLoop(vocabLoop), true);
  assert.strictEqual(study.trimRepetitionLoop(vocabLoop), `@@VOCAB\n${vocabLine.trimEnd()}`);

  assert.strictEqual(study.hasRepetitionLoop(`Intro.\n${sentenceUnit.repeat(3)}`), false, "少于 4 次重复不误判为复读死循环");
}
