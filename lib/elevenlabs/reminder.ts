// Builds the words of a voice message to a client, in the client's language.
// Three kinds of message: a payment reminder, a corrected invoice, and a payment claim.
// Every sentence exists in each language, so the "translation" is exact and needs no extra service.
// No API calls here, so it is easy to test.

export const LANGUAGES = ["en", "es", "fr", "de", "it", "pt"] as const;
export type Language = (typeof LANGUAGES)[number];

/** Each kind of message and the reasons the freelancer can pick for it. */
export const MESSAGE_KINDS = {
  reminder: ["due_soon", "overdue"],
  correction: ["amount", "details", "description"],
  claim: ["not_received", "partial", "duplicate"],
} as const;

export type MessageKind = keyof typeof MESSAGE_KINDS;
export type Reason = (typeof MESSAGE_KINDS)[MessageKind][number];
export const KIND_KEYS = Object.keys(MESSAGE_KINDS) as [MessageKind, ...MessageKind[]];
export const ALL_REASONS = Object.values(MESSAGE_KINDS).flat() as [Reason, ...Reason[]];

export function isReasonOf(kind: MessageKind, reason: string): reason is Reason {
  return (MESSAGE_KINDS[kind] as readonly string[]).includes(reason);
}

export type MessageInput = {
  clientName: string;
  freelancerName: string;
  invoiceNumber: string;
  amountEurCents: number;
  /** "YYYY-MM-DD" */
  dueDate: string;
  language: string;
  kind?: MessageKind;
  reason?: Reason;
};

/** Kept for older callers: a reminder for an overdue invoice. */
export type ReminderInput = Omit<MessageInput, "kind" | "reason">;

type Parts = { client: string; me: string; number: string; amount: string; due: string };
type Phrases = {
  hello: (p: Parts) => string;
  thanks: string;
  reminder: Record<"due_soon" | "overdue", (p: Parts) => string>;
  correction: { intro: (p: Parts) => string; why: Record<"amount" | "details" | "description", string>; outro: (p: Parts) => string };
  claim: { intro: (p: Parts) => string; why: Record<"not_received" | "partial" | "duplicate", string> };
};

