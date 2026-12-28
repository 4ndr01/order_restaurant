import { DEMO_ORDER_TTL_HOURS } from "./demo";
import { formatTime } from "./service-hours";
import type { NextOpening, ServiceClosure } from "./service-hours";

/** Langues proposées au client sur la carte. Le français est la langue source. */
export const MENU_LOCALES = ["fr", "en", "es", "de"] as const;

export type MenuLocale = (typeof MENU_LOCALES)[number];

/** Langues saisies par le restaurateur. Le français vit dans les colonnes d'origine. */
export const TRANSLATION_LOCALES = ["en", "es", "de"] as const;

export type TranslationLocale = (typeof TRANSLATION_LOCALES)[number];

export const MENU_LANG_COOKIE = "menu_lang";

export const LOCALE_LABELS: Record<MenuLocale, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
  de: "Deutsch",
};

const fr = {
  language: "Langue",
  onlineOrder: "Commande en ligne",
  demonstration: "Démonstration",
  takeaway: "À emporter",
  seeKitchen: "Voir la cuisine",
  tableMissing: "Cette table n'existe plus. Choisissez votre table dans le panier avant de valider.",
  menuPreparing: "Le menu est en cours de préparation.",
  allergenAdvice:
    "Les allergènes sont indiqués par le restaurant. En cas d'allergie ou de doute, demandez conseil au personnel avant de commander.",
  seeOrder: "Voir ma commande",
  article: "article",
  articles: "articles",
  closePhoto: "Fermer la photo",
  closeOrder: "Fermer la commande",
  yourOrder: "Votre commande",
  close: "Fermer",
  total: "Total",
  yourTable: "Votre table",
  takeawayCounter: "À emporter / au comptoir",
  yourEmail: "Votre email",
  emailHint: "(facultatif, pour recevoir le reçu)",
  emailPlaceholder: "vous@email.fr",
  kitchenNote: "Précisions pour la cuisine (allergies, cuisson…)",
  notePlaceholder: "Sans oignons, steak à point…",
  openingPayment: "Ouverture du paiement…",
  sending: "Envoi en cours…",
  pay: "Payer",
  sendOrder: "Envoyer la commande",
  checkPreviousOrder: "Vérifiez d’abord l’envoi précédent pour éviter une commande en double.",
  submissionUnconfirmed: "Envoi non confirmé. Réessayez le même envoi pour retrouver votre commande sans doublon.",
  retryPreviousOrder: "Réessayer l’envoi précédent",
  trackingReconnecting: "Connexion interrompue. Le suivi reprend automatiquement dès que possible.",
  trackingStale: "Connexion interrompue. Dernier état connu ; actualisation automatique en cours.",
  stripeNote: "Paiement sécurisé par Stripe · carte, Apple Pay, Google Pay",
  counterNote: "Paiement au comptoir · aucun débit",
  required: "Obligatoire",
  optional: "Facultatif",
  several: "plusieurs choix",
  add: "Ajouter",
  cancel: "Annuler",
  closeOptions: "Fermer",
  allergens: "Allergènes",
  removeItem: "Retirer un article",
  addItem: "Ajouter un article",
  seePhoto: "Voir la photo : {name}",
  chooseGroup: "Choisissez : {group}.",
  singleChoice: "Un seul choix possible : {group}.",
  optionUnavailable: "Une option choisie n'est plus disponible.",
  closedPaused: "Le restaurant ne prend plus de commande pour le moment.",
  closedOpening: "Le restaurant est fermé. Commandes possibles {when}.",
  closedNoHours: "Le restaurant ne prend pas de commande en ligne pour le moment.",
  closedBrowse: "Vous pouvez consulter la carte en attendant.",
  demoNotice:
    "Démonstration. Aucun plat n'est préparé et aucun paiement n'est débité : le règlement se fait au comptoir. N'écrivez pas d'information personnelle, la cuisine est publique. Les commandes sont effacées au bout de {hours} heures.",
  addCount: "Ajouter · {count}",
  today: "aujourd'hui",
  tomorrow: "demain",
  atTime: "à",
  tourStep: "Étape {current} sur {total}",
  tourPrevious: "Précédent",
  tourNext: "Suivant",
  tourSkip: "Passer",
  tourRestart: "Revoir le tutoriel",
  tourMenuTitle: "Le menu du client",
  tourMenuBody: "Voici le menu que vos clients voient après avoir scanné le QR code.",
  tourAddTitle: "Ajoutez un plat",
  tourAddBody: "Ajoutez un plat. La quantité se règle sur le téléphone, sans application à installer.",
  tourOptionsTitle: "Options et allergènes",
  tourOptionsBody:
    "Options et allergènes : cuisson, sauces, et les 14 allergènes à déclarer. Le prix suit les suppléments.",
  tourValidateTitle: "Validez la commande",
  tourValidateBody: "Validez la commande. Dans cette démo, le règlement se fait au comptoir : rien n'est débité.",
  tourKitchenTitle: "En cuisine",
  tourKitchenBody: "Elle arrive instantanément en cuisine. L'écran se met à jour tout seul, sans compte à ouvrir.",
  tourAccountTitle: "À votre tour",
  tourAccountBody: "Le même parcours pour votre salle. L'essai démarre à l'inscription, sans carte bancaire.",
  tourSignup: "Créer mon restaurant — {days} jours gratuits",
  continuePay: "Continuer",
  billLink: "Addition",
  stripeWithTip: "Pourboire et partage de l'addition à l'étape suivante · Stripe",
  stripeSplit: "Paiement et partage de l'addition à l'étape suivante · Stripe",
  billHeading: "Addition",
  billWithTable: "Addition · {table}",
  billIntro: "Chacun peut payer ses articles, ou une part égale du reste. Le montant se met à jour tout seul.",
  payInRoom: "Le règlement de cette table se fait en salle.",
  backToMenu: "Retour à la carte",
  orderSomethingElse: "Commander autre chose",
  loadingBill: "Chargement de l'addition…",
  tableSettled: "Cette table est réglée",
  orderSettled: "Cette commande est réglée",
  collected: "{amount} encaissés",
  collectedWithTip: "{amount} encaissés, dont {tip} de pourboire",
  paymentConfirming: "Confirmation du paiement… le reste à payer se met à jour dans quelques secondes.",
  remainingToPay: "Reste à payer",
  paymentPendingAmount: "{amount} en cours de paiement",
  howToPay: "Comment payer",
  payAll: "Tout",
  payItems: "Articles",
  payEqual: "Parts égales",
  splitRest: "Diviser le reste en {parts} parts, j'en paie une",
  fewerParts: "Moins de parts",
  moreParts: "Plus de parts",
  tipLabel: "Pourboire",
  noTip: "Sans pourboire",
  customTip: "Montant libre",
  amountEuros: "Montant en euros",
  resumePayment: "Reprendre le paiement",
  nothingLeftToPay: "Plus rien à payer pour l'instant",
  tipBreakdown: "Dont {food} pour l'addition et {tip} de pourboire",
  payWithTable: "Payer avec le reste de la table",
  orderRef: "Commande n° {reference}",
  alreadyPaidOnOrder: "{amount} déjà payés",
  lineRemaining: "Reste {amount}",
  removeNamed: "Retirer un {name}",
  addNamed: "Ajouter un {name}",
  paidWithTip: "Commande n° {reference} · {total} + {tip} de pourboire",
  paidWithoutTip: "Commande n° {reference} · {total}",
  paymentClosed: "Le paiement n'est plus ouvert. Actualisez la page.",
  tipNotEnabled: "Le pourboire n'est pas activé pour ce restaurant.",
  tipRange: "Indiquez un pourboire entre 0 € et 500 €.",
  tipChoiceInvalid: "Le pourboire se choisit à 0 %, 5 %, 10 % ou 15 %, ou en montant libre.",
  partsRange: "Choisissez entre 2 et 20 parts.",
  billAlreadySettled: "Cette addition est déjà réglée.",
  shareMinimum: "Chaque part doit faire au moins 0,50 €. Réduisez le nombre de parts, ou payez le reste.",
  tableBill: "Addition de la table",
  paymentNotDone: "Paiement non effectué",
  paymentConfirmTitle: "Confirmation du paiement…",
  paymentWaiting: "Paiement en attente",
  paymentNotSent: "Cette commande n'a pas été payée, elle n'a donc pas été envoyée en cuisine.",
  paymentSendingSoon: "Encore quelques secondes : votre commande part en cuisine dès que le paiement est confirmé.",
  paymentWillSend: "Votre commande partira en cuisine dès que le paiement sera effectué.",
  restartOrder: "Recommencer ma commande",
  editOrder: "Modifier ma commande",
  paidOnline: "Payé en ligne",
  orderTotalLine: "Commande n° {reference} · {total}",
  reviewPromptTitle: "Vous avez apprécié ?",
  reviewPromptText: "Laissez-nous un avis Google.",
  reviewPromptAction: "Laisser un avis Google",
  sharePaid: "payée",
  sharePending: "en attente",
  shareFailed: "échec",
  splitTitle: "Répartir l'addition",
  splitIntro: "Tout le monde voit ce qu'il doit. Chacun paie sa part, avec son propre pourboire.",
  splitAmounts: "Montants",
  splitPeople: "Personnes",
  splitFewer: "Moins de personnes",
  splitMore: "Plus de personnes",
  splitPerson: "Personne {n}",
  splitRemainder: "Le reste",
  splitRecap: "Chacun doit",
  splitCreate: "Créer les parts",
  splitCreating: "Création…",
  splitRetry: "Réessayer",
  splitCancel: "Annuler le partage",
  splitCancelling: "Annulation…",
  splitPart: "Part {n}/{total}",
  splitInvalid: "Montant invalide.",
  days: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"] as [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ],
};

