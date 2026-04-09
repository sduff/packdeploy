(function () {
  "use strict";

  const PACK_LINK_RE = /\.crbl(\?|#|$)/i;

  function isPackLink(href) {
    return PACK_LINK_RE.test(href);
  }

  function createDeployButton(packUrl) {
    const btn = document.createElement("button");
    btn.className = "cpd-btn";
    btn.textContent = "Deploy to Cribl";
    btn.title = "Deploy this pack to your Cribl Leader";

    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      setButtonState(btn, "loading");

      try {
        const result = await chrome.runtime.sendMessage({
          type: "deploy-pack",
          url: packUrl,
        });

        if (result?.success) {
          setButtonState(btn, "success");
        } else {
          setButtonState(btn, "error", result?.error);
        }
      } catch (err) {
        setButtonState(btn, "error", err.message);
      }

      setTimeout(() => setButtonState(btn, "idle"), 5000);
    });

    return btn;
  }

  function setButtonState(btn, state, detail) {
    btn.className = "cpd-btn";
    btn.disabled = false;

    switch (state) {
      case "loading":
        btn.classList.add("cpd-loading");
        btn.textContent = "Deploying\u2026";
        btn.disabled = true;
        break;
      case "success":
        btn.classList.add("cpd-success");
        btn.textContent = "Deployed";
        break;
      case "error":
        btn.classList.add("cpd-error");
        btn.textContent = "Failed";
        btn.title = detail || "Unknown error";
        break;
      default:
        btn.textContent = "Deploy to Cribl";
        btn.title = "Deploy this pack to your Cribl Leader";
    }
  }

  function injectButtons() {
    document.querySelectorAll("a[href]").forEach((link) => {
      if (!isPackLink(link.href)) return;
      if (link.dataset.cpdInjected) return;
      link.dataset.cpdInjected = "1";

      const btn = createDeployButton(link.href);
      link.parentElement.insertBefore(btn, link.nextSibling);
    });
  }

  function showToast(result) {
    const el = document.createElement("div");
    el.className = "cpd-toast " + (result.success ? "cpd-toast-ok" : "cpd-toast-err");
    el.textContent = result.success
      ? "Pack deployed to Cribl successfully!"
      : "Deploy failed: " + (result.error || "Unknown error");
    document.body.appendChild(el);

    requestAnimationFrame(() => el.classList.add("cpd-toast-visible"));
    setTimeout(() => {
      el.classList.remove("cpd-toast-visible");
      setTimeout(() => el.remove(), 300);
    }, 4000);
  }

  injectButtons();

  let scanTimer;
  const observer = new MutationObserver(() => {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(injectButtons, 200);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "get-pack-urls") {
      const urls = [...new Set(
        Array.from(document.querySelectorAll("a[href]"))
          .filter((a) => isPackLink(a.href))
          .map((a) => a.href)
      )];
      sendResponse({ urls });
      return false;
    }
    if (msg.type === "deploy-result") {
      showToast(msg);
    }
  });
})();
