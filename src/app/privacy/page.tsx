import type { Metadata } from "next";
import Link from "next/link";
import { CloudOff, Database, FileLock2, Gauge, HardDrive, Heart, MessageCircle, Network, Wifi } from "lucide-react";
import { SITE, mailto } from "@/lib/tools";
import { Capabilities, LocalData } from "@/components/PrivacyLive";

export const metadata: Metadata = {
  title: "Privacy Center",
  description: `How ${SITE.name} handles your files: processed in your browser, never uploaded, no account, no tracking.`,
};

const PILLARS = [
  { icon: FileLock2, title: "No uploads", body: "Files are processed in this tab." },
  { icon: CloudOff, title: "No account", body: "Nothing to sign up for." },
  { icon: Gauge, title: "No analytics", body: "No trackers, no cookies." },
  { icon: HardDrive, title: "Erasable", body: "Clear local data any time." },
];

function Section({ id, icon: Icon, title, children }: { id: string; icon: typeof Network; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-border py-10">
      <h2 className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-muted">
        <Icon className="size-4 text-accent" /> {title}
      </h2>
      <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-fg/85 [&_strong]:font-medium [&_strong]:text-fg">{children}</div>
    </section>
  );
}

const TOC = [
  ["files", "Your files"],
  ["network", "Network"],
  ["storage", "Stored on this device"],
  ["capabilities", "Browser capabilities"],
  ["limits", "Limitations"],
  ["analytics", "Analytics"],
  ["support", "Support"],
  ["questions", "Questions"],
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_200px] lg:py-16">
      <article className="min-w-0 max-w-3xl">
        <p className="chip w-fit">Privacy Center</p>
        <h1 className="mt-4 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
          Your files <span className="bg-gradient-to-r from-accent to-fuchsia-500 bg-clip-text text-transparent">stay here.</span>
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">
          Every {SITE.name} tool runs inside your browser. Nothing you open is uploaded for processing, no account is needed, and the
          little that is remembered lives in this browser, where you can erase it at any time.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.title} className="card p-4">
              <p.icon className="size-4 text-accent" />
              <p className="mt-3 text-sm font-medium">{p.title}</p>
              <p className="mt-0.5 text-xs text-muted">{p.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10">
          <Section id="files" icon={FileLock2} title="What happens to your files">
            <p>
              When you choose or drop a file, your browser gives this page read access to <strong>that file only</strong>. Tools read it
              into memory and process it with JavaScript, the Canvas API, the Web Crypto API and open-source libraries (pdf-lib to
              edit PDFs, Mozilla’s pdf.js to show page previews), all running on your device.
            </p>
            <p>
              Results are created as local files in memory and saved through your browser’s normal download. {SITE.name} has{" "}
              <strong>no API routes, no server functions and no third-party trackers</strong>. When you leave or reload the page, the
              file contents are gone from memory. The one exception is DevyKit Study, which keeps the PDFs you open there so you can come
              back to them. They are stored in this browser only (see below).
            </p>
          </Section>

          <Section id="network" icon={Network} title="What the network is used for">
            <p>
              The only requests are for {SITE.name}’s own code, styles, fonts and images, served by the host that serves this site, the
              same as any website. Fonts are self-hosted, so no font service sees your visit. The PDF preview engine and its helper
              files are served from this site too, and only load the first time you preview a PDF.
            </p>
            <p>
              The X, Buy Me a Coffee and sponsor links are ordinary links. Nothing from those sites loads unless you click them. Sponsor
              logos are served from this site, not from the sponsor.
            </p>
          </Section>

          <Section id="storage" icon={Database} title="What is stored on this device">
            <p>
              {SITE.name} keeps three small conveniences in your browser’s local storage. The regular tools <strong>never store your files</strong>.
              DevyKit Study is the one place that does: it saves the PDFs you study and your annotations in this browser’s IndexedDB so
              you can resume later. Nothing is synced or uploaded, and you can remove a document from the Study library or erase
              everything below.
            </p>
            <LocalData />
            <p className="text-sm text-muted">Clearing site data in your browser settings removes all of this too.</p>
          </Section>

          <Section id="capabilities" icon={Wifi} title="Browser capabilities">
            <p>Some tools rely on features that differ between browsers. Here is what yours supports:</p>
            <Capabilities />
          </Section>

          <Section id="limits" icon={Gauge} title="Limitations">
            <ul className="list-disc space-y-2 pl-5 marker:text-muted">
              <li>Browsers limit memory per tab. Very large images or PDFs can exceed it. If that happens the tool shows an error and nothing is lost.</li>
              <li>Some formats, like HEIC photos or password-protected PDFs, can’t be opened by every browser.</li>
              <li>Image tools re-encode through Canvas, which drops metadata such as EXIF and GPS. The EXIF Remover is the exception: it strips metadata without re-encoding.</li>
              <li>The JWT Decoder only decodes tokens. It doesn’t verify signatures.</li>
              <li>A tool that’s already open keeps working if your connection drops. Opening a different tool needs the network to load its code.</li>
            </ul>
          </Section>

          <Section id="analytics" icon={Gauge} title="Analytics">
            <p>
              {SITE.name} doesn’t run analytics, set cookies or use tracking pixels. The hosting provider may keep standard server logs
              (such as IP address and requested page) for security and reliability, as every web host does. Those logs never include
              your files or anything you type into a tool.
            </p>
          </Section>

          <Section id="support" icon={Heart} title="Support">
            <p>
              {SITE.name} is free. If it helps you, you can{" "}
              <a href={SITE.coffee} target="_blank" rel="noopener" className="font-medium text-accent hover:underline">buy me a coffee</a>. That’s a
              plain link to Buy Me a Coffee, and nothing from their site loads unless you click it.
            </p>
          </Section>

          <Section id="questions" icon={MessageCircle} title="Questions">
            <p>
              Questions about privacy or how a tool handles your files? Email{" "}
              <a href={mailto(`${SITE.name} privacy question`)} className="font-medium text-accent hover:underline">{SITE.email.display}</a>, message{" "}
              <a href={SITE.x.href} target="_blank" rel="noopener" className="font-medium text-accent hover:underline">{SITE.x.handle}</a> on X,
              or see the <Link href="/contact" className="font-medium text-accent hover:underline">contact page</Link>.
            </p>
          </Section>
        </div>
      </article>

      <nav className="hidden lg:block" aria-label="On this page">
        <div className="sticky top-24 space-y-1 text-sm">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted">On this page</p>
          {TOC.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="block rounded-md px-2 py-1 text-muted hover:bg-surface-2 hover:text-fg">{label}</a>
          ))}
        </div>
      </nav>
    </div>
  );
}
