document.addEventListener("DOMContentLoaded", async () => {
  const leaderUrlInput = document.getElementById("leader-url");
  const workerGroupInput = document.getElementById("worker-group");
  const authTokenInput = document.getElementById("auth-token");
  const toggleTokenBtn = document.getElementById("toggle-token");
  const saveBtn = document.getElementById("save-btn");
  const testBtn = document.getElementById("test-btn");
  const statusDiv = document.getElementById("status");

  const saved = await chrome.storage.local.get({
    leaderUrl: "http://localhost:19000",
    workerGroup: "default",
    authToken: "",
  });

  leaderUrlInput.value = saved.leaderUrl;
  workerGroupInput.value = saved.workerGroup;
  authTokenInput.value = saved.authToken;

  toggleTokenBtn.addEventListener("click", () => {
    const showing = authTokenInput.type === "text";
    authTokenInput.type = showing ? "password" : "text";
    toggleTokenBtn.textContent = showing ? "Show" : "Hide";
  });

  saveBtn.addEventListener("click", async () => {
    await persistSettings();
    showStatus("Settings saved.", "ok");
  });

  testBtn.addEventListener("click", async () => {
    await persistSettings();
    showStatus("Testing connection\u2026", "info");

    const result = await chrome.runtime.sendMessage({ type: "test-connection" });

    if (result?.success) {
      const version = result.data?.version || "unknown";
      showStatus(`Connected to Cribl Leader (version ${version}).`, "ok");
    } else {
      showStatus("Connection failed: " + (result?.error || "Unknown error"), "err");
    }
  });

  async function persistSettings() {
    await chrome.storage.local.set({
      leaderUrl: leaderUrlInput.value.trim().replace(/\/+$/, ""),
      workerGroup: workerGroupInput.value.trim() || "default",
      authToken: authTokenInput.value.trim(),
    });
  }

  function showStatus(text, level) {
    statusDiv.textContent = text;
    statusDiv.className = "status status-" + level;
  }
});
