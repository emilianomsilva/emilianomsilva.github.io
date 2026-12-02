// Estilo próprio do CV de Emiliano M. Silva.
// As definições estão organizadas na mesma ordem em que aparecem no CV.

// 1. Tema e configurações gerais da página (alinhado ao esquema azul-ardósia e dourado escuro do site).
#let cv-theme = rgb("1E3A5F")
#let cv-gold = rgb("937C00")
#let cv-font-color = rgb("#1C2532")
#let cv-rule = cv-gold.lighten(25%)
#let cv-section-marker-width = 1.50cm
#let cv-section-marker-height = 0.15cm
#let cv-section-marker-gap = 0.25cm
#let cv-entry-gap = 0.65em
#let cv-contact-gap = 0.42em
#let cv-language-gap = 0.35em

#let cv-page(body) = {
  set page(paper: "a4", margin: (top: 2cm, bottom: 2cm, left: 2cm, right: 2cm))
  set text(font: "Latin Modern Sans", size: 11pt, fill: cv-font-color, lang: "en")
  set par(justify: true, leading: 0.65em, spacing: 0.65em)
  body
}

// 2. Cabeçalho: nome, título, contatos e avatar.
#let nome(value) = text(size: 25pt, weight: "regular", fill: cv-theme)[#value]
#let titulo(value) = text(size: 12pt, style: "italic", fill: cv-gold)[#value]

#let cv-icon(path, color: cv-gold) = {
  let svg = read(path).replace("#000000", color.to-hex())
  image(bytes(svg), format: "svg", width: 0.30cm, height: 0.30cm, fit: "contain")
}

#let cv-contact(icon, value, href: none, color: cv-gold) = {
  // Contatos usam entrelinha compacta; cv-contact-gap controla o intervalo entre eles.
  set par(leading: 0pt, spacing: 0pt)
  v(cv-contact-gap)
  grid(columns: (1fr, 0.34cm), column-gutter: 0.12cm, align: (right, top),
    if href == none [#align(right)[#text(size: 10pt)[#value]]]
    else [#align(right)[#link(href)[#text(size: 10pt)[#value]]]],
    cv-icon(icon, color: color)
  )
}

#let endereco(value) = cv-contact("assets/cv-icons/address.svg", value)
#let email(value) = cv-contact("assets/cv-icons/email.svg", value, href: "mailto:" + value)
#let webpage(value) = cv-contact("assets/cv-icons/webpage.svg", value, href: "https://" + value)
#let whatsapp(value, href: none) = cv-contact("assets/cv-icons/whatsapp.svg", value, href: href)
#let linkedin(value) = cv-contact("assets/cv-icons/linkedin.svg", value, href: "https://www.linkedin.com/in/" + value)
#let orcid(value) = cv-contact("assets/cv-icons/orcid.svg", value, href: "https://orcid.org/" + value)

#let cv-header(identity, contacts, photo) = {
  grid(columns: (1fr, 5.8cm, 3cm), rows: (4cm), column-gutter: 0.3cm, align: (left + bottom, bottom, bottom),
    identity,
    block(height: 4cm)[#align(bottom)[#contacts]],
    image(photo, width: 3cm, height: 4cm, fit: "contain")
  )
  v(0.60em)
  line(length: 100%, stroke: (paint: cv-rule, thickness: 0.65pt))
  v(0.30em)
}

// 3. Resumo profissional: título de seção e itens de texto.
#let section(title) = {
  v(0.80em)
  grid(columns: (cv-section-marker-width, 1fr), column-gutter: cv-section-marker-gap, align: (left + horizon, left + horizon),
    rect(width: cv-section-marker-width, height: cv-section-marker-height, fill: cv-gold),
    text(size: 12pt, weight: "regular", fill: cv-theme)[#title]
  )
  v(1em)
}

#let cvitem(body) = { text(size: 11pt)[#body]; v(0.50em) }

// 4. Competências técnicas.
#let expertise-row(category, description) = grid(
  columns: (20%, 1fr), column-gutter: 2em, align: (left, top),
  text(size: 11pt)[#category], text(size: 11pt)[#description]
)

// 5. Entradas de educação, pesquisa, prêmios, docência e experiência profissional.
#let entry(date, title, org, location, body, gap: cv-entry-gap) = {
  grid(columns: (2.5cm, 1fr), column-gutter: 1em,
    align: (left, top),
    text(size: 11pt, fill: cv-theme)[#date],
    [
      #set par(spacing: 0pt)
      #text(weight: "bold")[#title]
      #if org != "" [, #text(style: "italic")[#org]]
      #if location != "" [, #location]
      #if body != "" [\
        #text(size: 11pt)[#body]
      ]
    ]
  )
  v(gap)
}

// 6. Publicações: referências geradas de publications.bib em estilo APA.
#let cv-bibliography() = {
  show bibliography: set par(leading: 0.72em, spacing: 1.3em)
  bibliography("publications.bib", style: "apa", title: none)
}

// 7. Idiomas.
#let language-row(language, proficiency, gap: cv-language-gap) = {
  grid(columns: (2.5cm, 1fr), column-gutter: 1em, align: (left, top),
    text(size: 11pt, weight: "bold")[#language], text(size: 11pt)[#proficiency]
  )
  v(gap)
}
