# Automation Anywhere CE - Intern Automation Assignment

Playwright + TypeScript test suite covering:
- **UC1** - UI automation of a Form (Textbox + File Upload), run live via a
  Process, verified end to end in a real browser.
- **UC2** - API automation of creating a Form and a linked Process from
  scratch, using AA's real repository REST API.

Both suites are fully passing against a live AA Community Edition tenant.
Every endpoint, payload shape, and UI locator below was captured/verified
directly from real browser traffic and real DOM inspection - nothing here
is guessed from generic documentation.

## Framework & Tools

- [Playwright](https://playwright.dev/) with TypeScript
- Page Object Model (POM) for all UI locators/actions (`pages/`)
- A REST API client wrapping AA's repository endpoints (`api/`)

## Setup

1. Install dependencies:
   ```bash
   npm install
   npx playwright install
   ```
2. Copy `.env.example` to `.env` and fill in your tenant URL, credentials,
   and folder id:
   ```bash
   cp .env.example .env
   ```
3. In your AA CE tenant, make sure the following already exist:
   - Folder `Bots\AutomationAssignment` (note its numeric id from the URL
     when you open it, e.g. `.../folders/33138523` -> put that in
     `AA_FOLDER_ID`)
   - Form `AutomationTestForm` with a `TextBox` and `Select File` element
   - Process `AutomationTestProcess` with `Start -> Form -> End`

## Running the tests

```bash
npm test               # run everything (UC1 then UC2)
npm run test:uc1       # UI flow only
npm run test:uc2       # API flow only
npm run report          # open the HTML report after a run
```

Run UC1 with a visible browser to watch it work:
```bash
npx playwright test tests/uc1-ui-form-upload.spec.ts --headed
```

## UC1 - UI Automation flow (verified working)

`pages/LoginPage.ts` -> `pages/AutomationListPage.ts` ->
`pages/ProcessRunnerPage.ts` -> `pages/FormTaskPage.ts`

Key things confirmed by actually running this against the live tenant,
that were NOT obvious from the UI alone:
- Clicking **Run** on a Process opens a **new browser tab**, not a
  same-page navigation. `ProcessRunnerPage.run()` captures that new tab
  via `context().waitForEvent('page')` and returns it; the test then
  drives that returned page from there on.
- Before the actual form appears, AA shows an intermediate **"Set input
  variable"** screen (even when "No input required") that must be
  confirmed via a **Confirm** button.
- The form's TextBox is NOT reachable via `getByLabel('TextBox')` - its
  accessible name is actually its placeholder, **"Enter text"** (the
  visible "TextBox" text next to it isn't wired to the input via
  `for`/`id` or `aria-labelledby`). Use
  `getByRole('textbox', { name: 'Enter text' })` instead.
- The file `<input type="file">` is hidden behind the "Drop file here or
  browse" control but is still reachable directly via
  `locator('input[type="file"]').setInputFiles(...)`.
- The `Run` button itself appears twice in the DOM (a responsive/collapsed
  toolbar duplicate) and is disabled for a moment while the process
  loads - `pages/ProcessRunnerPage.ts` filters to the visible one and
  waits for it to become enabled before clicking.

## UC2 - API Automation flow (verified working)

| Step | Method | Path |
|---|---|---|
| Authenticate | POST | `/v2/authentication` |
| Get folder | GET | `/v2/repository/folders/{folderId}` |
| Create Form/Process file | POST | `/v2/repository/files` |
| Save file content | PUT | `/v2/repository/files/{fileId}/content?hasErrors=false` |
| Save file dependencies | PUT | `/v2/repository/files/{fileId}/dependencies` |

Auth header used on every call after login: `X-Authorization: <token>`.

Key discovery: a Process's `FormStep` node references its Form **by
repository path string** (e.g.
`repository:///Automation%20Anywhere/Bots/AutomationAssignment/APITestForm`),
**not** by the form's file id - see `api/payloadBuilders.ts`, which builds
both the form-content and process-content JSON exactly as AA's own
builder UI produces them (captured via Network tab while manually
building each).

## Project structure

```
automation-assignment/
├── api/
│   ├── AAApiClient.ts        - REST client (auth, create, save content/deps)
│   └── payloadBuilders.ts    - builds the exact form/process JSON payloads
├── pages/
│   ├── LoginPage.ts
│   ├── AutomationListPage.ts
│   ├── ProcessRunnerPage.ts  - handles the Run -> new tab -> Confirm flow
│   └── FormTaskPage.ts       - the live running form (TextBox, upload, Submit)
├── tests/
│   ├── uc1-ui-form-upload.spec.ts
│   └── uc2-api-process-creation.spec.ts
├── fixtures/
│   └── sample-upload.txt
├── .env.example
├── playwright.config.ts
└── package.json
```

## Notes

- UC2 generates a fresh, timestamped Form/Process name on every run
  (`API_Form_<timestamp>`) so repeated runs don't collide with an
  existing file of the same name.
- UC1 and UC2 run against the same tenant/private workspace, so
  `fullyParallel: false` is set in `playwright.config.ts` to keep them
  from racing each other.