const PHRASES: Record<Language, Phrases> = {
  en: {
    hello: (p) => `Hi ${p.client}, this is ${p.me}.`,
    thanks: "Thank you!",
    reminder: {
      due_soon: (p) => `A friendly heads-up that invoice ${p.number} for ${p.amount} is due on ${p.due}. You can pay in seconds with the payment link I sent you.`,
      overdue: (p) => `A friendly reminder that invoice ${p.number} for ${p.amount} was due on ${p.due}. You can pay in seconds with the payment link I sent you.`,
    },
    correction: {
      intro: (p) => `I have corrected invoice ${p.number}`,
      why: { amount: "because the amount was wrong.", details: "because your company details were wrong.", description: "because the description of the work was wrong." },
      outro: (p) => `The correct amount is ${p.amount}, due on ${p.due}. The payment link already shows the new version.`,
    },
    claim: {
      intro: (p) => `I'm calling about invoice ${p.number} for ${p.amount}.`,
      why: {
        not_received: "I haven't received the payment yet. If you already paid, please send me the transaction link so I can check it.",
        partial: "The payment I received is less than the invoice amount. Please pay the remaining balance with the same payment link.",
        duplicate: "It looks like it was paid twice. I will refund the extra payment, so please confirm which wallet I should send it to.",
      },
    },
  },
  es: {
    hello: (p) => `Hola ${p.client}, soy ${p.me}.`,
    thanks: "¡Gracias!",
    reminder: {
      due_soon: (p) => `Te aviso de que la factura ${p.number} de ${p.amount} vence el ${p.due}. Puedes pagarla en segundos con el enlace de pago que te envié.`,
      overdue: (p) => `Te recuerdo que la factura ${p.number} de ${p.amount} vencía el ${p.due}. Puedes pagarla en segundos con el enlace de pago que te envié.`,
    },
    correction: {
      intro: (p) => `He corregido la factura ${p.number}`,
      why: { amount: "porque el importe era incorrecto.", details: "porque los datos de tu empresa eran incorrectos.", description: "porque la descripción del trabajo era incorrecta." },
      outro: (p) => `El importe correcto es ${p.amount}, con vencimiento el ${p.due}. El enlace de pago ya muestra la nueva versión.`,
    },
    claim: {
      intro: (p) => `Te escribo por la factura ${p.number} de ${p.amount}.`,
      why: {
        not_received: "Todavía no he recibido el pago. Si ya lo hiciste, envíame el enlace de la transacción para que pueda revisarlo.",
        partial: "El pago que recibí es menor que el importe de la factura. Por favor, paga el resto con el mismo enlace de pago.",
        duplicate: "Parece que se pagó dos veces. Te devolveré el pago extra, así que confírmame a qué wallet debo enviarlo.",
      },
    },
  },
  fr: {
    hello: (p) => `Bonjour ${p.client}, c'est ${p.me}.`,
    thanks: "Merci !",
    reminder: {
      due_soon: (p) => `Pour information, la facture ${p.number} de ${p.amount} arrive à échéance le ${p.due}. Vous pouvez la régler en quelques secondes avec le lien de paiement que je vous ai envoyé.`,
      overdue: (p) => `Petit rappel : la facture ${p.number} de ${p.amount} était due le ${p.due}. Vous pouvez la régler en quelques secondes avec le lien de paiement que je vous ai envoyé.`,
    },
    correction: {
      intro: (p) => `J'ai corrigé la facture ${p.number}`,
      why: { amount: "car le montant était erroné.", details: "car les coordonnées de votre entreprise étaient erronées.", description: "car la description du travail était erronée." },
      outro: (p) => `Le bon montant est de ${p.amount}, à régler le ${p.due}. Le lien de paiement affiche déjà la nouvelle version.`,
    },
    claim: {
      intro: (p) => `Je vous contacte au sujet de la facture ${p.number} de ${p.amount}.`,
      why: {
        not_received: "Je n'ai pas encore reçu le paiement. Si vous avez déjà payé, envoyez-moi le lien de la transaction pour que je puisse vérifier.",
        partial: "Le paiement reçu est inférieur au montant de la facture. Merci de régler le solde avec le même lien de paiement.",
        duplicate: "Il semble que la facture ait été payée deux fois. Je vais rembourser le paiement en trop, merci de me confirmer le wallet à utiliser.",
      },
    },
  },
  de: {
    hello: (p) => `Hallo ${p.client}, hier ist ${p.me}.`,
    thanks: "Vielen Dank!",
    reminder: {
      due_soon: (p) => `Ein kurzer Hinweis: Die Rechnung ${p.number} über ${p.amount} ist am ${p.due} fällig. Sie können sie mit dem Zahlungslink, den ich Ihnen geschickt habe, in Sekunden bezahlen.`,
      overdue: (p) => `Eine kurze Erinnerung: Die Rechnung ${p.number} über ${p.amount} war am ${p.due} fällig. Sie können sie mit dem Zahlungslink, den ich Ihnen geschickt habe, in Sekunden bezahlen.`,
    },
    correction: {
      intro: (p) => `Ich habe die Rechnung ${p.number} korrigiert,`,
      why: { amount: "weil der Betrag falsch war.", details: "weil Ihre Firmendaten falsch waren.", description: "weil die Leistungsbeschreibung falsch war." },
      outro: (p) => `Der richtige Betrag ist ${p.amount}, fällig am ${p.due}. Der Zahlungslink zeigt bereits die neue Version.`,
    },
    claim: {
      intro: (p) => `Ich melde mich wegen der Rechnung ${p.number} über ${p.amount}.`,
      why: {
        not_received: "Ich habe die Zahlung noch nicht erhalten. Falls Sie schon bezahlt haben, schicken Sie mir bitte den Link zur Transaktion, damit ich es prüfen kann.",
        partial: "Die erhaltene Zahlung ist niedriger als der Rechnungsbetrag. Bitte zahlen Sie den Restbetrag über denselben Zahlungslink.",
        duplicate: "Es sieht so aus, als wäre die Rechnung zweimal bezahlt worden. Ich erstatte die zusätzliche Zahlung, bitte bestätigen Sie mir das Wallet dafür.",
      },
    },
  },
  it: {
    hello: (p) => `Ciao ${p.client}, sono ${p.me}.`,
    thanks: "Grazie!",
    reminder: {
      due_soon: (p) => `Ti avviso che la fattura ${p.number} di ${p.amount} scade il ${p.due}. Puoi pagarla in pochi secondi con il link di pagamento che ti ho inviato.`,
      overdue: (p) => `Ti ricordo che la fattura ${p.number} di ${p.amount} era in scadenza il ${p.due}. Puoi pagarla in pochi secondi con il link di pagamento che ti ho inviato.`,
    },
    correction: {
      intro: (p) => `Ho corretto la fattura ${p.number}`,
      why: { amount: "perché l'importo era sbagliato.", details: "perché i dati della tua azienda erano sbagliati.", description: "perché la descrizione del lavoro era sbagliata." },
      outro: (p) => `L'importo corretto è ${p.amount}, con scadenza il ${p.due}. Il link di pagamento mostra già la nuova versione.`,
    },
    claim: {
      intro: (p) => `Ti contatto per la fattura ${p.number} di ${p.amount}.`,
      why: {
        not_received: "Non ho ancora ricevuto il pagamento. Se hai già pagato, mandami il link della transazione così posso controllare.",
        partial: "Il pagamento ricevuto è inferiore all'importo della fattura. Per favore paga il saldo con lo stesso link di pagamento.",
        duplicate: "Sembra che sia stata pagata due volte. Ti rimborserò il pagamento in più, confermami a quale wallet inviarlo.",
      },
    },
  },
  pt: {
    hello: (p) => `Olá ${p.client}, aqui é ${p.me}.`,
    thanks: "Obrigado!",
    reminder: {
      due_soon: (p) => `Um aviso de que a fatura ${p.number} de ${p.amount} vence em ${p.due}. Pode pagá-la em segundos com o link de pagamento que lhe enviei.`,
      overdue: (p) => `Um lembrete de que a fatura ${p.number} de ${p.amount} venceu em ${p.due}. Pode pagá-la em segundos com o link de pagamento que lhe enviei.`,
    },
    correction: {
      intro: (p) => `Corrigi a fatura ${p.number}`,
      why: { amount: "porque o valor estava errado.", details: "porque os dados da sua empresa estavam errados.", description: "porque a descrição do trabalho estava errada." },
      outro: (p) => `O valor correto é ${p.amount}, com vencimento em ${p.due}. O link de pagamento já mostra a nova versão.`,
    },
    claim: {
      intro: (p) => `Entro em contacto sobre a fatura ${p.number} de ${p.amount}.`,
      why: {
        not_received: "Ainda não recebi o pagamento. Se já pagou, envie-me o link da transação para eu poder verificar.",
        partial: "O pagamento que recebi é inferior ao valor da fatura. Por favor, pague o restante com o mesmo link de pagamento.",
        duplicate: "Parece que foi paga duas vezes. Vou devolver o pagamento extra, por isso confirme para que wallet o devo enviar.",
      },
    },
  },
};

