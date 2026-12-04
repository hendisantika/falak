/**
 * Mesin kalkulator scientific (tanpa `eval`), gaya Casio fx.
 *
 * Tata bahasa (presedensi naik):
 *   expr    = term (("+" | "-") term)*
 *   term    = unary (("*" | "/") unary | perkalian implisit, mis. 2π, 2(3), 3sin(30), 2A)*
 *   unary   = ("-" | "+") unary | power
 *   power   = postfix ("C"|"P" postfix)* ("^" unary)?   (nCr/nPr; pangkat asosiatif kanan; -2^2 = -4)
 *   postfix = primary ("!" | "%" | "⁻¹" | "²" | "³" | "°" | "ʳ" | "ᵍ")*
 *   primary = angka [° angka ′ angka ″] | konstanta | variabel | Ans | fungsi "(" arg (";" arg)* ")" | "(" expr ")"
 *
 * Rumus penugasan: Y=A×B+C (hasil disimpan ke Y). nCr/nPr infiks: 5C2, 5P2. Argumen dipisah titik koma (;), mis. Pol(3;4), ∫(X²;0;1), d/dx(sin(X);30), Σ(X;1;10).
 */

export type AngleMode = "deg" | "rad" | "gra";

/** Variabel memori seperti kalkulator Casio. */
export const VARIABLES = ["A", "B", "C", "D", "E", "F", "X", "Y", "M"] as const;
export type VarName = (typeof VARIABLES)[number];
export type Vars = Record<VarName, number>;

export const emptyVars = (): Vars => ({A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0});

export type EvalOptions = {
  mode: AngleMode;
  ans?: number;
  /** Nilai variabel; Pol/Rec menulis hasilnya ke X dan Y di objek ini. */
  vars?: Vars;
};

type Token = {type: "num"; value: number} | {type: "id"; value: string} | {type: "var"; value: VarName} | {type: "op"; value: string};

const DEG_PER: Record<AngleMode, number> = {deg: 1, rad: 180 / Math.PI, gra: 0.9};

function toRad(x: number, mode: AngleMode) {
  return (x * DEG_PER[mode] * Math.PI) / 180;
}

function fromRad(x: number, mode: AngleMode) {
  return (x * 180) / Math.PI / DEG_PER[mode];
}

const FUNCTIONS: Record<string, (x: number, mode: AngleMode) => number> = {
  sin: (x, m) => Math.sin(toRad(x, m)),
  cos: (x, m) => Math.cos(toRad(x, m)),
  tan: (x, m) => {
    const r = toRad(x, m);
    if (Math.abs(Math.cos(r)) < 1e-15) {
      throw new MathError("tan tidak terdefinisi di 90°");
    }
    return Math.tan(r);
  },
  asin: (x, m) => fromRad(domain(Math.asin(x)), m),
  acos: (x, m) => fromRad(domain(Math.acos(x)), m),
  atan: (x, m) => fromRad(Math.atan(x), m),
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  asinh: Math.asinh,
  acosh: (x) => domain(Math.acosh(x)),
  atanh: (x) => domain(Math.atanh(x)),
  sqrt: (x) => domain(Math.sqrt(x)),
  cbrt: Math.cbrt,
  log: (x) => domain(Math.log10(x)),
  ln: (x) => domain(Math.log(x)),
  exp: Math.exp,
  abs: Math.abs,
  Abs: Math.abs,
  Int: Math.trunc,
  int: Math.trunc,
  Intg: Math.floor,
  Frac: (x) => x - Math.trunc(x),
  frac: (x) => x - Math.trunc(x),
};

/** Fungsi dengan beberapa argumen (dipisah ";"). */
const MULTI: Record<string, (args: number[], mode: AngleMode, vars: Vars) => number> = {
  nCr: ([n, r]) => combin(n, r, true),
  nPr: ([n, r]) => combin(n, r, false),
  Pol: ([x, y], m, vars) => {
    const r = Math.hypot(x, y);
    vars.X = tidy(r);
    vars.Y = tidy(fromRad(Math.atan2(y, x), m));
    return r;
  },
  Rec: ([r, t], m, vars) => {
    const x = r * Math.cos(toRad(t, m));
    vars.X = tidy(x);
    vars.Y = tidy(r * Math.sin(toRad(t, m)));
    return x;
  },
  atan2: ([y, x], m) => fromRad(Math.atan2(y, x), m),
  mod: ([a, b]) => {
    if (b === 0) {
      throw new MathError("mod 0");
    }
    return a - b * Math.floor(a / b);
  },
  root: ([n, x]) => {
    if (x < 0 && Number.isInteger(n) && n % 2 === 1) {
      return -((-x) ** (1 / n));
    }
    return domain(x ** (1 / n));
  },
  Round: ([x, n = 0]) => {
    const f = 10 ** Math.round(n);
    return Math.round(x * f) / f;
  },
  logab: ([a, b]) => domain(Math.log(b) / Math.log(a)),
};

