import { describe, expect, it, afterEach } from "vitest";
import {
  createWhatsAppContactStore,
  getWhatsAppContactStore,
  setWhatsAppContactStore,
} from "./contact-store.js";

describe("WhatsAppContactStore", () => {
  afterEach(() => {
    setWhatsAppContactStore("test", null);
  });

  it("upserts contacts and returns them via search", () => {
    const store = createWhatsAppContactStore();
    store.upsert([
      { id: "85212345678@s.whatsapp.net", name: "Tantra Hong Kong" },
      { id: "85298765432@s.whatsapp.net", notify: "tantra hk studio" },
      { id: "4412345678@s.whatsapp.net", name: "Alice" },
    ]);
    expect(store.size()).toBe(3);

    const results = store.search("tantra");
    expect(results).toHaveLength(2);
    expect(results.every((r) => r.kind === "user")).toBe(true);
  });

  it("search is case-insensitive", () => {
    const store = createWhatsAppContactStore();
    store.upsert([{ id: "1234@s.whatsapp.net", name: "TANTRA HK" }]);
    expect(store.search("tantra")).toHaveLength(1);
    expect(store.search("TANTRA")).toHaveLength(1);
    expect(store.search("Tantra")).toHaveLength(1);
  });

  it("search with empty query returns all contacts", () => {
    const store = createWhatsAppContactStore();
    store.upsert([
      { id: "1@s.whatsapp.net", name: "Alice" },
      { id: "2@s.whatsapp.net", name: "Bob" },
    ]);
    expect(store.search("")).toHaveLength(2);
  });

  it("respects limit parameter", () => {
    const store = createWhatsAppContactStore();
    store.upsert([
      { id: "1@s.whatsapp.net", name: "Tantra A" },
      { id: "2@s.whatsapp.net", name: "Tantra B" },
      { id: "3@s.whatsapp.net", name: "Tantra C" },
    ]);
    expect(store.search("tantra", 2)).toHaveLength(2);
  });

  it("updates merge into existing contacts", () => {
    const store = createWhatsAppContactStore();
    store.upsert([{ id: "1@s.whatsapp.net", name: "Old Name" }]);
    store.update([{ id: "1@s.whatsapp.net", name: "Tantra HK" }]);

    expect(store.search("Tantra")).toHaveLength(1);
    expect(store.search("Old Name")).toHaveLength(0);
  });

  it("update ignores contacts not in store", () => {
    const store = createWhatsAppContactStore();
    store.update([{ id: "unknown@s.whatsapp.net", name: "Ghost" }]);
    expect(store.size()).toBe(0);
  });

  it("searches verifiedName field", () => {
    const store = createWhatsAppContactStore();
    store.upsert([{ id: "1@s.whatsapp.net", verifiedName: "Tantra Wellness" }]);
    expect(store.search("tantra")).toHaveLength(1);
    expect(store.search("tantra")[0].name).toBe("Tantra Wellness");
  });

  it("converts JID to E.164 in entry id", () => {
    const store = createWhatsAppContactStore();
    store.upsert([{ id: "85212345678@s.whatsapp.net", name: "Test" }]);
    const results = store.search("Test");
    expect(results[0].id).toBe("+85212345678");
  });

  describe("global store registry", () => {
    it("set and get by account id", () => {
      const store = createWhatsAppContactStore();
      setWhatsAppContactStore("test", store);
      expect(getWhatsAppContactStore("test")).toBe(store);
    });

    it("returns null for unknown account", () => {
      expect(getWhatsAppContactStore("nonexistent")).toBeNull();
    });

    it("clearing removes the store", () => {
      const store = createWhatsAppContactStore();
      setWhatsAppContactStore("test", store);
      setWhatsAppContactStore("test", null);
      expect(getWhatsAppContactStore("test")).toBeNull();
    });
  });
});
