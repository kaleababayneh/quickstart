import { Buffer } from "buffer";
import process from "process";
import { createLumeraClient, type LumeraClient } from "@lumera-protocol/sdk-js";

// Some SDK dependencies expect Node-like globals in the browser.
(globalThis as any).Buffer ??= Buffer;
(globalThis as any).process ??= process;

const CHAIN_ID = "lumera-mainnet-1";
const RPC_URL = "https://rpc.lumera.io";
const keplr = () => (window as any).keplr;
const $ = (id: string) => document.getElementById(id)!;

const chainInfo = {
  chainId: CHAIN_ID, chainName: "Lumera Mainnet", rpc: RPC_URL,
  rest: "https://lcd.lumera.io",
  bip44: { coinType: 118 },
  bech32Config: { bech32PrefixAccAddr: "lumera", bech32PrefixAccPub: "lumerapub", bech32PrefixValAddr: "lumeravaloper", bech32PrefixValPub: "lumeravaloperpub", bech32PrefixConsAddr: "lumeravalcons", bech32PrefixConsPub: "lumeravalconspub" },
  currencies: [{ coinDenom: "LUM", coinMinimalDenom: "ulum", coinDecimals: 6 }],
  feeCurrencies: [{ coinDenom: "LUM", coinMinimalDenom: "ulum", coinDecimals: 6, gasPriceStep: { low: 0.01, average: 0.025, high: 0.04 } }],
  stakeCurrency: { coinDenom: "LUM", coinMinimalDenom: "ulum", coinDecimals: 6 },
};

let client: LumeraClient | null = null;
const fileNameByActionId = new Map<string, string>();


function log(msg: string, type = "info") {
  const el = Object.assign(document.createElement("div"), { className: `log-entry ${type}`, textContent: `[${new Date().toLocaleTimeString()}] ${msg}` });
  $("log-container").append(el);
  el.scrollIntoView();
}

function setConnected(addr?: string) {
  const on = !!addr;
  $("wallet-info").innerHTML = on ? `<span class="status-indicator connected"></span>${addr}` : `<span class="status-indicator disconnected"></span>Not connected`;
  ($("connect-btn") as HTMLButtonElement).style.display = on ? "none" : "inline-block";
  ($("disconnect-btn") as HTMLButtonElement).style.display = on ? "inline-block" : "none";
  const uploadActionIdEl = $("upload-action-id") as HTMLSpanElement;
  if (!on) {
    uploadActionIdEl.textContent = "";
    uploadActionIdEl.style.display = "none";
  }
  (["upload-btn", "download-by-id-btn"] as const).forEach(id => ($(id) as HTMLButtonElement).disabled = !on);
  if (!on) client = null;
}

$("connect-btn").onclick = async () => {
  if (!keplr()) return alert("Please install Keplr.");
  try {
    log("Connecting...");
    await keplr().experimentalSuggestChain(chainInfo);
    await keplr().enable(CHAIN_ID);
    const signer = keplr().getOfflineSigner(CHAIN_ID);
    const [{ address }] = await signer.getAccounts();
    client = await createLumeraClient({ preset: "mainnet", rpcUrl: RPC_URL, address, signer: {
      getAccounts: () => signer.getAccounts(),
      signDirect: (a: string, d: any) => signer.signDirect(a, d),
      signAmino: (a: string, d: any) => signer.signAmino(a, d),
      async signArbitrary(c: string, a: string, data: string) {
        const s = await keplr().signArbitrary(c, a, data);
        return { signed: data, signature: s.signature, pub_key: s.pub_key };
      },
    } as any });
    setConnected(address);
    log("Connected: " + address, "success");
  } catch (e: any) { log("Failed: " + e.message, "error"); }
};

$("disconnect-btn").onclick = () => { setConnected(); log("Disconnected."); };

$("upload-btn").onclick = async () => {
  if (!client) return;
  const file = ($("file-input") as HTMLInputElement).files?.[0];
  if (!file) return alert("Please select a file.");
  const uploadActionIdEl = $("upload-action-id") as HTMLSpanElement;
  uploadActionIdEl.textContent = "";
  uploadActionIdEl.style.display = "none";
  try {
    log("Uploading " + file.name + " (" + (file.type || "application/octet-stream") + ")...");
    const result = await client.Cascade.uploader.uploadFile(file, {
      fileName: file.name, isPublic: true,
      expirationTime: String(Math.floor(Date.now() / 1000) + 86700),
      taskOptions: { pollInterval: 2000, timeout: 300000 },
    });
    const id = (result as any).actionId ?? (result as any).action_id;
    const uploadedFileName =
      (result as any).file_name ??
      (result as any).fileName ??
      file.name;
    if (id) {
      ($("download-action-id-input") as HTMLInputElement).value = id;
      fileNameByActionId.set(id, uploadedFileName);
      uploadActionIdEl.textContent = `Action ID: ${id}`;
      uploadActionIdEl.style.display = "inline-block";
    }
    log("Done! " + JSON.stringify(result, null, 2), "success");
  } catch (e: any) { log("Upload failed: " + e.message, "error"); }
};

$("download-by-id-btn").onclick = async () => {
  const id = ($("download-action-id-input") as HTMLInputElement).value.trim();
  if (!client || !id) return alert("Enter an action ID.");
  try {
    log("Downloading " + id + "...");
    const stream = await client.Cascade.downloader.download(id) as ReadableStream;
    const blob = await new Response(stream).blob();
    const suggestedFileName = fileNameByActionId.get(id) ?? id;
    Object.assign(document.createElement("a"), {
      href: URL.createObjectURL(blob),
      download: suggestedFileName,
    }).click();
    log("Download complete.", "success");
  } catch (e: any) { log("Download failed: " + e.message, "error"); }
};
