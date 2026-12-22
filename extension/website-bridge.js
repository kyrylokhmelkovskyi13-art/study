// VOID STUDY website bridge. This script runs only on the explicitly allowed dashboard origin.
(() => {
  const STORE_KEY = "voidStudyMailItems";
  window.addEventListener("message", async event => {
    if (event.source !== window || event.origin !== window.location.origin) return;
    if (event.data?.type !== "VOID_STUDY_SYNC_REQUEST") return;
    try {
      const result = await chrome.storage.local.get(STORE_KEY);
      const messages = Array.isArray(result[STORE_KEY]) ? result[STORE_KEY] : [];
      window.postMessage({
        type: "VOID_STUDY_SYNC_RESPONSE",
        requestId: String(event.data.requestId || ""),
        messages
      }, window.location.origin);
    } catch {
      window.postMessage({
        type: "VOID_STUDY_SYNC_RESPONSE",
        requestId: String(event.data.requestId || ""),
        messages: []
      }, window.location.origin);
    }
  });
})();
