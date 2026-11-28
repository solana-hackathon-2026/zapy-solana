// Fallback when there is no ElevenLabs audio (public demo, published site, no key):
// the browser reads the message with its own voice. Free, and nothing leaves the device.

const BROWSER_LANG: Record<string, string> = {
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
  pt: "pt-PT",
};

export function browserLang(language: string): string {
  return BROWSER_LANG[language] ?? "en-US";
}

export function canUseBrowserVoice(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Reads the text aloud; onEnd runs when it finishes or is stopped. */
export function speakWithBrowser(text: string, language: string, speed: number, onEnd: () => void): void {
  if (!canUseBrowserVoice()) return onEnd();
  window.speechSynthesis.cancel();
  const lang = browserLang(language);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = speed;
  // Prefer an installed voice for that language; otherwise the browser picks one.
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
  if (voice) utterance.voice = voice;
  utterance.onend = onEnd;
  utterance.onerror = onEnd;
  window.speechSynthesis.speak(utterance);
}

export function stopBrowserVoice(): void {
  if (canUseBrowserVoice()) window.speechSynthesis.cancel();
}
