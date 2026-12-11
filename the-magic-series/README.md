# The Magic Series website

An author website for **The Magic Ruby**, Book One of The Magic Series by Luke Nixon.

Open `index.html` in a browser, or put this folder on any static web host (GitHub Pages, Netlify and others). There's no build step.

## What's on the page

- **Hero:** the book cover, the gold and ruby title, and Buy now / Read sample buttons, over a night sky with a sunset, a castle, waterfalls and drifting embers.
- **About the book:** a parchment panel framed by rocks.
- **Books:** a shelf of all ten books in the series. Books Two to Ten show as "Coming soon" until you give them titles.
- **About:** the author section. Add your own bio and photo here.
- **News**, **Contact** and **Newsletter** sections, then the footer.
- **Read sample:** opens the opening pages as a two-page book spread.
- **Basket:** pick a format, change quantities, see the subtotal. The basket is kept on the visitor's device.
- **Search:** finds books, news posts and sections.

## Making it yours

Almost everything lives in `js/content.js`:

| Setting | What it does |
| --- | --- |
| `formats` | Editions and prices. The prices are examples. |
| `checkoutUrl` | Your shop or retailer link. The Checkout button opens it. |
| `contactEmail` | The address the contact form opens a ready-to-send email to. |
| `newsletterUrl` | The form action URL from your mailing-list service (Mailchimp, Buttondown and so on). |
| `books` | The ten books. Add a `title` (and `out: true` and a `cover` image) as each one is announced. |
| `news` | News posts. The three there now are examples. |
| `sample` | The sample pages. **The text there now is a placeholder**: replace it with your real opening. |

The book cover is `images/book-one-cover.webp`. It was taken from a small screenshot, so it is a little soft: for a sharp picture, replace it with the full-size cover file under the same name. The hero builds the 3D book (spine, tilt and glow) around this flat cover in CSS, so any flat cover image works.

Short notes in italics on the page (under the author bio, the news, the sample and the basket) tell you what to replace. Delete them once you have.
