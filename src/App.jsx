import React, { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import Playlist from "./components/Playlist";
import PlaylistDetails from "./components/PlaylistDetails";
import Download from "./components/Download";
import Home from "./components/Home";
import Songs from "./components/Songs";
import Likes from "./components/Likes";
import SongDetails from "./components/SongDetails";
import Import from "./components/Import";

const App = () => {
  useEffect(() => {
    // safer CSS injection: target only common animation utility classes (avoid global * rules)
    if (typeof window !== "undefined") {
      const styleId = "disable-animations-style";
      let s = document.getElementById(styleId);
      const css = `
        /* disable known animation utility classes only; avoid global overrides */
        [class*="animate-"], [class*="motion-"], .framer-motion, .lottie {
          animation: none !important;
          transition: none !important;
          transform: none !important;
          opacity: 1 !important;
          will-change: auto !important;
        }
        /* enforce column flow for common list containers if present */
        .playlist-list, .albums-list, .song-list, .tracks, .track-list {
          display: flex !important;
          flex-direction: column !important;
        }
      `;
      if (!s) {
        s = document.createElement("style");
        s.id = styleId;
        s.innerHTML = css;
        document.head.appendChild(s);
      } else {
        s.innerHTML = css;
      }
    }

    if (typeof window === "undefined") return;
    const root = document.getElementById("root");
    if (!root) return; // bail if app root not present yet

    const selectors = [
      'a[href*="github.com"]',
      'img[alt*="github"]',
      'img[src*="github"]',
      '.github-link',
      '.icon-github',
      'svg[class*="github"]',
      'svg[aria-label*="GitHub"]',
      'svg[data-icon*="github"]',
    ];

    const textSnippets = [
      "the ultimate songs is not affiliated with jiosaavn",
      "not affiliated with jiosaavn",
      "site is for educational purposes only",
      "all trademarks and copyrights belong to"
    ];

    // conservative removal: only remove small/transient nodes inside #root
    const isTransientNode = (el) => {
      try {
        if (!(el instanceof Element)) return false;
        // do not remove root or body
        if (el === document.documentElement || el === document.body || el.id === "root") return false;
        // skip large containers
        if (el.childElementCount > 6) return false;
        const txt = (el.textContent || "").trim();
        if (!txt) return false;
        if (txt.length > 800) return false;
        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 0, height: 0 };
        // treat very small elements as transient (popups, loaders)
        if ((rect.width && rect.width < 800 && rect.height && rect.height < 600) || txt.length < 200) {
          return true;
        }
      } catch {
        return false;
      }
      return false;
    };

    const removeMatchesWithin = (node) => {
      try {
        selectors.forEach((sel) => {
          // guard querySelectorAll in try/catch
          try {
            node.querySelectorAll(sel).forEach((el) => {
              if (!root.contains(el)) return; // only affect elements inside app root
              // remove only if small/transient
              if (isTransientNode(el)) el.remove();
            });
          } catch {}
        });
      } catch {}
    };

    const removeDisclaimerWithin = (node) => {
      try {
        node.querySelectorAll("footer, p, div, span").forEach((el) => {
          if (!root.contains(el)) return;
          try {
            const txt = (el.textContent || "").trim().toLowerCase();
            if (!txt) return;
            if (txt.length > 1000) return;
            if (textSnippets.some((s) => txt.includes(s))) {
              if (isTransientNode(el)) el.remove();
            }
          } catch {}
        });
      } catch {}
    };

    const popupSnippets = [
      "searching",
      "wait for results",
      "please wait",
      "waiting for results",
      "loading results"
    ];

    const removePopupsWithin = (node) => {
      try {
        node.querySelectorAll("div, p, span, section").forEach((el) => {
          if (!root.contains(el)) return;
          try {
            const txt = (el.textContent || "").trim().toLowerCase();
            if (!txt) return;
            if (txt.length > 800) return;
            if (popupSnippets.some(s => txt.includes(s)) && isTransientNode(el)) {
              el.remove();
            }
          } catch {}
        });
        const overlay = document.getElementById("instant-search-overlay");
        if (overlay && root.contains(overlay)) overlay.style.display = "none";
      } catch {}
    };

    try {
      removeMatchesWithin(root);
      removeDisclaimerWithin(root);
      removePopupsWithin(root);
    } catch (e) {
      // ignore
    }

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (!m.addedNodes) continue;
        m.addedNodes.forEach((added) => {
          if (!(added instanceof Element)) return;
          // operate only on nodes within root
          if (!root.contains(added)) return;
          selectors.forEach((sel) => {
            try {
              if (added.matches && added.matches(sel) && isTransientNode(added)) {
                added.remove();
              }
            } catch {}
          });
          try { removeMatchesWithin(added); } catch {}
          try { removeDisclaimerWithin(added); } catch {}
          try { removePopupsWithin(added); } catch {}
        });
      }
    });

    // conservative: observe only the app root subtree
    observer.observe(root, { childList: true, subtree: true });

    // remove instant placeholder if present (non-racing)
    const removePlaceholder = () => {
      try {
        const ph = document.getElementById("instant-search-placeholder");
        if (!ph) return;
        const real = document.querySelector('#search-btn, .search-button, button[aria-label="search"], input[type="search"]');
        if (real && ph.parentNode) ph.parentNode.removeChild(ph);
      } catch {}
    };
    removePlaceholder();
    const t = setTimeout(() => {
      try {
        const ph = document.getElementById("instant-search-placeholder");
        if (ph && ph.parentNode) ph.parentNode.removeChild(ph);
      } catch {}
    }, 3000);

    // NEW: Attach Enter key handler to search inputs so pressing Enter triggers search
    // widen the input selectors to include generic text inputs and role searchbox
    const searchInputSelectors = [
      'input[type="search"]',
      'input[role="searchbox"]',
      'input[aria-label*="search"]',
      'input[name="q"]',
      'input[id*="search"]',
      '.search-input',
      '#search-input',
      'input[type="text"].search',
      'input[type="text"]'
    ].join(",");

    // include many common search button selectors to click on enter (extended to clickable elements)
    const searchButtonSelectors = [
      'button[type="submit"]',
      'input[type="submit"]',
      'button[aria-label*="search"]',
      'button[title*="search"]',
      'button[class*="search"]',
      'button[class*="Search"]',
      '.search-button',
      '.search-btn',
      '.btn-search',
      '.submit-search',
      '.searchSubmit',
      '[data-action="search"]',
      '[data-testid*="search"]',
      '[data-role="search"]',
      'a[role="button"]',
      'div[role="button"]',
      'svg[aria-label*="search"]',
      'svg[class*="search"]'
    ].join(",");

    // Helper: find a reasonable search button inside a container (or globally)
    const findSearchButton = (container) => {
      try {
        // Prefer matching selectors
        const bySelector = container?.querySelector(searchButtonSelectors) || document.querySelector(searchButtonSelectors);
        if (bySelector) return bySelector;
        // Try to find a button by text content (Search, Go, Find, Submit)
        const candidates = Array.from((container || document).querySelectorAll("button, a, div[role='button'], input[type='button'], input[type='submit']"));
        for (const c of candidates) {
          const txt = (c.textContent || c.getAttribute("aria-label") || c.getAttribute("title") || "").toLowerCase();
          if (!txt) continue;
          if (txt.includes("search") || txt.includes("find") || txt.includes("go") || txt.includes("submit")) return c;
        }
        // final attempt: any clickable element near container that is a button-like element
        if (container) {
          const nearby = container.querySelector("button, a, div[role='button'], input[type='button'], input[type='submit']");
          if (nearby) return nearby;
        }
        // global fallback: first button with text
        const anyGlobal = Array.from(document.querySelectorAll("button, a, div[role='button']")).find(b => {
          const t = (b.textContent || "").toLowerCase();
          return t.includes("search") || t.includes("find") || t.includes("go") || t.includes("submit");
        });
        return anyGlobal || null;
      } catch {
        return null;
      }
    };

    const dispatchSyntheticEnter = (el) => {
      try {
        el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
        el.dispatchEvent(new KeyboardEvent("keypress", { key: "Enter", bubbles: true, cancelable: true }));
        el.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true, cancelable: true }));
      } catch {}
    };

    const attachEnterKeyHandler = (rootNode = document) => {
      try {
        const inputs = rootNode.querySelectorAll(searchInputSelectors);
        inputs.forEach((input) => {
          if (!input || input.__enterKeyAttached) return;
          input.__enterKeyAttached = true;
          input.addEventListener("keydown", (e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            try {
              // ensure controlled value flows to React handlers
              try { input.dispatchEvent(new Event("input", { bubbles: true })); } catch {}
              try { input.dispatchEvent(new Event("change", { bubbles: true })); } catch {}

              // prefer a submit button inside the same form
              const form = input.closest("form");
              if (form) {
                const submitBtn = findSearchButton(form);
                if (submitBtn) {
                  setTimeout(() => {
                    submitBtn.click();
                  }, 40);
                  return;
                }
                // fallback: dispatch form submit
                setTimeout(() => {
                  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
                }, 40);
                return;
              }

              // try to find a global search button
              const globalBtn = findSearchButton(document);
              if (globalBtn) {
                setTimeout(() => { globalBtn.click(); }, 40);
                return;
              }

              // attempt to find a nearby clickable element
              const container = input.closest(".search, .search-box, .searchbar, .search-wrapper, .search-container") || input.parentElement;
              const nearbyBtn = findSearchButton(container) ||
                                findSearchButton(input.parentElement) ||
                                container?.querySelector('button, a, div[role="button"]');
              if (nearbyBtn) {
                try { input.dispatchEvent(new Event("input", { bubbles: true })); } catch {}
                dispatchSyntheticEnter(input);
                setTimeout(() => { nearbyBtn.click(); }, 40);
                return;
              }

              // Fallback: dispatch synthetic Enter to input to allow onKeyDown handlers in React to respond
              dispatchSyntheticEnter(input);

              // And as last fallback click any visually clickable sibling or parent
              const fallbackClickable = input.parentElement?.querySelector('button, a, div[role="button"]');
              if (fallbackClickable) {
                setTimeout(() => { fallbackClickable.click(); }, 40);
              }
            } catch {}
          });
        });
      } catch {}
    };

    // initial attach to inputs already in DOM
    attachEnterKeyHandler(root);

    // ensure future added inputs also get the listener
    const inputObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (!m.addedNodes) continue;
        m.addedNodes.forEach((added) => {
          try {
            if (!(added instanceof Element)) return;
            if (added.matches && added.matches(searchInputSelectors)) {
              attachEnterKeyHandler(added);
            } else {
              attachEnterKeyHandler(added);
            }
          } catch {}
        });
      }
    });

    inputObserver.observe(root, { childList: true, subtree: true });

    // cleanup observer on unmount
    return () => {
      try { inputObserver.disconnect(); } catch {}
      clearTimeout(t);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="w-full h-screen">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/songs" element={<Songs />} />
        <Route path="/songs/details/:id" element={<SongDetails />} />
        <Route path="/download" element={<Download />} />
        <Route path="/playlist" element={<Playlist />} />
        <Route path="/playlist/details/:id" element={<PlaylistDetails />} />
        <Route path="/likes" element={<Likes/>} />
        <Route path="/import" element={<Import/>} />
      </Routes>
    </div>
  );
};

export default App;
