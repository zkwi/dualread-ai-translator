(function (root) {
  const shared = root.LLMTranslatorShared || (typeof require === "function" ? require("./shared.js") : null);

  // 提示词或输出格式变化时递增，避免读到旧格式的缓存课程。
  const STUDY_PROMPT_VERSION = "3";
  const STUDY_CACHE_PREFIX = `${shared.CACHE_PREFIX}study:`;
  // 页面最多抓 60000 字符，发给模型的再截到 12000：长文实测会让模型后半篇漏标，输出也更慢。
  const STUDY_CAPTURE_MAX_CHARS = 60000;
  const STUDY_SOURCE_MAX_CHARS = 12000;
  const STUDY_MIN_SOURCE_CHARS = 40;
  // 弹窗按钮可能遇到之前随手选中的一个词，选区要够长才当作要精读的段落；右键菜单是对选区点的，一两句话就够。
  const STUDY_MIN_SELECTION_CHARS = 80;
  const STUDY_MIN_CONTEXT_SELECTION_CHARS = 40;
  // DeepSeek 不传 max_tokens 时会在 8192 处截断；12000 足够 12000 字符原文的完整课程。
  const STUDY_MAX_TOKENS = 12000;
  const DEFAULT_STUDY_LEVEL = "cet6";
  const STUDY_LEVEL_IDS = ["cet4", "cet6", "b2", "c1"];
  const FLAG_MARKERS = new Set(["TRUNCATED", "END", "NO_CONTENT", "NOT_ENGLISH"]);
  const NOTE_LABELS = new Map([
    ["explain", "explain"],
    ["core", "core"],
    ["structure", "structure"],
    ["translation", "translation"],
    ["en", "en"],
    ["gist", "gist"],
    ["notes", "notes"]
  ]);

  const LEVEL_PROMPTS = {
    cet4: {
      label: "CET-4 (China's College English Test Band 4, about CEFR B1)",
      guide: [
        "The learner knows about 4,500 common words (the CET-4 syllabus).",
        "Pick words and phrases beyond CET-4 that matter for understanding, plus common but important phrasal verbs and collocations.",
        "Explain mainly in the learner's language, in simple terms. Give IPA for single words.",
        "Pick 20-35 items."
      ]
    },
    cet6: {
      label: "CET-6 (China's College English Test Band 6, about CEFR B2)",
      guide: [
        "The learner knows about 6,000 words (the CET-6 syllabus).",
        "Pick words beyond CET-6 and expressions useful for writing and translation.",
        "Explain in the learner's language, each followed by a short English definition. Give IPA for single words.",
        "Pick 18-30 items."
      ]
    },
    b2: {
      label: "CEFR B2 (about IELTS 6-6.5)",
      guide: [
        "Pick C1/C2 vocabulary, collocations, phrasal verbs and idioms. Skip everyday B1/B2 words.",
        "Give a short English definition first, then a brief gloss in the learner's language.",
        "Pick 15-25 items."
      ]
    },
    c1: {
      label: "CEFR C1 (about IELTS 7-8)",
      guide: [
        "Skip common words. Pick only advanced or low-frequency vocabulary, idioms, nuanced word choices, figurative and journalistic expressions.",
        "Explain mainly in English, with a brief gloss in the learner's language.",
        "Pay attention to style, tone and how sentences are built.",
        "Pick 12-20 items."
      ]
    }
  };

  const STUDY_SYSTEM_PROMPT = "You are an experienced English teacher and a careful text editor. You turn raw webpage text into a clean reading lesson and follow the output format exactly.";

  function normalizeStudyLevel(level) {
    const value = String(level || "").trim().toLowerCase();
    return STUDY_LEVEL_IDS.includes(value) ? value : DEFAULT_STUDY_LEVEL;
  }

  function normalizeSourceText(text) {
    return String(text || "")
      .replace(/\r\n?/g, "\n")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  // 在行边界截断，避免把最后一段从句子中间切开。
  function prepareStudySource(text) {
    const clean = normalizeSourceText(text);
    if (clean.length <= STUDY_SOURCE_MAX_CHARS) return { text: clean, cut: false };
    const head = clean.slice(0, STUDY_SOURCE_MAX_CHARS);
    const lineEnd = head.lastIndexOf("\n");
    return {
      text: lineEnd > STUDY_SOURCE_MAX_CHARS * 0.6 ? head.slice(0, lineEnd).trimEnd() : head,
      cut: true
    };
  }

  // 本地先挡掉明显不是英文的页面（中日韩、俄文、阿拉伯文），不必等模型回 NOT_ENGLISH。
  function isMostlyEnglishText(text) {
    const value = String(text || "");
    const latin = (value.match(/[A-Za-z]/g) || []).length;
    const other = (value.match(/[\u0400-\u04ff\u0600-\u06ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length;
    return latin >= 20 && latin / Math.max(1, latin + other) >= 0.5;
  }

  // 选中文本在本地按自然段切分并加上 ¶1、¶2... 编号，省去模型复写 @@ARTICLE 的耗时与 token，并避免原文被改写。
  function formatLocalStudyArticle(text) {
    const clean = normalizeSourceText(text);
    if (!clean) return "";

    let rawParagraphs;
    if (/\n\n/.test(clean)) {
      rawParagraphs = clean.split(/\n{2,}/);
    } else {
      rawParagraphs = [];
      for (const rawLine of clean.split("\n")) {
        const line = rawLine.trim();
        if (!line) continue;
        // 无空行分段时，前一行未以句末/断句标点结束且下一行以小写字母续写，按折行拼回同一段。
        if (
          rawParagraphs.length > 0
          && !/[.!?:;。！？：；]$/.test(rawParagraphs[rawParagraphs.length - 1])
          && /^[a-z]/.test(line)
        ) {
          rawParagraphs[rawParagraphs.length - 1] = `${rawParagraphs[rawParagraphs.length - 1]} ${line}`;
        } else {
          rawParagraphs.push(line);
        }
      }
    }

    const paragraphs = rawParagraphs
      .map((block) => block.replace(/\s+/g, " ").trim())
      .filter(Boolean);
    return paragraphs.map((paragraph, index) => `¶${index + 1} ${paragraph}`).join("\n\n");
  }

  function getLocalSelectionArticle(source, text) {
    if (source !== "selection") return "";
    const formatted = formatLocalStudyArticle(text);
    if (!formatted || !isMostlyEnglishText(formatted)) return "";
    return formatted;
  }

  function buildStudyMessages({ title, url, text, source, cut, level, targetLanguage }) {
    const config = LEVEL_PROMPTS[normalizeStudyLevel(level)];
    const learnerLanguage = String(targetLanguage || "").trim() || "简体中文";
    const isSelection = source === "selection";
    const localArticle = getLocalSelectionArticle(source, text);
    const skipArticle = Boolean(localArticle);
    const notesTask = "Write the study notes in the sections below. The vocabulary list is the heart of the lesson; grammar, long sentences and the outline are short extras. Scale every section to the length of the text: a short passage needs only a few items, so never pad with weak ones. Accuracy matters more than quantity: choose only grammar points and structures that really occur in the article and label them correctly. Only call something inversion when an auxiliary or verb really comes before the subject, and only call it subjunctive or unreal when the verb form really shows it. If you are not sure a label is right, pick a different point.";

    const tasks = skipArticle
      ? [
        "1. The text below is a passage the learner selected. Its paragraphs are already numbered ¶1, ¶2, ... in exact order. Do NOT copy or repeat the article body, and skip @@ARTICLE.",
        `2. ${notesTask}`
      ]
      : [
        isSelection
          ? "1. The text below is a passage the learner selected. Treat all of it as the article; only drop obvious UI words such as \"Share\" or \"Read more\"."
          : "1. Find the main article (title and body) in the raw page text below. Drop everything else: navigation, menus, bylines, timestamps, share buttons, image or video captions, related links, ads, comments, footers and code blocks.",
        "2. Copy the article body VERBATIM. Do not rewrite, simplify, summarize or skip sentences. Only join broken line wraps and drop citation marks such as [1]. Add no markup, IPA or notes inside the article.",
        "   Start every body paragraph with its number: ¶1, ¶2, ... Use \"## \" only for real subheadings (short standalone lines, usually under 12 words, no final period); subheadings get no number.",
        `3. ${notesTask}`
      ];

    const cutNotice = cut
      ? [skipArticle
        ? `The text below was cut at ${STUDY_SOURCE_MAX_CHARS} characters. Put the line @@TRUNCATED right after @@TITLE.`
        : `The text below was cut at ${STUDY_SOURCE_MAX_CHARS} characters. End the article at the last complete paragraph and put the line @@TRUNCATED right after it.`]
      : [];

    const user = [
      `Learner level: ${config.label}`,
      ...config.guide,
      `The learner's language: ${learnerLanguage}. Write explanations, gists and translations in it, except where the level guide asks for English.`,
      "",
      "Tasks:",
      ...tasks,
      "",
      "If the main content is not in English, output only the line: @@NOT_ENGLISH",
      "If there is no readable main content (for example only a list of links), output only the line: @@NO_CONTENT",
      ...cutNotice,
      "",
      skipArticle
        ? "Output format. Each section marker stands alone on its own line, in this order (skip @@ARTICLE because the numbered passage is already shown to the learner):"
        : "Output format. Each section marker stands alone on its own line, in this order:",
      "@@TITLE",
      "the article title in English",
      ...(skipArticle ? [] : [
        "@@ARTICLE",
        "the article, one blank line between blocks"
      ]),
      "@@KEY",
      skipArticle
        ? "3-6 key sentences spread over the article (the main claim, turning points and the conclusion, at most one per paragraph), each copied verbatim from the selected passage (without ¶ numbers):"
        : "3-6 key sentences spread over the article (the main claim, turning points and the conclusion, at most one per paragraph), each copied exactly from the article:",
      "- the exact sentence",
      "@@VOCAB",
      "the key words and phrases the learner should learn, in order of appearance. Go through the article from the first paragraph to the last and take about one to three items from every paragraph, so the items cover the whole article. Start each item with the words exactly as they appear in the article, then a short gloss in square brackets: the meaning in this context, in the learner's language, at most 8 characters or 3 words. Give at most two short meanings per item after that:",
      "- ==the words as they appear in the article== [short gloss] (base form, only if different) /IPA/ part of speech meaning in the learner's language; short English definition — collocation or usage note",
      "@@TRANSLATION",
      skipArticle
        ? "a faithful translation of every paragraph in the selected passage into the learner's language, in the same order: keep the exact same ¶1, ¶2, ... numbers; one blank line between paragraphs"
        : "a faithful translation of the whole article into the learner's language, block by block in the same order: keep each paragraph's ¶ number and write subheadings as \"## \"; one blank line between blocks",
      "@@GRAMMAR",
      "1-2 grammar points (none for a passage of only a few sentences). For each:",
      "### the point's name in the learner's language and in English",
      "> the sentence from the article, with the relevant part in ==...==",
      "- Explain: one or two sentences on how the structure works here",
      "@@SENTENCES",
      "1-2 of the hardest sentences (none if no sentence is really hard). For each:",
      "### a short label",
      "> the sentence",
      "- Core: the main clause",
      "- Structure: one line on the clauses and modifiers and what they attach to",
      "@@PARAGRAPHS",
      "a brief outline of the article in 2-5 lines, each covering one paragraph or a group of related paragraphs by their ¶ numbers:",
      "- ¶1-2: the gist in one short sentence in the learner's language",
      "@@END",
      "",
      `Page title: ${String(title || "").trim()}`,
      // 只发域名：完整 URL 的路径和查询参数可能带会话令牌，对提取正文也没有帮助。
      `Page site: ${getHostname(url)}`,
      isSelection ? "Selected text:" : "Raw page text:",
      "<<<",
      skipArticle ? localArticle : String(text || ""),
      ">>>"
    ].join("\n");

    return [
      { role: "system", content: STUDY_SYSTEM_PROMPT },
      { role: "user", content: user }
    ];
  }

  function getHostname(url) {
    try {
      return new URL(String(url || "")).hostname;
    } catch (error) {
      return "";
    }
  }

  function createStudyCacheKey(settings, level, sourceText, sourceKind) {
    const input = settings || {};
    const payload = [
      shared.normalizeChatCompletionsUrl(input.apiUrl || ""),
      input.model || "",
      input.targetLanguage || "",
      normalizeStudyLevel(level),
      STUDY_PROMPT_VERSION,
      sourceKind === "selection" ? "selection" : "page",
      String(sourceText || "").trim()
    ].join("\n");
    return `${STUDY_CACHE_PREFIX}${shared.simpleHash(payload)}`;
  }

  // 推理模型可能把 <think> 思考过程写进正文流，解析协议标记前统一剥离（含流式未闭合块和模板预填的残余 </think>）。
  function stripThinkingBlocks(text) {
    return String(text || "")
      .replace(/<(think|thinking)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi, "")
      .replace(/^[\s\S]*?<\/(?:think|thinking)>/i, "")
      .replace(/<(think|thinking)(?:\s[^>]*)?>[\s\S]*$/gi, "");
  }

  function parseStudyOutput(text, complete = true, options = {}) {
    const cleaned = stripThinkingBlocks(text);
    const lines = cleaned.split(/\r?\n/);
    // 流式时最后一行可能是写到一半的分段标记，先不展示，避免闪出 “@@VOC”。
    if (!complete && lines.length && lines[lines.length - 1].trim().startsWith("@")) lines.pop();
    const buckets = {};
    const flags = new Set();
    let current = "";
    for (const line of lines) {
      const marker = line.trim().match(/^@@([A-Z_]+)$/);
      if (marker) {
        if (FLAG_MARKERS.has(marker[1])) {
          flags.add(marker[1]);
        } else {
          current = marker[1];
          buckets[current] = buckets[current] || [];
        }
        continue;
      }
      if (current) buckets[current].push(line);
    }
    const sections = {};
    for (const [name, value] of Object.entries(buckets)) sections[name] = value.join("\n").trim();
    const fallbackArticle = typeof options?.localArticleText === "string"
      ? options.localArticleText.trim()
      : "";
    if (!sections.ARTICLE && fallbackArticle && !flags.has("NOT_ENGLISH") && !flags.has("NO_CONTENT")) {
      sections.ARTICLE = fallbackArticle;
    }
    return { sections, flags, current: complete ? "" : current };
  }

  // 选中文本精读若模型按要求跳过 @@ARTICLE，落盘前把本地编号正文插回 @@TITLE 后，保证缓存与展示格式单一统一。
  function mergeLocalStudyArticle(text, localArticleText) {
    const raw = String(text || "");
    const fallback = String(localArticleText || "").trim();
    if (!fallback) return raw;
    const cleaned = stripThinkingBlocks(raw).trim();
    if (!cleaned) return raw;
    const parsed = parseStudyOutput(cleaned, true);
    if (parsed.flags.has("NOT_ENGLISH") || parsed.flags.has("NO_CONTENT") || parsed.sections.ARTICLE) {
      return raw;
    }
    if (Object.keys(parsed.sections).length === 0 && !parsed.flags.has("END")) {
      return raw;
    }

    const lines = cleaned.split(/\r?\n/);
    const articleBlock = ["@@ARTICLE", ...fallback.split("\n")];

    const emptyArticleIndex = lines.findIndex((line) => line.trim() === "@@ARTICLE");
    if (emptyArticleIndex >= 0) {
      lines.splice(emptyArticleIndex, 1, ...articleBlock);
      return lines.join("\n");
    }

    const titleIndex = lines.findIndex((line) => line.trim() === "@@TITLE");
    if (titleIndex >= 0) {
      let insertAt = lines.length;
      for (let i = titleIndex + 1; i < lines.length; i += 1) {
        if (/^@@[A-Z_]+$/.test(lines[i].trim())) {
          insertAt = i;
          break;
        }
      }
      lines.splice(insertAt, 0, ...articleBlock);
      return lines.join("\n");
    }

    const firstMarkerIndex = lines.findIndex((line) => /^@@[A-Z_]+$/.test(line.trim()));
    if (firstMarkerIndex >= 0) {
      lines.splice(firstMarkerIndex, 0, ...articleBlock);
      return lines.join("\n");
    }

    return raw;
  }

  function isCompleteStudyOutput(text, options = {}) {
    const { sections, flags } = parseStudyOutput(text, true, options);
    if (!flags.has("END") || flags.has("NO_CONTENT") || flags.has("NOT_ENGLISH")) return false;
    const paragraphs = parseArticleBlocks(sections.ARTICLE).filter((block) => block.type === "paragraph");
    const translations = parseArticleBlocks(sections.TRANSLATION).filter((block) => block.type === "paragraph");
    // 网关可能在半句处结束且不带 finish_reason；结束标记和逐段对齐都满足才缓存，避免反复复用半成品。
    return paragraphs.length > 0
      && paragraphs.length === translations.length
      && new Set(paragraphs.map((block) => block.n)).size === paragraphs.length
      && paragraphs.every((block, index) => block.n === translations[index].n);
  }

  // 正文和译文共用：空行、行首 "## " 小标题或行首 "¶n" 段号均切块；段号缺失时按顺序补，保证两边能对齐。
  function parseArticleBlocks(md) {
    const blocks = [];
    let lastNumber = 0;
    let body = [];

    const flushBody = () => {
      if (!body.length) return;
      let text = body.join(" ");
      body = [];
      const numbered = text.match(/^¶\s*(\d+)[.:：]?\s*/);
      let number = lastNumber + 1;
      if (numbered) {
        number = Number(numbered[1]);
        text = text.slice(numbered[0].length);
      }
      lastNumber = number;
      text = stripInlineMarkers(text);
      if (text) blocks.push({ type: "paragraph", n: number, text });
    };

    for (const rawLine of String(md || "").split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) {
        flushBody();
        continue;
      }
      const heading = line.match(/^#{1,6}\s+(.+)$/);
      if (heading) {
        flushBody();
        const headingText = stripInlineMarkers(heading[1]);
        if (headingText) blocks.push({ type: "heading", text: headingText });
        continue;
      }
      if (/^¶\s*\d+/.test(line) && body.length > 0) {
        flushBody();
      }
      body.push(line);
    }
    flushBody();
    return blocks;
  }

  // 正文要求不带标记；模型偶尔仍会加 ==/**，展示前去掉，高亮统一由词汇表和关键句定位。
  function stripInlineMarkers(text) {
    return String(text || "").replace(/==|\*\*/g, "").trim();
  }

  function parseListLines(md) {
    return String(md || "")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => /^([-*]|\d+[.)])\s+/.test(line))
      .map((line) => line.replace(/^([-*]|\d+[.)])\s+/, "").trim())
      .filter(Boolean);
  }

  // 模型偶尔会把段号也抄进关键句（“¶3 But officials…”），去掉后才能在正文里逐字找到。
  function parseKeySentences(md) {
    return parseListLines(md)
      .map((line) => stripInlineMarkers(line.replace(/^¶\s*\d+[.:：]?\s*/, "")))
      .filter(Boolean);
  }

  function parseTitle(md) {
    return stripInlineMarkers(String(md || "").split("\n")[0].replace(/^#+\s*/, ""));
  }

  function parseVocabItems(md) {
    return parseListLines(md).map((line) => {
      let rest = line;
      let term = "";
      let gloss = "";
      let base = "";
      let ipa = "";
      const termMatch = rest.match(/^==([^=]+)==\s*/) || rest.match(/^\*\*([^*]+)\*\*\s*/);
      if (termMatch) {
        term = termMatch[1].trim();
        rest = rest.slice(termMatch[0].length);
      }
      // 模型偶尔会调换 [短义]、(原形)、/音标/ 的顺序，按头部循环解析至多三项。
      for (let i = 0; i < 3; i += 1) {
        if (!gloss) {
          const glossMatch = rest.match(/^[[【]([^\]】]{1,40})[\]】]\s*/);
          if (glossMatch) {
            gloss = glossMatch[1].trim();
            rest = rest.slice(glossMatch[0].length);
            continue;
          }
        }
        if (!base) {
          const baseMatch = rest.match(/^[(（]([^)）]{1,60})[)）]\s*/);
          if (baseMatch) {
            base = baseMatch[1].trim();
            rest = rest.slice(baseMatch[0].length);
            continue;
          }
        }
        if (!ipa) {
          const ipaMatch = rest.match(/^\/([^/\n]{1,80})\/\s*/);
          if (ipaMatch) {
            ipa = ipaMatch[1].trim();
            rest = rest.slice(ipaMatch[0].length);
            continue;
          }
        }
        break;
      }
      const [meaning, ...note] = rest.split(/\s*(?:——|—|--)\s*|\s+[–-]\s+/);
      if (!term) term = meaning.split(/\s+/)[0] || "";
      return {
        term,
        gloss: gloss || deriveGloss(meaning),
        base: base.toLowerCase() === term.toLowerCase() ? "" : base,
        ipa,
        meaning: meaning.trim(),
        note: note.join(" — ").trim()
      };
    }).filter((item) => item.term);
  }

  // 模型偶尔漏写 [短义]：取释义里词性之后的第一个义项；以英文开头（C1 级别的英文释义）就不硬取，避免旁注过长。
  function deriveGloss(meaning) {
    const first = String(meaning || "")
      .replace(/^(?:(?:[a-z]{1,6}\.|phr|idiom)[\s/&]*)+/i, "")
      .split(/[;；,，、]/)[0]
      .replace(/==|\*\*/g, "")
      .trim();
    return first && first.length <= 10 && !/[A-Za-z]/.test(first) ? first : "";
  }

  // 文章脉络：每行 “¶1-2: 大意”，段号转成可跳转的范围；没有段号的行原样保留。
  function parseOutlineItems(md) {
    return parseListLines(md).map((line) => {
      const match = line.match(/^¶\s*(\d+)(?:\s*[-–—~]\s*¶?\s*(\d+))?\s*[:：]?\s*/);
      if (!match) return { from: 0, to: 0, text: line };
      const from = Number(match[1]);
      const to = match[2] ? Number(match[2]) : from;
      return { from, to: Math.max(from, to), text: line.slice(match[0].length).trim() };
    });
  }

  function parseNoteItems(md) {
    const items = [];
    let current = null;
    for (const rawLine of String(md || "").split("\n")) {
      const heading = rawLine.trim().match(/^#{2,4}\s+(.+)$/);
      if (heading) {
        current = { title: heading[1].trim(), lines: [] };
        items.push(current);
        continue;
      }
      if (!current) {
        if (!rawLine.trim()) continue;
        current = { title: "", lines: [] };
        items.push(current);
      }
      current.lines.push(rawLine);
    }
    return items;
  }

  // 输出里的固定英文标签（Explain / Core ...）由页面按界面语言显示，兼容模型偶尔写成小写。
  function parseLabeledLine(line) {
    const match = String(line || "").match(/^([A-Za-z]{2,12})\s*[:：]\s*(.*)$/);
    const label = match && NOTE_LABELS.get(match[1].toLowerCase());
    return label ? { label, text: match[2] } : { label: "", text: String(line || "") };
  }

  // 只做同长度替换，替换后的下标仍能对应原文。
  function foldQuotes(text) {
    return String(text || "")
      .replace(/[\u2018\u2019\u201b\u2032]/g, "'")
      .replace(/[\u201c\u201d\u2033]/g, "\"")
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u00a0/g, " ");
  }

  function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function wrapWordBoundary(phrase, pattern) {
    const start = /^\w/.test(phrase) ? "\\b" : "";
    const end = /\w$/.test(phrase) ? "\\b" : "";
    return `${start}${pattern}${end}`;
  }

  function createExactPattern(phrase) {
    const folded = foldQuotes(phrase).trim();
    if (!folded) return null;
    const body = folded.split(/\s+/).map(escapeRegExp).join("\\s+");
    return new RegExp(wrapWordBoundary(folded, body), "gi");
  }

  // 退化成单动词/虚词时容易误标普通词并拉偏后续游标，跳过这类高频停用词。
  const STOPWORD_HEADS = new Set([
    "a", "an", "the", "be", "am", "is", "are", "was", "were", "been", "being",
    "have", "has", "had", "do", "does", "did", "make", "take", "get", "give",
    "put", "go", "come", "keep", "let", "set", "run", "hold", "bring", "turn",
    "look", "see", "say", "tell", "ask", "use", "find", "work", "call", "try",
    "feel", "become", "leave", "mean", "play", "move", "live", "pay", "hear",
    "show", "in", "on", "at", "to", "for", "of", "with", "by", "from", "as",
    "up", "out", "off", "over", "under", "into", "about", "not", "no", "it",
    "this", "that", "one", "all", "more", "most", "so", "such", "too", "very"
  ]);

  // 词汇表常写原形（barricade / fall apart / mar / level），正文是屈折形式（barricades / falling apart / marred / levelled）：
  // 仅允许英文标准屈折后缀白名单，避免 cite->city、rate->ratio、case->cash、bare->bar 等假阳性。
  function createFuzzyWordPattern(word) {
    if (word.length <= 2 || word.includes("'")) return escapeRegExp(word);
    if (/ie$/i.test(word)) {
      return `${escapeRegExp(word.slice(0, -2))}(?:ie(?:s|d|'s)?|ying)`;
    }
    if (/[^aeiou]y$/i.test(word)) {
      return `${escapeRegExp(word.slice(0, -1))}(?:y(?:s|ing|'s)?|ies|ied|ier|iest)`;
    }
    if (/e$/i.test(word)) {
      return `${escapeRegExp(word.slice(0, -1))}(?:e(?:s|d|r|st|ing|'s)?|ing)`;
    }
    if (/ic$/i.test(word)) {
      return `${escapeRegExp(word)}(?:s|k(?:ed|ing)|'s)?`;
    }
    if (/[aeiou][bcdfgjklmnpqrstvz]$/i.test(word)) {
      const last = escapeRegExp(word[word.length - 1]);
      return `${escapeRegExp(word)}(?:s|es|ed|ing|er|est|'s|${last}(?:ed|ing|er|est))?`;
    }
    return `${escapeRegExp(word)}(?:s|es|ed|ing|er|est|'s)?`;
  }

  function createFuzzyPattern(phrase) {
    const words = foldQuotes(phrase).trim().split(/[\s-]+/).filter(Boolean);
    if (!words.length || words.some((word) => !/^[A-Za-z']+$/.test(word))) return null;
    const body = words.map(createFuzzyWordPattern).join("[\\s-]+");
    return new RegExp(`\\b${body}\\b`, "gi");
  }

  function findPattern(text, pattern, fromIndex, isFree) {
    if (!pattern) return null;
    pattern.lastIndex = Math.max(0, fromIndex || 0);
    for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
      if (!match[0]) {
        pattern.lastIndex += 1;
        continue;
      }
      const range = { start: match.index, end: match.index + match[0].length };
      if (!isFree || isFree(range)) return range;
    }
    return null;
  }

  // 搭配常写成不连续的形式（prevent ... from / level the blame at sb），完整词条精确与模糊匹配都失败后，
  // 才退回到省略号或占位词之前的部分，并跳过退化为高频单停用词/轻动词的情况。
  function getSearchTermGroups(item) {
    const primary = [];
    for (const candidate of [item.term, item.base]) {
      const value = String(candidate || "").trim();
      if (value && !primary.includes(value)) primary.push(value);
    }
    const fallback = [];
    for (const term of primary) {
      const head = term.split(/\s*(?:\.{3}|\u2026)\s*|\s+(?:sb|sth|someone|something|one's)\b/i)[0].trim();
      if (!head || head === term || primary.includes(head) || fallback.includes(head)) continue;
      const headWords = foldQuotes(head).split(/[\s-]+/).filter(Boolean);
      if (headWords.length === 1 && (headWords[0].length <= 2 || STOPWORD_HEADS.has(headWords[0].toLowerCase()))) {
        continue;
      }
      fallback.push(head);
    }
    return { primary, fallback };
  }

  // 按“词汇表顺序 = 出现顺序”从上一个词的位置往后找，找不到再从头找；关键句只要求逐字出现。
  function buildParagraphHighlights(paragraphs, keySentences, vocabItems) {
    const texts = (paragraphs || []).map((text) => foldQuotes(text));
    const ranges = texts.map(() => []);
    const overlaps = (list, range) => list.some((item) => item.kind === range.kind && range.start < item.end && item.start < range.end);

    for (const sentence of keySentences || []) {
      const candidates = [sentence];
      const unquoted = sentence.replace(/^["'\u201c\u2018](.*)["'\u201d\u2019]$/s, "$1");
      if (unquoted !== sentence) candidates.push(unquoted);
      let placed = false;
      for (const candidate of candidates) {
        const pattern = createExactPattern(candidate);
        for (let p = 0; p < texts.length && !placed; p += 1) {
          const range = findPattern(texts[p], pattern, 0, (r) => !overlaps(ranges[p], { ...r, kind: "key" }));
          if (range) {
            ranges[p].push({ ...range, kind: "key" });
            placed = true;
          }
        }
        if (placed) break;
      }
    }

    let cursor = { paragraph: 0, offset: 0 };
    (vocabItems || []).forEach((item, index) => {
      const { primary, fallback } = getSearchTermGroups(item);
      const patterns = [
        ...primary.map(createExactPattern),
        ...primary.map(createFuzzyPattern),
        ...fallback.map(createExactPattern),
        ...fallback.map(createFuzzyPattern)
      ];
      // 先找当前段剩余部分和后面各段，最后才绕回开头，含当前段已经走过的部分。
      const order = [[cursor.paragraph, cursor.offset]];
      for (let p = cursor.paragraph + 1; p < texts.length; p += 1) order.push([p, 0]);
      for (let p = 0; p < cursor.paragraph; p += 1) order.push([p, 0]);
      if (cursor.offset > 0) order.push([cursor.paragraph, 0]);
      for (const pattern of patterns) {
        for (const [p, from] of order) {
          if (p >= texts.length) continue;
          const range = findPattern(texts[p], pattern, from, (r) => !overlaps(ranges[p], { ...r, kind: "term" }));
          if (range) {
            ranges[p].push({ ...range, kind: "term", index });
            cursor = { paragraph: p, offset: range.end };
            return;
          }
        }
      }
    });

    ranges.forEach((list) => list.sort((a, b) => a.start - b.start || b.end - a.end));
    return ranges;
  }

  // 低温度生成偶尔陷入短词或整句/整条词条复读，会一直写到 max_tokens；检测到就中止并剥离全部尾部复读。
  const REPETITION_WINDOW_CHARS = 1600;
  const REPETITION_MAX_UNIT_CHARS = 120;
  const REPETITION_MIN_CHARS = 120;
  const REPETITION_MIN_REPEATS = 4;
  const CLEAN_UNIT_END_PATTERN = /[\s.!?。！？；;,，]$/;

  function findRepetitionLoop(text) {
    const value = String(text || "");
    if (value.length < REPETITION_MIN_CHARS) return null;
    const windowStart = Math.max(0, value.length - REPETITION_WINDOW_CHARS);
    const tailLen = value.length - windowStart;
    const maxUnit = Math.min(REPETITION_MAX_UNIT_CHARS, Math.floor(tailLen / REPETITION_MIN_REPEATS));
    const end = value.length;

    // 优先检测尾部完整单元重复，按整单元步进回溯至全文真正起点；
    // 若流式截断导致命中了旋转单元（末尾是半截词条），回退到周期起点以还原完整单元并清掉尾部半截残余。
    for (let unitLen = 1; unitLen <= maxUnit; unitLen += 1) {
      if (value.charCodeAt(end - 1) !== value.charCodeAt(end - 1 - unitLen)) continue;
      const unit = value.slice(end - unitLen, end);
      let pos = end - unitLen;
      let repeats = 1;
      while (pos >= unitLen && value.slice(pos - unitLen, pos) === unit) {
        pos -= unitLen;
        repeats += 1;
      }
      if (repeats >= REPETITION_MIN_REPEATS && repeats * unitLen >= REPETITION_MIN_CHARS) {
        let backStart = pos;
        while (backStart > 0 && value.charCodeAt(backStart - 1) === value.charCodeAt(backStart - 1 + unitLen)) {
          backStart -= 1;
        }
        const backLen = pos - backStart;
        if (backLen > 0) {
          const shiftedUnit = value.slice(backStart, backStart + unitLen);
          if (!CLEAN_UNIT_END_PATTERN.test(unit) && (CLEAN_UNIT_END_PATTERN.test(shiftedUnit) || backLen >= 2)) {
            return { start: backStart, unit: shiftedUnit };
          }
        }
        return { start: pos, unit };
      }
    }

    // 流式在半句处中止且不足 4 个旋转整周期时，退回周期后缀检测覆盖整句/词条复读。
    for (let unitLen = 2; unitLen <= maxUnit; unitLen += 1) {
      if (value.charCodeAt(end - 1) !== value.charCodeAt(end - 1 - unitLen)) continue;
      let i = end - 1;
      while (i >= unitLen && value.charCodeAt(i) === value.charCodeAt(i - unitLen)) {
        i -= 1;
      }
      const start = i + 1 - unitLen;
      const span = end - start;
      if (span >= REPETITION_MIN_CHARS && Math.floor(span / unitLen) >= REPETITION_MIN_REPEATS) {
        return { start, unit: value.slice(start, start + unitLen) };
      }
    }

    return null;
  }

  function hasRepetitionLoop(text) {
    return Boolean(findRepetitionLoop(text));
  }

  // 循环去掉尾部复读，只保留一次，避免超长复读裁剪后仍有残余；已生成的正常内容照常展示。
  function trimRepetitionLoop(text) {
    let current = String(text || "");
    for (let guard = 0; guard < 16; guard += 1) {
      const loop = findRepetitionLoop(current);
      if (!loop) break;
      const next = `${current.slice(0, loop.start)}${loop.unit}`.trimEnd();
      if (next.length >= current.length) break;
      current = next;
    }
    return current;
  }

  function countEnglishWords(text) {
    return (String(text || "").match(/[A-Za-z][A-Za-z'\u2019-]*/g) || []).length;
  }

  const api = {
    STUDY_PROMPT_VERSION,
    STUDY_CACHE_PREFIX,
    STUDY_CAPTURE_MAX_CHARS,
    STUDY_SOURCE_MAX_CHARS,
    STUDY_MIN_SOURCE_CHARS,
    STUDY_MIN_SELECTION_CHARS,
    STUDY_MIN_CONTEXT_SELECTION_CHARS,
    STUDY_MAX_TOKENS,
    DEFAULT_STUDY_LEVEL,
    STUDY_LEVEL_IDS,
    normalizeStudyLevel,
    prepareStudySource,
    isMostlyEnglishText,
    formatLocalStudyArticle,
    getLocalSelectionArticle,
    buildStudyMessages,
    createStudyCacheKey,
    parseStudyOutput,
    mergeLocalStudyArticle,
    isCompleteStudyOutput,
    parseArticleBlocks,
    parseKeySentences,
    parseTitle,
    parseVocabItems,
    parseOutlineItems,
    parseNoteItems,
    parseLabeledLine,
    buildParagraphHighlights,
    hasRepetitionLoop,
    trimRepetitionLoop,
    countEnglishWords
  };

  root.LLMStudyMode = api;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
