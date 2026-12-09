# The optional server

The app works without any server: it answers from the knowledge kept on the visitor's phone, and the repository's website publishes it for free. This guide is for the day the campaign wants more than that.

Date checked for the host's menus and prices: 9 December 2026.

## What the server adds

| With the server | Without it |
|---|---|
| A logbook for the supervisor: how many people used the app each day, in which language, and how many questions were settled by a reviewed answer | No figures at all |
| The specialists' sign-off, recorded answer by answer and topic by topic, with the reviewer's name and the date. An approved topic loses its "Awaiting specialist review" stamp in the app | The stamp is switched for the whole library in the settings file |
| "Was this helpful?" feedback that people choose to send | None |
| Optional: written AI answers for questions that no reviewed answer settles, built only from the reviewed passages, with their sources | Dr Salma offers the closest reviewed answers and names who can confirm |
| Optional: a spoken voice for any answer, each sentence paid for once and then kept | Recorded clips only (see [guide-voice.md](guide-voice.md)) |

What it costs: the hosting itself, about 5 US dollars a month on a small plan at the host used below. The two optional parts cost extra only when they are switched on, and each has a daily cap. With none of the settings filled in, the server serves the app, answers from the reviewed answers only, and keeps the logbook closed.

## What is in the project

- `server/server.js` and `server/lib/`: the server (Node 22, one dependency, a database engine that is built into Node, so nothing else needs installing).
- `admin/`: the supervisor's logbook, opened at `/admin`.
- `Dockerfile` and `railway.json`: what the host reads to build and start the server, and the address it checks to see that the server is healthy (`/api/health`).
- `.env.example`: the full list of settings with an explanation of each.

## Put it on a host (Railway)

Any host that runs a container works. These steps use Railway because the project already carries its file.

1. Open `railway.com`, press **Login**, and sign in with the GitHub account that can see the repository.
2. Press **New Project**, then **Deploy from GitHub repo**, and choose the repository. If it is not listed, press **Configure GitHub App** and allow it.
3. Press the new service's box, then the tab **Settings**.
4. Under **Source**, set **Root Directory** to `dr-salma`. Leave the branch as `main`.

**You should see** a new build start by itself, and after about three minutes a green "Active" mark on the service.

5. Go back to the project's canvas. Right-click the service's box, choose **Attach Volume**, and type the mount path `/data`.

**You should see** a small disk drawn under the service. The database and the recorded speech are kept there, so they survive every new deploy. Without this step the logbook empties whenever the server restarts.

6. Open the service's tab **Variables**. Press **New Variable** and add `ADMIN_PASSWORD` with a long sentence that only the supervisor knows. Add `PORT` with the value `8080`.
7. Open **Settings**, section **Networking**, **Public Networking**, and press **Generate Domain**. If a port is asked for, type `8080`.

**You should see** an address that ends in `.up.railway.app`. Open it: Dr Salma appears. Add `/api/health` to the address: a short line appears that contains `"ok":true` and `"storage":"persistent"`.

8. Open the address with `/admin` at the end and sign in with the password from step 6.

**You should see** the logbook, with today's figures at zero.

Every later change that is merged into `main` is deployed by the host by itself.

## The settings, one by one

Settings are added on the host's **Variables** page. None is written into the project. A setting that is left out keeps its default.

### The basics

| Setting | What it is | Default |
|---|---|---|
| `PORT` | The port the server listens on. Keep `8080`. | 8080 |
| `ADMIN_PASSWORD` | The supervisor's password for `/admin`. While empty, the logbook is closed to everyone. | empty |
| `DATA_DIR` | The folder for the database and the recorded speech, on a host that does not attach a volume by itself. Give a folder that is backed up, such as `/data`. With a volume attached as above it is not needed. | `./data` |
| `TZ_NAME` | The time zone used to group figures by day. | Asia/Amman |

### Written AI answers (optional, paid)

The server can ask an AI service with a chat-style API to write an answer when no reviewed answer fits. The AI receives only the reviewed passages that match the question and must answer from them; its sources are checked, and if it strays the person receives the usual reviewed answer instead. Danger signs and question buttons never use it.

Fill in the first three together, or leave all three empty.

