"use client";

import {Copy, CopyCheck, FileArrowDown} from "@gravity-ui/icons";
import {useMemo, useRef, useState} from "react";

import {PageHeader, Panel} from "@/components/ui";
import {evaluate, formatNumber, toDms} from "@/lib/sci-calc";
import type {AngleMode} from "@/lib/sci-calc";

type Key = {
  label: string;
  /** Teks yang disisipkan; kosong untuk aksi khusus. */
  insert?: string;
  action?: "clear" | "back" | "equals" | "ans";
  kind?: "fn" | "num" | "op" | "eq" | "danger";
  title?: string;
};

const KEYS: Key[] = [
  {label: "sin", insert: "sin(", kind: "fn"},
  {label: "cos", insert: "cos(", kind: "fn"},
  {label: "tan", insert: "tan(", kind: "fn"},
  {label: "(", insert: "(", kind: "fn"},
  {label: ")", insert: ")", kind: "fn"},

  {label: "sin⁻¹", insert: "asin(", kind: "fn", title: "arcsin"},
  {label: "cos⁻¹", insert: "acos(", kind: "fn", title: "arccos"},
  {label: "tan⁻¹", insert: "atan(", kind: "fn", title: "arctan"},
  {label: "xʸ", insert: "^", kind: "fn", title: "pangkat"},
  {label: "√", insert: "√(", kind: "fn", title: "akar kuadrat"},

  {label: "log", insert: "log(", kind: "fn", title: "logaritma basis 10"},
  {label: "ln", insert: "ln(", kind: "fn", title: "logaritma natural"},
  {label: "x²", insert: "^2", kind: "fn"},
  {label: "n!", insert: "!", kind: "fn", title: "faktorial"},
  {label: "°", insert: "°", kind: "fn", title: "tandai sudut dalam derajat"},

  {label: "π", insert: "π", kind: "fn"},
  {label: "e", insert: "e", kind: "fn", title: "bilangan Euler"},
  {label: "1/x", insert: "^-1", kind: "fn", title: "kebalikan"},
  {label: "|x|", insert: "abs(", kind: "fn", title: "nilai mutlak"},
  {label: "AC", action: "clear", kind: "danger", title: "hapus semua (Esc)"},

  {label: "7", insert: "7", kind: "num"},
  {label: "8", insert: "8", kind: "num"},
  {label: "9", insert: "9", kind: "num"},
  {label: "÷", insert: "÷", kind: "op"},
  {label: "⌫", action: "back", kind: "op", title: "hapus satu karakter"},

  {label: "4", insert: "4", kind: "num"},
  {label: "5", insert: "5", kind: "num"},
  {label: "6", insert: "6", kind: "num"},
  {label: "×", insert: "×", kind: "op"},
  {label: "Ans", action: "ans", kind: "op", title: "hasil terakhir"},

  {label: "1", insert: "1", kind: "num"},
  {label: "2", insert: "2", kind: "num"},
  {label: "3", insert: "3", kind: "num"},
  {label: "−", insert: "−", kind: "op"},
  {label: "%", insert: "%", kind: "op", title: "persen"},

  {label: "0", insert: "0", kind: "num"},
  {label: ".", insert: ".", kind: "num"},
  {label: "EXP", insert: "e", kind: "op", title: "×10ⁿ, mis. 1.5e8"},
  {label: "+", insert: "+", kind: "op"},
  {label: "=", action: "equals", kind: "eq", title: "hitung (Enter)"},
];

const KEY_CLASS: Record<NonNullable<Key["kind"]>, string> = {
  fn: "bg-default/60 text-foreground hover:bg-default text-sm",
  num: "bg-surface text-foreground ring-1 ring-separator hover:bg-default/50 text-lg font-medium",
  op: "bg-zamrud/10 text-zamrud hover:bg-zamrud/20 text-lg font-medium",
  eq: "bg-zamrud text-white hover:bg-zamrud/90 text-lg font-semibold",
  danger: "bg-red-500/10 text-red-600 hover:bg-red-500/20 text-sm font-semibold",
};

const CLIP_BTN = "inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-white/85 hover:bg-white/20";

type HistoryItem = {expr: string; result: number; mode: AngleMode};

/** Teks hasil untuk clipboard: minus ASCII agar bisa ditempel ke aplikasi lain. */
const plain = (t: string) => t.replace(/−/g, "-");

