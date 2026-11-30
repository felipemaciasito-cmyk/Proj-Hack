/**
 * Parseur JSON pédagogique : même résultat que JSON.parse, mais avec des erreurs en français,
 * la ligne/colonne exacte et une explication (les messages natifs de Safari ne donnent pas la position).
 */
export type JsonError = { message: string; hint: string; line: number; column: number; offset: number };
export type JsonParseResult = { ok: true; value: unknown } | { ok: false; error: JsonError };

class JsonSyntax extends Error {
  constructor(
    message: string,
    readonly hint: string,
    readonly offset: number,
  ) {
    super(message);
  }
}

export const parseJson = (text: string): JsonParseResult => {
  let i = 0;

  const ws = () => {
    while (i < text.length && /\s/.test(text[i] as string)) i++;
  };
  const fail = (message: string, hint: string, at = i): never => {
    throw new JsonSyntax(message, hint, at);
  };
  const peek = () => text[i];

  const parseValue = (): unknown => {
    ws();
    const c = peek();
    if (c === undefined) return fail('Fin du texte inattendue.', 'Une valeur, une accolade } ou un crochet ] manque probablement à la fin.');
    if (c === '{') return parseObject();
    if (c === '[') return parseArray();
    if (c === '"') return parseString();
    if (c === "'") return fail('Guillemet simple utilisé.', 'En JSON, les chaînes et les clés utilisent uniquement des guillemets doubles " ".');
    if (c === '“' || c === '”' || c === '«') return fail('Guillemet typographique détecté.', 'Remplace « » ou “ ” par des guillemets droits ". Le clavier iPad peut les insérer automatiquement.');
    if (c === '-' || /[0-9]/.test(c)) return parseNumber();
    if (text.startsWith('true', i)) { i += 4; return true; }
    if (text.startsWith('false', i)) { i += 5; return false; }
    if (text.startsWith('null', i)) { i += 4; return null; }
    if (text.startsWith('undefined', i)) return fail('undefined n’existe pas en JSON.', 'Utilise null pour une valeur absente.');
    if (c === '/') return fail('Commentaire interdit.', 'JSON n’accepte pas les commentaires // ou /* */.');
    return fail(`Caractère inattendu « ${c} ».`, 'Une valeur JSON doit être : objet {}, tableau [], chaîne "…", nombre, true, false ou null.');
  };

  const parseString = (): string => {
    const start = i;
    i++;
    let out = '';
    while (i < text.length) {
      const c = text[i] as string;
      if (c === '"') { i++; return out; }
      if (c === '\n') return fail('Chaîne non fermée sur cette ligne.', 'Ajoute le guillemet " fermant avant la fin de la ligne.', start);
      if (c === '\\') {
        const n = text[i + 1];
        const map: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
        if (n && map[n] !== undefined) { out += map[n]; i += 2; continue; }
        if (n === 'u' && /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) {
          out += String.fromCharCode(parseInt(text.slice(i + 2, i + 6), 16));
          i += 6;
          continue;
        }
        return fail('Séquence d’échappement invalide.', 'Après \\ seuls " \\ / b f n r t uXXXX sont autorisés.');
      }
      out += c;
      i++;
    }
    return fail('Chaîne jamais fermée.', 'Un guillemet " fermant manque.', start);
  };

  const parseNumber = (): number => {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i));
    if (!m) return fail('Nombre invalide.', 'Exemples valides : 3, -2, 4.5, 1e3. Pas de zéro initial (07) ni de virgule décimale.');
    i += m[0].length;
    return Number(m[0]);
  };

  const parseArray = (): unknown[] => {
    i++;
    const out: unknown[] = [];
    ws();
    if (peek() === ']') { i++; return out; }
    for (;;) {
      out.push(parseValue());
      ws();
      const c = peek();
      if (c === ',') {
        const commaAt = i;
        i++;
        ws();
        if (peek() === ']') return fail('Virgule finale dans un tableau.', 'Supprime la virgule après le dernier élément : JSON ne l’accepte pas.', commaAt);
        continue;
      }
      if (c === ']') { i++; return out; }
      if (c === undefined) return fail('Crochet ] fermant manquant.', 'Chaque [ doit être refermé par ].');
      return fail('Virgule manquante entre deux éléments.', 'Sépare les éléments d’un tableau par des virgules.');
    }
  };

  const parseObject = (): Record<string, unknown> => {
    i++;
    const out: Record<string, unknown> = {};
    ws();
    if (peek() === '}') { i++; return out; }
    for (;;) {
      ws();
      const c = peek();
      if (c === undefined) return fail('Accolade } fermante manquante.', 'Chaque { doit être refermée par }.');
      if (c !== '"') {
        if (c === "'") return fail('Clé entre guillemets simples.', 'Les clés JSON utilisent des guillemets doubles : "nom".');
        if (/[A-Za-z_$]/.test(c)) return fail('Clé sans guillemets.', 'En JSON, chaque clé doit être entre guillemets doubles : "status": "ok".');
        return fail(`Clé attendue, trouvé « ${c} ».`, 'Un objet contient des paires "clé": valeur séparées par des virgules.');
      }
      const key = parseString();
      ws();
      if (peek() !== ':') return fail('Deux-points manquants après la clé.', `Écris "${key}": valeur.`);
      i++;
      out[key] = parseValue();
      ws();
      const d = peek();
      if (d === ',') {
        const commaAt = i;
        i++;
        ws();
        if (peek() === '}') return fail('Virgule finale dans un objet.', 'Supprime la virgule après la dernière propriété.', commaAt);
        continue;
      }
      if (d === '}') { i++; return out; }
      if (d === undefined) return fail('Accolade } fermante manquante.', 'Chaque { doit être refermée par }.');
      return fail('Virgule manquante entre deux propriétés.', 'Sépare les paires clé/valeur par des virgules.');
    }
  };

  try {
    ws();
    if (i >= text.length) fail('Le texte est vide.', 'Saisis un objet JSON, par exemple { "status": "ok" }.');
    const value = parseValue();
    ws();
    if (i < text.length) fail('Contenu après la fin du JSON.', 'Un document JSON contient une seule valeur racine. Vérifie une accolade en trop.');
    return { ok: true, value };
  } catch (e) {
    if (!(e instanceof JsonSyntax)) throw e;
    const before = text.slice(0, e.offset);
    const line = before.split('\n').length;
    const column = e.offset - before.lastIndexOf('\n');
    return { ok: false, error: { message: e.message, hint: e.hint, line, column, offset: e.offset } };
  }
};
