/**
 * Pure TypeScript, zero-dependency EPUB 3 generator (ZIP store mode with standard CRC-32).
 * Produces valid .epub e-books readable in Apple Books, Kindle, Calibre, Kobo, and Google Play Books.
 */

export interface EpubImageInput {
  bytes: Uint8Array;
  mimeType: string;
  ext: string;
  caption?: string;
}

export interface EpubChapterInput {
  id: string;
  title: string;
  subtitle?: string;
  bodyText: string;
  image?: EpubImageInput;
  imageDataUrl?: string;
}

export interface EpubBookInput {
  identifier: string;
  title: string;
  subtitle?: string;
  author: string;
  language?: string;
  description?: string;
  coverImage?: EpubImageInput;
  chapters: EpubChapterInput[];
}

const encoder = new TextEncoder();

// Precompute standard IEEE 802.3 CRC-32 table
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

export function buildStoredZip(entries: ZipEntry[]): Uint8Array {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const checksum = crc32(data);

    // Local file header (30 bytes + filename)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression: 0 (store)
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0, true); // mod date
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + filename)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((acc, b) => acc + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const output = new Uint8Array(totalLen);
  let cursor = 0;
  for (const part of [...localParts, ...centralParts, eocd]) {
    output.set(part, cursor);
    cursor += part.length;
  }
  return output;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineMarkdownToXhtml(line: string): string {
  let safe = escapeXml(line);
  // Bold **text**
  safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic *text*
  safe = safe.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return safe;
}

function textToXhtmlParagraphs(text: string): string {
  const blocks = text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  if (blocks.length === 0) return '<p></p>';

  return blocks
    .map((block) => {
      if (block.startsWith('### ')) {
        return `<h3>${formatInlineMarkdownToXhtml(block.slice(4))}</h3>`;
      }
      if (block.startsWith('## ')) {
        return `<h2>${formatInlineMarkdownToXhtml(block.slice(3))}</h2>`;
      }
      if (block === '---' || block === '***') {
        return '<hr />';
      }
      const lines = block.split('\n').map((l) => formatInlineMarkdownToXhtml(l));
      return `<p>${lines.join('<br />')}</p>`;
    })
    .join('\n    ');
}

export function generateEpubBlob(book: EpubBookInput): Blob {
  const lang = book.language || 'en';
  const modified = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

  const stylesCss = `body {
  font-family: Georgia, "Times New Roman", serif;
  line-height: 1.7;
  color: #1e293b;
  margin: 1.2em;
}
h1, h2, h3 {
  font-family: system-ui, -apple-system, sans-serif;
  color: #1e1b4b;
  line-height: 1.3;
}
.title-page {
  text-align: center;
  margin-top: 25%;
}
.subtitle {
  color: #475569;
  font-style: italic;
  margin-top: 0.5em;
}
.author {
  margin-top: 2em;
  font-weight: bold;
  letter-spacing: 0.04em;
}
.chapter-sub {
  color: #64748b;
  font-size: 0.9em;
  margin-top: -0.4em;
  margin-bottom: 1.4em;
}
p {
  margin: 0 0 0.95em 0;
}
hr {
  border: 0;
  border-top: 1px solid #cbd5e1;
  margin: 1.5em auto;
  width: 40%;
}
.cover-art {
  max-width: 78%;
  max-height: 460px;
  border-radius: 10px;
  margin: 0 auto 1.4em auto;
  display: block;
}
.chapter-plate {
  margin: 1.1em 0 1.6em 0;
  text-align: center;
}
.chapter-plate img {
  max-width: 100%;
  max-height: 440px;
  border-radius: 8px;
}
.chapter-plate figcaption {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 0.82em;
  color: #64748b;
  margin-top: 0.45em;
  font-style: italic;
}`;

  const imageEntries: { id: string; href: string; mimeType: string; bytes: Uint8Array; isCover?: boolean }[] = [];
  let coverHref: string | null = null;
  if (book.coverImage) {
    coverHref = `images/cover.${book.coverImage.ext}`;
    imageEntries.push({
      id: 'cover-image',
      href: coverHref,
      mimeType: book.coverImage.mimeType,
      bytes: book.coverImage.bytes,
      isCover: true,
    });
  }

  const titleXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${escapeXml(lang)}">
<head>
  <title>${escapeXml(book.title)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body>
  <div class="title-page">
    ${coverHref ? `<img class="cover-art" src="${coverHref}" alt="${escapeXml(book.title)} Cover" />` : ''}
    <h1>${escapeXml(book.title)}</h1>
    ${book.subtitle ? `<p class="subtitle">${escapeXml(book.subtitle)}</p>` : ''}
    <p class="author">By ${escapeXml(book.author)}</p>
    ${book.description ? `<hr /><p>${escapeXml(book.description)}</p>` : ''}
  </div>
</body>
</html>`;

  const chapterFiles = book.chapters.map((ch, idx) => {
    const fileName = `chapter-${String(idx + 1).padStart(2, '0')}.xhtml`;
    let plateHtml = '';
    if (ch.image) {
      const imgHref = `images/ch-${String(idx + 1).padStart(2, '0')}.${ch.image.ext}`;
      imageEntries.push({
        id: `img_ch_${idx + 1}`,
        href: imgHref,
        mimeType: ch.image.mimeType,
        bytes: ch.image.bytes,
      });
      plateHtml = `
  <figure class="chapter-plate">
    <img src="${imgHref}" alt="${escapeXml(ch.image.caption || ch.title)}" />
    ${ch.image.caption ? `<figcaption>${escapeXml(ch.image.caption)}</figcaption>` : ''}
  </figure>`;
    }

    const xhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${escapeXml(lang)}">
<head>
  <title>${escapeXml(ch.title)}</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body>
  <h1>${escapeXml(ch.title)}</h1>
  ${ch.subtitle ? `<p class="chapter-sub">${escapeXml(ch.subtitle)}</p>` : ''}${plateHtml}
  ${textToXhtmlParagraphs(ch.bodyText)}
</body>
</html>`;
    return { id: `ch_${idx + 1}`, fileName, title: ch.title, xhtml };
  });

  const navItems = [
    `<li><a href="title.xhtml">Title Page</a></li>`,
    ...chapterFiles.map((c) => `<li><a href="${c.fileName}">${escapeXml(c.title)}</a></li>`),
  ].join('\n        ');

  const navXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${escapeXml(lang)}">
<head>
  <title>Table of Contents</title>
  <link rel="stylesheet" type="text/css" href="styles.css" />
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Table of Contents</h1>
    <ol>
        ${navItems}
    </ol>
  </nav>
</body>
</html>`;

  const manifestItems = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="css" href="styles.css" media-type="text/css"/>`,
    `<item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>`,
    ...imageEntries.map(
      (img) =>
        `<item id="${img.id}" href="${img.href}" media-type="${img.mimeType}"${
          img.isCover ? ' properties="cover-image"' : ''
        }/>`
    ),
    ...chapterFiles.map(
      (c) => `<item id="${c.id}" href="${c.fileName}" media-type="application/xhtml+xml"/>`
    ),
  ].join('\n    ');

  const spineItems = [
    `<itemref idref="title"/>`,
    ...chapterFiles.map((c) => `<itemref idref="${c.id}"/>`),
  ].join('\n    ');

  const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="pub-id">${escapeXml(book.identifier)}</dc:identifier>
    <dc:title>${escapeXml(book.title)}</dc:title>
    <dc:creator>${escapeXml(book.author)}</dc:creator>
    <dc:language>${escapeXml(lang)}</dc:language>
    <meta property="dcterms:modified">${modified}</meta>
  </metadata>
  <manifest>
    ${manifestItems}
  </manifest>
  <spine>
    ${spineItems}
  </spine>
</package>`;

  // Per EPUB 3 spec, `mimetype` MUST be first and stored uncompressed
  const entries: ZipEntry[] = [
    { name: 'mimetype', data: encoder.encode('application/epub+zip') },
    { name: 'META-INF/container.xml', data: encoder.encode(containerXml) },
    { name: 'OEBPS/content.opf', data: encoder.encode(contentOpf) },
    { name: 'OEBPS/nav.xhtml', data: encoder.encode(navXhtml) },
    { name: 'OEBPS/styles.css', data: encoder.encode(stylesCss) },
    { name: 'OEBPS/title.xhtml', data: encoder.encode(titleXhtml) },
    ...imageEntries.map((img) => ({
      name: `OEBPS/${img.href}`,
      data: img.bytes,
    })),
    ...chapterFiles.map((c) => ({
      name: `OEBPS/${c.fileName}`,
      data: encoder.encode(c.xhtml),
    })),
  ];

  const zipBytes = buildStoredZip(entries);
  const arrayBuffer = zipBytes.buffer.slice(
    zipBytes.byteOffset,
    zipBytes.byteOffset + zipBytes.byteLength
  ) as ArrayBuffer;
  return new Blob([arrayBuffer], { type: 'application/epub+zip' });
}
