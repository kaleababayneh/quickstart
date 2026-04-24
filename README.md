# Lumera Cascade Browser Quickstart

A minimal browser app for connecting a Keplr wallet to Lumera Mainnet and uploading/downloading files through Cascade.

## Prerequisites

- Node.js 18+
- npm
- Keplr browser extension

## Install

```bash
npm install
```

## Run Locally

```bash
npm run dev
```

By default, Vite serves the app at:

- [http://localhost:5173/](http://localhost:5173/)

## How To Use

1. Open the app in your browser.
2. Click **Connect Keplr** and approve chain access.
3. Select a file and click **Upload**.
4. Copy or reuse the returned action ID.
5. Paste the action ID into the download field and click **Download**.

## Notes

- The app is configured for Lumera mainnet:
  - Chain ID: `lumera-mainnet-1`
  - RPC: `https://rpc.lumera.io`
- Upload/download actions are only enabled after wallet connection.
- Uploads now wait briefly for the registered action to become visible on-chain and retry the supernode handoff when the API reports a transient `failed to get action by ID` error.

## Troubleshooting

- If `npm run dev` fails with `vite: command not found`, run:

```bash
npm install
```

This project includes `vite` and `typescript` as development dependencies.

- If you see console errors from `content.js`, `SES`, or `chrome-extension://invalid`, those are usually browser-extension injected scripts and not this app code.
