// Checks account isolation (RLS and grants) against the Supabase project in .env.local.
// It creates two temporary accounts, tries to cross between them and deletes what it created.
// Run with: npm run check:rls
import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { createClient } from "@supabase/supabase-js";

const DENIED = "42501"; // missing grant, or row rejected by an RLS policy
const FOREIGN_KEY = "23503";
const TABLES = ["freelancers", "clients", "invoices", "payment_requests", "payments"];

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** True for a new secret key or a legacy service_role token. Never prints the key. */
function isSecretKey(key) {
  if (key.startsWith("sb_secret_")) return true;
  const payload = key.split(".")[1];
  if (!payload) return false;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()).role === "service_role";
  } catch {
    return false;
  }
}

if (!url || !publicKey || !secretKey) {
  console.error("Set the three Supabase variables in .env.local first.");
  process.exit(1);
}
if (isSecretKey(publicKey)) {
  console.error(
    "NEXT_PUBLIC_SUPABASE_ANON_KEY holds a SECRET key. Replace it with the publishable key " +
      "and rotate the secret key if the app was ever built or deployed with it.",
  );
  process.exit(1);
}
if (!isSecretKey(secretKey)) {
  console.error("SUPABASE_SERVICE_ROLE_KEY is not a secret key.");
  process.exit(1);
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secretKey, options);
const anon = createClient(url, publicKey, options);

let passed = 0;
let failed = 0;

function check(name, ok, detail) {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  (${detail})`}`);
}

const describe = ({ data, error }) =>
  error ? `error ${error.code}: ${error.message}` : `${data?.length ?? 0} row(s) returned`;

/** The query must be rejected with this exact database error. */
async function expectError(name, query, code = DENIED) {
  const result = await query;
  check(name, result.error?.code === code, describe(result));
}

/** The query must succeed and touch exactly this many rows. */
async function expectRows(name, query, count) {
  const result = await query;
  check(name, !result.error && result.data.length === count, describe(result));
}

/** For setup steps: stop the run if they fail. */
async function must(step, query) {
  const { data, error } = await query;
  if (error) throw new Error(`${step}: ${error.code ?? ""} ${error.message}`);
  return data;
}

const run = randomUUID().slice(0, 8);
const userIds = [];

/** Same flow proposed for phone login: the server creates the user and redeems a one-time link. */
async function createAccount(label) {
  const email = `rls-check-${run}-${label}@phone.zapy.invalid`;
  const { user } = await must(
    "create user",
    admin.auth.admin.createUser({ email, email_confirm: true }),
  );
  userIds.push(user.id);

  const link = await must(
    "generate link",
    admin.auth.admin.generateLink({ type: "magiclink", email }),
  );
  const db = createClient(url, publicKey, options);
  await must(
    "sign in",
    db.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "email" }),
  );

  const id = user.id;
  const rows = {
    freelancers: {
      id,
      phone: `+000-${run}-${label}`,
      display_name: `Test ${label}`,
      payout_wallet: `payout-${run}-${label}`,
      tax_wallet: `tax-${run}-${label}`,
    },
    clients: { id: randomUUID(), freelancer_id: id, name: "Test client", country: "ES" },
  };
  rows.invoices = {
    id: randomUUID(),
    freelancer_id: id,
    client_id: rows.clients.id,
    number: "TEST-1",
    description: "Test invoice",
    amount_eur_cents: 100,
  };
  rows.payment_requests = {
    id: randomUUID(),
    invoice_id: rows.invoices.id,
    freelancer_id: id,
    reference: `reference-${run}-${label}`,
    rate_e8: 100000000,
    rate_source: "test",
    amount_eur_cents: 100,
    total_units: 100,
    main_units: 80,
    tax_units: 20,
    payout_wallet: rows.freelancers.payout_wallet,
    tax_wallet: rows.freelancers.tax_wallet,
    expires_at: new Date(Date.now() + 60_000).toISOString(),
  };
  rows.payments = {
    id: randomUUID(),
    payment_request_id: rows.payment_requests.id,
    invoice_id: rows.invoices.id,
    freelancer_id: id,
    signature: `signature-${run}-${label}`,
    status: "confirmed",
    main_units: 80,
    tax_units: 20,
    amount_eur_cents: 100,
    rate_e8: 100000000,
    paid_at: new Date().toISOString(),
  };

  for (const table of TABLES) {
    await must(`seed ${table}`, admin.from(table).insert(rows[table]));
  }
  // A second client without invoices, so that deleting it is only stopped by RLS.
  const spareClient = { id: randomUUID(), freelancer_id: id, name: "Spare", country: "ES" };
  await must("seed spare client", admin.from("clients").insert(spareClient));

  return { id, db, rows, spareClient };
}

const ownerColumn = (table) => (table === "freelancers" ? "id" : "freelancer_id");

