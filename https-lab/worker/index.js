const responseHeaders = {
  "cache-control": "no-store",
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow",
};

const redirects = new Map([["/start", "/middle"], ["/middle", "/"]]);

function renderPage(title, content) {
  return new Response(`<!doctype html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${title}</title>
      <style>
        :root { font-family: system-ui, sans-serif; color: #172035; background: #edf2f7; }
        * { box-sizing: border-box; }
        body { margin: 0; }
        main { max-width: 44rem; margin: clamp(2rem, 9vh, 7rem) auto; padding: 0 1.25rem; }
        article { padding: clamp(1.5rem, 5vw, 3rem); border-radius: 1.25rem; background: #fff; border: 1px solid #d2dce8; border-top: 5px solid #1b7668; }
        h1 { margin: 0; font-size: clamp(1.9rem, 5vw, 2.75rem); letter-spacing: -.035em; line-height: 1.1; }
        p { line-height: 1.55; color: #394a60; }
        form { margin: 1.75rem 0; }
        label { display: grid; gap: .4rem; font-weight: 650; }
        input, button { font: inherit; }
        input { max-width: 14rem; padding: .6rem .8rem; border: 1px solid #8496ab; border-radius: .45rem; background: #f5f8fb; color: inherit; }
        .actions { display: flex; flex-wrap: wrap; gap: .65rem; margin-top: 1.1rem; }
        button { padding: .62rem .9rem; font-weight: 650; border-radius: .45rem; border: 1px solid #8496ab; color: inherit; background: #f5f8fb; cursor: pointer; }
        button:first-child { background: #115e54; border-color: #115e54; color: white; }
        button:hover { filter: brightness(.94); }
        a { color: #105d54; text-underline-offset: .16em; }
        :focus-visible { outline: 3px solid #1064bc; outline-offset: 3px; }
        footer { border-top: 1px solid #d2dce8; padding-top: .85rem; }
      </style>
    </head>
    <body><main><article>${content}</article></main></body>
    </html>`, { headers: responseHeaders });
}

const formPage = `
  <h1>Password Form Safety Lab</h1>
  <p>Reload the extension in Chrome, then compare the normal submission with the two buttons that should trigger warnings.</p>
  <form action="/done" method="post" autocomplete="off">
    <label>Fixed practice password
      <input type="password" value="demo-only" readonly aria-describedby="practice-note">
    </label>
    <p id="practice-note">The practice value is fixed and the form sends no field values.</p>
    <div class="actions">
      <button type="submit">Normal submission</button>
      <button type="submit" formaction="https://different-origin.example/done">Different-origin destination</button>
      <button type="submit" formaction="/done?next=https%3A%2F%2Fpaypa1.example%2F">Lookalike redirect hint</button>
    </div>
  </form>
  <footer><a href="/start">Load the form through two redirects</a>, then choose Normal submission.</footer>`;

export default {
  fetch(request) {
    const { pathname } = new URL(request.url);
    if (request.method === "GET") {
      const redirectTo = redirects.get(pathname);
      if (redirectTo) {
        return new Response(null, {
          status: 302,
          headers: { location: redirectTo, "cache-control": "no-store" },
        });
      }
      if (pathname === "/") return renderPage("Password Form Safety Lab", formPage);
    }
    if (request.method === "POST" && pathname === "/done") {
      return renderPage("Demo submission complete", `
        <h1>Demo submission complete</h1>
        <p>The form reached the test site.</p>
        <a href="/">Return to the test form</a>`);
    }
    return new Response("Page not found.", { status: 404 });
  },
};
