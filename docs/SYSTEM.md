# System
```
Browser (React)  <--JSON-->  server.js (Node, no runtime dependencies)
                               ├── content/    notes (Markdown)
                               ├── data-bank/  questions, syllabus, maps (JSON)
                               ├── data/       users and progress (created at run time)
                               └── dist/       built app
```
## Files
| File | Job |
|---|---|
| `server.js` | Login, content and progress API, static files |
| `src/main.jsx` | Login screen, shell, routing, timers, autosave |
| `src/pages.jsx` | Home, notes, trackers, analytics, downloads, globe |
| `src/tests.jsx` | Test list and test screen |
| `src/store.js`, `src/ui.jsx` | Shared helpers and small components |
| `src/style.css` | Styles on top of Bootstrap 5 |

## API
| Route | Use |
|---|---|
| `GET /api/me` | Current user, and whether first-run setup is needed |
| `POST /api/login` | Sign in; creates the account on first run |
| `POST /api/logout` | Sign out |
| `GET /api/content` | All notes and question data |
| `GET`, `PUT /api/progress` | Read or replace your progress |

## Security
Passwords are salted and hashed with scrypt. The session cookie is HttpOnly and SameSite=Strict. The server listens on localhost by default. There is no rate limiting beyond a short delay, and no HTTPS of its own.

## Limits
One device at a time per account: the last save replaces the whole progress file. All content loads at once, which suits personal use.
