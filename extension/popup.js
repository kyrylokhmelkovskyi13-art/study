document.getElementById("openDashboard").addEventListener("click", () => {
  chrome.tabs.create({ url: "https://void-study.onrender.com" });
});
