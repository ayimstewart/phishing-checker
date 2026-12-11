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

  // Constructed stylesheets apply inside the shadow root even when page CSP blocks inline styles.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    dialog { max-width: min(30rem, calc(100vw - 2rem)); padding: 0; border: 0; border-radius: 14px;
      font: 15px/1.5 system-ui, sans-serif; color: #14213d; background: #fff;
      box-shadow: 0 24px 60px rgb(20 33 61 / .35); }
    dialog::backdrop { background: rgb(20 33 61 / .55); }
    .bar { height: 6px; background: repeating-linear-gradient(-45deg, #b42318 0 12px, #e04f3a 12px 24px); }
    .body { padding: 1.25rem 1.4rem 1.4rem; }
    h2 { margin: 0 0 .35rem; font-size: 1.3rem; letter-spacing: -.01em; }
    p { margin: 0 0 .9rem; color: #3d4a5c; }
    h3 { margin: 0 0 .3rem; font-size: .85rem; color: #5a6779; }
    .dest { display: block; margin: 0 0 1rem; padding: .55rem .7rem; border-radius: 8px;
      background: #eef1f5; color: #14213d; font: 600 .95rem/1.4 ui-monospace, monospace; overflow-wrap: anywhere; }
    ul { margin: 0 0 1.2rem; padding-left: 1.1rem; }
    li { margin: .25rem 0; overflow-wrap: anywhere; }
    button { font: inherit; font-weight: 650; padding: .6rem 1rem; border-radius: 8px; border: 0;
      background: #14213d; color: #fff; cursor: pointer; }
    button:focus-visible { outline: 3px solid #2b59c3; outline-offset: 2px; }
  `);

  function showWarning(warnings, destination) {
    document.querySelector("phishing-form-warning")?.remove();
    const host = document.createElement("phishing-form-warning");
    const root = host.attachShadow({ mode: "open" });
    root.adoptedStyleSheets = [sheet];
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-labelledby", "title");
    dialog.innerHTML = `<div class="bar"></div><div class="body">
      <h2 id="title">Submission blocked</h2>
      <p>This password form matched a phishing rule, so Phishing Form Checker did not send it.</p>
      <h3>Form destination</h3><code class="dest"></code>
      <h3>Why it was blocked</h3><ul></ul>
      <button type="button" autofocus>Stay on this page</button></div>`;
    dialog.querySelector(".dest").textContent = destination?.origin ?? "an unknown destination";
    dialog.querySelector("ul").append(...Array.from(warnings, (text) =>
      Object.assign(document.createElement("li"), { textContent: text })));
    dialog.querySelector("button").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => host.remove());
    root.append(dialog);
    document.documentElement.append(host);
    dialog.showModal();
  }

  window.addEventListener("submit", (event) => {
    if (!enabled) return;
    const form = event.target;
    const { isPasswordForm, checkForm } = globalThis.phishingFormRules;
    if (!(form instanceof HTMLFormElement) || !isPasswordForm(form)) return;

    const { warnings, destination } = checkForm(form, event.submitter);
    if (!warnings.size) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    showWarning(warnings, destination);
  }, true);
})();
