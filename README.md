# HTTP Echo

Look up **69 HTTP status codes** and test how your app handles them. Pick a code
in the browser or request it directly from the API. No account or API key required.

[Open the playground](https://codes.uncodigo.com) · [Browse all codes](https://codes.uncodigo.com/codes) · [API docs](https://codes.uncodigo.com/docs) · [Run locally](#run-locally)

```sh
curl -i https://codes.uncodigo.com/http/404
```

A `404 Not Found` response means the test worked. To read the explanation instead,
open [the 404 reference page](https://codes.uncodigo.com/codes/404).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/http-echo-dark.png">
  <img src="docs/images/http-echo.png" alt="HTTP Echo with 200 OK selected in the code explorer and its example JSON in the API playground">
</picture>

## Try it in the browser

1. Press <kbd>/</kbd> to search for a number or keyword, such as `418` or `teapot`.
   You can also filter by family, from **1xx** to **5xx**.
2. Select a result to preview it. Click **Send** to make a real request.
3. Check the status and elapsed time, switch between **Body** and **Headers**,
   or use **View details** for examples and a copyable curl command.

## Test an HTTP client

Use `https://codes.uncodigo.com/http/{code}` with `GET`, `POST`, `PUT`, `PATCH` or
`DELETE`. Use `HEAD` for headers only and `OPTIONS` to inspect CORS settings.

Most responses include the status code, name, description, specification and
request metadata. An unknown code such as `999` returns `400 Bad Request`.

> [!IMPORTANT]
> Use test data only. The default JSON response can include the request URL and
> headers. Keep credentials, cookies and personal data out of test requests.

### Simulate a slow service and a retry

```sh
curl -i 'https://codes.uncodigo.com/http/503?delay=1000&retry_after=30'
```

The server waits one second, then returns `503 Service Unavailable` with
`Retry-After: 30`. Your client decides whether to retry.

### Set a response body and headers

Let curl encode the query parameters so the JSON stays readable.

```sh
curl -i --get https://codes.uncodigo.com/http/201 \
  --data-urlencode 'body={"id":42,"created":true}' \
  --data-urlencode 'headers={"X-Request-ID":"demo-42"}'
```

### Inspect a redirect without following it

```js
const response = await fetch(
  'https://codes.uncodigo.com/http/302?redirect_to=/docs&no_redirect'
)
const result = await response.json()
console.log(response.status, result.code, result.redirect.location)
// 200 302 /docs
```

Remove `no_redirect` to get the actual redirect. To see the `Location` header
without following it, run `curl -I 'https://codes.uncodigo.com/http/302?redirect_to=/docs'`.

[More examples in curl, JavaScript, Python and Go](https://codes.uncodigo.com/docs#examples)

### Query parameters

| Parameter | What it changes | Example value |
| --- | --- | --- |
| `delay` | Wait time in milliseconds, capped at 30,000 | `1500` |
| `body` | Replaces the default response body | `Hello` |
| `content_type` | Response media type, defaults to `application/json` | `text/plain` |
| `headers` | Adds response headers from a JSON object | `{"X-Test":"yes"}` |
| `redirect_to` | Destination for a 3xx response | `/docs` |
| `no_redirect` | Previews a 3xx response as HTTP 200 with redirect details | Flag, no value needed |
| `retry_after` | Sets `Retry-After` for 429 and 503 | `30` |
| `allow` | Sets `Allow` for 405 | `GET,POST` |

<details>
<summary>Special responses and reserved headers</summary>

- **1xx** responses use HTTP 200 and report the requested code in
  `X-Original-Status`. Redirect previews use the same header.
- **204, 205 and 304** have no body. The **444** and **499** simulations also
  default to an empty body.
- **407** can be blocked by the browser. Use `curl -i https://codes.uncodigo.com/http/407`
  to inspect the response.
- Custom content is sandboxed in the browser. The `headers` parameter ignores
  `Cache-Control`, `Clear-Site-Data`, `Connection`, `Content-Length`,
  `Content-Security-Policy`, `Set-Cookie`, `Strict-Transport-Security`,
  `Transfer-Encoding` and `X-Content-Type-Options`.

</details>

### Rate limits

The public API allows **100 requests per minute per IP**. Check
`X-RateLimit-Remaining` for the remaining requests and `X-RateLimit-Reset` for
the reset time in Unix seconds. If you hit the limit, wait for the number of
seconds in `Retry-After`.

To test your client's handling of a 429 without exhausting the quota, request
`/http/429?retry_after=10`.

## Run locally

Use Node.js **26.15.0** and npm. With nvm, `nvm install` reads the version from
[`.nvmrc`](.nvmrc). If you already have that version, use `nvm use`.

```sh
git clone https://github.com/felipejoq/http-codes.git
cd http-codes
nvm install
npm ci
npm run dev
```

Open [localhost:4321](http://localhost:4321) or the URL printed by Astro.
Try `curl -i http://localhost:4321/http/200` to check the local API.

### Verify changes

| Command | What it checks |
| --- | --- |
| `npm run check` | Astro and TypeScript diagnostics |
| `npm test` | Production build, page routes and API integration tests |
| `npm run test:ui` | Production build and Playwright tests in Chromium |
| `npm audit` | Known vulnerabilities in the dependency tree |

Run `npx playwright install chromium` once before the browser tests.

### Self-host

Set `site` in [astro.config.mjs](astro.config.mjs) to your public origin before
building. It supplies the canonical URLs, sitemap links and default redirect
destination.

```sh
npm ci
npm run build
HOST=0.0.0.0 PORT=8080 npm start
```

Astro prerenders the reference pages. The API runs on the standalone Node.js
server, so deploy both `dist/client` and `dist/server` with the runtime dependencies.
The [rate limiter](src/lib/rate-limit.ts) keeps counters in memory per process.
Use a shared store if several replicas need to enforce one quota.

## Contribute

Start a branch from `main`, run the checks above and open a pull request against
`main`. For UI changes, include desktop and mobile screenshots.

- [Status code data](src/data/http-codes.ts)
- [API handler](src/pages/http/%5Bcode%5D.ts)
- [Playground](src/lib/playground.ts)
- [Integration tests](test/site.test.mjs) and [browser tests](e2e/interface.spec.ts)

When upgrading SVGO or Tailwind Typography, check whether the CSS parser
overrides in [package.json](package.json) are still needed.

Created by [Felipe](https://uncodigo.com) · MIT license · [Report an issue](https://github.com/felipejoq/http-codes/issues)
