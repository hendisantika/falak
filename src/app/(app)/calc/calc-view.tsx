"use client";

import {Copy, CopyCheck, FileArrowDown, Palette, TrashBin} from "@gravity-ui/icons";
import {useCallback, useEffect, useRef, useState} from "react";
import type {ReactNode} from "react";

import {PageHeader, Panel} from "@/components/ui";
import {emptyVars, evaluate, formatEng, formatValue, formulaVars, MathError, shownText, toDms, toFraction} from "@/lib/sci-calc";
import type {AngleMode, DisplayFormat, Shown, VarName, Vars} from "@/lib/sci-calc";

import {CONSTANTS, THEMES} from "./calc-data";
import type {ThemeKey} from "./calc-data";

/* ───────────── Model ───────────── */

/** Satu token input: `v` dihitung mesin, `d` teks tampilan (bila beda). DEL menghapus satu token utuh. */
type Tok = {v: string; d?: string};

type Cmd =
  | "shift"
  | "alpha"
  | "mode"
  | "clr"
  | "const"
  | "drg"
  | "sd"
  | "eng"
  | "hyp"
  | "rcl"
  | "sto"
  | "dms"
  | "mplus"
  | "mminus"
  | "del"
  | "ac"
  | "eq";

/** Aksi tombol: sisipkan token atau perintah. */
type Act = {label: ReactNode; ins?: Tok; cmd?: Cmd; title?: string};

type KeyDef = {
  main: Act;
  shift?: Act;
  alpha?: VarName;
  kind?: "fn" | "num" | "op" | "del" | "shift" | "alpha";
};

const t = (v: string, d?: string): Tok => (d ? {v, d} : {v});
const ins = (v: string, label: ReactNode = v, d?: string, title?: string): Act => ({label, ins: t(v, d), title});
const cmd = (c: Cmd, label: ReactNode, title?: string): Act => ({label, cmd: c, title});

const TRIG = {sin: "sin", cos: "cos", tan: "tan"} as const;

/** Tombol fungsi (bagian atas, 6 kolom; dua baris pertama 4 kolom + tombol arah). */
const TOP_LEFT: KeyDef[] = [
  {main: cmd("shift", "SHIFT"), kind: "shift"},
  {main: cmd("alpha", "ALPHA"), kind: "alpha"},
  {main: cmd("drg", "DRG", "Penanda satuan sudut ° r g"), shift: ins("atan2(", "atan2", undefined, "atan2(y; x)")},
  {main: ins("Abs(", "Abs", undefined, "Nilai mutlak"), shift: ins("Frac(", "Frac", undefined, "Bagian pecahan")},
  {main: cmd("mode", "MODE", "Satuan sudut & format tampilan"), shift: cmd("clr", "CLR", "Hapus memori/riwayat")},
  {main: cmd("const", "CONST", "Konstanta fisika & astronomi")},
  {main: ins("⁻¹", "x⁻¹", undefined, "Kebalikan"), shift: ins("!", "x!", undefined, "Faktorial")},
  {main: ins("Int(", "Int", undefined, "Bagian bulat"), shift: ins("Intg(", "Intg", undefined, "Bulat ke bawah")},
];

const TOP: KeyDef[] = [
  {main: cmd("sd", "S⇔D", "Hasil: desimal ⇔ pecahan")},
  {main: ins("√(", "√"), shift: ins("∛(", "∛")},
  {main: ins("²", "x²"), shift: ins("³", "x³")},
  {main: ins("^", "^", undefined, "Pangkat"), shift: ins("ˣ√(", "ˣ√", undefined, "Akar pangkat n: ˣ√(n; x)")},
  {main: ins("log(", "log"), shift: ins("10^", "10ˣ")},
  {main: ins("ln(", "ln"), shift: ins("e^", "eˣ")},

  {main: ins("-", "(−)", "−", "Tanda negatif"), shift: ins("Round(", "Rnd", undefined, "Round(x; n)"), alpha: "A"},
  {main: cmd("eng", "ENG", "Notasi teknik"), shift: ins("=", "=", undefined, "Tanda = untuk rumus, mis. Y=A×B+C")},
  {main: cmd("hyp", "hyp", "Hiperbolik"), shift: ins("∫(", "∫dx", undefined, "∫(f(X); a; b)"), alpha: "C"},
  ...(Object.keys(TRIG) as (keyof typeof TRIG)[]).map(
    (f, i): KeyDef => ({
      main: ins(`${f}(`, f),
      shift: ins(`a${f}(`, `${f}⁻¹`, `${f}⁻¹(`),
      alpha: (["D", "E", "F"] as const)[i],
    }),
  ),

  {main: cmd("rcl", "RCL", "Panggil variabel"), shift: cmd("sto", "STO", "Simpan ke variabel")},
  {main: cmd("dms", "° ′ ″", "Derajat-menit-detik"), shift: ins("Σ(", "Σ", undefined, "Σ(f(X); a; b)"), alpha: "B"},
  {main: ins("("), shift: ins("d/dx(", "d/dx", undefined, "d/dx(f(X); x)"), alpha: "X"},
  {main: ins(")"), shift: ins(";", ";", undefined, "Pemisah argumen"), alpha: "Y"},
  {main: ins("π"), shift: ins("e", "e", undefined, "Bilangan Euler")},
  {main: cmd("mplus", "M+", "Tambah ke memori M"), shift: cmd("mminus", "M−", "Kurangi dari memori M"), alpha: "M"},
];

