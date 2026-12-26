# Rendering decisions

| Page | Strategy | Reason |
|---|---|---|
| `/` | SSG (`force-static`) | The content is the same for every visitor and changes only when we deploy, so it is built once and served from the CDN. |
| `/resources` | SSR (`force-dynamic`, fetch with `no-store`) | The result depends on `page` and `q`, which have too many combinations to build in advance, and a room closed for maintenance must show as closed straight away. |
| `/resources/[id]` | ISR (`revalidate = 60`, `generateStaticParams`) | Room details are public and rarely change. Visitors get cached HTML, and an edit appears within about a minute without a new deployment. Rooms added after the build are generated on first visit. |
| `/dashboard` | SSR shell with Client Components (`BookingForm`, `BookingList`) | The page is private, so it is never cached. The server checks the session and loads the room options. The bookings need loading states, an optimistic update and rollback, so TanStack Query manages them in the browser. |
| `/staff` | SSR with a Client Component (`StaffBookings`) | Staff data is private and must be current. The Server Component checks the role before it fetches, so the data never reaches a student's browser. Only the status buttons need JavaScript. |
| `/login` | SSG shell with a Client Component (`LoginForm`) | The page is the same for everyone. Only the form needs state and browser events. |
| `/forbidden` | SSG | Fixed text. Middleware serves it with status 403. |

## Related choices

- **The navigation bar is a Client Component.** Reading the session in the root layout would use cookies and make every page dynamic, which would remove SSG and ISR.
- **There is no `loading.tsx` above `/resources/[id]`.** It would start streaming with status 200 before `notFound()` runs, so an unknown id would not return a real 404.
- **The browser never receives the API access token.** It stays in the encrypted, HTTP-only NextAuth cookie. The browser calls this app's Route Handlers, which add the token on the server.
- **Roles are checked three times:** in middleware (redirects), in the page or Route Handler (`getIdentity`), and in the API. Middleware is a convenience and not the security boundary.
- **Middleware uses the Node.js runtime** because pino needs it.
- **Next.js 15 is used** because the exam asks for middleware, which Next.js 16 renames to `proxy`.
- **Correlation ids are validated** (letters, digits, `.`, `_`, `-`, 64 characters at most) because they come from the client and are written to logs.
- **ISR requests do not forward a correlation id.** Their response is shared between visitors, so it does not belong to one request.
