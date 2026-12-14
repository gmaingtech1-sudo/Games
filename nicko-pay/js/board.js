/* Nicko Pay — the board, the cards and the Glitch Wheel. Pure data plus a few
   helpers for prices and fees; the rules live in game.js. */
(function (NP) {
  'use strict';

  const DISTRICTS = {
    A: { name: 'Snack Street', color: '#FFC93C' },
    B: { name: 'Cozy Corner', color: '#3DDC97' },
    C: { name: 'Fun Zone', color: '#FF5FA2' },
    D: { name: 'Gourmet Row', color: '#FF8A3D' },
    E: { name: 'Tech Park', color: '#4CC9F0' },
    F: { name: 'Skyline', color: '#B388FF' },
  };

  // 28 tiles, clockwise from the top-left corner. Corners sit at 0, 7, 14, 21.
  const TILES = [
    { type: 'payday', name: 'Pay Day', icon: '💸', label: 'PAY DAY' },
    { type: 'biz', name: 'Lemonade Stand', icon: '🍋', d: 'A', price: 60 },
    { type: 'lucky', name: 'Lucky Tap', icon: '💳', label: 'LUCKY' },
    { type: 'biz', name: 'Taco Truck', icon: '🌮', d: 'A', price: 60 },
    { type: 'biz', name: 'Donut Den', icon: '🍩', d: 'A', price: 80 },
    { type: 'bill', name: 'Wi-Fi Bill', icon: '📶', amount: 75 },
    { type: 'biz', name: 'Pet Shop', icon: '🐶', d: 'B', price: 100 },
    { type: 'frozen', name: 'Frozen', icon: '❄️', label: 'FROZEN' },
    { type: 'biz', name: 'Bookstore', icon: '📚', d: 'B', price: 100 },
    { type: 'biz', name: 'Flower Shop', icon: '🌷', d: 'B', price: 120 },
    { type: 'station', name: 'Hyperloop West', icon: '🚄', price: 150 },
    { type: 'biz', name: 'Arcade', icon: '🕹️', d: 'C', price: 140 },
    { type: 'mystery', name: 'Mystery Box', icon: '🎁', label: '???' },
    { type: 'biz', name: 'Bowling Alley', icon: '🎳', d: 'C', price: 140 },
    { type: 'jackpot', name: 'Jackpot', icon: '💰', label: 'JACKPOT' },
    { type: 'biz', name: 'Cinema', icon: '🎬', d: 'C', price: 160 },
    { type: 'biz', name: 'Sushi Bar', icon: '🍣', d: 'D', price: 180 },
    { type: 'lucky', name: 'Lucky Tap', icon: '💳', label: 'LUCKY' },
    { type: 'biz', name: 'Burger Barn', icon: '🍔', d: 'D', price: 180 },
    { type: 'biz', name: 'Steakhouse', icon: '🍖', d: 'D', price: 200 },
    { type: 'station', name: 'Hyperloop East', icon: '🚄', price: 150 },
    { type: 'glitch', name: 'Glitch', icon: '🌀', label: 'GLITCH' },
    { type: 'biz', name: 'Game Studio', icon: '🎮', d: 'E', price: 220 },
    { type: 'biz', name: 'App Lab', icon: '📱', d: 'E', price: 220 },
    { type: 'bill', name: 'Shopping Spree', icon: '🛍️', amount: 150 },
    { type: 'biz', name: 'Robot Works', icon: '🤖', d: 'E', price: 240 },
    { type: 'biz', name: 'Sky Tower', icon: '🏙️', d: 'F', price: 300 },
    { type: 'biz', name: 'Island Resort', icon: '🏝️', d: 'F', price: 350 },
  ];
  TILES.forEach((t, i) => { t.i = i; });

  const SIZE = TILES.length;
  const PAYDAY = 0;
  const FROZEN = 7;
  const JACKPOT = 14;
  const GLITCH = 21;
  const STATIONS = TILES.filter((t) => t.type === 'station').map((t) => t.i);
  const MAX_LEVEL = 3;

  // Grid cell (row, col) of each tile on the 8×8 board.
  function cell(i) {
    if (i <= 7) return { r: 0, c: i };
    if (i <= 14) return { r: i - 7, c: 7 };
    if (i <= 21) return { r: 7, c: 7 - (i - 14) };
    return { r: 7 - (i - 21), c: 0 };
  }

  const r5 = (n) => Math.max(5, Math.round(n / 5) * 5);

  // Fees at each level: just bought, then three upgrades. The third is a Star.
  function feeTable(t) {
    return [0.1, 0.5, 1.1, 1.8].map((m) => r5(t.price * m));
  }
  function upgradeCost(t) { return r5(t.price * 0.5); }

  const RULES = {
    startCash: 1500,
    payday: 200,       // for passing Pay Day
    paydayBonus: 200,  // extra for landing on it exactly
    combo: 50,         // cashback for rolling doubles
    unfreeze: 50,
    rideFare: 50,
    stationFee: 50,    // per Hyperloop station the owner has
    districtMultiplier: 2,
    buyoutMultiplier: 1.5,
    sellBack: 0.5,
    boomEvery: 10,     // rounds between city booms
    boomStep: 0.25,    // each boom adds a quarter to every fee
  };

  /* Lucky Tap: money luck, mostly good. Mystery Box: wild moves and tokens.
     Each card's `run` is an action name game.js knows how to carry out. */
  const LUCKY = [
    { icon: '💵', title: 'Cashback!', text: 'Your card rewards paid out. Collect N$100.', run: 'gain', n: 100 },
    { icon: '🎂', title: 'Birthday party', text: 'Every player sends you N$30.', run: 'collectEach', n: 30 },
    { icon: '📸', title: 'Influencer deal', text: 'Collect N$20 for every place you own.', run: 'perPlace', n: 20 },
    { icon: '📱', title: 'Cracked screen', text: 'Pay N$80 into the Jackpot.', run: 'payPot', n: 80 },
    { icon: '🎸', title: 'Tip the band', text: 'Pay every player N$25.', run: 'payEach', n: 25 },
    { icon: '📈', title: 'Stock dividend', text: 'Your shares went up. Collect N$150.', run: 'gain', n: 150 },
    { icon: '🔧', title: 'Shop repairs', text: 'Pay N$30 for every upgrade you own, into the Jackpot.', run: 'repairs', n: 30 },
    { icon: '🛡️', title: 'Fee Shield', text: 'Keep this. The next fee you owe is waived.', run: 'shield' },
    { icon: '🔥', title: 'Gone viral!', text: 'Your best place gets a free upgrade. No places yet? Collect N$100.', run: 'freeUpgrade' },
    { icon: '🚗', title: 'Parking ticket', text: 'Pay N$50 into the Jackpot.', run: 'payPot', n: 50 },
  ];

  const MYSTERY = [
    { icon: '⚡', title: 'Zoom!', text: 'Dash forward 3 tiles.', run: 'move', n: 3 },
    { icon: '↩️', title: 'Wrong way', text: 'Back up 3 tiles.', run: 'move', n: -3 },
    { icon: '❄️', title: 'Card frozen!', text: 'Go straight to Frozen. You don\'t pass Pay Day.', run: 'freeze' },
    { icon: '🔥', title: 'Defrost token', text: 'Keep this. Unfreeze for free when you need it.', run: 'defrost' },
    { icon: '🚄', title: 'Hyperloop pass', text: 'Go to the next Hyperloop station. Your ride from there is free.', run: 'nextStation' },
    { icon: '💸', title: 'Pay Day rush', text: 'Go to Pay Day and collect the landing bonus.', run: 'goto', n: PAYDAY },
    { icon: '🗺️', title: 'Treasure map', text: 'Head to the Jackpot and grab whatever is in it.', run: 'goto', n: JACKPOT },
    { icon: '🌀', title: 'Glitch in the city', text: 'Go to Glitch and spin the wheel.', run: 'goto', n: GLITCH },
    { icon: '🔀', title: 'Swap spots', text: 'Swap places with the richest rival.', run: 'swap' },
    { icon: '🏷️', title: 'Mega coupon', text: 'Keep this. Your next purchase is half price.', run: 'coupon' },
  ];

  // The Glitch Wheel. Colors are only for the wheel's slices.
  const WHEEL = [
    { icon: '💵', text: 'Bank glitch! +N$150', run: 'gain', n: 150, color: '#3DDC97' },
    { icon: '❄️', text: 'Frozen! Go to Frozen', run: 'freeze', color: '#4CC9F0' },
    { icon: '👛', text: 'Everyone pays you N$40', run: 'collectEach', n: 40, color: '#FFC93C' },
    { icon: '💸', text: 'Lose N$100 to the Jackpot', run: 'payPot', n: 100, color: '#FF5F6D' },
    { icon: '⭐', text: 'Free upgrade!', run: 'freeUpgrade', color: '#B388FF' },
    { icon: '🏁', text: 'Warp to Pay Day', run: 'goto', n: PAYDAY, color: '#FF8A3D' },
  ];

  const TOKENS = ['🦊', '🐼', '🐸', '🐯', '🦁', '🐵', '🐙', '🦄', '🐧', '🐨', '🤖', '👽'];
  const COLORS = ['#FF6B6B', '#4D96FF', '#9BE564', '#C77DFF'];
  const CPU_NAMES = ['Byte', 'Penny', 'Dash', 'Coco', 'Rex', 'Zippy', 'Mila', 'Bolt'];

  function fmt(n) {
    const s = Math.abs(Math.round(n)).toLocaleString('en-US');
    return (n < 0 ? '-' : '') + 'N$' + s;
  }

  NP.board = {
    DISTRICTS, TILES, SIZE, PAYDAY, FROZEN, JACKPOT, GLITCH, STATIONS, MAX_LEVEL,
    RULES, LUCKY, MYSTERY, WHEEL, TOKENS, COLORS, CPU_NAMES,
    cell, feeTable, upgradeCost, fmt,
    districtTiles: (d) => TILES.filter((t) => t.d === d).map((t) => t.i),
  };
})(window.NP = window.NP || {});
