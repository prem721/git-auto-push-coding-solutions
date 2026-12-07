const extApi = typeof browser !== "undefined" ? browser : chrome;

const LANG_EXT = {
    python: "py",
    python3: "py",
    pypy3: "py",
    py: "py",
    javascript: "js",
    "node.js": "js",
    js: "js",
    typescript: "ts",
    cpp: "cpp",
    "c++": "cpp",
    "c++17": "cpp",
    "c++20": "cpp",
    "gnu c++17": "cpp",
    "gnu c++20": "cpp",
    c: "c",
    java: "java",
    java8: "java",
    java11: "java",
    java17: "java",
    go: "go",
    golang: "go",
    rust: "rs",
    ruby: "rb",
    swift: "swift",
    kotlin: "kt",
    sql: "sql",
    mysql: "sql"
};

function cleanCode(text) {
    return (text || "").replace(/\u00a0/g, " ");
}

function getEditorCode() {
    const textarea = document.querySelector(
        "textarea#sourceCodeTextarea, textarea[name='source'], textarea.inputarea"
    );
    if (textarea && typeof textarea.value === "string" && textarea.value.trim().length > 0) {
        return cleanCode(textarea.value);
    }

    const monacoLines = document.querySelectorAll(".monaco-editor .view-lines .view-line");
    if (monacoLines.length) {
        return Array.from(monacoLines)
            .map((line) => cleanCode(line.textContent))
            .join("\n");
    }

    const cmLines = document.querySelectorAll(".CodeMirror-code .CodeMirror-line");
    if (cmLines.length) {
        return Array.from(cmLines)
            .map((line) => cleanCode(line.textContent))
            .join("\n");
    }

    const aceLines = document.querySelectorAll(".ace_editor .ace_line");
    if (aceLines.length) {
        return Array.from(aceLines)
            .map((line) => cleanCode(line.textContent))
            .join("\n");
    }

    return "";
}

function extractRuntime(text) {
    const match = (text || "").match(/(\d+(?:\.\d+)?\s*(?:ms|s|sec))/i);
    return match ? match[1].replace(/\s+/g, "") : "N/A";
}

function getHeadingTitle(fallbackSlug) {
    const h1 = document.querySelector("h1");
    const text = h1?.textContent?.trim();
    return text && text.length < 140 ? text : fallbackSlug;
}

function hasFailedOrPartialTests(text) {
    if (
        /\b(Wrong Answer|Time Limit Exceeded|Memory Limit Exceeded|Runtime Error|Compile Error|Compilation Error|Output Limit Exceeded|Presentation Error)\b/i.test(
            text
        )
    ) {
        return true;
    }

    const tcMatch = text.match(/(\d+)\s*\/\s*(\d+)\s*test\s*cases?\s*passed/i);
    if (tcMatch) {
        const passed = Number(tcMatch[1]);
        const total = Number(tcMatch[2]);
        if (!total || passed < total) return true;
    }

    return false;
}

const PLATFORMS = {
    leetcode: {
        match: (host) => host.includes("leetcode.com"),
        getSlug: () => window.location.pathname.match(/\/problems\/([^/]+)/)?.[1] || "unknown-problem",
        getTitle: (slug) =>
            document.querySelector('a[href^="/problems/"]')?.textContent?.trim() || getHeadingTitle(slug),
        getLanguage: () =>
            document
                .querySelector('button[id^="headlessui-listbox-button"], [data-cy="lang-select"]')
                ?.textContent?.trim()
                .toLowerCase() || "txt",
        getVerdictText: () =>
            document.querySelector('[data-e2e-locator="submission-result"]')?.textContent || "",
        isAllPassed: (text) => /\bAccepted\b/.test(text) && !hasFailedOrPartialTests(text),
        getCode: () => getEditorCode()
    },

    codeforces: {
        match: (host) => host.includes("codeforces.com"),
        getSlug: () => {
            const m1 = window.location.pathname.match(/\/contest\/(\d+)\/problem\/([A-Za-z0-9]+)/);
            if (m1) return `${m1[1]}-${m1[2].toLowerCase()}`;
            const m2 = window.location.pathname.match(/\/problemset\/problem\/(\d+)\/([A-Za-z0-9]+)/);
            if (m2) return `${m2[1]}-${m2[2].toLowerCase()}`;
            return "cf-problem";
        },
        getTitle: (slug) =>
            document.querySelector(".problem-statement .title")?.textContent?.trim() || getHeadingTitle(slug),
        getLanguage: () =>
            document.querySelector('select[name="programTypeId"] option:checked')?.textContent?.trim().toLowerCase() ||
            document.querySelector('[class*="language"]')?.textContent?.trim().toLowerCase() ||
            "txt",
        getVerdictText: () =>
            document.querySelector(".verdict-accepted, .status-verdict-cell, #pageContent")?.textContent || "",
        isAllPassed: (text) =>
            /\bAccepted\b|\bHappy New Year!\b/i.test(text) && !hasFailedOrPartialTests(text),
        getCode: () => getEditorCode()
    },

    geeksforgeeks: {
        match: (host) => host.includes("geeksforgeeks.org"),
        getSlug: () => window.location.pathname.match(/\/problems\/([^/]+)/)?.[1] || "gfg-problem",
        getTitle: (slug) => getHeadingTitle(slug),
        getLanguage: () =>
            document
                .querySelector('[class*="language-dropdown"], [class*="lang-dropdown"]')
                ?.textContent?.trim()
                .toLowerCase() || "txt",
        getVerdictText: () =>
            document.querySelector('[class*="result"], [class*="output"], main')?.textContent || "",
        isAllPassed: (text) =>
            /\b(Problem Solved Successfully|Correct Answer|Accepted)\b/i.test(text) &&
            !hasFailedOrPartialTests(text),
        getCode: () => getEditorCode()
    },

    codechef: {
        match: (host) => host.includes("codechef.com"),
        getSlug: () => {
            const parts = window.location.pathname.split("/").filter(Boolean);
            const idx = parts.indexOf("problems");
            return idx !== -1 && parts[idx + 1] ? parts[idx + 1] : "codechef-problem";
        },
        getTitle: (slug) => getHeadingTitle(slug),
        getLanguage: () =>
            document
                .querySelector('[data-testid*="language"], [class*="language"]')
                ?.textContent?.trim()
                .toLowerCase() || "txt",
        getVerdictText: () =>
            document.querySelector('[class*="status"], [class*="verdict"], main')?.textContent || "",
        isAllPassed: (text) => /\b(accepted|AC)\b/m.test(text) && !hasFailedOrPartialTests(text),
        getCode: () => getEditorCode()
    },

    hackerrank: {
        match: (host) => host.includes("hackerrank.com"),
        getSlug: () =>
            window.location.pathname.match(/\/challenges\/([^/]+)/)?.[1] || "hackerrank-challenge",
        getTitle: (slug) => getHeadingTitle(slug),
        getLanguage: () =>
            document
                .querySelector('.Select-value-label, [data-testid="language-selector"], [class*="language"]')
                ?.textContent?.trim()
                .toLowerCase() || "txt",
        getVerdictText: () =>
            document.querySelector('.challenge-response, [class*="status"], main')?.textContent || "",
        isAllPassed: (text) =>
            /\b(Congratulations!|Accepted)\b/i.test(text) && !hasFailedOrPartialTests(text),
        getCode: () => getEditorCode()
    }
};

