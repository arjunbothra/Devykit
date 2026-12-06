"use client";

import { useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { downloadBlob } from "@/lib/utils";
import { Panel } from "./shared";

type Line = { id: number; desc: string; qty: number; price: number };
const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "CAD", "AUD", "SGD", "AED"];

const isoDay = (plusDays: number) => new Date(Date.now() + plusDays * 864e5).toISOString().slice(0, 10);
const money = (n: number, cur: string) => new Intl.NumberFormat(undefined, { style: "currency", currency: cur }).format(n || 0);
/** Standard PDF fonts only cover Latin-1-ish glyphs; swap anything else for a safe spelling. */
const pdfSafe = (s: string) => s.replace(/₹/g, "Rs. ").replace(/[  ]/g, " ").replace(/[^\x20-\x7e -ÿ€£¥]/g, "?");

function useLines(initial: Line[]) {
  const [lines, setLines] = useState(initial);
  const upd = (id: number, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const add = () => setLines((ls) => [...ls, { id: Date.now(), desc: "", qty: 1, price: 0 }]);
  const remove = (id: number) => setLines((ls) => ls.filter((l) => l.id !== id));
  return { lines, upd, add, remove };
}

function LineEditor({ lines, upd, add, remove, cur }: ReturnType<typeof useLines> & { cur: string }) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_64px_96px_32px] gap-2 px-1 text-xs text-muted"><span>Item</span><span>Qty</span><span>Price</span><span /></div>
      {lines.map((l) => (
        <div key={l.id} className="grid grid-cols-[1fr_64px_96px_32px] gap-2">
          <input className="input" value={l.desc} onChange={(e) => upd(l.id, { desc: e.target.value })} placeholder="Description" />
          <input type="number" min={0} className="input font-mono" value={l.qty} onChange={(e) => upd(l.id, { qty: +e.target.value })} />
          <input type="number" min={0} step={0.01} className="input font-mono" value={l.price} onChange={(e) => upd(l.id, { price: +e.target.value })} aria-label={`Price in ${cur}`} />
          <button className="btn-ghost size-9 px-0" onClick={() => remove(l.id)} aria-label="Remove item"><Trash2 className="size-4" /></button>
        </div>
      ))}
      <button className="btn-secondary h-9" onClick={add}><Plus className="size-4" /> Add item</button>
    </div>
  );
}

// Small PDF drawing helpers
function writer(page: PDFPage, font: PDFFont, bold: PDFFont) {
  const { width } = page.getSize();
  const ink = rgb(0.09, 0.09, 0.11), soft = rgb(0.45, 0.45, 0.5);
  return {
    width,
    text(t: string, x: number, y: number, o: { size?: number; b?: boolean; soft?: boolean; right?: boolean } = {}) {
      const f = o.b ? bold : font, size = o.size ?? 10, s = pdfSafe(t);
      page.drawText(s, { x: o.right ? x - f.widthOfTextAtSize(s, size) : x, y, size, font: f, color: o.soft ? soft : ink });
    },
    lines(t: string, x: number, y: number, size = 10, soft = false) {
      t.split("\n").forEach((ln, i) => this.text(ln, x, y - i * (size + 4), { size, soft }));
      return t.split("\n").length * (size + 4);
    },
    rule(y: number, x1 = 48, x2 = width - 48) { page.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: 0.7, color: rgb(0.85, 0.85, 0.88) }); },
  };
}