export type MenuCopy = typeof fr;

const en: MenuCopy = {
  language: "Language",
  onlineOrder: "Order online",
  demonstration: "Demo",
  takeaway: "Takeaway",
  seeKitchen: "See the kitchen",
  tableMissing: "This table no longer exists. Choose your table in the cart before sending the order.",
  menuPreparing: "The menu is being prepared.",
  allergenAdvice:
    "Allergens are declared by the restaurant. If you have an allergy or any doubt, ask the staff before ordering.",
  seeOrder: "View my order",
  article: "item",
  articles: "items",
  closePhoto: "Close photo",
  closeOrder: "Close order",
  yourOrder: "Your order",
  close: "Close",
  total: "Total",
  yourTable: "Your table",
  takeawayCounter: "Takeaway / at the counter",
  yourEmail: "Your email",
  emailHint: "(optional, to receive the receipt)",
  emailPlaceholder: "you@email.com",
  kitchenNote: "Notes for the kitchen (allergies, cooking…)",
  notePlaceholder: "No onions, steak medium…",
  openingPayment: "Opening payment…",
  sending: "Sending…",
  pay: "Pay",
  sendOrder: "Send order",
  checkPreviousOrder: "Check the previous submission first to avoid a duplicate order.",
  submissionUnconfirmed: "Submission not confirmed. Retry the same submission to recover your order without duplicating it.",
  retryPreviousOrder: "Retry previous submission",
  trackingReconnecting: "Connection interrupted. Tracking will resume automatically as soon as possible.",
  trackingStale: "Connection interrupted. Last known status; automatic refresh in progress.",
  stripeNote: "Secure payment by Stripe · card, Apple Pay, Google Pay",
  counterNote: "Pay at the counter · nothing is charged",
  required: "Required",
  optional: "Optional",
  several: "several choices",
  add: "Add",
  cancel: "Cancel",
  closeOptions: "Close",
  allergens: "Allergens",
  removeItem: "Remove an item",
  addItem: "Add an item",
  seePhoto: "See the photo: {name}",
  chooseGroup: "Choose: {group}.",
  singleChoice: "Only one choice: {group}.",
  optionUnavailable: "A selected option is no longer available.",
  closedPaused: "The restaurant is not taking orders at the moment.",
  closedOpening: "The restaurant is closed. Orders open {when}.",
  closedNoHours: "The restaurant is not taking online orders at the moment.",
  closedBrowse: "You can still look at the menu.",
  demoNotice:
    "Demo. No dish is prepared and no payment is charged: you would pay at the counter. Do not enter personal information, the kitchen screen is public. Orders are deleted after {hours} hours.",
  addCount: "Add · {count}",
  today: "today",
  tomorrow: "tomorrow",
  atTime: "at",
  tourStep: "Step {current} of {total}",
  tourPrevious: "Back",
  tourNext: "Next",
  tourSkip: "Skip",
  tourRestart: "Replay the tour",
  tourMenuTitle: "The guest menu",
  tourMenuBody: "This is the menu your guests see after scanning the QR code.",
  tourAddTitle: "Add a dish",
  tourAddBody: "Add a dish. Quantity is set on the phone, with no app to install.",
  tourOptionsTitle: "Options and allergens",
  tourOptionsBody:
    "Options and allergens: cooking, sauces, and the 14 allergens that must be declared. The price follows the extras.",
  tourValidateTitle: "Send the order",
  tourValidateBody: "Send the order. In this demo you would pay at the counter: nothing is charged.",
  tourKitchenTitle: "In the kitchen",
  tourKitchenBody: "It arrives in the kitchen instantly. The screen updates on its own, with no account to open.",
  tourAccountTitle: "Your turn",
  tourAccountBody: "The same path for your dining room. The trial starts at sign-up, with no card.",
  tourSignup: "Create my restaurant — {days} days free",
  continuePay: "Continue",
  billLink: "Bill",
  stripeWithTip: "Tip and bill splitting on the next step · Stripe",
  stripeSplit: "Payment and bill splitting on the next step · Stripe",
  billHeading: "Bill",
  billWithTable: "Bill · {table}",
  billIntro: "Each person can pay for their dishes, or an equal share of what is left. The amount updates on its own.",
  payInRoom: "This table is paid in the dining room.",
  backToMenu: "Back to the menu",
  orderSomethingElse: "Order something else",
  loadingBill: "Loading the bill…",
  tableSettled: "This table is settled",
  orderSettled: "This order is settled",
  collected: "{amount} collected",
  collectedWithTip: "{amount} collected, including a {tip} tip",
  paymentConfirming: "Confirming the payment… the amount left updates in a few seconds.",
  remainingToPay: "Left to pay",
  paymentPendingAmount: "{amount} being paid",
  howToPay: "How to pay",
  payAll: "All",
  payItems: "Items",
  payEqual: "Equal shares",
  splitRest: "Split the rest into {parts} shares, I pay one",
  fewerParts: "Fewer shares",
  moreParts: "More shares",
  tipLabel: "Tip",
  noTip: "No tip",
  customTip: "Custom amount",
  amountEuros: "Amount in euros",
  resumePayment: "Resume payment",
  nothingLeftToPay: "Nothing left to pay for now",
  tipBreakdown: "Including {food} for the bill and a {tip} tip",
  payWithTable: "Pay with the rest of the table",
  orderRef: "Order no. {reference}",
  alreadyPaidOnOrder: "{amount} already paid",
  lineRemaining: "{amount} left",
  removeNamed: "Remove one {name}",
  addNamed: "Add one {name}",
  paidWithTip: "Order no. {reference} · {total} + {tip} tip",
  paidWithoutTip: "Order no. {reference} · {total}",
  paymentClosed: "This payment is no longer open. Refresh the page.",
  tipNotEnabled: "Tips are not enabled for this restaurant.",
  tipRange: "Enter a tip between €0 and €500.",
  tipChoiceInvalid: "Choose a tip of 0%, 5%, 10% or 15%, or enter an amount.",
  partsRange: "Choose between 2 and 20 shares.",
  billAlreadySettled: "This bill is already settled.",
  shareMinimum: "Each share must be at least €0.50. Use fewer shares, or pay the rest.",
  tableBill: "Table bill",
  paymentNotDone: "Payment not completed",
  paymentConfirmTitle: "Confirming the payment…",
  paymentWaiting: "Waiting for payment",
  paymentNotSent: "This order was not paid, so it was not sent to the kitchen.",
  paymentSendingSoon: "A few more seconds: your order goes to the kitchen once the payment is confirmed.",
  paymentWillSend: "Your order will go to the kitchen once it is paid.",
  restartOrder: "Start my order again",
  editOrder: "Change my order",
  paidOnline: "Paid online",
  orderTotalLine: "Order no. {reference} · {total}",
  reviewPromptTitle: "Did you enjoy it?",
  reviewPromptText: "Leave us a Google review.",
  reviewPromptAction: "Leave a Google review",
  sharePaid: "Paid",
  sharePending: "Pending",
  shareFailed: "Failed",
  splitTitle: "Split the bill",
  splitIntro: "Everyone sees what they owe. Each person pays their share, with their own tip.",
  splitAmounts: "Amounts",
  splitPeople: "People",
  splitFewer: "Fewer people",
  splitMore: "More people",
  splitPerson: "Person {n}",
  splitRemainder: "The rest",
  splitRecap: "Each person owes",
  splitCreate: "Create the shares",
  splitCreating: "Creating…",
  splitRetry: "Try again",
  splitCancel: "Cancel the split",
  splitCancelling: "Cancelling…",
  splitPart: "Share {n}/{total}",
  splitInvalid: "Invalid amount.",
  days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
};

