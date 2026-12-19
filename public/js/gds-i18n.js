
(() => {
    "use strict";

    const STORAGE_KEY = "gds-language";
    const SCRIPT_URL = document.currentScript.src;
    const LOCALE_URL = new URL(
        "../locales/en.json",
        SCRIPT_URL
    );

    let dictionary = {};
    let currentLanguage =
        localStorage.getItem(STORAGE_KEY) || "vi";

    const originalTexts = new WeakMap();
    const originalAttributes = new WeakMap();

    const attributes = [
        "placeholder",
        "title",
        "aria-label",
        "alt"
    ];

    function normalize(text) {
        return text.normalize("NFC")
            .replace(/\s+/g, " ")
            .trim();
    }

    function translate(text) {
        if (currentLanguage === "vi") return text;
        return dictionary[normalize(text)] ?? text;
    }

    function translatePage() {
        document.documentElement.lang = currentLanguage;

        const walker = document.createTreeWalker(
            document.documentElement,
            NodeFilter.SHOW_TEXT
        );

        while (walker.nextNode()) {
            const node = walker.currentNode;
            const parent = node.parentElement;

            if (!parent || !node.textContent.trim()) continue;

            if (parent.closest(
                "script, style, noscript, textarea, " +
                "code, pre, [contenteditable], " +
                "[translate='no'], .gds-chat-user"
            )) continue;

            let record = originalTexts.get(node);

            if (!record || node.textContent !== record.rendered) {
                record = {
                    original: node.textContent,
                    rendered: node.textContent
                };
            }

            const original = record.original;

            const leading = original.match(/^\s*/)[0];
            const trailing = original.match(/\s*$/)[0];

            const translated = currentLanguage === "en"
                ? leading + translate(original.trim()) + trailing
                : original;

            if (node.textContent !== translated) {

                // Preserve the value of dropdown options.
                if (
                    parent.tagName === "OPTION" &&
                    !parent.hasAttribute("value")
                ) {
                    parent.value = parent.value;
                }

                node.textContent = translated;
            }

            record.rendered = translated;
            originalTexts.set(node, record);
        }

        document.querySelectorAll(
            "[placeholder], [title], [aria-label], [alt]"
        ).forEach(element => {

            if (element.closest("[translate='no']")) return;

            let saved = originalAttributes.get(element);

            if (!saved) {
                saved = {};
                originalAttributes.set(element, saved);
            }

            attributes.forEach(attribute => {

                const value = element.getAttribute(attribute);

                if (value === null) {
                    delete saved[attribute];
                    return;
                }

                if (
                    !saved[attribute] ||
                    value !== saved[attribute].rendered
                ) {
                    saved[attribute] = {
                        original: value,
                        rendered: value
                    };
                }

                const translated = translate(
                    saved[attribute].original
                );

                if (value !== translated) {
                    element.setAttribute(attribute, translated);
                }

                saved[attribute].rendered = translated;
            });
        });
    }

    function changeLanguage(language) {

        currentLanguage = language === "en" ? "en" : "vi";

        localStorage.setItem(
            STORAGE_KEY,
            currentLanguage
        );

        document.querySelectorAll(
            "#languageSelect, .lang-select"
        ).forEach(select => {
            select.value = currentLanguage;
        });

        translatePage();
    }

    async function initialize() {

        try {
            const response = await fetch(LOCALE_URL);

            if (!response.ok) {
                throw new Error("Cannot load English dictionary");
            }

            dictionary = await response.json();

        } catch (error) {
            console.error("Language error:", error);
        }

        document.querySelectorAll(
            "#languageSelect, .lang-select"
        ).forEach(select => {

            select.removeAttribute("onchange");
            select.setAttribute("translate", "no");

            select.replaceChildren(
                new Option("Tiếng Việt", "vi"),
                new Option("English", "en")
            );

            select.value = currentLanguage;

            select.addEventListener("change", event => {
                changeLanguage(event.target.value);
            });
        });

        translatePage();

        // Translate dynamically rendered content.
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
            attributeFilter: attributes
        });
    }

    window.GDSI18n = {
        changeLanguage,
        translate
    };

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );
    } else {
        initialize();
    }

})();
