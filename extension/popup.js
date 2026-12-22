// Intentionally no background work, network requests, or data collection.
// The extension stays idle until the user opens its popup.
const status = document.getElementById("extensionStatus");
const button = document.getElementById("openDashboard");

button.addEventListener("click", () => {
  status.textContent = "Dashboard connection is not configured yet.";
});