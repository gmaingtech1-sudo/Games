/* Nicko Pay — the rules, the turn loop and the computer players.

   The loop is a chain of awaits: a human's choice is a promise the panel
   resolves when a button is tapped, and a computer player's is decided by
   the AI below after a short "thinking" pause. Starting a new game bumps
   `gen`, and every await is followed by check(), so the old game's loop
   stops at its next step instead of touching the new game. */
(function (NP) {
  'use strict';

  const B = NP.board;
  const { TILES, SIZE, RULES, MAX_LEVEL, fmt } = B;

  class Cancelled extends Error {}
  let S = null;
  let gen = 0;

  const ui = () => NP.ui;
  const speed = () => (NP.settings.speed === 'fast' ? 0.45 : 1) * (NP.speedScale || 1);

  function check(g) { if (g !== gen) throw new Cancelled(); }
  function wait(ms) {
    const g = gen;
    return new Promise((res) => setTimeout(res, ms * speed())).then(() => check(g));
  }
  // Awaits something the UI does (an animation, a tap) and stops if the game changed meanwhile.
  async function W(promise) {
    const g = gen;
    const r = await promise;
    check(g);
    return r;
  }

  const r5 = (n) => Math.round(n / 5) * 5;
  const die = () => 1 + Math.floor(Math.random() * 6);
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* ---------------- state helpers ---------------- */

  const cur = () => S.players[S.turn];
  const active = () => S.players.filter((p) => !p.out);
  const others = (p) => S.players.filter((o) => !o.out && o.id !== p.id);
  const ownedBy = (p) => S.owner.reduce((a, o, i) => (o === p.id ? a.concat(i) : a), []);
  const ownsDistrict = (pid, d) => !!d && B.districtTiles(d).every((i) => S.owner[i] === pid);
  const stationsOwned = (pid) => B.STATIONS.filter((i) => S.owner[i] === pid).length;

  // Every few rounds the city booms and every fee goes up.
  const boomLevel = () => Math.floor((S.round - 1) / RULES.boomEvery);
  const boom = () => 1 + RULES.boomStep * boomLevel();

  function fee(i) {
    const t = TILES[i];
    const o = S.owner[i];
    if (o < 0) return 0;
    let f;
    if (t.type === 'station') f = RULES.stationFee * stationsOwned(o);
    else {
      f = B.feeTable(t)[S.level[i]];
      if (ownsDistrict(o, t.d)) f *= RULES.districtMultiplier;
    }
    return r5(f * boom());
  }
  function value(i) {
    const t = TILES[i];
    return t.price + (t.type === 'biz' ? S.level[i] * B.upgradeCost(t) : 0);
  }
  const buyoutPrice = (i) => r5(value(i) * RULES.buyoutMultiplier);
  const sellPrice = (i) => r5(value(i) * RULES.sellBack);
  const netWorth = (p) => p.cash + ownedBy(p).reduce((s, i) => s + value(i), 0);
  const canBuyOut = (i) => TILES[i].type === 'station' || S.level[i] < MAX_LEVEL;

  function ranking() {
    const alive = active().sort((a, b) => netWorth(b) - netWorth(a));
    const out = S.players.filter((p) => p.out).sort((a, b) => b.outAt - a.outAt);
    return alive.concat(out);
  }

  function log(text, pid) {
    S.log.push({ text, pid: pid === undefined ? -1 : pid });
    if (S.log.length > 80) S.log.splice(0, S.log.length - 80);
    ui().log();
  }

  /* ---------------- money ---------------- */

  function gain(p, n) {
    if (n <= 0) return;
    p.cash += n;
    ui().money(p, n);
    NP.sfx.coin();
  }

  function toPot(n) {
    S.jackpot += n;
    ui().jackpot();
  }

  // to: a player id, 'pot' for the Jackpot, or 'bank'. Resolves false if p went bankrupt.
  async function pay(p, n, to, why) {
    if (n <= 0 || p.out) return true;
    if (p.cash < n) await raiseCash(p, n, why);
    const paid = Math.min(p.cash, n);
    p.cash -= paid;
    ui().money(p, -paid);
    if (typeof to === 'number') {
      const r = S.players[to];
      r.cash += paid;
      ui().money(r, paid);
    } else if (to === 'pot') {
      toPot(paid);
    }
    NP.sfx.pay();
    if (paid < n) {
      await bankrupt(p, to);
      return false;
    }
    return true;
  }

  async function raiseCash(p, need, why) {
    while (p.cash < need) {
      const mine = ownedBy(p);
      if (!mine.length) return;
      let pick;
      if (p.cpu) {
        pick = AI.sellPick(p);
        await wait(450);
      } else {
        const options = mine
          .sort((a, b) => sellPrice(a) - sellPrice(b))
          .map((i) => ({
            id: 'sell:' + i,
            label: `${TILES[i].icon} ${TILES[i].name}`,
            sub: '+' + fmt(sellPrice(i)),
            color: TILES[i].d ? B.DISTRICTS[TILES[i].d].color : '#9aa0c8',
          }));
        options.push({ id: 'giveup', label: 'Declare bankruptcy', kind: 'danger' });
        const c = await ask(p, {
          icon: '🆘',
          title: `Short by ${fmt(need - p.cash)}`,
          text: `You owe ${fmt(need)}${why ? ' for ' + why : ''} but only have ${fmt(p.cash)}. Sell places back to the bank for half their value.`,
          list: true,
          options,
        });
        if (c === 'giveup') return;
        pick = +c.split(':')[1];
      }
      sell(p, pick);
    }
  }

  function sell(p, i) {
    const v = sellPrice(i);
    S.owner[i] = -1;
    S.level[i] = 0;
    p.cash += v;
    ui().money(p, v);
    log(`${p.name} sold ${TILES[i].name} to the bank for ${fmt(v)}`, p.id);
    ui().renderTiles();
  }

  async function bankrupt(p, to) {
    p.out = true;
    p.cash = 0;
    p.frozen = false;
    p.outAt = S.turnCount;
    ownedBy(p).forEach((i) => { S.owner[i] = -1; S.level[i] = 0; });
    const by = typeof to === 'number' ? ` (owing ${S.players[to].name})` : '';
    log(`💥 ${p.name} is bankrupt${by}! Their places go back to the bank.`, p.id);
    NP.sfx.bad();
    NP.host.haptic(80);
    ui().renderAll();
    await info(p, { icon: '💥', title: `${p.name} is bankrupt!`, text: 'Out of cash and out of places. Their places go back to the bank.' }, 1800);
  }

  /* ---------------- talking to the player ---------------- */

  // A choice. Humans tap a button; computer players pick after a short pause.
  async function ask(p, prompt, aiPick) {
    if (p.cpu) {
      ui().prompt(prompt, p, false);
      await wait(850);
      const id = aiPick ? aiPick() : prompt.options[0].id;
      ui().pressed(id);
      await wait(420);
      return id;
    }
    return W(ui().prompt(prompt, p, true));
  }

  // A message with no choice to make.
  async function info(p, prompt, ms) {
    ui().prompt(Object.assign({ options: [] }, prompt), p, false);
    await wait(ms || 1100);
  }

  /* ---------------- moving ---------------- */

  let passedPayDay = false;
  function passPayDay(p) {
    gain(p, RULES.payday);
    if (p === cur()) passedPayDay = true;
    log(`${p.name} passed Pay Day: +${fmt(RULES.payday)}`, p.id);
  }

  async function walk(p, steps) {
    const dir = steps < 0 ? -1 : 1;
    for (let k = 0; k < Math.abs(steps); k++) {
      p.pos = (p.pos + dir + SIZE) % SIZE;
      ui().moveToken(p);
      NP.sfx.step();
      if (dir > 0 && p.pos === B.PAYDAY) passPayDay(p);
      await wait(190);
    }
    NP.sfx.land();
    NP.host.haptic(10);
  }

  // Forward to a tile, quickly. collect=false teleports without passing Pay Day.
  async function travel(p, target, collect) {
    if (!collect) {
      p.pos = target;
      ui().moveToken(p, true);
      NP.sfx.whoosh();
      await wait(550);
      return;
    }
    NP.sfx.whoosh();
    const steps = (target - p.pos + SIZE) % SIZE;
    for (let k = 0; k < steps; k++) {
      p.pos = (p.pos + 1) % SIZE;
      ui().moveToken(p);
      if (p.pos === B.PAYDAY) passPayDay(p);
      await wait(65);
    }
    NP.sfx.land();
    await wait(250);
  }

  /* ---------------- the turn ---------------- */

  async function playTurn(p) {
    S.turnCount++;
    passedPayDay = false;
    ui().turnStart(p);
    await wait(250);

    if (boomLevel() > (S.boomSeen || 0)) {
      S.boomSeen = boomLevel();
      ui().renderTiles();
      ui().turnStart(p);
      NP.sfx.jackpot();
      NP.host.haptic([0, 30, 60, 30]);
      log(`📈 City boom! Every fee is now ×${boom()}`);
      await info(p, { icon: '📈', title: 'City boom!', text: `Round ${S.round}: business is booming. Every fee in the city is now ×${boom()} its normal amount.` }, 2000);
    }

    if (p.frozen) {
      const options = [];
      if (p.defrost) options.push({ id: 'token', label: '🔥 Use Defrost token', kind: 'primary' });
      options.push({ id: 'pay', label: `Pay ${fmt(RULES.unfreeze)} and roll`, kind: p.defrost ? '' : 'primary', disabled: p.cash < RULES.unfreeze });
      options.push({ id: 'wait', label: 'Skip this turn' });
      const c = await ask(p, {
        icon: '❄️',
        title: `${p.name}'s card is frozen`,
        text: 'Thaw it now to roll this turn, or skip this turn and it thaws by itself.',
        options,
      }, () => AI.frozen(p));
      p.frozen = false;
      if (c === 'wait') {
        log(`${p.name} waits for their card to thaw`, p.id);
        ui().renderPlayers();
        await wait(600);
        return;
      }
      if (c === 'token') {
        p.defrost--;
        log(`${p.name} used a Defrost token`, p.id);
      } else {
        if (!(await pay(p, RULES.unfreeze, 'pot', 'unfreezing'))) return;
        log(`${p.name} paid ${fmt(RULES.unfreeze)} to unfreeze`, p.id);
      }
      ui().renderPlayers();
    }

    await ask(p, {
      icon: p.token,
      title: p.cpu ? `${p.name} is up` : `${p.name}, your turn!`,
      text: p.cpu ? 'Rolling the dice…' : 'Roll the dice to move. Doubles pay a little cashback.',
      roll: true,
      options: [{ id: 'roll', label: '🎲 Roll', kind: 'primary big' }],
    }, () => 'roll');

    const d1 = die();
    const d2 = die();
    NP.sfx.dice();
    NP.host.haptic(20);
    await W(ui().rollDice(d1, d2));
    log(`${p.name} rolled ${d1} + ${d2} = ${d1 + d2}`, p.id);
    if (d1 === d2) {
      gain(p, RULES.combo);
      log(`Doubles! ${p.name} gets ${fmt(RULES.combo)} cashback`, p.id);
    }
    ui().prompt({ icon: '🎲', title: `${p.name} rolled ${d1 + d2}`, text: d1 === d2 ? `Doubles! +${fmt(RULES.combo)} cashback.` : 'On the move…', options: [] }, p, false);
    await walk(p, d1 + d2);
    await land(p, {});
    if (!p.out && passedPayDay) await offerInvest(p);
    if (!p.out) await wait(p.cpu ? 450 : 650);
  }

  // Passing Pay Day lets you upgrade one of your places, wherever it is.
  async function offerInvest(p) {
    const gainOf = (i) => { const f = B.feeTable(TILES[i]); return f[S.level[i] + 1] - f[S.level[i]]; };
    const ups = ownedBy(p)
      .filter((i) => TILES[i].type === 'biz' && S.level[i] < MAX_LEVEL && p.cash >= B.upgradeCost(TILES[i]))
      .sort((a, b) => gainOf(b) - gainOf(a))
      .slice(0, 6);
    if (!ups.length) return;
    const options = ups.map((i) => ({
      id: 'inv:' + i,
      label: `${TILES[i].icon} ${TILES[i].name} → ${'★'.repeat(S.level[i] + 1)}`,
      sub: fmt(B.upgradeCost(TILES[i])),
      color: B.DISTRICTS[TILES[i].d].color,
    }));
    options.push({ id: 'no', label: 'Not now' });
    const c = await ask(p, {
      icon: '📈',
      title: 'Pay Day investment',
      text: 'You passed Pay Day, so you can upgrade one of your places by a level, wherever it is.',
      list: true,
      options,
    }, () => AI.invest(p, ups));
    if (!c || !c.startsWith('inv:')) return;
    const i = +c.slice(4);
    const cost = B.upgradeCost(TILES[i]);
    p.cash -= cost;
    S.level[i]++;
    ui().money(p, -cost);
    ui().renderTiles();
    ui().focusTile(i);
    NP.sfx.upgrade();
    NP.host.haptic(25);
    log(`📈 ${p.name} invested in ${TILES[i].name}: level ${S.level[i]} (fee ${fmt(fee(i))})`, p.id);
    await wait(500);
  }

  async function land(p, opts) {
    const i = p.pos;
    const t = TILES[i];
    ui().focusTile(i);
    switch (t.type) {
      case 'payday':
        gain(p, RULES.paydayBonus);
        log(`${p.name} landed right on Pay Day: bonus +${fmt(RULES.paydayBonus)}`, p.id);
        await info(p, { icon: '💸', title: 'Pay Day bonus!', text: `Landing right on Pay Day pays an extra ${fmt(RULES.paydayBonus)}.` });
        break;
      case 'biz':
      case 'station':
        await landPlace(p, i, opts || {});
        break;
      case 'bill':
        await info(p, { icon: t.icon, title: t.name, text: `Pay ${fmt(t.amount)}. It goes into the Jackpot.` }, 900);
        if (await pay(p, t.amount, 'pot', t.name)) log(`${p.name} paid the ${t.name}: ${fmt(t.amount)} into the Jackpot`, p.id);
        break;
      case 'lucky':
      case 'mystery':
        await drawCard(p, t.type);
        break;
      case 'frozen':
        p.frozen = true;
        NP.sfx.freeze();
        log(`❄️ ${p.name}'s card froze!`, p.id);
        ui().renderPlayers();
        await info(p, { icon: '❄️', title: 'Card frozen!', text: 'Next turn, pay to thaw it or sit the turn out.' }, 1300);
        break;
      case 'jackpot':
        if (S.jackpot > 0) {
          const n = S.jackpot;
          S.jackpot = 0;
          ui().jackpot();
          gain(p, n);
          NP.sfx.jackpot();
          NP.host.haptic([0, 30, 60, 30]);
          log(`💰 ${p.name} won the Jackpot: ${fmt(n)}!`, p.id);
          await info(p, { icon: '💰', title: 'JACKPOT!', text: `${p.name} scoops up ${fmt(n)} from the pot.` }, 1600);
        } else {
          log(`${p.name} found an empty Jackpot`, p.id);
          await info(p, { icon: '💰', title: 'Empty pot', text: 'Nothing in the Jackpot yet. Bills, fines and fares fill it up.' });
        }
        break;
      case 'glitch':
        await spinWheel(p);
        break;
      default:
        break;
    }
  }

  async function landPlace(p, i, opts) {
    const t = TILES[i];
    const o = S.owner[i];
    const where = t.d ? B.DISTRICTS[t.d].name : 'Hyperloop station';

    if (o < 0) {
      const coupon = p.coupon > 0;
      const cost = coupon ? r5(t.price / 2) : t.price;
      const startFee = t.type === 'station' ? RULES.stationFee : B.feeTable(t)[0];
      const c = await ask(p, {
        icon: t.icon,
        tile: i,
        title: t.name,
        text: `${where} · fees from ${fmt(startFee)}.${coupon ? ' Your coupon makes it half price!' : ''}${p.cash < cost ? ' You can\'t afford it.' : ''}`,
        options: [
          { id: 'buy', label: `Buy for ${fmt(cost)}`, kind: 'primary', disabled: p.cash < cost },
          { id: 'pass', label: 'Pass' },
        ],
      }, () => (AI.buy(p, i, cost) ? 'buy' : 'pass'));
      if (c === 'buy') {
        p.cash -= cost;
        if (coupon) p.coupon--;
        S.owner[i] = p.id;
        S.level[i] = 0;
        ui().money(p, -cost);
        ui().renderTiles();
        ui().renderPlayers();
        NP.sfx.buy();
        NP.host.haptic(25);
        log(`${p.name} bought ${t.name} for ${fmt(cost)}`, p.id);
        if (t.d && ownsDistrict(p.id, t.d)) {
          log(`🎉 ${p.name} owns all of ${B.DISTRICTS[t.d].name}! Fees there are doubled.`, p.id);
          await info(p, { icon: '🎉', title: `${B.DISTRICTS[t.d].name} complete!`, text: `${p.name} owns the whole district, so every fee there is doubled.` }, 1500);
        }
      } else {
        log(`${p.name} passed on ${t.name}`, p.id);
      }
    } else if (o === p.id) {
      if (t.type === 'biz') await offerUpgrade(p, i);
    } else {
      const owner = S.players[o];
      const f = fee(i);
      if (p.shield > 0) {
        p.shield--;
        ui().renderPlayers();
        log(`🛡️ ${p.name}'s Fee Shield blocked a ${fmt(f)} fee at ${t.name}`, p.id);
        await info(p, { icon: '🛡️', title: 'Fee Shield!', text: `The ${fmt(f)} fee to ${owner.name} is waived.` });
      } else {
        await info(p, { icon: t.icon, tile: i, title: `${owner.name}'s ${t.name}`, text: `${p.name} pays a ${fmt(f)} fee.` }, 800);
        if (!(await pay(p, f, o, `${owner.name}'s ${t.name}`))) return;
        log(`${p.name} paid ${fmt(f)} to ${owner.name} at ${t.name}`, p.id);
        NP.host.haptic(15);
      }
      if (canBuyOut(i) && !owner.out) {
        const price = buyoutPrice(i);
        if (p.cash >= price) {
          const c = await ask(p, {
            icon: t.icon,
            tile: i,
            title: `Buy out ${t.name}?`,
            text: `Take it over from ${owner.name} for ${fmt(price)}. They can't say no, and the upgrades come with it.`,
            options: [
              { id: 'buyout', label: `Buy out for ${fmt(price)}`, kind: 'primary' },
              { id: 'no', label: 'No thanks' },
            ],
          }, () => (AI.buyout(p, i, price) ? 'buyout' : 'no'));
          if (c === 'buyout') {
            p.cash -= price;
            owner.cash += price;
            S.owner[i] = p.id;
            ui().money(p, -price);
            ui().money(owner, price);
            ui().renderTiles();
            NP.sfx.buy();
            log(`🤝 ${p.name} bought out ${owner.name}'s ${t.name} for ${fmt(price)}`, p.id);
            if (t.d && ownsDistrict(p.id, t.d)) log(`🎉 ${p.name} owns all of ${B.DISTRICTS[t.d].name}!`, p.id);
          }
        }
      }
    }

    if (t.type === 'station' && !p.out && !opts.noRide) await offerRide(p, i, !!opts.freeRide);
  }

  async function offerUpgrade(p, i) {
    const t = TILES[i];
    const L = S.level[i];
    if (L >= MAX_LEVEL) {
      await info(p, { icon: '⭐', tile: i, title: `${t.name} is a Star`, text: `Fully upgraded and safe from buyouts. Fee: ${fmt(fee(i))}.` });
      return;
    }
    const uc = B.upgradeCost(t);
    const fees = B.feeTable(t);
    const mult = ownsDistrict(p.id, t.d) ? RULES.districtMultiplier : 1;
    const options = [];
    for (let to = L + 1; to <= MAX_LEVEL; to++) {
      const cost = uc * (to - L);
      options.push({
        id: 'up:' + to,
        label: `${'★'.repeat(to)} Level ${to} · ${fmt(cost)}`,
        sub: `fee ${fmt(r5(fees[to] * mult * boom()))}`,
        kind: to === L + 1 ? 'primary' : '',
        disabled: p.cash < cost,
      });
    }
    options.push({ id: 'no', label: 'Not now' });
    const c = await ask(p, {
      icon: t.icon,
      tile: i,
      title: `Upgrade ${t.name}?`,
      text: `Level ${L} now, fee ${fmt(fee(i))}. At level 3 it becomes a Star and can't be bought out.`,
      list: true,
      options,
    }, () => AI.upgrade(p, i));
    if (c && c.startsWith('up:')) {
      const to = +c.slice(3);
      const cost = uc * (to - L);
      p.cash -= cost;
      S.level[i] = to;
      ui().money(p, -cost);
      ui().renderTiles();
      NP.sfx.upgrade();
      NP.host.haptic(25);
      log(`⭐ ${p.name} upgraded ${t.name} to level ${to} (fee ${fmt(fee(i))})`, p.id);
    }
  }

  async function offerRide(p, i, free) {
    const fare = free || S.owner[i] === p.id ? 0 : RULES.rideFare;
    if (p.cash < fare) return;
    const target = p.cpu ? AI.rideTarget(p, fare) : -1;
    const c = await ask(p, {
      icon: '🚄',
      title: 'Ride the Hyperloop?',
      text: `Zip to any tile on the board${fare ? ` for ${fmt(fare)} (it goes into the Jackpot)` : ' for free'}. Passing Pay Day still pays.`,
      options: [
        { id: 'ride', label: fare ? `Ride for ${fmt(fare)}` : 'Ride for free', kind: 'primary' },
        { id: 'stay', label: 'Stay here' },
      ],
    }, () => (target >= 0 ? 'ride' : 'stay'));
    if (c !== 'ride') return;
    let dest = target;
    if (p.cpu) {
      ui().focusTile(dest);
      await wait(600);
    } else {
      dest = await W(ui().pickTile(p, 'Tap the tile you want to ride to', (j) => j !== p.pos));
      if (dest < 0) return;
    }
    if (fare && !(await pay(p, fare, 'pot', 'the Hyperloop'))) return;
    log(`🚄 ${p.name} rode the Hyperloop to ${TILES[dest].name}`, p.id);
    await travel(p, dest, true);
    await land(p, { noRide: true });
  }

  /* ---------------- cards and the wheel ---------------- */

  async function drawCard(p, deckName) {
    const cards = deckName === 'lucky' ? B.LUCKY : B.MYSTERY;
    const deck = S.decks[deckName];
    if (deck.pos >= deck.order.length) {
      deck.order = shuffle(cards.map((_, k) => k));
      deck.pos = 0;
    }
    const card = cards[deck.order[deck.pos++]];
    NP.sfx.card();
    log(`${deckName === 'lucky' ? '💳' : '🎁'} ${p.name} drew "${card.title}"`, p.id);
    ui().prompt({ icon: TILES[p.pos].icon, title: TILES[p.pos].name, text: `${p.name} drew a card…`, options: [] }, p, false);
    await W(ui().showCard(card, deckName, p));
    await act(p, card);
  }

  async function spinWheel(p) {
    await ask(p, {
      icon: '🌀',
      title: 'Glitch!',
      text: 'The city\'s systems are glitching. Spin the wheel and see what happens.',
      options: [{ id: 'spin', label: '🌀 Spin the wheel', kind: 'primary big' }],
    }, () => 'spin');
    const k = Math.floor(Math.random() * B.WHEEL.length);
    const w = B.WHEEL[k];
    ui().prompt({ icon: '🌀', title: 'Spinning…', text: '', options: [] }, p, false);
    await W(ui().spinWheel(k));
    log(`🌀 ${p.name} spun the Glitch Wheel: ${w.text}`, p.id);
    await info(p, { icon: w.icon, title: w.text, text: '' }, 900);
    ui().hideOverlay();
    await act(p, w);
  }

  // Carries out a card's or wheel slice's action.
  async function act(p, a) {
    switch (a.run) {
      case 'gain':
        gain(p, a.n);
        break;
      case 'collectEach':
        for (const o of others(p)) {
          if (await pay(o, a.n, p.id, `${p.name}'s card`)) log(`${o.name} sent ${p.name} ${fmt(a.n)}`, o.id);
        }
        break;
      case 'perPlace': {
        const n = a.n * ownedBy(p).length;
        if (n) gain(p, n);
        log(n ? `${p.name} collected ${fmt(n)}` : `${p.name} has no places yet, so no deal`, p.id);
        break;
      }
      case 'payPot':
        await pay(p, a.n, 'pot', 'a card');
        break;
      case 'payEach':
        for (const o of others(p)) {
          if (p.out) break;
          await pay(p, a.n, o.id, 'a card');
        }
        break;
      case 'repairs': {
        const levels = ownedBy(p).reduce((s, i) => s + S.level[i], 0);
        if (levels) {
          await pay(p, a.n * levels, 'pot', 'repairs');
          log(`${p.name} paid ${fmt(a.n * levels)} for repairs`, p.id);
        } else {
          log(`${p.name} has no upgrades to repair`, p.id);
        }
        break;
      }
      case 'shield':
        p.shield++;
        break;
      case 'defrost':
        p.defrost++;
        break;
      case 'coupon':
        p.coupon++;
        break;
      case 'freeUpgrade': {
        const i = AI.bestUpgrade(p);
        if (i < 0) {
          gain(p, 100);
          log(`${p.name} has nothing to upgrade, so collects ${fmt(100)}`, p.id);
        } else {
          S.level[i]++;
          ui().renderTiles();
          ui().focusTile(i);
          NP.sfx.upgrade();
          log(`⭐ ${TILES[i].name} upgraded to level ${S.level[i]} for free`, p.id);
          await wait(700);
        }
        break;
      }
      case 'move':
        await walk(p, a.n);
        await land(p, {});
        break;
      case 'freeze':
        await travel(p, B.FROZEN, false);
        p.frozen = true;
        NP.sfx.freeze();
        log(`❄️ ${p.name}'s card froze!`, p.id);
        break;
      case 'nextStation': {
        let j = p.pos;
        do { j = (j + 1) % SIZE; } while (TILES[j].type !== 'station');
        await travel(p, j, true);
        await land(p, { freeRide: true });
        break;
      }
      case 'goto':
        await travel(p, a.n, true);
        await land(p, {});
        break;
      case 'swap': {
        const rich = others(p).sort((x, y) => netWorth(y) - netWorth(x))[0];
        if (rich) {
          const tmp = p.pos;
          p.pos = rich.pos;
          rich.pos = tmp;
          ui().moveToken(p, true);
          ui().moveToken(rich, true);
          NP.sfx.whoosh();
          log(`🔀 ${p.name} swapped places with ${rich.name}`, p.id);
          await wait(600);
        }
        break;
      }
      default:
        break;
    }
    ui().renderPlayers();
  }

  /* ---------------- computer players ---------------- */

  const AI = {
    reserve() { return Math.min(360, 100 + S.round * 12); },
    // ups is sorted best first.
    invest(p, ups) {
      const i = ups.find((j) => p.cash - B.upgradeCost(TILES[j]) >= this.reserve());
      return i === undefined ? 'no' : 'inv:' + i;
    },
    // Would buying tile i give p the whole district?
    completes(p, i) {
      const d = TILES[i].d;
      return !!d && B.districtTiles(d).every((j) => j === i || S.owner[j] === p.id);
    },
    // Does one rival own the rest of tile i's district?
    blocks(p, i) {
      const d = TILES[i].d;
      if (!d) return false;
      const rest = B.districtTiles(d).filter((j) => j !== i);
      const o = S.owner[rest[0]];
      return o >= 0 && o !== p.id && rest.every((j) => S.owner[j] === o);
    },
    started(p, i) {
      const d = TILES[i].d;
      return !!d && B.districtTiles(d).some((j) => j !== i && S.owner[j] === p.id);
    },
    buy(p, i, cost) {
      const left = p.cash - cost;
      if (left < 0) return false;
      let need = this.reserve();
      if (this.completes(p, i) || this.blocks(p, i)) need *= 0.35;
      else if (this.started(p, i)) need *= 0.65;
      else if (TILES[i].type === 'station') need *= 0.8;
      return left >= need;
    },
    upgrade(p, i) {
      const L = S.level[i];
      const uc = B.upgradeCost(TILES[i]);
      let pick = 'no';
      for (let to = L + 1; to <= MAX_LEVEL; to++) {
        if (p.cash - uc * (to - L) >= this.reserve()) pick = 'up:' + to;
      }
      return pick;
    },
    buyout(p, i, price) {
      const left = p.cash - price;
      if (left < this.reserve() + 80) return false;
      if (this.completes(p, i)) return true;
      return left > 700 && Math.random() < 0.3;
    },
    frozen(p) {
      if (p.defrost) return 'token';
      return p.cash >= 350 ? 'pay' : 'wait';
    },
    sellPick(p) {
      const mine = ownedBy(p);
      const score = (i) => sellPrice(i) + (ownsDistrict(p.id, TILES[i].d) ? 1000 : 0);
      return mine.sort((a, b) => score(a) - score(b))[0];
    },
    bestUpgrade(p) {
      let best = -1;
      let bestGain = -1;
      ownedBy(p).forEach((i) => {
        const t = TILES[i];
        if (t.type !== 'biz' || S.level[i] >= MAX_LEVEL) return;
        const f = B.feeTable(t);
        const g = f[S.level[i] + 1] - f[S.level[i]];
        if (g > bestGain) { bestGain = g; best = i; }
      });
      return best;
    },
    rideTarget(p, fare) {
      const budget = p.cash - fare;
      if (budget < this.reserve() * 0.5) return -1;
      let best = -1;
      let bestScore = 80;
      if (S.jackpot > bestScore) { best = B.JACKPOT; bestScore = S.jackpot; }
      TILES.forEach((t, i) => {
        if (i === p.pos) return;
        let s = 0;
        if ((t.type === 'biz' || t.type === 'station') && S.owner[i] < 0 && budget - t.price >= this.reserve() * 0.4) {
          s = t.price * 0.6 + (this.completes(p, i) ? 400 : 0) + (this.blocks(p, i) ? 220 : 0) + (this.started(p, i) ? 120 : 0);
        } else if (t.type === 'biz' && S.owner[i] === p.id && S.level[i] < MAX_LEVEL && budget - B.upgradeCost(t) >= this.reserve()) {
          const f = B.feeTable(t);
          s = (f[S.level[i] + 1] - f[S.level[i]]) * 1.3;
        }
        if (s > bestScore) { bestScore = s; best = i; }
      });
      return best;
    },
  };

  /* ---------------- the game loop ---------------- */

  function finished() {
    if (S.over) return true;
    if (active().length <= 1) S.over = true;
    else if (S.maxRounds && S.round > S.maxRounds) S.over = true;
    return S.over;
  }

  function nextTurn() {
    const n = S.players.length;
    let t = S.turn;
    for (let k = 0; k < n; k++) {
      t = (t + 1) % n;
      if (t === 0) S.round++;
      if (!S.players[t].out) break;
    }
    S.turn = t;
  }

  async function loop() {
    const g = gen;
    try {
      while (!finished()) {
        NP.store.saveGame(S);
        await playTurn(cur());
        check(g);
        if (finished()) break;
        nextTurn();
      }
      check(g);
      NP.store.saveGame(null);
      NP.sfx.win();
      NP.host.haptic([0, 40, 80, 40, 80, 60]);
      ui().gameOver(ranking());
    } catch (e) {
      if (!(e instanceof Cancelled)) {
        console.error(e);
        ui().toast('Something went wrong: ' + e.message);
      }
    }
  }

  function begin() {
    gen++;
    ui().startBoard(S);
    loop();
  }

  NP.game = {
    newGame(cfg) {
      S = {
        v: 1,
        players: cfg.players.map((pl, id) => ({
          id,
          name: pl.name,
          token: pl.token,
          color: B.COLORS[id],
          cpu: !!pl.cpu,
          cash: RULES.startCash,
          pos: B.PAYDAY,
          frozen: false,
          out: false,
          outAt: 0,
          shield: 0,
          defrost: 0,
          coupon: 0,
        })),
        owner: TILES.map(() => -1),
        level: TILES.map(() => 0),
        jackpot: 0,
        round: 1,
        maxRounds: cfg.maxRounds || 0,
        turn: 0,
        turnCount: 0,
        decks: {
          lucky: { order: shuffle(B.LUCKY.map((_, k) => k)), pos: 0 },
          mystery: { order: shuffle(B.MYSTERY.map((_, k) => k)), pos: 0 },
        },
        log: [],
        over: false,
        boomSeen: 0,
      };
      log('Welcome to Nicko Pay! Buy places, upgrade them, and collect fees.');
      begin();
    },
    resume(saved) {
      S = saved;
      log(`Game resumed: round ${S.round}`);
      begin();
    },
    stop() {
      gen++;
      S = null;
    },
    get state() { return S; },
    get running() { return !!S; },
    fee, value, buyoutPrice, sellPrice, netWorth, ownedBy, ownsDistrict, canBuyOut, ranking,
    boom: () => (S ? boom() : 1),
  };
})(window.NP = window.NP || {});
