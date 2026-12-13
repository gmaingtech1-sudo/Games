/* The Magic Ruby — the story, part three: Chapters Thirteen to Twenty and the Epilogue.
   Every line of dialogue comes from the book. Narration is the book's own
   words, shortened where a picture already tells it. */
(function (MR) {
  'use strict';

  const E = MR.engine;
  const U = MR.util;
  const A = MR.art;
  const C = MR.chapters;
  const { T, wait, both, prop, rubyAt } = MR.S;
  const P = MR.S.PROPS;

  MR.journalDefs.push(
    { cat: 'text', key: 'artefacts', name: 'The six artefacts', text: 'The ruby was not created alone. It was one of several objects entrusted with protecting the balance of Eldoria. Each carried a different part of the guardians’ power, and together they formed a defence against the darkness.\n\nAfter the war, they were separated and hidden in different places, so that no enemy could gather them.' },
    { cat: 'who', key: 'shadowking', name: 'The Shadow King', text: 'The enemy who sought to command the darkness and claim the First Light. The old records say only this: he was not destroyed, and his power remains beyond the veil.' },
    { cat: 'who', key: 'malvek', name: 'Lord Malvek', text: 'A slender man with a pale face and cold eyes, who has searched for the Magic Ruby for many years. His followers wear silver clasps shaped like twisted serpents.' },
    { cat: 'text', key: 'patience', name: 'Courage and patience', text: 'Courage is not the same as rushing towards danger. A brave person must sometimes hold back, observe and think before taking the next step. If you act without considering the consequences, you may lose the very person you are trying to save.' },
    { cat: 'text', key: 'purpose', name: 'The Chamber of Secrets', text: 'The guardians were not chosen because they possessed the greatest strength. They were chosen because they understood the purpose of the light.\n\nThe Ruby shall answer the hand that bears it, but its heart shall answer the purpose of that hand.' },
    { cat: 'text', key: 'restore', name: 'What darkness has broken', text: 'The light was given not only to shield what remained, but to restore what darkness had broken.' },
    { cat: 'text', key: 'friends', name: 'What the Ruby answered', text: 'The Ruby had not answered his anger or his desire to defeat Malvek. It had answered his determination to protect the people he cared about.\n\nPower may help you stand against darkness, but courage, wisdom and friendship will help you decide what to do with it.' },
    { cat: 'who', key: 'watch', art: 'watch', name: 'The golden watch', text: 'A golden watch on a black velvet cushion, with six tiny symbols around its face. Its hands had been still for longer than anyone could remember. Now it has begun to tick, and to remember.' },
  );

  /* ---------- Props ---------- */

  // Alaric's tracking crystal on its little stand.
  P.crystal = function (g, t, a) {
    const k = a.k == null ? 0.6 : a.k;
    U.roundRect(g, -9, -5, 18, 5, 1); A.fillStroke(g, '#3a2a1a', 1);
    g.beginPath(); g.moveTo(0, -28); g.lineTo(8, -16); g.lineTo(0, -5); g.lineTo(-8, -16); g.closePath();
    g.fillStyle = 'rgba(150,200,255,0.6)'; g.fill();
    g.strokeStyle = '#dff0ff'; g.lineWidth = 1; g.stroke();
    const f = 0.5 + 0.5 * Math.abs(Math.sin(t * 7) * Math.sin(t * 2.3));
    U.glow(g, 0, -16, 20, a.red ? '#ff4a3a' : '#7ac8ff', k * f);
  };
  // Malvek's black token, pulsing red when it finds the Ruby.
  P.token = function (g, t, a) {
    U.ellipse(g, 0, 0, 5, 5); A.fillStroke(g, '#0e0a12', 1);
    U.glow(g, 0, 0, 14, '#ff2a2a', (a.k == null ? 1 : a.k) * (0.35 + 0.45 * Math.max(0, Math.sin(t * 4))));
  };
  // A fallen block of stone to hide behind.
  P.block = function (g) {
    U.roundRect(g, -30, -26, 60, 26, 3); A.fillStroke(g, '#4a4458', 1.3);
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-20, -26); g.lineTo(-14, 0); g.moveTo(12, -26); g.lineTo(18, -10); g.stroke();
  };
  // The floating black message with its red writing and twisted serpent.
  P.letter = function (g, t, a) {
    const k = a.k == null ? 1 : a.k;
    g.save();
    g.globalAlpha *= k;
    U.glow(g, 0, -34, 46, '#ff2a2a', 0.35);
    U.roundRect(g, -26, -54, 52, 38, 2);
    g.fillStyle = '#0a0608'; g.fill();
    g.strokeStyle = '#3a0a10'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = '#ff5a5a'; g.lineWidth = 1;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-20, -48 + i * 6); g.lineTo(i === 3 ? 4 : 20, -48 + i * 6); g.stroke(); }
    g.strokeStyle = '#ff3a3a'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-6, -20); g.bezierCurveTo(-12, -26, 0, -28, 0, -23); g.bezierCurveTo(0, -18, 12, -20, 6, -26); g.stroke();
    g.restore();
  };
  // The protective ring of light that rises around Leo and his friends.
  P.ringLight = function (g, t, a) {
    const k = a.k == null ? 1 : a.k;
    const r = a.r || 80;
    g.save();
    g.globalAlpha *= k;
    U.glow(g, 0, -40, r * 1.2, '#ff4a3a', 0.2 + (a.crack ? 0.1 * Math.sin(t * 30) : 0));
    g.strokeStyle = 'rgba(255,200,160,0.85)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(0, -4, r, r * 0.2, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255,120,90,0.4)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(0, -8, r * 0.96, 92 + Math.sin(t * 3) * 3, 0, Math.PI, 0); g.stroke();
    if (a.crack) {
      g.strokeStyle = 'rgba(30,0,40,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(r * 0.6, -70); g.lineTo(r * 0.5, -50); g.lineTo(r * 0.64, -36); g.lineTo(r * 0.54, -16); g.stroke();
    }
    g.restore();
  };
  // A dark opening spreading across the wall like an ink stain.
  P.inkHole = function (g, t, a) {
    const k = a.k == null ? 1 : a.k;
    for (let i = 0; i < 6; i++) U.glow(g, Math.sin(t * 2 + i) * 8, -54 + Math.cos(t * 1.5 + i) * 12, 44 * k, '#000000', 0.85);
    U.ellipse(g, 0, -54, 28 * k, 56 * k);
    g.fillStyle = '#030006'; g.fill();
    g.strokeStyle = 'rgba(140,60,220,0.5)'; g.lineWidth = 2; g.stroke();
  };
  // A circle of black mist opening in the ground.
  P.pit = function (g, t, a) {
    const k = a.k == null ? 1 : a.k;
    U.ellipse(g, 0, -2, 34 * k, 8 * k);
    g.fillStyle = '#05000a'; g.fill();
    for (let i = 0; i < 4; i++) U.glow(g, (i - 1.5) * 14 * k, -8 + Math.sin(t * 3 + i) * 3, 18 * k, '#2a0a3a', 0.7);
  };

  // Everyone in `ids` walks on the spot (or stops) while a mini-game moves them along.
  function treadmill(ids, moving, dt) {
    for (const id of ids) {
      const a = E.actor(id);
      if (!a || a.kind !== 'person') continue;
      if (moving) { a.walk = (a.walk || 0) + dt * 9; a.pose = null; }
      else if (a.walk != null) { a.walk = null; a.pose = 'stand'; }
    }
  }
  const px = (id) => E.pos(id);

  /* ---------- Chapter Thirteen ---------- */

  C.push({
    id: 'ch13', label: 'Chapter Thirteen', title: 'The Secret of the Ancient War',
    scenes: [
      async () => {
        E.bg('ferns');
        E.cast({ leo: { x: 0.36, face: 1, mood: 'worried' }, emma: { x: 0.52, face: -1 }, oliver: { x: 0.2, face: 1, branch: true }, pip: { perch: 'oliver' } });
        await T(
          'The three friends stood quietly beneath the towering trees, listening as the last echo of the creature’s howl faded into the distance. The sight of the moon deer struggling against the dark magic had left Leo with more questions than answers.',
          ['emma', 'We should get back to the pillar. The Silver Leaf may be more important than we realise, and we cannot leave it behind.'],
          ['oliver', 'Can we collect it quickly? I have had quite enough of this forest for one day. First, the trees play hide and seek, then a monster tries to turn me into its lunch. I would rather spend the rest of the afternoon somewhere with chairs.'],
          ['pip', 'You complain more than an old wizard with a broken wand.'],
          ['oliver', 'And you talk more than one. I suppose we all have our problems.'],
          async () => E.mood({ leo: 'calm' }),
          ['leo', 'Do you think it will recover?'],
          ['pip', 'I hope so. The moon deer were once protectors of this forest. If something can corrupt a creature as peaceful as that, then the darkness must be stronger than we thought.'],
        );
        await both(E.move('leo', 1.1, 2.6), E.move('emma', 1.2, 2.6), E.move('oliver', 1.0, 2.8));
      },
      async () => {
        E.bg('pool', { open: true });
        E.cast({ leo: { x: 0.38, face: 1, pose: 'hold', ruby: true, rubyGlow: 0.5 }, emma: { x: 0.62, face: 1 }, oliver: { x: 0.2, face: 1, branch: true }, pip: { perch: 'oliver' } });
        E.setFade(1);
        E.fade(0, 0.8);
        await T(
          'They retraced their steps, following the trail of silver markings. The forest seemed quieter than before, and even the colourful flowers had closed their petals. At last they reached the clearing where the stone pillar stood. The Silver Leaf was still inside its narrow compartment.',
          ['oliver', 'There it is. Our little leaf. I hope it has something useful to say after all the trouble it has caused.'],
        );
        await E.move('emma', 0.72, 0.6);
        E.pose('emma', 'reach');
        await wait(0.4);
        E.set({ leaf: false }, true);
        E.pose('emma', 'hold', { leaf: true });
        E.face({ emma: -1 });
        E.sfx('glow');
        E.sfx('rumble');
        E.shake(3, 1.2);
        await T(
          'The small silver fragment Emma had found fitted neatly against one broken edge. The moment her fingers touched its surface, the markings began to glow. A soft humming sound filled the clearing, and the ground beneath their feet trembled.',
          async () => { E.cast({ pip: { perch: null, x: 0.3, y: 0.75, fly: true, mood: 'scared' } }, true); },
          ['pip', 'Put it back! Something is waking up!'],
        );
        E.mood({ emma: 'surprised' });
        await E.move('leo', 0.6, 0.5, { pose: 'hold' });
        E.face({ leo: 1 });
        E.fear = 0.25;
        await E.play('beam', {
          gentle: true, coach: 'pip', misses: 4,
          targets: [{ kind: 'symbol', key: 'leaf', x: 0.82, y: 0.5, r: 0.07, glow: '#dfe8ff' }],
          prompt: 'Leo steadies Emma’s hand. Guide the Ruby’s light to the leaf on the pillar.',
          barks: { fizzle: 'Too little! Let it gather!', burst: 'Gently! Gently!' },
          hint: 'Hold on the leaf symbol and let go while the light is still in the gold band.',
        });
        E.fear = 0;
        E.sfx('grind');
        E.sfx('rumble');
        E.shake(8, 1.4);
        E.set({ stairs: true }, true);
        E.mood({ emma: 'calm', pip: 'calm' });
        E.cast({ pip: { fly: false, y: 0.73 } }, true);
        await T(
          'A deep rumble rolled beneath the earth, and the stone pillar slowly divided into two halves. Behind it was a dark opening, with a flight of narrow steps descending into the ground.',
          ['oliver', 'Of course. Why would there be an ordinary door when we can have a mysterious staircase leading underground?'],
          ['emma', 'I think this object is a key. The pillar was hiding something.'],
          ['leo', 'We should find out what is down there.'],
          ['oliver', 'Should we? Because I can think of several reasons why we shouldn’t.'],
          ['pip', 'There is old magic below us. Very old magic. I can feel it through the ground.'],
          ['emma', 'These markings are similar to the ones on the pillar. Whoever built this place wanted it hidden.'],
          'Leo remembered the damaged creature and the strange darkness that had surrounded it. Perhaps the chamber contained something that could explain what was happening in the forest. He took a deep breath and stepped onto the first stair.',
        );
        await E.move('leo', 0.82, 0.8);
        await E.fade(1, 0.8);
      },
      async () => {
        E.bg('archive', { wall: [0, 0, 0] });
        E.cast({
          leo: { x: 0.14, face: 1, pose: 'hold', ruby: true, rubyGlow: 0.5 },
          emma: { x: 0.3, face: 1, leaf: true, pose: 'hold' },
          oliver: { x: 0.84, face: -1 },
          pip: { x: 0.7, y: 0.75, face: -1 },
        });
        E.setFade(1);
        E.fade(0, 1);
        await T(
          'The staircase descended much farther than they expected, winding beneath thick roots and layers of ancient stone. At the bottom, they entered a vast underground chamber. In the centre stood a circular table with a raised stone surface, surrounded by six empty spaces shaped like different symbols.',
          ['emma', 'Look at this place. It must have been here for hundreds of years.'],
          ['oliver', 'Hundreds? I would say thousands. Even the dust looks ancient.'],
          async () => { await E.move('pip', 0.62, 0.5); E.mood({ pip: 'worried' }); },
          ['pip', 'I know this place.'],
          ['leo', 'You’ve been here before?'],
          ['pip', 'I don’t think so. But something about it feels familiar.'],
        );
        const seen = {};
        await E.explore({
          prompt: 'Look around the chamber',
          spots: [
            {
              id: 'table', x: 0.5, y: 0.78, label: 'The circular table', run: async () => {
                seen.table = true;
                await E.move('emma', 0.36, 0.4);
                E.pose('emma', 'reach', { leaf: false });
                E.set({ leaf: true }, true);
                E.sfx('glow');
                await wait(0.4);
                E.pose('emma', 'stand');
                E.sfx('sparkle');
                E.set({ symbols: 1 }, true);
                E.pose('leo', 'hold', { rubyGlow: 1 });
                await T(
                  'Emma placed the Silver Leaf in the first empty space. A gentle vibration passed through the table, and a circle of light spread across its surface. Six symbols appeared, floating in the air: the ruby, a ring, a watch, a sword, a crown and a shape Leo could not identify.',
                  ['leo', 'Those are the same symbols we saw on the parchment in Professor Alaric’s tower.'],
                  ['emma', 'They must represent the objects mentioned in the old records. Perhaps each symbol belongs to a different artefact.'],
                  ['oliver', 'So, the ruby isn’t the only magical object hidden in Eldoria?'],
                  ['emma', 'That’s what it looks like.'],
                );
                E.sfx('chime');
                E.set({ wall: [1, 0, 0] }, true);
                await T(
                  'A low sound echoed through the chamber. The wall behind the table began to glow, revealing rows of writing that had been hidden beneath layers of dust.',
                  ['emma', 'This is an archive. A place where the guardians kept their records.'],
                );
              },
            },
            {
              id: 'wall1', x: 0.16, y: 0.2, label: 'Glowing writing', when: () => seen.table, run: async () => {
                seen.wall1 = true;
                await E.play('reveal', {
                  title: 'The first wall',
                  lines: ['When darkness rose against the light,', 'the guardians fashioned vessels', 'of protection from the power', 'of the First Light.'],
                  symbols: ['ruby', 'leaf'],
                  prompt: 'Rub away the dust so Emma can read it.',
                });
                await T(
                  ['emma', 'It says this chamber was built by the first guardians of Eldoria. They gathered here to preserve the history of the First Light and the objects created to protect it.'],
                  ['oliver', 'Vessels? Does that mean the ruby was made here?'],
                  ['emma', 'Not necessarily. It says they were created during the war, but this record doesn’t explain exactly where.'],
                  ['leo', 'So, the ruby was made to protect Eldoria?'],
                  ['emma', 'It seems so. The records describe it as a vessel of living light, created to resist the darkness that threatened the kingdoms.'],
                );
                E.sfx('chime');
                E.set({ wall: [1, 1, 0] }, true);
              },
            },
            {
              id: 'wall2', x: 0.49, y: 0.2, label: 'A picture of a battle', when: () => seen.wall1, run: async () => {
                seen.wall2 = true;
                E.setTint('#3a0a10', 0.25);
                E.sfx('rumble');
                await T(
                  'This time, the writing was accompanied by an image of a great battlefield. Towers stood broken in the distance, and strange shadows stretched across the land. Figures carrying glowing objects stood together against a dark wave that seemed to swallow everything in its path.',
                  ['leo', 'That’s the war I saw. When I first touched the ruby, I saw a kingdom being attacked. This must be part of it.'],
                  ['emma', 'The inscription says the conflict lasted for many years. The guardians fought to protect the First Light, but their enemies wanted to control it.'],
                  ['oliver', 'Who were their enemies?'],
                  ['emma', 'It doesn’t give a clear answer here. Some of the names have been destroyed.'],
                );
                E.setTint(null);
                E.sfx('chime');
                E.set({ wall: [1, 1, 1] }, true);
              },
            },
            {
              id: 'wall3', x: 0.82, y: 0.2, label: 'Six symbols in a circle', when: () => seen.wall2, run: async () => {
                seen.wall3 = true;
                E.journal('artefacts', 'The six artefacts');
                await T(
                  ['emma', 'The ruby was not created alone. It was one of several objects entrusted with protecting the balance of Eldoria. Each carried a different part of the guardians’ power, and together they formed a defence against the darkness.'],
                  ['leo', 'Does it say what the others can do?'],
                  ['emma', 'Not clearly. The writing mentions that the objects were separated after the war. They were hidden in different places so that no enemy could gather them.'],
                  ['oliver', 'That sounds like a very sensible idea. If someone wants to steal everything, make sure everything isn’t in the same place.'],
                  async () => { E.mood({ pip: 'worried' }); E.face({ pip: 1 }); },
                  'Pip had been staring at the symbol of the ring. His ears were twitching, and his eyes seemed fixed on something far beyond the chamber.',
                  ['leo', 'Do you recognise it?'],
                  ['pip', 'No. I mean, perhaps. I have seen something like it before, but I cannot remember where.'],
                  ['oliver', 'You seem to say that quite often.'],
                  ['pip', 'Would you rather I made something up?'],
                  ['oliver', 'No, but it would be nice if your memory worked as well as your mouth.'],
                  async () => E.face({ pip: -1 }),
                  ['emma', 'There’s something here about the final days of the war. The guardians realised they could not keep fighting forever. They decided to hide the artefacts and protect the knowledge of their locations.'],
                  ['leo', 'What happened to the ruby?'],
                  ['emma', 'It says the ruby was entrusted to a guardian before the last stronghold fell. The guardian carried it away, but the rest of the sentence is missing.'],
                );
                E.sfx('voice');
                await T('The chamber suddenly grew colder. A faint whisper seemed to move through the walls, and the light above the table flickered.');
              },
            },
            {
              id: 'door', x: 0.5, y: 0.44, label: 'A narrow doorway', exit: true, when: () => seen.wall3, run: async () => {
                await both(E.move('leo', 0.4, 0.6), E.move('emma', 0.56, 0.5));
                E.face({ leo: 1, emma: -1 });
                E.set({ door: true }, true);
                E.sfx('page');
                await T(
                  ['leo', 'What is that?'],
                  ['emma', 'It looks like another record room.'],
                  'Above the doorway, one inscription remained intact. Emma brushed away the dust and began reading. Her voice became quieter as she reached the final words.',
                  ['emma', 'Here is the name of the one who led the darkness.'],
                  ['leo', 'Who?'],
                );
                E.music('doom');
                E.sfx('dark');
                E.journal('shadowking', 'The Shadow King');
                await T(
                  ['emma', 'The Shadow King.'],
                  'The name seemed to linger in the air after she spoke it. Even Pip stopped moving.',
                  ['oliver', 'Is that a person?'],
                  ['emma', 'I don’t know. The records don’t explain who he was. They only describe him as the enemy who sought to command the darkness and claim the First Light.'],
                  ['leo', 'Was he defeated?'],
                  ['emma', 'It says the guardians resisted him, but the final account is damaged. I can only make out a few words.'],
                  ['emma', 'The Shadow King… was not destroyed… his power… beyond the veil…'],
                );
              },
            },
          ],
        });
        E.sfx('whoosh');
        E.set({ dark: 1, symbols: 0, wall: [0, 0, 0], door: false }, true);
        E.mood({ oliver: 'scared', emma: 'worried', leo: 'scared' });
        await T(
          'A sudden gust swept through the chamber, extinguishing the lantern in Oliver’s hand. Darkness filled the room.',
          ['oliver', 'Please tell me that was supposed to happen.'],
          ['pip', 'No. Something has disturbed the old magic.'],
        );
        E.pose('leo', 'raise', { rubyGlow: 0.8 });
        E.mood({ leo: 'worried' });
        await wait(0.15);
        await E.play('hold', {
          target: rubyAt('leo'), r: 0.08, time: 3, coach: 'leo',
          prompt: 'Hold on the Ruby to light the chamber. Keep your finger still.',
          moved: 'Steady…',
          onTick: (p) => { E.o().dark = 1 - p * 0.75; },
        });
        E.set({ dark: 0.25 }, true);
        E.setTint('#ff2a2a', 0.08);
        E.sfx('crack');
        E.shake(6, 1);
        await T(
          'A weak red light spread across the chamber, revealing the shelves and pillars. The inscription above the doorway had begun to crack, and small pieces of stone fell to the floor.',
          ['emma', 'Get away from the wall!'],
        );
        await both(E.move('leo', 0.22, 0.5), E.move('emma', 0.7, 0.5), E.move('oliver', 0.86, 0.3), E.move('pip', 0.76, 0.3));
        E.sfx('rumble');
        E.shake(9, 1.2);
        E.sfx('flash');
        const r = E.pos('leo').ruby;
        E.ring(r[0], r[1], '#ff6a5a', E.W * 0.7, 1, 4);
        E.set({ symbols: 1 }, true);
        E.cast({ dark: prop('shadow', { x: 0.5, y: 0.66, scale: 2.4, k: 1 }) }, true);
        await wait(1.6);
        E.remove('dark');
        E.set({ symbols: 0 }, true);
        E.setTint(null);
        await T(
          'For an instant, another image appeared above the table. It showed the six symbols once more, but this time they were surrounded by a dark shape. The image vanished almost immediately.',
          ['oliver', 'What was that?'],
          ['emma', 'I don’t know. But I think the records are warning us that the artefacts are connected.'],
          ['leo', 'If someone finds all of them, they could use them together.'],
          ['emma', 'The records don’t tell us exactly what would happen, but it seems the guardians feared that possibility.'],
          ['pip', 'Then we must make sure the wrong hands never find them.'],
          ['oliver', 'I agree completely. And I suggest we do it somewhere that doesn’t shake every time someone mentions a mysterious king.'],
        );
        await E.move('leo', 0.4, 0.5);
        E.pose('leo', 'reach');
        E.set({ leaf: false }, true);
        E.sfx('glow');
        await wait(0.4);
        E.pose('leo', 'hold');
        await T('Leo carefully lifted the Silver Leaf from the table. The light on the walls faded until only the ruby’s gentle glow remained. The Shadow King had not been destroyed. Somewhere beyond the history preserved in this chamber, an enemy was still waiting.');
        await E.fade(1, 1);
      },
      async () => {
        E.bg('pool', { stairs: true, open: false });
        E.cast({ leo: { x: 0.6, face: -1, ruby: true, pose: 'hold' }, emma: { x: 0.46, face: 1, leaf: true, pose: 'hold' }, oliver: { x: 0.3, face: 1, branch: true }, pip: { x: 0.68, y: 0.76, face: 1 } });
        E.setFade(1);
        E.fade(0, 1);
        await wait(0.8);
        E.sfx('grind');
        E.shake(3, 0.8);
        E.set({ stairs: false }, true);
        await wait(0.5);
        E.sfx('chime');
        E.glowFx(0.82 * E.W, 0.5 * E.H, 40, '#c8ffb0', 2);
        E.face({ leo: 1 });
        E.mood({ pip: 'worried' });
        await T(
          'As they emerged beneath the trees, the stone pillar slowly closed, concealing the staircase once more. For a moment, a faint symbol appeared on its surface: the same strange mark that Pip had recognised but could not explain.',
          ['leo', 'Pip? What is it?'],
          ['pip', 'Nothing. I just wish I knew why that symbol feels so familiar.'],
          'Leo slipped the Silver Leaf safely into Emma’s satchel and looked towards the distant hills. They needed to return to Professor Alaric. But one question troubled him more than the others.',
          ['leo', 'If the Shadow King had never been destroyed, how long had he been waiting for the ruby to awaken?', { thought: true }],
        );
        E.pose('emma', 'stand', { leaf: false });
        await E.fade(1, 1.2);
      },
    ],
  });

  /* ---------- Chapter Fourteen ---------- */

  C.push({
    id: 'ch14', label: 'Chapter Fourteen', title: 'Lord Malvek’s Plan',
    scenes: [
      async () => {
        E.bg('fortress');
        E.cast({ malvek: { spec: 'stranger', x: 0.5, face: -1, pose: 'hold' } });
        E.setFade(1);
        E.fade(0, 1.4);
        await T(
          'Far beyond the Enchanted Forest, where the mountains rose like the jagged teeth of some ancient beast, stood a fortress that few dared approach. Even the wind behaved strangely there, circling the fortress before rushing away.',
          'Lord Malvek stood before a tall window. He was a slender man with a pale face and cold eyes, dressed in a long dark coat. In one hand he held a small black instrument with a glass surface.',
        );
        E.journal('malvek', 'Lord Malvek');
        const h = px('malvek');
        E.sfx('glow');
        E.glowFx(h.ruby[0], h.ruby[1], 26, '#ff2a2a', 2);
        await T(
          'For many years, he had searched for one object above all others: the Magic Ruby. More than once, the trail had disappeared like footprints in falling snow. But now the search was over. A faint red light shimmered beneath the glass.',
          ['malvek', 'At last. After all these years, you have finally revealed yourself.'],
        );
        E.sfx('creak');
        E.cast({ follower: { x: 1.15, face: -1 }, f2: { spec: 'follower', x: 1.3, face: -1 }, f3: { spec: 'follower', x: 1.45, face: -1 } }, true);
        await both(E.move('follower', 0.72, 1.6), E.move('f2', 0.84, 1.6), E.move('f3', 0.96, 1.6));
        E.pose('follower', 'kneel'); E.pose('f2', 'kneel'); E.pose('f3', 'kneel');
        await T(
          'Three figures entered the chamber. Each wore a narrow silver clasp shaped like a twisted serpent, the mark of Malvek’s followers.',
          ['follower', 'You sent for us, my lord.'],
          ['malvek', 'I did. The Ruby has been found.'],
          ['follower', 'Is the signal certain?', { name: 'The second follower' }],
          async () => { E.face({ malvek: 1 }); E.pose('malvek', 'stand'); },
          ['malvek', 'Would you question my instruments?'],
          ['follower', 'No, my lord. I meant no disrespect.', { name: 'The second follower' }],
          ['malvek', 'Then listen carefully. The Ruby is no ordinary treasure. It was created from the power of the First Light, the ancient source from which the magic of Eldoria flows. Its power was hidden for a reason.'],
        );
        E.pose('follower', 'stand'); E.pose('f2', 'stand'); E.pose('f3', 'stand');
        await E.move('malvek', 0.28, 1.2);
        E.pose('malvek', 'point');
        E.sfx('dark');
        E.glowFx(0.3 * E.W, 0.69 * E.H, 24, '#ff2a2a', 1.6);
        E.face({ malvek: 1 });
        await T(
          'An ancient map lay across a stone table. Several locations had been marked in dark ink, while a red circle had recently appeared near the Enchanted Forest.',
          ['malvek', 'Possessing the Ruby will bring me closer to unlocking the First Light itself. Imagine what that would mean. The strength of every ancient enchantment, the power that shaped this world, all within reach.'],
          ['follower', 'And once you possess it, my lord?'],
          ['malvek', 'Then no kingdom, wizard or guardian will stand in my way.'],
          ['malvek', 'The new guardian is a boy. A child who has barely begun to understand what he carries. His inexperience is our advantage.'],
          ['follower', 'Shall we destroy him?', { name: 'The third follower' }],
          async () => { E.pose('malvek', 'stand'); E.mood({ malvek: 'angry' }); },
          ['malvek', 'Absolutely not. I want the boy alive, and I want the Ruby intact. The connection between them may be important. If the artefact has chosen him, taking it by force without understanding that bond could be troublesome.'],
        );
        await E.move('malvek', 0.6, 1);
        E.pose('malvek', 'reach');
        E.pose('follower', 'reach');
        E.sfx('dark');
        E.glowFx(0.66 * E.W, E.pos('follower').ruby[1], 20, '#9a6aff', 1.4);
        await T(
          'He pressed a small black token into the tallest follower’s hand. A faint symbol glimmered across its surface before disappearing.',
          ['malvek', 'Take this. It will help you trace the Ruby’s energy. Find the boy, capture him and bring both him and the artefact to me. Do not underestimate the others travelling with him. One is an experienced wizard, and the children may prove more troublesome than they appear.'],
          ['follower', 'And if they resist?'],
          ['malvek', 'Use whatever means are necessary to overcome them, but do not damage the Ruby. I will not tolerate carelessness.'],
          ['malvek', 'There is something else. Their movements have been watched, and I want to know where they are heading next. Do not allow them to disappear into the forests.'],
          ['follower', 'We will not fail you, my lord.'],
        );
        E.pose('malvek', 'stand');
        E.pose('follower', 'stand');
        await both(E.move('follower', 1.2, 1.4), E.move('f2', 1.3, 1.2), E.move('f3', 1.4, 1));
        E.sfx('creak');
        E.face({ malvek: -1 });
        E.mood({ malvek: 'calm' });
        await T(['malvek', 'Run while you can, young guardian. You have no idea how long I have waited for you.']);
        await E.fade(1, 1.2);
      },
      async () => {
        E.bg('ferns');
        E.cast({ leo: { x: 0.44, face: 1 }, emma: { x: 0.3, face: 1, leaf: true, pose: 'hold' }, oliver: { x: 0.16, face: 1 }, pip: { perch: 'oliver' } });
        E.setFade(1);
        E.fade(0, 1);
        await T(
          'Meanwhile, the afternoon light was beginning to fade over the Enchanted Forest. Even Oliver, who could usually talk enough to fill a whole carriage, seemed unusually thoughtful.',
          ['oliver', 'I still cannot believe all those artefacts were created to protect Eldoria. And we thought we were just looking for a leaf.'],
          ['emma', 'Technically, we were looking for a Silver Leaf. There is a difference.'],
          ['oliver', 'That is not the point, Emma.'],
          ['emma', 'Then what is?'],
          ['oliver', 'The point is that a simple afternoon adventure has turned into an ancient mystery involving a missing gemstone, a forgotten war and someone called the Shadow King. I think we deserve a medal.'],
          ['pip', 'Perhaps you should ask for a medal after you stop complaining about the walking.'],
          ['oliver', 'I am not complaining. I am making an observation.'],
          ['pip', 'Your observations sound remarkably like complaints.'],
          async () => { E.mood({ leo: 'happy' }); await wait(0.6); E.mood({ leo: 'worried' }); },
          ['leo', 'Do you think the Shadow King is still alive?'],
          ['emma', 'The inscription said he was not destroyed. That could mean many things. It could mean he escaped, or that his power survived even if he did not.'],
          ['oliver', 'I would prefer it if he were completely gone. Permanently. Never coming back. That sort of thing.'],
          ['pip', 'That would be convenient.'],
          ['oliver', 'Thank you. At least someone understands me.'],
        );
        await both(E.move('leo', 1.1, 2.2), E.move('emma', 1.0, 2.4), E.move('oliver', 0.9, 2.6));
      },
      async () => {
        E.bg('towerExt');
        E.cast({ leo: { x: 0.12, face: 1 }, emma: { x: 0.0, face: 1, leaf: true, pose: 'hold' }, oliver: { x: -0.1, face: 1 }, pip: { perch: 'oliver' } });
        await both(E.move('leo', 0.36, 1.4), E.move('emma', 0.24, 1.4), E.move('oliver', 0.12, 1.4));
        E.sfx('creak');
        E.cast({ alaric: { x: 0.52, face: -1, pose: 'staff', alpha: 0, mood: 'worried' } }, true);
        await E.tween(E.actor('alaric'), 'alpha', 1, 0.6);
        await T(
          'The tower door opened before they could knock. Professor Alaric stood in the doorway, his expression more serious than Leo had ever seen it.',
          ['alaric', 'You have returned. Come inside. Quickly.'],
          ['oliver', 'That sounds welcoming.'],
          ['pip', 'Perhaps he has prepared a feast.'],
          ['emma', 'Or perhaps he has discovered something.'],
        );
        await both(E.move('leo', 0.5, 0.8), E.move('emma', 0.48, 0.9), E.move('oliver', 0.46, 1));
        await E.fade(1, 0.5);
        E.cast({}, false);
        E.setFade(1);
        await wait(0.2);
        E.sfx('knock');
        await wait(0.3);
        E.sfx('glow');
        E.flash('#7ac8ff', 0.3);
        await T('The door shut behind them with a heavy thud, and the wizard turned the lock. He raised one hand and whispered a few words. A thin line of blue light travelled around the doorframe before disappearing into the stone.');
      },
      async () => {
        E.bg('towerLibrary', { map: true });
        E.cast({
          alaric: { x: 0.74, face: -1, pose: 'staff', mood: 'worried' },
          crystal: prop('crystal', { x: 0.62, y: 0.72, k: 0.8 }),
          leo: { x: 0.36, face: 1, mood: 'worried' },
          emma: { x: 0.22, face: 1 },
          oliver: { x: 0.1, face: 1 },
          pip: { x: 0.48, y: 0.75, face: 1 },
        });
        E.setFade(1);
        E.fade(0, 0.8);
        await T(
          ['leo', 'Professor, is something wrong?'],
          'Several books lay open across his desk. A small crystal device sat beside them, its surface flickering with uneven flashes of light.',
          ['alaric', 'I have been investigating the disturbances along the eastern borders. But I discovered something far more troubling this afternoon.'],
          ['emma', 'What is it?'],
          ['alaric', 'Someone has been sending information about our movements to an unknown person.'],
          async () => E.mood({ oliver: 'surprised' }),
          ['oliver', 'Someone has been following us?'],
          ['alaric', 'Not exactly. I believe someone has been watching us from a distance, gathering details about where we go and what we are searching for. The information has been passed on through a hidden magical signal.'],
          ['leo', 'How did you find out?'],
          async () => { E.pose('alaric', 'point'); E.sfx('glow'); },
          ['alaric', 'This is a tracking crystal. I use it to monitor certain magical disturbances around the tower. Earlier today, I noticed a second signal moving alongside ours. It was weak, but it carried fragments of our recent movements.'],
        );
        E.setTint('#0a1a40', 0.45);
        E.cast({ crystal: { red: true, k: 1 } }, true);
        await E.play('spot', {
          kind: 'crystal', count: 3, show: 1.6, misses: 4, sfx: 'blip',
          spots: [[0.22, 0.34], [0.46, 0.28], [0.72, 0.36], [0.34, 0.48], [0.6, 0.5], [0.82, 0.46]],
          prompt: 'The crystal shows the forest path. Tap the second signal each time it flickers.',
          hint: 'Watch the whole picture. The red signal only flickers for a moment.',
        });
        E.setTint(null);
        E.cast({ crystal: { red: false, k: 0.8 } }, true);
        E.pose('alaric', 'staff');
        await T(
          ['emma', 'Could it have followed us into the forest?'],
          ['alaric', 'It is possible, although I cannot be certain. I traced the signal back to the tower’s outer protective boundary. Someone has managed to obtain information from within the area I believed to be secure.'],
          ['leo', 'Are you saying someone here has betrayed us?'],
          ['alaric', 'I am saying that someone has provided information about us. Whether that person is inside the tower or has found another way to access our movements, I have not yet discovered.'],
          ['pip', 'That is not good. Not good at all.'],
          ['oliver', 'Well, I vote we find the person responsible and have a very serious conversation with them.'],
          ['pip', 'An excellent suggestion. You may begin by asking the walls. They have been listening to us all afternoon.'],
          ['oliver', 'That is not funny.'],
          ['pip', 'I thought it was rather good.'],
          ['emma', 'What information could the person have sent?'],
          ['alaric', 'Enough to tell our enemies where we have travelled, who is accompanying us and possibly what we have discovered. They may even know that we found the underground chamber.'],
        );
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.9 });
        E.sfx('glow');
        await T(
          ['leo', 'Does this mean they know about the Ruby?'],
          ['alaric', 'I fear they do.'],
          'The room seemed to grow colder. Leo remembered the dark figure he had seen near the library in Ashbourne. He had hoped the danger was far away, but now it felt as though it had been walking just behind them all along.',
          ['oliver', 'Who would want it?'],
          ['alaric', 'There are those who have spent many years searching for ancient artefacts. Some seek knowledge, while others desire the power they contain. The awakening of the Ruby has made it impossible for us to remain unnoticed.'],
          ['leo', 'Do you think it is the same person who was watching us in Ashbourne?'],
          ['alaric', 'It may be connected. But I will not make assumptions until I have evidence.'],
          ['emma', 'Then we should tell you everything we discovered beneath the pillar. The six symbols, the ancient guardians and the records about the First Light.'],
          ['alaric', 'You found the records?'],
          'Emma described the ancient war, the artefacts created from the First Light and the decision to hide them in different places. When she mentioned the Shadow King, Alaric became very still.',
          ['alaric', 'Did the inscription say anything more about him?'],
          ['emma', 'Only that he was not destroyed and that his power remained beyond the veil. Most of the writing had been damaged.'],
          'For a brief moment, something like an old sorrow crossed Alaric’s face, but it vanished before Leo could understand it.',
          ['alaric', 'That is enough for now. Some parts of that history are more complicated than the records suggest.'],
          ['leo', 'You know more about the Shadow King, don’t you?'],
          ['alaric', 'I know that we must take this discovery seriously. The Ruby was hidden for centuries, and its awakening has disturbed forces that should never have been disturbed.'],
          ['alaric', 'From this moment, none of you should leave the tower alone. We must also change our plans and take precautions before making another journey.'],
          ['oliver', 'So, we’re staying here?'],
          ['alaric', 'For the moment.'],
          ['oliver', 'Good. Because I was beginning to think this adventure involved far too much walking.'],
          ['pip', 'And far too little food.'],
          ['alaric', 'We must be careful. Whoever has betrayed our movements has given our enemy an advantage, and I fear they will not waste it.'],
        );
        await E.fade(1, 1);
      },
      async () => {
        E.bg('woodsNight', { music: 'dark', mist: 0 });
        E.cast({ follower: { x: 0.56, face: 1, pose: 'hold' } });
        E.setFade(1);
        E.fade(0, 1.2);
        await wait(0.8);
        const p = E.pos('follower').ruby;
        E.cast({ token: prop('token', { x: p[0] / E.W, y: p[1] / E.H + 0.004 }) }, true);
        E.sfx('dark');
        E.glowFx(p[0], p[1], 30, '#ff2a2a', 2);
        await T(
          'Outside, the last light of day slipped behind the mountains. Deep within the forest, a small black token began to glow in the hand of a cloaked figure. A red pulse appeared across its surface, pointing towards the distant tower.',
          ['follower', 'We have found them.'],
        );
        E.sfx('dark');
        await E.fade(1, 1.2);
      },
    ],
  });

  /* ---------- Chapter Fifteen ---------- */

  C.push({
    id: 'ch15', label: 'Chapter Fifteen', title: 'The Capture',
    scenes: [
      async () => {
        E.bg('towerLibrary', { map: true, music: 'danger' });
        E.cast({
          alaric: { x: 0.74, face: -1, pose: 'staff' },
          crystal: prop('crystal', { x: 0.62, y: 0.72, k: 0.8 }),
          leo: { x: 0.36, face: 1 },
          emma: { x: 0.22, face: 1 },
          oliver: { x: 0.1, face: 1 },
          pip: { x: 0.48, y: 0.75, face: 1 },
        });
        await wait(0.8);
        E.sfx('crack');
        E.shake(3, 0.3);
        E.face({ alaric: 1 });
        E.mood({ alaric: 'worried' });
        await wait(0.6);
        E.sfx('crack');
        E.cast({ crystal: { red: true, k: 1 } }, true);
        await T(['alaric', 'Everyone away from the windows!']);
        E.sfx('thunder');
        E.flash('#ffffff', 0.6);
        E.shake(14, 0.9);
        E.vibrate(200);
        E.setTint('#05040a', 0.45);
        E.burst(E.W * 0.3, E.H * 0.4, '#8a5a3a', 18, 200, 1);
        E.mood({ leo: 'scared', oliver: 'scared', emma: 'scared' });
        E.tween(E.actor('pip'), 'alpha', 0, 0.3);
        await T(
          'The tower shook, sending books tumbling from the shelves, while the lamps flickered and went dark. Pip leapt from his chair and disappeared behind a stack of books.',
          ['oliver', 'What was that?'],
          ['alaric', 'We have company. And they have found us.'],
        );
        E.sfx('rumble');
        E.shake(6, 0.8);
        E.glowFx(E.W * 0.5, E.H * 0.2, E.W * 0.5, '#ffd36b', 1.2);
        await T(
          'Something struck the protective barrier surrounding the building. Golden lines appeared across the windows, spreading like cracks in a sheet of ice.',
          ['emma', 'Professor, can they get inside?'],
          ['alaric', 'Not if I can help it. But we cannot remain here.'],
        );
        await E.move('alaric', 0.34, 0.8);
        E.pose('alaric', 'reach');
        E.pose('emma', 'hold');
        E.sfx('page');
        await T(['alaric', 'Take the Silver Leaf. Keep it safe, and do not let anyone separate you from the others.']);
        E.pose('alaric', 'staff');
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 1.2 });
        E.sfx('glow');
        await T(
          'Leo felt the Ruby grow hot against his chest. Somewhere beyond the walls, a strange voice shouted an order, followed by the unmistakable sound of approaching footsteps.',
          ['alaric', 'There is an old exit at the back of the tower. It leads into the woods. We will use it to reach the lower valley.'],
          ['oliver', 'I hope this is one of those secret exits that actually works. I am beginning to lose confidence in secret passages.'],
          ['emma', 'Keep moving, Oliver.'],
        );
        E.sfx('thunder');
        E.shake(10, 0.6);
        await both(E.move('alaric', -0.2, 1.2), E.move('leo', -0.2, 1.4), E.move('emma', -0.2, 1.2), E.move('oliver', -0.2, 1));
      },
      async () => {
        E.bg('woodsNight', { mist: 0 });
        E.cast({
          alaric: { x: 0.5, face: 1, pose: 'staff' },
          leo: { x: 0.34, face: 1, pose: 'hold', ruby: true, rubyGlow: 0.9 },
          emma: { x: 0.22, face: 1 },
          oliver: { x: 0.1, face: 1 },
          pip: { x: 0.42, y: 0.6, fly: true, face: 1 },
        });
        await T(
          'Beyond the narrow doorway lay a descending path surrounded by thick trees and tangled roots. The night air struck their faces, carrying the smell of smoke and something bitter.',
          ['alaric', 'Stay close. Do not wander from the path.'],
        );
        E.cast({ follower: { x: 0.8, face: -1, alpha: 0 }, f2: { spec: 'follower', x: 0.92, face: -1, alpha: 0 }, f3: { spec: 'follower', x: 0.68, face: -1, alpha: 0 } }, true);
        await both(E.tween(E.actor('follower'), 'alpha', 1, 0.8), E.tween(E.actor('f2'), 'alpha', 1, 0.8), E.tween(E.actor('f3'), 'alpha', 1, 0.8));
        E.pose('f3', 'reach');
        E.mood({ leo: 'scared' });
        await E.play('dodge', {
          count: 2, hearts: 2, sequence: ['down', 'left'], window: 1.4,
          shout: { down: ['alaric', 'Down!'], left: ['emma', 'Leo, move!'] },
          prompt: 'Black energy! Swipe the way the arrow points to get clear.',
          onDodge: () => { E.sfx('crack'); E.shake(6, 0.3); E.beamFx(E.pos('f3').ruby[0], E.pos('f3').ruby[1], E.W * 0.06, E.H * 0.5, '#6a1aa0', 0.4, 6); },
          onHit: () => { E.beamFx(E.pos('f3').ruby[0], E.pos('f3').ruby[1], E.pos('leo').x, E.pos('leo').y - 40, '#6a1aa0', 0.4, 6); },
          hint: 'The moment the arrow appears, swipe that way.',
        });
        E.pose('f3', 'stand');
        await T(
          'The spell struck a tree behind Leo, splitting its trunk with a thunderous crack. Emma pulled him behind a large boulder as another blast tore through the branches overhead.',
          ['oliver', 'Well, that is certainly not a friendly welcome!'],
        );
        E.pose('alaric', 'cast');
        E.sfx('shield');
        const al = E.pos('alaric');
        E.ring(al.x + 30, al.y - 50, '#7ac8ff', 90, 1.2, 5);
        await wait(0.3);
        E.sfx('thunder');
        E.shake(8, 0.5);
        E.burst(al.x + 50, al.y - 50, '#c8e0ff', 30, 220);
        await T(
          'A bright blue shield spread across the path just as another wave of dark energy came rushing towards them. The two forces collided with a deafening boom.',
          ['alaric', 'Leo, keep the Ruby ready! But do not force its power. Wait for the right moment!'],
        );
        E.cast({ f4: { spec: 'follower', x: 1.1, face: -1 } }, true);
        await E.move('f4', 0.86, 1);
        E.pose('f4', 'cast');
        E.sfx('hiss');
        await E.tween(E.o(), 'mist', 1, 1.6);
        E.mood({ pip: 'scared' });
        await T(
          'A fourth figure emerged from the trees, carrying a long staff wrapped in dark metal. A wave of black mist curled around their feet like living smoke, and the air became bitterly cold.',
          ['pip', 'I do not like this! It smells like a thousand wet socks left in a cupboard!'],
          ['oliver', 'Can you do something about it?'],
          ['pip', 'I am working on it!'],
          async () => { const p = E.pos('pip'); E.sfx('sparkle'); E.burst(p.x, p.y - 20, '#9aff6a', 30, 180); },
        );
        await E.move('leo', 0.44, 0.5, { pose: 'hold' });
        E.face({ leo: 1 });
        await T(['leo', 'Stay behind me!']);
        let cleared = 0;
        await E.play('beam', {
          fear: 0.35, misses: 4, coach: 'alaric',
          targets: [
            { kind: 'mist', x: 0.62, y: 0.78, r: 0.09, move: 'drift' },
            { kind: 'mist', x: 0.78, y: 0.7, r: 0.09, move: 'drift' },
            { kind: 'mist', x: 0.9, y: 0.82, r: 0.09, move: 'drift' },
          ],
          barks: { burst: 'Do not force its power!', hit: 'Keep going!' },
          prompt: 'Guide the Ruby’s light into the black mist. Let go in the gold band.',
          onHit: () => { cleared++; E.o().mist = Math.max(0.15, 1 - cleared / 3); },
          hint: 'Hold on a patch of mist until the ring reaches the gold band, then let go. If your hands shake, wait: the calmer Leo is, the wider the band.',
        });
        E.o().mist = 0.15;
        await T('For a moment, the darkness withdrew, revealing the attackers advancing through the trees.');
        E.pose('follower', 'cast');
        E.sfx('dark');
        E.beamFx(E.pos('follower').ruby[0], E.pos('follower').ruby[1], E.pos('alaric').x, E.pos('alaric').y - 60, '#6a1aa0', 0.5, 10);
        await wait(0.3);
        E.sfx('hit');
        E.shake(10, 0.5);
        E.pose('alaric', 'kneel', { staff: false });
        await E.move('alaric', 0.36, 0.3, { noFace: true, pose: 'kneel' });
        E.fear = 0.9;
        E.mood({ leo: 'scared' });
        await T('The wizard deflected the blast, yet the impact forced him backwards and sent his staff spinning across the ground. Leo’s fear rose like a flame, and the Ruby answered with a sudden burst of energy.');
        const lr = E.pos('leo').ruby;
        E.sfx('burst');
        E.flash('#ff6a5a', 0.6);
        E.shake(14, 0.6);
        E.burst(lr[0], lr[1], '#ff4a3a', 60, 320, 1);
        E.move('follower', 1.05, 0.4, { noFace: true, glide: true });
        E.move('f2', 1.15, 0.4, { noFace: true, glide: true });
        await E.move('leo', 0.3, 0.3, { noFace: true, pose: 'kneel' });
        E.pose('leo', 'kneel', { rubyGlow: 0.3 });
        E.fear = 0;
        await T(
          'A brilliant flash struck the ground between the attackers. The force threw two of them backwards, but it also sent Leo tumbling against the rocks.',
          async () => { await E.move('oliver', 0.24, 0.5); E.face({ oliver: 1 }); },
          ['oliver', 'Leo!'],
          ['leo', 'I am all right.'],
          async () => { E.pose('leo', 'hold'); E.mood({ oliver: 'happy' }); },
          ['oliver', 'That was some light show. Next time, try not to knock yourself over with it.'],
        );
        E.mood({ oliver: 'scared' });
        E.pose('f2', 'cast');
        E.sfx('chain');
        await E.move('f2', 0.92, 0.4);
        E.pose('f2', 'cast');
        E.beamFx(E.pos('f2').ruby[0], E.pos('f2').ruby[1], E.pos('oliver').x, E.pos('oliver').y - 50, '#2a1a3a', 1.4, 5);
        await E.move('oliver', 0.6, 1.2, { noFace: true, glide: true });
        await T(
          'A dark chain shot from the trees and wrapped around Oliver’s waist. He cried out as it tightened, dragging him across the ground towards the attackers.',
          ['leo', 'Let him go!'],
        );
        E.pose('leo', 'hold', { rubyGlow: 1 });
        const lr2 = E.pos('leo').ruby;
        E.sfx('beam');
        E.beamFx(lr2[0], lr2[1], E.pos('oliver').x, E.pos('oliver').y - 50, '#ff4a3a', 0.4, 6);
        await wait(0.35);
        E.sfx('fizzle');
        E.beamFx(E.pos('oliver').x, E.pos('oliver').y - 50, E.W * 0.98, E.H * 0.4, '#ff8a6a', 0.4, 4);
        await T(
          'A red beam struck the chain around Oliver, yet instead of breaking it, the energy bounced away and struck a nearby tree.',
          ['oliver', 'Leo, don’t just stand there!'],
        );
        E.pose('alaric', 'cast', { staff: true });
        E.sfx('beam');
        E.beamFx(E.pos('alaric').x + 20, E.pos('alaric').y - 70, E.pos('oliver').x, E.pos('oliver').y - 50, '#7ac8ff', 0.5, 8);
        await wait(0.3);
        E.sfx('snap');
        E.burst(E.pos('oliver').x, E.pos('oliver').y - 50, '#c8e0ff', 20, 160);
        E.pose('oliver', 'kneel');
        await T('Alaric sent a powerful blue bolt towards the chain. It snapped, and Oliver fell free.');
        E.pose('follower', 'cast');
        await E.move('follower', 0.82, 0.4);
        E.pose('follower', 'cast');
        E.sfx('dark');
        E.glowFx(E.pos('alaric').x, E.pos('alaric').y - 50, 80, '#2a0a3a', 1);
        E.shake(8, 0.5);
        E.pose('alaric', 'kneel');
        await T(
          'The tallest follower released a thick cloud of dark energy that swept across the clearing. It struck Alaric before he could raise his shield, and he dropped to one knee.',
          ['leo', 'Emma, watch out!'],
          async () => { E.sfx('crack'); E.shake(6, 0.3); const p = E.pos('pip'); E.move('pip', 0.9, 0.5, { glide: true }); E.burst(p.x, p.y, '#9aff6a', 14, 120); },
          'She turned just in time to avoid a blast that shattered the boulder beside her. Pip flew at the attacker, clawing at his hood and pulling at his ears.',
        );
        E.cast({ pip: { x: 0.56, y: 0.6 } }, true);
        E.pose('follower', 'hold');
        await wait(0.1);
        const fp = E.pos('follower').ruby;
        E.cast({ token: prop('token', { x: fp[0] / E.W, y: fp[1] / E.H + 0.004 }) }, true);
        E.sfx('dark');
        E.pose('leo', 'reach', { ruby: false });
        E.mood({ leo: 'scared' });
        await T('The tallest follower lifted a small black token. Its surface glowed with a strange red light, and the Ruby in Leo’s hand responded immediately. A powerful force pulled at the gemstone, dragging Leo’s arm forward.');
        await E.play('hold', {
          mode: 'contest', target: [0.36, 0.62], home: [0.36, 0.62], enemy: [fp[0] / E.W, fp[1] / E.H], time: 3.2, safe: 0.15,
          prompt: 'The token is pulling the Ruby away! Hold it and drag it back into the circle.',
          hint: 'Keep your finger on the Ruby and drag it back into the dotted circle near Leo. Hold it there.',
        });
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.5 });
        await T(
          ['follower', 'The Ruby recognises the signal. You cannot hide from its master.'],
          ['leo', 'Who is your master?'],
          ['follower', 'You will discover that soon enough.'],
        );
        E.sfx('dark');
        E.cast({ pit: prop('pit', { x: 0.6, y: 0.74, k: 0 }) }, true);
        E.tween(E.actor('pit'), 'k', 1, 0.6);
        E.pose('oliver', 'reach');
        await T('The follower made a sharp movement, and the ground beneath Oliver’s feet opened into a circle of black mist. Oliver slipped, grabbing a nearby root, but two attackers seized him before he could climb out.');
        E.cast({ f2: { x: 0.7, pose: 'reach' } }, true);
        E.cast({ f3: { x: 0.52, pose: 'reach', face: 1 } }, true);
        E.pose('oliver', 'tied');
        E.sfx('chain');
        E.tween(E.actor('pit'), 'k', 0, 0.6);
        await T(
          ['leo', 'Oliver!'],
          ['oliver', 'Get your hands off me! I am not going anywhere with you!'],
        );
        await E.move('leo', 0.44, 0.4, { pose: 'hold' });
        E.sfx('dark');
        E.glowFx(E.W * 0.5, E.H * 0.62, 70, '#1a0a26', 1.2);
        E.pose('leo', 'raise');
        await wait(0.2);
        const lr3 = E.pos('leo').ruby;
        E.sfx('shield');
        E.ring(lr3[0], lr3[1], '#ff6a5a', 40, 0.4, 3);
        await wait(0.4);
        E.sfx('fizzle');
        E.burst(lr3[0], lr3[1], '#ffb0a0', 16, 90, 0.5);
        E.pose('leo', 'kneel');
        await T(
          'A wall of dark energy erupted between them. Leo tried to create a protective barrier, yet the light appeared only briefly before breaking apart. His legs felt heavy, and his head began to spin.',
          ['alaric', 'Leo, stop! You are exhausting yourself!'],
          ['leo', 'But they have Oliver!'],
          ['alaric', 'I know! You must think!'],
        );
        E.music('doom');
        both(E.move('follower', 1.3, 2.2), E.move('f2', 1.25, 2), E.move('f3', 1.2, 2.2), E.move('f4', 1.35, 2), E.move('oliver', 1.2, 2.2, { noFace: true, glide: true }), E.move('token', 1.3, 2.2, { glide: true }));
        E.face({ oliver: -1 });
        await T(['oliver', 'Leo! Don’t let them take the Ruby!']);
        await wait(1.4);
        E.pose('alaric', 'cast');
        E.sfx('flash');
        E.flash('#7ac8ff', 0.7);
        E.glowFx(E.W * 0.75, E.H * 0.6, E.W * 0.5, '#7ac8ff', 1.4);
        await T(
          'Alaric struggled to his feet and raised his staff. A blue flash burst from its tip, creating a wall of light across the clearing.',
          ['alaric', 'Now! We must go!'],
          ['leo', 'We cannot leave him!'],
          ['alaric', 'We will not abandon him. But if we remain here, they will capture all of us. We must survive before we can rescue him.'],
          ['emma', 'He is right. We have to get away!'],
        );
        E.mood({ leo: 'worried' });
        E.pose('leo', 'stand');
        await both(E.move('leo', -0.2, 1.6), E.move('emma', -0.2, 1.4), E.move('alaric', -0.2, 1.8), E.move('pip', -0.2, 1.4, { glide: true }));
        await E.fade(1, 1);
      },
      async () => {
        E.bg('hideout');
        E.cast({
          alaric: { x: 0.72, face: -1, pose: 'staff' },
          emma: { x: 0.26, face: 1, pose: 'kneel' },
          pip: { x: 0.36, y: 0.88, face: 1, mood: 'worried' },
          leo: { x: 0.52, face: -1, mood: 'worried' },
        });
        E.setFade(1);
        E.fade(0, 1);
        await T(
          'Eventually, Alaric led them into a small hollow beneath a cluster of ancient trees. A faint blue shimmer spread around the hollow, concealing them from anyone passing nearby. Leo remained standing, staring into the darkness.',
          ['leo', 'We have to go back.'],
          ['alaric', 'Not tonight.'],
          ['leo', 'They took him because of me. They want the Ruby, and now Oliver is in their hands.'],
          ['alaric', 'No one is blaming you, Leo.'],
          async () => E.mood({ leo: 'angry' }),
          ['leo', 'But I could not stop them! I had the Ruby right there, and I could not even break their chains.'],
          async () => { await E.move('alaric', 0.64, 0.6); E.mood({ leo: 'worried' }); },
          ['alaric', 'You are still learning. The Ruby is powerful, but it cannot obey every command, especially when fear takes control of your thoughts. What happened tonight was not your failure alone. We were attacked by enemies who had prepared carefully for this moment.'],
        );
        E.sfx('flash');
        E.flash('#ff2a2a', 0.4);
        E.cast({ letter: prop('letter', { x: 0.5, y: 0.5, k: 0, scale: 1.3 }) }, true);
        E.tween(E.actor('letter'), 'k', 1, 0.6);
        MR.S.drift && MR.S.drift('letter', 'y', 0.5, 0.48, 1.4);
        E.pose('alaric', 'cast');
        E.face({ leo: 1 });
        E.mood({ leo: 'surprised', emma: 'surprised' });
        await T('A sudden red flash appeared in the hollow. A small black object materialised in the air above the ground. It hovered for a moment before unfolding like a piece of dark paper, revealing a message written in glowing red letters.');
        await E.card('<div class="verse" style="color:#ff9a8a"><p>Leo Smith.</p><p>Your friend Oliver is in our possession. If you wish to see him again, surrender the Magic Ruby and come alone.</p><p>Refuse, and you may never see him again.</p></div>', { min: 2200, sfx: 'dark' });
        E.tween(E.actor('letter'), 'k', 0.3, 1.2);
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.15 });
        await E.card('<div class="heading" style="color:#ff8a7a">You have until the next sunset.</div>', { min: 1600, sfx: 'bell' });
        E.remove('letter');
        E.pose('alaric', 'staff');
        await T(
          'For several moments, nobody spoke. Even Pip’s usual chatter seemed to have deserted him.',
          ['alaric', 'That is a trap. They want the Ruby, and they will use Oliver to get it.'],
          ['emma', 'Then what do we do?'],
          ['alaric', 'We must think carefully. Whatever we decide, we cannot allow Malvek to dictate our next move.'],
          'Leo had always imagined that being a hero meant facing danger without backing down, but tonight had taught him something different. His friend had been taken, his magic had failed him, and the enemy had placed a terrible choice before him.',
          'The next sunset was coming, and Leo had no idea what to do.',
        );
        await E.fade(1, 1.2);
      },
    ],
  });

  /* ---------- Chapter Sixteen ---------- */

  C.push({
    id: 'ch16', label: 'Chapter Sixteen', title: 'The Journey to the Forgotten Kingdom',
    scenes: [
      async () => {
        E.bg('hideout');
        E.cast({
          alaric: { x: 0.68, face: -1, pose: 'staff' },
          emma: { x: 0.24, face: 1 },
          pip: { x: 0.36, y: 0.88, face: 1 },
          leo: { x: 0.5, face: 1, pose: 'hold', ruby: true, rubyGlow: 0.5, mood: 'angry' },
        });
        await T(
          ['leo', 'We have to go after him. We cannot sit here while they hurt him. If Malvek wants the Ruby, I will take it to him, but Oliver must come home.'],
          ['alaric', 'And what happens when Malvek takes the Ruby from you? Do you imagine he will simply thank you and release Oliver? A man who sends armed followers to kidnap a child is unlikely to keep such a promise.'],
          ['leo', 'So, what are we supposed to do? Wait until tomorrow and hope Oliver escapes?'],
          ['emma', 'No. We find another way. Oliver would never want you to hand Malvek the Ruby, especially if it means giving him the power he has been searching for.'],
          ['pip', 'I agree with the girl. Though I must say, being captured by dark wizards is a terrible habit for a person to develop. Oliver should really try something else.'],
          ['emma', 'Pip!'],
          ['pip', 'What? I am only saying that we need a sensible plan. Running into Malvek’s arms because he has our friend is not a plan. It is a recipe for disaster, with a very unpleasant ending.'],
        );
        const c = await E.choice(['Go after Oliver now', 'Listen to Alaric'], { q: 'Every moment they remained hidden felt like another moment of betrayal.' });
        E.pose('alaric', 'kneel');
        await E.move('alaric', 0.6, 0.4, { pose: 'kneel' });
        if (c === 0) {
          E.mood({ leo: 'angry' });
          await T(['leo', 'But I cannot just leave him there.']);
        } else {
          E.mood({ leo: 'worried' });
          await T('Leo lowered his eyes. He hated admitting it, but Pip was right. His first instinct was to charge after Oliver, even if he had no idea where the enemy had taken him.');
        }
        E.journal('patience', 'Courage and patience');
        await T(
          ['alaric', 'Listen carefully, Leo. Courage is not the same as rushing towards danger. A brave person must sometimes hold back, observe and think before taking the next step. If you act without considering the consequences, you may lose the very person you are trying to save.'],
          ...(c === 1 ? [['leo', 'But I cannot just leave him there.']] : []),
          ['alaric', 'And we will not. I give you my word. But we must understand what Malvek intends to do before we confront him.'],
          async () => { E.pose('alaric', 'staff'); E.mood({ leo: 'calm' }); },
          'The Forgotten Kingdom was once a stronghold of the guardians who protected the Ruby. Beneath its ruins lay an ancient chamber connected to the artefact’s creation. Alaric suspected that Malvek intended to reach it.',
          ['emma', 'Why would he need the chamber? If he already knows the Ruby is powerful, why not simply take it?'],
          ['alaric', 'Because the Ruby contains more than the magic you have seen. Its deepest abilities were never meant to be awakened by force. The chamber may contain knowledge or enchantments that could help someone reach those hidden powers.'],
          ['leo', 'If Malvek gets the Ruby, he could use it against everyone.'],
          ['alaric', 'Exactly. And that is why we must reach the Forgotten Kingdom before he can complete whatever he has planned. We leave at once. There is an old passage through the western hills.'],
          ['emma', 'How long will it take?'],
          ['alaric', 'If the paths have not changed, most of the night and part of tomorrow.'],
          ['pip', 'Most of the night? I was hoping for a journey involving a comfortable carriage, warm food and perhaps a little singing.'],
          ['emma', 'You can sing while walking.'],
          ['pip', 'I would, but my singing voice is a treasure. It must be protected from unnecessary exposure.'],
          async () => { E.mood({ leo: 'happy' }); await wait(0.7); E.mood({ leo: 'calm' }); },
        );
        await both(E.move('alaric', 1.2, 2), E.move('leo', 1.1, 2.2), E.move('emma', 1.0, 2.4), E.move('pip', 1.0, 2.4));
        await E.fade(1, 0.8);
      },
      async () => {
        E.bg('pass', { scroll: 0 });
        const group = ['alaric', 'leo', 'emma'];
        E.cast({
          alaric: { x: 0.6, face: -1, pose: 'staff' },
          leo: { x: 0.46, face: -1, ruby: true, pose: 'hold', rubyGlow: 0.4 },
          emma: { x: 0.36, face: -1, leaf: false },
          pip: { x: 0.52, y: 0.56, fly: true, face: -1 },
        });
        E.setFade(1);
        E.fade(0, 1);
        await T(
          'The path through the western passage was narrow, with steep rock walls rising on either side. Loose stones shifted beneath their feet, and the air grew colder as they climbed.',
          ['alaric', 'Stay close. There are old enchantments here, and not all of them are friendly.'],
          ['pip', 'I have some interesting news.'],
          ['emma', 'Good news?'],
          ['pip', 'That depends on how much you enjoy being chased by things with too many legs.'],
        );
        E.sfx('hiss');
        E.cast({ c1: { kind: 'crawler', x: 0.14, y: 0.42, face: 1, scale: 0.9 }, c2: { kind: 'crawler', x: 0.86, y: 0.5, face: -1, scale: 0.9 } }, true);
        await T(
          'Several dark shapes were moving across the rocky ledges: long, thin creatures with hooked limbs and bodies that seemed to blend into the stone. Their pale eyes shone like tiny lamps.',
          ['alaric', 'Rock crawlers. Do not disturb them.'],
        );
        E.sfx('growl');
        E.cast({ c3: { kind: 'crawler', x: 0.5, y: 0.5, face: -1, alpha: 0 } }, true);
        E.tween(E.actor('c3'), 'alpha', 1, 0.2);
        E.tween(E.actor('c3'), 'y', 0.73, 0.4);
        E.mood({ pip: 'scared' });
        await E.move('pip', 0.66, 0.3, { glide: true });
        await T(
          'Unfortunately, one of the creatures dropped from the ledge and landed directly in front of Pip. He gave a startled squeak and darted backwards, crashing into Oliver’s empty travelling space before remembering that Oliver was not there.',
          ['leo', 'Can they hurt us?'],
          ['alaric', 'Very much so. They are territorial, and they dislike unfamiliar magic.'],
        );
        E.cast({ c3: { look: 1 } }, true);
        E.sfx('growl');
        await T(['emma', 'Leo, move!']);
        await E.play('dodge', {
          count: 2, hearts: 2, dirs: ['left', 'right'], window: 1.3,
          prompt: 'The crawler springs! Swipe the way the arrow points.',
          onDodge: (d) => { const l = E.actor('leo'); E.move('leo', Math.max(0.2, Math.min(0.7, l.x + (d === 'left' ? -0.1 : 0.1))), 0.25, { noFace: true, pose: 'hold' }).catch(() => {}); },
          hint: 'Swipe the moment the arrow appears.',
        });
        E.pose('alaric', 'cast');
        E.sfx('flash');
        E.glowFx(E.pos('c3').x, E.pos('c3').y - 30, 60, '#7ac8ff', 0.8);
        await E.move('c3', 0.62, 0.3, { glide: true });
        E.pose('leo', 'raise');
        await wait(0.15);
        const lr = E.pos('leo').ruby;
        E.sfx('shield');
        E.ring(lr[0], lr[1], '#ff6a5a', 22, 0.5, 2);
        await wait(0.4);
        E.sfx('fizzle');
        await T('Leo raised his hand, trying to summon the protective barrier he had used against the moon deer. A faint red shimmer appeared before him, no larger than a dinner plate, and disappeared almost immediately.');
        E.sfx('growl');
        await E.move('c3', 0.5, 0.2, { glide: true });
        await E.move('leo', 0.34, 0.25, { noFace: true, pose: 'kneel' });
        E.pose('emma', 'kneel');
        await wait(0.2);
        E.sfx('flash');
        E.flash('#e8f0ff', 0.6);
        E.glowFx(E.pos('emma').x, E.pos('emma').y, E.W * 0.6, '#e8f0ff', 1);
        E.cast({ c1: { look: 0 }, c2: { look: 0 } }, true);
        E.move('c3', 1.2, 0.8, { glide: true });
        E.pose('emma', 'stand');
        E.pose('leo', 'hold');
        await T(
          'Emma pulled a small metal object from her bag and struck it against the ground. A sharp silver flash spread across the passage, making the creatures recoil.',
          ['leo', 'Where did you get that?'],
          ['emma', 'From Alaric’s collection. He said it was a warning charm. I was hoping I would never need it.'],
          ['pip', 'Remind me to thank him for it. And remind me never to visit a place where the walls have teeth!'],
          ['alaric', 'Come along. The charm will not hold them for long.'],
        );
        E.remove('c1'); E.remove('c2'); E.remove('c3');
        E.pose('alaric', 'staff');
        E.cast({ pip: { perch: 'leo', fly: false, mood: 'calm' } }, true);
        await E.play('sneak', {
          time: 14, hearts: 3,
          crawlers: [[0.14, 0.34, 1], [0.86, 0.46, -1], [0.12, 0.56, 1]],
          prompt: 'The crawlers are recovering. Hold to creep through. Freeze when their eyes light up!',
          caughtLine: ['alaric', 'Still! Do not move!'],
          onStep: (p, dt) => { E.o().scroll = p * 1.4; treadmill(group, dt > 0, dt); },
          hint: 'Let go the moment the crawlers’ eyes start to shimmer. Only move again when they dim.',
        });
        treadmill(group, false, 0);
        await E.fade(1, 0.8);
      },
      async () => {
        E.bg('hollow');
        E.cast({
          alaric: { x: 0.62, face: -1, pose: 'staff' },
          leo: { x: 0.44, face: -1, ruby: true, pose: 'hold', rubyGlow: 0.3, mood: 'worried' },
          emma: { x: 0.3, face: 1 },
          pip: { perch: 'leo' },
        });
        E.setFade(1);
        E.fade(0, 1);
        await T(
          'The passage opened onto a broad hillside. Below lay a valley filled with twisted trees and patches of dark grass, with a narrow stream winding through the middle. Leo’s arm stung where the rocks had scraped it, and he felt strangely tired after his failed attempt to use the Ruby.',
          ['emma', 'You cannot expect to master everything in a few days, Leo.'],
          ['leo', 'I know, but what if Oliver needs me now? What if I reach Malvek and still cannot do anything?'],
          ['emma', 'Then we will think of another way. You are not facing him alone.'],
          ['pip', 'Besides, I have excellent escape skills. I am small, fast and extremely difficult to catch. It is a wonderful combination.'],
          ['emma', 'You were nearly caught by a rock crawler.'],
          ['pip', 'That was a strategic misunderstanding.'],
          ['alaric', 'We must keep moving. The valley ahead is known as the Hollow of Echoes. Sounds travel strangely there, and sometimes travellers hear voices calling from places where nobody is standing. Whatever you hear, do not leave the path.'],
          ['leo', 'Why would voices call us?'],
          ['alaric', 'Some of the old magic has become disturbed. It can draw upon memories, fears and familiar sounds. The danger is not always what you see. Sometimes it is what you believe you hear.'],
        );
        E.sfx('voice');
        E.mood({ leo: 'surprised' });
        await T(
          ['oliver', 'Leo!', { name: 'A voice from the trees' }],
          'He froze. The voice sounded exactly like Oliver.',
          ['oliver', 'Leo, help me!', { name: 'A voice from the trees' }],
          ['leo', 'Oliver?'],
          async () => { await E.move('alaric', 0.52, 0.3); E.pose('alaric', 'reach'); },
          ['alaric', 'Do not answer it.'],
          ['leo', 'But that is him!'],
          ['alaric', 'No, Leo. Listen carefully. Oliver is not here.'],
        );
        E.cast({}, false);
        await E.play('echoes', {
          time: 16, pull: 0.95,
          voices: [{ text: 'Leo, please! They are coming!' }, { text: 'Leo!' }, { text: 'Leo, help me!' }],
          prompt: 'Hold to walk. Steer with your finger to stay on the path, whatever you hear.',
          hint: 'The voices aren’t real. Keep holding, and drag the other way when one starts to pull you.',
        });
        E.cast({
          alaric: { x: 0.62, face: -1, pose: 'staff' },
          leo: { x: 0.48, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.3 },
          emma: { x: 0.34, face: 1 },
          pip: { x: 0.4, y: 0.6, fly: true, mood: 'scared' },
        });
        E.sfx('voice');
        await T(
          'The voice changed suddenly, becoming a hollow whisper that faded into the wind.',
          ['pip', 'I do not like this valley. Not one bit. It has a terrible sense of humour.'],
          ['alaric', 'The enchantment is growing stronger. We must leave before it begins using more than voices.'],
        );
        await both(E.move('alaric', 1.2, 1.6), E.move('leo', 1.1, 1.8), E.move('emma', 1.0, 2), E.move('pip', 1.1, 1.8, { glide: true }));
        await E.fade(1, 0.8);
      },
      async () => {
        E.bg('ruins');
        E.cast({
          leo: { x: 0.36, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.6 },
          alaric: { x: 0.54, face: -1, pose: 'staff' },
          emma: { x: 0.2, face: 1 },
          pip: { perch: 'leo' },
        }, false);
        for (const id of ['leo', 'alaric', 'emma']) E.actor(id).y = 0.84;
        E.setFade(1);
        E.fade(0, 1.4);
        await T(
          'Beyond the ridge, spread across a vast stretch of land, stood the ruins of a magnificent kingdom. Broken towers rose above shattered walls, and a dark mist hovered over the central ruins, moving slowly around the tallest tower.',
          ['leo', 'Is that the Forgotten Kingdom?'],
          ['alaric', 'It is. Once, it was one of the greatest centres of magical knowledge in Eldoria. Its guardians protected the Ruby and studied the power of the First Light.'],
          ['emma', 'What happened to everyone who lived there?'],
          ['alaric', 'Many fled during the war. Others were lost, and some of their stories were never recorded. The kingdom fell, its people scattered, and the knowledge it guarded disappeared beneath the ruins.'],
          ['leo', 'Then we should hurry. If Malvek wants the chamber, he might already be there.'],
          ['alaric', 'We will move carefully. Remember what we discussed. Determination is important, but it must be guided by wisdom. We cannot rescue Oliver by walking blindly into Malvek’s trap.'],
          'Leo nodded. He would find Oliver, and he would not surrender the Ruby to darkness.',
        );
        await E.fade(1, 1);
      },
      async () => {
        E.bg('secrets', { dark: 1, music: 'doom' });
        E.cast({}, false);
        E.setFade(1);
        E.fade(0, 1.6);
        await wait(1.4);
        E.sfx('dark');
        E.beamFx(E.W * 0.82, E.H * 0.32, E.W * 0.88, E.H * 0.5, '#ff2a2a', 2, 3);
        E.glowFx(E.W * 0.85, E.H * 0.4, 50, '#ff2a2a', 2);
        await T('Far beyond the broken towers, deep beneath the forgotten palace, something stirred in a chamber that had remained silent for centuries. A thin red line appeared across an ancient stone carving, and the darkness surrounding it began to move.');
        await E.tween(E.o(), 'dark', 2.4, 1.6);
        await E.fade(1, 0.8);
      },
    ],
  });

  /* ---------- Chapter Seventeen ---------- */

  C.push({
    id: 'ch17', label: 'Chapter Seventeen', title: 'The Chamber of Secrets',
    scenes: [
      async () => {
        E.bg('palaceDoor', { open: 0, lit: false });
        E.cast({
          alaric: { x: 0.2, face: 1, pose: 'staff' },
          leo: { x: 0.34, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.6 },
          emma: { x: 0.08, face: 1 },
          pip: { x: 0.5, y: 0.6, fly: true, face: -1 },
        });
        E.setFade(1);
        E.fade(0, 1.2);
        await T(
          'The ruins of the Forgotten Kingdom stood beneath the pale moonlight like the remains of a giant that had fallen asleep and never awakened.',
          ['alaric', 'Stay close. Some of these structures are older than the oldest records in Eldoria, and the enchantments protecting them may still be active.'],
          ['leo', 'Do you think Malvek has already found the chamber?'],
          ['alaric', 'I cannot be certain. But if he knows what lies beneath this kingdom, he will not waste time searching elsewhere. We must find the entrance before he does.'],
          ['pip', 'I have checked the nearest buildings. They are either falling apart, full of dust or occupied by creatures that clearly do not appreciate visitors. I recommend we find somewhere with fewer surprises.'],
          ['emma', 'You are in a forgotten kingdom. What exactly did you expect?'],
          ['pip', 'A welcoming committee, perhaps. Some refreshments would not go amiss either.'],
          'A huge stone doorway stood beneath a broken arch, its surface covered with carvings of robed figures holding strange objects. At the centre was the familiar Ruby symbol, surrounded by smaller markings.',
          ['alaric', 'This is it. The entrance to the inner palace.'],
          ['emma', 'The six artefacts.'],
          ['alaric', 'Or at least their symbols. The guardians ensured that their knowledge would not be easily discovered by those who sought to misuse it.'],
        );
        await E.move('leo', 0.44, 0.6);
        E.pose('leo', 'reach');
        await E.play('hold', {
          target: [0.5, 0.42], r: 0.09, time: 2.6, coach: 'leo',
          prompt: 'Place Leo’s hand near the Ruby symbol. Hold still.',
          moved: 'Steady…',
          glowColor: '#ff3a3a',
          onTick: (p) => { if (p > 0.35 && !E.o().lit) { E.set({ lit: true }, true); E.sfx('chime'); } },
        });
        E.set({ lit: true }, true);
        E.pose('leo', 'hold');
        E.sfx('rumble');
        E.shake(5, 2);
        E.mood({ pip: 'scared' });
        await T(['pip', 'I hope that is the door opening and not the entire palace deciding to fall on our heads!']);
        E.sfx('grind');
        await E.tween(E.o(), 'open', 1, 2.4);
        E.mood({ pip: 'calm' });
        await T(
          'Slowly, the enormous stone doors separated, revealing a staircase descending into darkness. Cold air drifted upwards, carrying the smell of dust and something that reminded Leo of rain falling on old stone.',
          ['alaric', 'Stay together. Whatever happens, do not touch anything until we understand what it is.'],
        );
        await both(E.move('alaric', 0.5, 1), E.move('leo', 0.5, 0.8), E.move('emma', 0.5, 1.6), E.move('pip', 0.5, 0.8, { glide: true }));
        await E.fade(1, 0.8);
      },
      async () => {
        E.bg('secrets', { inscr: [0, 0, 0] });
        E.cast({
          alaric: { x: 0.2, face: 1, pose: 'staff' },
          leo: { x: 0.36, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.7 },
          emma: { x: 0.62, face: -1 },
          pip: { x: 0.76, y: 0.75, face: -1 },
        });
        E.setFade(1);
        E.fade(0, 1.2);
        await T(
          'The staircase curved beneath the palace. Carvings on its walls showed figures standing between the light and the darkness, as though protecting something behind them. At the bottom, it opened into a vast circular chamber with a raised platform in the centre.',
          ['emma', 'This place is enormous.'],
          ['alaric', 'It was built to preserve the guardians’ knowledge. Not merely their history, but the principles upon which their protection depended.'],
        );
        const seen = {};
        await E.explore({
          prompt: 'Explore the Chamber of Secrets',
          spots: [
            {
              id: 'platform', x: 0.5, y: 0.8, label: 'The raised platform', run: async () => {
                seen.platform = true;
                await E.move('leo', 0.44, 0.5);
                await T(
                  'At the centre of the platform was a circular carving that looked almost identical to the Ruby symbol, except that its lines extended outwards like the branches of a tree.',
                  ['leo', 'The Ruby belongs here.'],
                  ['alaric', 'Not exactly. The carving represents the place of the Ruby within the ancient order. It does not mean every artefact was kept in this chamber.'],
                );
              },
            },
            {
              id: 'wall', x: 0.27, y: 0.25, label: 'Old writing', run: async () => {
                seen.wall = true;
                await E.move('emma', 0.3, 0.8);
                E.face({ emma: -1 });
                E.sfx('page');
                E.set({ inscr: [1, E.o().inscr[1], E.o().inscr[2]] }, true);
                await T(
                  ['emma', 'I can recognise some of these markings. They are similar to the inscriptions we found in the forest. The writing is older, but the pattern is familiar. Give me a moment.'],
                  ['emma', 'The guardians were not chosen because they possessed the greatest strength. They were chosen because they understood the purpose of the light.'],
                  ['emma', 'It says the Ruby was entrusted to a guardian whose duty was to protect it, not command it. The guardian was expected to defend the living world and preserve the balance of the First Light.'],
                  ['leo', 'So, the person who carried it was not necessarily the most powerful wizard?'],
                  ['alaric', 'Precisely. The ancient guardians understood that power without wisdom can become a danger. They needed someone who would protect the Ruby rather than use it to satisfy personal ambition.'],
                );
              },
            },
            {
              id: 'leafmark', x: 0.7, y: 0.5, label: 'A small carved mark', run: async () => {
                seen.leaf = true;
                await E.move('pip', 0.7, 0.4);
                E.mood({ pip: 'worried' });
                E.glowFx(E.W * 0.7, E.H * 0.5, 20, '#c8ffb0', 1.4);
                await T(
                  'Pip had been examining a carving near one of the pillars. He stopped and stared at a small symbol shaped like a curled leaf. His ears twitched.',
                  ['pip', 'I know that mark.'],
                  ['emma', 'You have seen it before?'],
                  ['pip', 'I think so. It feels familiar, but I cannot remember where. Never mind. My memory is being unhelpful again.'],
                );
                E.mood({ pip: 'calm' });
              },
            },
            {
              id: 'panel', x: 0.5, y: 0.22, label: 'The stone panel', when: () => seen.wall, run: async () => {
                seen.panel = true;
                await E.move('emma', 0.56, 0.6);
                await E.play('reveal', {
                  title: 'Beneath the guardian',
                  lines: ['The Ruby shall answer', 'the hand that bears it,', 'but its heart shall answer', 'the purpose of that hand.'],
                  symbols: ['ruby'],
                  prompt: 'Brush away the dust beneath the carving of the guardian.',
                });
                E.set({ inscr: [E.o().inscr[0], 1, E.o().inscr[2]] }, true);
                E.journal('purpose', 'The Chamber of Secrets');
                await T(
                  ['leo', 'I do not understand.'],
                  ['alaric', 'The Ruby does not respond only to magical ability. It also responds to the intentions of its guardian. A person may possess great magical strength, but that does not mean the Ruby will reveal its deeper powers to them.'],
                  ['emma', 'So Malvek could take it and still fail to control it?'],
                  ['alaric', 'He might force some of its energy to respond, but that is not the same as understanding its true power. The Ruby was never created to serve whoever holds it.'],
                  ['leo', 'Then why did it choose me?'],
                  ['alaric', 'Perhaps because you reached for it without knowing what you could gain. You did not discover the Ruby while searching for power or glory. You were curious, and when you saw its light, you were drawn towards something you could not explain.'],
                  ['leo', 'That does not make me special.'],
                  ['alaric', 'No, it does not make you better than anyone else. But it may reveal something about your character. The Ruby may have recognised a willingness to protect rather than control.'],
                  'Leo thought about Oliver. He had been willing to surrender the Ruby to save his friend. Now he understood that giving it to Malvek would not necessarily have saved Oliver. It might have placed the entire magical world in greater danger.',
                );
              },
            },
            {
              id: 'tree', x: 0.85, y: 0.4, label: 'A broken tree', exit: true, when: () => seen.panel, run: async () => {
                await E.move('emma', 0.76, 0.6);
                E.face({ emma: 1 });
                E.sfx('sparkle');
                E.glowFx(E.W * 0.85, E.H * 0.4, 50, '#ffd36b', 2);
                E.set({ inscr: [E.o().inscr[0], E.o().inscr[1], 1] }, true);
                E.journal('restore', 'What darkness has broken');
                await T(
                  'The carvings showed a broken tree surrounded by dark shapes. A figure stood beside it, holding the Ruby close to its trunk. Faint lines of light began moving across the stone.',
                  ['emma', 'Professor, look at this! The light was given not only to shield what remained, but to restore what darkness had broken.'],
                  ['leo', 'Restore?'],
                  ['alaric', 'That is the secret the ancient guardians protected. The Ruby’s greatest power is not simply the ability to produce light or create barriers. It is connected to protection and restoration.'],
                  ['leo', 'Can it heal people?'],
                  ['alaric', 'Perhaps, but we should not jump to conclusions. It may refer to damaged enchantments, corrupted places or something greater. We do not yet know the full extent of its power.'],
                  'Leo remembered the moon deer in the Enchanted Forest, its eyes once green before darkness had corrupted it.',
                  ['leo', 'Then the Ruby was not made to destroy darkness alone. It was made to bring back what darkness takes away.'],
                  async () => E.mood({ alaric: 'happy' }),
                  ['alaric', 'You are beginning to understand.'],
                );
              },
            },
          ],
        });
        E.mood({ alaric: 'worried' });
        E.sfx('rumble');
        E.shake(7, 1);
        E.pose('leo', 'hold', { rubyGlow: 1.4 });
        await T(
          ['emma', 'What was that?'],
          ['alaric', 'Someone has entered the palace.'],
          ['pip', 'I do not suppose it is the welcoming committee?'],
        );
        E.music('doom');
        E.sfx('step');
        await wait(0.5);
        E.sfx('step');
        E.tween(E.o(), 'dark', 1, 2.4);
        await both(E.move('alaric', 0.4, 0.8), E.move('leo', 0.54, 0.6), E.move('emma', 0.66, 0.6), E.move('pip', 0.74, 0.6));
        E.face({ alaric: -1, leo: -1, emma: -1, pip: -1 });
        E.pose('alaric', 'cast');
        E.mood({ leo: 'scared', emma: 'scared' });
        await T(['alaric', 'Stay behind me.']);
        E.cast({ malvek: { spec: 'malvekHood', x: -0.1, face: 1, alpha: 0 } }, true);
        E.tween(E.actor('malvek'), 'alpha', 1, 1);
        await E.move('malvek', 0.14, 2);
        await T('A tall figure appeared at the entrance, dressed in a dark cloak. His face was partly hidden beneath the hood, but his eyes shone with a cold, unpleasant light. Behind him, the shadows seemed to gather as though they were waiting for his command.');
        E.sfx('whoosh');
        E.cast({ malvek: { spec: 'malvek', mood: 'happy' } }, true);
        await T(
          'The figure removed his hood and smiled.',
          ['malvek', 'Professor Alaric. It has been a long time. I see you have finally brought the young guardian to the place where his little gemstone was born.'],
          ['alaric', 'Lord Malvek.'],
          ['malvek', 'So. You must be Leo Smith. I have travelled a very long way to meet you, young guardian. Now, perhaps we can discuss something that belongs to me.'],
          'The darkness spread further across the floor, swallowing the light from the ancient carvings. Leo had finally begun to understand why the Ruby had chosen him. And this time, there would be nowhere to run.',
        );
        await E.fade(1, 1);
      },
    ],
  });

  /* ---------- Chapter Eighteen ---------- */

  C.push({
    id: 'ch18', label: 'Chapter Eighteen', title: 'The Battle for the Ruby',
    scenes: [
      async () => {
        E.bg('secrets', { dark: 1, music: 'battle', inscr: [1, 1, 1] });
        E.cast({
          malvek: { x: 0.16, face: 1, mood: 'happy' },
          alaric: { x: 0.4, face: -1, pose: 'cast' },
          leo: { x: 0.56, face: -1, ruby: true, pose: 'hold', rubyGlow: 1 },
          emma: { x: 0.68, face: -1 },
          pip: { x: 0.76, y: 0.75, face: -1 },
        });
        E.setFade(1);
        E.fade(0, 0.8);
        await T(
          ['malvek', 'So, this is the young guardian everyone has been talking about. I expected someone taller, perhaps a little more frightening. Instead, I find a boy clutching a gemstone he barely understands.'],
          ['leo', 'You are not getting it.'],
          ['malvek', 'Such confidence. Tell me, boy, do you know what you are holding? That little stone contains power older than the kingdom whose ruins surround us. It does not belong in the hands of a child.'],
          ['leo', 'It doesn’t belong in your hands either.'],
          ['alaric', 'You have no claim to the Ruby, Malvek. Leave this place before you make matters worse.'],
          ['malvek', 'Still pretending to be the noble protector, Alaric? You have spent years hiding behind old books and forgotten secrets. Yet here you are, standing between me and what I have sought for so long. How touching.'],
          ['alaric', 'Whatever you seek, you will not find it here.'],
          ['malvek', 'Oh, but I already have. Give me the Ruby, and perhaps your friends will live long enough to regret this foolish adventure.'],
          ['leo', 'Where is Oliver?'],
          ['malvek', 'Alive, for now. My followers are looking after him. Surrender the Ruby, and you may see him again.'],
          async () => { await E.move('leo', 0.5, 0.3); E.pose('alaric', 'reach'); },
          ['alaric', 'Do not let him provoke you. He wants you to act without thinking.'],
          async () => E.pose('leo', 'hold'),
          ['malvek', 'How wise. Perhaps you should teach the boy another lesson before we begin.'],
        );
        E.pose('malvek', 'cast');
        E.mood({ malvek: 'angry' });
        E.sfx('dark');
        const mx = E.pos('malvek');
        E.beamFx(mx.x + 20, mx.y - 60, E.pos('alaric').x, E.pos('alaric').y - 60, '#3a0a5a', 0.6, 18);
        await wait(0.3);
        E.pose('alaric', 'cast');
        E.sfx('shield');
        E.ring(E.pos('alaric').x + 10, E.pos('alaric').y - 50, '#7ac8ff', 100, 1.4, 5);
        E.shake(10, 0.6);
        E.burst(E.pos('alaric').x - 20, E.pos('alaric').y - 60, '#c8e0ff', 30, 200);
        E.mood({ pip: 'scared', emma: 'scared' });
        await T(
          ['alaric', 'Stay behind me!'],
          ['pip', 'Is that supposed to frighten us? Because, if it is, I must say it is doing a rather excellent job!'],
          ['emma', 'Pip, this is not the time!'],
          ['pip', 'I know! I am simply trying not to scream!'],
        );
        E.sfx('beam');
        E.beamFx(E.pos('alaric').x, E.pos('alaric').y - 70, mx.x + 10, mx.y - 60, '#7ac8ff', 0.5, 8);
        await wait(0.4);
        E.sfx('fizzle');
        E.glowFx(mx.x + 10, mx.y - 60, 40, '#1a0a26', 0.8);
        await wait(0.3);
        E.sfx('hit');
        E.shake(12, 0.6);
        await E.move('alaric', 0.82, 0.4, { noFace: true, glide: true });
        E.pose('alaric', 'kneel');
        E.mood({ alaric: 'worried', leo: 'scared' });
        await T(
          'The dark wizard caught the spell in a swirl of black mist and crushed it as easily as someone breaking a dry twig. Then a violent blast drove Alaric backwards against one of the pillars.',
          ['leo', 'Alaric!'],
          ['alaric', 'Keep back! Protect the Ruby!'],
        );
        E.sfx('chain');
        E.beamFx(mx.x + 10, mx.y - 50, E.pos('alaric').x, E.pos('alaric').y - 40, '#2a1a3a', 1, 5);
        E.pose('alaric', 'kneel', { staff: false });
        await T(
          'Dark chains sprang from the floor and wrapped around Alaric’s staff, pulling it from his grasp. A second blast struck him before he could finish a spell, and the blue light around the chamber faded.',
          ['emma', 'Professor!'],
          ['malvek', 'Now, where were we?'],
        );
        E.pose('leo', 'raise');
        await wait(0.15);
        const lr = E.pos('leo').ruby;
        E.sfx('burst');
        E.beamFx(lr[0], lr[1], E.W * 0.12, E.H * 0.86, '#ff4a3a', 0.4, 6);
        E.burst(E.W * 0.12, E.H * 0.86, '#ffb0a0', 24, 180);
        E.shake(6, 0.3);
        await wait(0.4);
        E.sfx('dark');
        E.cast({ block: prop('block', { x: 0.62, y: 0.82, scale: 1.2 }) }, true);
        await both(E.move('leo', 0.6, 0.3, { noFace: true, pose: 'kneel' }), E.move('emma', 0.68, 0.3, { noFace: true, pose: 'kneel' }));
        await T(
          'Leo lifted the Ruby and tried to produce a beam of light. It flared brightly, but the energy shot sideways and struck the edge of the stone platform. With a lazy flick of his fingers, Malvek sent a wave of darkness towards them, forcing Leo and Emma to dive behind a fallen stone block.',
          ['leo', '“Brilliant plan,” Oliver would have said. “Let’s attack the most powerful wizard in the room with a light that cannot even go straight.”', { thought: true }],
          ['leo', 'We have to find Oliver.'],
          ['emma', 'There must be another entrance. These ruins were built with hidden passages, and Malvek cannot have brought him through the main staircase without us noticing.'],
          async () => { E.mood({ pip: 'surprised' }); E.face({ pip: 1 }); },
          ['pip', 'I can hear something from there. It sounds like someone arguing with a very unpleasant person.'],
          ['leo', 'Oliver?'],
          ['pip', 'Possibly. Or a prisoner with terrible manners. Either way, we should investigate.'],
        );
        await E.move('emma', 0.9, 0.6);
        E.pose('emma', 'reach');
        E.sfx('glow');
        E.glowFx(E.W * 0.94, E.H * 0.62, 24, '#dfe8ff', 1.2);
        await wait(0.5);
        E.sfx('tick');
        E.sfx('grind');
        await T(
          'Six symbols had been cut into the stone beside a narrow doorway. Emma pressed her fingers against a smaller mark beneath them. A faint silver glow appeared, followed by a click from somewhere inside the wall.',
          ['emma', 'Go. I’ll follow you.'],
          ['alaric', 'Get Oliver out. Do not waste this chance!'],
        );
        await both(E.move('leo', 1.2, 1), E.move('emma', 1.2, 1.2), E.move('pip', 1.2, 1));
        await E.fade(1, 0.6);
      },
      async () => {
        E.bg('cage', { open: false });
        E.cast({
          oliver: { x: 0.77, face: -1, pose: 'tied', mood: 'angry' },
          follower: { x: 0.44, face: 1 },
          f2: { spec: 'follower', x: 0.3, face: 1 },
        });
        E.setFade(1);
        E.fade(0, 0.6);
        await T(['oliver', 'Let me out, you walking pile of black laundry!']);
        E.cast({ leo: { x: -0.1, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.8 }, emma: { x: -0.2, face: 1 }, pip: { x: -0.15, y: 0.6, fly: true, face: 1 } }, true);
        await both(E.move('leo', 0.16, 0.8), E.move('emma', 0.06, 0.8), E.move('pip', 0.12, 0.8, { glide: true }));
        E.face({ follower: -1, f2: -1 });
        E.mood({ leo: 'happy' });
        await T(
          ['leo', 'Oliver!'],
          ['pip', 'That’s definitely him. Nobody else complains with such enthusiasm.'],
          ['follower', 'You should not have come here.'],
          ['oliver', 'Funny. I was just thinking the same thing about you.'],
        );
        E.mood({ leo: 'calm' });
        E.pose('follower', 'cast');
        E.sfx('dark');
        E.beamFx(E.pos('follower').ruby[0], E.pos('follower').ruby[1], E.pos('emma').x, E.pos('emma').y - 50, '#6a1aa0', 0.3, 6);
        E.pose('emma', 'kneel');
        await wait(0.2);
        E.sfx('flash');
        E.flash('#e8f0ff', 0.5);
        E.move('follower', 0.56, 0.3, { noFace: true, glide: true });
        E.sfx('sparkle');
        E.burst(E.pos('f2').x, E.pos('f2').y - 10, '#9aff6a', 20, 120);
        E.pose('emma', 'stand');
        E.pose('leo', 'hold', { rubyGlow: 1.2 });
        await wait(0.1);
        const lr = E.pos('leo').ruby;
        E.sfx('beam');
        E.beamFx(lr[0], lr[1], E.pos('f2').x, E.pos('f2').y - 60, '#ff4a3a', 0.3, 5);
        E.move('f2', 0.4, 0.3, { noFace: true, glide: true });
        E.pose('leo', 'hold', { rubyGlow: 0.4 });
        await T(
          'Emma threw a charm against the floor, and a silver flash forced the first attacker backwards, while Pip scattered green sparks across the other’s boots. A weak flash of red light from the Ruby sent the second follower stumbling against the wall.',
          ['oliver', 'Not bad! A little more of that would be lovely!'],
        );
        await E.move('emma', 0.56, 0.8);
        E.face({ emma: 1 });
        E.pose('emma', 'reach');
        await T(
          'Emma hurried to the bars and examined the lock. It was covered with tiny markings that twisted whenever she tried to focus on them.',
          ['emma', 'This is dark magic. I need a moment to understand how it works.'],
          ['pip', 'Take your moment quickly. I have a strong feeling our uninvited guests are about to receive visitors.'],
        );
        await E.move('leo', 0.42, 0.5);
        E.face({ leo: -1 });
        E.cast({ follower: { x: 0.12, face: 1 }, f2: { x: 0.2, face: 1 } }, true);
        E.pose('leo', 'raise');
        await E.play('barrier', {
          protectActor: 'emma', protectOff: -0.06, radius: 0.24, sources: ['follower', 'f2'],
          hearts: 3, interval: [1.4, 2.4],
          progress: { label: 'Emma unlocks the cage', time: 14, color: '#dfe8ff' },
          coach: 'pip', tiredLine: 'Rest it! Rest it!',
          onAttack: () => { E.pose('follower', 'cast'); E.pose('f2', 'cast'); },
          prompt: 'Stand between them and Emma. Hold to raise the barrier; rest it between attacks.',
          hint: 'Only raise the barrier when a dark bolt is coming. Let go between attacks so it doesn’t tire.',
        });
        E.pose('follower', 'stand'); E.pose('f2', 'stand');
        E.pose('leo', 'kneel', { rubyGlow: 0.3 });
        E.sfx('crack');
        await T('The last attack struck the barrier so hard that the light cracked like glass. Leo staggered, his knees almost giving way. Pip sprang onto the follower’s shoulder and tugged at his hood.');
        await T(['pip', 'Honestly, you people have no sense of personal space!']);
        E.sfx('tick');
        await wait(0.3);
        E.sfx('creak');
        E.set({ open: true });
        E.mood({ oliver: 'happy' });
        await E.move('oliver', 0.48, 0.6);
        E.pose('leo', 'stand');
        E.face({ leo: 1 });
        await T(
          'The markings flickered, then faded one by one. With a loud click, the cage door swung open. Oliver rushed out, nearly falling into Leo’s arms.',
          ['oliver', 'I knew you would come.'],
          ['leo', 'Of course, we came. Are you hurt?'],
          ['oliver', 'Only my pride. And possibly my wrists. Whoever tied these things has no understanding of comfort.'],
          async () => { E.sfx('snap'); E.pose('oliver', 'stand'); },
          ['emma', 'We have to get back to Alaric.'],
        );
        E.sfx('thunder');
        E.shake(12, 0.8);
        E.flash('#3a0a4a', 0.5);
        E.pose('follower', 'lie');
        E.pose('f2', 'lie');
        await T(
          'A sudden roar of magical energy rolled through the ruins. A cloud of dust swept across the chamber, and the two followers were thrown against the stone floor by an unseen force.',
          ['leo', 'Malvek!'],
        );
        await both(E.move('leo', -0.2, 1), E.move('oliver', -0.2, 1.2), E.move('emma', -0.2, 1.1), E.move('pip', -0.2, 1));
        await E.fade(1, 0.5);
      },
      async () => {
        E.bg('secrets', { dark: 1.4, music: 'doom', inscr: [1, 1, 1] });
        E.cast({
          alaric: { x: 0.9, face: -1, pose: 'kneel', staff: false, mood: 'worried' },
          malvek: { x: 0.3, face: 1, pose: 'cast', mood: 'happy' },
          leo: { x: 0.56, face: -1, ruby: true, pose: 'hold', rubyGlow: 1, mood: 'angry' },
          oliver: { x: 0.7, face: -1 },
          emma: { x: 0.64, face: -1 },
          pip: { x: 0.76, y: 0.62, fly: true, face: -1 },
        });
        E.setFade(1);
        E.fade(0, 0.6);
        await T(
          'Alaric lay near the base of a pillar, his staff several feet away, while Malvek stood in the centre of the room with dark energy swirling around him. A dark mark spread across the front of the professor’s robe.',
          ['leo', 'You hurt him!'],
          ['malvek', 'Ah, the young guardian returns. And he has brought his little friends. How thoughtful.'],
          ['emma', 'Wait. Malvek is watching us.'],
          ['malvek', 'You have done enough running about. Give me the Ruby, and I may allow the others to leave.'],
          ['leo', 'No!'],
          ['malvek', 'You are beginning to test my patience.'],
          ['oliver', 'Then you should learn to be patient.'],
          ['emma', 'Oliver.'],
        );
        E.mood({ malvek: 'angry' });
        E.tween(E.o(), 'dark', 2, 0.8);
        E.sfx('thunder');
        E.shake(14, 0.7);
        E.vibrate(150);
        E.pose('leo', 'kneel', { ruby: false });
        await E.move('leo', 0.66, 0.3, { noFace: true, pose: 'kneel' });
        E.cast({ gem: prop('gem', { x: 0.48, y: 0.8, glow: 0.8 }) }, true);
        E.sfx('tick');
        await T('A powerful force struck the floor, lifting Leo off his feet and throwing him against a pillar. Pain shot through his shoulder, and the Ruby slipped from his fingers.');
        E.pose('leo', 'reach');
        E.sfx('chain');
        E.beamFx(E.pos('malvek').x + 20, E.pos('malvek').y - 60, E.pos('leo').x - 20, E.pos('leo').y - 50, '#1a0a26', 2.6, 4);
        E.mood({ leo: 'scared' });
        await T(
          'Leo scrambled towards it, but a black ribbon of energy wrapped around his wrist. The more he struggled, the tighter it became.',
          ['malvek', 'Do you see now? You are not ready for this power. You have no idea how to command it, and you never will.'],
        );
        E.pose('malvek', 'reach');
        E.sfx('dark');
        E.tween(E.actor('gem'), 'glow', 0.2, 2);
        await both(E.tween(E.actor('gem'), 'y', 0.56, 2, U.easeInOut), E.tween(E.actor('gem'), 'x', 0.4, 2, U.easeInOut));
        await T(
          'He lifted his hand, and the Ruby rose from the floor. Its red light trembled inside the dark energy, growing weaker as it moved towards him.',
          ['leo', 'Let it go!'],
          ['malvek', 'It is already mine.'],
        );
        E.mood({ leo: 'angry' });
        E.sfx('burst');
        E.flash('#ff2a2a', 0.4);
        E.burst(E.pos('gem').x, E.pos('gem').y - 6, '#ff4a3a', 40, 240, 0.9);
        E.shake(8, 0.4);
        await wait(0.4);
        E.sfx('dark');
        E.glowFx(E.pos('gem').x, E.pos('gem').y - 6, 40, '#1a0a26', 1);
        await T(
          'His anger grew, and the Ruby flashed violently. A burst of energy struck the floor and sent a shower of sparks across the chamber. Yet it did not free him. Instead, the dark energy swallowed the light and pulled the Ruby closer to Malvek.',
          ['alaric', 'Leo, stop! Do not fight him with anger!'],
          ['leo', 'But he is taking it!'],
          ['alaric', 'Remember what I taught you. You must guide the Ruby, not force it. Fear and anger will only make its power unstable.'],
          'Leo had been so focused on defeating Malvek that he had forgotten what mattered most. He closed his eyes and took a slow breath. He did not think about hurting Malvek or proving that he was powerful.',
        );
        E.mood({ leo: 'calm' });
        let strength = 0;
        await E.play('friends', {
          need: 8, maxGrip: 3,
          words: [
            { who: 'oliver', text: 'I knew you would come.' },
            { who: 'emma', text: 'You are not facing him alone.' },
            { who: 'pip', text: 'I am simply trying not to scream!' },
            { who: 'alaric', text: 'You must guide the Ruby, not force it.' },
            { who: 'oliver', text: 'Leo! Don’t let them take the Ruby!' },
            { who: 'emma', text: 'Then we will think of another way.' },
            { who: 'pip', text: 'A small achievement, perhaps, but an achievement all the same!' },
            { who: 'alaric', text: 'No one is blaming you, Leo.' },
            { who: 'oliver', text: 'Not bad! A little more of that would be lovely!' },
            { who: 'emma', text: 'Still, you saved yourself. And you gave us time to help.' },
          ],
          taunts: [
            { who: 'malvek', text: 'You are not ready for this power.' },
            { who: 'malvek', text: 'It is already mine.' },
            { who: 'malvek', text: 'It does not belong in the hands of a child.' },
            { who: 'malvek', text: 'You have no idea how to command it, and you never will.' },
            { who: 'malvek', text: 'A boy clutching a gemstone he barely understands.' },
          ],
          prompt: 'Think of your friends. Tap their words, not Malvek’s.',
          onStrength: (k) => { strength = k; const gm = E.actor('gem'); if (gm) gm.glow = 0.2 + k * 1.2; },
          onGrip: () => { const gm = E.actor('gem'); if (gm) gm.glow = Math.max(0.1, gm.glow - 0.2); },
          hint: 'Malvek’s words feed the darkness. Tap only the words of the people who care about you.',
        });
        E.sfx('glow');
        E.actor('gem').glow = 1.6;
        E.music('finale');
        E.mood({ malvek: 'surprised' });
        await T(
          'He thought about Oliver’s jokes, Emma’s courage, Pip’s ridiculous complaints and Alaric’s patient lessons. He thought about keeping them safe.',
          'The Ruby’s light changed. A steady red glow spread through the gemstone, warm and bright, like the first light of morning breaking through a storm.',
          ['malvek', 'What are you doing?'],
          async () => { E.pose('leo', 'stand'); E.mood({ leo: 'calm' }); },
          ['leo', 'I’m protecting my friends.'],
        );
        E.sfx('flash');
        E.flash('#fff0e0', 0.9);
        E.vibrate(200);
        await E.fade(1, 0.4, '#fff4e8');
      },
    ],
  });

  /* ---------- Chapter Nineteen ---------- */

  C.push({
    id: 'ch19', label: 'Chapter Nineteen', title: 'The Light that Defeated the Darkness',
    scenes: [
      async () => {
        E.bg('secrets', { dark: 0, column: 1, inscr: [1, 1, 1], lit: 6, uncovered: 6, music: 'finale' });
        E.cast({
          alaric: { x: 0.9, face: -1, pose: 'kneel', staff: false },
          malvek: { x: 0.24, face: 1, pose: 'cast', mood: 'surprised' },
          gem: prop('gem', { x: 0.4, y: 0.56, glow: 1.6 }),
          leo: { x: 0.62, face: -1, pose: 'reach', mood: 'calm' },
          oliver: { x: 0.74, face: -1 },
          emma: { x: 0.8, face: -1 },
          pip: { x: 0.7, y: 0.6, fly: true, face: -1 },
        });
        E.setFade(1, '#fff4e8');
        E.fade(0, 1.2, '#fff4e8');
        E.tween(E.o(), 'column', 0, 3);
        E.tween(E.o(), 'lit', 0, 3);
        await T(
          'The Ruby’s light exploded across the chamber, brighter than anything Leo had ever seen. It poured through the carvings until every symbol shone like a star. The darkness surrounding Malvek recoiled.',
          ['malvek', 'No! What have you done?'],
        );
        E.sfx('snap');
        E.sfx('glow');
        await both(E.tween(E.actor('gem'), 'x', 0.58, 1.2, U.easeInOut), E.tween(E.actor('gem'), 'y', 0.66, 1.2, U.easeInOut));
        E.remove('gem');
        E.pose('leo', 'raise', { ruby: true, rubyGlow: 1.4 });
        E.set({ lit: 0, uncovered: 0, column: 0 }, true);
        E.cast({ ring: prop('ringLight', { x: 0.72, y: 0.75, r: 84, k: 0 }) }, true);
        E.sfx('shield');
        E.tween(E.actor('ring'), 'k', 1, 1);
        await T(
          'The black ribbon around Leo’s wrist broke apart. A stream of red light curled around the falling gemstone and carried it gently into his outstretched hands. A clear ring of light formed around him and his friends. This one seemed to rise from the very stones beneath their feet.',
          ['leo', 'Everyone, stay close!'],
        );
        await E.move('alaric', 0.86, 0.6, { pose: 'kneel' });
        E.mood({ oliver: 'happy' });
        await T(
          ['oliver', 'That was incredible. Next time you decide to light up an entire kingdom, perhaps give us a warning first.'],
          ['leo', 'I didn’t know it would do that.'],
        );
        E.mood({ malvek: 'angry', oliver: 'calm' });
        E.sfx('dark');
        const m = E.pos('malvek');
        E.beamFx(m.x + 20, m.y - 60, E.W * 0.6, E.H * 0.55, '#3a0a5a', 0.6, 20);
        await wait(0.4);
        E.shake(10, 0.5);
        E.burst(E.W * 0.62, E.H * 0.55, '#c8a8e0', 30, 200);
        await T(
          'Malvek thrust both palms forward, sending a storm of black energy crashing against the protective ring. The chamber shook, but the light held firm.',
          ['malvek', 'Impossible! That power should have been lost!'],
        );
        E.pose('alaric', 'stand', { staff: true });
        await T(
          ['alaric', 'The Ruby was never yours to command. It was created to protect Eldoria, not to satisfy your hunger for power.'],
          ['malvek', 'Silence!'],
          async () => { E.sfx('dark'); E.beamFx(m.x + 20, m.y - 60, E.W * 0.66, E.H * 0.5, '#3a0a5a', 0.4, 8); await wait(0.3); E.sfx('crack'); E.burst(E.W * 0.66, E.H * 0.5, '#ffb0a0', 16, 140); },
          ['pip', 'I must say, I prefer this version of our situation. The previous one involved far too much screaming and being thrown against walls.'],
        );
        E.music('battle');
        E.mood({ leo: 'worried' });
        await T('The ancient carvings flickered as Malvek drew the remaining shadows towards himself, gathering them into a swirling mass above his head. Leo felt the gemstone grow hot again, and the protective ring began to tremble.');
        // Gather everyone in the middle for the battle.
        E.remove('ring');
        await both(E.move('leo', 0.5, 0.4), E.move('oliver', 0.66, 0.4), E.move('emma', 0.36, 0.4));
        E.face({ leo: -1, emma: 1, oliver: -1 });
        E.cast({ pip: { x: 0.6, y: 0.62 } }, true);
        E.pose('leo', 'raise');
        E.cast({ ring: prop('ringLight', { x: 0.5, y: 0.75, r: 90, k: 1 }) }, true);
        E.set({ uncovered: 0, lit: 0 }, true);
        await E.play('final', {
          hearts: 4, braces: 4,
          onHurt: () => { const r = E.actor('ring'); if (r) r.crack = true; E.mood({ leo: 'scared' }); },
          onPhase: () => {
            E.set({ uncovered: 1 }, true);
            E.bark('oliver', 'Hey! Over here, you gloomy old scarecrow!');
            setTimeout(() => { if (E.inGame()) E.bark('emma', 'Leo, the symbols! The light is following the carvings. Keep it moving along them!'); }, 2200);
          },
          onLit: (n) => {
            E.set({ lit: n, uncovered: Math.min(6, n + 1) }, true);
            E.mood({ leo: 'calm' });
            if (n === 3) E.bark('emma', 'These symbols were made to work together.');
            if (n === 5) E.bark('oliver', 'Leo, don’t listen to him!');
          },
          hint: 'Hold the Ruby while each wave of darkness hits. Then swipe from the Ruby to each glowing symbol, and tap the chains before they reach you.',
        });
        E.set({ lit: 6, uncovered: 6 }, true);
        E.remove('ring');
        E.sfx('rumble');
        E.sfx('glow');
        E.shake(8, 1.2);
        await E.tween(E.o(), 'column', 1, 1.2);
        E.mood({ malvek: 'scared' });
        await T(
          'The moment Emma cleared the last carving, the red streams joined in a complete circle. A column of light rose from the centre of the floor, surrounding Leo and the Ruby.',
          ['malvek', 'No! You cannot close the way!'],
        );
        E.sfx('flash');
        E.flash('#fff0e0', 0.8);
        E.shake(16, 0.8);
        await E.move('malvek', 0.08, 0.4, { noFace: true, glide: true });
        E.pose('malvek', 'kneel');
        E.pose('alaric', 'staff');
        await T('The light surged outward. It tore apart the dark chains and shattered the spell holding Alaric’s staff. Malvek was thrown against the far wall, and the serpent clasp at his shoulder cracked. For the first time, he looked afraid.');
        E.pose('leo', 'kneel', { rubyGlow: 0.8 });
        await T(['alaric', 'That is enough, Leo. You have done what you needed to do.']);
        await E.tween(E.o(), 'column', 0, 1.4);
        E.music('dark');
        await T(
          ['malvek', 'You have won this little battle. Do not mistake it for victory.'],
          ['alaric', 'Your power here is finished, Malvek.'],
          ['malvek', 'For now. You should enjoy this moment, young guardian. The awakening of the Ruby has sent a signal beyond these lands. The Shadow King will learn what has happened, and when he does, he will turn his attention towards you.'],
          ['leo', 'Who is the Shadow King?'],
          ['malvek', 'You have much to learn. And very little time in which to learn it.'],
        );
        E.sfx('dark');
        E.cast({ hole: prop('inkHole', { x: 0.06, y: 0.74, k: 0, scale: 1.4 }) }, true);
        await E.tween(E.actor('hole'), 'k', 1, 1.2);
        E.pose('malvek', 'stand');
        await T(['malvek', 'This is not over. The Ruby has awakened, and its master will come.']);
        E.sfx('whoosh');
        await E.tween(E.actor('malvek'), 'alpha', 0, 1.2);
        await E.tween(E.actor('hole'), 'k', 0, 0.8);
        E.remove('hole');
        E.music('calm');
        E.pose('leo', 'hold');
        E.mood({ leo: 'calm', oliver: 'worried' });
        await T(
          'Then the darkness folded in on itself, and Malvek vanished. For several moments, nobody moved.',
          ['oliver', 'Is he gone?'],
          ['alaric', 'For now. But he has escaped, and that means we have not seen the last of him.'],
          ['pip', 'I vote that the next time we meet him, we do so somewhere with fewer collapsing ceilings and considerably more exits.'],
          ['emma', 'I think we can all agree on that.'],
          async () => { await E.move('oliver', 0.58, 0.4); E.mood({ oliver: 'happy' }); },
          ['oliver', 'You saved us, Leo.'],
          async () => E.mood({ leo: 'happy' }),
          ['leo', 'We saved each other. I couldn’t have done it alone.'],
          ['alaric', 'That is something worth remembering. Power may help you stand against darkness, but courage, wisdom and friendship will help you decide what to do with it.'],
        );
        E.journal('friends', 'What the Ruby answered');
        E.set({ lit: 6 }, true);
        await T(
          'Leo glanced at the six symbols glowing on the floor. He had protected the Ruby, and his friends were safe. But somewhere beyond the known lands of Eldoria, a far greater enemy had just received the first signal of the Ruby’s return.',
          'The darkness had been driven back, but it had not been destroyed.',
        );
        await E.fade(1, 1.4);
      },
    ],
  });

  /* ---------- Chapter Twenty ---------- */

  C.push({
    id: 'ch20', label: 'Chapter Twenty', title: 'The Beginning of a Greater Adventure',
    scenes: [
      async () => {
        E.bg('hills');
        E.cast({
          leo: { x: 0.3, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.5 },
          alaric: { x: 0.44, face: -1, pose: 'staff' },
          emma: { x: 0.16, face: 1 },
          oliver: { x: 0.04, face: 1 },
          pip: { perch: 'oliver' },
        });
        E.setFade(1);
        E.fade(0, 1.4);
        await T(
          'The journey back to Professor Alaric’s tower was quieter than the one that had brought them to the Forgotten Kingdom. The morning light slowly spread across the hills. Every now and then, a red shimmer travelled beneath the Ruby’s surface, like a tiny flame breathing behind glass.',
          ['oliver', 'Next time we go exploring an ancient kingdom, can we choose one without a dark wizard, a collapsing ceiling or a terrifying collection of shadows? I’m beginning to think our holidays need a serious improvement.'],
          ['pip', 'You could always stay at home. Though I doubt your kitchen has biscuits as good as the ones you packed.'],
          ['leo', 'Are you all right? You took a terrible blow back there.'],
          async () => E.mood({ alaric: 'happy' }),
          ['alaric', 'I have endured worse, young Leo, though I will not pretend that it was pleasant. A wizard may grow old, but that does not mean he enjoys being thrown across a chamber.'],
        );
        await both(E.move('leo', 1.1, 2.4), E.move('alaric', 1.2, 2.4), E.move('emma', 1.0, 2.6), E.move('oliver', 0.9, 2.8));
      },
      async () => {
        E.bg('towerExt');
        E.cast({
          leo: { x: 0.2, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.5 },
          alaric: { x: 0.34, face: 1, pose: 'staff' },
          emma: { x: 0.1, face: 1 },
          oliver: { x: 0.0, face: 1 },
          pip: { x: 0.5, y: 0.5, fly: true, face: 1 },
        });
        MR.S.drift && MR.S.drift('pip', 'x', 0.44, 0.66, 0.9);
        await T(['pip', 'Open the door! Heroes approaching! One of them is hungry, two are exhausted, and one has a very important appetite for biscuits!']);
        E.sfx('creak');
        E.sfx('chime');
        E.glowFx(E.W / 2, E.H * 0.6, 60, '#ffe8a0', 1.4);
        await T('The door swung open before Oliver could answer. The tower seemed unchanged, yet Leo felt different as he stepped across the threshold. Only days earlier, he had arrived frightened by the ruby and bewildered by the strange world around him.');
        await both(E.move('leo', 0.5, 1.2), E.move('alaric', 0.5, 0.8), E.move('emma', 0.5, 1.4), E.move('oliver', 0.5, 1.6));
        await E.fade(1, 0.6);
      },
      async () => {
        E.bg('towerLibrary', { map: true, music: 'calm' });
        E.cast({
          alaric: { x: 0.62, face: -1, pose: 'staff' },
          leo: { x: 0.44, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.5 },
          emma: { x: 0.28, face: 1 },
          oliver: { x: 0.14, face: 1 },
          pip: { x: 0.86, y: 0.62, face: -1 },
        });
        E.setFade(1);
        E.fade(0, 0.8);
        await T(
          'Alaric led them into the library and asked them to sit. Pip claimed the highest cushion and immediately began inspecting a bowl of dried fruit. Leo remained standing for a moment, turning the ruby between his fingers.',
          ['leo', 'I keep thinking about what Malvek said. He said the Shadow King would learn that the ruby had awakened. What happens when he does?'],
          ['alaric', 'That is a question I have hoped we would have more time to consider. Malvek was dangerous, but he was not the source of the darkness we have been facing. He served a greater power, and his failure will not make that power disappear.'],
          ['leo', 'Then we haven’t really won, have we?'],
          ['alaric', 'We have won something important. Malvek failed to take the ruby, and Eldoria has been given time it might not otherwise have had. Do not mistake an unfinished struggle for a meaningless victory. You protected your friends, and you prevented an ancient power from falling into dangerous hands. That matters.'],
          ['oliver', 'So, what happens now? Do we go after Malvek, find his fortress and give him a taste of his own medicine?'],
          ['emma', 'You mean we walk straight into another trap?'],
          ['oliver', 'I was suggesting a plan, not writing it in stone.'],
          ['alaric', 'For now, you will rest. There is much to learn, and rushing into danger would be foolish. Courage is not the same as charging ahead without thought.'],
          ['leo', 'I still don’t understand why the ruby chose me. I couldn’t even make a proper beam of light when I started training. During the battle, I nearly lost it to Malvek.'],
          ['alaric', 'You are remembering only the moments when you struggled. Think instead about the moment when you stopped trying to defeat Malvek and chose to protect your friends. The ruby answered that choice.'],
          ['leo', 'But I was frightened. I thought I was going to lose everyone.'],
          ['alaric', 'And yet you did not let fear make the decision for you. The ruby does not require its guardian to be fearless. It responds to the purpose behind the hand that carries it.'],
          ['emma', 'The chamber showed that the ruby was one of several artefacts created from the First Light. If they were made to protect Eldoria, why hide them so far apart?'],
          ['alaric', 'Because no single person should possess them all. Their power was too great to be gathered in one place, especially while the threat of the Shadow King remained.'],
          'Alaric crossed to a tall cabinet. With a small movement of his hand, its doors opened, revealing a wide map of Eldoria in delicate lines of silver and blue. Several places had been circled, while others were covered by small pieces of parchment.',
        );
        await E.explore({
          prompt: 'Look at Alaric’s map',
          spots: [
            {
              id: 'circles', x: 0.4, y: 0.69, label: 'The circled places', run: async () => {
                await T(
                  ['alaric', 'The ruby is only one part of a much larger mystery. Other ancient artefacts remain scattered across different parts of the magical world. Each has its own history, its own powers and secrets that have been forgotten or deliberately concealed.'],
                  ['alaric', 'Some may be protected by enchantments. Others may have passed into hands that do not understand what they possess. We do not yet know where they all are.'],
                  ['oliver', 'You mean there are more objects like the ruby? Objects that can make light, protect people and possibly turn a perfectly ordinary afternoon into a complete disaster?'],
                  ['pip', 'That last power sounds particularly impressive.'],
                );
              },
            },
            {
              id: 'covered', x: 0.6, y: 0.69, label: 'A covered place', exit: true, run: async () => {
                E.pose('alaric', 'reach');
                await T(
                  ['emma', 'Do we know what the other artefacts can do?'],
                  ['alaric', 'Not enough to give you a reliable answer. The records are incomplete, and some have been lost. The ruby has its own nature, and the others may reveal powers we cannot yet imagine.'],
                  'He touched one of the covered places on the map, but did not remove the parchment.',
                  ['alaric', 'Their stories will be uncovered in time. For now, knowing they exist is enough.'],
                  ['leo', 'Does that mean I have to find the other artefacts?'],
                  ['alaric', 'It means you must learn what being their guardian truly requires. We cannot decide the whole journey today, and I will not ask you to carry every burden at once. But the ruby has chosen you, and its awakening has set events in motion.'],
                );
                E.pose('alaric', 'staff');
              },
            },
          ],
        });
        await E.fade(1, 0.6);
        E.remove('emma'); E.remove('oliver'); E.remove('pip');
        E.cast({ leo: { x: 0.3, face: -1, mood: 'worried' }, alaric: { x: 0.56, face: -1 } }, true);
        E.setTint('#ffd08a', 0.12);
        await E.fade(0, 0.8);
        await T(
          'Later, when Emma and Oliver had gone to find food and Pip had followed them in the hope of securing a second helping, Leo remained by the library window. He thought of Ashbourne, his parents and the ordinary life that now seemed very far away.',
          async () => { await E.move('alaric', 0.42, 0.8); E.face({ leo: 1 }); },
          ['alaric', 'You are thinking of home.'],
          ['leo', 'I miss it. I miss Mum and Dad, and I keep wondering what they think I’m doing.'],
          ['alaric', 'That is natural. Your life in Ashbourne has not ceased to matter simply because you have discovered another world. We will speak about your return when it is safe and wise to do so.'],
          ['leo', 'I hope I can go back without everything changing.'],
        );
        E.setTint(null);
        await E.fade(1, 1);
      },
      async () => {
        E.bg('shadowHall', { watch: false });
        E.cast({ shadowking: { x: 0.26, face: -1 }, messenger: { x: 0.56, face: -1, pose: 'kneel' } });
        E.setFade(1);
        E.fade(0, 1.6);
        await T(
          'Far beyond the familiar valleys of Eldoria, beyond the Crystal Mountains, a dark fortress stood beneath a sky without stars. Pale flames burned in iron bowls along its walls. Within its highest chamber, a mysterious figure stood before a vast window.',
          ['messenger', 'Lord Malvek has failed, my lord. The ruby remains with the boy, and the guardian’s power has grown stronger. Malvek escaped the chamber, but the protective force destroyed his spell and shattered his hold over the artefact.'],
        );
        await wait(1.2);
        E.sfx('dark');
        await T(['shadowking', 'So, the ruby has chosen its guardian.', { name: 'A deep voice' }], ['messenger', 'Yes, my lord.']);
        E.face({ shadowking: 1 });
        await E.move('shadowking', 0.6, 2);
        E.face({ shadowking: 1 });
        await T('The figure crossed the chamber towards a wall covered with ancient carvings: a ring, a blade, a crown, and other shapes whose meanings had long been forgotten. His gaze settled on one near the centre. It was the shape of a watch.');
        await wait(0.6);
        E.sfx('tick');
        E.set({ watch: true }, true);
        E.sfx('glow');
        await T(['messenger', 'My lord, the watch has awakened.']);
        E.pose('shadowking', 'raise');
        for (let i = 0; i < 4; i++) { E.sfx('tick'); await wait(0.5); }
        E.pose('shadowking', 'stand');
        await T(
          ['shadowking', 'Then the next piece has begun to stir.', { name: 'A deep voice' }],
          ['shadowking', 'Let us see what the boy does when time itself begins to answer.', { name: 'A deep voice' }],
        );
        E.sfx('tick');
        await E.fade(1, 1.2);
      },
      async () => {
        E.bg('towerLibrary', { music: 'wonder' });
        E.cast({ leo: { x: 0.44, face: 1, ruby: true, pose: 'hold', rubyGlow: 0.5 } });
        E.setTint('#ffd08a', 0.12);
        E.setFade(1);
        E.fade(0, 1);
        await wait(0.8);
        E.sfx('heart');
        E.pose('leo', 'hold', { rubyGlow: 1.6 });
        const r = E.pos('leo').ruby;
        E.ring(r[0], r[1], '#ff6a5a', 40, 0.8, 2);
        await wait(0.6);
        E.pose('leo', 'hold', { rubyGlow: 0.6 });
        E.mood({ leo: 'surprised' });
        await T(
          'In Alaric’s tower, Leo’s ruby gave one gentle pulse in his hand. He looked down, wondering why its light had changed, but the glow quickly settled. He could not have known that, far away, another ancient artefact had awakened.',
          async () => E.mood({ leo: 'calm' }),
          'He had discovered a hidden world, faced a darkness he barely understood and learned that being a guardian meant protecting others, even when he was afraid. The road ahead was still hidden, but he was ready to take the next step.',
        );
        E.setTint(null);
        await E.fade(1, 1.2);
        await E.card('<div class="gem"></div><div class="verse"><p>The first adventure had ended.</p><p>The greater one had begun.</p></div>', { min: 2000, sfx: 'bell' });
      },
    ],
  });

  /* ---------- Epilogue ---------- */

  C.push({
    id: 'epilogue', label: 'Epilogue', title: 'The Watch That Remembered',
    scenes: [
      async () => {
        E.bg('watchRoom', { glow: 0, spin: false, vision: 0 });
        E.cast({});
        E.setFade(1);
        E.fade(0, 1.6);
        await T('Far beyond the peaceful valley of Eldoria stood a lonely tower on a stretch of land where the sun rarely shone. Inside, a golden watch rested upon a black velvet cushion. Six tiny symbols circled its face. Its hands had remained still for longer than anyone could remember.');
        E.journal('watch', 'The golden watch');
        for (let i = 0; i < 3; i++) { E.sfx('tick'); await wait(0.7); }
        await E.tween(E.o(), 'glow', 1, 2);
        await T('Then, without warning, the watch began to tick. The sound was faint at first, like the heartbeat of something waking from a very long sleep.');
        E.sfx('voice');
        await T(['hooded', 'At last.', { name: 'A strange whisper' }]);
        E.sfx('creak');
        E.cast({ hooded: { x: -0.1, face: 1 } }, true);
        await E.move('hooded', 0.3, 1.8);
        await T(['hooded', 'So, it is true. The Ruby has awakened, and the old signs are beginning to stir.']);
        E.sfx('tick');
        E.sfx('flash');
        E.flash('#ffe8a0', 0.4);
        await E.tween(E.o(), 'vision', 1, 0.6);
        E.cast({
          vleo: { spec: 'leo', x: 0.5, y: 0.3, scale: 0.45, alpha: 0, pose: 'raise', ruby: true, rubyGlow: 1.6 },
          vring: prop('ringLight', { x: 0.5, y: 0.3, r: 70, k: 0, scale: 0.45 }),
        }, true);
        E.tween(E.actor('vleo'), 'alpha', 0.85, 0.8);
        await E.tween(E.actor('vring'), 'k', 0.9, 0.8);
        await T(
          'For a brief moment, an image appeared above the watch: a young boy with red hair, standing in the middle of a ruined chamber, a red gemstone glowing in his hand while a circle of brilliant light surrounded him and his companions.',
          async () => { E.tween(E.actor('vleo'), 'alpha', 0, 0.5); await E.tween(E.actor('vring'), 'k', 0, 0.5); E.remove('vleo'); E.remove('vring'); },
          ['hooded', 'The new guardian. He has no idea what he has awakened.'],
        );
        E.set({ spin: true }, true);
        E.music('time');
        for (let i = 0; i < 6; i++) { E.sfx('tick'); await wait(0.18); }
        await T(
          'The watch’s hands began to move again, but they did not travel forwards. They spun backwards, faster and faster. A second image appeared, older and far less clear: a great hall filled with people, banners bearing symbols long gone from the records of Eldoria, and at its centre, a figure holding the same golden watch.',
          'The hooded stranger leaned closer, trying to see the figure’s face, but the image broke apart like mist in a strong wind.',
        );
        E.set({ spin: false }, true);
        await E.tween(E.o(), 'vision', 0, 0.6);
        await T(
          ['hooded', 'Memories. It is remembering.'],
          'A tiny inscription, previously hidden beneath the casing, now glimmered along its edge. The figure reached towards it, but stopped before making contact.',
          ['hooded', 'Not yet. The time has not come.'],
        );
        await E.fade(1, 1.2);
      },
      async () => {
        E.bg('towerBedroom');
        E.cast({ leo: { x: 0.56, y: 0.7, pose: 'lie', face: 1, mood: 'happy', eyesClosed: true, noShadow: true }, spark: prop('spark', { x: 0.8, y: 0.62, alpha: 0 }) });
        E.setFade(1);
        E.fade(0, 1.6);
        await T(
          'Far away, in Professor Alaric’s tower, Leo Smith was fast asleep. For once, there were no frightening visions of dark kingdoms or strange voices calling his name. He dreamed instead of Ashbourne, of his home, and of Oliver laughing so loudly that everyone in the street turned to stare.',
        );
        E.sfx('heart');
        E.tween(E.actor('spark'), 'alpha', 1, 0.4);
        E.sfx('sparkle');
        await both(E.tween(E.actor('spark'), 'x', 0.73, 2.4, U.easeInOut), E.tween(E.actor('spark'), 'y', 0.22, 2.4, U.easeInOut));
        await wait(0.6);
        await E.tween(E.actor('spark'), 'alpha', 0, 0.6);
        await T('Then the ruby pulsed. A tiny red spark rose from its surface and drifted towards the window. It hovered there for a moment before turning towards the distant horizon, as though it had sensed something calling from far away.');
        await E.fade(1, 1);
      },
      async () => {
        E.bg('pool', { open: true, music: 'mystery' });
        E.cast({});
        E.setFade(1);
        E.fade(0, 0.8);
        E.sfx('sparkle');
        E.glowFx(E.W * 0.82, E.H * 0.6, 30, '#dfe8ff', 2);
        await T('Across Eldoria, hidden things were beginning to stir. In the Enchanted Forest, a silver leaf trembled although there was no wind.');
        await E.fade(1, 0.6);
        E.bg('secrets', { dark: 1.4 });
        await E.fade(0, 0.6);
        E.sfx('glow');
        E.set({ uncovered: 6, lit: 1 }, true);
        await T('Deep beneath the ruins of the Forgotten Kingdom, an ancient symbol glimmered briefly before fading into darkness.');
        E.set({ uncovered: 0, lit: 0 }, true);
        await E.fade(1, 0.6);
        E.bg('fortress', { music: 'dark' });
        E.cast({ sh: prop('shadow', { x: 1.2, y: 0.5, scale: 2.2, k: 1 }) });
        await E.fade(0, 0.6);
        E.sfx('whoosh');
        await E.move('sh', -0.3, 2.6, { glide: true });
        await T('Somewhere beyond the eastern mountains, a shadow moved across the face of a stone wall.');
        await E.fade(1, 0.8);
      },
      async () => {
        E.bg('watchRoom', { glow: 0.6 });
        E.cast({ hooded: { x: 0.3, face: 1 } });
        E.setFade(1);
        E.fade(0, 1);
        await T('And inside the lonely tower, the golden watch began ticking once more.');
        E.sfx('tick');
        await wait(0.9);
        E.sfx('tick');
        await wait(0.9);
        E.sfx('voice');
        E.face({ hooded: 1 });
        await T(['voice', 'Remember…', { name: 'A faint voice from the watch' }]);
        E.sfx('tick');
        E.sfx('chime');
        await E.tween(E.o(), 'glow', 1.4, 1);
        await T('The stranger listened, but the voice did not return. Instead, the watch opened by itself, revealing a tiny inscription beneath its glass.');
        await E.card('<div class="verse"><p>What has been lost in time shall not remain forgotten.</p></div>', { min: 2000, sfx: 'tick' });
        await E.move('hooded', 0.36, 0.8);
        E.face({ hooded: -1 });
        await T(
          ['hooded', 'The boy has the Ruby. Soon, he will need to find the Watch.'],
          'Outside, the wind swept across the empty land, carrying the sound of the watch’s ticking into the darkness. In Eldoria, the past was never truly gone. Sometimes, it was only waiting for the right moment to return.',
          'And somewhere, in a world Leo had barely begun to understand, time itself had started moving again.',
        );
        await E.fade(1, 1.6);
        E.bg('black', { music: 'finale' });
        E.cast({});
        await E.card('<div class="gem"></div><div class="label">Book One</div><div class="heading">The End</div><div class="rule"></div><div class="verse"><p>Based on <i>The Magic Ruby</i> by Luke Nixon</p></div>', { min: 2400, sfx: 'bell' });
      },
    ],
  });
})(window.MR = window.MR || {});
