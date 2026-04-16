export function gbParagraph(text: string): string {
  return `<!-- wp:paragraph --><p>${text}</p><!-- /wp:paragraph -->`;
}

export function gbHeading(text: string, level: 2 | 3 | 4 = 2): string {
  return `<!-- wp:heading {"level":${level}} --><h${level}>${text}</h${level}><!-- /wp:heading -->`;
}

export function gbList(items: string[], ordered = false): string {
  const tag = ordered ? "ol" : "ul";
  const attr = ordered ? ` {"ordered":true}` : "";
  const inner = items.map((i) => `<li>${i}</li>`).join("");
  return `<!-- wp:list${attr} --><${tag}>${inner}</${tag}><!-- /wp:list -->`;
}

export function gbQuote(text: string, cite?: string): string {
  const citeHtml = cite ? `<cite>${cite}</cite>` : "";
  return `<!-- wp:quote --><blockquote class="wp-block-quote"><p>${text}</p>${citeHtml}</blockquote><!-- /wp:quote -->`;
}

export function gbButton(text: string, url: string): string {
  return `<!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link" href="${url}">${text}</a></div><!-- /wp:button --></div><!-- /wp:buttons -->`;
}

export function gbSeparator(): string {
  return `<!-- wp:separator --><hr class="wp-block-separator has-alpha-channel-opacity"/><!-- /wp:separator -->`;
}

export function gbTable(head: string[], rows: string[][]): string {
  const headHtml = `<tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>`;
  const bodyHtml = rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("");
  return `<!-- wp:table --><figure class="wp-block-table"><table><thead>${headHtml}</thead><tbody>${bodyHtml}</tbody></table></figure><!-- /wp:table -->`;
}

export function gbColumns(cols: string[]): string {
  const colsHtml = cols
    .map(
      (c) =>
        `<!-- wp:column --><div class="wp-block-column">${c}</div><!-- /wp:column -->`
    )
    .join("");
  return `<!-- wp:columns --><div class="wp-block-columns">${colsHtml}</div><!-- /wp:columns -->`;
}

export function gbHtml(html: string): string {
  return `<!-- wp:html -->${html}<!-- /wp:html -->`;
}

export function gbFaqSchema(faqs: { q: string; a: string }[]): string {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const schemaBlock = gbHtml(
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>`
  );
  const faqBlocks = faqs.map((f) => gbHeading(f.q, 3) + gbParagraph(f.a)).join("");
  return gbHeading("Veelgestelde vragen") + schemaBlock + faqBlocks;
}
