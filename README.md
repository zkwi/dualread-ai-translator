# DualRead AI Translator - AI Bilingual Webpage Translation Chrome Extension

[简体中文](README.zh-CN.md)

DualRead AI Translator is an open-source Chrome extension for AI bilingual webpage translation. It keeps the original webpage text visible and inserts AI translations nearby, making it easier to read foreign-language news, social posts, Q&A pages, documentation, and long articles without losing source context.

It is designed as a lightweight OpenAI-compatible web translator: bring your own API key, choose a model, translate only the current reading area, and keep token cost under control.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Chrome MV3](https://img.shields.io/badge/Chrome-MV3-4285F4.svg)
![OpenAI Compatible](https://img.shields.io/badge/API-OpenAI--compatible-111827.svg)

## Preview

![Bilingual translation preview](docs/images/bilingual-demo.png)

![Popup control panel](docs/images/popup-demo.png)

## Why DualRead AI Translator

- **Bilingual webpage translation**: original text stays in place, translation appears underneath.
- **Chrome AI translator workflow**: translate with OpenAI, DeepSeek, DashScope/Qwen, local models, or any OpenAI-compatible API.
- **Viewport-first translation**: translate the current screen and nearby content instead of sending the whole page.
- **Dynamic page support**: keep one translation record across scrolling feeds, expanded posts, source edits, and React-style re-renders without duplicate requests.
- **Structure-aware layout**: place translations safely in blocks, table cells, lists, Flex/Grid rows, clipped previews, and Web Component layouts without rewriting host layout styles.
- **Responsive reading styles**: adapt spacing for compact cards, mobile screens, and long articles while respecting RTL and vertical writing modes.
- **Auto translate with language skip**: translate foreign-language pages automatically and skip pages already dominated by the target language.
- **Right-click translation**: translate the current webpage or selected text from the context menu.
- **AI study mode**: open an English page as a clean lesson for your level (CET-4, CET-6, B2, or C1), with soft vocabulary highlights and short in-line glosses, underlined key sentences, and paragraph translations available through each paragraph's **Tr** button, plus a word list and brief grammar, long-sentence, and outline notes.
- **Responsive and cost-aware**: plain-text streaming per paragraph, small concurrency, per-page budgets, and local paragraph cache.
- **Privacy-conscious**: no project server, no analytics, no bundled developer API key.

## Use Cases

DualRead works best for:

- Reading English news websites with Simplified Chinese translations.
- Translating X/Twitter posts, Reddit threads, Quora answers, and forum pages.
- Reading documentation, GitHub README files, Wikipedia articles, and technical blogs.
- Comparing the original paragraph with the translated paragraph while learning a language.

Default direction: English -> Simplified Chinese. The extension UI supports Simplified Chinese, Traditional Chinese, English, and Japanese.

## Install

1. Open `chrome://extensions/`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the `dualread-ai-translator` folder.
5. After changing code, refresh the extension card and reload the target webpage.

To update a Git checkout, run `git pull --ff-only` in the repository, reload the DualRead card at `chrome://extensions/`, and refresh the original webpage. No build or reinstall is needed; reloading preserves your API settings. If an existing lesson loses its connection, reopen study mode from the original page.

## Setup

Open the extension popup, click **Open settings**, then configure:

```text
Provider: OpenAI / DeepSeek / DashScope / Local compatible service / Custom
API Key: your own provider key
Model: for example gpt-4o-mini or deepseek-v4-flash
API URL: an OpenAI-compatible Chat Completions endpoint
```

Common API URLs:

```text
OpenAI    https://api.openai.com/v1/chat/completions
DeepSeek  https://api.deepseek.com/chat/completions
DashScope https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions
Local     http://localhost:8000/v1/chat/completions
```

Settings are saved automatically. The project does not include or require any developer-owned API key.

The settings page keeps provider, model, API Key, custom endpoint, Thinking controls, and API testing together in **API connection**. The custom endpoint field appears for both the Custom and Local compatible service providers. Interface language, prompt, concurrency, and maintenance actions live in the collapsed **Advanced settings** section.

The interface follows the browser language by default and can be changed in Advanced settings, while translation languages remain independent. You can translate English to Simplified Chinese, Japanese to Traditional Chinese, or any other provider-supported direction.

Strongly recommended: keep **disable controllable thinking** enabled in **API connection**. Thinking/reasoning mode can make translation much slower. **Auto select** does not hard-code providers from the URL or model name. Clicking **Test API** probes the supported control shape and saves the result. Changing the API URL or model requires another test; no extra Thinking field is sent before that test succeeds.

### OpenCode / Bifrost

Select Custom and enter your gateway's Chat Completions endpoint, gateway key, and model (for example, `workbuddy-opencode-go/deepseek-v4-flash`). Direct OpenCode connections use the official endpoint and an unprefixed model name.

The `opencode.ai` host and model routes whose provider prefix ends in `opencode` or `opencode-go` automatically receive `x-opencode-session`. Paragraphs, scrolling, and reconnections share the current page translation session. Restarting translation or opening another page creates a new session. Each API test has its own session, reused across parameter probes and retries. Legacy batch messages receive one session per batch task.

For DeepSeek Flash, keep **disable controllable thinking** enabled and select `thinking.type: disabled`, then test the API. Unchecking the control or omitting the parameter does not actively disable thinking. Reload the extension and target pages after updating the code.

## Usage

- **Start translation**: translate visible and nearby readable content.
- **Translate current screen**: limit scanning to the current viewport area.
- **Hide / Show translations**: temporarily switch between translated view and original view.
- **Clear translations**: remove inserted translations from the current page.
- **Right-click page**: translate the current page.
- **Right-click selected text**: translate only the selected text.
- **AI study mode**: click **AI study mode** in the popup, or right-click and choose **Read in AI study mode**.

Page translation first checks the page language. Pages already in the target language are skipped; otherwise DualRead translates readable visible and nearby blocks, including short headings and labels. Selected-text translation remains available for small mixed-language snippets.

### AI study mode

Study mode sends the page text to your configured model once and opens the result in a new tab. The AI extracts the article from the page, copies it word for word, and writes the study notes; DualRead then marks the listed key words (bold with a soft amber highlight, a short gloss right after the word, click for details) and key sentences (a fine underline) in the article. Translations stay hidden until you click the **Tr** button at the end of a paragraph; only that button shows or hides its translation. Below the article you get the key words and phrases, short grammar, long-sentence, and outline notes, and a full translation that is collapsed until you open it.

- Choose CET-4, CET-6, B2, or C1 at the top of the reader. Each level is generated once per page and cached locally; switching back is instant, and **Regenerate** asks the AI again.
- Select a passage first to study only that part. From the context menu a sentence or two is enough; the popup button needs about 80 characters, so a word left selected earlier is ignored. Otherwise DualRead reads the page's main article area, or the whole page when there is none.
- The lesson prints cleanly (or saves as PDF) without the toolbar, keeping the highlights.
- Long pages are cut to about 12,000 characters, and the reader says when only the first part was covered. Study mode currently supports English content only.
- It uses the same API connection as translation. With DeepSeek Flash in non-thinking mode, a 900-word news article takes about 30 seconds and roughly 5,000 output tokens; the article appears within a second or two and the notes stream in after it. Keep thinking disabled (Test API in settings), or generation becomes much slower.
- The notes are AI-generated and can contain mistakes, especially grammar labels. Check important points against a dictionary.

## FAQ

### Does DualRead translate the whole page?

Not by default. DualRead focuses on the current viewport and nearby content to reduce API requests and token cost.

### Which AI providers are supported?

Any OpenAI-compatible Chat Completions API can work. Built-in presets cover OpenAI, DeepSeek, DashScope/Qwen, local compatible services, and custom endpoints.

### Can DualRead disable model thinking mode?

Yes, and it is strongly recommended for translation speed. Keep **Strongly recommended: disable controllable thinking** enabled, choose **Auto select**, and click **Test API**. DualRead tries the next control shape only when the endpoint explicitly rejects a Thinking field; authentication, rate-limit, model, network, and timeout errors stop immediately. A manual strategy remains available in advanced settings.

### Where is my API key stored?

The API key is stored locally in Chrome extension storage. It is not sent to any project-owned server.

### Can I use a different UI language from the translation target?

Yes. The interface follows the browser language by default, can be changed in Advanced settings, and remains independent from source and target languages. The extension UI includes Simplified Chinese, Traditional Chinese, English, and Japanese localization.

## Privacy

- API Key, settings, and translation cache are stored locally in Chrome extension storage.
- Webpage text is sent only to the API endpoint configured by the user.
- Study mode sends the selected text or the page's main text (up to about 12,000 characters), the page title, and the site name when you open it. The captured text stays in session storage and is cleared when the browser closes; finished lessons are cached locally (up to 20).
- The extension does not run a project-owned server and does not include analytics.
- Do not paste real API keys into issues, screenshots, or public bug reports.

See [PRIVACY.md](PRIVACY.md) for details.

## Development

```bash
npm install
npm run check
npm test
npm run test:layout
npm run test:samples
npm run test:all
```

Useful scripts:

```bash
npm run audit:public        # scan for keys, local paths, version drift, and locale problems
```

UI strings live in `_locales/{zh_CN,zh_TW,en,ja}/messages.json` and are edited by hand. `npm run test:shared` fails when a key is missing from any locale, and `npm run audit:public` rejects unused keys, untranslated fallbacks, mismatched `$1` substitutions, and simplified characters left in the Traditional Chinese file.

GitHub Actions runs the publication audit, unit tests, browser fixtures, the layout matrix, and the extension smoke test on every push and pull request. Real-site samples (`npm run test:samples`) stay local because they depend on live pages.

Start with the [documentation index](docs/README.md). Development notes are in [docs/development.md](docs/development.md), and manual sample pages are listed in [test-pages.md](test-pages.md).

## Open Source Hygiene

Before sharing or publishing:

1. Run `npm run check`.
2. Confirm screenshots do not show API keys, accounts, or private pages.
3. Confirm `.env`, `.npmrc`, archives, CRX files, and private keys are not committed.
4. If publishing the Git history, check commit author name/email first.

## Keywords

Chrome extension, AI translator, bilingual webpage translation, webpage translator, OpenAI-compatible translator, DeepSeek translator, Qwen translator, browser extension translation, English to Chinese translator.

## Links

- [Simplified Chinese README](README.zh-CN.md)
- [Privacy](PRIVACY.md)
- [Security](SECURITY.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
- [License](LICENSE)
