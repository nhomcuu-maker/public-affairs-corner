(() => {
    "use strict";

    const STORAGE_KEY = "gds-language";
    const SCRIPT_URL = document.currentScript
        ? document.currentScript.src
        : new URL("./js/gds-i18n.js", window.location.href).href;
    const LOCALE_URL = new URL("../locales/en.json?v=20261219", SCRIPT_URL);

    let dictionary = {};
    let lowerDictionary = {};
    let currentLanguage = localStorage.getItem(STORAGE_KEY) || "vi";

    const originalTexts = new WeakMap();
    const originalAttributes = new WeakMap();
    let originalTitle = "";

    const attributes = ["placeholder", "title", "aria-label", "alt"];

    function normalize(text) {
        return String(text || "")
            .normalize("NFC")
            .replace(/\s+/g, " ")
            .trim();
    }

    function translatePatterns(norm) {
        let m;
        if ((m = norm.match(/^Nguồn:\s*(.+)$/i))) {
            return "Source: " + (dictionary[m[1]] || lowerDictionary[m[1].toLowerCase()] || m[1]);
        }
        if ((m = norm.match(/^Cập nhật(?:\s+lần\s+cuối)?:\s*(.+)$/i))) {
            return "Last updated: " + m[1];
        }
        if ((m = norm.match(/^Bước\s+(\d+)\s*:\s*(.+)$/i))) {
            return `Step ${m[1]}: ` + (dictionary[m[2]] || lowerDictionary[m[2].toLowerCase()] || m[2]);
        }
        if ((m = norm.match(/^Tìm thấy\s+(\d+)\s+(kết quả|văn bản|bài viết)(.*)$/i))) {
            const noun = m[2].toLowerCase() === "kết quả" ? "results" : "documents";
            return `Found ${m[1]} ${noun}${m[3] || ""}`;
        }
        if ((m = norm.match(/^Trang\s+(\d+)$/i))) {
            return `Page ${m[1]}`;
        }
        if (/^Phạm vi hỗ trợ:\s*chỉ tra cứu pháp luật/i.test(norm)) {
            return "Scope: legal, administrative procedures, civic rights, and scam prevention only. Do not share OTPs, passwords, or personal data; answers are for reference only.";
        }
        return null;
    }

    function translate(text) {
        if (currentLanguage === "vi") return text;
        const norm = normalize(text);
        if (!norm) return text;
        if (dictionary[norm]) return dictionary[norm];

        const lower = norm.toLowerCase();
        if (lowerDictionary[lower]) {
            const hit = lowerDictionary[lower];
            if (norm === norm.toUpperCase() && norm !== norm.toLowerCase()) {
                return hit.toUpperCase();
            }
            return hit;
        }

        const patterned = translatePatterns(norm);
        if (patterned) return patterned;

        // Prefix match for titles/summaries truncated with "..." or "…"
        if (norm.endsWith("...") || norm.endsWith("…")) {
            const stem = norm.replace(/(\.\.\.|…)+$/, "").trim().toLowerCase();
            if (stem.length >= 12) {
                for (const [kLower, v] of Object.entries(lowerDictionary)) {
                    if (kLower.startsWith(stem)) {
                        return v.length > norm.length + 15 ? v.slice(0, norm.length).trimEnd() + "..." : v;
                    }
                }
            }
        }

        return text;
    }

    function translatePage() {
        document.documentElement.lang = currentLanguage;

        if (!originalTitle) originalTitle = document.title;
        if (originalTitle) {
            document.title = currentLanguage === "en" ? translate(originalTitle) : originalTitle;
        }

        const walker = document.createTreeWalker(
            document.documentElement,
            NodeFilter.SHOW_TEXT
        );

        while (walker.nextNode()) {
            const node = walker.currentNode;
            const parent = node.parentElement;

            if (!parent || !node.textContent.trim()) continue;
            if (parent.closest(
                "script, style, noscript, textarea, code, pre, [contenteditable], [translate='no'], .gds-chat-user"
            )) continue;

            let record = originalTexts.get(node);
            if (!record || node.textContent !== record.rendered) {
                record = { original: node.textContent, rendered: node.textContent };
            }

            const original = record.original;
            const leading = original.match(/^\s*/)[0];
            const trailing = original.match(/\s*$/)[0];

            const translated = currentLanguage === "en"
                ? leading + translate(original.trim()) + trailing
                : original;

            if (node.textContent !== translated) {
                if (parent.tagName === "OPTION" && !parent.hasAttribute("value")) {
                    parent.setAttribute("value", parent.textContent.trim());
                }
                node.textContent = translated;
            }

            record.rendered = translated;
            originalTexts.set(node, record);
        }

        document.querySelectorAll("[placeholder], [title], [aria-label], [alt]").forEach((element) => {
            if (element.closest("[translate='no']")) return;
            let saved = originalAttributes.get(element);
            if (!saved) {
                saved = {};
                originalAttributes.set(element, saved);
            }

            attributes.forEach((attribute) => {
                const value = element.getAttribute(attribute);
                if (value === null) {
                    delete saved[attribute];
                    return;
                }
                if (!saved[attribute] || value !== saved[attribute].rendered) {
                    saved[attribute] = { original: value, rendered: value };
                }
                const translated = translate(saved[attribute].original);
                if (value !== translated) {
                    element.setAttribute(attribute, translated);
                }
                saved[attribute].rendered = translated;
            });
        });
    }

    function changeLanguage(language) {
        currentLanguage = language === "en" ? "en" : "vi";
        localStorage.setItem(STORAGE_KEY, currentLanguage);

        document.querySelectorAll("#languageSelect, .lang-select").forEach((select) => {
            select.value = currentLanguage;
        });

        translatePage();
    }

    async function initialize() {
        try {
            const response = await fetch(LOCALE_URL);
            if (!response.ok) throw new Error("Cannot load English dictionary");
            dictionary = await response.json();
            lowerDictionary = {};
            for (const [k, v] of Object.entries(dictionary)) {
                lowerDictionary[normalize(k).toLowerCase()] = v;
            }
        } catch (error) {
            console.error("Language error:", error);
        }

        document.querySelectorAll("#languageSelect, .lang-select").forEach((select) => {
            select.removeAttribute("onchange");
            select.setAttribute("translate", "no");
            select.replaceChildren(
                new Option("Tiếng Việt", "vi"),
                new Option("English", "en")
            );
            select.value = currentLanguage;
            select.addEventListener("change", (event) => {
                changeLanguage(event.target.value);
            });
        });

        translatePage();

        let scheduled = false;
        const observer = new MutationObserver(() => {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(() => {
                scheduled = false;
                translatePage();
            });
        });

        observer.observe(document.documentElement, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: attributes,
        });
    }

    window.GDSI18n = { changeLanguage, translate };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize, { once: true });
    } else {
        initialize();
    }
})();
