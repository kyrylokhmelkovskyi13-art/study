// VOID STUDY website bridge. Runs only on the explicitly allowed dashboard origin.
(() => {
  if (window.__voidStudyBridgeInstalled) return;
  window.__voidStudyBridgeInstalled = true;

  const STORE_KEY = "voidStudyMailItems";
  const post = (type, messages, requestId = "") => {
    window.postMessage({
      type,
      requestId: String(requestId || ""),
      messages: Array.isArray(messages) ? messages : []
    }, window.location.origin);
  };

  async function sendSnapshot(type = "VOID_STUDY_SYNC_UPDATE", requestId = "") {
    try {
      const result = await chrome.storage.local.get(STORE_KEY);
      post(type, result[STORE_KEY], requestId);
    } catch {
      post("VOID_STUDY_SYNC_ERROR", [], requestId);
    }
  }

  // Let the dashboard know the extension bridge was injected successfully.
  window.postMessage({ type: "VOID_STUDY_BRIDGE_READY" }, window.location.origin);

  window.addEventListener("message", event => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    if (event.data?.type === "VOID_STUDY_DELETE_ITEM" && typeof event.data.itemId === "string") {
      (async () => {
        const result = await chrome.storage.local.get(STORE_KEY);
        const items = Array.isArray(result[STORE_KEY]) ? result[STORE_KEY] : [];
        await chrome.storage.local.set({ [STORE_KEY]: items.filter(item => item.id !== event.data.itemId) });
      })();
      return;
    }
    if (event.data?.type !== "VOID_STUDY_SYNC_REQUEST") return;
    sendSnapshot("VOID_STUDY_SYNC_RESPONSE", event.data.requestId);
  });

  // Push new Gmail captures to an already-open dashboard without requiring
  // the user to press the sync button again.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[STORE_KEY]) sendSnapshot();
  });

  // Initial snapshot: populate the dashboard as soon as it opens.
  sendSnapshot();
})();
