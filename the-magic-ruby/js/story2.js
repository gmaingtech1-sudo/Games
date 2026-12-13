/* The Magic Ruby — the story, part two: Chapters Eight to Fourteen.
   Every line of dialogue comes from the book. Narration is the book's own
   words, shortened where a picture already tells it. */
(function (MR) {
  'use strict';

  const E = MR.engine;
  const U = MR.util;
  const C = MR.chapters;
  const { T, wait, both, prop } = MR.S;

  const VERSE = [
    'When the sleeping light shall wake once more,',
    'And ancient power rise from days of yore,',
    'The darkness shall return to claim the flame,',
    'And seek the ruby’s heart without shame.',
    'A guardian young shall stand before the night,',
    'With trembling hands yet courage burning bright.',
    'The fate of Eldoria shall rest upon the choice,',
    'Of one who must find strength within his voice.',
  ];
  MR.VERSE = VERSE;

  MR.journalDefs.push(
    { cat: 'text', key: 'guardian', name: 'What the Ruby asks', text: 'The ruby will not make you invincible, and it will not solve every problem you encounter. Its power requires concentration, patience and a clear purpose. If you allow fear, anger or confusion to control you, its energy may become unstable.' },
    { cat: 'text', key: 'prophecy', name: 'The Prophecy of the Ruby', text: VERSE.join('\n') },
    { cat: 'text', key: 'choice', name: 'Professor Alaric on choices', text: 'A prophecy may describe what could happen, but it does not remove the freedom to choose. You are not a puppet whose every movement has already been decided.' },
    { cat: 'text', key: 'river', name: 'The first lesson', text: 'Think of it as a powerful river. You cannot stop the water by shouting at it, but you can learn to guide its flow.\n\nIt is not the size of the light that matters, but the understanding behind it.' },
  );

  // The dark practice stone with its tiny silver mark.
  MR.S.PROPS.stone = function (g) {
    U.ellipse(g, 0, -7, 10, 7.5);
    MR.art.fillStroke(g, '#3a3640', 1.2);
    MR.art.drawSymbol(g, 'ruby', 0, -7, 3, '#d8dde6', 0.8);
  };

  // Where the Ruby sits in Leo's hand, as fractions of the screen.
  function rubyAt(id) {
    const p = E.pos(id || 'leo').ruby;
    return [p[0] / E.W, p[1] / E.H];
  }
  MR.S.rubyAt = rubyAt;

  /* ---------- Chapter Eight ---------- */

  C.push({
    id: 'ch8', label: 'Chapter Eight', title: 'The Wizard’s Tower',
    scenes: [
      async () => {
        E.bg('towerExt');
        E.cast({ alaric: { x: 0.34, face: 1, pose: 'staff' }, leo: { x: 0.2, face: 1 }, oliver: { x: 0.08, face: 1 }, pip: { perch: 'oliver' } });
        await T(
          'The tower stood beyond a gentle rise, surrounded by tall trees. Its enormous stone walls seemed to grow taller with every step. Strange symbols were carved around its windows, and a faint golden light shimmered near the pointed roof.',
          ['leo', 'Is that where you live?'],
          ['alaric', 'For many years. It is also where I keep most of my books, instruments and other things that would probably give your teachers a headache.'],
          ['oliver', 'It looks rather lonely. Don’t you ever get tired of living in a place like this?'],
          ['alaric', 'Not when there is always something interesting to discover. Besides, books make excellent company, especially when people become too troublesome.'],
          ['pip', 'He means me. The old man has been complaining about my visits for years.'],
          ['alaric', 'Your visits usually involve broken instruments, missing food and muddy footprints.'],
          ['pip', 'That is a very unfair description. I only broke one instrument, and it was already looking rather fragile.'],
          async () => E.mood({ oliver: 'happy' }),
          ['oliver', 'I think I am beginning to understand why you two get along so well.'],
        );
        await E.move('alaric', 0.5, 0.8);
        E.pose('alaric', 'reach');
        E.sfx('chime');
        E.glowFx(E.W / 2, E.H * 0.64, 50, '#e8f2ff', 1.4);
        await wait(0.9);
        E.sfx('tick');
        await wait(0.3);
        E.sfx('creak');
        E.pose('alaric', 'staff');
        await T('Alaric placed his palm against a small circular symbol in the door’s centre, and the silver markings began to glow. A soft click came from somewhere inside, and the door swung open by itself.');
        E.tween(E.actor('alaric'), 'alpha', 0, 0.8);
        await both(E.move('leo', 0.46, 1.2), E.move('oliver', 0.4, 1.4));
        await E.fade(1, 0.6);
      },
      async () => {
        E.bg('towerHall');
        E.cast({ alaric: { x: 0.66, face: -1, pose: 'staff' }, leo: { x: 0.46, face: 1, mood: 'surprised' }, oliver: { x: 0.34, face: 1 }, pip: { perch: 'oliver' } });
        await T(
          'Leo stepped across the threshold and stopped in amazement. A magnificent staircase curled upwards along the walls, floating lamps drifted near the ceiling, and a large circular window overlooked the valley.',
          ['alaric', 'Welcome to my home.'],
          async () => E.face({ oliver: -1 }),
          ['oliver', 'This place is enormous! How can it possibly fit inside that tower?'],
          ['alaric', 'Appearances can be misleading. The tower has been extended through a little magic over the years. It is considerably larger on the inside.'],
          async () => E.face({ oliver: 1 }),
          ['oliver', 'Does that mean my schoolbag could become bigger too?'],
          ['alaric', 'Only if you learn how to use the magic properly.'],
          ['oliver', 'Excellent. I shall add that to my list of things to learn.'],
        );
        // Pip goes for the biscuits
        const o = E.actor('oliver');
        E.cast({ pip: { perch: null, x: o.x, y: 0.62, fly: true, face: -1 } }, true);
        E.sfx('whoosh');
        await E.move('pip', 0.2, 0.6);
        E.cast({ pip: { fly: false, y: 0.68 } }, true);
        E.sfx('tap');
        E.mood({ leo: 'calm' });
        await T(
          'Pip leapt from Oliver’s shoulder, landed on a nearby table and reached for a small bowl of round, golden biscuits.',
          async () => E.face({ alaric: -1 }),
          ['alaric', 'Those are not for you.'],
          async () => E.mood({ pip: 'surprised' }),
          ['pip', 'I was only checking whether they were still fresh.'],
          ['alaric', 'You checked yesterday.'],
          async () => E.mood({ pip: 'calm' }),
          ['pip', 'And I am checking again today. Quality control is important.'],
          async () => E.mood({ leo: 'happy' }),
          'Leo laughed as Pip reluctantly returned the biscuit to the bowl. Alaric led them towards a large wooden door at the far end of the hall.',
        );
      },
      async () => {
        E.bg('towerLibrary');
        E.cast({ leo: { x: 0.36, face: 1 }, oliver: { x: 0.22, face: 1, follow: 'leo', followOff: -0.14 }, pip: { perch: 'oliver' }, alaric: { x: 0.56, face: -1, pose: 'staff' } });
        await T('The library was breath-taking. Tall shelves stretched almost to the ceiling, connected by narrow walkways and small ladders that moved along their own tracks. Some books floated gently above the shelves, while others opened and closed by themselves.');
        const seen = {};
        await E.explore({
          walker: 'leo', prompt: 'Look around the library',
          until: () => seen.snore && seen.titles,
          spots: [
            {
              id: 'snore', x: 0.84, y: 0.6, label: 'A very large book', key: true, run: async () => {
                seen.snore = true;
                E.sfx('rumble');
                await T(
                  'A few books had strange locks on their covers, and one particularly large book appeared to be snoring.',
                  ['oliver', 'Is that book asleep?'],
                  ['alaric', 'Some books prefer to be left alone. That one becomes rather unpleasant when disturbed.'],
                  ['oliver', 'I have no intention of waking it. I have enough trouble getting out of bed myself.'],
                );
              },
            },
            { id: 'float', x: 0.5, y: 0.34, label: 'Floating books', walk: false, run: () => T('The floating books drifted past one another, their pages turning as though invisible readers were reading them.') },
            {
              id: 'titles', x: 0.14, y: 0.3, label: 'Strange titles', run: async () => {
                seen.titles = true;
                await T('Some titles were written in languages Leo could not recognise. One cover showed a silver mountain, another a creature with six wings, and one seemed to change colour whenever he looked at it.');
              },
            },
          ],
        });
        await T(
          ['leo', 'Have you read all these books?'],
          ['alaric', 'Not all of them. Some contain knowledge that has been lost for generations, while others are written in languages that even I struggle to understand. A good wizard never stops learning.'],
        );
      },
      async () => {
        E.bg('instruments', { patch: 0 });
        E.cast({ leo: { x: 0.22, face: 1 }, oliver: { x: 0.08, face: 1, follow: 'leo', followOff: -0.14 }, pip: { perch: 'oliver' }, alaric: { x: 0.74, face: -1, pose: 'staff' } });
        await T('The next chamber was filled with strange instruments: glass spheres of swirling mist, brass devices with moving needles, and small metal boxes that played faint musical notes whenever Alaric passed them.');
        await E.explore({
          walker: 'leo', prompt: 'Look at the instruments',
          spots: [
            { id: 'spheres', x: 0.17, y: 0.44, label: 'Glass spheres', run: () => T('Inside each sphere, mist swirled in colours that never quite stayed the same.') },
            { id: 'scope', x: 0.86, y: 0.36, label: 'A telescope', run: () => T('One instrument resembled a telescope, except its glass lens showed a moving image of the stars.') },
            {
              id: 'detector', x: 0.5, y: 0.58, label: 'A circle of crystals', key: true, exit: true, run: async () => {
                await T(
                  ['leo', 'What does this one do?'],
                  ['alaric', 'It detects changes in magical energy. It can help identify unusual disturbances, even when they are too distant for ordinary senses to notice.'],
                  ['leo', 'Can it tell us what is happening near the borders?'],
                  ['alaric', 'It may help us understand the nature of the disturbances, but it cannot answer every question.'],
                );
                E.pose('alaric', 'reach');
                E.sfx('chime');
                await E.tween(E.o(), 'patch', 0.35, 1.2);
                for (let i = 0; i < 3; i++) { E.set({ patch: 0.05 }, true); await wait(0.12); E.set({ patch: 0.35 }, true); await wait(0.18); }
                E.set({ patch: 0 }, true);
                E.pose('alaric', 'staff');
                E.mood({ pip: 'worried' });
                await T(
                  'A faint blue light travelled around the instrument. Several points appeared on its surface, but one section near the eastern edge flickered before disappearing.',
                  ['pip', 'That is where the creatures have been disappearing.'],
                  ['alaric', 'The readings are weaker than I expected. Something is interfering with the energy around that region.'],
                  ['oliver', 'Something dangerous?'],
                  ['alaric', 'Possibly. But we must not jump to conclusions. Fear can make even the smallest shadow look like a monster.'],
                );
              },
            },
          ],
        });
      },
      async () => {
        E.bg('gallery');
        E.cast({ leo: { x: 0.36, face: 1 }, oliver: { x: 0.2, face: 1, follow: 'leo', followOff: -0.14 }, pip: { perch: 'oliver' }, alaric: { x: 0.72, face: -1, pose: 'staff' } });
        await T('This chamber was different from the others. Its walls were covered with enormous paintings, each showing a scene from Eldoria’s past.');
        const seen = {};
        await E.explore({
          walker: 'leo', prompt: 'Look at the paintings',
          spots: [
            {
              id: 'p0', x: 0.25, y: 0.17, label: 'A kingdom', walk: false, run: async () => {
                seen.p0 = true;
                E.set({ hi: 0 }, true);
                await T(
                  'It showed a vast kingdom with tall towers, shining bridges and beautiful gardens. People and strange creatures filled its streets, and the entire place seemed peaceful.',
                  ['leo', 'Is this Eldoria?'],
                  ['alaric', 'Part of it. The painting shows the kingdom as it appeared many centuries ago, before the great war changed everything.'],
                );
              },
            },
            {
              id: 'p1', x: 0.75, y: 0.17, label: 'A storm', walk: false, run: async () => {
                seen.p1 = true;
                E.set({ hi: 1 }, true);
                await T(
                  'This one was much darker. A terrible storm covered the sky, and strange shadows stretched across the land. Figures carrying glowing objects stood before a great wall of light, while a dark army gathered beyond it.',
                  ['leo', 'Was there really a war like this?'],
                  ['alaric', 'Yes. It was one of the most dangerous conflicts in the history of Eldoria. The forces of darkness threatened to overwhelm the magical world, and many kingdoms were brought to the edge of destruction.'],
                  ['oliver', 'Who were they fighting?'],
                  ['alaric', 'That is a long story. One that deserves more time than we have this evening.'],
                  'Near the centre of the painting, a figure held a bright red object above their head, and a circle of light spread across the battlefield.',
                  ['leo', 'Is that the ruby?'],
                  ['alaric', 'Yes, Leo. That is the Magic Ruby.'],
                );
              },
            },
            {
              id: 'p2', x: 0.5, y: 0.46, label: 'The guardians', key: true, exit: true, walk: false, when: () => seen.p0 && seen.p1, run: async () => {
                E.set({ hi: 2 }, true);
                E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.5 });
                E.sfx('glow');
                await T(
                  ['leo', 'Was it really used in that war?'],
                  ['alaric', 'It was created during that conflict. The greatest magical craftsmen and guardians of that age joined their knowledge to create an artefact capable of protecting Eldoria against the darkness.'],
                  ['alaric', 'The ruby was not made simply to produce light. It was created to defend, preserve and protect.'],
                  ['oliver', 'So, this little thing helped save an entire world?'],
                  ['alaric', 'Do not mistake its size for its strength. Some of the greatest powers in existence are hidden in the smallest things.'],
                  ['leo', 'What happened to it after the war?'],
                  'The final painting showed robed guardians gathered around a stone chamber. The ruby rested in the centre on a pedestal surrounded by glowing symbols.',
                  ['alaric', 'After the war, the ruby disappeared. Some believed it had been destroyed, while others thought it had been hidden somewhere beyond the reach of those who wanted to misuse its power.'],
                  ['oliver', 'How long was it missing?'],
                  ['alaric', 'For centuries. As time passed, the story became little more than an old legend.'],
                  ['leo', 'But it was hidden in Blackwood Manor all this time.'],
                  ['alaric', 'Apparently. Though how it came to be there is something we have yet to understand.'],
                );
              },
            },
          ],
        });
        E.set({ hi: null }, true);
        await E.move('alaric', 0.56, 0.8, { pose: 'staff' });
        await T(
          ['alaric', 'There is another important matter you must understand. The ruby did not simply fall into your hands by accident. It responded to you because it has chosen you.'],
          async () => E.mood({ leo: 'surprised' }),
          ['leo', 'Chosen me? Why?'],
          ['alaric', 'That is a question I cannot answer completely. The ruby has its own way of recognising those who can become its guardians.'],
          async () => E.mood({ oliver: 'happy' }),
          ['oliver', 'Well, there you have it, Leo. You have been promoted from ordinary schoolboy to guardian of a magical gemstone. I hope the salary is good.'],
          async () => E.mood({ leo: 'worried', oliver: 'calm' }),
          ['leo', 'Does that mean I am supposed to protect Eldoria?'],
          ['alaric', 'It means you have been given a responsibility. But being chosen does not mean you are ready to control the ruby’s power.'],
          ['leo', 'What if I cannot control it?'],
          ['alaric', 'Then you must learn. The ruby will not make you invincible, and it will not solve every problem you encounter. Its power requires concentration, patience and a clear purpose.'],
          ['alaric', 'If you allow fear, anger or confusion to control you, its energy may become unstable.'],
          async () => E.journal('guardian', 'What the Ruby asks'),
          ['pip', 'He is right. I have seen people make terrible mistakes because they believed having magic meant they could do anything they pleased.'],
          ['oliver', 'So, Leo has been chosen, but he still has to learn how to use it properly?'],
          ['alaric', 'Exactly. No one becomes a great guardian simply because an ancient artefact recognises them. The real test lies in the choices they make and the responsibility they are willing to accept.'],
          'He was only twelve, and until recently, his biggest concern had been getting through school without forgetting his homework.',
          ['leo', 'How am I supposed to protect a whole world when I cannot even control a little light?'],
          ['alaric', 'You are not expected to master everything today. Every journey begins with a single step, Leo. What matters now is that you are willing to learn.'],
        );
        E.sfx('bell');
        await wait(0.5);
        E.sfx('rumble');
        E.shake(4, 1.2);
        E.vibrate(100);
        E.mood({ pip: 'surprised' });
        await T(['pip', 'That is not normal.'], ['alaric', 'Stay here.']);
        await E.move('alaric', 1.2, 1);
        await both(E.move('leo', 1.2, 1.3), E.move('oliver', 1.15, 1.5));
      },
      async () => {
        E.bg('instruments', { patch: 0.3 });
        E.cast({ alaric: { x: 0.68, face: -1, pose: 'staff', mood: 'angry' }, leo: { x: 0.3, face: 1 }, oliver: { x: 0.16, face: 1 }, pip: { perch: 'oliver', mood: 'worried' } });
        E.music('danger');
        E.sfx('dark');
        E.tween(E.o(), 'patch', 1, 3);
        await T(
          'The circular detector was glowing again. A dark patch was spreading across the eastern region, larger than before.',
          ['alaric', 'The disturbance is growing.'],
          ['leo', 'Does that mean the missing creatures are in danger?'],
          ['alaric', 'It means something is affecting the balance of magic beyond the borders. And whatever it is, it may be moving closer.'],
          ['pip', 'I told you the shadows were getting closer.'],
          'For the first time since entering Eldoria, the tower no longer felt like a place filled only with fascinating discoveries. It was a refuge. And somewhere beyond the eastern mountains, the darkness was stirring again.',
        );
      },
    ],
  });

  /* ---------- Chapter Nine ---------- */

  C.push({
    id: 'ch9', label: 'Chapter Nine', title: 'The Prophecy of the Ruby',
    scenes: [
      async () => {
        E.bg('instruments', { patch: 1 });
        E.cast({ alaric: { x: 0.68, face: -1, pose: 'staff' }, leo: { x: 0.3, face: 1 }, oliver: { x: 0.16, face: 1 }, pip: { perch: 'oliver', mood: 'worried' } });
        E.tween(E.o(), 'patch', 0, 4);
        await T(
          'The dark patch slowly faded, but the uneasy silence it left behind seemed to settle over the entire tower.',
          ['oliver', 'Does this happen often? Because if it does, I think your tower needs a better security system.'],
          ['alaric', 'Unfortunately, the disturbances have become more frequent. But that is not what concerns me most at this moment.'],
          ['leo', 'Then what does?'],
          ['alaric', 'There is something I should have told you earlier. Now that the ruby has awakened, I believe the time has come for you to understand why its return matters so much.'],
          ['oliver', 'I hope this is the part where everything starts making sense.'],
          ['pip', 'Sometimes the more you learn, the more confused you become.'],
          ['oliver', 'Thank you for that encouraging thought.'],
        );
      },
      async () => {
        E.bg('prophecy');
        E.setFade(1);
        E.fade(0, 1);
        E.cast({ alaric: { x: 0.74, face: -1, pose: 'staff' }, leo: { x: 0.26, face: 1 }, oliver: { x: 0.12, face: 1 }, pip: { perch: 'oliver' } });
        await T(
          'At the top of a narrow staircase stood a dark wooden door with no handle, only a strange marking carved into its centre. Leo recognised it at once: the symbol from Blackwood Manor. A golden line travelled around its edges, and the door opened.',
          'Inside was a small circular room. At its centre, a glass case rested on a carved pedestal. Inside lay an old parchment, rolled tightly and secured with a silver band.',
          async () => { E.pose('leo', null, { rubyGlow: 0.4 }); E.sfx('glow'); },
          ['leo', 'What is that?'],
          ['alaric', 'An ancient record. It contains a prophecy connected to the Magic Ruby. For generations, it has been kept safe because its words are considered important to the history of Eldoria.'],
          ['oliver', 'A prophecy? You mean something that predicts the future?'],
          ['alaric', 'Not exactly. A prophecy is a message about events that may unfold. Sometimes it offers a warning, sometimes a promise, and sometimes it presents a mystery that only time can explain.'],
          async () => {
            const o = E.actor('oliver');
            E.cast({ pip: { perch: null, x: o.x, y: 0.62, fly: true, face: 1 } }, true);
            await E.move('pip', 0.4, 0.5);
            E.cast({ pip: { fly: false, y: 0.585 } }, true);
          },
          ['pip', 'And sometimes people spend so much time arguing about what it means that they forget to pay attention to what is happening right in front of them.'],
          ['alaric', 'That is not entirely wrong.'],
        );
        await E.move('alaric', 0.6, 0.6, { face: -1, pose: 'reach' });
        E.sfx('page');
        await E.play('reveal', {
          title: 'An ancient record', lines: VERSE, symbols: true, size: 13, need: 0.66,
          prompt: 'The old parchment: brush the dust from its words',
        });
        E.journal('prophecy', 'The Prophecy of the Ruby');
        E.pose('alaric', 'hold');
        await T(['alaric', 'The language is very old. Some of its expressions have meanings that are difficult to translate into ordinary words.']);
        await E.card(`<div class="label">The Prophecy of the Ruby</div><div class="rule"></div><div class="verse">${VERSE.map((l) => `<p>${l}</p>`).join('')}</div>`, { min: 2400 });
        E.pose('alaric', 'staff');
        await T(
          'The room seemed to grow quieter, and even the floating lamp above them appeared to burn more softly.',
          ['oliver', 'Well, that sounds cheerful. I especially like the part about darkness returning to claim something.'],
          ['alaric', 'Prophecies are not written to make people comfortable. They are often warnings about things that may happen if certain events unfold.'],
          ['leo', 'The sleeping light must be the ruby, right?'],
          ['alaric', 'Yes. The ruby was hidden for centuries, and its awakening has sent a signal through the magical world.'],
          ['oliver', 'And the darkness? Is that what has been happening near the eastern borders?'],
          ['alaric', 'It may be connected. The prophecy warns that darkness will rise to claim the ruby’s power, but it does not tell us exactly when, where or how this will happen.'],
          ['leo', 'Who is the young guardian?'],
          ['alaric', 'The prophecy speaks of a young guardian whose courage will help determine the future of Eldoria. Someone who will stand against the darkness when the time comes.'],
          async () => { E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.7 }); E.sfx('glow'); },
          ['oliver', 'Wait a minute. The ruby has chosen Leo, and the prophecy talks about a young guardian. Surely you are not suggesting that…'],
          ['alaric', 'I am suggesting nothing that I cannot support. But the connection is difficult to ignore.'],
          async () => { E.mood({ leo: 'scared' }); await E.move('leo', 0.2, 0.4, { noFace: true }); },
          ['leo', 'You think the prophecy is talking about me?'],
          ['alaric', 'I think it is possible.'],
          async () => { E.mood({ leo: 'angry' }); E.pose('leo', 'hold', { rubyGlow: 1.3 }); E.sfx('charge'); E.shake(3, 0.6); E.fear = 0.6; },
          ['leo', 'But I am not a guardian! I am just a boy from Ashbourne. I go to school, I play with Oliver, and until recently, I did not even know Eldoria existed. Why would an ancient magical gemstone choose me?'],
          async () => { E.pose('leo', 'hold', { rubyGlow: 1.7 }); E.sfx('rumble'); E.shake(5, 0.8); E.fear = 0.8; await E.move('oliver', 0.12, 0.4); },
          ['oliver', 'Easy, Leo. Take a breath. Nobody said you have to save the whole world before breakfast.'],
          ['leo', 'I am serious, Oliver!'],
          ['oliver', 'So am I. Besides, I am not planning to let you face anything alone.'],
        );
        await E.play('breathe', {
          breaths: 3, coach: 'oliver', lines: ['That’s it.', 'One more. Slowly.'],
          prompt: 'Take a breath. Hold to breathe in; let go to breathe out.',
        });
        E.pose('leo', 'hold', { rubyGlow: 0.4 });
        E.mood({ leo: 'worried' });
        E.fear = 0;
        await T(
          ['alaric', 'Listen carefully. Being chosen does not mean you must have all the answers, and it certainly does not mean you are expected to become a great guardian overnight.'],
          ['leo', 'But why me? There must be hundreds of people in Eldoria who understand magic better than I do. Why would the ruby choose someone who cannot even make it do what he wants?'],
          ['alaric', 'That is one of the questions we must discover the answer to.'],
          ['leo', 'That is not much of an answer.'],
          ['alaric', 'No. But it is an honest one.'],
          ['alaric', 'Notice something important here. The prophecy does not say that the guardian will succeed because of great strength, powerful magic or special knowledge. It speaks of courage and choice.'],
          ['oliver', 'What is the difference?'],
          ['alaric', 'Strength may help someone face a challenge, but courage determines whether they are willing to face it at all.'],
          ['alaric', 'A prophecy may describe what could happen, but it does not remove the freedom to choose. You are not a puppet whose every movement has already been decided.'],
          async () => E.journal('choice', 'Professor Alaric on choices'),
          ['leo', 'So, even if the prophecy is about me, I can still decide what I want to do?'],
          ['alaric', 'Your choices will always matter. There will be moments when fear tries to turn you back. But what you choose to do in those moments will reveal far more about you than the fact that the ruby has chosen you.'],
          ['pip', 'I have known creatures with enormous magical power who were frightened of their own shadows. Power alone does not make anyone special.'],
          ['oliver', 'I suppose that means I could still become a great hero without knowing a single spell.'],
          ['pip', 'You could become a great deal of trouble without knowing a single spell.'],
          ['oliver', 'See? I am already making progress.'],
          async () => E.mood({ leo: 'calm' }),
          ['leo', 'Does it say anything else about the guardian? Where the person will come from, or what they are supposed to do?'],
          ['alaric', 'Some parts have faded with age, and others may have been written in a form of ancient language that has not been fully understood. I would rather admit what I do not know than give you answers that may lead you in the wrong direction.'],
          ['oliver', 'It seems every important thing in this world comes with a puzzle attached.'],
          ['alaric', 'Not every puzzle is meant to be solved at once. Patience is often the key that opens doors that strength cannot.'],
          'As Alaric rolled the parchment, Leo noticed a small mark near its lower edge: the shape of the ruby, and beside it five other symbols arranged in a pattern.',
          ['leo', 'What are those markings?'],
          ['alaric', 'They are part of an older inscription. They appear in several records connected to the ancient artefacts. We do not yet understand the full meaning of every symbol.'],
          async () => E.mood({ pip: 'worried' }),
          'Pip stared at the symbols for a little longer than the others. His ears twitched, and he looked strangely unsettled.',
          ['leo', 'Have you seen them before?'],
          ['pip', 'Perhaps. They look familiar, but I cannot remember where I saw them.'],
          ['oliver', 'You seem to have a habit of forgetting important things.'],
          async () => E.mood({ pip: 'calm' }),
          ['pip', 'Not everything. I remember where the biscuits are kept.'],
          ['alaric', 'These symbols may become important later, but for now, we must concentrate on what we understand. The ruby has awakened, the disturbances are growing, and there is a warning we cannot afford to ignore.'],
          async () => { E.sfx('rumble'); E.shake(4, 1); E.pose('leo', 'hold', { rubyGlow: 0.8 }); await wait(0.6); },
          ['oliver', 'Is that another disturbance?'],
          ['alaric', 'Perhaps. Or perhaps it is a reminder that time is not waiting for us to understand everything.'],
          async () => E.pose('leo', 'stand', { ruby: false }),
          'For now, he was only a boy with a strange gemstone and more questions than answers. But somewhere beyond the mountains, the darkness was gathering strength, and the ancient prophecy had begun to stir.',
        );
      },
    ],
  });

  /* ---------- Chapter Ten ---------- */

  C.push({
    id: 'ch10', label: 'Chapter Ten', title: 'The First Lesson',
    scenes: [
      async () => {
        E.bg('towerHall');
        E.cast({ leo: { x: 0.56, face: -1, mood: 'worried' }, oliver: { x: 0.24, face: 1, pose: 'hold' }, pip: { perch: 'oliver' } });
        await T(
          'Morning arrived slowly over Eldoria, spreading golden light across the valley and the distant Crystal Mountains. The prophecy had followed Leo into his dreams.',
          ['oliver', 'Are you planning to stare at that window all morning? Because if you are, I would like to know whether the view comes with free breakfast.'],
          async () => E.face({ leo: -1 }),
          ['leo', 'I was thinking.'],
          ['oliver', 'That is becoming a dangerous habit. At this rate, your head might explode before we even learn how to use the ruby.'],
          ['pip', 'I would advise against that. Cleaning up a human head is not something I have experience with.'],
          async () => E.mood({ leo: 'happy' }),
          ['leo', 'Very funny.'],
        );
        await E.move('leo', 0.46, 0.4, { noFace: true });
        E.face({ leo: 1 });
        E.cast({ alaric: { x: 1.1, face: -1, pose: 'box' } }, true);
        await E.move('alaric', 0.72, 1.2, { pose: 'box' });
        E.mood({ leo: 'calm' });
        await T(
          ['alaric', 'I hope you are ready for today’s lesson.'],
          ['leo', 'Are you going to teach me how to use the ruby?'],
          ['alaric', 'That is precisely what I intend to do. But learning magic is not like learning to ride a bicycle. You cannot simply climb on, hope for the best and expect to stay upright.'],
          async () => E.pose('oliver', 'raise'),
          ['oliver', 'I would like to point out that I have fallen off a bicycle before, and I am still perfectly intelligent.'],
          async () => E.pose('oliver', 'hold'),
          ['alaric', 'An interesting argument. Though I am not entirely convinced.'],
          async () => { E.mood({ pip: 'happy' }); E.sfx('blip', 900); },
        );
      },
      async () => {
        E.bg('yard');
        E.cast({
          stone: prop('stone', { x: 0.84, y: 0.8 }),
          leo: { x: 0.36, face: 1, y: 0.8 },
          alaric: { x: 0.18, face: 1, pose: 'staff' },
          oliver: { x: 0.06, face: 1 },
          pip: { x: 0.2, y: 0.665, face: 1 },
        });
        await T(
          'Behind the tower lay a courtyard surrounded by high stone walls covered in climbing plants. A circular platform stood at its centre, with carved markings around its edges.',
          ['alaric', 'This is where I practise certain forms of magic. The walls are protected by ancient enchantments, so they can withstand accidental bursts of energy.'],
          ['oliver', 'Accidental bursts? That sounds rather worrying.'],
          ['pip', 'It is meant to be reassuring. At least, I think it is.'],
          ['alaric', 'Today, we will begin with something simple. A small beam of light. You will use the ruby to produce a controlled stream of energy, directing it towards this stone.'],
          ['leo', 'What happens if I miss?'],
          ['alaric', 'Nothing serious. The stone will absorb the energy, provided you do not produce more than it can contain.'],
          ['oliver', 'And what happens if he produces too much?'],
          ['alaric', 'Then we may have a rather interesting morning.'],
          async () => { E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.4 }); E.sfx('glow'); },
          ['alaric', 'Hold it in your right hand. Do not squeeze it, and do not try to force anything to happen.'],
          async () => E.pose('leo', null, { eyesClosed: true }),
          ['alaric', 'Now close your eyes. Take a slow breath and concentrate on the ruby. For this moment, there is only the ruby and the light within it.'],
          ['alaric', 'Now imagine a small point of light forming inside the ruby. Do not command it to burst open. Allow it to gather, gently and steadily.'],
          async () => { await wait(1.2); E.sfx('fizzle'); },
          'Nothing happened.',
          async () => E.pose('leo', null, { eyesClosed: false }),
          ['leo', 'I don’t think it is working.'],
          ['alaric', 'Patience. Try again.'],
          ['oliver', 'Perhaps it is broken.'],
          async () => E.mood({ pip: 'angry' }),
          ['pip', 'It is an ancient magical artefact, not a toy you bought from a market stall.'],
          ['oliver', 'I was only making a suggestion.'],
          ['pip', 'Then make a better one.'],
        );
        // Too much: a firework into the wall
        E.mood({ pip: 'calm' });
        E.pose('leo', 'hold', { rubyGlow: 1.6 });
        E.sfx('charge');
        await wait(0.7);
        const r0 = E.pos('leo').ruby;
        E.sfx('burst');
        E.beamFx(r0[0], r0[1], E.W * 0.6, E.H * 0.18, '#ff4a3a', 0.5, 10);
        E.burst(E.W * 0.6, E.H * 0.18, '#ffb0a0', 40, 200, 1);
        E.flash('#ff6a5a', 0.5);
        E.shake(6, 0.4);
        E.mood({ oliver: 'scared' });
        E.pose('oliver', 'scared');
        await T(
          'This time, the ruby suddenly flashed, releasing a burst of red energy that shot upwards like a small firework and sent a shower of glowing sparks across the stones.',
          ['oliver', 'Whoa! I think you have just invented a new way to wake people up!'],
          async () => { E.pose('oliver', 'stand'); E.mood({ oliver: 'calm' }); E.pose('alaric', 'raise'); E.sfx('fizzle'); E.pose('leo', 'hold', { rubyGlow: 0.4 }); },
          ['alaric', 'That was far too much energy, Leo. You were trying to force the ruby to obey you instead of guiding its power.'],
          async () => E.pose('alaric', 'staff'),
          ['leo', 'But I was concentrating.'],
          ['alaric', 'Concentration is not the same as forcing something. You must learn to direct the energy without allowing your emotions to control it.'],
          ['leo', 'I don’t understand. One moment nothing happens, and the next moment it nearly sets the wall on fire.'],
          ['alaric', 'The ruby responds to you, but you have not yet learned how to respond to it. Think of it as a powerful river. You cannot stop the water by shouting at it, but you can learn to guide its flow.'],
          ['oliver', 'So, he needs to stop fighting the ruby and start working with it?'],
          ['alaric', 'Precisely. Try once more.'],
          async () => { E.mood({ leo: 'worried' }); E.pose('leo', null, { eyesClosed: true, rubyGlow: 0.8 }); },
          'Leo pictured the little spark again, but this time he tried to hold it steady rather than make it grow. A faint red glow appeared around his hand.',
          ['alaric', 'That’s it. Keep it steady. Do not rush.'],
        );
        // Startled: the energy slips out of his hands
        E.sfx('bell');
        await wait(0.25);
        E.pose('leo', 'scared', { eyesClosed: false, rubyGlow: 1.8 });
        E.mood({ leo: 'scared', oliver: 'scared', pip: 'scared' });
        E.sfx('burst');
        E.flash('#ff5a4a', 0.8);
        E.shake(10, 0.6);
        E.vibrate(120);
        E.fear = 0.95;
        E.move('leo', 0.3, 0.3, { noFace: true });
        const pip = E.actor('pip');
        pip.fly = true;
        E.move('oliver', -0.02, 0.4, { noFace: true });
        E.setTint('#3a0808', 0.25);
        await T(
          'A sudden noise from somewhere above the tower startled him. His concentration broke, and the ruby released another burst of light. A nearby stone bench slid several inches across the ground. Oliver ducked, and Pip sprang into the air with a startled squeak.',
          ['alaric', 'Leo!'],
          'The red light grew brighter, spreading along his arm like glowing threads.',
          ['leo', 'I can’t stop it!'],
          ['alaric', 'Do not panic. Fear will only make the energy more unstable. Look at me, Leo. Breathe slowly.'],
          ['leo', 'But it’s getting stronger!'],
          ['alaric', 'I know. You must calm yourself. The ruby is responding to your fear, and you are feeding the very thing you are trying to control.'],
        );
        await E.play('breathe', {
          breaths: 3, coach: 'alaric', lines: ['Good. Guide it; do not fight it.', 'Once more. Slowly.'],
          prompt: 'Look at Alaric. Hold to breathe in; let go to breathe out.',
        });
        E.setTint(null);
        E.fear = 0;
        pip.fly = false;
        E.pose('leo', 'hold', { rubyGlow: 0.35 });
        E.mood({ leo: 'worried', oliver: 'calm', pip: 'calm' });
        await E.move('oliver', 0.08, 0.4);
        await T(
          'The glowing threads began to fade. Gradually the pressure eased until the gemstone rested quietly in his palm. The courtyard fell silent.',
          ['oliver', 'Well, that was exciting. I think I left my stomach somewhere near the staircase.'],
          ['pip', 'You nearly turned this place upside down!'],
          ['leo', 'I’m sorry. I didn’t mean to frighten everyone.'],
          ['alaric', 'There is no need to apologise for making a mistake while learning. But you must understand the danger of allowing your emotions to take control.'],
          ['leo', 'Maybe the ruby chose the wrong person.'],
          ['alaric', 'Do not mistake a difficult lesson for failure. You have barely begun your training, and yet you expect yourself to perform like a master. That is not how growth works.'],
          ['leo', 'So, what do I do now?'],
          ['alaric', 'You begin again. And this time, you remember that magic is not a competition. There is no prize for finishing first.'],
          ['oliver', 'That is good news. I was beginning to think I would have to start practising too.'],
          ['alaric', 'You may join us if you wish.'],
          async () => { await E.move('oliver', 0.02, 0.4, { noFace: true }); },
          ['oliver', 'I think I will remain a loyal supporter from a safe distance.'],
          async () => { E.mood({ leo: 'happy' }); await wait(0.4); await E.fade(1, 0.8); E.move('leo', 0.36, 0.1); E.mood({ leo: 'calm' }); await E.fade(0, 0.8); },
          'After a short break, they returned to the lesson. This time, Leo did not rush. He pictured a tiny spark, no larger than the flame of a candle, and imagined guiding it towards the stone.',
        );
        E.actor('stone').hidden = true;
        await E.play('beam', {
          targets: [{ x: 0.84, y: 0.8 - (7 * E.kidH) / 100 / E.H, r: 0.06, kind: 'stone' }], fear: 0.3, minFear: 0, coach: 'alaric',
          barks: { fizzle: 'Not quite there yet. But that was better.', burst: 'Too much. Guide it. Don’t force it.', wide: 'The stone, Leo. Guide it forward.' },
          prompt: 'Hold on the stone to gather the light. Let go while the ring is in the gold.',
          hint: 'Hold your finger on the stone. Let go while the ring is in the gold band. If the Calm meter is low, wait a moment before you try.',
        });
        E.actor('stone').hidden = false;
        E.glowFx(E.W * 0.84, E.H * 0.78, 40, '#ff6a5a', 1);
        E.mood({ leo: 'surprised', oliver: 'happy', pip: 'happy' });
        E.journal('river', 'The first lesson');
        await T(
          'A narrow beam of red light emerged from his hand, travelled across the courtyard and struck the dark stone with a soft flash. For a moment, nobody spoke.',
          async () => E.mood({ leo: 'happy' }),
          ['leo', 'Did you see that? I actually did it!'],
          async () => { await E.move('oliver', 0.26, 0.6); },
          ['oliver', 'You did it! Not bad for someone who nearly turned the courtyard into a bonfire a few minutes ago.'],
          async () => { pip.fly = true; await E.move('pip', 0.4, 0.5); },
          ['pip', 'A small achievement, perhaps, but an achievement all the same!'],
          async () => E.mood({ alaric: 'happy' }),
          ['alaric', 'Remember this moment, Leo. It is not the size of the light that matters, but the understanding behind it. Today, you have taken your first step towards controlling the ruby.'],
        );
      },
      async () => {
        E.bg('fortress');
        E.cast({ stranger: { x: 0.56, face: -1, pose: 'think' } });
        E.setFade(1);
        E.fade(0, 1.2);
        E.journal('stranger', 'The stranger');
        await T(
          'Far away, beyond the eastern borders of Eldoria, a tall, slender figure stood inside a dark chamber. His pale face was lit by the faint glow of a black instrument on a stone table. He wore the same dark coat he had worn in Ashbourne.',
          'The markings on the glass shifted, forming a small image of a red gemstone surrounded by waves of light.',
          ['stranger', 'So, it is true. The ruby has been found.'],
          async () => { E.sfx('voice'); E.shake(2, 0.6); await wait(0.6); },
          'A faint voice seemed to answer from the darkness beyond the chamber.',
          ['stranger', 'Yes. The artefact has awakened, and it has bonded with a new guardian. A boy, it appears.'],
          ['stranger', 'The boy is inexperienced. He has little understanding of the power he carries. It should not be difficult to find him.'],
          async () => { E.sfx('voice'); E.shake(3, 0.8); E.pose('stranger', 'stand'); await wait(0.8); },
          ['stranger', 'Of course. I will not destroy the ruby. I understand what is required. The guardian must be captured, and the artefact brought to you.'],
          async () => { E.pose('stranger', 'hold'); E.sfx('dark'); E.glowFx(E.pos('stranger').ruby[0], E.pos('stranger').ruby[1], 30, '#9a6aff', 1.5); await wait(0.8); },
          ['stranger', 'Let the search begin.'],
        );
        E.sfx('dark');
        await E.fade(1, 1.2);
        await E.card('<div class="verse"><p>Back in Alaric’s tower, Leo had only one thought: tomorrow, he would try again.</p><p>But the darkness was no longer waiting.</p></div>', { min: 1400 });
      },
    ],
  });
  /* ---------- Props for the forest ---------- */

  const P = MR.S.PROPS;
  const A = MR.art;
  P.snapFlower = function (g, t, a) {
    const k = a.open == null ? 1 : a.open;
    g.strokeStyle = '#2f6a2a'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6, -24, 0, -44); g.stroke();
    U.ellipse(g, -10, -14, 9, 4, -0.5); g.fillStyle = '#3a8a3a'; g.fill();
    for (let i = 0; i < 6; i++) {
      g.save(); g.translate(0, -46); g.rotate((i / 6 - 0.5) * (0.3 + k * 2.4) - Math.PI / 2 + Math.PI / 2);
      U.ellipse(g, 0, -10 - k * 4, 6, 12 + k * 4); A.fillStroke(g, '#e05aa0', 1);
      g.restore();
    }
    U.glow(g, 0, -48, 14, '#ffd0ef', 0.3 + k * 0.4);
  };
  P.seedLog = function (g, t) {
    U.ellipse(g, 0, -8, 30, 8); A.fillStroke(g, '#5a4028', 1.2);
    U.ellipse(g, 28, -8, 6, 8); A.fillStroke(g, '#7a5a38', 1);
    for (let i = 0; i < 6; i++) U.glow(g, -22 + i * 9, -18 + Math.sin(t * 3 + i) * 2, 5, '#c8ff9a', 0.8);
  };
  P.woodArch = function (g) {
    g.strokeStyle = '#5a3a20'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-34, 0); g.lineTo(-34, -70); g.quadraticCurveTo(0, -96, 34, -70); g.lineTo(34, 0); g.stroke();
    A.drawSymbol(g, 'return', -14, -78, 6, '#e8d6a8', 1.2);
    A.drawSymbol(g, 'hidden', 14, -78, 6, '#e8d6a8', 1.2);
  };
  P.shadow = function (g, t, a) {
    for (let i = 0; i < 5; i++) U.glow(g, (i - 2) * 10, -30 + Math.sin(t * 4 + i) * 4, 26, '#05000a', 0.7 * (a.k == null ? 1 : a.k));
  };
  P.spark = function (g, t) { U.glow(g, 0, -4, 10, '#ff4a3a', 0.7 + 0.3 * Math.sin(t * 6)); };

  /* ---------- Chapter Eleven ---------- */

  MR.journalDefs.push(
    { cat: 'who', key: 'emma', name: 'Emma Wilson', text: 'A girl about Leo’s age with dark brown hair and a leather satchel full of notebooks. She has studied the history of Eldoria and can read the old guardian symbols, and she is not easily impressed.' },
    { cat: 'who', key: 'moondeer', art: 'deer', name: 'The moon deer', text: 'One of the forest’s peaceful guardians. They protect the smaller creatures and keep the woodland paths safe. Something has changed its magic.' },
    { cat: 'who', key: 'silverleaf', art: 'silverleaf', name: 'The Silver Leaf', text: 'A small silver object shaped like a leaf, covered in fine markings. It was once kept by the guardians who protected the Magic Ruby.' },
  );

  C.push({
    id: 'ch11', label: 'Chapter Eleven', title: 'The Forbidden Forest',
    scenes: [
      async () => {
        E.bg('towerLibrary', { map: true });
        E.cast({
          alaric: { x: 0.56, face: -1, pose: 'staff' },
          leo: { x: 0.3, face: 1 },
          oliver: { x: 0.16, face: 1, pose: 'hold' },
          pip: { x: 0.86, y: 0.655, face: -1 },
        });
        await T(
          'The morning sun had barely climbed above the towers of Eldoria when Professor Alaric summoned them to the library. Oliver stumbled through the doorway with a piece of bread in his mouth.',
          ['alaric', 'Good. You are all here. We have a journey to make.'],
          ['oliver', 'I hope this journey involves breakfast at some point. I have discovered that adventures are much harder on an empty stomach.'],
          ['pip', 'Your stomach seems to have more adventures than the rest of you.'],
          async () => { E.mood({ leo: 'happy' }); E.pose('oliver', 'stand'); E.pose('alaric', 'point'); },
          'Alaric spread an ancient map across his desk. It showed a vast stretch of woodland beyond the eastern hills. At its centre was a tiny drawing of a silver object shaped like a leaf.',
          async () => { E.pose('alaric', 'staff'); E.mood({ leo: 'calm' }); },
          ['alaric', 'This is the Enchanted Forest. It is one of the oldest places in Eldoria. There are paths within it that have not been walked for centuries, and secrets buried beneath its roots.'],
          ['leo', 'What are we looking for?'],
          ['alaric', 'An ancient object known as the Silver Leaf. It was once kept by the guardians who protected the Magic Ruby. It may help us understand the gemstone’s history and reveal something about the powers still hidden within it.'],
          ['oliver', 'So, we are going into a dangerous forest to find a leaf?'],
          ['pip', 'Not an ordinary leaf. And certainly not one you should try putting in your mouth.'],
          ['oliver', 'I wasn’t planning to.'],
          ['pip', 'You were thinking about it.'],
        );
        E.cast({ emma: { x: 1.1, face: -1 } }, true);
        await T(['emma', 'If you are going to search for something hidden in the Enchanted Forest, you will need someone who can read the old markings.', { name: 'A voice from the doorway' }]);
        E.face({ leo: 1, oliver: 1 });
        await E.move('emma', 0.72, 1.1);
        E.journal('emma', 'Emma Wilson');
        await T(
          'A girl about Leo’s age stepped into the room. She had dark brown hair tied neatly behind her head and carried a leather satchel filled with notebooks.',
          ['alaric', 'Leo, Oliver, this is Emma Wilson. She has spent considerable time studying the history of Eldoria and its ancient symbols. She will accompany you.'],
          async () => E.mood({ emma: 'happy' }),
          ['emma', 'I have heard quite a lot about you two.'],
          ['oliver', 'Only the good things, I hope.'],
          ['emma', 'That depends on who told me.'],
          async () => E.mood({ emma: 'calm' }),
          'Leo liked her immediately. There was something confident about the way she spoke, as though she was not easily impressed by strange places or unusual discoveries.',
          ['oliver', 'Then perhaps she can explain why Pip keeps staring at those symbols as if they owe him money.'],
          ['pip', 'I do not stare. I observe.'],
          ['oliver', 'Of course, you do.'],
          ['alaric', 'Remember, the forest is not a place where curiosity should be allowed to run wild. Stay together, follow instructions and touch nothing unless you know what it is.'],
          ['oliver', 'That sounds like a very boring adventure.'],
          ['alaric', 'Then you may return to the tower.'],
          ['oliver', 'I was only joking.'],
          'Alaric gave them his map, but he remained at the tower to keep investigating the disturbances near Eldoria’s eastern border. Before they left, he warned them that the forest might test their ability to recognise its tricks.',
        );
      },
      async () => {
        E.bg('forestGate');
        E.cast({ leo: { x: 0.36, face: 1 }, emma: { x: 0.5, face: -1 }, oliver: { x: 0.2, face: 1 }, pip: { perch: 'oliver' } });
        await T(
          'Beyond the eastern hills, the grasslands gave way to twisted roots and towering trees. At the forest entrance, two enormous trees stood like silent guards, their trunks covered with silver markings that shimmered whenever the breeze passed.',
          async () => E.face({ emma: 1 }),
          ['emma', 'It’s beautiful.'],
          ['pip', 'That’s how it tricks you. The forest likes to look innocent.'],
          ['oliver', 'You make it sound like the trees are planning something.'],
          ['pip', 'Some of them might be.'],
        );
        await both(E.move('leo', 0.5, 1.6), E.move('emma', 0.56, 1.4), E.move('oliver', 0.44, 1.8));
        await E.fade(1, 0.6, '#0a1a10');
      },
      async () => {
        E.bg('ferns');
        E.cast({
          leo: { x: 0.2, face: 1 }, emma: { x: 0.08, face: 1, follow: 'leo', followOff: -0.12 }, oliver: { x: 0.32, face: 1 }, pip: { perch: 'oliver' },
          flower: prop('snapFlower', { x: 0.62, y: 0.76, open: 1 }),
          log: prop('seedLog', { x: 0.86, y: 0.82 }),
          sp1: { kind: 'sprite', x: 0.8, y: 0.74 }, sp2: { kind: 'sprite', x: 0.88, y: 0.72 }, sp3: { kind: 'sprite', x: 0.94, y: 0.75 },
        });
        E.cast({ oliver: { follow: 'leo', followOff: 0.12 } }, true);
        await T('Under the canopy, the air was cool and sweet. They crossed a stream on a bridge made from living branches and passed flowers that opened as they approached.');
        const seen = {};
        await E.explore({
          walker: 'leo', prompt: 'Walk on through the forest',
          until: () => seen.flower && seen.sprites,
          spots: [
            {
              id: 'flower', x: 0.62, y: 0.6, label: 'A very large flower', run: async () => {
                seen.flower = true;
                E.cast({ oliver: { follow: null } }, true);
                await E.move('oliver', 0.54, 0.6);
                await T(
                  'One particularly large flower stretched its petals towards Oliver, who leaned closer to inspect it.',
                  ['emma', 'Don’t.'],
                  ['oliver', 'Don’t what?'],
                  ['emma', 'Whatever you are thinking of doing.'],
                  ['oliver', 'I was only saying hello.'],
                );
                E.sfx('snap');
                await E.tween(E.actor('flower'), 'open', 0, 0.12);
                E.mood({ oliver: 'scared' });
                await E.move('oliver', 0.44, 0.25, { noFace: true });
                E.mood({ pip: 'happy' });
                await T(['pip', 'It likes you!'], ['oliver', 'Then tell it to keep its feelings to itself.']);
                E.mood({ oliver: 'calm', pip: 'calm' });
                E.cast({ oliver: { follow: 'leo', followOff: 0.12 } }, true);
                E.tween(E.actor('flower'), 'open', 1, 3).catch(() => {});
              },
            },
            {
              id: 'sprites', x: 0.86, y: 0.62, label: 'Tiny creatures', run: async () => {
                seen.sprites = true;
                await T('A group of tiny creatures with round bodies and transparent wings were gathered around a fallen tree, collecting glowing seeds. One noticed the travellers and squeaked loudly.');
                E.sfx('blip', 1200);
                E.burst(0.88 * E.W, 0.72 * E.H, '#ffe7a8', 16, 160, 0.8);
                for (const id of ['sp1', 'sp2', 'sp3']) { const a = E.actor(id); E.tween(a, 'y', 0.2, 0.8).catch(() => {}); E.tween(a, 'alpha', 0, 0.8).catch(() => {}); }
                await T(
                  ['emma', 'Forest sprites. I read about them in an old account. They are supposed to guard certain plants.'],
                  ['oliver', 'Do they bite?'],
                  ['emma', 'Not unless you give them a reason.'],
                  ['oliver', 'I shall make sure not to give them one.'],
                );
              },
            },
          ],
        });
        await T('The deeper they travelled, the stranger the forest became. Branches twisted into shapes resembling animals, faces and enormous hands. Occasionally, Leo thought he heard whispers, but whenever he turned, there was nothing to see.');
      },
      async () => {
        E.bg('crossroads');
        E.cast({ leo: { x: 0.3, face: 1 }, emma: { x: 0.56, face: -1, pose: 'kneel' }, oliver: { x: 0.16, face: 1 }, pip: { perch: 'oliver' } });
        await T(
          'After nearly an hour, they reached a clearing where three paths met. A stone stood in the middle, covered in markings like those on the map. Emma immediately knelt beside it.',
          ['emma', 'These are old guardian symbols. This marking means protection, and this one means passage.'],
          ['emma', 'There is another marking here. It looks like a leaf, but it has been crossed through.'],
          ['leo', 'The Silver Leaf?'],
          ['emma', 'Possibly. It may mean the object is hidden beyond one of these paths.'],
          async () => { E.cast({ pip: { perch: null, x: 0.42, y: 0.75, face: 1 } }, true); E.sfx('tap'); },
          ['pip', 'There is magic here. Old magic.'],
          ['leo', 'Can you tell which path is safe?'],
          ['pip', 'I can sense it, but I cannot tell what it wants.'],
          ['oliver', 'That’s helpful. A magical creature who can smell trouble but cannot tell us where it is.'],
          async () => E.mood({ pip: 'angry' }),
          ['pip', 'Would you prefer a magical creature who smells like trouble?'],
        );
        E.music('danger');
        E.sfx('rumble');
        E.shake(8, 1.4);
        E.mood({ pip: 'scared', oliver: 'scared', emma: 'surprised', leo: 'surprised' });
        E.pose('emma', 'stand');
        await E.move('emma', 0.7, 0.4, { noFace: true });
        await T(['emma', 'Stand back!']);
        E.sfx('crack');
        E.set({ split: true, paths: true }, true);
        E.flash('#ffffff', 0.5);
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.7 });
        await T(
          'The stone split down the middle, and the three paths began glowing with different colours: the left path green, the middle one blue, and the right one a deep purple.',
          'Leo reached for the ruby. It warmed against his chest, but he could not tell which path it was responding to.',
          ['pip', 'Don’t touch anything! The forest is changing its paths.'],
        );
        E.sfx('grind');
        E.shake(10, 1);
        E.setTint('#0a1a0a', 0.35);
        await wait(0.4);
        E.sfx('whoosh');
        E.pose('leo', 'scared', { ruby: false });
        E.tween(E.actor('leo'), 'y', 0.95, 0.6, U.easeIn).catch(() => {});
        E.tween(E.actor('leo'), 'alpha', 0, 0.6).catch(() => {});
        await T(
          'A thick wall of vines rose between the friends. Leo stepped backwards, but the ground beneath him opened into a narrow passage. He grabbed at a branch, missed it and slid down a grassy slope.',
          ['oliver', 'Leo!'],
        );
        await E.fade(1, 0.6, '#050a06');
      },
      async () => {
        E.bg('darkwood');
        E.cast({ leo: { x: 0.4, face: 1, pose: 'kneel', mood: 'worried' } });
        await T(
          'Leo landed on a patch of soft moss. He scrambled to his feet and looked up, but the vines had closed over the opening.',
          async () => E.pose('leo', 'stand'),
          ['leo', 'I’m here! Can you hear me?'],
          ['oliver', 'Leo! We’re going to try and find you!', { name: 'Oliver, far away' }],
          ['leo', 'Don’t move!'],
          'His words were swallowed by a sudden gust of wind. He was alone.',
          async () => { E.sfx('hiss'); E.burst(0.55 * E.W, 0.74 * E.H, '#e8d8ff', 26, 60, 2); await wait(0.6); },
          'One of the enormous mushrooms released a cloud of sparkling dust. Leo covered his nose and hurried away.',
          ['leo', 'Wonderful. First the trees, now the mushrooms.', { thought: true }],
        );
        E.cast({ fox: { kind: 'fox', x: 0.82, y: 0.78, face: -1, alpha: 0 } }, true);
        E.sfx('hiss');
        await E.tween(E.actor('fox'), 'alpha', 1, 0.4);
        E.mood({ leo: 'surprised' });
        await T('A rustling sound came from behind a bush. Instead of something unpleasant, a small creature resembling a fox appeared. Its fur was pale blue, and its eyes shone like tiny lanterns.');
        E.face({ fox: 1 });
        E.sfx('sparkle');
        E.burst(0.84 * E.W, 0.74 * E.H, '#7ac8ff', 18, 60, 1.2);
        E.move('fox', 1.2, 0.8).catch(() => {});
        await T(['leo', 'Wait!'], 'But the creature vanished, leaving behind a faint trail of blue sparks.');
        E.remove('fox');
        E.mood({ leo: 'worried' });
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.6 });
        E.sfx('glow');
        await T(
          'Then he noticed a thin red glow coming from beneath his shirt. The ruby. He remembered Alaric’s lesson in the courtyard. He had never tried using its light to find someone.',
          'He imagined the ruby’s light spreading gently through the darkness, not as a weapon but as a guide.',
          ['leo', 'Come on. I need you now.'],
        );
        await E.play('seek', {
          symbols: [{ key: 'passage', x: 0.16, y: 0.42 }, { key: 'protection', x: 0.74, y: 0.3 }, { key: 'passage', x: 0.44, y: 0.2 }, { key: 'leaf', x: 0.86, y: 0.56 }],
          decoys: [{ key: 'eye', x: 0.3, y: 0.62 }, { key: 'hidden', x: 0.62, y: 0.5 }],
          hazards: [{ x: 0.18, y: 0.8 }, { x: 0.8, y: 0.78 }, { x: 0.55, y: 0.82 }],
          light: 0.22, fox: true, foxAfter: 12,
          foxLine: ['leo', 'Blue sparks… over there!'], hazardLine: ['leo', 'Not the mushrooms!'], wrongLine: ['leo', 'Not that one. Passage, then protection…'],
          prompt: 'Drag the ruby’s light through the dark. Tap the carved symbols, each leading to the next.',
          hint: 'Move your finger to light up the trees. Tap the carvings in the order of the path: passage, protection, passage, then the leaf. Keep your light away from the mushrooms.',
        });
        E.pose('leo', 'stand', { ruby: false });
        await T('Each marking led towards the next. It was not a powerful spell, but it was enough to give him a direction. Yet his arm felt strangely heavy. Magic required energy, and he was beginning to feel the cost.');
      },
      async () => {
        E.bg('ferns');
        E.cast({
          oliver: { x: 0.34, face: 1 }, pip: { perch: 'oliver', mood: 'worried' }, emma: { x: 0.5, face: -1 },
          spark: prop('spark', { x: 0.44, y: 0.82 }),
        });
        await T(
          'Meanwhile, somewhere deeper in the forest, Oliver and Emma had found themselves on a winding path surrounded by enormous ferns.',
          ['emma', 'We need to find Leo. He could be anywhere.'],
          ['oliver', 'Knowing Leo, he’s probably found something mysterious and is trying to touch it.'],
          ['pip', 'I cannot sense him clearly. There is too much magic in this place.'],
        );
        await E.explore({
          walker: 'emma', prompt: 'Look for any sign of Leo',
          spots: [{
            id: 'spark', x: 0.44, y: 0.76, label: 'A red spark', key: true, exit: true, run: async () => {
              E.pose('emma', 'kneel');
              E.remove('spark');
              E.sfx('glow');
              await T(
                'Emma noticed a small red spark resting on a leaf.',
                async () => E.pose('emma', 'hold'),
                ['emma', 'Could this be from the ruby?'],
                ['pip', 'Yes. Leo has been here.'],
                ['oliver', 'Then we follow the trail.'],
              );
            },
          }],
        });
        E.pose('emma', 'stand');
        E.cast({ arch: prop('woodArch', { x: 0.74, y: 0.7, scale: 1.3 }) }, true);
        await E.fade(1, 0.4, '#0a1a10');
        await E.fade(0, 0.4, '#0a1a10');
        await T(
          'A little farther ahead, a wooden arch appeared between two ancient trunks. Beyond it, the path divided into two narrow trails.',
          ['emma', 'One path is marked with the symbol for return. The other means hidden passage.'],
          ['oliver', 'Which one leads to Leo?'],
          ['emma', 'I don’t know.'],
        );
        E.cast({ shadow: prop('shadow', { x: 1.1, y: 0.7, scale: 1.6 }), pip: { perch: null, x: 0.4, y: 0.75, mood: 'scared' } }, true);
        E.sfx('dark');
        await T(['pip', 'Wait. Something is moving.']);
        E.sfx('whoosh');
        await E.move('shadow', -0.3, 0.9, { glide: true });
        await T(
          'A shadow slipped between the trees. It was too large to be a bird and too quick to be an ordinary animal.',
          ['pip', 'Don’t follow it.'],
          'Before they could turn back, the ground beneath the left path began to glow, and a curtain of leaves swept across the trail, hiding the arch from view.',
        );
        await E.fade(1, 0.8, '#050a06');
      },
      async () => {
        E.bg('pool', { leafLight: 0 });
        E.cast({ leo: { x: 0.1, face: 1, mood: 'worried' } });
        await E.move('leo', 0.36, 1.6);
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.8 });
        E.sfx('glow');
        await T('At last, he reached a clearing with a shallow pool in its centre. The water was perfectly still. On the far side stood an ancient stone pillar with the leaf symbol Emma had identified. The ruby glowed brighter, and a faint silver light rose from the pool.');
        E.sfx('voice');
        E.music('wonder');
        await T(['voice', 'Who carries the sleeping light?']);
        E.mood({ leo: 'surprised' });
        await T(['leo', 'Who’s there?'], 'No one answered.');
        E.sfx('sparkle');
        await E.tween(E.o(), 'leafLight', 1, 3);
        E.sfx('tick');
        E.set({ leafLight: 0, open: true }, true);
        E.sfx('grind');
        E.shake(2, 0.4);
        E.journal('silverleaf', 'The Silver Leaf');
        await T('The silver light gathered above the water into the shape of a delicate leaf. It floated to the pillar and settled into a hollow at its centre. A soft click echoed through the clearing, and the pillar opened. Inside lay a small silver object shaped like a leaf. He had found the Silver Leaf.');
        E.music('danger');
        E.sfx('rumble');
        E.shake(6, 0.8);
        await T(['oliver', 'Leo! Help!', { name: 'Oliver, somewhere nearby' }]);
        E.sfx('flash');
        E.pose('leo', 'hold', { rubyGlow: 1.5 });
        const c = await E.choice(['Run to Oliver', 'Take the Silver Leaf'], { q: 'The Silver Leaf trembled in its compartment. Oliver was in trouble.' });
        if (c === 1) {
          await E.move('leo', 0.7, 0.8);
          await T('He reached towards the compartment, but the forest shuddered, and the cry came again. The Silver Leaf would have to wait.');
          E.face({ leo: -1 });
        }
        E.sfx('growl');
        E.shake(5, 0.6);
        await T('He took a step towards the trees. The forest answered with a deep, unsettling growl. And this time, the sound was much closer.');
      },
    ],
  });

  /* ---------- Chapter Twelve ---------- */

  C.push({
    id: 'ch12', label: 'Chapter Twelve', title: 'The Creature in the Shadows',
    scenes: [
      async () => {
        E.bg('glade');
        E.cast({ leo: { x: -0.1, face: 1, pose: 'hold', ruby: true, rubyGlow: 0.6 }, deer: { x: 0.84, y: 0.8, face: -1, alpha: 0 } });
        await E.move('leo', 0.3, 1.2, { pose: 'hold' });
        await T(
          ['leo', 'Oliver! Keep calling! I’m coming!'],
          async () => { E.sfx('crack'); E.shake(4, 0.4); await wait(0.3); E.sfx('growl'); },
          'The ground was covered with broken twigs, and flowers lay crushed beneath heavy footprints. At the far end, a tree had been split down the middle, its trunk blackened as though lightning had struck it.',
          ['leo', 'Oliver?'],
        );
        E.sfx('growl');
        await E.tween(E.actor('deer'), 'alpha', 1, 1.2);
        await E.move('deer', 0.7, 1.2);
        E.mood({ leo: 'scared' });
        E.journal('moondeer', 'The moon deer');
        await T(
          'It resembled a wolf, but much larger, with long legs and a thick coat of silver fur. Two curved horns grew above its head. Its eyes were completely black, with thin lines of dark purple spreading across its face like cracks in glass.',
          ['leo', 'Easy there. I’m not looking for trouble.'],
          async () => { E.cast({ deer: { crouch: 1 } }, true); E.sfx('growl'); },
          ['leo', 'Now, let’s not do anything silly.'],
        );
        await E.play('dodge', {
          count: 3, hearts: 2, dirs: ['left', 'right'], window: 1.3,
          prompt: 'It’s going to spring! Swipe the way the arrow points to throw yourself clear.',
          onWarn: () => E.cast({ deer: { crouch: 1 } }, true),
          onDodge: (d) => { E.cast({ deer: { crouch: 0 } }, true); const l = E.actor('leo'); E.move('leo', Math.max(0.12, Math.min(0.5, l.x + (d === 'left' ? -0.1 : 0.1))), 0.25, { noFace: true, pose: 'hold' }).catch(() => {}); },
          onHit: () => E.cast({ deer: { crouch: 0 } }, true),
          hint: 'The moment the arrow appears, swipe that way.',
        });
        E.cast({ deer: { crouch: 0 } }, true);
        await T(
          ['leo', 'Stay back!'],
          async () => { const p = E.pos('leo').ruby; E.sfx('fizzle'); E.burst(p[0], p[1], '#ff6a5a', 12, 80, 0.5); await wait(0.4); E.sfx('hit'); E.shake(10, 0.4); E.flash('#ff2a2a', 0.3); E.move('leo', 0.18, 0.3, { noFace: true, pose: 'scared' }); await wait(0.5); },
          'A small red flash burst from the gemstone, but it was too weak to stop the creature. It charged again, knocking Leo backwards against a tree. For a moment, fear seized him so completely that he could hardly move.',
          ['leo', 'Think, Leo. Come on. Think!', { thought: true }],
          'He remembered Alaric beside him during their first lesson. Fear could make the ruby unstable, but panic would only make matters worse.',
          ['alaric', 'Don’t fight it with fear. Learn to guide the light.', { name: 'Alaric, in his memory' }],
          async () => E.pose('leo', 'cast', { rubyGlow: 1 }),
          ['leo', 'Please.'],
        );
        E.fear = 0.5;
        await E.play('barrier', {
          protectActor: 'leo', protectOff: 0.08, radius: 0.24, sources: ['deer'], style: 'claw', color: '#ff5a4a', blocks: 5, hearts: 3, interval: [1.3, 2.1],
          prompt: 'Hold to raise a wall of the ruby’s light as it strikes. Let go between blows.',
          hint: 'Raise the shield just as the claws come in, and lower it in between so it can recover.',
          onBlock: () => { E.cast({ deer: { crouch: 0 } }, true); },
          onAttack: () => { E.cast({ deer: { crouch: 1 } }, true); },
        });
        await T(['leo', 'I did it!'], 'He barely had time to celebrate before the creature rose again. His arms were beginning to ache, and the shield flickered whenever his concentration slipped.');
        E.cast({ emma: { x: -0.15, face: 1 }, pip: { perch: 'emma' } }, true);
        await T(['emma', 'Leo!']);
        await E.move('emma', 0.08, 0.6);
        E.mood({ emma: 'scared' });
        await T(
          ['emma', 'Don’t let it get close!'],
          ['leo', 'I wasn’t planning to invite it for tea!'],
          async () => { E.cast({ pip: { perch: null, x: 0.46, y: 0.82, face: 1 } }, true); E.sfx('tap'); E.mood({ pip: 'scared' }); },
          ['pip', 'Oh, no. That is terribly wrong.'],
          ['emma', 'What is it?'],
          ['pip', 'A moon deer. Or at least, it used to be one of the forest’s peaceful guardians. They protect the smaller creatures and keep the woodland paths safe.'],
          ['emma', 'What happened to it?'],
          ['pip', 'Something has changed its magic. I can feel it, but I have never sensed anything like this before.'],
          ['leo', 'I don’t think this shield will last much longer!'],
          ['emma', 'The trees are covered with old markings. There must be a way to stop it without hurting it.'],
          ['pip', 'The dark magic is strongest around its chest. Look!'],
          'Beneath the creature’s thick fur, a black mark pulsed like a second heart. Each time it glowed, the shadows around it grew thicker.',
          ['emma', 'Can you keep the barrier up while I examine the markings on that tree?'],
          ['leo', 'I can try, but trying is all I’ve got!'],
        );
        E.move('emma', -0.02, 0.6).catch(() => {});
        E.fear = 0.6;
        await E.play('barrier', {
          protectActor: 'leo', protectOff: 0.08, radius: 0.24, sources: ['deer'], style: 'claw', color: '#ff5a4a', hearts: 3, interval: [1.1, 1.9],
          progress: { label: 'Emma reads the markings', time: 14, color: '#dfe8ff' },
          prompt: 'Hold the shield while Emma reads the markings!', coach: 'leo', tiredLine: 'My arms…',
          hint: 'Keep blocking the blows. Rest the shield between them so it doesn’t run out.',
          onAttack: () => E.cast({ deer: { crouch: 1 } }, true),
          onBlock: () => E.cast({ deer: { crouch: 0 } }, true),
        });
        await T(['emma', 'This symbol means restraint, and this one seems to mean release. Perhaps the trees were used to calm creatures when their magic became unstable.'], ['leo', 'Can you make it work?'], ['emma', 'I’m working on it!']);
        await E.play('pick', {
          q: 'Help Emma: which carving holds a creature still?',
          options: ['protection', 'passage', 'restraint', 'release', 'return', 'hidden'], answer: 'restraint',
          labels: ['protection', 'passage', 'restraint', 'release', 'return', 'hidden passage'],
          prompt: 'Choose the symbol for restraint', wrongWho: 'emma', wrong: 'No, that one means something else.',
          hint: 'Emma said one symbol means restraint. Restraint holds something back.',
        });
        // It gathers something…
        E.music('battle');
        E.cast({ deer: { crouch: 1 } }, true);
        E.sfx('charge');
        await T(['pip', 'Move! It’s gathering something!']);
        E.sfx('burst');
        E.flash('#7a2ad0', 0.7);
        E.shake(12, 0.6);
        E.pose('leo', 'lie');
        E.fear = 0.9;
        await T('A blast of dark energy struck the barrier. The shield cracked from top to bottom, and Leo was thrown backwards as the red light shattered into a shower of sparks. The creature lunged towards him.');
        await E.play('dodge', {
          count: 1, hearts: 1, sequence: ['down'], window: 1.4, shout: { down: ['emma', 'Leo, down!'] },
          prompt: 'Swipe down!', hint: 'When Emma shouts, swipe down straight away.',
        });
        E.sfx('hit');
        E.shake(8, 0.4);
        E.move('deer', 0.82, 0.4, { noFace: true }).catch(() => {});
        E.cast({ deer: { crouch: 0 } }, true);
        E.cast({ pip: { x: 0.6, y: 0.5, fly: true } }, true);
        await T(
          'He dropped just as a thick branch swung across the clearing and struck the creature’s shoulder. Pip had climbed onto the branch and was tugging at a cluster of glowing leaves.',
          ['pip', 'Quickly! I cannot hold this thing forever!'],
        );
        E.pose('emma', 'reach');
        E.sfx('chime');
        E.set({ lit: 2 }, true);
        await E.tween(E.o(), 'circle', 1, 1.4);
        E.cast({ deer: { heal: 0.6 } }, true);
        E.pose('leo', 'kneel');
        E.mood({ leo: 'surprised' });
        await T(
          'Emma pressed her palm against the carved symbols. A faint silver light travelled through the bark and along the roots, and a circle of pale light appeared around the clearing. For one brief moment, the dark markings faded, revealing a pair of frightened green eyes.',
          ['leo', 'It’s still in there!'],
          ['emma', 'Then we must give it a chance to fight the darkness.'],
          async () => { E.cast({ deer: { heal: 0.2 } }, true); await wait(0.3); E.cast({ deer: { heal: 0.6 } }, true); },
          ['emma', 'Don’t get too close. We don’t know how long the light will hold.'],
        );
        E.tween(E.o(), 'circle', 0.3, 1.5).catch(() => {});
        E.cast({ deer: { heal: 0.1, run: true } }, true);
        E.sfx('growl');
        await E.move('deer', 1.4, 0.9);
        E.remove('deer');
        E.set({ circle: 0, lit: 0 }, true);
        E.music('forest');
        E.cast({ pip: { x: 0.44, y: 0.82, fly: false, mood: 'worried' } }, true);
        E.pose('leo', 'stand', { ruby: false });
        E.pose('emma', 'stand');
        await E.move('emma', 0.14, 0.4);
        E.fear = 0;
        await T(
          'The creature smashed through the glowing circle and disappeared into the trees. For several seconds, nobody moved.',
          ['leo', 'Is it gone?'],
          ['emma', 'For now. But I don’t think we have seen the last of it.'],
          ['pip', 'That was a moon deer. They are among the gentlest creatures in this forest. They would never attack anyone without reason.'],
          ['leo', 'Then what made it behave like that?'],
          ['pip', 'Dark magic. Something has entered its natural energy and twisted it. I have heard stories of creatures becoming corrupted, but I have never seen it with my own eyes.'],
          ['emma', 'This wasn’t an ordinary sickness. Whatever affected it was powerful enough to change its behaviour and control its magic.'],
          'Leo remembered the frightened green eyes beneath the darkness. The creature had not seemed evil. It had seemed trapped.',
          ['leo', 'Can it be helped?'],
          ['pip', 'I don’t know. But if the corruption spreads, other creatures may suffer the same fate.'],
          async () => { E.sfx('growl'); await wait(0.8); E.sfx('growl'); },
          'A distant howl rose beyond the clearing. Another answered it, much farther away, and then the forest fell silent.',
          ['emma', 'We need to find Oliver and get out of this part of the forest. Whatever is happening here, we should tell Professor Alaric.'],
          ['leo', 'I heard Oliver calling from this direction. We can’t leave without finding him.'],
          ['pip', 'There is a familiar scent that way. I think he passed through recently.'],
        );
      },
      async () => {
        E.bg('ferns');
        E.cast({ leo: { x: 0.3, face: 1 }, emma: { x: 0.16, face: 1 }, pip: { perch: 'emma' } });
        await T('The forest no longer seemed beautiful. Its flowers had folded their petals, and patches of darkness lay beneath the trees even where sunlight reached the ground.');
        await T(['oliver', 'Hello? Is anybody there? Because if this is another talking flower, I’m not interested!', { name: 'A familiar voice' }]);
        E.mood({ leo: 'happy' });
        await T(['leo', 'Oliver!']);
        E.cast({ oliver: { x: 1.1, face: -1, branch: true, pose: 'raise' } }, true);
        await E.move('oliver', 0.6, 1, { pose: 'raise' });
        E.pose('oliver', 'stand');
        await T(
          'Oliver emerged from behind a large fern, carrying a broken branch like a sword. His clothes were covered in leaves.',
          ['oliver', 'Finally! I was beginning to think you had all moved house without telling me.'],
          ['leo', 'Are you hurt?'],
          ['oliver', 'Only my pride. And perhaps my knees. This forest has more tricks than a magician with six hands.'],
          ['emma', 'What happened to you?'],
          ['oliver', 'I followed a path that looked perfectly normal, then the trees moved, the ground shook and I ended up in a place where everything looked the same. I heard something growling, so I decided to find somewhere sensible to hide.'],
          ['leo', 'You did the right thing.'],
          ['oliver', 'What happened to you? You look as though you’ve been chased by a dragon.'],
          ['pip', 'Not a dragon. A corrupted moon deer.'],
          ['oliver', 'A what?'],
          'They explained everything. Oliver’s usual jokes disappeared as he listened.',
          async () => E.mood({ oliver: 'worried' }),
          ['oliver', 'So, something is turning peaceful creatures into monsters?'],
          ['emma', 'That’s what it looks like.'],
          ['leo', 'I managed to make a barrier, but it nearly broke. I couldn’t hold it for very long.'],
          ['emma', 'Still, you saved yourself. And you gave us time to help.'],
          ['pip', 'Not bad for someone who has only just learned which end of a magical gemstone to hold.'],
          ['leo', 'Thanks, Pip. That’s almost a compliment.'],
          async () => { E.pose('emma', 'kneel'); await wait(0.4); E.pose('emma', 'hold'); E.sfx('sparkle'); },
          'Emma picked up a small silver fragment caught between two roots. It was shaped like a thin leaf and carried the same delicate markings as the object they had come to find.',
          ['emma', 'Look at this. It must have broken away from the Silver Leaf.'],
          ['leo', 'We still need to get it. It may help us understand why the ruby reacted to the forest.'],
          ['oliver', 'I was hoping you would say we could go home and have something to eat.'],
          ['emma', 'We will. But first, we need to find the Silver Leaf and get back safely.'],
        );
        E.pose('emma', 'stand');
        E.cast({ deer: { x: 0.95, y: 0.66, face: -1, alpha: 0, heal: 0.5, scale: 0.8 } }, true);
        E.face({ leo: 1 });
        await E.tween(E.actor('deer'), 'alpha', 0.6, 0.8);
        await wait(0.6);
        await E.tween(E.actor('deer'), 'alpha', 0, 0.6);
        await T('For an instant, Leo thought he saw the silver shape of the moon deer watching them. Then it vanished. The danger in Eldoria was no longer hiding at its distant borders. It had already found its way into the heart of the Enchanted Forest.');
      },
    ],
  });
})(window.MR = window.MR || {});