const n = (d: string, shift?: Act): KeyDef => ({main: ins(d), shift, kind: "num"});

const BOTTOM: KeyDef[] = [
  n("7"),
  n("8"),
  n("9"),
  {main: cmd("del", "DEL", "Hapus (Backspace)"), kind: "del"},
  {main: cmd("ac", "AC", "Hapus semua (Esc)"), kind: "del"},
  n("4"),
  n("5"),
  n("6"),
  {main: ins("×"), shift: ins("ℭ", "nCr", "C", "Kombinasi, mis. 5C2"), kind: "op"},
  {main: ins("÷"), shift: ins("℘", "nPr", "P", "Permutasi, mis. 5P2"), kind: "op"},
  n("1"),
  n("2"),
  n("3"),
  {main: ins("+"), shift: ins("Pol(", "Pol", undefined, "Pol(x; y) → r, X=r, Y=θ"), kind: "op"},
  {main: ins("−"), shift: ins("Rec(", "Rec", undefined, "Rec(r; θ) → x, X=x, Y=y"), kind: "op"},
  n("0", ins("Ran#", "Ran#", undefined, "Bilangan acak 0–0,999")),
  n("."),
  {main: ins("ᴇ", "×10ˣ", undefined, "Eksponen, mis. 1.5ᴇ8"), shift: ins("mod(", "mod", undefined, "mod(a; b)"), kind: "op"},
  {main: ins("Ans"), shift: ins("%"), kind: "op"},
  {main: cmd("eq", "="), kind: "op"},
];

/** Token yang meneruskan hasil sebelumnya (Casio: tekan + setelah = → Ans+). */
const CHAINS = new Set(["+", "−", "×", "÷", "^", "²", "³", "⁻¹", "!", "%", "ℭ", "℘"]);

const ANGLE_LABEL: Record<AngleMode, string> = {deg: "DEG", rad: "RAD", gra: "GRA"};

type View = "dec" | "dms" | "frac" | "eng";
type Result = {value: number} | {error: string; kind: "Syntax" | "Math"};
type HistoryItem = {toks: Tok[]; value: number; mode: AngleMode};

type Saved = {
  mode: AngleMode;
  fmt: DisplayFormat;
  theme: ThemeKey;
  vars: Vars;
  ans: number;
  history: HistoryItem[];
  /** Rumus tersimpan (CALC), mis. Y=A×B+C. */
  formulas: Tok[][];
};

/** Sedang menanyakan nilai variabel rumus satu per satu (seperti tombol CALC Casio). */
type CalcPrompt = {formula: Tok[]; inputs: VarName[]; idx: number; values: Vars};

const STORE = "falak.calc";

function load(): Saved {
  const base: Saved = {mode: "deg", fmt: {kind: "norm1", digits: 0}, theme: "abu", vars: emptyVars(), ans: 0, history: [], formulas: []};
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? "{}") as Partial<Saved>;
    return {...base, ...s, vars: {...base.vars, ...s.vars}};
  } catch {
    return base;
  }
}

const exprText = (toks: Tok[]) => toks.map((x) => x.v).join("");
const shownExpr = (toks: Tok[]) => toks.map((x) => x.d ?? x.v).join("");
/** Teks polos untuk clipboard: minus ASCII agar bisa ditempel ke aplikasi lain. */
const plain = (s: string) => s.replace(/−/g, "-");

