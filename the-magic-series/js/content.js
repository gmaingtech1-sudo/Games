/*
  Everything on the site you are likely to change lives in this file:
  prices, links, the series list, news posts and the sample pages.
*/
window.SITE = {
  author: "Luke Nixon",
  series: "The Magic Series",
  currency: "£",

  // Paste real links here when you have them. Left empty, the site says
  // politely that checkout, the contact form and sign-ups aren't connected yet.
  checkoutUrl: "",   // your shop or retailer page for The Magic Ruby
  contactEmail: "",  // the address the contact form should write to
  newsletterUrl: "", // the form "action" URL from your mailing-list service

  // Example prices: change them to your real ones.
  formats: [
    { id: "hardback", name: "Hardback", note: "Jacketed hardback edition", price: 14.99 },
    { id: "paperback", name: "Paperback", note: "Paperback edition", price: 7.99 },
    { id: "ebook", name: "eBook", note: "For Kindle, Kobo and Apple Books", price: 3.99 }
  ],

  // The ten books. Fill in titles as they are announced.
  books: [
    { title: "The Magic Ruby", out: true, cover: "images/book-one-cover.webp" },
    { title: "" }, { title: "" }, { title: "" }, { title: "" },
    { title: "" }, { title: "" }, { title: "" }, { title: "" }, { title: "" }
  ],

  // Example news posts: replace them with your own.
  news: [
    {
      art: "cover", tag: "Cover reveal",
      title: "The cover of The Magic Ruby",
      text: "Leo, his friends and the ruby itself take centre stage on the cover of Book One, with the castle of Eldoria rising behind them.",
      action: "See the cover", go: "home"
    },
    {
      art: "sample", tag: "Free sample",
      title: "Read the opening pages",
      text: "The first pages of The Magic Ruby are here to read for free: the evening Leo Smith finds a stone that is warm like a hand.",
      action: "Start reading", go: "sample"
    },
    {
      art: "series", tag: "The series",
      title: "Ten books, one adventure",
      text: "The Magic Ruby is the first of ten books in The Magic Series. Each one takes Leo deeper into Eldoria and its ancient magic.",
      action: "See the series", go: "books"
    }
  ],

  // Placeholder excerpt for the site draft: swap in your real opening pages.
  sample: {
    chapter: "Chapter One",
    title: "The Stone in the Brook",
    pages: [
      [
        "Leo Smith had walked along the Mill Brook every day for three years, and in all that time the most exciting thing he had ever found in it was half a bicycle.",
        "So when he saw the light, he thought at first it was a trick of the sun.",
        "It was late, and the sun was already sinking behind the hills, turning the water the colour of weak tea. But down among the pebbles, just beyond the old stepping stones, something was glowing. Not glinting, the way glass glints, or a crisp packet. Glowing: a deep, slow red, like an ember someone had blown on."
      ],
      [
        "Leo looked up the path. Nobody. He looked down it. Nobody there either, except a crow on the fence post, which looked back at him as though it knew something he didn't.",
        "He took off his trainers, rolled up his jeans and stepped into the brook. The cold bit his ankles. The glow seemed to brighten as he waded closer, pulsing gently, like a heartbeat.",
        "It was a stone. A red stone, no bigger than a hen's egg, cut into a hundred tiny faces that caught the dying light and threw it back a hundred times over.",
        "When Leo's fingers closed around it, it was warm. Not warm like a stone that has been lying in the sun. Warm like a hand."
      ],
      [
        "“Leo!” Mum's voice floated down from the top of the lane. “Tea!”",
        "He stuffed the stone into his pocket, splashed back to the bank and hopped into his trainers without bothering with his socks. All the way home he could feel it against his leg, warm and steady, and twice he could have sworn it was beating in time with his own heart.",
        "That night, he put it on the windowsill beside his bed and lay looking at it in the dark.",
        "At midnight, it began to sing."
      ],
      [
        "It was not a sound, exactly. It was more like the feeling of a sound: a low, golden hum that filled the room and filled Leo's chest and made every hair on his arms stand up. The curtains stirred, though the window was shut.",
        "And in the glass of the window, where Leo's reflection should have been, there was a different sky. A sky full of stars he had never seen, above a castle on a cliff, with waterfalls pouring from its feet like silver ribbons.",
        "A voice, very faint and very far away, said a single word.",
        "“Eldoria.”"
      ]
    ]
  }
};
