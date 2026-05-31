import { EDITOR_AI_CHAT_PANEL_TEXT, EDITOR_AI_DIFF_ROUTING_CONFIG } from "@/lib/config/constants";
import type { AiEditorDiffMode, AiEditorDiffOperation, AiEditorDiffProposal, AiEditorDiffRequest } from "@/types/ai";
import type { EditorCanvasDiffSnapshot, EditorTextRange } from "@/types/workEditor";

export type EditorDiffValidationStatus = "valid" | "stale" | "invalid";

export interface EditorDiffApplyOperation {
  range: EditorTextRange;
  content: string;
}

export interface EditorDiffValidationResult {
  status: EditorDiffValidationStatus;
  message: string;
  applyOperations: EditorDiffApplyOperation[];
}

function toHex(bytes: Uint8Array) {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

const SHA256_INITIAL_HASH = [
  0x6a09e667,
  0xbb67ae85,
  0x3c6ef372,
  0xa54ff53a,
  0x510e527f,
  0x9b05688c,
  0x1f83d9ab,
  0x5be0cd19,
] as const;

const SHA256_ROUND_CONSTANTS = [
  0x428a2f98,
  0x71374491,
  0xb5c0fbcf,
  0xe9b5dba5,
  0x3956c25b,
  0x59f111f1,
  0x923f82a4,
  0xab1c5ed5,
  0xd807aa98,
  0x12835b01,
  0x243185be,
  0x550c7dc3,
  0x72be5d74,
  0x80deb1fe,
  0x9bdc06a7,
  0xc19bf174,
  0xe49b69c1,
  0xefbe4786,
  0x0fc19dc6,
  0x240ca1cc,
  0x2de92c6f,
  0x4a7484aa,
  0x5cb0a9dc,
  0x76f988da,
  0x983e5152,
  0xa831c66d,
  0xb00327c8,
  0xbf597fc7,
  0xc6e00bf3,
  0xd5a79147,
  0x06ca6351,
  0x14292967,
  0x27b70a85,
  0x2e1b2138,
  0x4d2c6dfc,
  0x53380d13,
  0x650a7354,
  0x766a0abb,
  0x81c2c92e,
  0x92722c85,
  0xa2bfe8a1,
  0xa81a664b,
  0xc24b8b70,
  0xc76c51a3,
  0xd192e819,
  0xd6990624,
  0xf40e3585,
  0x106aa070,
  0x19a4c116,
  0x1e376c08,
  0x2748774c,
  0x34b0bcb5,
  0x391c0cb3,
  0x4ed8aa4a,
  0x5b9cca4f,
  0x682e6ff3,
  0x748f82ee,
  0x78a5636f,
  0x84c87814,
  0x8cc70208,
  0x90befffa,
  0xa4506ceb,
  0xbef9a3f7,
  0xc67178f2,
] as const;

function rotateRight(value: number, bits: number) {
  return (value >>> bits) | (value << (32 - bits));
}

function writeUint32(bytes: Uint8Array, offset: number, value: number) {
  bytes[offset] = (value >>> 24) & 0xff;
  bytes[offset + 1] = (value >>> 16) & 0xff;
  bytes[offset + 2] = (value >>> 8) & 0xff;
  bytes[offset + 3] = value & 0xff;
}

async function createSha256WithWebCrypto(bytes: Uint8Array) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null;

  try {
    const input = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(input).set(bytes);
    const hash = await subtle.digest("SHA-256", input);
    return toHex(new Uint8Array(hash));
  } catch {
    return null;
  }
}

function createSha256Fallback(bytes: Uint8Array) {
  const bitLength = bytes.length * 8;
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  writeUint32(padded, paddedLength - 8, Math.floor(bitLength / 0x100000000));
  writeUint32(padded, paddedLength - 4, bitLength >>> 0);

  const hashWords: number[] = Array.from(SHA256_INITIAL_HASH);
  const messageSchedule = new Uint32Array(64);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      const cursor = offset + index * 4;
      messageSchedule[index] = (
        (padded[cursor] << 24)
        | (padded[cursor + 1] << 16)
        | (padded[cursor + 2] << 8)
        | padded[cursor + 3]
      ) >>> 0;
    }

    for (let index = 16; index < 64; index += 1) {
      const first = messageSchedule[index - 15];
      const second = messageSchedule[index - 2];
      const sigma0 = rotateRight(first, 7) ^ rotateRight(first, 18) ^ (first >>> 3);
      const sigma1 = rotateRight(second, 17) ^ rotateRight(second, 19) ^ (second >>> 10);
      messageSchedule[index] = (messageSchedule[index - 16] + sigma0 + messageSchedule[index - 7] + sigma1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = hashWords;

    for (let index = 0; index < 64; index += 1) {
      const sum1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + sum1 + choose + SHA256_ROUND_CONSTANTS[index] + messageSchedule[index]) >>> 0;
      const sum0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sum0 + majority) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    hashWords[0] = (hashWords[0] + a) >>> 0;
    hashWords[1] = (hashWords[1] + b) >>> 0;
    hashWords[2] = (hashWords[2] + c) >>> 0;
    hashWords[3] = (hashWords[3] + d) >>> 0;
    hashWords[4] = (hashWords[4] + e) >>> 0;
    hashWords[5] = (hashWords[5] + f) >>> 0;
    hashWords[6] = (hashWords[6] + g) >>> 0;
    hashWords[7] = (hashWords[7] + h) >>> 0;
  }

  const hash = new Uint8Array(32);
  hashWords.forEach((word, index) => writeUint32(hash, index * 4, word));
  return toHex(hash);
}

