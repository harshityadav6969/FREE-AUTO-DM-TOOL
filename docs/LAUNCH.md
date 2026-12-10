# Murmur launch checklist

## 0. Razorpay (UPI in India + international cards)
Indians pay ₹349/month (UPI AutoPay, Indian cards, netbanking). Others pay $4/month by card:
through Stripe if Stripe is set up, otherwise through Razorpay (needs international payments on).
Change prices in `PRO_PRICE` in `src/lib/plans.ts`.

1. Razorpay Dashboard → Account & Settings → API keys → generate **Live** keys
   (Key ID `rzp_live_…` and Key Secret).
2. Make sure **Subscriptions** is enabled on the account (Subscriptions in the left menu;
   ask Razorpay support if it asks for activation). UPI AutoPay comes with it.
3. For $ payments through Razorpay: Account & Settings → International payments → request activation.
4. Account & Settings → Webhooks → Add new webhook:
   - URL: `https://free-auto-dm-tool.vercel.app/api/billing?action=rz-webhook`
   - Secret: make up a long random string (you will paste the same one into Vercel)
   - Events: `subscription.activated`, `subscription.charged`, `subscription.pending`,
     `subscription.halted`, `subscription.cancelled`, `subscription.completed`,
     `subscription.paused`, `subscription.resumed`
5. Vercel → Project → Settings → Environment Variables (Production), add:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET`
   - (optional) `RAZORPAY_PLAN_ID_INR` / `RAZORPAY_PLAN_ID_USD` to use plans you made yourself.
     Without them the server creates "Murmur Pro" monthly plans on first checkout.
6. Redeploy. Test with **Test mode** keys first (`rzp_test_…`): pay with UPI ID `success@razorpay`.

## 1. Stripe ($4/month Pro)
1. Create a Stripe account → Developers → API keys. Copy the **Secret key**.
2. (Optional) Products → add "Murmur Pro", recurring $4/month, copy its **price ID** (`price_…`).
   Without it, checkout creates the $4/month price on the fly.
3. Developers → Webhooks → Add endpoint:
   - URL: `https://free-auto-dm-tool.vercel.app/api/billing?action=webhook`
   - Events: `checkout.session.completed`, `customer.subscription.created`,
     `customer.subscription.updated`, `customer.subscription.deleted`
   - Copy the **Signing secret** (`whsec_…`).
4. Settings → Billing → Customer portal: turn it on (lets people cancel themselves).
5. In Vercel → Project → Settings → Environment Variables (Production), add:
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `STRIPE_PRICE_ID` (optional)
   - `APP_URL` = `https://free-auto-dm-tool.vercel.app` (already set)
6. Redeploy.

## 2. Firebase (required for billing, founding seats and DMs)
- `FIREBASE_SERVICE_ACCOUNT` must be set on Vercel (Firebase console → Project settings →
  Service accounts → Generate new private key; paste the JSON as the value).
- Publish `firestore.rules` (Firebase console → Firestore → Rules → paste → Publish).
  The new rules stop users from editing their own `plan` field.

## 3. Founding members (lifetime free)
- The first 100 accounts that sign up get `plan: "founder"` automatically
  (counter in Firestore at `meta/launch.founders`). Change `FOUNDER_SEATS` in `src/lib/plans.ts`.

## 4. VSL video (landing page "Watch it work")
- Set `VITE_VSL_URL` on Vercel to a YouTube link or an .mp4 URL and redeploy.
  Until then the section shows the animated comment-to-DM demo.

### 2-minute VSL script
| Time | On screen | Voice-over |
|---|---|---|
| 0:00 | Your reel with 800 comments | "This reel got 800 comments. Every one asked for the link." |
| 0:08 | You scrolling DMs at night | "Replying by hand took my whole evening, and half of them never got it." |
| 0:18 | Murmur logo, flock animation | "So I built Murmur." |
| 0:22 | Connect Instagram button | "Connect Instagram with the official login. No password." |
| 0:35 | Posts & Reels grid → tap a reel | "Pick a reel." |
| 0:45 | Workflow chips → "Link drop" | "Pick a workflow, or reply to every single comment." |
| 1:00 | Editor, "Try a comment" | "Write your DM, add your link, test it before it goes live." |
| 1:15 | Phone: comment → DM arrives | "Now every comment gets your link in seconds, even at 3am." |
| 1:35 | Pricing cards | "Free to start. Unlimited DMs for four dollars a month." |
| 1:45 | Founding seats counter | "And the first 100 people get Pro free, for life." |
| 1:55 | Start free button | "Link's on the page. Your next reel deserves a reply to everyone." |
