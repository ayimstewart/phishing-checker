(() => {
  const brands = new Set(["paypal", "google", "microsoft"]);
  const letters = { "0": "o", "1": "l", "3": "e", "4": "a", "5": "s" };
  const loopbackHosts = new Set(["127.0.0.1", "localhost", "[::1]"]);
  const redirectKeys = new Set(["next", "redirect", "redirect_uri", "return_url"]);

  function isLookalike(hostname) {
    return hostname.split(".").some((label) => {
      const normalized = label.replace(/[01345]/g, (digit) => letters[digit]);
      return normalized !== label && brands.has(normalized);
    });
  }

  function isWebUrl(url) {
    return url.protocol === "https:" || url.protocol === "http:";
  }

  function checkRedirectHints(url, label, warnings) {
    for (const [key, value] of url.searchParams) {
      if (!redirectKeys.has(key.toLowerCase()) || !value.trim()) continue;

      let target;
      try {
        target = new URL(value, url);
      } catch {
        warnings.add(label + " contains an invalid redirect URL.");
        continue;
      }

      if (!isWebUrl(target)) {
        warnings.add(label + " contains a non-web redirect URL.");
      } else if (isLookalike(target.hostname)) {
        warnings.add(label + " points to a lookalike redirect host: " + target.hostname);
      } else if (target.origin !== url.origin) {
        warnings.add(label + " suggests a redirect to another origin: " + target.origin);
      }
    }
  }

  function checkForm(form, submitter) {
    const warnings = new Set();
    const page = new URL(window.location.href);
    const navigation = performance.getEntriesByType("navigation")[0];

    if (isLookalike(page.hostname)) {
      warnings.add("This page uses a lookalike hostname: " + page.hostname);
    }
    if (navigation && navigation.redirectCount >= 2) {
      warnings.add("The browser counted multiple redirects before loading this page.");
    }
    checkRedirectHints(page, "The page URL", warnings);

    const override = submitter?.getAttribute("formaction");
    const action = override ?? form.getAttribute("action");
    let destination;
    try {
      destination = action ? new URL(action, form.baseURI) : page;
    } catch {
      warnings.add("The form destination is invalid.");
      return { warnings, destination };
    }

    if (!isWebUrl(destination)) {
      warnings.add("The form destination is not an HTTP or HTTPS URL.");
      return { warnings, destination };
    }
    if (destination.origin !== page.origin) {
      warnings.add("The form sends to another origin: " + destination.origin);
    }
    if (isLookalike(destination.hostname)) {
      warnings.add("The form sends to a lookalike hostname: " + destination.hostname);
    }
    if (destination.protocol === "http:" && !loopbackHosts.has(destination.hostname)) {
      warnings.add("The form destination uses unencrypted HTTP.");
    }
    checkRedirectHints(destination, "The form destination", warnings);
    return { warnings, destination };
  }

  function isPasswordForm(form) {
    return Array.from(form.elements).some(
      (field) => field instanceof HTMLInputElement && field.type === "password"
    );
  }

  function inspectPage() {
    const controls = Array.from(document.querySelectorAll("button, input[type=image], input[type=submit]"))
      .filter((field) => !field.matches(":disabled") &&
        (field.type === "submit" || field.type === "image"));
    return Array.from(document.forms).filter(isPasswordForm).map((form) => {
      const submitters = controls.filter((field) => field.form === form);
      const destinations = new Set();
      const matches = new Set();
      for (const submitter of submitters.length ? submitters : [null]) {
        const { warnings, destination } = checkForm(form, submitter);
        if (destination && isWebUrl(destination)) destinations.add(destination.origin);
        for (const warning of warnings) matches.add(warning);
      }
      return { destinationOrigins: Array.from(destinations), warnings: Array.from(matches) };
    });
  }

  globalThis.phishingFormRules = { checkForm, isPasswordForm, inspectPage };
})();