| Setting | What it is | Default |
|---|---|---|
| `AI_API_URL` | The full address of the service's text endpoint, as its documentation gives it. | empty |
| `AI_API_KEY` | The secret key of the account at that service. | empty |
| `AI_MODEL` | The name of the model, as the service spells it. A small, low-cost model is enough. | empty |
| `AI_API_STYLE` | The shape of the request. `chat`: a list called "messages" whose first item has the role "system". `messages`: a separate field "system" beside the list. The service's documentation shows which. | chat |
| `AI_KEY_HEADER` | Only for the `messages` style: the name of the header that carries the key. | x-api-key |
| `AI_HEADERS` | Extra headers some services ask for, as one line of JSON. | none |
| `AI_BODY_EXTRA` | Extra fields for every request, as one line of JSON. Rarely needed. | none |
| `AI_DAILY_LIMIT` | The most paid requests in a day. After that, reviewed answers only until midnight. | 500 |
| `AI_VISITOR_DAILY_LIMIT` | The most paid requests one visitor may cause in a day. | 40 |
| `AI_MAX_TOKENS` | The longest reply, in tokens. | 450 |
| `AI_TIMEOUT_MS` | How long to wait before the reviewed answer is given instead, in thousandths of a second. | 20000 |
| `AI_CACHE_DAYS` | How long a written answer is kept, so that the same question is paid for once. | 30 |

To use these answers, the app must also allow them: in `public/assets/js/config.js` set `ai: { mode: "smart" }`. While it is `"off"`, the server's AI is never asked, whatever the server's settings say.

### Spoken answers (optional, paid by the character)

The server can ask a speech service that accepts an HTTPS request to speak a sentence. Each sentence is recorded once and then played from the disk for free.

| Setting | What it is | Default |
|---|---|---|
| `VOICE_PROFILE` | One line of JSON that describes the request: the address, the method, the headers, the body and the two voices. The words `{text}`, `{voice}`, `{lang}` and `{key}` are filled in for each request. The same text is used by the recording tool: [guide-voice.md](guide-voice.md) shows how to write it. | empty |
| `VOICE_API_KEY` | The secret key of the account at the speech service. | empty |
| `VOICE_DAILY_CHARS` | The most new characters sent to the speech service in a day. | 20000 |
| `VOICE_CACHE_MB` | The most disk space for recorded speech, in megabytes. | 300 |
| `VOICE_TIMEOUT_MS` | How long to wait for the speech service. | 20000 |

### Privacy and the logbook

| Setting | What it is | Default |
|---|---|---|
| `LOG_UNANSWERED` | `off`: a question that could not be settled is only counted. `on`: its wording is kept in the logbook, with phone numbers and e-mail addresses removed. Say so in the privacy text before switching it on. | off |

### Who may show and call the app

| Setting | What it is | Default |
|---|---|---|
| `FRAME_ANCESTORS` | Sites allowed to show the app inside a frame, separated by spaces. | the app's own address and `https://*.ju.edu.jo` |
| `ALLOW_ORIGINS` | Other addresses whose pages may call this server, separated by commas. The phone apps and the campaign's own site are allowed already. | none |
| `CONNECT_SRC` | Addresses the app may connect to besides this server. Needed only when the live spoken conversation is on. | none |
| `TRUST_PROXY` | How many front doors stand between visitors and the server. | 1 |

### Videos

Videos that the campaign's doctors send (and that the supervisor approves in the logbook) appear in the app's Videos screen beside the campaign's own films. A video stays on its own video site: nothing is uploaded.

| Setting | What it is | Default |
|---|---|---|
| `VIDEO_EMBED` | `on`: a video on YouTube or Vimeo may play inside the app, after a tap. `off`: every video opens on its own site instead. | off |

Two switches have to agree before a video plays inside the app, and both must be on:

1. `VIDEO_EMBED` set to `on` here, on the host's **Variables** page (this lets the server allow the video site's player).
2. `embed: true` in the `videos` part of the app's settings file, `public/assets/js/config.js` (this makes the app offer the player).

If only one of the two is on, the videos still work, but they open on their own site. To switch the players off again, set either one back.

