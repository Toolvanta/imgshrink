/// <reference lib="webworker" />

export type HashWorkerRequest = {
  id: string;
  buffer: ArrayBuffer;
  type: string;
};

export type HashWorkerResponse = {
  id: string;
  width: number;
  height: number;
  hashHex: string;
  error?: string;
};

function computeDhash64Hex(rgba: Uint8ClampedArray): string {
  // 9 cols x 8 rows -> 64 bits
  const luma = new Float32Array(72);
  for (let i = 0; i < 72; i++) {
    const p = i * 4;
    luma[i] = rgba[p] * 0.299 + rgba[p + 1] * 0.587 + rgba[p + 2] * 0.114;
  }
  let hash = BigInt(0);
  let bit = BigInt(0);
  for (let r = 0; r < 8; r++) {
    const row = r * 9;
    for (let c = 0; c < 8; c++) {
      if (luma[row + c] > luma[row + c + 1]) {
        hash |= BigInt(1) << bit;
      }
      bit += BigInt(1);
    }
  }
  return hash.toString(16).padStart(16, "0");
}

self.onmessage = async (ev: MessageEvent<HashWorkerRequest>) => {
  const { id, buffer, type } = ev.data;
  try {
    const blob = new Blob([buffer], { type });
    const bmp = await createImageBitmap(blob);
    const width = bmp.width;
    const height = bmp.height;
    const canvas = new OffscreenCanvas(9, 8);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("OffscreenCanvas 2D unavailable");
    ctx.drawImage(bmp, 0, 0, 9, 8);
    bmp.close();
    const imgData = ctx.getImageData(0, 0, 9, 8);
    const hashHex = computeDhash64Hex(imgData.data);
    const reply: HashWorkerResponse = { id, width, height, hashHex };
    self.postMessage(reply);
  } catch (err) {
    const reply: HashWorkerResponse = {
      id,
      width: 0,
      height: 0,
      hashHex: "0".repeat(16),
      error: err instanceof Error ? err.message : "Decode error",
    };
    self.postMessage(reply);
  }
};
