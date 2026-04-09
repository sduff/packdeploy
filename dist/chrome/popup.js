document.addEventListener("DOMContentLoaded", async () => {
  const urlInput = document.getElementById("pack-url");
  const deployBtn = document.getElementById("deploy-btn");
  const resultDiv = document.getElementById("result");
  const statusBadge = document.getElementById("connection-status");
  const optionsLink = document.getElementById("options-link");
  const detectedSection = document.getElementById("detected");
  const detectedList = document.getElementById("detected-list");

  const settings = await chrome.storage.local.get({
    leaderUrl: "",
    authToken: "",
  });

  if (!settings.authToken) {
    statusBadge.textContent = "Not configured";
    statusBadge.classList.add("badge-warn");
  } else {
    statusBadge.textContent = "Ready";
    statusBadge.classList.add("badge-ok");
  }

  // Ask the active tab's content script for any .crbl links on the page
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      const resp = await chrome.tabs.sendMessage(tab.id, { type: "get-pack-urls" });
      if (resp?.urls?.length) {
        detectedSection.classList.remove("hidden");
        resp.urls.forEach((url) => {
          const chip = document.createElement("button");
          chip.className = "chip";
          chip.textContent = decodeURIComponent(url.split("/").pop().split("?")[0]);
          chip.title = url;
          chip.addEventListener("click", () => {
            urlInput.value = url;
            deployBtn.disabled = false;
          });
          detectedList.appendChild(chip);
        });
      }
    }
  } catch {
    // Content script not available on this page — that's fine
  }

  urlInput.addEventListener("input", () => {
    deployBtn.disabled = !urlInput.value.trim();
  });

  urlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && urlInput.value.trim()) {
      deployBtn.click();
    }
  });

  deployBtn.addEventListener("click", async () => {
    const url = urlInput.value.trim();
    if (!url) return;

    deployBtn.disabled = true;
    deployBtn.textContent = "Deploying\u2026";
    resultDiv.classList.add("hidden");

    try {
      const result = await chrome.runtime.sendMessage({ type: "deploy-pack", url });

      resultDiv.classList.remove("hidden");
      if (result?.success) {
        resultDiv.className = "result result-ok";
        resultDiv.textContent = "Pack deployed successfully!";
      } else {
        resultDiv.className = "result result-err";
        resultDiv.textContent = result?.error || "Unknown error";
      }
    } catch (err) {
      resultDiv.classList.remove("hidden");
      resultDiv.className = "result result-err";
      resultDiv.textContent = err.message;
    }

    deployBtn.textContent = "Deploy to Leader";
    deployBtn.disabled = false;
  });

  optionsLink.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
});