To accept links from a video site that is not on the usual list (for example the university's own video site), add its address to `hosts` in that same `videos` part of `config.js`, for example `hosts: ["videos.ju.edu.jo"]`. The server reads that list too, so the app, the page "Send a video" and the logbook all accept the same sites. No server setting is needed for it. A site added this way opens on its own site; only YouTube and Vimeo can play inside the app.

### Fine tuning

`RATE_ASK_PER_MIN` (12), `RATE_SPEAK_PER_MIN` (20), `RATE_EVENT_PER_MIN` (60), `RATE_FEEDBACK_PER_MIN` (6) and `RATE_LOGIN_PER_15_MIN` (5) limit how often one visitor may call the server. `ANDROID_SHA256` and `ANDROID_PACKAGE` are for an Android app made from the live address. The defaults suit a campaign.

## Point the app at the server

The setting is `api.base` in `public/assets/js/config.js`.

| Where the app is opened | What to set | Result |
|---|---|---|
| At the server's own address | `api: { base: "auto" }` (as shipped) | The app finds the server by itself. |
| On the repository's website, or inside the phone apps | `api: { base: "https://the-address-from-step-7" }` | The static copy uses the server for figures, sign-off, and the optional answers and voice. |
| Anywhere, with no server wanted | `api: { base: "" }` | The app never looks for a server. |

When a static copy on another site should call the server, add that site's address to `ALLOW_ORIGINS` on the host.

**You should see**, after the change is published and the app has been used for a minute: today's count in the logbook rises.

## The supervisor's logbook

Open `/admin` at the server's address and sign in. The page shows:

1. **Today**: whether the storage is permanent, and whether the optional AI and voice are set up.
2. **Questions answered, by day**: reviewed answers, written answers and "closest answer" replies, for 14, 30 or 90 days, by language.
3. **Questions the reviewed text did not settle**: counted, and listed in words only when `LOG_UNANSWERED` is on. This list shows what to add to the knowledge base next.
4. **Feedback people chose to send**.
5. **Specialist review sign-off** (next part).
6. **Copies and backup**: tables as CSV files, and the whole database as one file. Download the backup once a month and keep it in the institution's storage.

The card **Shares** counts how often something was shared from the app, by what was shared (a video, a rumour correction, a topic, the vaccine journey, the app) and by the way it was sent (WhatsApp, Facebook, X, Telegram, the phone's own share panel, a copied link, a saved picture). Only these counts are kept: never the text, the link, which item, or who.

The tab **Videos** gives the campaign's doctors a code and PIN for the page "Send a video", and lists what they sent. Approve a video to show it in the app's Videos screen. The shelf and topic pickers use the names the app shows.

Sign out with the button at the top. A sign-in lasts eight hours.

## Recording the experts' sign-off

1. In the logbook open **Specialist review sign-off**.
2. Use the buttons **Vaccine answers**, **Health topics** or **Not yet approved** to narrow the list.
3. On the row of the answer or topic that was reviewed, choose the status (**Approved**, **Needs changes** or **Not yet reviewed**), type the reviewer's name and role, add a note if needed, and save.

**You should see** the row show the reviewer and today's date. In the app, an approved health topic no longer carries the "Awaiting specialist review" stamp. Every change is also kept in a history that is part of the backup.

The paper or PDF release form in [clinical-review.md](clinical-review.md) remains the formal record; the logbook mirrors it so that the app can follow.

## Troubleshooting

| What happens | What to do |
|---|---|
| The build fails with "Dockerfile not found" | **Root Directory** is not `dr-salma` (step 4). |
| `/api/health` shows `"storage":"temporary"` | No volume is attached at `/data` (step 5), or `DATA_DIR` points to a folder that is not kept. |
| `/admin` says the logbook is closed | `ADMIN_PASSWORD` is empty. Add it and wait for the restart. |
| The address shows "Application failed to respond" | The domain's port is not `8080`. Open **Settings**, **Networking**, edit the domain and set the port. |
| The static copy does not reach the server | `api.base` must be the full address with `https://` and no slash at the end, and the static site's address must be in `ALLOW_ORIGINS`. |
| `/api/health` shows `"ai":false` although the three AI settings are filled | Check that `ai.mode` in `config.js` is `"smart"`: while it is `"off"` the server reports the AI as off. Then check the three settings for a space or a missing character; `AI_API_URL` must be the complete address of the endpoint. |
| The bill grows | Lower `AI_DAILY_LIMIT` and `VOICE_DAILY_CHARS`, or empty `AI_API_KEY` and `VOICE_API_KEY` to switch the paid parts off at once. |
