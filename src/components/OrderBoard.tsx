"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import DemoTour, { RestartDemoTour } from "@/components/DemoTour";
import LegalLinks from "@/components/LegalLinks";
import { DEMO_TOUR_EVENT, DEMO_TOUR_STEPS, readTourState } from "@/lib/demo-tour";
import { allergenLabels } from "@/lib/allergens";
import { api } from "@/lib/client";
import { formatPrice } from "@/lib/format";
import { optionsLabel, resolveOptions, type ChosenOption } from "@/lib/menu-options";
import type { Category, MenuItem, Order, RestaurantTable } from "@/lib/types";

/** Une ligne par plat et par combinaison d'options : burger saignant ≠ burger à point. */
type CartLine = { itemId: string; optionIds: string[]; quantity: number };
type Cart = Record<string, CartLine>;

function cartKey(itemId: string, optionIds: string[]): string {
  return [itemId, ...[...optionIds].sort()].join("|");
}

export type PublicMenu = {
  categories: Category[];
  items: MenuItem[];
  tables: RestaurantTable[];
};

export default function OrderBoard({
  restaurantSlug,
  restaurantName,
  tableId,
  menu,
  onlinePayment,
  tipsEnabled = false,
  closedMessage = null,
  demoNotice = null,
}: {
  restaurantSlug: string;
  restaurantName: string;
  tableId: string | null;
  menu: PublicMenu;
  /** Le client paie en ligne avant que la commande parte en cuisine. */
  onlinePayment: boolean;
  /** Pourboire proposé à l'étape de paiement. */
  tipsEnabled?: boolean;
  /** Restaurant fermé (à la main ou hors horaires) : la carte reste consultable. */
  closedMessage?: string | null;
  /** Bandeau de la démonstration. Présent : paiement au comptoir, pas d'email. */
  demoNotice?: string | null;
}) {
  const [cart, setCart] = useState<Cart>({});
  const [note, setNote] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [selectedTable, setSelectedTable] = useState<string | null>(tableId);
  const [cartOpen, setCartOpen] = useState(false);
  const [zoomed, setZoomed] = useState<MenuItem | null>(null);
  const [choosing, setChoosing] = useState<MenuItem | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setCart((current) => {
      const next = { ...current };
      if (quantity <= 0) {
        delete next[key];
      } else if (next[key]) {
        next[key] = { ...next[key], quantity: Math.min(quantity, 30) };
      }
      return next;
    });
  }, []);

  const addToCart = useCallback((itemId: string, optionIds: string[] = []) => {
    setCart((current) => {
      const key = cartKey(itemId, optionIds);
      const quantity = Math.min((current[key]?.quantity ?? 0) + 1, 30);
      return { ...current, [key]: { itemId, optionIds, quantity } };
    });
  }, []);

  /** Un plat à options ouvre le choix ; les autres vont droit au panier. */
  const requestAdd = useCallback(
    (item: MenuItem) => {
      if (item.optionGroups.length > 0) {
        setChoosing(item);
      } else {
        addToCart(item.id);
      }
    },
    [addToCart],
  );

  const itemsById = useMemo(
    () => new Map(menu.items.map((item) => [item.id, item])),
    [menu],
  );

  const lines = useMemo(() => {
    const result: {
      key: string;
      item: MenuItem;
      optionIds: string[];
      options: ChosenOption[];
      unitPrice: number;
      quantity: number;
    }[] = [];
    for (const [key, line] of Object.entries(cart)) {
      const item = itemsById.get(line.itemId);
      if (!item) continue;
      const resolved = resolveOptions(item.optionGroups, line.optionIds);
      if ("error" in resolved) continue;
      result.push({
        key,
        item,
        optionIds: line.optionIds,
        options: resolved.options,
        unitPrice: item.price + resolved.extra,
        quantity: line.quantity,
      });
    }
    return result;
  }, [cart, itemsById]);

  const canOrder = !closedMessage;
  const count = canOrder ? lines.reduce((sum, line) => sum + line.quantity, 0) : 0;
  const total = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const countByItem = (itemId: string) =>
    lines.reduce((sum, line) => (line.item.id === itemId ? sum + line.quantity : sum), 0);

  const knownTable = menu.tables.find((table) => table.id === tableId) ?? null;
  const tableUnknown = Boolean(tableId) && !knownTable;
  const tableLabel = knownTable?.name ?? "À emporter";

  async function submitOrder() {
    setSending(true);
    setSendError(null);
    try {
      const order = await api<Order & { checkoutUrl?: string }>(`/api/r/${restaurantSlug}/orders`, {
        method: "POST",
        body: JSON.stringify({
          tableId: selectedTable,
          note,
          customerEmail: onlinePayment || demoNotice ? "" : customerEmail,
          lines: lines.map((line) => ({
            menuItemId: line.item.id,
            quantity: line.quantity,
            optionIds: line.optionIds,
          })),
        }),
      });
      if (order.checkoutUrl) {
        window.location.assign(order.checkoutUrl);
        return;
      }
      // Rechargement complet : l'adresse du suivi est un lien secret, la
      // mesure d'audience chargée sur le menu ne doit pas la voir.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- rechargement voulu, voir ci-dessus
      window.location.assign(`/r/${restaurantSlug}/commande/${order.id}`);
    } catch (error) {
      setSendError((error as Error).message);
      setSending(false);
    }
  }

  const categories = menu.categories;
  const addAnchorId = demoNotice
    ? (menu.items.find((item) => item.optionGroups.length === 0)?.id ?? null)
    : null;
  const optionsAnchorId = demoNotice
    ? (menu.items.find((item) => item.optionGroups.length > 0)?.id ?? null)
    : null;

  useEffect(() => {
    if (!demoNotice) return;
    function openCartForTour() {
      let storage: Storage | null = null;
      try {
        storage = window.sessionStorage;
      } catch {
        storage = null;
      }
      const tour = readTourState(storage);
      if (!tour.dismissed && DEMO_TOUR_STEPS[tour.step]?.id === "valider") {
        setCartOpen(true);
      }
    }
    openCartForTour();
    window.addEventListener(DEMO_TOUR_EVENT, openCartForTour);
    return () => window.removeEventListener(DEMO_TOUR_EVENT, openCartForTour);
  }, [demoNotice]);

  return (
    <div className={`flex min-h-full flex-col ${count > 0 ? "pb-32" : "pb-10"}`}>
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3 px-5 pt-5">
          <div data-tour={demoNotice ? "menu" : undefined}>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              {demoNotice ? "Démonstration" : "Commande en ligne"}
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight">{restaurantName}</h1>
          </div>
          <span className="flex shrink-0 flex-col items-end gap-2">
            <span className="card-float-sm rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">
              {tableLabel}
            </span>
            {onlinePayment && knownTable && (
              <Link
                href={`/r/${restaurantSlug}/table/${knownTable.id}/addition`}
                className="text-sm font-semibold text-brand underline"
              >
                Addition
              </Link>
            )}
          </span>
        </div>
        <nav className="no-scrollbar mx-auto flex w-full max-w-2xl gap-2 overflow-x-auto px-5 py-4">
          {categories.map((category) => (
            <a
              key={category.id}
              href={`#cat-${category.id}`}
              className="flex min-h-11 shrink-0 items-center rounded-full bg-surface px-4 text-sm font-medium text-foreground/80 transition hover:bg-brand-soft hover:text-brand"
            >
              {category.name}
            </a>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-5">
        {demoNotice && (
          <div className="mt-5 rounded-xl border border-brand/15 bg-brand-soft px-4 py-3 text-sm leading-relaxed text-brand">
            <p>
              {demoNotice}{" "}
              <Link href={`/r/${restaurantSlug}/cuisine`} className="font-semibold underline">
                Voir la cuisine
              </Link>
            </p>
            <RestartDemoTour page="menu" slug={restaurantSlug} />
          </div>
        )}

        {closedMessage && (
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
            {closedMessage} Vous pouvez consulter la carte en attendant.
          </p>
        )}

        {tableUnknown && (
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Cette table n&apos;existe plus. Choisissez votre table dans le panier avant de valider.
          </p>
        )}

        {categories.map((category) => (
          <section key={category.id} id={`cat-${category.id}`} className="scroll-mt-36 pt-8">
            <h2 className="text-lg font-extrabold tracking-tight">{category.name}</h2>
            <ul className="mt-3 space-y-3">
              {menu.items
                .filter((item) => item.categoryId === category.id)
                .map((item) => {
                  const hasOptions = item.optionGroups.length > 0;
                  const quantity = hasOptions
                    ? countByItem(item.id)
                    : (cart[cartKey(item.id, [])]?.quantity ?? 0);
                  return (
                    <li
                      key={item.id}
                      data-tour={item.id === optionsAnchorId ? "options" : undefined}
                      className="card-float-sm flex items-start gap-4 rounded-3xl bg-surface p-4"
                    >
                      {item.photoUrl && (
                        <button
                          type="button"
                          onClick={() => setZoomed(item)}
                          aria-label={`Voir la photo : ${item.name}`}
                          className="shrink-0 overflow-hidden rounded-2xl"
                        >
                          {/* Image déjà compressée par le serveur. */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.photoUrl}
                            alt={item.name}
                            width={88}
                            height={88}
                            loading="lazy"
                            decoding="async"
                            className="h-22 w-22 bg-brand-soft object-cover"
                          />
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{item.name}</p>
                        {item.description && (
                          <p className="mt-1 text-sm text-muted">{item.description}</p>
                        )}
                        <AllergenLine codes={item.allergens} />
                        {/* Prix et bouton sur la même ligne : le texte garde toute la
                            largeur, même à côté d'une photo. */}
                        <div
                          className="mt-2 flex items-center justify-between gap-3"
                          data-tour={item.id === addAnchorId ? "ajouter" : undefined}
                        >
                          <p className="inline-flex rounded-full bg-brand-soft px-2.5 py-1 text-sm font-semibold text-brand">
                            {formatPrice(item.price)}
                          </p>
                          {!canOrder ? null : quantity === 0 || hasOptions ? (
                            <button
                              type="button"
                              onClick={() => requestAdd(item)}
                              className="card-float-sm min-h-11 shrink-0 rounded-full bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-strong"
                            >
                              {hasOptions && quantity > 0 ? `Ajouter · ${quantity}` : "Ajouter"}
                            </button>
                          ) : (
                            <QuantityStepper
                              quantity={quantity}
                              onChange={(next) => setQuantity(cartKey(item.id, []), next)}
                            />
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}

        {categories.length === 0 && (
          <p className="py-16 text-center text-muted">Le menu est en cours de préparation.</p>
        )}

        <footer className="mt-12 flex flex-col items-center gap-4">
          {categories.length > 0 && (
            <p className="max-w-md text-center text-xs text-muted">
              Les allergènes sont indiqués par le restaurant. En cas d&apos;allergie ou de doute,
              demandez conseil au personnel avant de commander.
            </p>
          )}
          <LegalLinks showCopyright={false} />
        </footer>
      </main>

      {count > 0 && (
        <div className="safe-bottom print-hidden fixed inset-x-0 bottom-0 z-30 animate-slide-up bg-gradient-to-t from-background via-background/95 px-5 pt-6 backdrop-blur">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="card-float mx-auto flex min-h-14 w-full max-w-2xl items-center justify-between rounded-full bg-brand px-6 text-white transition hover:bg-brand-strong"
          >
            <span className="font-medium">
              Voir ma commande ·{" "}
              <span key={count} className="inline-block animate-pop">
                {count}
              </span>{" "}
              article{count > 1 ? "s" : ""}
            </span>
            <span key={total} className="inline-block animate-pop font-semibold">
              {formatPrice(total)}
            </span>
          </button>
        </div>
      )}

      {zoomed?.photoUrl && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <button
            type="button"
            aria-label="Fermer la photo"
            onClick={() => setZoomed(null)}
            className="absolute inset-0 animate-fade-in bg-black/60"
          />
          <div className="relative w-full max-w-lg animate-slide-up overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomed.photoUrl}
              alt={zoomed.name}
              className="aspect-square w-full bg-brand-soft object-cover"
            />
            <div className="safe-bottom px-5 pt-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-lg font-extrabold tracking-tight">{zoomed.name}</p>
                <span className="shrink-0 font-semibold text-brand">
                  {formatPrice(zoomed.price)}
                </span>
              </div>
              {zoomed.description && (
                <p className="mt-1 text-sm text-muted">{zoomed.description}</p>
              )}
              <AllergenLine codes={zoomed.allergens} />
              <div className="mt-4 flex gap-2">
                {canOrder && (
                  <button
                    type="button"
                    onClick={() => {
                      requestAdd(zoomed);
                      setZoomed(null);
                    }}
                    className="card-float-sm min-h-12 flex-1 rounded-full bg-brand px-5 font-semibold text-white transition hover:bg-brand-strong"
                  >
                    Ajouter
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setZoomed(null)}
                  className="min-h-12 rounded-full bg-brand-soft px-5 font-medium text-brand"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {choosing && (
        <OptionsSheet
          item={choosing}
          onClose={() => setChoosing(null)}
          onAdd={(optionIds) => {
            addToCart(choosing.id, optionIds);
            setChoosing(null);
          }}
        />
      )}

      {demoNotice && <DemoTour page="menu" slug={restaurantSlug} />}

      {cartOpen && canOrder && (
        <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center">
          <button
            type="button"
            aria-label="Fermer la commande"
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 animate-fade-in bg-black/40"
          />
          <div className="relative flex max-h-[92dvh] w-full max-w-lg animate-slide-up flex-col rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="text-lg font-extrabold tracking-tight">Votre commande</h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="min-h-11 rounded-full bg-brand-soft px-4 text-sm font-medium text-brand"
              >
                Fermer
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
            <ul className="space-y-3">
              {lines.map((line) => (
                <li key={line.key} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{line.item.name}</p>
                    {line.options.length > 0 && (
                      <p className="text-sm text-foreground/70">{optionsLabel(line.options)}</p>
                    )}
                    <p className="text-sm text-muted">
                      {formatPrice(line.unitPrice * line.quantity)}
                    </p>
                  </div>
                  <QuantityStepper
                    quantity={line.quantity}
                    onChange={(next) => setQuantity(line.key, next)}
                  />
                </li>
              ))}
            </ul>

            <div className="mt-5 flex items-center justify-between rounded-2xl bg-brand-soft px-4 py-3.5 text-lg font-extrabold text-brand">
              <span>Total</span>
              <span key={total} className="inline-block animate-pop">
                {formatPrice(total)}
              </span>
            </div>

            {(!knownTable || tableUnknown) && (
              <label className="mt-4 block text-sm">
                <span className="font-medium text-muted">Votre table</span>
                <select
                  value={selectedTable ?? ""}
                  onChange={(event) => setSelectedTable(event.target.value || null)}
                  className="mt-1.5 w-full rounded-2xl bg-brand-soft px-3.5 py-2.5"
                >
                  <option value="">À emporter / au comptoir</option>
                  {menu.tables.map((table) => (
                    <option key={table.id} value={table.id}>
                      {table.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {/* En paiement en ligne, Stripe demande l'email et le reçu part à cette adresse. */}
            {!onlinePayment && !demoNotice && (
              <label className="mt-4 block text-sm">
                <span className="font-medium text-muted">
                  Votre email <span className="font-normal">(facultatif, pour recevoir le reçu)</span>
                </span>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(event) => setCustomerEmail(event.target.value)}
                  maxLength={120}
                  className="mt-1.5 w-full rounded-2xl bg-brand-soft px-3.5 py-2.5"
                  placeholder="vous@email.fr"
                />
              </label>
            )}

            <label className="mt-4 block text-sm">
              <span className="font-medium text-muted">
                Précisions pour la cuisine (allergies, cuisson…)
              </span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                maxLength={300}
                className="mt-1.5 w-full rounded-2xl bg-brand-soft px-3.5 py-2.5"
                placeholder="Sans oignons, steak à point…"
              />
            </label>

            </div>

            <div className="safe-bottom px-5 pt-4">
              {sendError && <p className="mb-3 text-sm text-red-600">{sendError}</p>}
              <button
                type="button"
                data-tour={demoNotice ? "valider" : undefined}
                onClick={submitOrder}
                disabled={sending || lines.length === 0}
                className="card-float min-h-14 w-full rounded-full bg-brand px-5 font-semibold text-white transition hover:bg-brand-strong disabled:opacity-50"
              >
                {sending
                  ? "Envoi en cours…"
                  : onlinePayment
                    ? `Continuer · ${formatPrice(total)}`
                    : `Envoyer la commande · ${formatPrice(total)}`}
              </button>
              {onlinePayment && (
                <p className="mt-2 text-center text-xs text-muted">
                  {tipsEnabled
                    ? "Pourboire et partage de l'addition à l'étape suivante · Stripe"
                    : "Paiement et partage de l'addition à l'étape suivante · Stripe"}
                </p>
              )}
              {demoNotice && (
                <p className="mt-2 text-center text-xs text-muted">
                  Paiement au comptoir · aucun débit
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Choix des options d'un plat (cuisson, sauce, suppléments) avant l'ajout au panier. */
function OptionsSheet({
  item,
  onAdd,
  onClose,
}: {
  item: MenuItem;
  onAdd: (optionIds: string[]) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [tried, setTried] = useState(false);

  const resolved = resolveOptions(item.optionGroups, selected);
  const price = item.price + ("error" in resolved ? 0 : resolved.extra);

  function toggle(groupId: string, choiceId: string) {
    const group = item.optionGroups.find((candidate) => candidate.id === groupId);
    if (!group) return;
    setSelected((current) => {
      if (group.multiple) {
        return current.includes(choiceId)
          ? current.filter((id) => id !== choiceId)
          : [...current, choiceId];
      }
      // Choix unique : remplace le choix précédent du groupe ; retouché, il s'efface
      // (sauf si le groupe est obligatoire).
      const others = current.filter((id) => !group.choices.some((choice) => choice.id === id));
      if (current.includes(choiceId)) {
        return group.required ? current : others;
      }
      return [...others, choiceId];
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Fermer"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in bg-black/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        className="relative flex max-h-[92dvh] w-full max-w-lg animate-slide-up flex-col rounded-t-3xl bg-surface shadow-2xl sm:rounded-3xl"
      >
        <div className="px-5 pt-5">
          <p className="text-lg font-extrabold tracking-tight">{item.name}</p>
          {item.description && <p className="mt-1 text-sm text-muted">{item.description}</p>}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {item.optionGroups.map((group) => {
            const missing =
              tried && group.required && !group.choices.some((choice) => selected.includes(choice.id));
            return (
              <fieldset key={group.id} className="mt-4 first:mt-1">
                <legend className="flex w-full items-baseline justify-between gap-3">
                  <span className="font-bold">{group.name}</span>
                  <span
                    className={`shrink-0 text-xs font-semibold ${missing ? "text-red-600" : "text-muted"}`}
                  >
                    {group.required ? "Obligatoire" : "Facultatif"}
                    {group.multiple ? " · plusieurs choix" : ""}
                  </span>
                </legend>
                <ul className="mt-2 space-y-1.5">
                  {group.choices.map((choice) => {
                    const active = selected.includes(choice.id);
                    return (
                      <li key={choice.id}>
                        <button
                          type="button"
                          role={group.multiple ? "checkbox" : "radio"}
                          aria-checked={active}
                          onClick={() => toggle(group.id, choice.id)}
                          className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 text-left transition ${
                            active ? "bg-brand text-white" : "bg-brand-soft text-foreground"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 text-xs ${
                                group.multiple ? "rounded-md" : "rounded-full"
                              } ${active ? "border-white bg-white text-brand" : "border-brand/40"}`}
                            >
                              {active ? "✓" : ""}
                            </span>
                            <span className="font-medium">{choice.name}</span>
                          </span>
                          {choice.price > 0 && (
                            <span className={`shrink-0 text-sm ${active ? "text-white" : "text-muted"}`}>
                              + {formatPrice(choice.price)}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            );
          })}
        </div>

        <div className="safe-bottom px-5 pt-3">
          {tried && "error" in resolved && (
            <p className="mb-2 text-sm text-red-600">{resolved.error}</p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if ("error" in resolved) {
                  setTried(true);
                  return;
                }
                onAdd(selected);
              }}
              className="card-float-sm min-h-12 flex-1 rounded-full bg-brand px-5 font-semibold text-white transition hover:bg-brand-strong"
            >
              Ajouter · {formatPrice(price)}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 rounded-full bg-brand-soft px-5 font-medium text-brand"
            >
              Annuler
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AllergenLine({ codes }: { codes: readonly string[] }) {
  if (codes.length === 0) {
    return null;
  }
  return (
    <p className="mt-1.5 text-xs font-medium text-amber-800">
      Allergènes : {allergenLabels(codes).join(", ")}
    </p>
  );
}

function QuantityStepper({
  quantity,
  onChange,
}: {
  quantity: number;
  onChange: (quantity: number) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1 rounded-full bg-brand-soft p-1">
      <button
        type="button"
        aria-label="Retirer un article"
        onClick={() => onChange(quantity - 1)}
        className="h-10 w-10 rounded-full text-xl leading-none text-brand active:bg-white"
      >
        −
      </button>
      <span key={quantity} className="w-5 animate-pop text-center font-bold text-brand">
        {quantity}
      </span>
      <button
        type="button"
        aria-label="Ajouter un article"
        onClick={() => onChange(quantity + 1)}
        className="h-10 w-10 rounded-full text-xl leading-none text-brand active:bg-white"
      >
        +
      </button>
    </div>
  );
}