const es: MenuCopy = {
  language: "Idioma",
  onlineOrder: "Pedido en línea",
  demonstration: "Demostración",
  takeaway: "Para llevar",
  seeKitchen: "Ver la cocina",
  tableMissing: "Esta mesa ya no existe. Elija su mesa en la cesta antes de validar.",
  menuPreparing: "La carta se está preparando.",
  allergenAdvice:
    "Los alérgenos los indica el restaurante. Si tiene una alergia o alguna duda, pregunte al personal antes de pedir.",
  seeOrder: "Ver mi pedido",
  article: "artículo",
  articles: "artículos",
  closePhoto: "Cerrar la foto",
  closeOrder: "Cerrar el pedido",
  yourOrder: "Su pedido",
  close: "Cerrar",
  total: "Total",
  yourTable: "Su mesa",
  takeawayCounter: "Para llevar / en barra",
  yourEmail: "Su email",
  emailHint: "(opcional, para recibir el recibo)",
  emailPlaceholder: "usted@email.com",
  kitchenNote: "Indicaciones para la cocina (alergias, cocción…)",
  notePlaceholder: "Sin cebolla, el filete al punto…",
  openingPayment: "Abriendo el pago…",
  sending: "Enviando…",
  pay: "Pagar",
  sendOrder: "Enviar el pedido",
  checkPreviousOrder: "Compruebe primero el envío anterior para evitar duplicar el pedido.",
  submissionUnconfirmed: "Envío no confirmado. Reintente el mismo envío para recuperar el pedido sin duplicarlo.",
  retryPreviousOrder: "Reintentar el envío anterior",
  trackingReconnecting: "Conexión interrumpida. El seguimiento se reanudará automáticamente en cuanto sea posible.",
  trackingStale: "Conexión interrumpida. Último estado conocido; actualización automática en curso.",
  stripeNote: "Pago seguro con Stripe · tarjeta, Apple Pay, Google Pay",
  counterNote: "Pago en barra · ningún cargo",
  required: "Obligatorio",
  optional: "Opcional",
  several: "varias opciones",
  add: "Añadir",
  cancel: "Cancelar",
  closeOptions: "Cerrar",
  allergens: "Alérgenos",
  removeItem: "Quitar un artículo",
  addItem: "Añadir un artículo",
  seePhoto: "Ver la foto: {name}",
  chooseGroup: "Elija: {group}.",
  singleChoice: "Solo una opción: {group}.",
  optionUnavailable: "Una opción elegida ya no está disponible.",
  closedPaused: "El restaurante no toma pedidos en este momento.",
  closedOpening: "El restaurante está cerrado. Pedidos posibles {when}.",
  closedNoHours: "El restaurante no toma pedidos en línea en este momento.",
  closedBrowse: "Puede consultar la carta mientras tanto.",
  demoNotice:
    "Demostración. Ningún plato se prepara y ningún pago se cobra: se pagaría en barra. No escriba información personal, la cocina es pública. Los pedidos se borran al cabo de {hours} horas.",
  addCount: "Añadir · {count}",
  today: "hoy",
  tomorrow: "mañana",
  atTime: "a las",
  tourStep: "Paso {current} de {total}",
  tourPrevious: "Anterior",
  tourNext: "Siguiente",
  tourSkip: "Saltar",
  tourRestart: "Volver a ver el tutorial",
  tourMenuTitle: "La carta del cliente",
  tourMenuBody: "Esta es la carta que ven sus clientes después de escanear el código QR.",
  tourAddTitle: "Añada un plato",
  tourAddBody: "Añada un plato. La cantidad se ajusta en el teléfono, sin aplicación que instalar.",
  tourOptionsTitle: "Opciones y alérgenos",
  tourOptionsBody:
    "Opciones y alérgenos: cocción, salsas y los 14 alérgenos de declaración obligatoria. El precio sigue los suplementos.",
  tourValidateTitle: "Valide el pedido",
  tourValidateBody: "Valide el pedido. En esta demo se pagaría en barra: no se cobra nada.",
  tourKitchenTitle: "En cocina",
  tourKitchenBody: "Llega al instante a la cocina. La pantalla se actualiza sola, sin cuenta que abrir.",
  tourAccountTitle: "Su turno",
  tourAccountBody: "El mismo recorrido para su sala. La prueba empieza al inscribirse, sin tarjeta.",
  tourSignup: "Crear mi restaurante — {days} días gratis",
  continuePay: "Continuar",
  billLink: "Cuenta",
  stripeWithTip: "Propina y cuenta compartida en el paso siguiente · Stripe",
  stripeSplit: "Pago y cuenta compartida en el paso siguiente · Stripe",
  billHeading: "Cuenta",
  billWithTable: "Cuenta · {table}",
  billIntro: "Cada persona puede pagar sus platos, o una parte igual de lo que queda. El importe se actualiza solo.",
  payInRoom: "Esta mesa se paga en sala.",
  backToMenu: "Volver a la carta",
  orderSomethingElse: "Pedir otra cosa",
  loadingBill: "Cargando la cuenta…",
  tableSettled: "Esta mesa está pagada",
  orderSettled: "Este pedido está pagado",
  collected: "{amount} cobrados",
  collectedWithTip: "{amount} cobrados, de los cuales {tip} de propina",
  paymentConfirming: "Confirmando el pago… lo que queda por pagar se actualiza en unos segundos.",
  remainingToPay: "Resto a pagar",
  paymentPendingAmount: "{amount} en curso de pago",
  howToPay: "Cómo pagar",
  payAll: "Todo",
  payItems: "Artículos",
  payEqual: "Partes iguales",
  splitRest: "Dividir el resto en {parts} partes, yo pago una",
  fewerParts: "Menos partes",
  moreParts: "Más partes",
  tipLabel: "Propina",
  noTip: "Sin propina",
  customTip: "Importe libre",
  amountEuros: "Importe en euros",
  resumePayment: "Reanudar el pago",
  nothingLeftToPay: "Nada más que pagar por ahora",
  tipBreakdown: "De los cuales {food} de la cuenta y {tip} de propina",
  payWithTable: "Pagar con el resto de la mesa",
  orderRef: "Pedido n.º {reference}",
  alreadyPaidOnOrder: "{amount} ya pagados",
  lineRemaining: "Quedan {amount}",
  removeNamed: "Quitar un {name}",
  addNamed: "Añadir un {name}",
  paidWithTip: "Pedido n.º {reference} · {total} + {tip} de propina",
  paidWithoutTip: "Pedido n.º {reference} · {total}",
  paymentClosed: "Este pago ya no está abierto. Actualice la página.",
  tipNotEnabled: "La propina no está activada en este restaurante.",
  tipRange: "Indique una propina entre 0 € y 500 €.",
  tipChoiceInvalid: "La propina se elige al 0 %, 5 %, 10 % o 15 %, o con un importe libre.",
  partsRange: "Elija entre 2 y 20 partes.",
  billAlreadySettled: "Esta cuenta ya está pagada.",
  shareMinimum: "Cada parte debe ser de al menos 0,50 €. Reduzca el número de partes, o pague el resto.",
  tableBill: "Cuenta de la mesa",
  paymentNotDone: "Pago no realizado",
  paymentConfirmTitle: "Confirmando el pago…",
  paymentWaiting: "Pago pendiente",
  paymentNotSent: "Este pedido no se ha pagado, así que no se ha enviado a cocina.",
  paymentSendingSoon: "Unos segundos más: el pedido pasa a cocina en cuanto se confirme el pago.",
  paymentWillSend: "El pedido pasará a cocina en cuanto se pague.",
  restartOrder: "Volver a hacer mi pedido",
  editOrder: "Modificar mi pedido",
  paidOnline: "Pagado en línea",
  orderTotalLine: "Pedido n.º {reference} · {total}",
  reviewPromptTitle: "¿Le ha gustado?",
  reviewPromptText: "Déjenos una reseña en Google.",
  reviewPromptAction: "Dejar una reseña en Google",
  sharePaid: "Pagada",
  sharePending: "Pendiente",
  shareFailed: "Fallida",
  splitTitle: "Dividir la cuenta",
  splitIntro: "Cada uno ve lo que debe. Cada persona paga su parte, con su propia propina.",
  splitAmounts: "Importes",
  splitPeople: "Personas",
  splitFewer: "Menos personas",
  splitMore: "Más personas",
  splitPerson: "Persona {n}",
  splitRemainder: "El resto",
  splitRecap: "Cada uno debe",
  splitCreate: "Crear las partes",
  splitCreating: "Creando…",
  splitRetry: "Reintentar",
  splitCancel: "Anular el reparto",
  splitCancelling: "Anulando…",
  splitPart: "Parte {n}/{total}",
  splitInvalid: "Importe no válido.",
  days: ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"],
};

