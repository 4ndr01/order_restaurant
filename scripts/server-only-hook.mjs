import { readFileSync } from "node:fs";
import ts from "typescript";
import { statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Le chargeur de tests de Node ne résout ni les imports sans extension
// (`./access`) ni l'alias `@/` du tsconfig. On ne remplace une résolution
// que lorsqu'elle échoue, pour laisser passer le reste (next, node:).

const root = fileURLToPath(new URL("..", import.meta.url));

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") {
    return {
      shortCircuit: true,
      url: new URL("./server-only-stub.mjs", import.meta.url).href,
    };
  }

  if (specifier.startsWith("@/")) {
    const file = typescriptFile(join(root, "src", specifier.slice(2)));
    if (file) return { shortCircuit: true, url: pathToFileURL(file).href };
  }

  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (specifier.startsWith("./") || specifier.startsWith("../")) {
      const parent = context.parentURL ? fileURLToPath(context.parentURL) : root;
      const file = typescriptFile(join(dirname(parent), specifier));
      if (file) return { shortCircuit: true, url: pathToFileURL(file).href };
    }
    // Certains paquets (next/headers) s'importent sans extension : Node, lui,
    // ne les trouve que sous le fichier .js publié.
    if (!specifier.startsWith(".") && !specifier.endsWith(".js")) {
      try {
        return await nextResolve(`${specifier}.js`, context);
      } catch {
        // On garde l'erreur d'origine.
      }
    }
    throw error;
  }
}

function typescriptFile(base) {
  const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.mts`, join(base, "index.ts")];
  return candidates.find((file) => statSync(file, { throwIfNoEntry: false })?.isFile());
}

// Node sait exécuter les fichiers .ts mais ne transforme pas le JSX.
export async function load(url, context, nextLoad) {
  if (url.startsWith("file:") && url.endsWith(".tsx")) {
    const source = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    return { format: "module", source, shortCircuit: true };
  }
  return nextLoad(url, context);
}