/** Bersihkan teks tempelan: koma desimal (1,5) → titik, buang spasi di ujung & baris baru. */
function cleanPaste(text: string): string {
  let s = text.trim().replace(/\s*\n\s*/g, " ");
  if (s.includes(",") && !s.includes(".") && !/[a-z(]/i.test(s)) {
    s = s.replace(/,/g, ".");
  }
  return s;
}

/** Ubah teks bebas (ketikan/tempelan) menjadi token per karakter. */
const charToks = (s: string): Tok[] => [...s].map((c) => t(c === "*" ? "×" : c === "/" ? "÷" : c === "-" ? "−" : c));

/** Hasil siap tampil di layar sesuai pilihan tampilan. */
function display(value: number, view: View, fmt: DisplayFormat, engShift: number): {shown: Shown | null; text: string} {
  if (view === "dms" && Number.isFinite(value)) {
    const s = toDms(value);
    return {shown: null, text: s};
  }
  if (view === "frac") {
    const f = toFraction(value);
    if (f) {
      return {shown: null, text: `${f[0] < 0 ? "−" : ""}${Math.abs(f[0])}⁄${f[1]}`};
    }
  }
  const shown = view === "eng" ? formatEng(value, engShift) : formatValue(value, fmt);
  return {shown, text: shownText(shown)};
}

/* ───────────── Komponen ───────────── */

export function CalcView() {
  const [saved, setSaved] = useState<Saved>(load);
  const {mode, fmt, theme, vars, ans, history} = saved;
  const patch = useCallback((p: Partial<Saved>) => setSaved((s) => ({...s, ...p})), []);
  useEffect(() => {
    localStorage.setItem(STORE, JSON.stringify(saved));
  }, [saved]);

  const [toks, setToks] = useState<Tok[]>([]);
  const [cursor, setCursor] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [view, setView] = useState<View>("dec");
  const [engShift, setEngShift] = useState(0);
  const [shift, setShift] = useState(false);
  const [alpha, setAlpha] = useState(false);
  const [hyp, setHyp] = useState(false);
  const [pending, setPending] = useState<"sto" | "rcl" | null>(null);
  const [sheet, setSheet] = useState<null | "mode" | "const" | "drg" | "clr" | "theme" | "formula">(null);
  const [prompt, setPrompt] = useState<CalcPrompt | null>(null);
  const [histIdx, setHistIdx] = useState(-1);
  const [copied, setCopied] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const lcd = useRef<HTMLDivElement>(null);

  /** Hasil baru dihitung: tombol berikutnya memulai ekspresi baru. */
  const done = result !== null;

  function evalToks(list: Tok[], v: Vars = vars): Result {
    const nextVars = {...v};
    try {
      const value = evaluate(exprText(list), {mode, ans, vars: nextVars});
      if (JSON.stringify(nextVars) !== JSON.stringify(v)) {
        patch({vars: nextVars});
      }
      return {value};
    } catch (e) {
      return {error: (e as Error).message, kind: e instanceof MathError ? "Math" : "Syntax"};
    }
  }

  function finish(list: Tok[], r: Result, extra: Partial<Saved> = {}) {
    setToks(list);
    setCursor(list.length);
    setResult(r);
    setView("dec");
    setEngShift(0);
    setHistIdx(-1);
    if ("value" in r) {
      patch({ans: r.value, history: [{toks: list, value: r.value, mode}, ...history].slice(0, 50), ...extra});
    }
  }

  function insert(list: Tok[]) {
    if (done) {
      const chain = "value" in result! && CHAINS.has(list[0]?.v);
      const next = chain ? [t("Ans"), ...list] : list;
      setToks(next);
      setCursor(next.length);
      setResult(null);
      return;
    }
    setToks([...toks.slice(0, cursor), ...list, ...toks.slice(cursor)]);
    setCursor(cursor + list.length);
  }

  /** Tombol ° ′ ″: menandai derajat → menit → detik pada angka yang sedang diketik. */
  function dmsMark(): Tok {
    for (let i = cursor - 1; i >= 0; i--) {
      const v = toks[i].v;
      if (v === "°") {
        return t("′");
      }
      if (v === "′") {
        return t("″");
      }
      if (!/^[\d.]$/.test(v)) {
        break;
      }
    }
    return t("°");
  }

  /** Nilai untuk STO / M+: hasil terakhir, atau hitung ekspresi yang sedang diketik. */
  function currentValue(): {value: number; list: Tok[]} | null {
    if (done) {
      return "value" in result! ? {value: result.value, list: toks} : null;
    }
    if (toks.length === 0) {
      return {value: ans, list: [t("Ans")]};
    }
    const r = evalToks(toks);
    if ("value" in r) {
      return {value: r.value, list: toks};
    }
    setResult(r);
    return null;
  }

  /** Simpan rumus (tanpa duplikat), terbaru di atas. */
  function saveFormula(list: Tok[]) {
    const text = exprText(list);
    patch({formulas: [list, ...saved.formulas.filter((f) => exprText(f) !== text)].slice(0, 30)});
  }

  /** Jalankan rumus: tanyakan tiap variabel, atau langsung hitung bila tanpa variabel. */
  function runFormula(list: Tok[]) {
    const {inputs} = formulaVars(exprText(list));
    setSheet(null);
    setMsg("");
    if (inputs.length === 0) {
      const r = evalToks(list);
      if ("value" in r) {
        finish(list, r);
      } else {
        setToks(list);
        setResult(r);
      }
      return;
    }
    setPrompt({formula: list, inputs, idx: 0, values: {...vars}});
    setToks([]);
    setCursor(0);
    setResult(null);
  }

  /** "=" saat menanyakan nilai: kosong = pakai nilai lama. */
  function promptNext(p: CalcPrompt) {
    const name = p.inputs[p.idx];
    let value = p.values[name];
    if (toks.length > 0) {
      const r = evalToks(toks);
      if (!("value" in r)) {
        setResult(r);
        return;
      }
      value = r.value;
    }
    const values = {...p.values, [name]: value};
    setToks([]);
    setCursor(0);
    setResult(null);
    if (p.idx + 1 < p.inputs.length) {
      setPrompt({...p, idx: p.idx + 1, values});
      return;
    }
    setPrompt(null);
    const nextVars = {...values};
    try {
      const v = evaluate(exprText(p.formula), {mode, ans, vars: nextVars});
      finish(p.formula, {value: v}, {vars: nextVars});
    } catch (e) {
      patch({vars: values});
      setToks(p.formula);
      setResult({error: (e as Error).message, kind: e instanceof MathError ? "Math" : "Syntax"});
    }
  }

  function pickVar(name: VarName) {
    if (pending === "sto") {
      const cur = currentValue();
      if (cur) {
        const nextVars = {...vars, [name]: cur.value};
        patch({vars: nextVars});
        finish(cur.list, {value: cur.value});
        setMsg(`${name} = ${shownText(formatValue(cur.value, fmt))}`);
      }
    } else if (pending === "rcl") {
      finish([t(name)], {value: vars[name]});
    } else {
      insert([t(name)]);
    }
    setPending(null);
  }

  function run(c: Cmd) {
    switch (c) {
      case "shift":
        setShift((s) => !s);
        setAlpha(false);
        return;
      case "alpha":
        setAlpha((a) => !a);
        setShift(false);
        return;
      case "hyp":
        setHyp((h) => !h);
        return;
      case "mode":
      case "clr":
      case "const":
      case "drg":
        setSheet(c);
        return;
      case "rcl":
      case "sto":
        setPending((p) => (p === c ? null : c));
        setMsg(c === "sto" ? "STO: pilih variabel A–F, X, Y, M (ALPHA tidak perlu)" : "RCL: pilih variabel");
        return;
      case "sd":
        if (done && "value" in result!) {
          setView((v) => (v === "frac" ? "dec" : "frac"));
        }
        return;
      case "eng":
        if (done && "value" in result!) {
          setEngShift((s) => (view === "eng" ? s - 1 : 0));
          setView("eng");
        }
        return;
      case "dms":
        if (done && "value" in result!) {
          setView((v) => (v === "dms" ? "dec" : "dms"));
        } else {
          insert([dmsMark()]);
        }
        return;
      case "mplus":
      case "mminus": {
        const cur = currentValue();
        if (cur) {
          const m = vars.M + (c === "mplus" ? cur.value : -cur.value);
          finish(cur.list, {value: cur.value}, {vars: {...vars, M: m}});
          setMsg(`M = ${shownText(formatValue(m, fmt))}`);
        }
        return;
      }
      case "del":
        if (done) {
          setResult(null);
          return;
        }
        if (cursor > 0) {
          setToks([...toks.slice(0, cursor - 1), ...toks.slice(cursor)]);
          setCursor(cursor - 1);
        }
        return;
      case "ac":
        setPrompt(null);
        setToks([]);
        setCursor(0);
        setResult(null);
        setHistIdx(-1);
        setMsg("");
        return;
      case "eq":
        if (prompt) {
          promptNext(prompt);
          return;
        }
        if (toks.length === 0) {
          return;
        }
        // Rumus penugasan (Y=A×B+C): simpan, lalu tanyakan nilai variabelnya.
        if (!done && formulaVars(exprText(toks)).target) {
          saveFormula(toks);
          runFormula(toks);
          return;
        }
        {
          const r = evalToks(toks);
          if ("value" in r) {
            finish(toks, r);
          } else {
            setResult(r);
          }
        }
        return;
    }
  }

  function press(k: KeyDef) {
    setMsg("");
    // ALPHA atau STO/RCL menunggu: tombol dengan huruf memakai variabelnya.
    if ((alpha || pending) && k.alpha) {
      setAlpha(false);
      setShift(false);
      pickVar(k.alpha);
      return;
    }
    if (pending && !k.alpha) {
      setPending(null);
    }
    const act = shift && k.shift ? k.shift : k.main;
    if (act.cmd !== "shift") {
      setShift(false);
    }
    if (act.cmd !== "alpha") {
      setAlpha(false);
    }
    if (act.cmd) {
      run(act.cmd);
      return;
    }
    let tok = act.ins!;
    // hyp + sin → sinh, hyp + SHIFT sin → sinh⁻¹.
    const trig = /^(a?)(sin|cos|tan)\($/.exec(tok.v);
    if (hyp && trig) {
      tok = trig[1] ? t(`a${trig[2]}h(`, `${trig[2]}h⁻¹(`) : t(`${trig[2]}h(`);
      setHyp(false);
    }
    insert([tok]);
  }

  function moveCursor(dir: -1 | 1) {
    if (done) {
      setResult(null);
      setCursor(dir < 0 ? toks.length : 0);
      return;
    }
    setCursor((c) => Math.max(0, Math.min(toks.length, c + dir)));
  }

  function recall(dir: -1 | 1) {
    const i = Math.max(-1, Math.min(history.length - 1, histIdx + (dir < 0 ? 1 : -1)));
    setHistIdx(i);
    if (i < 0) {
      run("ac");
      return;
    }
    const h = history[i];
    setToks(h.toks);
    setCursor(h.toks.length);
    setResult({value: h.value});
    setView("dec");
  }

  const pasteText = (raw: string) => {
    const s = cleanPaste(raw);
    if (s) {
      setMsg("");
      if (done) {
        const list = charToks(s);
        setToks(list);
        setCursor(list.length);
        setResult(null);
      } else {
        insert(charToks(s));
      }
    }
  };

  async function paste() {
    try {
      pasteText(await navigator.clipboard.readText());
    } catch {
      setMsg("Peramban menolak akses clipboard; tekan Ctrl+V.");
    }
  }

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(plain(text));
      setCopied(id);
      setMsg("");
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1500);
    } catch {
      setMsg("Gagal menyalin; seleksi hasil lalu tekan Ctrl+C.");
    }
  }

  // Keyboard fisik & tempel (Ctrl+V) saat fokus tidak di kolom isian lain.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  const pasteRef = useRef<(e: ClipboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      if (sheet) {
        if (e.key === "Escape") {
          setSheet(null);
        }
        return;
      }
      const k = e.key;
      const map: Record<string, () => void> = {
        Enter: () => run("eq"),
        "=": () => run("eq"),
        Backspace: () => run("del"),
        Delete: () => run("del"),
        Escape: () => run("ac"),
        ArrowLeft: () => moveCursor(-1),
        ArrowRight: () => moveCursor(1),
        ArrowUp: () => recall(-1),
        ArrowDown: () => recall(1),
      };
      if (map[k]) {
        e.preventDefault();
        map[k]();
      } else if (k.length === 1 && /[0-9.,+\-*/^()!%;a-zA-Z#°′″]/.test(k)) {
        e.preventDefault();
        setMsg("");
        insert(charToks(k === "," ? "." : k));
      }
    };
    pasteRef.current = (e) => {
      e.preventDefault();
      pasteText(e.clipboardData?.getData("text") ?? "");
    };
  });
  useEffect(() => {
    const busy = () => {
      const el = document.activeElement;
      return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;
    };
    const onKey = (e: KeyboardEvent) => !busy() && keyRef.current(e);
    const onPaste = (e: ClipboardEvent) => !busy() && pasteRef.current(e);
    window.addEventListener("keydown", onKey);
    window.addEventListener("paste", onPaste);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("paste", onPaste);
    };
  }, []);

  // Kursor selalu terlihat di baris ekspresi.
  useEffect(() => {
    lcd.current?.querySelector("[data-caret]")?.scrollIntoView({block: "nearest", inline: "nearest"});
  }, [cursor, toks]);

  const out = result && "value" in result ? display(result.value, view, fmt, engShift) : null;
  const th = THEMES[theme];
  const fmtLabel = fmt.kind === "norm1" ? "Norm1" : fmt.kind === "norm2" ? "Norm2" : `${fmt.kind === "fix" ? "Fix" : "Sci"}${fmt.digits}`;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Kalkulator" />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:justify-center">
        <div
          className="relative mx-auto w-full max-w-[26rem] overflow-hidden rounded-[1.75rem] p-3 shadow-xl ring-1 ring-black/20"
          style={{background: th.body}}
        >
          {/* Layar LCD */}
          <div className="overflow-hidden rounded-xl ring-4 ring-black/40">
            <div ref={lcd} className="bg-gradient-to-br from-[#e6efe0] to-[#f3f6ee] px-3 pt-1.5 pb-2 text-[#1d2a1d]">
              <div className="flex h-4 items-center gap-2 text-[10px] font-semibold tracking-wide">
                {shift && <span className="rounded bg-amber-500 px-1 text-white">S</span>}
                {alpha && <span className="rounded bg-rose-500 px-1 text-white">A</span>}
                {hyp && <span>hyp</span>}
                {pending && <span>{pending.toUpperCase()}</span>}
                {vars.M !== 0 && <span>M</span>}
                <span className="ml-auto">{ANGLE_LABEL[mode]}</span>
                <span>{fmtLabel}</span>
              </div>
              <div
                aria-label="Ekspresi"
                className="mt-2 flex h-8 items-center overflow-x-auto font-mono text-xl whitespace-pre [scrollbar-width:none]"
                role="textbox"
              >
                {prompt && <span className="mr-1 font-semibold">{prompt.inputs[prompt.idx]}?</span>}
                {toks.slice(0, cursor).map((x, i) => (
                  <span key={i}>{x.d ?? x.v}</span>
                ))}
                {!done && <span data-caret className="mx-px inline-block h-6 w-0.5 shrink-0 animate-pulse bg-[#1d2a1d]" />}
                {toks.slice(cursor).map((x, i) => (
                  <span key={cursor + i}>{x.d ?? x.v}</span>
                ))}
              </div>
              <output aria-live="polite" className="mt-1 flex min-h-12 items-end justify-end text-right tabular-nums">
                {result && "error" in result ? (
                  <span className="grid">
                    <span className="text-2xl font-semibold">{result.kind} ERROR</span>
                    <span className="text-xs text-[#4b5a4b]">{result.error}</span>
                  </span>
                ) : out ? (
                  <span className="truncate text-4xl font-light select-all">
                    {out.shown ? (
                      <>
                        {out.shown.mantissa.replace(/^-/, "−")}
                        {out.shown.exp !== null && (
                          <>
                            <span className="text-2xl">×10</span>
                            <sup className="text-lg">{String(out.shown.exp).replace("-", "−")}</sup>
                          </>
                        )}
                      </>
                    ) : (
                      out.text
                    )}
                  </span>
                ) : prompt ? (
                  <span className="truncate text-4xl font-light">
                    {shownText(formatValue(prompt.values[prompt.inputs[prompt.idx]], fmt)).replace(/^-/, "−")}
                  </span>
                ) : (
                  !done && toks.length === 0 && <span className="text-4xl font-light">0</span>
                )}
              </output>
            </div>
            <div className="flex items-center gap-1 bg-[#1d232b] px-3 py-1 text-white/80">
              <span className="text-xs font-semibold">
                FALAK <span className="text-kuningan">Calc</span>
              </span>
              {msg && <span className="ml-2 truncate text-[10px] text-amber-300">{msg}</span>}
              <span className="ml-auto" />
              <IconBtn label="Tempel dari clipboard" onClick={paste}>
                <FileArrowDown className="size-4" />
              </IconBtn>
              <IconBtn label="Salin hasil" disabled={!out} onClick={() => out && copy(out.text, "result")}>
                {copied === "result" ? <CopyCheck className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
              </IconBtn>
              <IconBtn label="Rumus tersimpan" onClick={() => setSheet("formula")}>
                <span className="block w-4 text-center font-serif text-sm leading-4 italic">ƒx</span>
              </IconBtn>
              <IconBtn label="Tema warna" onClick={() => setSheet("theme")}>
                <Palette className="size-4" />
              </IconBtn>
            </div>
          </div>

          {/* Tombol */}
          <div className="mt-3 grid grid-cols-6 gap-x-1.5 gap-y-1">
            <div className="col-span-4 grid grid-cols-4 gap-x-1.5 gap-y-1">
              {TOP_LEFT.map((k, i) => (
                <CalcKey key={i} k={k} theme={theme} onPress={press} />
              ))}
            </div>
            <DPad onPress={(d) => (d === "l" ? moveCursor(-1) : d === "r" ? moveCursor(1) : d === "u" ? recall(-1) : d === "d" ? recall(1) : run("eq"))} />
            {TOP.map((k, i) => (
              <CalcKey key={i} k={k} theme={theme} onPress={press} />
            ))}
          </div>
          <div className="mt-2 grid grid-cols-5 gap-x-2 gap-y-1">
            {BOTTOM.map((k, i) => (
              <CalcKey key={i} big k={k} theme={theme} onPress={press} />
            ))}
          </div>

          {sheet && (
            <Sheet onClose={() => setSheet(null)}>
              {sheet === "mode" && (
                <ModeSheet
                  fmt={fmt}
                  mode={mode}
                  onFmt={(f) => {
                    patch({fmt: f});
                    setView("dec");
                  }}
                  onMode={(m) => patch({mode: m})}
                />
              )}
              {sheet === "drg" && (
                <SheetList
                  items={[
                    ["°", "Derajat", "30° = 30 derajat di mode apa pun"],
                    ["ʳ", "Radian", "(π÷2)ʳ = 90°"],
                    ["ᵍ", "Gradian", "100ᵍ = 90°"],
                  ]}
                  title="Penanda satuan sudut"
                  onPick={(v) => {
                    insert([t(v)]);
                    setSheet(null);
                  }}
                />
              )}
              {sheet === "const" && (
                <SheetList
                  items={CONSTANTS.map((c) => [c.sym, c.name, `${c.value}${c.unit ? " " + c.unit : ""}`])}
                  title="Konstanta"
                  onPick={(_, i) => {
                    const c = CONSTANTS[i];
                    insert([t(`(${c.value})`, c.sym)]);
                    setSheet(null);
                  }}
                />
              )}
              {sheet === "clr" && (
                <SheetList
                  items={[
                    ["Memori", "Variabel A–F, X, Y, M dan Ans jadi 0", ""],
                    ["Riwayat", "Hapus riwayat perhitungan", ""],
                    ["Semua", "Memori, riwayat, rumus, dan MODE kembali ke awal", ""],
                  ]}
                  title="CLR: hapus"
                  onPick={(_, i) => {
                    if (i === 0) {
                      patch({vars: emptyVars(), ans: 0});
                    } else if (i === 1) {
                      patch({history: []});
                    } else {
                      patch({vars: emptyVars(), ans: 0, history: [], formulas: [], mode: "deg", fmt: {kind: "norm1", digits: 0}});
                    }
                    run("ac");
                    setSheet(null);
                    setMsg(["Memori dihapus", "Riwayat dihapus", "Semua direset"][i]);
                  }}
                />
              )}
              {sheet === "formula" && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-amber-300">Rumus tersimpan — ketuk untuk menjalankan</p>
                  {saved.formulas.length === 0 ? (
                    <p className="text-sm text-white/70">
                      Belum ada rumus. Ketik rumus di layar, mis. <code>Y=A×B+C</code> (tanda = lewat SHIFT ENG, variabel
                      lewat ALPHA), lalu tekan =. Kalkulator menanyakan nilai A?, B?, C? lalu menyimpan hasilnya ke Y.
                    </p>
                  ) : (
                    <ul className="grid gap-0.5">
                      {saved.formulas.map((f, i) => (
                        <li key={exprText(f)} className="flex items-center gap-1">
                          <button
                            className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left font-mono text-sm hover:bg-white/10"
                            type="button"
                            onClick={() => runFormula(f)}
                          >
                            {shownExpr(f)}
                          </button>
                          <button
                            aria-label={`Hapus rumus ${shownExpr(f)}`}
                            className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
                            type="button"
                            onClick={() => patch({formulas: saved.formulas.filter((_, j) => j !== i)})}
                          >
                            <TrashBin className="size-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {toks.length > 0 && !prompt && !saved.formulas.some((f) => exprText(f) === exprText(toks)) && (
                    <button
                      className="mt-3 w-full rounded-lg bg-amber-400 py-2 text-sm font-semibold text-black hover:bg-amber-300"
                      type="button"
                      onClick={() => {
                        saveFormula(toks);
                        setMsg("Rumus disimpan");
                      }}
                    >
                      Simpan “{shownExpr(toks)}” sebagai rumus
                    </button>
                  )}
                </div>
              )}
              {sheet === "theme" && (
                <div>
                  <p className="mb-3 text-xs font-semibold text-amber-300">Tema warna</p>
                  <div className="flex flex-wrap gap-3">
                    {(Object.keys(THEMES) as ThemeKey[]).map((k) => (
                      <button
                        key={k}
                        aria-pressed={theme === k}
                        className="grid justify-items-center gap-1 text-[11px]"
                        type="button"
                        onClick={() => patch({theme: k})}
                      >
                        <span
                          className={"size-9 rounded-full ring-2 " + (theme === k ? "ring-white" : "ring-transparent")}
                          style={{background: THEMES[k].body}}
                        />
                        {THEMES[k].name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Sheet>
          )}
        </div>

        <div className="grid gap-4">
          <Panel
            title="Riwayat"
            tools={
              history.length > 0 && (
                <button className="text-xs text-muted underline" type="button" onClick={() => patch({history: []})}>
                  Hapus
                </button>
              )
            }
          >
            {history.length === 0 ? (
              <p className="text-sm text-muted">Belum ada perhitungan.</p>
            ) : (
              <ul className="grid max-h-[28rem] gap-1 overflow-y-auto">
                {history.map((h, i) => {
                  const v = shownText(formatValue(h.value, fmt));
                  return (
                    <li key={i} className="group relative">
                      <button
                        aria-label={`Salin hasil ${v}`}
                        className="absolute top-1.5 left-1 rounded-md p-1 text-muted opacity-60 hover:bg-default hover:opacity-100 group-hover:opacity-100"
                        title="Salin hasil"
                        type="button"
                        onClick={() => copy(v, `h${i}`)}
                      >
                        {copied === `h${i}` ? <CopyCheck className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                      </button>
                      <button
                        className="w-full rounded-lg py-1.5 pr-2 pl-8 text-right hover:bg-default/50"
                        title="Pakai lagi ekspresi ini"
                        type="button"
                        onClick={() => {
                          setToks(h.toks);
                          setCursor(h.toks.length);
                          setResult(null);
                          patch({mode: h.mode});
                        }}
                      >
                        <span className="block truncate font-mono text-xs text-muted">
                          {shownExpr(h.toks)} <span>({ANGLE_LABEL[h.mode]})</span>
                        </span>
                        <span className="block font-mono font-semibold tabular-nums">= {v.replace(/^-/, "−")}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
          <Panel title="Petunjuk">
            <ul className="grid list-disc gap-1.5 pl-4 text-xs text-muted">
              <li>
                <b className="text-amber-600">SHIFT</b> memakai fungsi berwarna kuning di atas tombol,{" "}
                <b className="text-rose-600">ALPHA</b> mengetik variabel merah (A–F, X, Y, M).
              </li>
              <li>
                <b>° ′ ″</b>: ketik 23 ° ′ ″ 26 ° ′ ″ untuk 23°26′. Setelah <b>=</b>, tombol ini mengubah hasil desimal ⇔
                derajat-menit-detik. <b>S⇔D</b> mengubah ke pecahan, <b>ENG</b> ke notasi teknik (tekan lagi untuk menggeser pangkat).
              </li>
              <li>
                <b>Rumus</b> (ikon ƒx): ketik <code>Y=A×B+C</code> (= lewat SHIFT ENG) lalu tekan =. Kalkulator menanyakan A?,
                B?, C? (tekan = tanpa angka untuk memakai nilai lama), menyimpan hasil ke Y, dan menyimpan rumusnya.
              </li>
              <li>
                <b>nCr</b>/<b>nPr</b> (SHIFT × / SHIFT ÷): 5 nCr 2 tampil <code>5C2</code> = 10.
              </li>
              <li>
                <b>STO</b> (SHIFT RCL) lalu tombol variabel menyimpan hasil; <b>RCL</b> lalu variabel memanggilnya.{" "}
                <b>M+</b>/<b>M−</b> menambah/mengurangi memori M.
              </li>
              <li>
                Argumen dipisah <b>;</b> (SHIFT <b>)</b>): <code>Pol(3;4)</code>, <code>Rec(5;53)</code>,{" "}
                <code>∫(X²;0;3)</code>, <code>d/dx(sin(X);30)</code>, <code>Σ(X;1;100)</code>, <code>ˣ√(3;8)</code>.
              </li>
              <li>
                Keyboard: angka &amp; operator langsung, Enter = hitung, Backspace = DEL, Esc = AC, ←/→ geser kursor, ↑/↓
                riwayat, Ctrl+V tempel. MODE: satuan sudut DEG/RAD/GRA dan format Norm/Fix/Sci.
              </li>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Bagian kecil ───────────── */

function IconBtn({label, onClick, disabled, children}: {label: string; onClick: () => void; disabled?: boolean; children: ReactNode}) {
  return (
    <button
      aria-label={label}
      className="rounded-md p-1 hover:bg-white/10 disabled:opacity-30"
      disabled={disabled}
      title={label}
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const KIND_CLASS: Record<NonNullable<KeyDef["kind"]>, string> = {
  fn: "text-white text-sm",
  op: "text-white text-xl",
  num: "bg-gradient-to-b from-[#c9ced6] to-[#9aa1ab] text-[#2b2f36] text-xl font-medium",
  del: "bg-gradient-to-b from-[#f08a3c] to-[#d9601a] text-white text-base font-semibold",
  shift: "bg-gradient-to-b from-[#f3c44d] to-[#d9a21c] text-[#3a2a00] text-sm font-semibold",
  alpha: "bg-gradient-to-b from-[#ec7b95] to-[#cf4f6c] text-white text-sm font-semibold",
};

function CalcKey({k, big, theme, onPress}: {k: KeyDef; big?: boolean; theme: ThemeKey; onPress: (k: KeyDef) => void}) {
  const kind = k.kind ?? "fn";
  const dark = kind === "fn" || kind === "op";
  const title = [k.main.title ?? (typeof k.main.label === "string" ? k.main.label : ""), k.shift && `SHIFT: ${typeof k.shift.label === "string" ? k.shift.label : ""}`, k.alpha && `ALPHA: ${k.alpha}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="grid min-w-0">
      <span className="flex h-3.5 items-end justify-center gap-1 text-[9px] leading-none font-semibold whitespace-nowrap">
        {k.shift && <span className="text-amber-400">{k.shift.label}</span>}
        {k.alpha && <span className="text-rose-400">{k.alpha}</span>}
      </span>
      <button
        aria-label={title}
        className={
          "rounded-lg shadow-[0_2px_0_rgba(0,0,0,.45)] transition active:translate-y-px active:shadow-none " +
          (big ? "h-11 " : "h-9 ") +
          KIND_CLASS[kind]
        }
        style={dark ? {background: THEMES[theme].key} : undefined}
        title={title}
        type="button"
        onClick={() => onPress(k)}
      >
        {k.main.label}
      </button>
    </div>
  );
}

function DPad({onPress}: {onPress: (d: "l" | "r" | "u" | "d" | "ok") => void}) {
  const arrow = "absolute grid size-8 place-items-center text-[#5b6170] hover:text-black";
  return (
    <div className="col-span-2 flex items-center justify-center">
      <div className="relative size-[5.5rem] rounded-full bg-gradient-to-b from-[#e4e7ec] to-[#a9afb9] shadow-[0_2px_0_rgba(0,0,0,.45)]">
        <button aria-label="Riwayat sebelumnya" className={arrow + " top-0 left-1/2 -translate-x-1/2"} type="button" onClick={() => onPress("u")}>
          ▲
        </button>
        <button aria-label="Riwayat berikutnya" className={arrow + " bottom-0 left-1/2 -translate-x-1/2"} type="button" onClick={() => onPress("d")}>
          ▼
        </button>
        <button aria-label="Kursor kiri" className={arrow + " top-1/2 left-0 -translate-y-1/2"} type="button" onClick={() => onPress("l")}>
          ◀
        </button>
        <button aria-label="Kursor kanan" className={arrow + " top-1/2 right-0 -translate-y-1/2"} type="button" onClick={() => onPress("r")}>
          ▶
        </button>
        <button
          aria-label="Hitung"
          className="absolute top-1/2 left-1/2 size-8 -translate-1/2 rounded-full bg-[#2f343d] shadow-inner"
          type="button"
          onClick={() => onPress("ok")}
        />
      </div>
    </div>
  );
}

function Sheet({onClose, children}: {onClose: () => void; children: ReactNode}) {
  return (
    <div className="absolute inset-0 z-10 flex items-end bg-black/50" onClick={onClose}>
      <div
        className="max-h-[75%] w-full overflow-y-auto rounded-t-2xl bg-[#2b323c] p-4 text-white shadow-2xl"
        role="dialog"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
        <button className="mt-4 w-full rounded-lg bg-white/10 py-2 text-sm hover:bg-white/20" type="button" onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>
  );
}

function SheetList({title, items, onPick}: {title: string; items: [string, string, string][]; onPick: (v: string, i: number) => void}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-amber-300">{title}</p>
      <ul className="grid gap-0.5">
        {items.map(([v, name, note], i) => (
          <li key={v + i}>
            <button className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-white/10" type="button" onClick={() => onPick(v, i)}>
              <span className="text-sm">
                <b className="font-mono">{v}</b> — {name}
              </span>
              {note && <span className="block font-mono text-xs text-white/60">{note}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Chip({on, onClick, children}: {on: boolean; onClick: () => void; children: ReactNode}) {
  return (
    <button
      aria-pressed={on}
      className={"rounded-lg px-3 py-1.5 text-sm ring-1 " + (on ? "bg-amber-400 font-semibold text-black ring-amber-400" : "ring-white/30 hover:bg-white/10")}
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function ModeSheet({
  mode,
  fmt,
  onMode,
  onFmt,
}: {
  mode: AngleMode;
  fmt: DisplayFormat;
  onMode: (m: AngleMode) => void;
  onFmt: (f: DisplayFormat) => void;
}) {
  return (
    <div className="grid gap-4">
      <div>
        <p className="mb-2 text-xs font-semibold text-amber-300">Satuan sudut</p>
        <div className="flex flex-wrap gap-2">
          {(["deg", "rad", "gra"] as const).map((m) => (
            <Chip key={m} on={mode === m} onClick={() => onMode(m)}>
              {{deg: "Degree", rad: "Radian", gra: "Gradian"}[m]}
            </Chip>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold text-amber-300">Format tampilan</p>
        <div className="flex flex-wrap gap-2">
          <Chip on={fmt.kind === "norm1"} onClick={() => onFmt({kind: "norm1", digits: 0})}>
            Norm 1
          </Chip>
          <Chip on={fmt.kind === "norm2"} onClick={() => onFmt({kind: "norm2", digits: 0})}>
            Norm 2
          </Chip>
          <Chip on={fmt.kind === "fix"} onClick={() => onFmt({kind: "fix", digits: fmt.kind === "fix" ? fmt.digits : 4})}>
            Fix
          </Chip>
          <Chip on={fmt.kind === "sci"} onClick={() => onFmt({kind: "sci", digits: fmt.kind === "sci" ? fmt.digits : 5})}>
            Sci
          </Chip>
        </div>
        <p className="mt-2 text-xs text-white/60">
          Norm 1: notasi ilmiah bila |x| &lt; 0,01 · Norm 2: bila |x| &lt; 10⁻⁹ · Fix: jumlah desimal tetap · Sci: jumlah digit
          signifikan.
        </p>
      </div>
      {(fmt.kind === "fix" || fmt.kind === "sci") && (
        <div>
          <p className="mb-2 text-xs font-semibold text-amber-300">{fmt.kind === "fix" ? "Jumlah desimal" : "Digit signifikan"}</p>
          <div className="flex flex-wrap gap-1.5">
            {(fmt.kind === "fix" ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).map((d) => (
              <Chip key={d} on={fmt.digits === d} onClick={() => onFmt({kind: fmt.kind, digits: d})}>
                {d}
              </Chip>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