const de: MenuCopy = {
  language: "Sprache",
  onlineOrder: "Online bestellen",
  demonstration: "Demo",
  takeaway: "Zum Mitnehmen",
  seeKitchen: "Die Küche ansehen",
  tableMissing: "Diesen Tisch gibt es nicht mehr. Wählen Sie Ihren Tisch im Warenkorb, bevor Sie bestellen.",
  menuPreparing: "Die Karte wird vorbereitet.",
  allergenAdvice:
    "Die Allergene gibt das Restaurant an. Bei einer Allergie oder im Zweifel fragen Sie das Personal, bevor Sie bestellen.",
  seeOrder: "Meine Bestellung",
  article: "Artikel",
  articles: "Artikel",
  closePhoto: "Foto schließen",
  closeOrder: "Bestellung schließen",
  yourOrder: "Ihre Bestellung",
  close: "Schließen",
  total: "Summe",
  yourTable: "Ihr Tisch",
  takeawayCounter: "Zum Mitnehmen / an der Theke",
  yourEmail: "Ihre E-Mail",
  emailHint: "(freiwillig, für den Beleg)",
  emailPlaceholder: "sie@email.de",
  kitchenNote: "Hinweise für die Küche (Allergien, Garstufe…)",
  notePlaceholder: "Ohne Zwiebeln, Steak medium…",
  openingPayment: "Zahlung wird geöffnet…",
  sending: "Wird gesendet…",
  pay: "Bezahlen",
  sendOrder: "Bestellung senden",
  checkPreviousOrder: "Prüfen Sie zuerst den vorherigen Versand, um eine doppelte Bestellung zu vermeiden.",
  submissionUnconfirmed: "Versand nicht bestätigt. Wiederholen Sie denselben Versand, um Ihre Bestellung ohne Duplikat wiederzufinden.",
  retryPreviousOrder: "Vorherigen Versand wiederholen",
  trackingReconnecting: "Verbindung unterbrochen. Die Verfolgung wird automatisch fortgesetzt.",
  trackingStale: "Verbindung unterbrochen. Letzter bekannter Status; automatische Aktualisierung läuft.",
  stripeNote: "Sichere Zahlung über Stripe · Karte, Apple Pay, Google Pay",
  counterNote: "Zahlung an der Theke · keine Abbuchung",
  required: "Pflicht",
  optional: "Freiwillig",
  several: "mehrere Auswahlen",
  add: "Hinzufügen",
  cancel: "Abbrechen",
  closeOptions: "Schließen",
  allergens: "Allergene",
  removeItem: "Einen Artikel entfernen",
  addItem: "Einen Artikel hinzufügen",
  seePhoto: "Foto ansehen: {name}",
  chooseGroup: "Bitte wählen: {group}.",
  singleChoice: "Nur eine Auswahl: {group}.",
  optionUnavailable: "Eine gewählte Option ist nicht mehr verfügbar.",
  closedPaused: "Das Restaurant nimmt gerade keine Bestellungen an.",
  closedOpening: "Das Restaurant hat geschlossen. Bestellungen möglich {when}.",
  closedNoHours: "Das Restaurant nimmt gerade keine Online-Bestellungen an.",
  closedBrowse: "Sie können die Karte trotzdem ansehen.",
  demoNotice:
    "Demo. Es wird kein Gericht zubereitet und nichts abgebucht: gezahlt würde an der Theke. Geben Sie keine persönlichen Daten ein, die Küche ist öffentlich. Bestellungen werden nach {hours} Stunden gelöscht.",
  addCount: "Hinzufügen · {count}",
  today: "heute",
  tomorrow: "morgen",
  atTime: "um",
  tourStep: "Schritt {current} von {total}",
  tourPrevious: "Zurück",
  tourNext: "Weiter",
  tourSkip: "Überspringen",
  tourRestart: "Tour erneut ansehen",
  tourMenuTitle: "Die Speisekarte",
  tourMenuBody: "Das ist die Karte, die Ihre Gäste nach dem Scannen des QR-Codes sehen.",
  tourAddTitle: "Ein Gericht hinzufügen",
  tourAddBody: "Fügen Sie ein Gericht hinzu. Die Menge stellt man am Telefon ein, ohne App.",
  tourOptionsTitle: "Optionen und Allergene",
  tourOptionsBody:
    "Optionen und Allergene: Garstufe, Saucen und die 14 kennzeichnungspflichtigen Allergene. Der Preis folgt den Zuschlägen.",
  tourValidateTitle: "Bestellung senden",
  tourValidateBody: "Senden Sie die Bestellung. In dieser Demo würde an der Theke gezahlt: es wird nichts abgebucht.",
  tourKitchenTitle: "In der Küche",
  tourKitchenBody: "Sie kommt sofort in der Küche an. Der Bildschirm aktualisiert sich von selbst, ohne Konto.",
  tourAccountTitle: "Sie sind dran",
  tourAccountBody: "Derselbe Ablauf für Ihren Saal. Die Testphase beginnt bei der Anmeldung, ohne Karte.",
  tourSignup: "Mein Restaurant anlegen — {days} Tage kostenlos",
  continuePay: "Weiter",
  billLink: "Rechnung",
  stripeWithTip: "Trinkgeld und Rechnung teilen im nächsten Schritt · Stripe",
  stripeSplit: "Zahlung und Rechnung teilen im nächsten Schritt · Stripe",
  billHeading: "Rechnung",
  billWithTable: "Rechnung · {table}",
  billIntro: "Jede Person kann ihre Gerichte zahlen oder einen gleichen Teil des Rests. Der Betrag aktualisiert sich von selbst.",
  payInRoom: "Dieser Tisch wird im Saal bezahlt.",
  backToMenu: "Zurück zur Karte",
  orderSomethingElse: "Noch etwas bestellen",
  loadingBill: "Rechnung wird geladen…",
  tableSettled: "Dieser Tisch ist beglichen",
  orderSettled: "Diese Bestellung ist beglichen",
  collected: "{amount} kassiert",
  collectedWithTip: "{amount} kassiert, davon {tip} Trinkgeld",
  paymentConfirming: "Zahlung wird bestätigt… der Restbetrag aktualisiert sich in wenigen Sekunden.",
  remainingToPay: "Noch zu zahlen",
  paymentPendingAmount: "{amount} in Zahlung",
  howToPay: "Wie zahlen",
  payAll: "Alles",
  payItems: "Artikel",
  payEqual: "Gleiche Teile",
  splitRest: "Den Rest in {parts} Teile teilen, ich zahle einen",
  fewerParts: "Weniger Teile",
  moreParts: "Mehr Teile",
  tipLabel: "Trinkgeld",
  noTip: "Kein Trinkgeld",
  customTip: "Eigener Betrag",
  amountEuros: "Betrag in Euro",
  resumePayment: "Zahlung fortsetzen",
  nothingLeftToPay: "Im Moment nichts mehr zu zahlen",
  tipBreakdown: "Davon {food} für die Rechnung und {tip} Trinkgeld",
  payWithTable: "Mit dem Rest des Tisches zahlen",
  orderRef: "Bestellung Nr. {reference}",
  alreadyPaidOnOrder: "{amount} bereits gezahlt",
  lineRemaining: "Noch {amount}",
  removeNamed: "Ein {name} entfernen",
  addNamed: "Ein {name} hinzufügen",
  paidWithTip: "Bestellung Nr. {reference} · {total} + {tip} Trinkgeld",
  paidWithoutTip: "Bestellung Nr. {reference} · {total}",
  paymentClosed: "Diese Zahlung ist nicht mehr offen. Laden Sie die Seite neu.",
  tipNotEnabled: "Trinkgeld ist für dieses Restaurant nicht aktiviert.",
  tipRange: "Geben Sie ein Trinkgeld zwischen 0 € und 500 € ein.",
  tipChoiceInvalid: "Trinkgeld gibt es mit 0 %, 5 %, 10 % oder 15 %, oder als freien Betrag.",
  partsRange: "Wählen Sie zwischen 2 und 20 Teilen.",
  billAlreadySettled: "Diese Rechnung ist bereits beglichen.",
  shareMinimum: "Jeder Teil muss mindestens 0,50 € betragen. Verringern Sie die Anzahl, oder zahlen Sie den Rest.",
  tableBill: "Rechnung des Tisches",
  paymentNotDone: "Zahlung nicht erfolgt",
  paymentConfirmTitle: "Zahlung wird bestätigt…",
  paymentWaiting: "Zahlung ausstehend",
  paymentNotSent: "Diese Bestellung wurde nicht bezahlt und daher nicht an die Küche gesendet.",
  paymentSendingSoon: "Noch ein paar Sekunden: die Bestellung geht in die Küche, sobald die Zahlung bestätigt ist.",
  paymentWillSend: "Die Bestellung geht in die Küche, sobald sie bezahlt ist.",
  restartOrder: "Bestellung neu beginnen",
  editOrder: "Bestellung ändern",
  paidOnline: "Online bezahlt",
  orderTotalLine: "Bestellung Nr. {reference} · {total}",
  reviewPromptTitle: "Hat es Ihnen geschmeckt?",
  reviewPromptText: "Hinterlassen Sie uns eine Google-Bewertung.",
  reviewPromptAction: "Google-Bewertung schreiben",
  sharePaid: "Bezahlt",
  sharePending: "Offen",
  shareFailed: "Fehlgeschlagen",
  splitTitle: "Rechnung teilen",
  splitIntro: "Jede Person sieht, was sie schuldet. Jede zahlt ihren Teil, mit eigenem Trinkgeld.",
  splitAmounts: "Beträge",
  splitPeople: "Personen",
  splitFewer: "Weniger Personen",
  splitMore: "Mehr Personen",
  splitPerson: "Person {n}",
  splitRemainder: "Der Rest",
  splitRecap: "Jede Person zahlt",
  splitCreate: "Teile anlegen",
  splitCreating: "Wird angelegt…",
  splitRetry: "Erneut versuchen",
  splitCancel: "Teilung abbrechen",
  splitCancelling: "Wird abgebrochen…",
  splitPart: "Teil {n}/{total}",
  splitInvalid: "Ungültiger Betrag.",
  days: ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
};

