This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Order Ready Email Pipeline

The app uses QStash for delayed polling, a Cloudflare Worker for the order-status checks, and Resend for delivery when an order reaches `READY FOR PICKUP`.

Netlify only schedules the first QStash message after an order is submitted. After that, QStash calls the Cloudflare Worker directly, so Netlify is not in the polling loop.

Set these environment variables in Netlify:

```bash
QSTASH_TOKEN=your_qstash_token
ORDER_POLL_WORKER_URL=https://loondry-order-poller.<your-subdomain>.workers.dev
```

Set these secrets in Cloudflare Workers:

```bash
QSTASH_TOKEN=your_qstash_token
QSTASH_CURRENT_SIGNING_KEY=your_qstash_current_signing_key
QSTASH_NEXT_SIGNING_KEY=your_qstash_next_signing_key
RESEND_API_KEY=your_resend_api_key
RESEND_TO_EMAIL=your_recipient@example.com
```

You can set them with Wrangler:

```bash
npx wrangler secret put QSTASH_TOKEN
npx wrangler secret put QSTASH_CURRENT_SIGNING_KEY
npx wrangler secret put QSTASH_NEXT_SIGNING_KEY
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put RESEND_TO_EMAIL
```

Notes:

- Netlify environment variables are not automatically passed to Cloudflare Workers or QStash.
- QStash receives only the message payload and forwarded headers that the code explicitly sends.
- Outgoing mail uses only two email env vars in the Worker: `RESEND_API_KEY` and `RESEND_TO_EMAIL`.
- Request payload recipients are ignored by design.

Deploy the Worker:

```bash
npm run worker:deploy
```

For local Worker testing:

```bash
npm run worker:dev
```

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
