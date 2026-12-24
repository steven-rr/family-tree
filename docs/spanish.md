# English and Spanish

The site opens in Spanish when the visitor's phone or browser is set to
Spanish, and in English otherwise. The button at the top right (it reads
"Español" on the English site and "English" on the Spanish one) switches, and
the site remembers that choice on that phone.

## Where the words live

- Buttons, headings, the correction form and its messages:
  `src/i18n/strings.js`, one English table and one Spanish table with the same
  keys.
- Each person's write-up: `src/data/people.json`. `bio` is the English one and
  `bioEs`, on the next line, is the Spanish one.

## Rules of thumb

- Names are never translated. They show exactly as stored, in both languages.
  The one exception is the placeholder first name `Unknown`, which shows as
  Desconocido or Desconocida on the Spanish site.
- When you change a `bio`, change its `bioEs` too. If you can't right away,
  delete that person's `bioEs` line: the Spanish site then shows the English
  write-up for that person instead of an out-of-date Spanish one.
- A new person without `bioEs` is fine. They show with the English write-up.
- The email a correction sends is always in English, because Steven reads it.
  The note inside is whatever the relative typed.

## Checking

`npm test` checks that both tables have the same pieces of text. It also lists,
without failing, any Spanish write-up that seems to have drifted from the
English one (a name or number in one and not the other).
`STRICT_TRANSLATIONS=1 npm test` turns that list into a failure.
