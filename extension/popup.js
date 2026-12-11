const hostLabel = document.querySelector("#host");
const check = document.querySelector("#check");
const summary = document.querySelector("#summary");
const results = document.querySelector("#results");
const protectionStatus = document.querySelector("#protection-status");
const toggle = document.querySelector("#toggle");

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url && new URL(tab.url);
  if (!url || !["http:", "https:"].includes(url.protocol)) {
    hostLabel.textContent = "Open an HTTP or HTTPS page";
    protectionStatus.textContent = "Browser pages are outside this checker’s scope.";
    return;
  }

  hostLabel.textContent = url.hostname;
  const target = { tabId: tab.id };
  const pattern = `${url.protocol}//${url.hostname}/*`;
  const lab = chrome.runtime.getManifest().content_scripts[0].matches.includes(pattern);
  check.disabled = false;
  check.addEventListener("click", async () => {
    check.disabled = true;
    results.hidden = true;
    try {
      await chrome.scripting.executeScript({ target, files: ["rules.js"] });
      const [{ result: forms }] = await chrome.scripting.executeScript({
        target,
        func: () => globalThis.phishingFormRules.inspectPage(),
      });
      summary.textContent = forms.length ?
        `Password forms checked: ${forms.length}` : "No standard password form found in this page.";
      results.replaceChildren(...forms.map((form) => {
        const item = document.createElement("li");
        const destination = form.destinationOrigins.join(", ") || "Unknown destination";
        item.textContent = `${destination}. ${form.warnings.join(" ") || "No rules matched."}`;
        return item;
      }));
      results.hidden = !forms.length;
    } catch {
      summary.textContent = "Chrome denied page access or the page changed. Reopen the popup and retry.";
    } finally {
      check.disabled = false;
    }
  });

  if (lab || url.protocol !== "https:") {
    protectionStatus.textContent = lab ?
      "Always enabled on this practice site." : "Site protection is available for HTTPS pages.";
    return;
  }

  const storageKey = `protection:${url.hostname}`;
  const scriptId = "site-" + Array.from(url.hostname, (char) => char.charCodeAt(0).toString(16)).join("");
  const origins = [pattern];
  let enabled = Boolean((await chrome.storage.local.get(storageKey))[storageKey]) &&
    await chrome.permissions.contains({ origins });

  function renderProtection(message) {
    protectionStatus.textContent = message;
    toggle.textContent = enabled ? "Disable on this site" : "Enable on this site";
    toggle.hidden = false;
  }

  renderProtection(enabled ? "Enabled for this hostname." : "Off. Enable it to block flagged submissions here.");
  toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    try {
      if (enabled) {
        await chrome.storage.local.remove(storageKey);
        enabled = false;
        await chrome.scripting.unregisterContentScripts({ ids: [scriptId] });
        await chrome.permissions.remove({ origins });
        renderProtection("Disabled for this hostname.");
        return;
      }
      if (!await chrome.permissions.request({ origins })) {
        renderProtection("Off. Chrome did not grant access to this hostname.");
        return;
      }
      const current = await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId] });
      if (!current.length) {
        await chrome.scripting.registerContentScripts([{
          id: scriptId,
          matches: origins,
          js: ["rules.js", "checker.js"],
          runAt: "document_start",
        }]);
      }
      await chrome.storage.local.set({ [storageKey]: true });
      enabled = true;
      renderProtection("Enabled. Reload this tab to apply protection here.");
    } catch {
      renderProtection("Chrome could not finish the change. Reopen this popup and check the current setting.");
    } finally {
      toggle.disabled = false;
    }
  });
}

init().catch(() => { protectionStatus.textContent = "Chrome could not open settings for this tab."; });
