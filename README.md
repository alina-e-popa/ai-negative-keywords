# AI-Assisted Negative Keywords

Two Google Ads Scripts that find wasted search terms, have AI (Gemini) label them, and let **you** decide which ones become negative keywords.

```
negative-keyword-suggestions.js  (weekly, automatic)        negative-keyword-apply.js  (manual)
  search terms that cost money                                 adds ONLY the rows you ticked
  without converting                                           to your account
        │                                                               ▲
        ▼                                                               │
  Google Sheet  ──►  AI labels each term  ──►  YOU review and tick "Apply"
                     relevant / irrelevant / unclear
                     (irrelevant = pre-ticked)
```

![How it works](docs/how-it-works.png)

The editable source is [docs/how-it-works.excalidraw](docs/how-it-works.excalidraw): open it at excalidraw.com.

- The suggestions script **never changes your account**. It only reads data and writes to the Sheet.
- Nothing is added to your account until you review the Sheet and run the apply script yourself.
- The AI is optional. Without an API key you still get the full list, just without AI labels.

## What you need

- Edit access to a Google Ads account. Install the scripts **in the account itself**, not in a manager (MCC) account. See [Manager (MCC) version](#manager-mcc-version) below.
- A Google account that can create a Google Sheet.
- A Gemini API key. Optional, but it's the point of the workflow.
- About 20 minutes.

## Step 1: Get a Gemini API key

1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and sign in.
2. Click **Create API key** and pick (or create) a Google Cloud project.
3. Copy the key. You'll paste it into the script in step 3.

**For client accounts, turn on billing for the key's project.** On the free tier, Google may use what you send (search terms, campaign names, your business description) to improve its products. The paid tier doesn't do that and has higher rate limits. See [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing).

**Protect the key.** Anyone who can open the account's scripts can read it.
- In [Google Cloud › Credentials](https://console.cloud.google.com/apis/credentials), restrict the key to the **Generative Language API**.
- Set a budget alert in Cloud Billing.
- Never show the key on screen or in screenshots.

## Step 2: Create the Google Sheet

1. Open [sheets.new](https://sheets.new) to create an empty Sheet. Name it, e.g., "Negative keywords – Client X".
2. Copy its URL from the address bar.

The script creates the **Search terms** tab and its columns itself. Keep the Sheet private: anyone who can edit it can tick rows.

## Step 3: Install the suggestions script

1. In Google Ads: **Tools › Bulk actions › Scripts › + (New script)**.
2. Delete the sample code. Paste the whole content of `negative-keyword-suggestions.js`.
3. Fill in the **1. MUST CHANGE** section at the top:

| Setting | What to put |
|---|---|
| `spreadsheetUrl` | The Sheet URL from step 2 |
| `geminiApiKey` | The key from step 1 |
| `businessContext` | 2–4 sentences: what you sell, to whom, what you **don't** sell, and how to treat tricky cases such as competitor names or other cities |
| `emailRecipients` | Your email (optional) |

**A good `businessContext` is what makes the AI useful.** Example:

```
'We sell professional kitchen equipment to restaurants and hotels in the UK.
 We do not sell home appliances, spare parts or second-hand items.
 Competitor brand names: unclear.'
```

(In the script, keep it on one line between the quotes.)

4. Click **Authorize** and allow access. The script needs Google Ads, Sheets, email and an external call to Gemini.
5. Click **Preview**. When it finishes, open the Sheet: the **Search terms** tab is filled in.
6. Optional: open **2. OPTIONAL TUNING** and adjust the thresholds (see [Settings](#settings)).
7. Click **Save**. Then, in the script list, set **Frequency: Weekly** (e.g. Monday, 6am).

## Step 4: Review in the Sheet (the human step)

Each row is one search term, in one ad group or campaign, that spent money without converting. New terms appear at the top.

| Column | What to do |
|---|---|
| **AI intent** / **AI reason** | The AI's label and why: `relevant`, `irrelevant` or `unclear` |
| **Apply** | Tick it to approve the row. **`irrelevant` rows come pre-ticked: untick any you disagree with.** |
| **Level** | Where the negative goes: `ad group` (default), `campaign` (default for Performance Max), `account` (the account-level negative list), or `list:Exact list name` (an existing negative keyword list) |
| **Match type** | `EXACT` (default), `PHRASE` or `BROAD` |
| **Negative keyword** | The text to add. It defaults to the full search term. Shorten it to block a whole theme, e.g. `free` as PHRASE. |
| **Status** | Written by the apply script. You can also type a note, e.g. "keep – brand test"; rows with a Status are never applied. |

Review tips:

- Read the `unclear` rows yourself. That's where the AI wasn't sure.
- Check pre-ticked rows that are expensive. A wrong negative blocks good traffic.
- The list is cumulative. Your ticks and notes are kept on later runs; only metrics and "Last seen" update.

## Step 5: Apply the approved negatives

1. Create a second script (**+ New script**) and paste `negative-keyword-apply.js`.
2. Set `spreadsheetUrl` to the **same** Sheet URL and Authorize.
3. Click **Preview**. The log lists what would be added. Nothing is changed and nothing is written to the Sheet.
4. If the log looks right, click **Run**. Each applied row gets `Applied <date>` in **Status**; a failed row gets `ERROR: …`.

**Never schedule the apply script.** It should only run after someone has reviewed the Sheet.

Running it again is safe: rows with a Status are skipped. To retry a failed row, fix it and clear its Status.

## Settings

All settings live in `CONFIG` at the top of `negative-keyword-suggestions.js`.

| Setting | Default | Meaning |
|---|---|---|
| `geminiModel` | `gemini-3.5-flash-lite` | Fast, low-cost model; plenty for this task |
| `preTickIrrelevant` | `true` | Pre-tick rows the AI labels `irrelevant`. Set to `false` to tick everything yourself. |
| `lookbackDays` | `90` | Days of data analysed. Use 365 for seasonal businesses. |
| `minClicks` | `10` | List a term only above this many clicks |
| `minCost` | `10` | …and above this cost, **in the account currency**. Rule of thumb: half to one times your cost per conversion. |
| `maxConversions` | `0.5` | …and below this many conversions |
| `conversionActionNames` | `[]` | Which conversions count (see below) |
| `includePmax` | `true` | Include Performance Max search terms |
| `campaignNameContains` | `''` | Only campaigns whose name contains this text |
| `campaignNameNotContains` | `''` | Skip campaigns whose name contains this text, e.g. `'Brand'` |

**Small account?** Set `minClicks: 0` and `minCost: 0`. Every non-converting term is listed and the AI does the first filtering.

**Conversions.** By default, a term "converted" if it has conversions in the account's **Conversions** column. If that column includes soft actions (button clicks, page views, YouTube subscribers), terms that never sold anything look like they converted. List your real business conversions by their exact names instead: `conversionActionNames: ['Purchase', 'Lead form submit']`.

## Emails

You get an email only when there is something new to review: new terms, or an AI warning. **If a run finds nothing new, no email is sent.** That's normal, and the Sheet still updates. The script's history in Google Ads shows every run and its log.

## Costs and limits

- **Google Ads Scripts:** free. A run can take up to 30 minutes, which is plenty for this script.
- **Gemini:** each request sends up to 100 search terms, roughly 4,000 input and 3,000 output tokens. Only new or not-yet-labeled terms are sent. A typical weekly run is 1–3 requests, which costs fractions of a cent to a few cents with a "lite" model. Check current prices on the [pricing page](https://ai.google.dev/gemini-api/docs/pricing).
- **Rate limits:** the free tier allows few requests per minute. When Gemini answers "rate limit", the script waits and retries 3 times (5, 10 and 20 seconds). Terms that still get no label are retried on the next run.
- **Not covered:** Smart campaigns (their search terms aren't available to scripts) and Display/Video placements.
- **The AI judges meaning, not performance.** It doesn't see your landing pages or margins. It only knows what you wrote in `businessContext`.

## Troubleshooting

| What you see | Cause | Fix |
|---|---|---|
| `SyntaxError` when you click Preview | A missing quote or comma in `CONFIG` | Every text value needs `'quotes'` and every line ends with a comma. A `'` inside your text breaks it: write `don\'t`, or avoid apostrophes. |
| `spreadsheetUrl is missing or is not a Google Sheets URL` | The URL is empty or wrong | Paste the full URL from the Sheet's address bar |
| `Could not open the Google Sheet` | The Google account that authorized the script can't edit the Sheet | Share the Sheet with that account, or create it from that account |
| `You added a Gemini API key but businessContext is empty` | Missing business description | Describe the business in `businessContext` |
| `manager (MCC) account` | The script was installed in an MCC | Install it inside the Google Ads account |
| `AI WARNING: Gemini rejected the API key` | Wrong, deleted or restricted key | Copy the key again from AI Studio; if you restricted it, allow the Generative Language API |
| `AI WARNING: … rate limit or quota` | Free-tier limits | Wait for the next run, or enable billing |
| `AI WARNING: Gemini does not know the model` | Model name changed or misspelled | Use a current model name from the [models page](https://ai.google.dev/gemini-api/docs/models) |
| AI labels look wrong | `businessContext` too vague | Add what you **don't** sell and rules for edge cases; delete the wrongly labeled rows and run again |
| `The "Search terms" tab has different columns` | The tab was edited, or comes from another version of the script | Restore the column headers, or rename the tab so the script creates a new one |
| `ERROR: … no account-level negative keyword list` | The account has no account-level list | Create one in Google Ads, or use another Level |
| No email | Nothing new this week, or `emailRecipients` is empty | See [Emails](#emails) |

## Manager (MCC) version

Managing many accounts? A manager-account version is available on request. One script in your MCC covers every client account: one Google Sheet with one tab per account, per-account settings and one weekly email. The Gemini API key is read from a file in Google Drive instead of the code. Ask me on [LinkedIn](https://www.linkedin.com/in/alina-elvira-popa/).

## Using another AI provider

All Gemini-specific code is in one function, `askAi`, under the **AI PROVIDER: GEMINI** heading. To use another provider, replace that function and keep its contract:

- **Input:** `instructions` (text) and `items`, a list of `{ id, term, campaign, adGroup }`.
- **Output:** a list of `{ id, intent, reason }`, where `intent` is `relevant`, `irrelevant` or `unclear`.
- **On failure:** throw an `Error` with a readable message. The script logs it, carries on without labels and retries those terms next run.

Use `UrlFetchApp.fetch` with your provider's chat or completions endpoint and its JSON output mode. Nothing else in the script needs to change.

## Disclaimer

These scripts are provided as-is, without warranty of any kind, under the [MIT License](LICENSE).
You use them at your own risk. You are responsible for every change made to your Google Ads accounts,
for the negatives you approve, for your AI provider costs, and for the data you send to that provider.
Test in Preview first and review every row before applying it.
The authors and Ignite Marketing are not liable for lost traffic, lost revenue, costs or any other damage.

## Credits and license

Inspired by Nils Rooijmans' free [Negative Keyword Suggestions](https://nilsrooijmans.com) script.

Released under the [MIT License](LICENSE).
