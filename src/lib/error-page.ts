// Last-resort page the server sends when the app itself cannot render, so it cannot load the
// app stylesheet. Its colours and sizes mirror src/styles/design-tokens.css (canvas, ink, trust).
export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root { --canvas: #f7f7f5; --ink: #14213d; --ink-secondary: #4a5568; --trust: #1d4e89; --surface: #ffffff; }
      body { font: 18px/28px system-ui, -apple-system, sans-serif; background: var(--canvas); color: var(--ink); display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 20px; }
      .card { max-width: 480px; width: 100%; text-align: center; }
      h1 { font-size: 28px; line-height: 36px; font-weight: 700; margin: 0 0 8px; }
      p { color: var(--ink-secondary); margin: 0 0 24px; }
      .actions { display: grid; gap: 12px; }
      a, button { min-height: 56px; border-radius: 14px; font: 600 18px/28px system-ui, sans-serif; cursor: pointer; text-decoration: none; border: 2px solid var(--trust); display: flex; align-items: center; justify-content: center; }
      .primary { background: var(--trust); color: var(--surface); }
      .secondary { background: var(--surface); color: var(--trust); }
      :focus-visible { outline: 3px solid var(--trust); outline-offset: 2px; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