function isValidRange(start: number, end: number, textLength: number) {
  return Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end >= start && end <= textLength;
}

function sortOperationsForApply(operations: AiEditorDiffOperation[]) {
  return operations.slice().sort((a, b) => b.range.start - a.range.start || b.range.end - a.range.end);
}

export async function createEditorTextSha256(text: string) {
  const bytes = new TextEncoder().encode(text);
  return await createSha256WithWebCrypto(bytes) ?? createSha256Fallback(bytes);
}

function includesAnyKeyword(text: string, keywords: readonly string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function hasChapterReference(text: string) {
  return new RegExp(EDITOR_AI_DIFF_ROUTING_CONFIG.chapterReferencePattern, "u").test(text);
}

function hasCurrentDocumentTarget(text: string) {
  return includesAnyKeyword(text, EDITOR_AI_DIFF_ROUTING_CONFIG.currentDocumentTargetKeywords);
}

function hasEditAction(text: string) {
  return includesAnyKeyword(text, EDITOR_AI_DIFF_ROUTING_CONFIG.editActionKeywords);
}

function hasAnalysisOnlyIntent(text: string) {
  return includesAnyKeyword(text, EDITOR_AI_DIFF_ROUTING_CONFIG.analysisOnlyKeywords);
}

export function resolveEditorDiffModeFromUserMessage(userMessage: string): AiEditorDiffMode | null {
  const text = userMessage.trim();
  if (!text) return null;

  const refersToChapter = hasChapterReference(text);
  const editAction = hasEditAction(text);
  const currentTarget = hasCurrentDocumentTarget(text);

  if (currentTarget && editAction) return "novel_multi_diff";
  if (refersToChapter && editAction && !hasAnalysisOnlyIntent(text)) return "chapter_auto_diff";
  return null;
}

export async function buildEditorDiffRequestFromSnapshot(
  mode: AiEditorDiffMode | null,
  snapshot: EditorCanvasDiffSnapshot | null,
): Promise<AiEditorDiffRequest | null> {
  if (!mode) return null;
  if (mode === "chapter_auto_diff") return { mode };
  if (!snapshot) return null;

  const baseHash = await createEditorTextSha256(snapshot.plainText);
  return {
    mode: "novel_multi_diff",
    documentId: snapshot.documentId,
    ...(snapshot.docVersion ? { docVersion: snapshot.docVersion } : {}),
    baseHash,
    baseText: snapshot.plainText,
    caretOffset: snapshot.caretOffset,
    selection: snapshot.selection,
  };
}

export async function validateEditorDiffProposal(
  proposal: AiEditorDiffProposal,
  snapshot: EditorCanvasDiffSnapshot | null,
): Promise<EditorDiffValidationResult> {
  if (!snapshot) {
    return {
      status: "stale",
      message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalNoChapterMessage,
      applyOperations: [],
    };
  }

  if (proposal.documentId && proposal.documentId !== snapshot.documentId) {
    return {
      status: "stale",
      message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalWrongChapterMessage,
      applyOperations: [],
    };
  }

  if (proposal.docVersion && snapshot.docVersion && proposal.docVersion !== snapshot.docVersion) {
    return {
      status: "stale",
      message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalVersionStaleMessage,
      applyOperations: [],
    };
  }

  if (proposal.baseLength !== snapshot.plainText.length) {
    return {
      status: "stale",
      message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalLengthStaleMessage,
      applyOperations: [],
    };
  }

  const currentHash = await createEditorTextSha256(snapshot.plainText);
  if (currentHash !== proposal.baseHash) {
    return {
      status: "stale",
      message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalHashStaleMessage,
      applyOperations: [],
    };
  }

  const applyOperations: EditorDiffApplyOperation[] = [];
  const occupiedRanges: Array<{ start: number; end: number }> = [];

  for (const operation of proposal.operations) {
    if (operation.type !== "replace") {
      return {
        status: "invalid",
        message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalUnsupportedOperationMessage,
        applyOperations: [],
      };
    }

    const { start, end } = operation.range;
    if (!isValidRange(start, end, snapshot.plainText.length)) {
      return {
        status: "invalid",
        message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalInvalidRangeMessage,
        applyOperations: [],
      };
    }

    if (snapshot.plainText.slice(start, end) !== operation.oldText) {
      return {
        status: "stale",
        message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalOldTextMismatchMessage,
        applyOperations: [],
      };
    }

    if (occupiedRanges.some((range) => start < range.end && end > range.start)) {
      return {
        status: "invalid",
        message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalOverlapMessage,
        applyOperations: [],
      };
    }

    occupiedRanges.push({ start, end });
    applyOperations.push({
      range: { from: start, to: end },
      content: operation.newText,
    });
  }

  if (!applyOperations.length) {
    return {
      status: "invalid",
      message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalEmptyMessage,
      applyOperations: [],
    };
  }

  return {
    status: "valid",
    message: EDITOR_AI_CHAT_PANEL_TEXT.diffProposalValidMessage,
    applyOperations: sortOperationsForApply(proposal.operations).map((operation) => ({
      range: { from: operation.range.start, to: operation.range.end },
      content: operation.newText,
    })),
  };
}