/** Everything an account owns, read with the service role. */
async function snapshot(account) {
  const result = {};
  for (const table of TABLES) {
    result[table] = await must(
      `snapshot ${table}`,
      admin.from(table).select().eq(ownerColumn(table), account.id).order("id"),
    );
  }
  return result;
}

async function checkProjectSettings() {
  const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: publicKey } });
  if (!response.ok) throw new Error(`auth settings: HTTP ${response.status}`);
  const settings = await response.json();
  check("public sign-up is disabled", settings.disable_signup === true);
  check("email provider is enabled", settings.external?.email === true);
}

async function checkWithoutSession() {
  for (const table of TABLES) {
    await expectError(`no session: cannot read ${table}`, anon.from(table).select());
  }
  await expectError(
    "no session: cannot insert a client",
    anon.from("clients").insert(randomClient(randomUUID())),
  );
}

function randomClient(freelancerId) {
  return { id: randomUUID(), freelancer_id: freelancerId, name: "Intruder", country: "ES" };
}

async function checkOwnerReads(a) {
  for (const table of TABLES) {
    const count = table === "clients" ? 2 : 1;
    await expectRows(`A reads own ${table}`, a.db.from(table).select(), count);
  }
}

async function checkCrossAccount(a, b) {
  for (const table of TABLES) {
    await expectRows(
      `B cannot read A's ${table}`,
      b.db.from(table).select().eq(ownerColumn(table), a.id),
      0,
    );
  }

  const aInvoice = a.rows.invoices;
  const newInvoice = {
    freelancer_id: a.id,
    client_id: a.rows.clients.id,
    number: "INTRUDER-1",
    description: "Intruder",
    amount_eur_cents: 100,
  };

  await expectError(
    "B cannot create a client for A",
    b.db.from("clients").insert(randomClient(a.id)),
  );
  await expectRows(
    "B cannot update A's client",
    b.db.from("clients").update({ name: "Changed" }).eq("id", a.rows.clients.id).select(),
    0,
  );
  await expectRows(
    "B cannot delete A's client",
    b.db.from("clients").delete().eq("id", a.spareClient.id).select(),
    0,
  );
  await expectError(
    "B cannot move an own client into A's account",
    b.db.from("clients").update({ freelancer_id: a.id }).eq("id", b.spareClient.id),
  );
  await expectError("B cannot create an invoice for A", b.db.from("invoices").insert(newInvoice));
  await expectError(
    "B cannot invoice A's client",
    b.db.from("invoices").insert({ ...newInvoice, freelancer_id: b.id }),
    FOREIGN_KEY,
  );
  await expectRows(
    "B cannot update A's profile",
    b.db.from("freelancers").update({ display_name: "Changed" }).eq("id", a.id).select(),
    0,
  );
  await expectError(
    "B cannot update A's invoice",
    b.db.from("invoices").update({ status: "void" }).eq("id", aInvoice.id),
  );

  for (const table of TABLES.filter((name) => name !== "clients")) {
    await expectError(
      `B cannot delete A's ${table}`,
      b.db.from(table).delete().eq("id", a.rows[table].id),
    );
  }
  for (const table of ["freelancers", "payment_requests", "payments"]) {
    await expectError(
      `B cannot insert into ${table} as A`,
      b.db.from(table).insert({ ...a.rows[table], id: randomUUID() }),
    );
  }
  await expectError(
    "B cannot update A's payment request",
    b.db
      .from("payment_requests")
      .update({ payout_wallet: "intruder" })
      .eq("id", a.rows.payment_requests.id),
  );
  await expectError(
    "B cannot update A's payment",
    b.db.from("payments").update({ status: "review" }).eq("id", a.rows.payments.id),
  );
}

/** Wallets, invoice status and payments belong to the server, even for the owner. */
async function checkOwnerLimits(a) {
  const profile = (values) => a.db.from("freelancers").update(values).eq("id", a.id).select();

  await expectRows("A can update own display name", profile({ display_name: "New name" }), 1);
  for (const [column, value] of [
    ["payout_wallet", "other-wallet"],
    ["tax_wallet", "other-wallet"],
    ["wallet_verified_at", new Date().toISOString()],
    ["phone", `+000-${run}-other`],
  ]) {
    await expectError(`A cannot change own ${column}`, profile({ [column]: value }));
  }

  const client = randomClient(a.id);
  await expectRows("A can create a client", a.db.from("clients").insert(client).select(), 1);
  await expectRows(
    "A can update a client",
    a.db.from("clients").update({ name: "Renamed" }).eq("id", client.id).select(),
    1,
  );
  await expectRows(
    "A can delete a client",
    a.db.from("clients").delete().eq("id", client.id).select(),
    1,
  );

  const invoice = {
    freelancer_id: a.id,
    client_id: a.rows.clients.id,
    number: "TEST-2",
    description: "Second invoice",
    amount_eur_cents: 100,
  };
  await expectRows("A can create an invoice", a.db.from("invoices").insert(invoice).select(), 1);
  await expectError(
    "A cannot create an invoice already paid",
    a.db.from("invoices").insert({ ...invoice, number: "TEST-3", status: "paid" }),
  );
  await expectError(
    "A cannot change own invoice status",
    a.db.from("invoices").update({ status: "paid" }).eq("id", a.rows.invoices.id),
  );
  for (const table of ["payment_requests", "payments"]) {
    await expectError(
      `A cannot insert own ${table}`,
      a.db.from(table).insert({ ...a.rows[table], id: randomUUID() }),
    );
  }
}