function detectPlatform() {
    const host = window.location.hostname;
    for (const [key, adapter] of Object.entries(PLATFORMS)) {
        if (adapter.match(host)) {
            return { key, adapter };
        }
    }
    return null;
}

function resolveExtension(rawLang) {
    const cleaned = (rawLang || "txt").toLowerCase().trim();
    if (LANG_EXT[cleaned]) return LANG_EXT[cleaned];

    for (const [key, ext] of Object.entries(LANG_EXT)) {
        if (cleaned.includes(key)) return ext;
    }
    return cleaned.replace(/[^a-z0-9]/g, "").slice(0, 6) || "txt";
}

let waitingForResult = false;
let submittedCodeSnapshot = "";
let submittedLanguageSnapshot = "";
let lastPushedSignature = "";
let debounceTimer = null;

function isSubmitButton(el) {
    if (!el) return false;
    const btn = el.closest('button, [role="button"], input[type="submit"]');
    if (!btn) return false;

    const label = (
        btn.getAttribute("aria-label") ||
        btn.getAttribute("data-e2e-locator") ||
        btn.textContent ||
        ""
    )
        .trim()
        .toLowerCase();

    return /\bsubmit\b/.test(label);
}

document.addEventListener(
    "click",
    (event) => {
        const current = detectPlatform();
        if (!current) return;
        if (!isSubmitButton(event.target)) return;

        const code = (getEditorCode() || "").trim();
        if (!code) return;

        waitingForResult = true;
        submittedCodeSnapshot = code;
        submittedLanguageSnapshot = current.adapter.getLanguage();

        setTimeout(() => {
            waitingForResult = false;
        }, 60000);
    },
    true
);

function evaluateSubmission() {
    if (!waitingForResult) return;

    const current = detectPlatform();
    if (!current) return;

    const { key: platform, adapter } = current;
    const verdictText = adapter.getVerdictText();
    if (!verdictText) return;

    if (hasFailedOrPartialTests(verdictText)) {
        waitingForResult = false;
        return;
    }

    if (!adapter.isAllPassed(verdictText)) return;

    const code = (submittedCodeSnapshot || adapter.getCode() || "").trim();
    if (!code) return;

    const slug = adapter.getSlug();
    const title = adapter.getTitle(slug);
    const language = submittedLanguageSnapshot || adapter.getLanguage();
    const ext = resolveExtension(language);
    const runtime = extractRuntime(verdictText);

    const signature = `${platform}:${slug}:${language}:${code.length}:${code.slice(0, 100)}`;
    if (signature === lastPushedSignature) {
        waitingForResult = false;
        return;
    }

    waitingForResult = false;
    lastPushedSignature = signature;

    extApi.runtime.sendMessage({
        action: "PUSH_SUBMISSION",
        submission: {
            platform,
            slug,
            title,
            language,
            ext,
            runtime,
            code
        }
    });
}

const observer = new MutationObserver(() => {
    if (!waitingForResult) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(evaluateSubmission, 800);
});

if (document.body) {
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
}