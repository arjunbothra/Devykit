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
  AlarmClock,
  Archive,
  ArrowDownAZ,
  ArrowUpDown,
  AudioWaveform,
  BarChart3,
  Briefcase,
  ChartBar,
  ChartColumn,
  CircleUserRound,
  Clapperboard,
  Code2,
  Droplets,
  Eye,
  EyeOff,
  FileArchive,
  FileAudio,
  FileCode2,
  FileUser,
  FileSearch,
  Film,
  Fingerprint,
  Flame,
  FolderArchive,
  FolderOpen,
  Frame,
  GraduationCap,
  Heading,
  ListMinus,
  ListX,
  MessageSquareText,
  ReceiptText,
  Scale,
  ScanEye,
  Share2,
  ShieldAlert,
  Sigma,
  Signature,
  Text,
  Wallet,
  type LucideIcon,
  Activity,
  AudioLines,
  BadgeDollarSign,
  Cake,
  Coins,
  Columns2,
  Download,
  FileCog,
  FileJson,
  FlipVertical2,
  Fuel,
  Gauge,
  Grid3x3,
  Keyboard,
  Languages,
  LineChart,
  List,
  ListPlus,
  ListTree,
  Megaphone,
  MessageCircle,
  Music,
  Phone,
  PiggyBank,
  Plug,
  ScanText,
  Shuffle,
  SmilePlus,
  Speech,
  Spline,
  Tag,
  WrapText,
  Zap,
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
  | "utilities"
  | "business"
  | "social"
  | "media"
  | "files";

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
  { id: "business", name: "Business", description: "Invoices, receipts and the numbers behind a business.", icon: Briefcase, tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  { id: "social", name: "Social", description: "Captions, character limits and images for every platform.", icon: Share2, tint: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  { id: "media", name: "Media", description: "Trim audio, grab video frames and extract sound.", icon: Film, tint: "bg-red-500/10 text-red-600 dark:text-red-400" },
  { id: "files", name: "Files", description: "Inspect, zip and unzip files locally.", icon: FolderArchive, tint: "bg-slate-500/10 text-slate-600 dark:text-slate-300" },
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
const isZip = (f: File) => /zip/.test(f.type) || f.name.toLowerCase().endsWith(".zip");
const isAudio = (f: File) => f.type.startsWith("audio/") || /\.(mp3|wav|m4a|ogg|flac|aac|opus)$/i.test(f.name);
const isVideo = (f: File) => f.type.startsWith("video/") || /\.(mp4|webm|mov|m4v|mkv)$/i.test(f.name);
const isCsv = (f: File) => f.type === "text/csv" || f.name.toLowerCase().endsWith(".csv");

export const TOOLS: Tool[] = [
  { slug: "study", name: "DevyKit Study", description: "Read, highlight, annotate and draw on your PDF notes. Saved in your browser.", category: "pdf", icon: BookOpen, keywords: ["study", "pdf reader", "highlight", "annotate", "notes", "read", "students", "pen", "bookmark"], accepts: isPdf, featured: true, href: "/study" },
  { slug: "latex-editor", name: "LaTeX Editor", description: "Write LaTeX with highlighting, templates, images and a live PDF preview.", category: "developer", icon: FileCode2, keywords: ["latex", "tex", "overleaf", "pdflatex", "xelatex", "math", "equations", "thesis", "paper", "beamer"], featured: true, href: "/latex" },
  { slug: "resume-builder", name: "ATS Resume Template", description: "A full one-page, ATS-friendly LaTeX resume with editing instructions. Fill it in, compile, download.", category: "business", icon: FileUser, keywords: ["resume", "cv", "ats", "job", "applicant tracking", "template", "curriculum vitae", "latex resume"], featured: true, href: "/latex?template=resume" },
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
  { slug: "remove-duplicate-lines", name: "Remove Duplicate Lines", description: "Keep the first of every repeated line.", category: "text", icon: ListX, keywords: ["duplicate", "dedupe", "unique", "lines"], accepts: isText },
  { slug: "sort-lines", name: "Sort Lines", description: "Alphabetical, natural, by length, or shuffled.", category: "text", icon: ArrowDownAZ, keywords: ["sort", "order", "alphabetical", "lines", "shuffle"], accepts: isText },
  { slug: "remove-empty-lines", name: "Remove Empty Lines", description: "Delete blank and whitespace-only lines.", category: "text", icon: ListMinus, keywords: ["empty", "blank", "lines", "clean"], accepts: isText },
  { slug: "extract-hashtags", name: "Extract Hashtags", description: "Collect every #hashtag and @mention from text.", category: "text", icon: Hash, keywords: ["hashtag", "mention", "extract", "social"], accepts: isText },
  { slug: "extract-numbers", name: "Extract Numbers", description: "Pull every number out of text, with a total.", category: "text", icon: Sigma, keywords: ["numbers", "extract", "sum", "digits"], accepts: isText },
  { slug: "word-frequency", name: "Word Frequency", description: "Count how often each word appears.", category: "text", icon: ChartColumn, keywords: ["frequency", "count", "words", "keywords", "density"], accepts: isText },
  { slug: "invisible-characters", name: "Invisible Character Remover", description: "Find and remove zero-width and hidden characters.", category: "text", icon: EyeOff, keywords: ["invisible", "zero width", "hidden", "unicode", "clean"], accepts: isText },
  { slug: "base32", name: "Base32 Encoder", description: "Encode and decode Base32 (RFC 4648).", category: "developer", icon: Binary, keywords: ["base32", "encode", "decode", "rfc4648"] },
  { slug: "caption-formatter", name: "Caption Formatter", description: "Keep line breaks on Instagram and tidy hashtags.", category: "social", icon: MessageSquareText, keywords: ["caption", "instagram", "line breaks", "hashtags", "linkedin"], featured: true },
  { slug: "thread-splitter", name: "Thread Splitter", description: "Split long text into numbered posts for X or Threads.", category: "social", icon: ListOrdered, keywords: ["thread", "tweet", "x", "split", "threads"] },
  { slug: "profit-margin", name: "Profit Margin Calculator", description: "Margin, markup and profit from cost and price.", category: "business", icon: TrendingUp, keywords: ["profit", "margin", "cost", "price", "gross"] },
  { slug: "markup-calculator", name: "Markup Calculator", description: "Selling price from cost and markup.", category: "business", icon: Percent, keywords: ["markup", "price", "cost", "retail"] },
  { slug: "break-even", name: "Break-even Calculator", description: "Units and revenue needed to cover costs.", category: "business", icon: Scale, keywords: ["break even", "fixed costs", "units", "revenue"] },
  { slug: "vat-calculator", name: "VAT / GST Calculator", description: "Add or remove sales tax from a price.", category: "business", icon: Landmark, keywords: ["vat", "gst", "tax", "sales tax", "net", "gross"] },
  { slug: "bmr-calculator", name: "BMR & Calorie Calculator", description: "Daily calories from your BMR and activity level.", category: "utilities", icon: Flame, keywords: ["bmr", "tdee", "calories", "diet", "health"] },
  { slug: "salary-converter", name: "Salary Converter", description: "Hourly, daily, monthly and yearly pay.", category: "utilities", icon: Wallet, keywords: ["salary", "hourly", "wage", "annual", "pay"] },
  { slug: "unit-converter", name: "Unit Converter", description: "Length, mass, temperature, data and more.", category: "utilities", icon: Ruler, keywords: ["unit", "convert", "length", "weight", "temperature"] },
  { slug: "exif-viewer", name: "EXIF Viewer", description: "See camera, lens, date and GPS data hidden in photos.", category: "images", icon: ScanEye, keywords: ["exif", "metadata", "camera", "gps", "photo info"], accepts: isImage },
  { slug: "batch-image-processor", name: "Batch Image Processor", description: "Resize, convert and rename many images at once.", category: "images", icon: Images, keywords: ["batch", "bulk", "resize", "convert", "rename", "webp"], accepts: isImage, featured: true },
  { slug: "screenshot-beautifier", name: "Screenshot Beautifier", description: "Frame screenshots with a background, shadow and window bar.", category: "images", icon: Frame, keywords: ["screenshot", "mockup", "frame", "beautify", "shadow"], accepts: isImage, featured: true },
  { slug: "image-redactor", name: "Image Redactor", description: "Blur, pixelate or black out parts of an image.", category: "images", icon: ShieldAlert, keywords: ["redact", "blur", "pixelate", "censor", "hide", "privacy"], accepts: isImage },
  { slug: "compress-pdf", name: "Compress PDF", description: "Shrink scanned and image-heavy PDFs.", category: "pdf", icon: FileArchive, keywords: ["compress", "reduce", "shrink", "pdf size", "smaller"], accepts: isPdf, featured: true },
  { slug: "reorder-pdf-pages", name: "Reorder PDF Pages", description: "Drag pages into a new order.", category: "pdf", icon: ArrowUpDown, keywords: ["reorder", "rearrange", "sort pages", "move pages", "organize"], accepts: isPdf },
  { slug: "pdf-to-images", name: "PDF to Images", description: "Turn every page into a PNG or JPG.", category: "pdf", icon: FileImage, keywords: ["pdf to jpg", "pdf to png", "convert", "pages", "export"], accepts: isPdf, featured: true },
  { slug: "sign-pdf", name: "Sign PDF", description: "Draw or type a signature and place it on a page.", category: "pdf", icon: Signature, keywords: ["sign", "signature", "esign", "fill"], accepts: isPdf, featured: true },
  { slug: "pdf-to-text", name: "PDF to Text", description: "Pull all selectable text out of a PDF.", category: "pdf", icon: FileText, keywords: ["extract text", "pdf to txt", "copy", "words"], accepts: isPdf },
  { slug: "csv-analyzer", name: "CSV Analyzer", description: "Column types, stats, blanks and duplicates at a glance.", category: "data", icon: ChartBar, keywords: ["csv", "stats", "analyze", "profile", "columns"], accepts: isCsv },
  { slug: "csv-cleaner", name: "CSV Cleaner", description: "Trim spaces, drop empty and duplicate rows.", category: "data", icon: Sparkles, keywords: ["csv", "clean", "dedupe", "trim", "tidy"], accepts: isCsv },
  { slug: "csv-chart", name: "CSV to Chart", description: "Make a bar, line or pie chart from a CSV.", category: "data", icon: BarChart3, keywords: ["chart", "graph", "csv", "bar", "pie", "line", "plot"], accepts: isCsv },
  { slug: "json-viewer", name: "JSON Tree Viewer", description: "Explore JSON as a collapsible tree and copy paths.", category: "data", icon: FileCode2, keywords: ["json", "tree", "viewer", "explore", "path"], accepts: isJson },
  { slug: "nanoid-generator", name: "Nano ID Generator", description: "Short, URL-safe unique IDs with a custom alphabet.", category: "developer", icon: Fingerprint, keywords: ["nanoid", "id", "unique", "random", "short id"] },
  { slug: "regex-library", name: "Regex Pattern Library", description: "Ready-made patterns for emails, URLs, dates and more.", category: "developer", icon: Regex, keywords: ["regex", "pattern", "cheatsheet", "validate", "email"] },
  { slug: "html-formatter", name: "HTML Formatter", description: "Beautify or minify HTML markup.", category: "developer", icon: Code2, keywords: ["html", "format", "beautify", "minify", "indent"] },
  { slug: "html-to-markdown", name: "HTML to Markdown", description: "Convert HTML into clean Markdown.", category: "developer", icon: Heading, keywords: ["html", "markdown", "convert", "md"] },
  { slug: "type-scale", name: "Type Scale Generator", description: "Harmonious font sizes with CSS variables.", category: "design", icon: Text, keywords: ["typography", "type scale", "font size", "modular scale", "css"] },
  { slug: "color-blindness", name: "Color Blindness Simulator", description: "See images and colours as colour-blind people do.", category: "design", icon: Eye, keywords: ["color blind", "accessibility", "protanopia", "deuteranopia", "a11y"], accepts: isImage },
  { slug: "color-mixer", name: "Color Mixer", description: "Blend two colours and build a step ramp.", category: "design", icon: Droplets, keywords: ["mix", "blend", "color", "ramp", "gradient steps", "oklab"] },
  { slug: "file-inspector", name: "File Inspector", description: "Find a file's real type from its bytes, not its name.", category: "files", icon: FileSearch, keywords: ["file type", "magic bytes", "mime", "detect", "extension"], accepts: (() => true), featured: true },
  { slug: "hex-viewer", name: "Hex Viewer", description: "Browse any file's raw bytes in hex and ASCII.", category: "files", icon: Binary, keywords: ["hex", "binary", "bytes", "dump", "inspect"], accepts: (() => true) },
  { slug: "zip-extractor", name: "ZIP Extractor", description: "Open ZIP files and save what's inside.", category: "files", icon: FolderOpen, keywords: ["unzip", "extract", "zip", "archive", "open"], accepts: isZip, featured: true },
  { slug: "zip-creator", name: "ZIP Creator", description: "Bundle files into a single ZIP.", category: "files", icon: Archive, keywords: ["zip", "compress", "archive", "bundle"] },
  { slug: "scientific-calculator", name: "Scientific Calculator", description: "Trig, logs, powers and factorials with history.", category: "utilities", icon: Calculator, keywords: ["calculator", "scientific", "sin", "cos", "log", "math"], featured: true },
  { slug: "gpa-calculator", name: "GPA Calculator", description: "Term and cumulative GPA on a 4.0 or 10-point scale.", category: "utilities", icon: GraduationCap, keywords: ["gpa", "cgpa", "grades", "college", "students"] },
  { slug: "countdown", name: "Event Countdown", description: "Live countdown to any date and time.", category: "utilities", icon: AlarmClock, keywords: ["countdown", "timer", "event", "days until", "deadline"] },
  { slug: "invoice-generator", name: "Invoice Generator", description: "Create a clean PDF invoice in a minute.", category: "business", icon: ReceiptText, keywords: ["invoice", "bill", "freelance", "pdf", "client"], featured: true },
  { slug: "receipt-generator", name: "Receipt Generator", description: "Make a printable receipt as a PDF.", category: "business", icon: Receipt, keywords: ["receipt", "payment", "pdf", "shop", "sale"] },
  { slug: "social-character-counter", name: "Social Character Counter", description: "Check post length against every platform's limit.", category: "social", icon: MessageSquareText, keywords: ["character count", "twitter", "x", "linkedin", "instagram", "limit"], featured: true },
  { slug: "social-image-resizer", name: "Social Image Resizer", description: "One image, sized for every social network.", category: "social", icon: Scaling, keywords: ["social media", "resize", "instagram", "story", "youtube thumbnail", "og image"], accepts: isImage, featured: true },
  { slug: "profile-picture-maker", name: "Profile Picture Maker", description: "Crop a round or square avatar with a ring.", category: "social", icon: CircleUserRound, keywords: ["avatar", "profile picture", "pfp", "circle crop", "dp"], accepts: isImage },
  { slug: "audio-trimmer", name: "Audio Trimmer", description: "Cut audio, adjust volume and add fades.", category: "media", icon: Scissors, keywords: ["trim", "cut", "audio", "mp3", "ringtone", "fade"], accepts: isAudio, featured: true },
  { slug: "audio-inspector", name: "Audio Inspector", description: "Duration, sample rate, peak and loudness.", category: "media", icon: AudioWaveform, keywords: ["audio", "info", "bitrate", "sample rate", "loudness", "waveform"], accepts: isAudio },
  { slug: "video-frame-extractor", name: "Video Frame Extractor", description: "Save any frame of a video as an image.", category: "media", icon: Clapperboard, keywords: ["video", "frame", "screenshot", "still", "capture"], accepts: isVideo, featured: true },
  { slug: "video-thumbnails", name: "Video Thumbnails", description: "A contact sheet of evenly spaced frames.", category: "media", icon: Film, keywords: ["thumbnails", "contact sheet", "storyboard", "video preview"], accepts: isVideo },
  { slug: "video-to-audio", name: "Extract Audio from Video", description: "Save a video's soundtrack as WAV.", category: "media", icon: FileAudio, keywords: ["video to audio", "extract audio", "mp4 to wav", "soundtrack"], accepts: isVideo },
  { slug: "text-redactor", name: "Text Redactor", description: "Hide emails, phone numbers, keys and names in text.", category: "security", icon: ShieldAlert, keywords: ["redact", "anonymize", "pii", "mask", "privacy", "sanitize"] },
  { slug: "upside-down-text", name: "Upside Down Text", description: "Flip or mirror text: ˙ʇxǝʇ uʍop ǝpısdn", category: "text", icon: FlipVertical2, keywords: ["upside down", "flip text", "mirror", "reverse"] },
  { slug: "rot13", name: "ROT13 & Atbash", description: "Classic letter-shift ciphers, encode and decode.", category: "security", icon: RotateCw, keywords: ["rot13", "rot47", "atbash", "cipher", "encode"] },
  { slug: "text-to-hex", name: "Text to Hex", description: "Convert text to hexadecimal bytes and back.", category: "developer", icon: Binary, keywords: ["hex", "hexadecimal", "bytes", "utf-8", "decode"] },
  { slug: "unicode-inspector", name: "Unicode Inspector", description: "See code points, UTF-8 bytes and entities for each character.", category: "developer", icon: ScanText, keywords: ["unicode", "code point", "utf-8", "character", "emoji"] },
  { slug: "remove-accents", name: "Remove Accents", description: "Strip diacritics: café → cafe.", category: "text", icon: Languages, keywords: ["accents", "diacritics", "ascii", "normalize", "slug"] },
  { slug: "smart-quotes", name: "Smart Quotes", description: "Switch between straight and curly quotes and dashes.", category: "text", icon: Quote, keywords: ["quotes", "curly", "typography", "apostrophe", "em dash"] },
  { slug: "wrap-text", name: "Wrap Text", description: "Wrap lines at a set width.", category: "text", icon: WrapText, keywords: ["wrap", "line width", "columns", "hard wrap"] },
  { slug: "prefix-suffix-lines", name: "Add Prefix / Suffix", description: "Add text to the start or end of every line.", category: "text", icon: ListPlus, keywords: ["prefix", "suffix", "each line", "bullet", "append"] },
  { slug: "shuffle-lines", name: "Shuffle Lines", description: "Randomize the order of lines in a list.", category: "text", icon: Shuffle, keywords: ["shuffle", "random", "randomize", "order", "list"] },
  { slug: "list-converter", name: "List ⇄ Comma Separated", description: "Turn lines into a comma list, or split a list into lines.", category: "text", icon: List, keywords: ["comma separated", "list", "join", "split", "csv"] },
  { slug: "strip-html", name: "Strip HTML Tags", description: "Get plain text out of HTML.", category: "developer", icon: CodeXml, keywords: ["html", "strip tags", "plain text", "clean"] },
  { slug: "remove-emojis", name: "Remove Emojis", description: "Strip emojis from text, or keep only the emojis.", category: "text", icon: SmilePlus, keywords: ["emoji", "remove", "strip", "clean"] },
  { slug: "extract-phone-numbers", name: "Extract Phone Numbers", description: "Pull every phone number out of text.", category: "text", icon: Phone, keywords: ["phone", "numbers", "extract", "contacts"] },
  { slug: "url-parser", name: "URL Parser", description: "Split a URL into host, path, query and parameters.", category: "developer", icon: Link2, keywords: ["url", "parse", "query", "parameters", "host"] },
  { slug: "query-string-json", name: "Query String ⇄ JSON", description: "Convert URL query strings to JSON and back.", category: "developer", icon: Braces, keywords: ["query string", "url params", "json", "search params"] },
  { slug: "env-to-json", name: ".env ⇄ JSON", description: "Convert environment files to JSON and back.", category: "developer", icon: FileCog, keywords: ["env", "dotenv", "environment variables", "json", "config"] },
  { slug: "curl-to-fetch", name: "cURL to Fetch", description: "Turn a curl command into JavaScript fetch code.", category: "developer", icon: Terminal, keywords: ["curl", "fetch", "javascript", "api", "convert"], featured: true },
  { slug: "markdown-toc", name: "Markdown TOC Generator", description: "Build a linked table of contents from headings.", category: "developer", icon: ListTree, keywords: ["markdown", "toc", "table of contents", "readme", "headings"] },
  { slug: "json-to-schema", name: "JSON to JSON Schema", description: "Infer a JSON Schema from sample data.", category: "data", icon: FileJson, keywords: ["json schema", "infer", "validate", "types"] },
  { slug: "csv-to-sql", name: "CSV to SQL", description: "Generate INSERT statements from a CSV.", category: "data", icon: Database, keywords: ["csv", "sql", "insert", "database", "import"] },
  { slug: "json-to-xml", name: "JSON to XML", description: "Convert JSON into XML.", category: "data", icon: FileCode, keywords: ["json", "xml", "convert"] },
  { slug: "sum-numbers", name: "Sum & Average Numbers", description: "Total, average, median and more for a list of numbers.", category: "utilities", icon: Sigma, keywords: ["sum", "average", "total", "median", "statistics", "add numbers"] },
  { slug: "discount-calculator", name: "Discount Calculator", description: "Sale price and savings, including stacked discounts.", category: "business", icon: Tag, keywords: ["discount", "sale", "percent off", "savings", "price"], featured: true },
  { slug: "savings-goal", name: "Savings Goal Calculator", description: "How much to save each month to hit a goal.", category: "utilities", icon: PiggyBank, keywords: ["savings", "goal", "monthly", "save money"] },
  { slug: "roi-calculator", name: "ROI Calculator", description: "Return on investment, total and per year.", category: "business", icon: TrendingUp, keywords: ["roi", "return", "investment", "profit"] },
  { slug: "cagr-calculator", name: "CAGR Calculator", description: "Compound annual growth rate between two values.", category: "business", icon: LineChart, keywords: ["cagr", "growth rate", "annual", "investment"] },
  { slug: "sip-calculator", name: "SIP Calculator", description: "Future value of monthly investments, with step-up.", category: "utilities", icon: Coins, keywords: ["sip", "mutual fund", "monthly investment", "returns", "india"], featured: true },
  { slug: "inflation-calculator", name: "Inflation Calculator", description: "What money will be worth in the future.", category: "utilities", icon: Gauge, keywords: ["inflation", "purchasing power", "future value", "prices"] },
  { slug: "fuel-cost-calculator", name: "Fuel Cost Calculator", description: "Trip fuel cost, per person and round trip.", category: "utilities", icon: Fuel, keywords: ["fuel", "gas", "petrol", "trip cost", "mileage"] },
  { slug: "body-fat-calculator", name: "Body Fat Calculator", description: "Estimate body fat with the US Navy method.", category: "utilities", icon: Activity, keywords: ["body fat", "fitness", "health", "navy method"] },
  { slug: "ideal-weight", name: "Ideal Weight Calculator", description: "Healthy weight range for your height.", category: "utilities", icon: Scale, keywords: ["ideal weight", "healthy weight", "height", "bmi"] },
  { slug: "pace-calculator", name: "Running Pace Calculator", description: "Pace, speed and race-time predictions.", category: "utilities", icon: Timer, keywords: ["pace", "running", "marathon", "5k", "speed"] },
  { slug: "freelance-rate", name: "Freelance Rate Calculator", description: "The hourly rate you need to hit your income.", category: "business", icon: BadgeDollarSign, keywords: ["freelance", "hourly rate", "pricing", "day rate", "consulting"] },
  { slug: "ohms-law", name: "Ohm's Law Calculator", description: "Voltage, current, resistance and power.", category: "utilities", icon: Zap, keywords: ["ohm", "voltage", "current", "resistance", "electronics"] },
  { slug: "cpm-calculator", name: "CPM & Ad Metrics", description: "CPM, CTR, CPC and cost per acquisition.", category: "business", icon: Megaphone, keywords: ["cpm", "ctr", "cpc", "ads", "marketing", "cpa"] },
  { slug: "electricity-cost", name: "Electricity Cost Calculator", description: "Running cost of any device per day, month and year.", category: "utilities", icon: Plug, keywords: ["electricity", "power", "kwh", "energy bill", "watts"] },
  { slug: "download-time", name: "Download Time Calculator", description: "How long a file takes at your connection speed.", category: "files", icon: Download, keywords: ["download", "bandwidth", "mbps", "transfer time"] },
  { slug: "screen-ppi", name: "Screen PPI Calculator", description: "Pixel density and physical size of a display.", category: "design", icon: Monitor, keywords: ["ppi", "dpi", "pixel density", "screen", "monitor"] },
  { slug: "image-to-base64", name: "Image to Base64", description: "Turn an image into a data URI for CSS or HTML.", category: "images", icon: FileImage, keywords: ["base64", "data uri", "embed", "encode image"], accepts: isImage },
  { slug: "image-color-picker", name: "Image Color Picker", description: "Pick exact colours from any pixel of an image.", category: "images", icon: Pipette, keywords: ["color picker", "eyedropper", "hex", "pixel"], accepts: isImage, featured: true },
  { slug: "image-grid-splitter", name: "Image Grid Splitter", description: "Cut an image into a grid of tiles.", category: "social", icon: Grid3x3, keywords: ["grid", "split image", "instagram grid", "tiles", "carousel"], accepts: isImage, featured: true },
  { slug: "n-up-pdf", name: "N-up PDF & Page Resize", description: "Put 2, 4 or more pages on one sheet, or resize pages.", category: "pdf", icon: Columns2, keywords: ["n-up", "pages per sheet", "print", "booklet", "resize pdf", "a4"], accepts: isPdf },
  { slug: "cubic-bezier", name: "Cubic Bezier Editor", description: "Design CSS easing curves and preview them.", category: "design", icon: Spline, keywords: ["cubic bezier", "easing", "animation", "transition", "css"] },
  { slug: "metronome", name: "Metronome", description: "Accurate metronome with tap tempo and accents.", category: "media", icon: Music, keywords: ["metronome", "bpm", "tempo", "music", "practice"], featured: true },
  { slug: "tone-generator", name: "Tone Generator", description: "Play any frequency from 20 Hz to 20 kHz.", category: "media", icon: AudioLines, keywords: ["tone", "frequency", "hz", "sine wave", "speaker test"] },
  { slug: "voice-recorder", name: "Voice Recorder", description: "Record audio from your mic and save it.", category: "media", icon: Mic, keywords: ["voice recorder", "microphone", "record audio", "memo"], featured: true },
  { slug: "age-calculator", name: "Age Calculator", description: "Exact age in years, months, days and more.", category: "utilities", icon: Cake, keywords: ["age", "birthday", "date of birth", "how old"], featured: true },
  { slug: "pomodoro-timer", name: "Pomodoro Timer", description: "Focus sessions and breaks with a gentle chime.", category: "utilities", icon: Clock, keywords: ["pomodoro", "focus", "timer", "study", "productivity"], featured: true },
  { slug: "typing-test", name: "Typing Speed Test", description: "Measure your words per minute and accuracy.", category: "text", icon: Keyboard, keywords: ["typing", "wpm", "speed test", "keyboard", "practice"], featured: true },
  { slug: "text-to-speech", name: "Text to Speech", description: "Read any text aloud with your device's voices.", category: "text", icon: Speech, keywords: ["text to speech", "tts", "read aloud", "voice"], featured: true },
  { slug: "keycode-info", name: "Keycode Info", description: "See event.key, code and keyCode for any key.", category: "developer", icon: Keyboard, keywords: ["keycode", "keyboard event", "event.key", "javascript"] },
  { slug: "meta-tag-generator", name: "Meta Tag Generator", description: "SEO, Open Graph and Twitter tags with live previews.", category: "developer", icon: Code, keywords: ["meta tags", "seo", "open graph", "og", "twitter card"], featured: true },
  { slug: "utm-builder", name: "UTM Link Builder", description: "Campaign tracking links for analytics.", category: "business", icon: Link, keywords: ["utm", "campaign", "tracking", "google analytics", "marketing"] },
  { slug: "whatsapp-link", name: "WhatsApp Link Generator", description: "A wa.me chat link with a pre-filled message.", category: "social", icon: MessageCircle, keywords: ["whatsapp", "wa.me", "chat link", "click to chat"] },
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
