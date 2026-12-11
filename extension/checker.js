(() => {
  if (globalThis.phishingFormCheckerLoaded) return;
  globalThis.phishingFormCheckerLoaded = true;

  const labMatches = chrome.runtime.getManifest().content_scripts[0].matches;
  const lab = labMatches.includes(`${location.protocol}//${location.hostname}/*`);
  const storageKey = `protection:${location.hostname}`;
  let enabled = lab;

  if (!lab) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[storageKey]) {
        enabled = changes[storageKey].newValue === true;
      }
    });
    chrome.storage.local.get(storageKey).then((data) => {
      enabled = data[storageKey] === true;
    }).catch(() => { enabled = false; });
  }

  window.addEventListener("submit", (event) => {
    if (!enabled) return;
    const form = event.target;
    const { isPasswordForm, checkForm } = globalThis.phishingFormRules;
    if (!(form instanceof HTMLFormElement) || !isPasswordForm(form)) return;

    const { warnings } = checkForm(form, event.submitter);
    if (!warnings.size) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    window.alert("Submission blocked by Phishing Form Checker.\n\n" +
      Array.from(warnings).join("\n"));
  }, true);
})();
