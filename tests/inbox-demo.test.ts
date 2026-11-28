import { describe, expect, it } from "vitest";
import { DEMO_CONVERSATIONS, lastMessage, unheardReplies } from "@/lib/reminders/inbox-demo";

describe("demo message inbox", () => {
  it("has both sent messages and client replies", () => {
    const all = DEMO_CONVERSATIONS.flatMap((c) => c.messages);
    expect(all.some((m) => m.direction === "sent")).toBe(true);
    expect(all.some((m) => m.direction === "received")).toBe(true);
  });

  it("keeps every thread in time order, with text and a translation", () => {
    for (const conversation of DEMO_CONVERSATIONS) {
      const times = conversation.messages.map((m) => Date.parse(m.at));
      expect(times).toEqual([...times].sort((a, b) => a - b));
      for (const message of conversation.messages) {
        expect(message.text.length).toBeGreaterThan(10);
        expect(message.translation.length).toBeGreaterThan(10);
        expect(message.kind === null).toBe(message.direction === "received");
      }
    }
  });

  it("counts unheard replies and finds the newest message", () => {
    const anna = DEMO_CONVERSATIONS[0];
    expect(unheardReplies(anna)).toBe(1);
    expect(lastMessage(anna).id).toBe("a4");
  });
});
