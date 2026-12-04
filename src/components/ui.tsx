"use client";

import {ArrowDownToLine, ChevronDown} from "@gravity-ui/icons";
import {Button, Card, Checkbox, FieldError, Input, Label, ListBox, Select, TextField} from "@heroui/react";
import type {Key} from "@heroui/react";
import Link from "next/link";
import {useState} from "react";
import type {ReactNode} from "react";

import {OrnamentRule} from "@/components/ornaments";
import {tablesToCsv, tablesToXlsx} from "@/lib/export";
import type {ExportTable} from "@/lib/export";

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export type Crumb = {label: string; href?: string};

export function PageHeader({
  title,
  crumbs,
  children,
}: {
  title: string;
  crumbs?: Crumb[];
  children?: ReactNode;
}) {
  return (
    <div className="mb-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {crumbs && crumbs.length > 0 && (
            <nav aria-label="Breadcrumb" className="mb-1 text-sm text-muted">
              {crumbs.map((c, i) => (
                <span key={i}>
                  {i > 0 && <span className="mx-1">/</span>}
                  {c.href ? (
                    <Link className="hover:text-foreground hover:underline" href={c.href}>
                      {c.label}
                    </Link>
                  ) : (
                    <span className="text-foreground">{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}
          <h1 className="font-arabic truncate text-3xl font-bold leading-tight text-malam">{title}</h1>
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
      <OrnamentRule className="mt-3 max-w-md" />
    </div>
  );
}

export function Panel({
  title,
  tools,
  footer,
  children,
  className,
}: {
  title?: ReactNode;
  tools?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={"min-w-0 " + (className ?? "")}>
      {(title || tools) && (
        <Card.Header className="flex flex-row flex-wrap items-center justify-between gap-2">
          {typeof title === "string" ? (
            <Card.Title className="text-base">{title}</Card.Title>
          ) : (
            <div>{title}</div>
          )}
          {tools && <div className="flex flex-wrap items-center gap-2">{tools}</div>}
        </Card.Header>
      )}
      <Card.Content>{children}</Card.Content>
      {footer && <Card.Footer>{footer}</Card.Footer>}
    </Card>
  );
}

/** Teks hasil perhitungan (monospace, bisa di-scroll horizontal). */
export function Output({children}: {children: ReactNode}) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-default/40 p-3 font-mono text-xs leading-relaxed">
      {children}
    </pre>
  );
}

/* ------------------------------------------------------------------ */
/* Aksi                                                                */
/* ------------------------------------------------------------------ */

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Tombol unduh CSV & Excel (+ TXT bila `text` diisi). `tables` boleh fungsi agar data
 * hanya disusun saat tombol ditekan.
 */
export function DownloadButtons({
  filename,
  tables,
  text,
  isDisabled = false,
}: {
  /** Nama file tanpa ekstensi. */
  filename: string;
  tables: ExportTable[] | (() => ExportTable[]);
  text?: string;
  isDisabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const get = () => (typeof tables === "function" ? tables() : tables);

  async function excel() {
    setBusy(true);
    try {
      downloadBlob(await tablesToXlsx(get()), `${filename}.xlsx`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Unduh data">
      <Button
        isDisabled={isDisabled}
        size="sm"
        variant="secondary"
        onPress={() => downloadBlob(new Blob([tablesToCsv(get())], {type: "text/csv;charset=utf-8"}), `${filename}.csv`)}
      >
        <ArrowDownToLine />
        CSV
      </Button>
      <Button isDisabled={isDisabled || busy} size="sm" variant="secondary" onPress={excel}>
        <ArrowDownToLine />
        Excel
      </Button>
      {text !== undefined && (
        <Button
          isDisabled={isDisabled || !text}
          size="sm"
          variant="secondary"
          onPress={() => downloadBlob(new Blob([text], {type: "text/plain;charset=utf-8"}), `${filename}.txt`)}
        >
          <ArrowDownToLine />
          TXT
        </Button>
      )}
    </div>
  );
}

/** Navigasi berupa deretan link (pengganti pagination AdminLTE). */
export function NavLinks({
  links,
}: {
  links: {href: string; label: ReactNode; active?: boolean; title?: string}[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {links.map((l, i) => (
        <Link
          key={i}
          className={
            "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm transition-colors " +
            (l.active
              ? "bg-accent text-accent-foreground"
              : "bg-default/60 text-foreground hover:bg-default")
          }
          href={l.href}
          title={l.title}
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Form field                                                          */
/* ------------------------------------------------------------------ */

function parseNumber(text: string): number | null {
  if (text.trim() === "") {
    return null;
  }
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

export function NumberField({
  label,
  value,
  onChange,
  step = "any",
  className,
  error,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: string;
  className?: string;
  /** Pesan galat; field ditandai tidak valid bila diisi. */
  error?: string;
}) {
  // Simpan teks lokal supaya input sementara seperti "-" atau "1." tidak hilang.
  const [text, setText] = useState(String(value));
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    if (parseNumber(text) !== value) {
      setText(String(value));
    }
  }

  return (
    <TextField
      className={className}
      fullWidth
      isInvalid={Boolean(error)}
      type="number"
      value={text}
      onChange={(t) => {
        setText(t);
        const n = parseNumber(t);
        if (n !== null) {
          setSynced(n);
          onChange(n);
        }
      }}
    >
      <Label>{label}</Label>
      <Input step={step} />
      {error && <FieldError>{error}</FieldError>}
    </TextField>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <TextField className={className} fullWidth value={value} onChange={onChange}>
      <Label>{label}</Label>
      <Input placeholder={placeholder} />
    </TextField>
  );
}

export type Option<T extends string | number> = {id: T; label: string};

export function SelectField<T extends string | number>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
  className?: string;
}) {
  return (
    <Select
      className={className}
      fullWidth
      value={String(value)}
      onChange={(key: Key | null) => {
        const found = options.find((o) => String(o.id) === String(key));
        if (found) {
          onChange(found.id);
        }
      }}
    >
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator>
          <ChevronDown />
        </Select.Indicator>
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((o) => (
            <ListBox.Item key={String(o.id)} id={String(o.id)} textValue={o.label}>
              {o.label}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

export function CheckboxField({
  label,
  isSelected,
  onChange,
}: {
  label: string;
  isSelected: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Checkbox isSelected={isSelected} onChange={onChange}>
      <Checkbox.Content>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        {label}
      </Checkbox.Content>
    </Checkbox>
  );
}