export const MENU_COPY: Record<MenuLocale, MenuCopy> = { fr, en, es, de };

const TOUR_TEXT: Record<string, { title: keyof MenuCopy; body: keyof MenuCopy }> = {
  menu: { title: "tourMenuTitle", body: "tourMenuBody" },
  ajouter: { title: "tourAddTitle", body: "tourAddBody" },
  options: { title: "tourOptionsTitle", body: "tourOptionsBody" },
  valider: { title: "tourValidateTitle", body: "tourValidateBody" },
  cuisine: { title: "tourKitchenTitle", body: "tourKitchenBody" },
  compte: { title: "tourAccountTitle", body: "tourAccountBody" },
};

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export function parseMenuLocale(value: string | null | undefined): MenuLocale | null {
  const code = value?.trim().toLowerCase().slice(0, 2);
  return (MENU_LOCALES as readonly string[]).includes(code ?? "") ? (code as MenuLocale) : null;
}

/**
 * Langue préférée du navigateur, seulement si elle est proposée (fr, en, es, de).
 * Une tête inconnue, vide ou `*` n'est pas une préférence claire : on ne
 * descend pas vers un anglais listé plus bas comme repli.
 */
export function localeFromAcceptLanguage(header: string | null | undefined): MenuLocale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const qParam = params.find((param) => param.trim().startsWith("q="));
      const q = qParam ? Number(qParam.trim().slice(2)) : 1;
      return { tag: tag.trim().toLowerCase(), q: Number.isFinite(q) ? q : 0 };
    })
    .filter((item) => item.tag && item.tag !== "*" && item.q > 0)
    .sort((a, b) => b.q - a.q);
  const top = ranked[0];
  if (!top) return null;
  return parseMenuLocale(top.tag);
}

