import type { Metadata } from "next";
import LegalPage, { ContactEmail, Fill, Section } from "@/components/LegalPage";
import { BRAND_NAME } from "@/lib/brand";
import { DATABASE, HOST, LEGAL, PUBLISHER_PENDING, knownLegal } from "@/lib/legal";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Mentions légales",
  description: `Éditeur du site ${BRAND_NAME}, hébergeur, propriété intellectuelle et contact pour signaler un contenu.`,
  path: "/mentions-legales",
});

function Editor() {
  const companyName = knownLegal(LEGAL.companyName);
  const legalForm = knownLegal(LEGAL.legalForm);
  const capital = knownLegal(LEGAL.capital);
  const address = knownLegal(LEGAL.address);
  const registration = knownLegal(LEGAL.registration);
  const vatNumber = knownLegal(LEGAL.vatNumber);
  const publicationDirector = knownLegal(LEGAL.publicationDirector);
  const phone = knownLegal(LEGAL.phone);

  if (!companyName) {
    return (
      <>
        <p>
          {PUBLISHER_PENDING} Contact : <ContactEmail />.
        </p>
        <p>Site : {LEGAL.website}</p>
      </>
    );
  }

  const incomplete = [legalForm, capital, address, registration, vatNumber, publicationDirector, phone].some(
    (value) => value === null,
  );

  return (
    <>
      <p>
        Le site {BRAND_NAME} ({LEGAL.website}) est édité par <Fill value={companyName} />
        {legalForm ? (
          <>
            , <Fill value={legalForm} />
          </>
        ) : null}
        {capital ? (
          <>
            {" "}
            au capital de <Fill value={capital} />
          </>
        ) : null}
        {address ? (
          <>
            , dont le siège social est situé <Fill value={address} />
          </>
        ) : null}
        {registration ? (
          <>
            , immatriculée sous le numéro <Fill value={registration} />
          </>
        ) : null}
        .
      </p>
      {vatNumber ? (
        <p>
          Numéro de TVA intracommunautaire : <Fill value={vatNumber} />
        </p>
      ) : null}
      <p>
        Contact : <ContactEmail />
        {phone ? (
          <>
            {" "}
            · <Fill value={phone} />
          </>
        ) : null}
      </p>
      {publicationDirector ? (
        <p>
          Directeur de la publication : <Fill value={publicationDirector} />
        </p>
      ) : null}
      {incomplete ? (
        <p>
          Les informations d&apos;identification encore manquantes seront ajoutées ici dès
          qu&apos;elles sont connues.
        </p>
      ) : null}
    </>
  );
}

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      <Section title="Éditeur du site">
        <Editor />
      </Section>

      <Section title="Hébergement">
        <p>
          Le site est hébergé par {HOST.name}, {HOST.address} ({HOST.website}). L&apos;application
          est exploitée dans l&apos;Union européenne : {HOST.region}. La base de données est
          hébergée par {DATABASE.name}, région {DATABASE.region}.
        </p>
      </Section>

      <Section title="Contenus des restaurants">
        <p>
          Chaque restaurant utilisant {BRAND_NAME} publie lui-même sa carte, ses prix, les
          descriptions de ses plats et les informations sur les allergènes. Il en est seul
          responsable, tout comme des commandes qu&apos;il reçoit et des paiements qu&apos;il
          encaisse.
        </p>
      </Section>

      <Section title="Propriété intellectuelle">
        <p>
          La marque {BRAND_NAME}, le logo, le design et le code du site sont la propriété de
          l&apos;éditeur. Toute reproduction sans autorisation écrite préalable est interdite. Les
          contenus publiés par les restaurants (noms, cartes, descriptions) restent leur propriété.
        </p>
      </Section>

      <Section title="Signaler un contenu">
        <p>
          Pour signaler un contenu illicite ou nous contacter au sujet du site, écrivez à{" "}
          <ContactEmail />.
        </p>
      </Section>
    </LegalPage>
  );
}
