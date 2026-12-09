# Opening InstaFlow to every Creator and Business account

Right now the Meta app **Free Auto DM Sender** (App ID `1317683283792551`) is Live, but its
Instagram permissions only have **Standard access**. With Standard access, Instagram only
accepts accounts that hold a role on the app (admin, developer or Instagram tester). Any other
account can log in, but every API call fails with
`Unsupported request - method type: get` (code 100).

To let any Instagram Business or Creator account connect, the app needs **Advanced access**,
which Meta grants through **App Review**. Only the business owner can do the steps below.

## 1. Verify the business (required first)

- Meta for Developers → app → **App settings → Basic → Business verification**.
- Portfolio **Boostupp Media 2** (ID `1929964294431651`) is currently **Unverified**.
- Click **Start verification**. Meta asks for the legal business name, address, phone and a
  document such as a registration certificate, GST certificate or utility bill in the business name.
- Takes from a few days to about two weeks.

## 2. Fix the app settings (App settings → Basic)

| Field | Set it to |
| --- | --- |
| Privacy Policy URL | `https://free-auto-dm-tool.vercel.app/privacy` |
| Terms of Service URL | `https://free-auto-dm-tool.vercel.app/terms` |
| User data deletion → Data deletion instructions URL | `https://free-auto-dm-tool.vercel.app/data-deletion` |
| App icon | 1024×1024 PNG |
| Category | Business and pages |

All three currently point to the same Google Doc, which reviewers often reject.

## 3. Fix the webhook (Instagram → API setup with Instagram login → Configure webhooks)

- Callback URL: `https://free-auto-dm-tool.vercel.app/webhook` (currently an old ngrok URL).
- Verify token: the value of `WEBHOOK_VERIFY_TOKEN` on Vercel.
- Keep `comments` and `messages` subscribed.

## 4. Get one working test account

The reviewer must see the app working, so you need one account that works *before* review:

- App roles → Roles → **Add People → Instagram Tester** → the Business/Creator account.
- Accept the invite in Instagram: Settings → Website permissions → Apps and websites → **Tester invites**.
- Connect it on the live site and check that posts and reels load.

## 5. Request Advanced access (App Review → Permissions and features)

Request these, and only these (asking for extra permissions slows review or gets it rejected):

| Permission | What to tell the reviewer it's used for |
| --- | --- |
| `instagram_business_basic` | Read the connected account's username, profile picture and list of posts/reels so the user can pick which post an automation applies to. |
| `instagram_business_manage_comments` | Receive comment webhooks on the user's posts and detect the keyword they chose. |
| `instagram_business_manage_messages` | Send one private reply (DM) to the person who commented the keyword, and reply to keyword DMs. |

For each permission:

- **Description**: what it does in the app, in 2 or 3 plain sentences (use the table above).
- **Screencast** (one video can cover all three), showing in this order:
  1. Open https://free-auto-dm-tool.vercel.app and sign in.
  2. Click Connect Instagram; show the Instagram login and the permission screen being approved.
  3. Open Posts & Reels, showing the account's media loaded (`instagram_business_basic`).
  4. Create an automation: keyword `LINK` and a reply message, on one post.
  5. From a second Instagram account, comment `LINK` on that post (`manage_comments`).
  6. Show the DM arriving in the second account's inbox (`manage_messages`).
  7. Show the event in Activity Logs.
- **Test credentials**: reviewers log in themselves. Give them login details for an app account,
  and say that they should connect their own Instagram test account, or provide a test Instagram
  account they can use.

Submit, then watch **App Review → Requests**. Typical turnaround is 1–2 weeks. If rejected,
the message says which step failed; fix it and resubmit.

## Before submitting, check the code side

- `FIREBASE_SERVICE_ACCOUNT` is set on Vercel (the webhook needs it to send DMs).
- The landing page doesn't make claims Meta could see as misleading (for example "Meta approved"
  or made-up usage numbers).
