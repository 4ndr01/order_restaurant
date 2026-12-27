import assert from "node:assert/strict";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { acquireMenuAiSlot, extractMenuWithMistral, MenuAiError, prepareMenuDocument, readMenuDocument } from "./mistral-menu-import";
import { MENU_AI_MAX_FILE_BYTES } from "./menu-ai-draft";

async function pdf(pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage();
  return Buffer.from(await doc.save());
}

test("PDF count is bounded and image upload is normalized", async () => {
  const valid = await prepareMenuDocument(await pdf(2));
  assert.equal(valid.pageCount, 2);
  assert.equal(valid.document.type, "document_url");
  await assert.rejects(prepareMenuDocument(await pdf(6)), MenuAiError);
  await assert.rejects(prepareMenuDocument(Buffer.from("not a menu")), MenuAiError);
  const bytes = await sharp({ create: { width: 20, height: 20, channels: 3, background: "white" } }).png().toBuffer();
  const image = await prepareMenuDocument(bytes);
  assert.equal(image.pageCount, 1);
  assert.equal(image.document.type, "image_url");
  assert.match(image.document.type === "image_url" ? image.document.image_url : "", /^data:image\/jpeg;base64,/);
});

test("body size is bounded even when content length is absent", async () => {
  const request = new Request("https://example.test", { method: "POST", body: new Uint8Array(MENU_AI_MAX_FILE_BYTES + 1) });
  await assert.rejects(readMenuDocument(request), (error: unknown) => error instanceof MenuAiError && error.status === 413);
  const valid = await readMenuDocument(new Request("https://example.test", { method: "POST", body: new Uint8Array([1, 2]) }));
  assert.deepEqual(valid, Buffer.from([1, 2]));
});

test("Mistral request uses explicit bounded pages, structured OCR, and EU endpoint", async () => {
  const prepared = await prepareMenuDocument(await pdf(2));
  const result = await extractMenuWithMistral(prepared, "mock-key", async (input, init) => {
    assert.equal(input, "https://api.eu.mistral.ai/v1/ocr");
    assert.equal(init?.redirect, "error");
    assert.equal(init?.cache, "no-store");
    const payload = JSON.parse(String(init?.body));
    assert.deepEqual(payload.pages, [0, 1]);
    assert.equal(payload.model, "mistral-ocr-4-1");
    assert.equal(payload.document_annotation_format.type, "json_schema");
    assert.equal(payload.include_image_base64, false);
    return Response.json({ pages: [{ markdown: "raw data" }, {}], document_annotation: JSON.stringify({ items: [{ category: "Plats", name: "Soupe", price: "9", description: null, allergen_evidence: null, note: null }] }) });
  });
  assert.equal(result.pageCount, 2);
  assert.equal(result.items[0].name, "Soupe");
  assert.equal("pages" in result, false);
});

test("provider failures are sanitized and incomplete responses rejected", async () => {
  const input = await prepareMenuDocument(await pdf(1));
  await assert.rejects(extractMenuWithMistral(input, "mock-key", async () => new Response("secret raw content", { status: 429 })), (error: unknown) => error instanceof MenuAiError && error.status === 429 && !error.message.includes("secret"));
  await assert.rejects(extractMenuWithMistral(input, "mock-key", async () => Response.json({ pages: [], document_annotation: "{}" })), (error: unknown) => error instanceof MenuAiError && error.status === 502);
});

test("upload concurrency slot is bounded and released idempotently", () => {
  const slots = [acquireMenuAiSlot(), acquireMenuAiSlot(), acquireMenuAiSlot()];
  assert.ok(slots.every(Boolean));
  assert.equal(acquireMenuAiSlot(), null);
  slots[0]?.();
  slots[0]?.();
  const next = acquireMenuAiSlot();
  assert.ok(next);
  assert.equal(acquireMenuAiSlot(), null);
  next?.();
  slots[1]?.();
  slots[2]?.();
});