/** Bersihkan teks tempelan: koma desimal (1,5) → titik, buang spasi di ujung & baris baru. */
function cleanPaste(text: string): string {
  let t = text.trim().replace(/\s*\n\s*/g, " ");
  if (t.includes(",") && !t.includes(".") && !/[a-z(]/i.test(t)) {
    t = t.replace(/,/g, ".");
  }
  return t;
}

function tryEval(expr: string, mode: AngleMode, ans: number): {value?: number; error?: string} {
  if (!expr.trim()) {
    return {};
  }
  try {
    return {value: evaluate(expr, mode, ans)};
  } catch (e) {
    return {error: (e as Error).message};
  }
}

export function CalcView() {
  const [expr, setExpr] = useState("");
  const [mode, setMode] = useState<AngleMode>("deg");
  const [ans, setAns] = useState(0);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [shown, setShown] = useState<{value?: number; error?: string}>({});
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [clipMsg, setClipMsg] = useState("");

  async function copy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(plain(text));
      setCopied(id);
      setClipMsg("");
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1500);
    } catch {
      setClipMsg("Gagal menyalin; seleksi hasil lalu tekan Ctrl+C.");
    }
  }

  /** Tempelan menggantikan hasil yang baru dihitung, selain itu disisipkan di posisi kursor. */
  function pasteText(raw: string) {
    const text = cleanPaste(raw);
    if (!text) {
      return;
    }
    if (shown.value !== undefined) {
      setExpr(text);
      setShown({});
      focusAt(text.length);
    } else {
      insert(text);
    }
  }

  async function paste() {
    try {
      pasteText(await navigator.clipboard.readText());
      setClipMsg("");
    } catch {
      setClipMsg("Peramban menolak akses clipboard; klik kolom ekspresi lalu tekan Ctrl+V.");
      focusAt(expr.length);
    }
  }

  const preview = useMemo(() => tryEval(expr, mode, ans), [expr, mode, ans]);
  const result = shown.value !== undefined || shown.error ? shown : preview;

  function focusAt(pos: number) {
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(pos, pos);
    });
  }

  function insert(text: string) {
    const el = input.current;
    const start = el?.selectionStart ?? expr.length;
    const end = el?.selectionEnd ?? expr.length;
    setExpr(expr.slice(0, start) + text + expr.slice(end));
    setShown({});
    focusAt(start + text.length);
  }

  function backspace() {
    const el = input.current;
    const start = el?.selectionStart ?? expr.length;
    const end = el?.selectionEnd ?? expr.length;
    if (start !== end) {
      setExpr(expr.slice(0, start) + expr.slice(end));
      focusAt(start);
    } else if (start > 0) {
      setExpr(expr.slice(0, start - 1) + expr.slice(start));
      focusAt(start - 1);
    }
    setShown({});
  }

  function equals() {
    const r = tryEval(expr, mode, ans);
    setShown(r);
    if (r.value !== undefined) {
      setAns(r.value);
      setHistory((h) => [{expr, result: r.value!, mode}, ...h].slice(0, 30));
      setExpr(formatNumber(r.value).replace("−", "-"));
      focusAt(formatNumber(r.value).length);
    }
  }

  function press(k: Key) {
    switch (k.action) {
      case "clear":
        setExpr("");
        setShown({});
        focusAt(0);
        return;
      case "back":
        backspace();
        return;
      case "equals":
        equals();
        return;
      case "ans":
        insert("Ans");
        return;
      default:
        insert(k.insert!);
    }
  }

  const showDms = result.value !== undefined && Number.isFinite(result.value) && !Number.isInteger(result.value);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Kalkulator" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Panel>
          <div className="grid gap-4">
            {/* Layar */}
            <div className="rounded-2xl bg-malam p-4 text-white">
              <div className="mb-2 flex items-center justify-between text-xs">
                <div aria-label="Satuan sudut" className="inline-flex rounded-full bg-white/10 p-0.5" role="radiogroup">
                  {(["deg", "rad"] as const).map((m) => (
                    <button
                      key={m}
                      aria-checked={mode === m}
                      className={
                        "rounded-full px-3 py-1 font-semibold uppercase tracking-wide transition-colors " +
                        (mode === m ? "bg-kuningan text-malam" : "text-white/70 hover:text-white")
                      }
                      role="radio"
                      type="button"
                      onClick={() => {
                        setMode(m);
                        setShown({});
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <span className="text-white/50">Ans = {formatNumber(ans)}</span>
              </div>
              <input
                ref={input}
                aria-label="Ekspresi"
                autoComplete="off"
                className="w-full bg-transparent text-right font-mono text-xl text-white/85 outline-none placeholder:text-white/30"
                inputMode="none"
                placeholder="0"
                spellCheck={false}
                value={expr}
                onChange={(e) => {
                  setExpr(e.target.value);
                  setShown({});
                }}
                onPaste={(e) => {
                  e.preventDefault();
                  pasteText(e.clipboardData.getData("text"));
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "=") {
                    e.preventDefault();
                    equals();
                  } else if (e.key === "Escape") {
                    setExpr("");
                    setShown({});
                  }
                }}
              />
              <output
                aria-live="polite"
                className={
                  "mt-1 block min-h-10 select-all truncate text-right font-mono tabular-nums " +
                  (result.error ? "text-sm text-red-300" : "text-3xl font-semibold")
                }
              >
                {result.error ?? (result.value !== undefined ? formatNumber(result.value) : "")}
              </output>
              {showDms && <p className="select-all text-right font-mono text-sm text-kuningan-muda">{toDms(result.value!)}</p>}
              <div className="mt-3 flex flex-wrap justify-end gap-1.5 text-xs">
                <button className={CLIP_BTN} title="Tempel angka/ekspresi dari clipboard" type="button" onClick={paste}>
                  <FileArrowDown className="size-3.5" />
                  Tempel
                </button>
                {result.value !== undefined && (
                  <button className={CLIP_BTN} title="Salin hasil" type="button" onClick={() => copy(formatNumber(result.value!), "result")}>
                    {copied === "result" ? <CopyCheck className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copied === "result" ? "Tersalin" : "Salin hasil"}
                  </button>
                )}
                {showDms && (
                  <button className={CLIP_BTN} title="Salin hasil derajat-menit-detik" type="button" onClick={() => copy(toDms(result.value!), "dms")}>
                    {copied === "dms" ? <CopyCheck className="size-3.5" /> : <Copy className="size-3.5" />}
                    {copied === "dms" ? "Tersalin" : "Salin DMS"}
                  </button>
                )}
              </div>
              {clipMsg && <p className="mt-1 text-right text-xs text-red-300">{clipMsg}</p>}
            </div>

            {/* Tombol */}
            <div className="grid grid-cols-5 gap-2">
              {KEYS.map((k) => (
                <button
                  key={k.label}
                  aria-label={k.title ?? k.label}
                  className={"h-12 rounded-xl transition-colors active:scale-[0.97] " + KEY_CLASS[k.kind ?? "fn"]}
                  title={k.title}
                  type="button"
                  onClick={() => press(k)}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">
              Bisa diketik langsung dengan keyboard: Enter untuk menghitung, Esc untuk menghapus. Contoh:{" "}
              <code>sin(23.44)·cos 30</code>, <code>2^10</code>, <code>√(2)</code>, <code>5!</code>. Mode DEG/RAD berlaku untuk
              trigonometri; tanda <code>°</code> selalu berarti derajat. Hasil desimal juga ditampilkan dalam derajat-menit-detik. Tombol Salin/Tempel (atau Ctrl+C/Ctrl+V) untuk memindahkan
              angka dari dan ke aplikasi lain.
            </p>
          </div>
        </Panel>

        <Panel
          title="Riwayat"
          tools={
            history.length > 0 && (
              <button className="text-xs text-muted underline" type="button" onClick={() => setHistory([])}>
                Hapus
              </button>
            )
          }
        >
          {history.length === 0 ? (
            <p className="text-sm text-muted">Belum ada perhitungan.</p>
          ) : (
            <ul className="grid gap-1">
              {history.map((h, i) => (
                <li key={i} className="group relative">
                  <button
                    aria-label={`Salin hasil ${formatNumber(h.result)}`}
                    className="absolute top-1.5 left-1 rounded-md p-1 text-muted opacity-60 hover:bg-default hover:opacity-100 group-hover:opacity-100"
                    title="Salin hasil"
                    type="button"
                    onClick={() => copy(formatNumber(h.result), `h${i}`)}
                  >
                    {copied === `h${i}` ? <CopyCheck className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
                  </button>
                  <button
                    className="w-full rounded-lg py-1.5 pr-2 pl-8 text-right hover:bg-default/50"
                    title="Pakai lagi ekspresi ini"
                    type="button"
                    onClick={() => {
                      setExpr(h.expr);
                      setMode(h.mode);
                      setShown({});
                      focusAt(h.expr.length);
                    }}
                  >
                    <span className="block truncate font-mono text-xs text-muted">
                      {h.expr} <span className="uppercase">({h.mode})</span>
                    </span>
                    <span className="block font-mono font-semibold tabular-nums">= {formatNumber(h.result)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
