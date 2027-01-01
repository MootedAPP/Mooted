# Editing the Mooted website

All editable website content is now in **content/**. You do not need to edit React or JavaScript to change page text.

## Page text

Open the matching file in **content/pages/**:

| Footer page | File |
| --- | --- |
| Help centre | pages/help.md |
| Getting started | pages/getting-started.md |
| About us / Company info | pages/company.md |
| Donate | pages/donate.md |
| Terms of Service | pages/terms.md |
| Privacy Policy | pages/privacy.md |
| Community guidelines | pages/guidelines.md |
| Security | pages/security.md |
| Funding | pages/funding.md |

Write the main title after **#**, the introduction below it, then use **##** for each section:

```markdown
# A title you choose

Write your introduction here. Apostrophes and quotation marks work normally.

## Your first heading

Write as much text as you need here.

## Another heading

Add another section whenever you want.

## FAQ: A question people ask

Write its answer here.
```

Each **##** section is shown as its own card. Inside a section you can also write:

```markdown
- A bullet point (start the line with a dash and a space)

Note: A highlighted tip or warning.

Button: Create an account | /register
Button: Email us | mailto:contact@mooted.app
Button: View open roles | soon

Some text with a [link](/privacy), **bold words** and an email like contact@mooted.app (it becomes a link).

[Company number — to be confirmed]
```

- `Button:` lines next to each other form one row of buttons. The first is the main (purple) button. Use `soon` instead of a link to show a disabled **Coming soon** button for something that doesn’t exist yet. Use `print` to add a print button.
- Text in square brackets that isn’t followed by a link, like `[Registered address — to be confirmed]`, is highlighted as a **placeholder** so it’s easy to spot what still needs filling in. Replace it with the real text when you have it.

### page-settings.json

Settings for each page, grouped by page name:

- `tag`: the small label above the title. `icon` and `accent`/`accentRgb` set the hero icon and colour.
- `notice`: a short status pill under the introduction.
- `actions`: buttons under the introduction, written as `["Label", "/link"]` (use `"soon"` or `"print"` the same way as above).
- `contacts`: which contact cards to show at the bottom: any of `"contact"`, `"legal"` and `"privacy"`. Their labels and addresses are in `footer.json` under `contacts`.
- `links`: the “Keep exploring” links at the bottom.
- `legal`, `updated` and `plain`: for policy pages. `legal: true` adds numbered sections and a contents list, `updated` is the “Last updated” date, and `plain` is the plain-language note at the top. **Change `updated` whenever you change a policy.**
- `layout: "timeline"`: shows sections as a timeline.
- `health: true`: adds the live “Is Mooted responding?” check.
- `brand: true`: adds the logo downloads.
- `cards`: optional post cards, written as `["Date", "Title", "Summary"]`.

## Email addresses

Use only these addresses on the website:

- **contact@mooted.app**: general questions, support, bug reports, press, partnerships and security reports.
- **legal@mooted.app**: the Terms, copyright notices and requests from authorities.
- **privacy@mooted.app**: personal data and data requests.

## Special pages

- **download.json**: the live Download page text, platform descriptions and button labels. `pages/download.md` is its legacy article copy; it does not control the current designed download page.
- **account-pages.json**: shared Log in / Create account form labels and visible page copy. Dynamic account errors remain with the account logic.
- **safety/*.md**: one file per safety article, using the same title/introduction/section format.
- **safety/topics.json**: safety category names, descriptions and colours (white text sits on `from`, so keep it dark).
- **safety/articles.json**: which category each safety article belongs to. Keep slugs stable so existing links work.
- **footer.json**: footer headings, link names and destinations, description, status text and bottom line.

JSON text goes between the quotation marks. For a quotation mark inside your text, use \". For a line break, use \n. Keep the commas between entries.

**About us and Company info** currently open the same Company page. **Contact** and **Report a bug** open email links to contact@mooted.app; change their address and label in `footer.json`. `footer.json` also holds the contact cards (`contacts`) shown at the bottom of pages.

## Seeing your changes

While the development app is running, saving these files updates the content automatically. For a production release, run **npm run build** as usual.

You can also run **npm run content:build** to regenerate content on its own. Do not edit `src/generated/site-content.js`: it is rebuilt from these files.

The old `src/page-content/` files now point here for compatibility. There is no second hidden set of page paragraphs to update.

The Safety Library at `/safety` uses `safety/*.md`. `pages/safety.md`, like `pages/download.md`, is retained only for compatibility with the old article layout.
