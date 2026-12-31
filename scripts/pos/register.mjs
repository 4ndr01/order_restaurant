import { createHash, randomUUID } from "node:crypto";

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function cents(value) {
  const n = Math.round(value * 100);
  check(Number.isFinite(value) && Number.isSafeInteger(n) && n >= 0 &&
    Math.abs(value * 100 - n) < 0.000001, "Montant invalide");
  return n;
}

// Sous-ensemble de Order (src/lib/types.ts). Ne jamais exporter son id brut
// car il donne accès au suivi. Les suppléments sont inclus dans unitPrice.
export function ticket(order) {
  check(order.restaurantId && order.id && order.tableId && order.tableName &&
    order.status === "recue" && order.paymentStatus === "non_requis" &&
    order.tip === 0 && order.paidAmount === 0, "Commande non prise en charge");
  const lines = order.lines.map(({ name, quantity, unitPrice, options = [] }) => {
    check(name && Number.isSafeInteger(quantity) && quantity > 0, "Ligne invalide");
    return { name, quantity, price: cents(unitPrice),
      note: options.map(o => o.group + " : " + o.choice).join(", ") };
  });
  const amount = cents(order.total);
  check(amount > 0 && lines.reduce((s, l) => s + l.price * l.quantity, 0) === amount,
    "Total incohérent");
  const key = createHash("sha256").update(JSON.stringify([order.restaurantId, order.id]))
    .digest("hex").slice(0, 40);
  return { key, restaurant: order.restaurantId, table: order.tableId,
    label: order.tableName, lines, amount };
}

export function simulator(restaurant) {
  const bills = new Map();
  const sent = new Map();
  const payments = new Map();
  function open(table, amount) {
    check(table && Number.isSafeInteger(amount) && amount > 0, "Addition invalide");
    const id = randomUUID();
    bills.set(id, { restaurant, table, id, amount, version: 1, paid: false });
    return id;
  }
  function read(table) {
    const matches = [...bills.values()].filter(b => b.table === table && !b.paid);
    check(matches.length === 1, "Addition absente ou ambiguë");
    return { ...matches[0] };
  }
  return {
    open, read,
    send(t) {
      check(t.restaurant === restaurant, "Autre établissement");
      const prior = sent.get(t.key);
      if (prior) {
        check(prior.body === JSON.stringify(t), "Commande modifiée");
        return prior.id;
      }
      const id = open(t.table, t.amount);
      sent.set(t.key, { id, body: JSON.stringify(t) });
      return id;
    },
    revise(id, amount) {
      const bill = bills.get(id);
      check(bill && !bill.paid && Number.isSafeInteger(amount) && amount > 0, "Modification impossible");
      bill.amount = amount;
      bill.version++;
    },
    settle(snapshot, paymentId) {
      check(paymentId, "Référence de règlement absente");
      const prior = payments.get(paymentId);
      if (prior) {
        check(prior.snapshot === JSON.stringify(snapshot), "Référence déjà utilisée");
        return { ...prior.receipt };
      }
      const current = read(snapshot.table);
      check(["restaurant", "id", "amount", "version"].every(k => snapshot[k] === current[k]),
        "Addition modifiée");
      const receipt = { ...current, paid: true, version: current.version + 1 };
      bills.set(current.id, receipt);
      payments.set(paymentId, { snapshot: JSON.stringify(snapshot), receipt });
      return { ...receipt };
    }
  };
}

// Aucune URL de production configurable. Lecture par ID API uniquement.
export function squareSandbox({ token, location, restaurant }, request = fetch) {
  check(token && location && restaurant, "Configuration Sandbox incomplète");
  async function call(path, body) {
    const response = await request("https://connect.squareupsandbox.com/v2/orders" + path, {
      method: body ? "POST" : "GET",
      redirect: "error", signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json",
        "Square-Version": "2025-10-16" },
      body: body && JSON.stringify(body)
    });
    if (!response.ok) throw new Error("Square Sandbox HTTP " + response.status);
    const { order } = await response.json();
    check(order?.id && order.location_id === location, "Établissement Square incorrect");
    return order;
  }
  return {
    async send(t) {
      check(t.restaurant === restaurant, "Autre établissement");
      const order = await call("", {
        idempotency_key: t.key,
        order: { location_id: location, reference_id: t.key, ticket_name: t.label.slice(0, 30),
          line_items: t.lines.map(l => ({
            name: l.name, quantity: String(l.quantity), note: l.note || undefined,
            base_price_money: { amount: l.price, currency: "EUR" }
          })) }
      });
      return order.id;
    },
    async verify(id, t) {
      check(t.restaurant === restaurant && /^[a-zA-Z0-9_-]+$/.test(id), "Référence invalide");
      const order = await call("/" + id);
      check(order.id === id && order.reference_id === t.key && order.state === "OPEN" &&
        order.total_money?.currency === "EUR" && order.total_money.amount === t.amount,
        "Commande Square différente ou fermée");
      return { id, amount: t.amount, state: order.state };
    }
  };
}