/** Nama yang dikenali tokenizer (dicek dari yang terpanjang). */
const NAMES = [...Object.keys(FUNCTIONS), ...Object.keys(MULTI), "Ans", "ans", "pi", "e", "Ran#", "ddx", "integ", "sum"].sort(
  (a, b) => b.length - a.length,
);

export class MathError extends Error {}

function domain(x: number): number {
  if (Number.isNaN(x)) {
    throw new MathError("di luar domain fungsi");
  }
  return x;
}

function combin(n: number, r: number, choose: boolean): number {
  if (!Number.isInteger(n) || !Number.isInteger(r) || r < 0 || n < r) {
    throw new MathError("n dan r harus bulat, 0 ≤ r ≤ n");
  }
  let v = 1;
  for (let i = 0; i < r; i++) {
    v *= n - i;
    if (choose) {
      v /= i + 1;
    }
  }
  return Math.round(v);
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
    throw new MathError("faktorial hanya untuk bilangan bulat ≥ 0");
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

/** ℭ = nCr dan ℘ = nPr infiks (5ℭ2, tampil "5C2" seperti Casio). */
const OPS = "+-*/^()!%°′″ʳᵍ²³;ℭ℘=";

export function tokenize(input: string): Token[] {
  const s = input
    .replace(/[×·]/g, "*")
    .replace(/÷/g, "/")
    .replace(/[−–]/g, "-")
    .replace(/⁻¹/g, "\u0001")
    .replace(/ˣ√/g, "root")
    .replace(/√/g, "sqrt")
    .replace(/∛/g, "cbrt")
    .replace(/π/g, "pi")
    .replace(/d\/dx/g, "ddx")
    .replace(/∫/g, "integ")
    .replace(/Σ/g, "sum")
    .replace(/['’]/g, "′")
    .replace(/["”]/g, "″")
    .replace(/ᴇ/g, "e")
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
        throw new SyntaxError(`Angka tidak valid di posisi ${i + 1}`);
      }
      tokens.push({type: "num", value: Number(m[0])});
      i += m[0].length;
    } else if (/[a-z#]/i.test(c)) {
      const rest = s.slice(i);
      const name = NAMES.find((n) => rest.startsWith(n));
      if (name) {
        tokens.push({type: "id", value: name});
        i += name.length;
      } else if ((VARIABLES as readonly string[]).includes(c)) {
        tokens.push({type: "var", value: c as VarName});
        i++;
      } else {
        const m = /^[a-z]+/i.exec(rest)!;
        throw new SyntaxError(`Fungsi tidak dikenal: ${m[0]}`);
      }
    } else if (c === "\u0001") {
      tokens.push({type: "op", value: "⁻¹"});
      i++;
    } else if (OPS.includes(c)) {
      tokens.push({type: "op", value: c});
      i++;
    } else {
      throw new SyntaxError(`Karakter tidak dikenal: "${c}"`);
    }
  }
  return tokens;
}

/** Hitung ekspresi. Galat sintaks melempar SyntaxError, galat matematika melempar MathError. */
export function evaluate(input: string, opts: EvalOptions): number {
  const {mode, ans = 0} = opts;
  const vars = opts.vars ?? emptyVars();
  const tokens = tokenize(input);
  let pos = 0;
  /** Nilai X sementara di dalam ∫, d/dx, dan Σ. */
  let xOverride: number | null = null;
  const peek = () => tokens[pos];
  const isOp = (v: string) => peek()?.type === "op" && peek()!.value === v;

  function expect(v: string) {
    if (!isOp(v)) {
      throw new SyntaxError(`Kurang "${v}"`);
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
    return !!t && (t.type === "num" || t.type === "id" || t.type === "var" || (t.type === "op" && t.value === "("));
  }

  function term(): number {
    let v = unary();
    for (;;) {
      if (isOp("*") || isOp("/")) {
        const op = tokens[pos++].value;
        const r = unary();
        if (op === "/" && r === 0) {
          throw new MathError("pembagian dengan nol");
        }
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
    let base = postfix();
    while (isOp("ℭ") || isOp("℘")) {
      const choose = tokens[pos++].value === "ℭ";
      base = combin(base, postfix(), choose);
    }
    if (isOp("^")) {
      pos++;
      return domain(base ** unary());
    }
    return base;
  }

  function postfix(): number {
    let v = primary();
    for (;;) {
      const t = peek();
      if (t?.type !== "op") {
        return v;
      }
      switch (t.value) {
        case "!":
          v = factorial(v);
          break;
        case "%":
          v /= 100;
          break;
        case "⁻¹":
          if (v === 0) {
            throw new MathError("1/0");
          }
          v = 1 / v;
          break;
        case "²":
          v *= v;
          break;
        case "³":
          v = v * v * v;
          break;
        // Penanda satuan sudut: nilai diubah ke satuan mode aktif (30° = π/6 di mode RAD).
        case "°":
          v /= DEG_PER[mode];
          break;
        case "ʳ":
          v = (v * DEG_PER.rad) / DEG_PER[mode];
          break;
        case "ᵍ":
          v = (v * DEG_PER.gra) / DEG_PER[mode];
          break;
        default:
          return v;
      }
      pos++;
    }
  }

  /** Angka sexagesimal: 23°26′21″, 26′, 21″ (derajat-menit-detik → desimal). */
  function sexagesimal(first: number): number {
    const next = (mark: string) =>
      peek()?.type === "num" && tokens[pos + 1]?.type === "op" && tokens[pos + 1].value === mark;
    let v = first;
    const markAfter = (k: number, mark: string) =>
      tokens[pos + k]?.type === "num" && tokens[pos + k + 1]?.type === "op" && tokens[pos + k + 1].value === mark;
    if (isOp("°") && (markAfter(1, "′") || markAfter(1, "″"))) {
      pos++;
      if (next("′")) {
        v += (tokens[pos].value as number) / 60;
        pos += 2;
      }
      if (next("″")) {
        v += (tokens[pos].value as number) / 3600;
        pos += 2;
      }
      return v;
    }
    if (isOp("′")) {
      pos++;
      v /= 60;
      if (next("″")) {
        v += (tokens[pos].value as number) / 3600;
        pos += 2;
      }
      return v;
    }
    if (isOp("″")) {
      pos++;
      return v / 3600;
    }
    return v;
  }

  /** Argumen fungsi dipisah ";" sampai ")" (kurung tutup di akhir boleh dihilangkan). */
  function args(): number[] {
    expect("(");
    const list = [expr()];
    while (isOp(";")) {
      pos++;
      list.push(expr());
    }
    if (peek()) {
      expect(")");
    }
    return list;
  }

  /** Fungsi f(X) yang dihitung ulang dengan nilai X berbeda (untuk ∫, d/dx, Σ). */
  function lazyFn(): (x: number) => number {
    expect("(");
    const start = pos;
    let depth = 0;
    while (pos < tokens.length) {
      const t = tokens[pos];
      if (t.type === "op" && t.value === "(") {
        depth++;
      } else if (t.type === "op" && t.value === ")") {
        depth--;
      } else if (t.type === "op" && t.value === ";" && depth === 0) {
        break;
      }
      pos++;
    }
    const end = pos;
    if (!isOp(";")) {
      throw new SyntaxError('Kurang ";" setelah fungsi');
    }
    pos++;
    return (x: number) => {
      const saved = [pos, xOverride] as const;
      pos = start;
      xOverride = x;
      try {
        const v = expr();
        if (pos !== end) {
          throw new SyntaxError("Fungsi di dalam ∫/d/dx/Σ tidak lengkap");
        }
        return v;
      } finally {
        [pos, xOverride] = saved;
      }
    };
  }

  function restArgs(n: number): number[] {
    const list = [expr()];
    while (list.length < n && isOp(";")) {
      pos++;
      list.push(expr());
    }
    if (peek()) {
      expect(")");
    }
    return list;
  }

  function primary(): number {
    const t = tokens[pos++];
    if (!t) {
      throw new SyntaxError("Ekspresi belum lengkap");
    }
    if (t.type === "num") {
      return sexagesimal(t.value);
    }
    if (t.type === "var") {
      return t.value === "X" && xOverride !== null ? xOverride : vars[t.value];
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
      switch (t.value) {
        case "pi":
          return Math.PI;
        case "e":
          return Math.E;
        case "Ans":
        case "ans":
          return ans;
        case "Ran#":
          return Math.floor(Math.random() * 1000) / 1000;
        case "integ": {
          const f = lazyFn();
          const [a, b] = restArgs(2);
          if (b === undefined) {
            throw new SyntaxError("∫(f(X); a; b)");
          }
          return integrate(f, a, b);
        }
        case "ddx": {
          const f = lazyFn();
          const [x0] = restArgs(1);
          return derivative(f, x0);
        }
        case "sum": {
          const f = lazyFn();
          const [a, b] = restArgs(2);
          if (b === undefined || !Number.isInteger(a) || !Number.isInteger(b) || b - a > 1e6) {
            throw new MathError("Σ(f(X); a; b) dengan a, b bulat");
          }
          let s = 0;
          for (let k = a; k <= b; k++) {
            s += f(k);
          }
          return s;
        }
      }
      const multi = MULTI[t.value];
      if (multi) {
        const list = args();
        if (list.length < (t.value === "Round" ? 1 : 2)) {
          throw new SyntaxError(`${t.value} butuh 2 argumen dipisah ";"`);
        }
        return multi(list, mode, vars);
      }
      const fn = FUNCTIONS[t.value];
      if (fn) {
        // Fungsi tanpa kurung (mis. "sin 30") mengambil satu operand pangkat.
        const arg = isOp("(") ? primary() : power();
        return fn(arg, mode);
      }
      throw new SyntaxError(`Fungsi tidak dikenal: ${t.value}`);
    }
    throw new SyntaxError(`Tanda "${t.value}" di tempat yang salah`);
  }

  if (tokens.length === 0) {
    throw new SyntaxError("Ekspresi kosong");
  }
  // Rumus penugasan: Y=A×B+C menyimpan hasil ke variabel di kiri.
  let target: VarName | null = null;
  if (tokens[0].type === "var" && tokens[1]?.type === "op" && tokens[1].value === "=") {
    target = tokens[0].value;
    pos = 2;
  }
  const v = expr();
  if (pos < tokens.length) {
    throw new SyntaxError(`Tanda "${(tokens[pos] as {value: unknown}).value}" di tempat yang salah`);
  }
  if (Number.isNaN(v)) {
    throw new MathError("hasil tidak terdefinisi");
  }
  if (target) {
    vars[target] = tidy(v);
  }
  return tidy(v);
}

/** Variabel yang dibaca rumus (urut kemunculan), mis. Y=A×B+A → [A, B]; X tidak ditanyakan bila rumus memakai ∫/d/dx/Σ (X variabel bebasnya). */
export function formulaVars(input: string): {inputs: VarName[]; target: VarName | null} {
  let tokens: Token[];
  try {
    tokens = tokenize(input);
  } catch {
    return {inputs: [], target: null};
  }
  const target = tokens[0]?.type === "var" && tokens[1]?.type === "op" && tokens[1].value === "=" ? tokens[0].value : null;
  const bound = tokens.some((t) => t.type === "id" && ["integ", "ddx", "sum"].includes(t.value));
  const inputs: VarName[] = [];
  for (const t of tokens.slice(target ? 2 : 0)) {
    if (t.type === "var" && !inputs.includes(t.value) && !(bound && t.value === "X")) {
      inputs.push(t.value);
    }
  }
  return {inputs, target};
}

/** Integral numerik: Simpson adaptif. */
function integrate(f: (x: number) => number, a: number, b: number): number {
  const simpson = (l: number, r: number, fl: number, fm: number, fr: number) => ((r - l) / 6) * (fl + 4 * fm + fr);
  let calls = 0;
  function rec(l: number, r: number, fl: number, fm: number, fr: number, whole: number, eps: number, depth: number): number {
    const m = (l + r) / 2;
    const lm = (l + m) / 2;
    const rm = (m + r) / 2;
    const flm = f(lm);
    const frm = f(rm);
    calls += 2;
    const left = simpson(l, m, fl, flm, fm);
    const right = simpson(m, r, fm, frm, fr);
    if (depth <= 0 || calls > 200000 || Math.abs(left + right - whole) <= 15 * eps) {
      return left + right + (left + right - whole) / 15;
    }
    return rec(l, m, fl, flm, fm, left, eps / 2, depth - 1) + rec(m, r, fm, frm, fr, right, eps / 2, depth - 1);
  }
  if (a === b) {
    return 0;
  }
  const fa = f(a);
  const fb = f(b);
  const fm = f((a + b) / 2);
  const v = rec(a, b, fa, fm, fb, simpson(a, b, fa, fm, fb), 1e-10, 40);
  if (!Number.isFinite(v)) {
    throw new MathError("integral tidak konvergen");
  }
  return v;
}

/** Turunan numerik: beda tengah + ekstrapolasi Richardson. */
function derivative(f: (x: number) => number, x: number): number {
  const h = 1e-3 * Math.max(1, Math.abs(x));
  const d = (s: number) => (f(x + s) - f(x - s)) / (2 * s);
  return (4 * d(h / 2) - d(h)) / 3;
}

/* ───────────── Tampilan ───────────── */

export type DisplayFormat = {kind: "norm1" | "norm2" | "fix" | "sci"; digits: number};

/** Angka siap tampil: mantisa dan pangkat sepuluh (null bila tanpa notasi ilmiah). */
export type Shown = {mantissa: string; exp: number | null};

const trimZeros = (s: string) => (s.includes(".") ? s.replace(/\.?0+$/, "") : s);

function sci(x: number, sig: number, trim: boolean): Shown {
  const [m, e] = x.toExponential(sig - 1).split("e");
  return {mantissa: trim ? trimZeros(m) : m, exp: Number(e)};
}

/** Format angka mengikuti MODE (Norm1/Norm2/Fix/Sci), seperti layar Casio (10 digit). */
export function formatValue(x: number, fmt: DisplayFormat): Shown {
  if (Number.isNaN(x)) {
    return {mantissa: "Tidak terdefinisi", exp: null};
  }
  if (!Number.isFinite(x)) {
    return {mantissa: x > 0 ? "∞" : "−∞", exp: null};
  }
  const abs = Math.abs(x);
  if (fmt.kind === "sci") {
    return sci(x, fmt.digits, false);
  }
  if (abs >= 1e10) {
    return sci(x, 10, true);
  }
  if (fmt.kind === "fix") {
    return {mantissa: x.toFixed(fmt.digits), exp: null};
  }
  const small = fmt.kind === "norm1" ? 1e-2 : 1e-9;
  if (abs !== 0 && abs < small) {
    return sci(x, 10, true);
  }
  return {mantissa: String(Number.parseFloat(x.toPrecision(10))), exp: null};
}

/** Notasi teknik: pangkat kelipatan 3; `shift` menggeser pangkat (tombol ENG / ←ENG). */
export function formatEng(x: number, shift: number): Shown {
  if (!Number.isFinite(x) || x === 0) {
    return {mantissa: x === 0 ? "0" : formatValue(x, {kind: "norm1", digits: 0}).mantissa, exp: x === 0 ? 0 : null};
  }
  const e = Math.floor(Math.log10(Math.abs(x)) / 3) * 3 + shift * 3;
  const m = x / 10 ** e;
  return {mantissa: String(Number.parseFloat(m.toPrecision(10))), exp: e};
}

/** Teks polos (untuk salin/riwayat): 1.5e-7. */
export function shownText(s: Shown): string {
  return (s.exp === null ? s.mantissa : `${s.mantissa}e${s.exp}`).replace(/−/g, "-");
}

/** Tampilan angka sederhana (Norm1). */
export function formatNumber(x: number): string {
  return shownText(formatValue(x, {kind: "norm1", digits: 0})).replace(/^-/, "−");
}

/** Derajat desimal → derajat° menit′ detik″ (mis. 23.4392 → 23° 26′ 21.12″), detik dibulatkan dengan carry. */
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

/** Pecahan terdekat (penyebut ≤ 10000) bila cocok, mis. 0.375 → [3, 8]; null bila bukan pecahan sederhana. */
export function toFraction(x: number): [number, number] | null {
  if (!Number.isFinite(x) || Number.isInteger(x)) {
    return null;
  }
  const sign = Math.sign(x);
  const v = Math.abs(x);
  let [h0, h1, k0, k1] = [0, 1, 1, 0];
  let b = v;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(b);
    [h0, h1] = [h1, a * h1 + h0];
    [k0, k1] = [k1, a * k1 + k0];
    if (k1 > 10000) {
      return null;
    }
    if (Math.abs(h1 / k1 - v) < 1e-12 * Math.max(1, v)) {
      return [sign * h1, k1];
    }
    b = 1 / (b - a);
    if (!Number.isFinite(b)) {
      break;
    }
  }
  return null;
}
