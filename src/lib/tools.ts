import {
  Binary,
  Braces,
  Code,
  Database,
  FileStack,
  FileText,
  FingerprintPattern,
  GitCompare,
  Image as ImageIcon,
  ImageDown,
  KeyRound,
  Palette,
  Pipette,
  QrCode,
  Regex,
  Ruler,
  Scaling,
  Scissors,
  ShieldCheck,
  Type,
  Wrench,
  RefreshCw,
  Hash,
  CaseSensitive,
  TextQuote,
  Link,
  Eraser,
  Link2,
  KeySquare,
  Clock,
  CodeXml,
  Calculator,
  Sheet,
  Blend,
  Layers,
  Images,
  Percent,
  CalendarDays,
  Key,
  RotateCw,
  ShieldOff,
  Contrast,
  SwatchBook,
  RectangleHorizontal,
  Dices,
  Radio,
  AlignLeft,
  AppWindow,
  ArrowLeftRight,
  CaseUpper,
  Columns3,
  Crop,
  Earth,
  FileCode,
  FileImage,
  FileMinus,
  FilePen,
  FileType,
  GlassWater,
  Globe,
  HeartPulse,
  Hourglass,
  ImagePlus,
  Landmark,
  ListChecks,
  ListOrdered,
  Lock,
  LockKeyhole,
  Mail,
  Mic,
  Minimize2,
  Monitor,
  Quote,
  Receipt,
  Repeat,
  Replace,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Square,
  Stamp,
  Table2,
  Terminal,
  Timer,
  TrendingUp,
  BookOpen,
  type LucideIcon,
} from "lucide-react";

export const SITE = {
  name: "DevyKit",
  tagline: "Everyday tools that run entirely in your browser.",
  x: { handle: "@arjunnnnn_b", href: "https://x.com/arjunnnnn_b" },
  coffee: "https://buymeacoffee.com/arjunxbd",
  /**
   * `address` is where mail is actually sent (used in mailto: links).
   * `display` is the address shown on the page.
   */
  email: { address: "growmate.labs@gmail.com", display: "arjunXdb@gmail.com" },
  /**
   * Theme setting.
   * - "glass" (or "dark" / "light"): every visitor always gets this theme, on every
   *   load, and the theme button is hidden.
   * - null: visitors choose with the theme button (Light → Dark → Glass) and their
   *   choice is remembered; new visitors start on Glass.
   */
  forcedTheme: "glass" as "glass" | "dark" | "light" | null,
};

export const THEME_CLASSES = { glass: "dark glass", dark: "dark", light: "" } as const;

