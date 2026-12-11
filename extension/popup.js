const $ = (selector) => document.querySelector(selector);
const [hostLabel, check, verdict, summary, detail, results, protectionStatus, toggle] =
  ["#host", "#check", "#verdict", "#summary", "#detail", "#results", "#protection-status", "#toggle"].map($);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function showVerdict(state, title, text = "") {
  verdict.dataset.state = state;
  summary.textContent = title;
  detail.textContent = text;
}

function renderForm(form) {
  const risky = form.warnings.length > 0;
  const chip = el("span", { className: risky ? "chip risk" : "chip" },
    risky ? `${form.warnings.length} warning${form.warnings.length > 1 ? "s" : ""}` : "Looks safe");
  const route = el("div", { className: "route" }, chip, "Sends to",
    el("strong", {}, form.destinationOrigins.join(", ") || "unknown destination"));
  return el("li", {}, route, ...(risky ? [el("ul", {}, ...form.warnings.map((w) => el("li", {}, w)))] : []));
}

async function runCheck(target) {
  check.disabled = true;
  try {
    await chrome.scripting.executeScript({ target, files: ["rules.js"] });
    const [{ result: forms }] = await chrome.scripting.executeScript({
      target, func: () => globalThis.phishingFormRules.inspectPage(),
    });
    const risky = forms.filter((form) => form.warnings.length).length;
    if (!forms.length) showVerdict("idle", "No password form here", "Nothing on this page asks for a password.");
    else if (risky) showVerdict("risk", "Don't enter your password", `${risky} of ${forms.length} password form${forms.length > 1 ? "s" : ""} matched a phishing rule.`);
    else showVerdict("safe", "Password form looks safe", `Checked ${forms.length} form${forms.length > 1 ? "s" : ""}. Each sends to this site.`);
    results.replaceChildren(...forms.map(renderForm));
    results.hidden = !forms.length;
  } catch {
    showVerdict("idle", "Can't read this page", "Chrome blocked access or the page changed. Reopen the popup to retry.");
  } finally {
    check.disabled = false;
  }
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab?.url && new URL(tab.url);
  if (!url || !["http:", "https:"].includes(url.protocol)) {
    hostLabel.textContent = "Browser page";
    showVerdict("idle", "Open a website to check it", "Chrome's own pages are outside this checker's scope.");
    protectionStatus.textContent = "Available on HTTPS websites.";
    return;
  }

  hostLabel.textContent = url.hostname;
  const target = { tabId: tab.id };
  const pattern = `${url.protocol}//${url.hostname}/*`;
  check.addEventListener("click", () => runCheck(target));
  runCheck(target);

  const lab = chrome.runtime.getManifest().content_scripts[0].matches.includes(pattern);
  if (lab || url.protocol !== "https:") {
    protectionStatus.textContent = lab ? "Always on for this practice site." : "Available on HTTPS websites.";
    return;
  }

  const storageKey = `protection:${url.hostname}`;
  const scriptId = "site-" + Array.from(url.hostname, (char) => char.charCodeAt(0).toString(16)).join("");
  const origins = [pattern];
  let enabled = Boolean((await chrome.storage.local.get(storageKey))[storageKey]) &&
    await chrome.permissions.contains({ origins });

  function renderProtection(message) {
    protectionStatus.textContent = message;
    toggle.setAttribute("aria-checked", String(enabled));
    toggle.hidden = false;
  }

  renderProtection(enabled ? "On for this site." : "Off. Turn on to stop flagged submissions here.");
  toggle.addEventListener("click", async () => {
    toggle.disabled = true;
    try {
      if (enabled) {
        await chrome.storage.local.remove(storageKey);
        enabled = false;
        await chrome.scripting.unregisterContentScripts({ ids: [scriptId] });
        await chrome.permissions.remove({ origins });
        renderProtection("Off for this site.");
        return;
      }
      if (!await chrome.permissions.request({ origins })) {
        renderProtection("Off. Chrome did not grant access to this site.");
        return;
      }
      if (!(await chrome.scripting.getRegisteredContentScripts({ ids: [scriptId] })).length) {
        await chrome.scripting.registerContentScripts([{
          id: scriptId, matches: origins, js: ["rules.js", "checker.js"], runAt: "document_start",
        }]);
      }
      await chrome.storage.local.set({ [storageKey]: true });
      enabled = true;
      renderProtection("On. Reload this tab to apply it.");
    } catch {
      renderProtection("Chrome could not finish the change. Reopen this popup to see the current setting.");
    } finally {
      toggle.disabled = false;
    }
  });
}

init().catch(() => { protectionStatus.textContent = "Chrome could not open settings for this tab."; });
