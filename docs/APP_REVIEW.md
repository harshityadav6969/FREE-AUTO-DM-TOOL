# Meta App Review: what to paste

App: Murmur · https://free-auto-dm-tool.vercel.app
Request **Advanced Access** for the three permissions below. Each needs its own description and screen recording (one recording covering all three is fine if you upload it to each).

---

## 1. Permission descriptions

### instagram_business_basic
Murmur is a comment-to-DM automation tool for Instagram creators and small businesses. We use instagram_business_basic to read the connected professional account's username, profile picture and ID so the user can confirm which account they connected, and to list their posts and reels (media ID, caption, thumbnail) so they can choose which reel an automation applies to. We only read the account of the person who logged in, and only to show it back to them inside Murmur.

### instagram_business_manage_comments
When someone comments on the user's reel, Instagram sends Murmur a comments webhook. We read the comment text to check it against the keywords the user set for that reel (for example "LINK"). If it matches, Murmur sends the commenter one private reply, and can optionally post a short public reply to the comment that the user wrote (for example "Sent you a DM!"). We do not read comments for any other purpose and do not store them beyond a short activity log the user can see.

### instagram_business_manage_messages
Murmur sends one private reply (DM) to a person who commented a keyword on the user's reel, using the comment ID as the recipient, so the message is a direct response to the person's own comment. The text and link are written by the account owner in Murmur. We also receive message webhooks so a person who DMs the same keyword gets the same reply. Murmur never sends unsolicited or bulk messages: every DM is a reply to a comment or message the recipient sent first.

---

## 2. Reviewer instructions (paste into "Instructions for reviewers")

1. Open https://free-auto-dm-tool.vercel.app and click **Start free with Google**. Any Google account works; there is no password to share.
2. In the menu, open **Connect Instagram**, type your test Instagram professional account's username, tap **Find account**, then **Sign in as @…** and approve the permissions.
3. You are returned to Murmur's dashboard, showing "Connected as @your_account".
4. Open **Posts & Reels**, tap any reel, choose the **Link drop** workflow, set the keyword to `LINK`, and save. The automation is now active.
5. From a **different** Instagram account, comment `LINK` on that reel.
6. Within a few seconds the commenter receives a DM with the message from step 4, and the comment gets the public reply if one was set. The event appears in Murmur under **Activity**.
7. To remove data: **Connect Instagram → Disconnect Instagram**, or follow https://free-auto-dm-tool.vercel.app/data-deletion.

---

## 3. Screen recording script (2–3 minutes, record on a phone or desktop, no music needed)

1. Show the Murmur home page with the URL bar visible. Click **Start free with Google** and sign in.
2. Open **Connect Instagram**, find the account, tap **Sign in as @…**. Show Instagram's permission screen listing the permissions, then approve.
3. Show the dashboard with "Connected as @…" (this demonstrates **instagram_business_basic**).
4. Open **Posts & Reels**. Show the reels loading, pick one, create the `LINK` automation, save.
5. Switch to a second phone/account. Open the reel and comment `LINK` (this demonstrates **instagram_business_manage_comments**).
6. Show the second account's inbox receiving the DM from the business account (this demonstrates **instagram_business_manage_messages**). Show the public reply under the comment if used.
7. Back in Murmur, show **Activity** listing the sent DM.
8. Show **Disconnect Instagram**.

Tips: keep the URL visible at the start, don't cut between steps, and add short captions naming each permission as it's used.

---

## 4. Data handling answers (Data Access Renewal part)

- **What data we collect:** Instagram account ID, username, profile picture, follower and media counts, access token, media list (IDs, captions, thumbnails), the text of comments/messages that trigger an automation, and the Google sign-in email of the Murmur user.
- **Why:** only to run the automations the account owner sets up and to show them their activity.
- **Where it's stored:** Google Firebase (Firestore), encrypted at rest and in transit (HTTPS). The app runs on Vercel.
- **Who it's shared with:** nobody. No data is sold or shared with third parties. Payment processors (Razorpay, Stripe) only see billing details and never receive Instagram data.
- **Access:** access tokens are only used by our servers; they are never shown to other users. Each user can only read their own data (Firestore security rules).
- **Retention and deletion:** data is kept while the account is connected. Disconnecting removes the token and account; users can request full deletion at /data-deletion and we delete within 30 days.
- **Privacy policy:** https://free-auto-dm-tool.vercel.app/privacy
- **Data deletion instructions:** https://free-auto-dm-tool.vercel.app/data-deletion