/** mailto: link to SITE.email.address, with an optional pre-filled subject. */
export const mailto = (subject?: string) =>
  `mailto:${SITE.email.address}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;

export type CategoryId =
  | "images"
  | "pdf"
  | "data"
  | "developer"
  | "text"
  | "design"
  | "security"
  | "utilities";

export type Category = {
  id: CategoryId;
  name: string;
  description: string;
  icon: LucideIcon;
  /** Tailwind classes for the small icon tile */
  tint: string;
};

export const CATEGORIES: Category[] = [
  { id: "images", name: "Images", description: "Compress, convert and resize images locally.", icon: ImageIcon, tint: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  { id: "pdf", name: "PDF", description: "Merge, split and create PDFs without uploading them.", icon: FileText, tint: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
  { id: "data", name: "Data", description: "Format, validate and explore structured data.", icon: Database, tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  { id: "developer", name: "Developer", description: "Encoders, generators, diffs and testers.", icon: Code, tint: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
  { id: "text", name: "Text", description: "Count, clean and analyze writing.", icon: Type, tint: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  { id: "design", name: "Design", description: "Colors, palettes and conversions.", icon: Palette, tint: "bg-pink-500/10 text-pink-600 dark:text-pink-400" },
  { id: "security", name: "Security", description: "Passwords and secrets, generated on-device.", icon: ShieldCheck, tint: "bg-teal-500/10 text-teal-600 dark:text-teal-400" },
  { id: "utilities", name: "Utilities", description: "Converters and everyday helpers.", icon: Wrench, tint: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
];

export type Tool = {
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  icon: LucideIcon;
  keywords: string[];
  /** File types this tool accepts from the universal drop zone */
  accepts?: (file: File) => boolean;
  featured?: boolean;
  /** Set for tools that live on their own page instead of /tools/[slug]. */
  href?: string;
};

/** Where a tool lives. */
export const toolHref = (t: Pick<Tool, "slug" | "href">) => t.href ?? `/tools/${t.slug}`;

const isImage = (f: File) => f.type.startsWith("image/");
const isPdf = (f: File) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf");
const isJson = (f: File) => f.type === "application/json" || f.name.toLowerCase().endsWith(".json");
const isText = (f: File) => f.type.startsWith("text/") || /\.(txt|md|csv|log)$/i.test(f.name);
const isSvg = (f: File) => f.type === "image/svg+xml" || f.name.toLowerCase().endsWith(".svg");
const isYaml = (f: File) => /\.ya?ml$/i.test(f.name) || isJson(f);
const isXml = (f: File) => /xml/.test(f.type) || /\.(xml|svg|rss|plist)$/i.test(f.name);
const isCsv = (f: File) => f.type === "text/csv" || f.name.toLowerCase().endsWith(".csv");

export const TOOLS: Tool[] = [
  { slug: "study", name: "DevyKit Study", description: "Read, highlight, annotate and draw on your PDF notes. Saved in your browser.", category: "pdf", icon: BookOpen, keywords: ["study", "pdf reader", "highlight", "annotate", "notes", "read", "students", "pen", "bookmark"], accepts: isPdf, featured: true, href: "/study" },
  { slug: "image-compressor", name: "Image Compressor", description: "Shrink images with a live quality preview.", category: "images", icon: ImageDown, keywords: ["compress", "optimize", "jpeg", "webp", "smaller"], accepts: isImage, featured: true },
  { slug: "image-converter", name: "Image Converter", description: "Convert between PNG, JPEG and WebP.", category: "images", icon: RefreshCw, keywords: ["convert", "png", "jpg", "webp", "format"], accepts: isImage, featured: true },
  { slug: "image-resizer", name: "Image Resizer", description: "Resize by pixels or percentage with aspect lock.", category: "images", icon: Scaling, keywords: ["resize", "scale", "dimensions", "width", "height"], accepts: isImage },
  { slug: "merge-pdf", name: "Merge PDF", description: "Combine several PDFs into one, in any order.", category: "pdf", icon: FileStack, keywords: ["combine", "join", "pdf"], accepts: isPdf, featured: true },
  { slug: "split-pdf", name: "Split PDF", description: "Extract page ranges into a new PDF.", category: "pdf", icon: Scissors, keywords: ["extract", "pages", "range", "pdf"], accepts: isPdf, featured: true },
  { slug: "json-formatter", name: "JSON Formatter", description: "Format, validate and minify JSON.", category: "data", icon: Braces, keywords: ["json", "pretty", "beautify", "minify", "validate"], accepts: isJson, featured: true },
  { slug: "regex-tester", name: "Regex Tester", description: "Live matching with capture groups.", category: "developer", icon: Regex, keywords: ["regex", "regexp", "pattern", "match"], featured: true },
  { slug: "diff-checker", name: "Diff Checker", description: "Compare two texts line by line.", category: "developer", icon: GitCompare, keywords: ["diff", "compare", "changes"] },
  { slug: "base64", name: "Base64 Encoder", description: "Encode and decode Base64 text and files.", category: "developer", icon: Binary, keywords: ["base64", "encode", "decode", "data url"] },
  { slug: "uuid-generator", name: "UUID Generator", description: "Generate v4 and time-ordered v7 IDs.", category: "developer", icon: FingerprintPattern, keywords: ["uuid", "guid", "id", "v4", "v7"] },
  { slug: "hash-generator", name: "Hash Generator", description: "SHA-1, SHA-256, SHA-384 and SHA-512.", category: "developer", icon: Hash, keywords: ["hash", "sha", "sha256", "checksum", "digest"] },
  { slug: "word-counter", name: "Word Counter", description: "Words, characters, sentences and reading time.", category: "text", icon: Type, keywords: ["count", "words", "characters", "reading time"], accepts: isText, featured: true },
  { slug: "color-picker", name: "Color Picker", description: "Pick and convert HEX, RGB, HSL and OKLCH.", category: "design", icon: Pipette, keywords: ["color", "hex", "rgb", "hsl", "oklch", "palette"] },
  { slug: "password-generator", name: "Password Generator", description: "Strong random passwords with an entropy meter.", category: "security", icon: KeyRound, keywords: ["password", "random", "secure", "generate"], featured: true },
  { slug: "qr-code-generator", name: "QR Code Generator", description: "QR codes for links, text and Wi-Fi as PNG or SVG.", category: "utilities", icon: QrCode, keywords: ["qr", "code", "barcode", "wifi", "link"], featured: true },
  { slug: "images-to-pdf", name: "Images to PDF", description: "Combine photos and scans into a single PDF.", category: "pdf", icon: Images, keywords: ["jpg to pdf", "png to pdf", "scan", "photos", "pdf"], accepts: isImage },
  { slug: "csv-json", name: "CSV ⇄ JSON", description: "Convert CSV to JSON and back, with a table preview.", category: "data", icon: Sheet, keywords: ["csv", "json", "convert", "table", "spreadsheet"], accepts: (f) => isCsv(f) || isJson(f) },
  { slug: "url-encoder", name: "URL Encoder", description: "Percent-encode, decode and inspect query strings.", category: "developer", icon: Link2, keywords: ["url", "encode", "decode", "query", "percent"] },
  { slug: "jwt-decoder", name: "JWT Decoder", description: "Decode header and claims, check expiry.", category: "developer", icon: KeySquare, keywords: ["jwt", "token", "decode", "claims", "auth"] },
  { slug: "timestamp-converter", name: "Timestamp Converter", description: "Unix time, ISO 8601 and time zones.", category: "developer", icon: Clock, keywords: ["unix", "epoch", "timestamp", "date", "iso"] },
  { slug: "html-entities", name: "HTML Entities", description: "Escape and unescape HTML entities.", category: "developer", icon: CodeXml, keywords: ["html", "entities", "escape", "encode", "decode"] },
  { slug: "number-base", name: "Number Base Converter", description: "Binary, octal, decimal and hex side by side.", category: "developer", icon: Calculator, keywords: ["binary", "hex", "octal", "decimal", "base", "radix"] },
  { slug: "case-converter", name: "Case Converter", description: "camelCase, snake_case, Title Case and more.", category: "text", icon: CaseSensitive, keywords: ["case", "camel", "snake", "kebab", "title", "upper", "lower"], featured: true },
  { slug: "lorem-ipsum", name: "Lorem Ipsum Generator", description: "Placeholder paragraphs, sentences or words.", category: "text", icon: TextQuote, keywords: ["lorem", "ipsum", "placeholder", "dummy text"] },
  { slug: "slug-generator", name: "Slug Generator", description: "Turn titles into clean URL slugs.", category: "text", icon: Link, keywords: ["slug", "url", "permalink", "seo"] },
  { slug: "text-cleaner", name: "Text Cleaner", description: "Trim, dedupe, sort and tidy lines of text.", category: "text", icon: Eraser, keywords: ["clean", "dedupe", "sort", "trim", "lines", "duplicates"], accepts: isText },
  { slug: "gradient-generator", name: "Gradient Generator", description: "Linear, radial and conic CSS gradients.", category: "design", icon: Blend, keywords: ["gradient", "css", "background", "linear", "radial"], featured: true },
  { slug: "shadow-generator", name: "Box Shadow Generator", description: "Layered CSS shadows with a live preview.", category: "design", icon: Layers, keywords: ["shadow", "box-shadow", "css", "elevation"] },
  { slug: "secret-generator", name: "Secret Key Generator", description: "Random keys as hex, Base64 or Base64URL.", category: "security", icon: Key, keywords: ["secret", "key", "api key", "token", "random", "hex"] },
  { slug: "percentage-calculator", name: "Percentage Calculator", description: "Percent of, change between and ratios.", category: "utilities", icon: Percent, keywords: ["percent", "percentage", "discount", "increase", "change"] },
  { slug: "date-calculator", name: "Date Calculator", description: "Days between dates, add or subtract time, age.", category: "utilities", icon: CalendarDays, keywords: ["date", "days between", "age", "add days", "calendar"] },
  { slug: "image-rotator", name: "Rotate & Flip Image", description: "Rotate by 90° steps and flip horizontally or vertically.", category: "images", icon: RotateCw, keywords: ["rotate", "flip", "mirror", "turn", "image"], accepts: isImage },
  { slug: "exif-remover", name: "EXIF Remover", description: "Strip GPS and camera data from photos without re-encoding.", category: "security", icon: ShieldOff, keywords: ["exif", "metadata", "gps", "location", "privacy", "strip"], accepts: isImage, featured: true },
  { slug: "rotate-pdf", name: "Rotate PDF", description: "Turn every page or just the ones you pick.", category: "pdf", icon: RotateCw, keywords: ["rotate", "pdf", "pages", "landscape", "turn"], accepts: isPdf },
  { slug: "contrast-checker", name: "Contrast Checker", description: "WCAG contrast ratio for text and UI colors.", category: "design", icon: Contrast, keywords: ["contrast", "wcag", "accessibility", "a11y", "color"] },
  { slug: "palette-generator", name: "Palette Generator", description: "Color harmonies and shade scales from one color.", category: "design", icon: SwatchBook, keywords: ["palette", "colors", "harmony", "scheme", "shades"] },
  { slug: "aspect-ratio", name: "Aspect Ratio Calculator", description: "Find ratios and scale dimensions proportionally.", category: "utilities", icon: RectangleHorizontal, keywords: ["aspect", "ratio", "16:9", "resize", "dimensions"] },
  { slug: "random-picker", name: "Random Picker", description: "Pick names, numbers, dice rolls or a coin flip.", category: "utilities", icon: Dices, keywords: ["random", "picker", "raffle", "dice", "coin", "shuffle", "number"] },
  { slug: "morse-code", name: "Morse Code Translator", description: "Text to Morse and back, with audio playback.", category: "text", icon: Radio, keywords: ["morse", "code", "translate", "audio"] },
  { slug: "markdown-preview", name: "Markdown Preview", description: "Write Markdown with a live, safe preview and HTML export.", category: "text", icon: FileCode, keywords: ["markdown", "md", "preview", "html", "readme"], accepts: isText, featured: true },
  { slug: "find-replace", name: "Find & Replace", description: "Search and replace text, with regex and case options.", category: "text", icon: Replace, keywords: ["find", "replace", "search", "substitute", "regex"], accepts: isText },
  { slug: "fancy-text", name: "Fancy Text Generator", description: "𝐁𝐨𝐥𝐝, 𝘪𝘵𝘢𝘭𝘪𝘤, 𝓈𝒸𝓇𝒾𝓅𝓉 and more Unicode styles for bios and posts.", category: "text", icon: Sparkles, keywords: ["fancy", "font", "unicode", "bold", "italic", "instagram", "bio"], featured: true },
  { slug: "reverse-text", name: "Reverse Text", description: "Reverse characters, words or lines.", category: "text", icon: ArrowLeftRight, keywords: ["reverse", "backwards", "flip", "mirror"] },
  { slug: "remove-line-breaks", name: "Remove Line Breaks", description: "Join lines into one paragraph or a custom separator.", category: "text", icon: AlignLeft, keywords: ["line breaks", "newlines", "join", "unwrap"] },
  { slug: "add-line-numbers", name: "Add Line Numbers", description: "Number every line with your own format.", category: "text", icon: ListOrdered, keywords: ["line numbers", "number lines", "prefix"] },
  { slug: "text-to-binary", name: "Text to Binary", description: "Convert text to binary, hex or decimal bytes and back.", category: "text", icon: Binary, keywords: ["binary", "text", "hex", "bytes", "ascii", "utf-8"] },
  { slug: "caesar-cipher", name: "Caesar Cipher & ROT13", description: "Shift letters by any amount, or apply ROT13.", category: "text", icon: Lock, keywords: ["caesar", "rot13", "cipher", "shift", "encode"] },
  { slug: "extract-emails", name: "Extract Emails", description: "Pull every email address out of any text.", category: "text", icon: Mail, keywords: ["extract", "email", "addresses", "scrape"], accepts: isText },
  { slug: "extract-urls", name: "Extract URLs", description: "Pull every link out of any text.", category: "text", icon: Globe, keywords: ["extract", "url", "links", "scrape"], accepts: isText },
  { slug: "nato-phonetic", name: "NATO Phonetic Alphabet", description: "Spell text as Alfa, Bravo, Charlie…", category: "text", icon: Mic, keywords: ["nato", "phonetic", "alphabet", "spelling"] },
  { slug: "text-repeater", name: "Text Repeater", description: "Repeat text any number of times with a separator.", category: "text", icon: Repeat, keywords: ["repeat", "duplicate", "multiply", "copy"] },
  { slug: "sql-formatter", name: "SQL Formatter", description: "Format SQL for MySQL, PostgreSQL, SQLite and more.", category: "developer", icon: Database, keywords: ["sql", "format", "beautify", "query", "postgres", "mysql"], featured: true },
  { slug: "yaml-json", name: "YAML ⇄ JSON", description: "Convert between YAML and JSON both ways.", category: "data", icon: Braces, keywords: ["yaml", "yml", "json", "convert", "config"], accepts: isYaml },
  { slug: "json-to-typescript", name: "JSON to TypeScript", description: "Generate TypeScript interfaces from JSON.", category: "developer", icon: FileType, keywords: ["typescript", "ts", "interface", "types", "json"], accepts: isJson, featured: true },
  { slug: "cron-parser", name: "Cron Expression Parser", description: "Explain cron schedules in plain English and list next runs.", category: "developer", icon: Timer, keywords: ["cron", "crontab", "schedule", "job"] },
  { slug: "xml-formatter", name: "XML Formatter", description: "Format, validate and minify XML.", category: "data", icon: Code, keywords: ["xml", "format", "pretty", "validate", "minify"], accepts: isXml },
  { slug: "css-minifier", name: "CSS Minifier & Beautifier", description: "Shrink CSS or make it readable again.", category: "developer", icon: Minimize2, keywords: ["css", "minify", "beautify", "compress", "format"] },
  { slug: "http-status-codes", name: "HTTP Status Codes", description: "Every status code, searchable, with plain explanations.", category: "developer", icon: ListChecks, keywords: ["http", "status", "codes", "404", "500", "reference"] },
  { slug: "user-agent-parser", name: "User Agent Parser", description: "Detect browser, OS, device and engine from a UA string.", category: "developer", icon: Monitor, keywords: ["user agent", "ua", "browser", "device", "os"] },
  { slug: "chmod-calculator", name: "Chmod Calculator", description: "Unix permissions as checkboxes, octal and symbolic.", category: "developer", icon: Terminal, keywords: ["chmod", "permissions", "unix", "linux", "755", "octal"] },
  { slug: "ascii-table", name: "ASCII Table", description: "All 128 ASCII characters with decimal, hex and binary.", category: "developer", icon: Table2, keywords: ["ascii", "table", "characters", "codes", "reference"] },
  { slug: "string-escape", name: "String Escaper", description: "Escape and unescape JSON, JavaScript, Unicode and regex strings.", category: "developer", icon: Quote, keywords: ["escape", "unescape", "string", "json", "unicode", "backslash"] },
  { slug: "markdown-table", name: "Markdown Table Generator", description: "Build Markdown tables in a grid or from CSV.", category: "data", icon: Columns3, keywords: ["markdown", "table", "generator", "csv", "github"] },
  { slug: "image-cropper", name: "Image Cropper", description: "Crop to any area or aspect ratio, then export.", category: "images", icon: Crop, keywords: ["crop", "cut", "trim", "aspect", "image"], accepts: isImage, featured: true },
  { slug: "favicon-generator", name: "Favicon Generator", description: "Make favicon.ico, PNG and Apple touch icons from one image.", category: "images", icon: AppWindow, keywords: ["favicon", "ico", "icon", "apple touch", "pwa"], accepts: isImage },
  { slug: "image-filters", name: "Image Filters", description: "Brightness, contrast, saturation, blur, grayscale and more.", category: "images", icon: SlidersHorizontal, keywords: ["filter", "brightness", "contrast", "grayscale", "sepia", "blur"], accepts: isImage },
  { slug: "color-extractor", name: "Image Color Extractor", description: "Pull the dominant color palette from any image.", category: "images", icon: Pipette, keywords: ["palette", "colors", "extract", "dominant", "image"], accepts: isImage },
  { slug: "svg-to-png", name: "SVG to PNG", description: "Render SVG files to PNG at any size.", category: "images", icon: FileImage, keywords: ["svg", "png", "convert", "rasterize", "vector"], accepts: isSvg },
  { slug: "image-watermark", name: "Image Watermark", description: "Add a text watermark, tiled or in a corner.", category: "images", icon: Stamp, keywords: ["watermark", "text", "overlay", "copyright", "protect"], accepts: isImage },
  { slug: "placeholder-image", name: "Placeholder Image", description: "Create placeholder images with size labels.", category: "images", icon: ImagePlus, keywords: ["placeholder", "dummy", "mockup", "image", "size"] },
  { slug: "delete-pdf-pages", name: "Delete PDF Pages", description: "Remove the pages you don’t need.", category: "pdf", icon: FileMinus, keywords: ["delete", "remove", "pages", "pdf"], accepts: isPdf },
  { slug: "pdf-metadata", name: "PDF Metadata Editor", description: "View and edit title, author, subject and keywords.", category: "pdf", icon: FilePen, keywords: ["metadata", "title", "author", "properties", "pdf"], accepts: isPdf },
  { slug: "watermark-pdf", name: "Watermark PDF", description: "Stamp text across every page of a PDF.", category: "pdf", icon: Stamp, keywords: ["watermark", "stamp", "confidential", "draft", "pdf"], accepts: isPdf },
  { slug: "pdf-page-numbers", name: "Add Page Numbers", description: "Number PDF pages with your own format and position.", category: "pdf", icon: Hash, keywords: ["page numbers", "numbering", "footer", "pdf"], accepts: isPdf },
  { slug: "border-radius", name: "Border Radius Generator", description: "Shape corners visually and copy the CSS.", category: "design", icon: Square, keywords: ["border radius", "corners", "rounded", "css", "blob"] },
  { slug: "css-units", name: "CSS Unit Converter", description: "Convert px, rem, em, pt, vw and %.", category: "design", icon: Ruler, keywords: ["px", "rem", "em", "pt", "css", "units", "convert"] },
  { slug: "glassmorphism", name: "Glassmorphism Generator", description: "Frosted-glass cards with blur, tint and border.", category: "design", icon: GlassWater, keywords: ["glass", "glassmorphism", "blur", "frosted", "css"] },
  { slug: "bcrypt", name: "Bcrypt Generator", description: "Hash passwords with bcrypt and verify hashes.", category: "security", icon: KeyRound, keywords: ["bcrypt", "hash", "password", "verify", "salt"] },
  { slug: "text-encryption", name: "Text Encryption", description: "Encrypt text with a password (AES-256-GCM).", category: "security", icon: LockKeyhole, keywords: ["encrypt", "decrypt", "aes", "password", "secret"], featured: true },
  { slug: "password-strength", name: "Password Strength Checker", description: "See how strong a password is and why. Never sent anywhere.", category: "security", icon: ShieldCheck, keywords: ["password", "strength", "checker", "secure", "entropy"] },
  { slug: "totp-generator", name: "2FA Code Generator", description: "Generate TOTP codes from a 2FA secret, like an authenticator app.", category: "security", icon: Smartphone, keywords: ["2fa", "totp", "otp", "authenticator", "mfa"] },
  { slug: "bmi-calculator", name: "BMI Calculator", description: "Body mass index in metric or imperial units.", category: "utilities", icon: HeartPulse, keywords: ["bmi", "body mass", "weight", "health"] },
  { slug: "loan-calculator", name: "Loan & EMI Calculator", description: "Monthly payment, total interest and amortization.", category: "utilities", icon: Landmark, keywords: ["loan", "emi", "mortgage", "interest", "payment"], featured: true },
  { slug: "compound-interest", name: "Compound Interest", description: "Growth with contributions, year by year.", category: "utilities", icon: TrendingUp, keywords: ["compound", "interest", "savings", "investment", "growth"] },
  { slug: "tip-calculator", name: "Tip Calculator", description: "Split the bill and the tip between friends.", category: "utilities", icon: Receipt, keywords: ["tip", "split", "bill", "restaurant"] },
  { slug: "stopwatch-timer", name: "Stopwatch & Timer", description: "A stopwatch with laps and a countdown timer.", category: "utilities", icon: Hourglass, keywords: ["stopwatch", "timer", "countdown", "laps"] },
  { slug: "time-zone-converter", name: "Time Zone Converter", description: "Compare a time across cities and time zones.", category: "utilities", icon: Earth, keywords: ["time zone", "timezone", "convert", "world clock", "meeting"] },
  { slug: "roman-numerals", name: "Roman Numeral Converter", description: "Convert numbers to Roman numerals and back.", category: "utilities", icon: Landmark, keywords: ["roman", "numerals", "convert", "mcmxc"] },
  { slug: "number-to-words", name: "Number to Words", description: "Spell numbers in words, including cheque-style amounts.", category: "utilities", icon: CaseUpper, keywords: ["number", "words", "spell", "cheque", "amount"] },
  { slug: "unit-converter", name: "Unit Converter", description: "Length, mass, temperature, data and more.", category: "utilities", icon: Ruler, keywords: ["unit", "convert", "length", "weight", "temperature"] },
];

export const getTool = (slug: string) => TOOLS.find((t) => t.slug === slug);
export const getCategory = (id: string) => CATEGORIES.find((c) => c.id === id);
export const toolsIn = (id: CategoryId) => TOOLS.filter((t) => t.category === id);

export function searchTools(query: string): Tool[] {
  const q = query.trim().toLowerCase();
  if (!q) return TOOLS;
  const scored = TOOLS.map((t) => {
    const name = t.name.toLowerCase();
    let score = 0;
    if (name.startsWith(q)) score += 10;
    else if (name.includes(q)) score += 6;
    if (t.keywords.some((k) => k.startsWith(q))) score += 4;
    if (t.description.toLowerCase().includes(q)) score += 2;
    if (t.category.includes(q)) score += 1;
    return { t, score };
  });
  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).map((s) => s.t);
}
