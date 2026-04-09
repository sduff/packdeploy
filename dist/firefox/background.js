chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "deploy-pack-to-cribl",
    title: "Deploy Pack to Cribl Leader",
    contexts: ["link"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "deploy-pack-to-cribl") return;

  const result = await deployPack(info.linkUrl);
  if (tab?.id) {
    chrome.tabs.sendMessage(tab.id, { type: "deploy-result", ...result }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "deploy-pack") {
    deployPack(message.url).then(sendResponse);
    return true;
  }
  if (message.type === "test-connection") {
    testConnection().then(sendResponse);
    return true;
  }
});

async function getSettings() {
  return chrome.storage.local.get({
    leaderUrl: "http://localhost:19000",
    workerGroup: "default",
    authToken: "",
  });
}

async function deployPack(sourceUrl) {
  try {
    const settings = await getSettings();
    if (!settings.authToken) {
      return { success: false, error: "No auth token configured. Open extension settings to add one." };
    }

    const base = settings.leaderUrl.replace(/\/+$/, "");
    const group = encodeURIComponent(settings.workerGroup);
    const endpoint = `${base}/api/v1/m/${group}/packs`;

    const resp = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${settings.authToken}`,
      },
      body: JSON.stringify({ source: sourceUrl }),
    });

    const body = await resp.text();
    if (!resp.ok) {
      return { success: false, error: `HTTP ${resp.status}: ${body}` };
    }

    let data;
    try { data = JSON.parse(body); } catch { data = body; }
    return { success: true, data };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

async function testConnection() {
  try {
    const settings = await getSettings();
    if (!settings.authToken) {
      return { success: false, error: "No auth token configured." };
    }

    const base = settings.leaderUrl.replace(/\/+$/, "");
    const resp = await fetch(`${base}/api/v1/system/info`, {
      headers: { "Authorization": `Bearer ${settings.authToken}` },
    });

    if (!resp.ok) {
      return { success: false, error: `HTTP ${resp.status}` };
    }

    const data = await resp.json();
    return { success: true, data };
  } catch (err) {
    return { success: false, error: err.message };
  }
}
