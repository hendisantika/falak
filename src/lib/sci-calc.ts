/**
 * Evaluator ekspresi kalkulator scientific (tanpa `eval`).
 *
 * Tata bahasa (presedensi naik):
 *   expr    = term (("+" | "-") term)*
 *   term    = unary (("*" | "/") unary | perkalian implisit, mis. 2π, 2(3), 3sin(30))*
 *   unary   = ("-" | "+") unary | power
 *   power   = postfix ("^" unary)?          (asosiatif kanan; -2^2 = -4)
 *   postfix = primary ("!" | "%" | "°")*
 *   primary = angka | konstanta | Ans | fungsi "(" expr ")" | "(" expr ")"
 */

export type AngleMode = "deg" | "rad";

type Token = {type: "num"; value: number} | {type: "id"; value: string} | {type: "op"; value: string};

const FUNCTIONS: Record<string, (x: number, mode: AngleMode) => number> = {
  sin: (x, m) => Math.sin(toRad(x, m)),
  cos: (x, m) => Math.cos(toRad(x, m)),
  tan: (x, m) => Math.tan(toRad(x, m)),
  asin: (x, m) => fromRad(Math.asin(x), m),
  acos: (x, m) => fromRad(Math.acos(x), m),
  atan: (x, m) => fromRad(Math.atan(x), m),
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  log: Math.log10,
  ln: Math.log,
  exp: Math.exp,
  abs: Math.abs,
  frac: (x) => x - Math.trunc(x),
  int: Math.trunc,
};

export const FUNCTION_NAMES = Object.keys(FUNCTIONS);

function toRad(x: number, mode: AngleMode) {
  if (mode === "rad") {
    return x;
  }
  return (x * Math.PI) / 180;
}

function fromRad(x: number, mode: AngleMode) {
  return mode === "rad" ? x : (x * 180) / Math.PI;
}

/** Bersihkan galat floating point kecil, mis. sin(180°) = 1.2e-16 → 0. */
function tidy(x: number): number {
  if (!Number.isFinite(x)) {
    return x;
  }
  if (Math.abs(x) < 1e-13) {
    return 0;
  }
  return Number.parseFloat(x.toPrecision(14));
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error("Faktorial hanya untuk bilangan bulat ≥ 0");
  }
  if (n > 170) {
    return Infinity;
  }
  let r = 1;
  for (let i = 2; i <= n; i++) {
    r *= i;
  }
  return r;
}

function tokenize(input: string): Token[] {
  const s = input
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/√/g, "sqrt")
    .replace(/π/g, "pi")
    .replace(/,/g, ".");
  const tokens: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
    } else if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (!m) {
        throw new Error(`Angka tidak valid di posisi ${i + 1}`);
      }
      tokens.push({type: "num", value: Number(m[0])});
      i += m[0].length;
    } else if (/[a-z]/i.test(c)) {
      const m = /^[a-z]+/i.exec(s.slice(i))!;
      tokens.push({type: "id", value: m[0].toLowerCase()});
      i += m[0].length;
    } else if ("+-*/^()!%°".includes(c)) {
      tokens.push({type: "op", value: c});
      i++;
    } else {
      throw new Error(`Karakter tidak dikenal: "${c}"`);
    }
  }
  return tokens;
}

export function evaluate(input: string, mode: AngleMode, ans = 0): number {
  const tokens = tokenize(input);
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v: string) => peek()?.type === "op" && peek()!.value === v;

  function expect(v: string) {
    if (!isOp(v)) {
      throw new Error(`Kurang "${v}"`);
    }
    pos++;
  }

  function expr(): number {
    let v = term();
    while (isOp("+") || isOp("-")) {
      const op = tokens[pos++].value;
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }

  function startsPrimary(t: Token | undefined) {
    return !!t && (t.type === "num" || t.type === "id" || (t.type === "op" && t.value === "("));
  }

  function term(): number {
    let v = unary();
    for (;;) {
      if (isOp("*") || isOp("/")) {
        const op = tokens[pos++].value;
        const r = unary();
        v = op === "*" ? v * r : v / r;
      } else if (startsPrimary(peek())) {
        v *= power(); // perkalian implisit
      } else {
        return v;
      }
    }
  }

  function unary(): number {
    if (isOp("-")) {
      pos++;
      return -unary();
    }
    if (isOp("+")) {
      pos++;
      return unary();
    }
    return power();
  }

  function power(): number {
    const base = postfix();
    if (isOp("^")) {
      pos++;
      return base ** unary();
    }
    return base;
  }

  function postfix(): number {
    let v = primary();
    for (;;) {
      if (isOp("!")) {
        pos++;
        v = factorial(v);
      } else if (isOp("%")) {
        pos++;
        v /= 100;
      } else if (isOp("°")) {
        // 30° selalu derajat, juga di mode radian.
        pos++;
        v = mode === "rad" ? (v * Math.PI) / 180 : v;
      } else {
        return v;
      }
    }
  }

  function primary(): number {
    const t = tokens[pos++];
    if (!t) {
      throw new Error("Ekspresi belum lengkap");
    }
    if (t.type === "num") {
      return t.value;
    }
    if (t.type === "op" && t.value === "(") {
      const v = expr();
      // Kurung tutup di akhir boleh dihilangkan, seperti kalkulator pada umumnya.
      if (peek()) {
        expect(")");
      }
      return v;
    }
    if (t.type === "id") {
      if (t.value === "pi") {
        return Math.PI;
      }
      if (t.value === "e") {
        return Math.E;
      }
      if (t.value === "ans") {
        return ans;
      }
      const fn = FUNCTIONS[t.value];
      if (fn) {
        // Fungsi tanpa kurung (mis. "sin 30") mengambil satu operand pangkat.
        const arg = isOp("(") ? primary() : power();
        return fn(arg, mode);
      }
      throw new Error(`Fungsi tidak dikenal: ${t.value}`);
    }
    throw new Error(`Tanda "${t.value}" di tempat yang salah`);
  }

  if (tokens.length === 0) {
    throw new Error("Ekspresi kosong");
  }
  const v = expr();
  if (pos < tokens.length) {
    throw new Error(`Tanda "${tokens[pos].value}" di tempat yang salah`);
  }
  return tidy(v);
}

/** Tampilan angka: hingga 12 digit signifikan, notasi ilmiah untuk angka sangat besar/kecil. */
export function formatNumber(x: number): string {
  if (Number.isNaN(x)) {
    return "Tidak terdefinisi";
  }
  if (!Number.isFinite(x)) {
    return x > 0 ? "∞" : "−∞";
  }
  const abs = Math.abs(x);
  if (abs !== 0 && (abs >= 1e15 || abs < 1e-9)) {
    return x.toExponential(10).replace(/\.?0+e/, "e");
  }
  return String(Number.parseFloat(x.toPrecision(12)));
}

/** Derajat desimal → derajat° menit′ detik″ (mis. 23.4392 → 23° 26′ 21.12″). */
export function toDms(x: number): string {
  if (!Number.isFinite(x)) {
    return "";
  }
  const sign = x < 0 ? "−" : "";
  let total = Math.round(Math.abs(x) * 360000); // per 0.01″
  const cs = total % 6000;
  total = (total - cs) / 6000;
  const m = total % 60;
  const d = (total - m) / 60;
  return `${sign}${d}° ${String(m).padStart(2, "0")}′ ${(cs / 100).toFixed(2).padStart(5, "0")}″`;
}