const loginHash = () => `rls-check-${run}`;

/** Login attempts and their limits belong to the server alone. */
async function checkLoginAttempts(a) {
  const attempt = {
    p_phone_hash: loginHash(),
    p_ip_hash: loginHash(),
    p_phone: `+000-${run}`,
    p_mode: "simulated",
  };

  for (const [who, client] of [
    ["no session", anon],
    ["signed-in user", a.db],
  ]) {
    await expectError(`${who}: cannot read login_attempts`, client.from("login_attempts").select());
    await expectError(
      `${who}: cannot create a login attempt`,
      client.rpc("create_login_attempt", attempt),
    );
    await expectError(
      `${who}: cannot claim a code check`,
      client.rpc("claim_login_check", { p_id: randomUUID(), p_mode: "simulated" }),
    );
  }

  const first = await must("first attempt", admin.rpc("create_login_attempt", attempt));
  check("server can create a login attempt", first.allowed === true);
  const second = await must("second attempt", admin.rpc("create_login_attempt", attempt));
  check(
    "a second code within 60 seconds is refused",
    second.allowed === false && second.retry_after > 0 && second.retry_after <= 60,
  );

  await must(
    "mark attempt as sent",
    admin
      .from("login_attempts")
      .update({ status: "sent", request_id: "rls-check" })
      .eq("id", first.id),
  );
  const states = [];
  for (let i = 0; i < 4; i += 1) {
    const claim = await must(
      "claim check",
      admin.rpc("claim_login_check", { p_id: first.id, p_mode: "simulated" }),
    );
    states.push(claim.state);
  }
  check(
    "a code can be checked three times",
    isDeepStrictEqual(states, ["ok", "ok", "ok", "exhausted"]),
    states.join(", "),
  );
}

/** Wallet challenges and the function that saves a wallet belong to the server alone. */
async function checkWalletLinking(a, b) {
  const challenge = {
    id: randomUUID(),
    freelancer_id: a.id,
    purpose: "payout",
    wallet: `linked-${run}`,
    message: "rls check",
    expires_at: new Date(Date.now() + 60_000).toISOString(),
  };
  await must("seed wallet challenge", admin.from("wallet_challenges").insert(challenge));
  const link = (client, owner) =>
    client.rpc("link_wallet", { p_challenge: challenge.id, p_freelancer: owner });

  for (const [who, client] of [
    ["no session", anon],
    ["signed-in owner", a.db],
  ]) {
    await expectError(`${who}: cannot read wallet_challenges`, client.from("wallet_challenges").select());
    await expectError(
      `${who}: cannot create a wallet challenge`,
      client.from("wallet_challenges").insert({ ...challenge, id: randomUUID() }),
    );
    await expectError(`${who}: cannot link a wallet`, link(client, a.id));
  }

  const answers = [];
  for (const owner of [b.id, a.id, a.id]) {
    answers.push(await must("link wallet", link(admin, owner)));
  }
  check(
    "a challenge works once, for its own account",
    isDeepStrictEqual(answers, ["expired", "linked", "expired"]),
    answers.join(", "),
  );
}

/** Payments are deleted first because they block the removal of their invoice. */
async function cleanUp() {
  await must(
    "clean login_attempts",
    admin.from("login_attempts").delete().eq("phone_hash", loginHash()),
  );
  if (userIds.length === 0) return;
  for (const table of ["payments", "invoices"]) {
    await must(`clean ${table}`, admin.from(table).delete().in("freelancer_id", userIds));
  }
  for (const id of userIds) {
    await must("delete user", admin.auth.admin.deleteUser(id));
  }
  console.log("Test accounts deleted.");
}

try {
  await checkProjectSettings();
  const a = await createAccount("a");
  const b = await createAccount("b");

  await checkOwnerReads(a);
  const before = await snapshot(a);
  await checkWithoutSession();
  await checkCrossAccount(a, b);
  check("A's data is unchanged after the attempts", isDeepStrictEqual(await snapshot(a), before));
  await checkOwnerLimits(a);
  await checkLoginAttempts(a);
  await checkWalletLinking(a, b);
} catch (cause) {
  failed += 1;
  console.error(`Stopped: ${cause.message}`);
} finally {
  try {
    await cleanUp();
  } catch (cause) {
    failed += 1;
    console.error(`Cleanup failed for run ${run}: ${cause.message}`);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
