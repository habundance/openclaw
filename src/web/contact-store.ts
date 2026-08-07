import type { Contact } from "@whiskeysockets/baileys";
import type { ChannelDirectoryEntry } from "../channels/plugins/types.js";
import { DEFAULT_ACCOUNT_ID } from "../routing/session-key.js";
import { jidToE164 } from "../utils.js";

export type WhatsAppContactStore = {
  upsert(contacts: Contact[]): void;
  update(contacts: Partial<Contact>[]): void;
  search(query: string, limit?: number): ChannelDirectoryEntry[];
  size(): number;
};

const stores = new Map<string, WhatsAppContactStore>();

function resolveAccountKey(accountId?: string | null): string {
  return (accountId ?? "").trim() || DEFAULT_ACCOUNT_ID;
}

function contactDisplayName(c: {
  name?: string;
  notify?: string;
  verifiedName?: string;
}): string | undefined {
  return c.name?.trim() || c.notify?.trim() || c.verifiedName?.trim() || undefined;
}

function contactToEntry(id: string, contact: Contact): ChannelDirectoryEntry {
  const e164 = jidToE164(id);
  return {
    kind: "user",
    id: e164 ?? id,
    name: contactDisplayName(contact),
  };
}

export function createWhatsAppContactStore(): WhatsAppContactStore {
  const contacts = new Map<string, Contact>();

  return {
    upsert(incoming: Contact[]) {
      for (const c of incoming) {
        const id = c.id?.trim();
        if (!id) {
          continue;
        }
        contacts.set(id, { ...contacts.get(id), ...c });
      }
    },

    update(updates: Partial<Contact>[]) {
      for (const u of updates) {
        const id = u.id?.trim();
        if (!id) {
          continue;
        }
        const existing = contacts.get(id);
        if (existing) {
          contacts.set(id, { ...existing, ...u } as Contact);
        }
      }
    },

    search(query: string, limit?: number): ChannelDirectoryEntry[] {
      const q = query.trim().toLowerCase();
      const results: ChannelDirectoryEntry[] = [];
      for (const [id, contact] of contacts) {
        const name = contact.name?.toLowerCase() ?? "";
        const notify = contact.notify?.toLowerCase() ?? "";
        const verified = contact.verifiedName?.toLowerCase() ?? "";
        const e164 = jidToE164(id)?.toLowerCase() ?? "";
        if (
          q &&
          !name.includes(q) &&
          !notify.includes(q) &&
          !verified.includes(q) &&
          !e164.includes(q)
        ) {
          continue;
        }
        results.push(contactToEntry(id, contact));
        if (typeof limit === "number" && limit > 0 && results.length >= limit) {
          break;
        }
      }
      return results;
    },

    size() {
      return contacts.size;
    },
  };
}

export function getWhatsAppContactStore(accountId?: string | null): WhatsAppContactStore | null {
  return stores.get(resolveAccountKey(accountId)) ?? null;
}

export function setWhatsAppContactStore(
  accountId: string | null | undefined,
  store: WhatsAppContactStore | null,
): void {
  const key = resolveAccountKey(accountId);
  if (!store) {
    stores.delete(key);
  } else {
    stores.set(key, store);
  }
}