/**
 * Choix explicite (?lang= ou cookie posé par le sélecteur), puis la langue
 * préférée du navigateur si elle est proposée, puis le français du restaurant.
 */
export function resolveMenuLocale(input: {
  query?: string | null;
  cookie?: string | null;
  acceptLanguage?: string | null;
  restaurantLocale?: MenuLocale | null;
}): MenuLocale {
  return (
    parseMenuLocale(input.query) ??
    parseMenuLocale(input.cookie) ??
    localeFromAcceptLanguage(input.acceptLanguage) ??
    parseMenuLocale(input.restaurantLocale) ??
    "fr"
  );
}

export function menuLangCookie(locale: MenuLocale, secure: boolean): string {
  return `${MENU_LANG_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax${secure ? "; secure" : ""}`;
}

/** Garde la langue affichée sur le lien suivant (addition, carte, cuisine). */
export function withMenuLang(path: string, locale: MenuLocale): string {
  const hashIndex = path.indexOf("#");
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : "";
  const withoutHash = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  const queryIndex = withoutHash.indexOf("?");
  const pathname = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const params = new URLSearchParams(queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : "");
  params.set("lang", locale);
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ""}${hash}`;
}

export type DishTranslation = { name: string; description: string };

export type ItemTranslations = Partial<Record<TranslationLocale, DishTranslation>>;

export type CategoryTranslations = Partial<Record<TranslationLocale, { name: string }>>;

const NAME_MAX = 80;
const DESCRIPTION_MAX = 200;
const CATEGORY_MAX = 40;

function readObject(value: unknown): Record<string, unknown> | null {
  if (typeof value === "string") {
    try {
      return readObject(JSON.parse(value));
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Ne garde que en/es/de, sans chaîne vide. Un nom vide et une description vide : la langue disparaît. */
export function normalizeItemTranslations(value: unknown): ItemTranslations {
  const source = readObject(value);
  if (!source) return {};
  const result: ItemTranslations = {};
  for (const locale of TRANSLATION_LOCALES) {
    const entry = readObject(source[locale]);
    if (!entry) continue;
    const name = clean(entry.name, NAME_MAX);
    const description = clean(entry.description, DESCRIPTION_MAX);
    if (!name && !description) continue;
    result[locale] = { name, description };
  }
  return result;
}

export function normalizeCategoryTranslations(value: unknown): CategoryTranslations {
  const source = readObject(value);
  if (!source) return {};
  const result: CategoryTranslations = {};
  for (const locale of TRANSLATION_LOCALES) {
    const entry = readObject(source[locale]);
    if (!entry) continue;
    const name = clean(entry.name, CATEGORY_MAX);
    if (!name) continue;
    result[locale] = { name };
  }
  return result;
}

export function localizedDish(
  item: { name: string; description: string; translations?: ItemTranslations },
  locale: MenuLocale,
): { name: string; description: string } {
  if (locale === "fr") return { name: item.name, description: item.description };
  const translated = item.translations?.[locale];
  return {
    name: translated?.name?.trim() || item.name,
    description: translated?.description?.trim() || item.description,
  };
}

export function localizedCategory(
  category: { name: string; translations?: CategoryTranslations },
  locale: MenuLocale,
): string {
  if (locale === "fr") return category.name;
  return category.translations?.[locale]?.name?.trim() || category.name;
}

export function translatedLocales(translations: ItemTranslations | CategoryTranslations | undefined): TranslationLocale[] {
  return TRANSLATION_LOCALES.filter((locale) => {
    const entry = translations?.[locale];
    if (!entry) return false;
    return Boolean(entry.name?.trim() || ("description" in entry && entry.description?.trim()));
  });
}

export function formatWhen(opening: NextOpening, locale: MenuLocale): string {
  const copy = MENU_COPY[locale];
  const when = opening.when === "today" ? copy.today : opening.when === "tomorrow" ? copy.tomorrow : copy.days[opening.dayIndex];
  const clock = locale === "fr" ? formatTime(opening.time) : opening.time;
  return `${when} ${copy.atTime} ${clock}`;
}

export function formatClosure(closure: Exclude<ServiceClosure, { kind: "open" }>, locale: MenuLocale): string {
  const copy = MENU_COPY[locale];
  if (closure.kind === "paused") return copy.closedPaused;
  if (!closure.opening) return copy.closedNoHours;
  return fill(copy.closedOpening, { when: formatWhen(closure.opening, locale) });
}

export function demoNoticeText(locale: MenuLocale): string {
  return fill(MENU_COPY[locale].demoNotice, { hours: DEMO_ORDER_TTL_HOURS });
}

/** Message d'option déjà formulé en français par resolveOptions, réécrit pour la carte. */
export function displayOptionError(error: string, locale: MenuLocale): string {
  const copy = MENU_COPY[locale];
  const choose = /^Choisissez : (.+)\.$/.exec(error);
  if (choose) return fill(copy.chooseGroup, { group: choose[1] });
  const single = /^Un seul choix possible : (.+)\.$/.exec(error);
  if (single) return fill(copy.singleChoice, { group: single[1] });
  if (error === "Une option choisie n'est plus disponible.") return copy.optionUnavailable;
  return error;
}

const BILL_ERRORS: Record<string, keyof MenuCopy> = {
  "Le pourboire n'est pas activé pour ce restaurant.": "tipNotEnabled",
  "Indiquez un pourboire entre 0 € et 500 €.": "tipRange",
  "Le pourboire se choisit à 0 %, 5 %, 10 % ou 15 %, ou en montant libre.": "tipChoiceInvalid",
  "Pourboire invalide.": "tipChoiceInvalid",
  "Choisissez entre 2 et 20 parts.": "partsRange",
  "Cette addition est déjà réglée.": "billAlreadySettled",
  "Chaque part doit faire au moins 0,50 €. Réduisez le nombre de parts, ou payez le reste.": "shareMinimum",
  "Le paiement n'est plus ouvert. Actualisez la page.": "paymentClosed",
};

/** Message d'addition déjà formulé en français, réécrit pour l'écran de paiement. */
export function displayBillError(error: string, locale: MenuLocale): string {
  const key = BILL_ERRORS[error];
  if (!key) return error;
  return String(MENU_COPY[locale][key]);
}

export function tourStepText(
  locale: MenuLocale,
  stepId: string,
): { title: string; body: string } | null {
  const keys = TOUR_TEXT[stepId];
  if (!keys) return null;
  const copy = MENU_COPY[locale];
  return { title: String(copy[keys.title]), body: String(copy[keys.body]) };
}
