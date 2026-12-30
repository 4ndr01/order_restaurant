import { randomUUID } from "node:crypto";
import { ticket, simulator, squareSandbox } from "./register.mjs";

const restaurant = "bistrot-demo";
const sample = ticket({
  id: randomUUID(), restaurantId: restaurant, tableId: "t4", tableName: "Terrasse 4",
  status: "recue", paymentStatus: "non_requis", tip: 0, paidAmount: 0,
  lines: [{ name: "Galette complète", quantity: 2, unitPrice: 12.5 }], total: 25
});

if (process.argv[2] === "--square") {
  const pos = squareSandbox({ restaurant, token: process.env.SQUARE_SANDBOX_TOKEN,
    location: process.env.SQUARE_SANDBOX_LOCATION });
  const id = await pos.send(sample);
  console.log("Commande de test créée", id);
  console.log("Contrôle Square en centimes", await pos.verify(id, sample));
} else {
  const pos = simulator(restaurant);
  console.log("A · Commande transmise à la caisse fictive", pos.send(sample));
  pos.open("t7", 3240);
  const bill = pos.read("t7");
  console.log("B · Scan simulé de la table 7, solde en centimes", bill.amount);
  console.log("Reçu fictif, aucun débit", pos.settle(bill, randomUUID()));
}