/** Unknown languages fall back to English. */
export function toLanguage(code: string): Language {
  const short = code.toLowerCase().slice(0, 2);
  return (LANGUAGES as readonly string[]).includes(short) ? (short as Language) : "en";
}

/** The message in the given language. Use the client's language to send, and yours to check it. */
export function messageText(input: MessageInput): string {
  const language = toLanguage(input.language);
  const kind = input.kind ?? "reminder";
  const reason = input.reason && isReasonOf(kind, input.reason) ? input.reason : MESSAGE_KINDS[kind][MESSAGE_KINDS[kind].length - 1];
  const t = PHRASES[language];
  const p: Parts = {
    client: input.clientName,
    me: input.freelancerName,
    number: input.invoiceNumber,
    amount: new Intl.NumberFormat(language, { style: "currency", currency: "EUR" }).format(input.amountEurCents / 100),
    due: new Intl.DateTimeFormat(language, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${input.dueDate}T00:00:00Z`)),
  };

  let body: string;
  if (kind === "reminder") body = t.reminder[reason as "due_soon" | "overdue"](p);
  else if (kind === "correction") {
    body = `${t.correction.intro(p)} ${t.correction.why[reason as "amount" | "details" | "description"]} ${t.correction.outro(p)}`;
  } else body = `${t.claim.intro(p)} ${t.claim.why[reason as "not_received" | "partial" | "duplicate"]}`;

  return `${t.hello(p)} ${body} ${t.thanks}`;
}

/** A reminder for an overdue invoice. */
export function reminderText(input: ReminderInput): string {
  return messageText({ ...input, kind: "reminder", reason: "overdue" });
}