// ---------------- Invoice ----------------
export function InvoiceGenerator() {
  const [f, setF] = useState(() => ({ number: "INV-0001", date: isoDay(0), due: isoDay(14), from: "Your Studio\n12 Market Street\nhello@yourstudio.com", to: "Client Name\nClient Company\nclient@email.com", notes: "Thank you for your business. Payment due within 14 days.", tax: 10, discount: 0, cur: "USD" }));
  const L = useLines([{ id: 1, desc: "Website design", qty: 1, price: 1200 }, { id: 2, desc: "Hosting (12 months)", qty: 12, price: 15 }]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const subtotal = L.lines.reduce((s, l) => s + l.qty * l.price, 0);
  const discount = (subtotal * f.discount) / 100;
  const tax = ((subtotal - discount) * f.tax) / 100;
  const total = subtotal - discount + tax;
  const m = (n: number) => money(n, f.cur);

  const pdf = async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595, 842]);
    const w = writer(page, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold));
    const R = w.width - 48;
    w.text("INVOICE", 48, 780, { size: 24, b: true });
    w.text(f.number, R, 788, { size: 11, b: true, right: true });
    w.text(`Issued ${f.date}`, R, 772, { size: 9, soft: true, right: true });
    w.text(`Due ${f.due}`, R, 760, { size: 9, soft: true, right: true });
    w.text("FROM", 48, 720, { size: 8, b: true, soft: true });
    w.lines(f.from, 48, 706);
    w.text("BILL TO", 310, 720, { size: 8, b: true, soft: true });
    w.lines(f.to, 310, 706);
    let y = 610;
    w.text("DESCRIPTION", 48, y, { size: 8, b: true, soft: true });
    w.text("QTY", 360, y, { size: 8, b: true, soft: true, right: true });
    w.text("PRICE", 450, y, { size: 8, b: true, soft: true, right: true });
    w.text("AMOUNT", R, y, { size: 8, b: true, soft: true, right: true });
    w.rule(y - 8);
    y -= 26;
    for (const l of L.lines) {
      w.text(l.desc || "—", 48, y);
      w.text(String(l.qty), 360, y, { right: true });
      w.text(m(l.price), 450, y, { right: true });
      w.text(m(l.qty * l.price), R, y, { right: true });
      y -= 20;
      if (y < 200) break;
    }
    w.rule(y + 8);
    y -= 12;
    const row = (label: string, val: string, b = false) => { w.text(label, 400, y, { soft: !b, b }); w.text(val, R, y, { right: true, b }); y -= 18; };
    row("Subtotal", m(subtotal));
    if (f.discount) row(`Discount (${f.discount}%)`, `-${m(discount)}`);
    if (f.tax) row(`Tax (${f.tax}%)`, m(tax));
    w.rule(y + 10, 400);
    y -= 4;
    w.text("Total", 400, y, { b: true, size: 13 });
    w.text(m(total), R, y, { b: true, size: 13, right: true });
    if (f.notes) { w.text("NOTES", 48, 120, { size: 8, b: true, soft: true }); w.lines(f.notes, 48, 106, 9, true); }
    downloadBlob(new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" }), `${f.number || "invoice"}.pdf`);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
      <div className="space-y-4">
        <Panel title="Details">
          <div className="grid gap-3 sm:grid-cols-4">
            <label><span className="label">Invoice #</span><input className="input" value={f.number} onChange={(e) => set("number", e.target.value)} /></label>
            <label><span className="label">Date</span><input type="date" className="input" value={f.date} onChange={(e) => set("date", e.target.value)} /></label>
            <label><span className="label">Due</span><input type="date" className="input" value={f.due} onChange={(e) => set("due", e.target.value)} /></label>
            <label><span className="label">Currency</span><select className="input" value={f.cur} onChange={(e) => set("cur", e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="sm:col-span-2"><span className="label">From</span><textarea className="textarea h-24" value={f.from} onChange={(e) => set("from", e.target.value)} /></label>
            <label className="sm:col-span-2"><span className="label">Bill to</span><textarea className="textarea h-24" value={f.to} onChange={(e) => set("to", e.target.value)} /></label>
          </div>
        </Panel>
        <Panel title="Items"><LineEditor {...L} cur={f.cur} /></Panel>
        <Panel title="Totals and notes">
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Tax %</span><input type="number" min={0} className="input font-mono" value={f.tax} onChange={(e) => set("tax", +e.target.value)} /></label>
            <label><span className="label">Discount %</span><input type="number" min={0} max={100} className="input font-mono" value={f.discount} onChange={(e) => set("discount", +e.target.value)} /></label>
            <label className="sm:col-span-2"><span className="label">Notes</span><textarea className="textarea h-20" value={f.notes} onChange={(e) => set("notes", e.target.value)} /></label>
          </div>
        </Panel>
      </div>
      <div className="space-y-4 xl:sticky xl:top-20 xl:self-start">
        <div className="rounded-2xl bg-white p-6 text-[13px] text-zinc-900 shadow-xl">
          <div className="flex items-start justify-between"><p className="text-2xl font-bold tracking-tight">INVOICE</p><div className="text-right"><p className="font-semibold">{f.number}</p><p className="text-xs text-zinc-500">Due {f.due}</p></div></div>
          <div className="mt-5 grid grid-cols-2 gap-4 text-xs"><div><p className="font-semibold text-zinc-400">FROM</p><p className="whitespace-pre-line">{f.from}</p></div><div><p className="font-semibold text-zinc-400">BILL TO</p><p className="whitespace-pre-line">{f.to}</p></div></div>
          <table className="mt-5 w-full text-xs"><tbody>{L.lines.map((l) => <tr key={l.id} className="border-b border-zinc-100"><td className="py-1.5">{l.desc || "—"} <span className="text-zinc-400">× {l.qty}</span></td><td className="py-1.5 text-right font-mono">{m(l.qty * l.price)}</td></tr>)}</tbody></table>
          <div className="ml-auto mt-3 w-56 space-y-1 text-xs">
            <div className="flex justify-between text-zinc-500"><span>Subtotal</span><span className="font-mono">{m(subtotal)}</span></div>
            {f.discount > 0 && <div className="flex justify-between text-zinc-500"><span>Discount</span><span className="font-mono">-{m(discount)}</span></div>}
            {f.tax > 0 && <div className="flex justify-between text-zinc-500"><span>Tax</span><span className="font-mono">{m(tax)}</span></div>}
            <div className="flex justify-between border-t border-zinc-200 pt-1.5 text-sm font-bold"><span>Total</span><span className="font-mono">{m(total)}</span></div>
          </div>
        </div>
        <button className="btn-primary h-10 w-full" onClick={pdf}><Download className="size-4" /> Download PDF</button>
        <p className="text-xs text-muted">Nothing is saved or uploaded. Download the PDF before leaving the page.</p>
      </div>
    </div>
  );
}

// ---------------- Receipt ----------------
export function ReceiptGenerator() {
  const [f, setF] = useState(() => ({ store: "Corner Café", address: "21 Baker Lane", number: "R-1042", date: new Date().toISOString().slice(0, 16), method: "Card", tax: 5, cur: "USD", footer: "Thanks for visiting!" }));
  const L = useLines([{ id: 1, desc: "Flat white", qty: 2, price: 4.5 }, { id: 2, desc: "Croissant", qty: 1, price: 3.25 }]);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const subtotal = L.lines.reduce((s, l) => s + l.qty * l.price, 0);
  const tax = (subtotal * f.tax) / 100;
  const m = (n: number) => money(n, f.cur);
  const when = f.date ? new Date(f.date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";

  const pdf = async () => {
    const doc = await PDFDocument.create();
    const H = 260 + L.lines.length * 16;
    const page = doc.addPage([226, H]); // 80 mm thermal-roll width
    const w = writer(page, await doc.embedFont(StandardFonts.Courier), await doc.embedFont(StandardFonts.CourierBold));
    const R = 210, C = 113;
    const center = (t: string, y: number, b = false, size = 9) => w.text(t, C - (pdfSafe(t).length * size * 0.6) / 2, y, { b, size });
    let y = H - 28;
    center(f.store, y, true, 12); y -= 14;
    center(f.address, y); y -= 12;
    center(when, y); y -= 12;
    center(`Receipt ${f.number}`, y); y -= 10;
    w.rule(y, 16, R); y -= 16;
    for (const l of L.lines) { w.text(`${l.qty} x ${l.desc}`.slice(0, 22), 16, y, { size: 9 }); w.text(m(l.qty * l.price), R, y, { size: 9, right: true }); y -= 16; }
    w.rule(y + 6, 16, R); y -= 10;
    w.text("Subtotal", 16, y, { size: 9 }); w.text(m(subtotal), R, y, { size: 9, right: true }); y -= 14;
    if (f.tax) { w.text(`Tax ${f.tax}%`, 16, y, { size: 9 }); w.text(m(tax), R, y, { size: 9, right: true }); y -= 14; }
    w.text("TOTAL", 16, y, { size: 11, b: true }); w.text(m(subtotal + tax), R, y, { size: 11, b: true, right: true }); y -= 16;
    w.text(`Paid by ${f.method}`, 16, y, { size: 9 }); y -= 22;
    center(f.footer, y);
    downloadBlob(new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" }), `${f.number || "receipt"}.pdf`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <Panel title="Receipt">
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Business</span><input className="input" value={f.store} onChange={(e) => set("store", e.target.value)} /></label>
            <label><span className="label">Address</span><input className="input" value={f.address} onChange={(e) => set("address", e.target.value)} /></label>
            <label><span className="label">Receipt #</span><input className="input" value={f.number} onChange={(e) => set("number", e.target.value)} /></label>
            <label><span className="label">Date and time</span><input type="datetime-local" className="input" value={f.date} onChange={(e) => set("date", e.target.value)} /></label>
            <label><span className="label">Paid by</span><select className="input" value={f.method} onChange={(e) => set("method", e.target.value)}>{["Card", "Cash", "UPI", "Bank transfer", "Other"].map((x) => <option key={x}>{x}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-2">
              <label><span className="label">Tax %</span><input type="number" className="input font-mono" value={f.tax} onChange={(e) => set("tax", +e.target.value)} /></label>
              <label><span className="label">Currency</span><select className="input" value={f.cur} onChange={(e) => set("cur", e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
            <label className="sm:col-span-2"><span className="label">Footer</span><input className="input" value={f.footer} onChange={(e) => set("footer", e.target.value)} /></label>
          </div>
        </Panel>
        <Panel title="Items"><LineEditor {...L} cur={f.cur} /></Panel>
      </div>
      <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <div className="mx-auto w-full max-w-72 bg-white px-5 py-6 font-mono text-[12px] text-zinc-900 shadow-xl [clip-path:polygon(0_0,100%_0,100%_100%,95%_98.5%,90%_100%,85%_98.5%,80%_100%,75%_98.5%,70%_100%,65%_98.5%,60%_100%,55%_98.5%,50%_100%,45%_98.5%,40%_100%,35%_98.5%,30%_100%,25%_98.5%,20%_100%,15%_98.5%,10%_100%,5%_98.5%,0_100%)]">
          <p className="text-center text-sm font-bold">{f.store}</p>
          <p className="text-center text-zinc-500">{f.address}</p>
          <p className="text-center text-zinc-500">{when}</p>
          <p className="mb-2 text-center text-zinc-500">Receipt {f.number}</p>
          <div className="border-t border-dashed border-zinc-300 py-2">{L.lines.map((l) => <div key={l.id} className="flex justify-between gap-2"><span className="truncate">{l.qty} × {l.desc}</span><span>{m(l.qty * l.price)}</span></div>)}</div>
          <div className="border-t border-dashed border-zinc-300 pt-2">
            <div className="flex justify-between"><span>Subtotal</span><span>{m(subtotal)}</span></div>
            {f.tax > 0 && <div className="flex justify-between"><span>Tax {f.tax}%</span><span>{m(tax)}</span></div>}
            <div className="flex justify-between text-sm font-bold"><span>TOTAL</span><span>{m(subtotal + tax)}</span></div>
            <p className="text-zinc-500">Paid by {f.method}</p>
          </div>
          <p className="mt-3 text-center text-zinc-500">{f.footer}</p>
        </div>
        <button className="btn-primary h-10 w-full" onClick={pdf}><Download className="size-4" /> Download PDF</button>
      </div>
    </div>
  );
}
