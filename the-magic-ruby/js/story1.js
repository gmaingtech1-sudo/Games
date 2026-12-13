/* The Magic Ruby — the story, part one: the Prologue to Chapter Seven.
   Every line of dialogue comes from the book. Narration is the book's own
   words, shortened where a picture already tells it. */
(function (MR) {
  'use strict';

  const E = MR.engine;
  const C = (MR.chapters = MR.chapters || []);

  /* ---------- Helpers shared by all three parts ---------- */

  // Play a run of lines: strings are narration, [who, text, opts] is speech,
  // functions run in between (for moves and effects).
  async function T(...lines) {
    for (const l of lines) {
      if (typeof l === 'string') await E.nar(l);
      else if (typeof l === 'function') await l();
      else await E.say(l[0], l[1], l[2]);
    }
  }
  // Bring an actor in from off-screen.
  async function enter(id, spec, x, dur) {
    E.cast({ [id]: spec }, true);
    await E.move(id, x, dur);
  }
  const wait = (s) => E.wait(s);
  const both = (...ps) => Promise.all(ps);
  MR.S = { T, enter, wait, both };

  MR.journalDefs = MR.journalDefs || [];
  MR.journalDefs.push(
    { cat: 'who', key: 'leo', name: 'Leo Smith', text: 'A boy from Ashbourne with red hair, blue eyes and a head full of questions. He always felt he was standing on the edge of a world nobody else could see.' },
    { cat: 'who', key: 'oliver', name: 'Oliver Grant', text: 'Leo’s best friend. Cheerful, talkative, always ready for an adventure, and never without a packet of biscuits.' },
    { cat: 'who', key: 'family', art: 'mum', name: 'Sarah and Daniel Smith', text: 'Leo’s mum and dad. His mother calls the dreams imagination; his father calls them daydreaming.' },
    { cat: 'who', key: 'wizard', name: 'The old wizard', text: 'One of the last guardians of the First Light. He held back Malvek so the Ruby could be hidden beyond the reach of this world.' },
  );
  MR.journalDefs.push(
    { cat: 'text', key: 'protect', name: 'The old wizard’s words', text: 'The ruby does not choose the strongest. It chooses the one who understands that power is meant to protect, not control.' },
    { cat: 'text', key: 'warning', name: 'The voice in the vision', text: 'The light must never fall into the hands of darkness.' },
  );

  /* ---------- Prologue ---------- */

  C.push({
    id: 'prologue', label: 'Prologue', title: 'Before the Light Faded',
    scenes: [
      async () => {
        E.bg('burning');
        await T(
          'The sky above Eldoria was burning. Great towers that had stood for thousands of years crumbled beneath the weight of dark magic.',
          'At the heart of the destruction stood the Forgotten Kingdom, once the brightest jewel of Eldoria. Its golden towers now lay in ruins.',
          'Yet, deep beneath the palace, something extraordinary remained untouched.',
        );
      },
      async () => {
        E.bg('chamberOld', { rubyGlow: 0.6 });
        E.cast({ wizard: { x: 0.3, face: 1, pose: 'staff' } });
        await T(
          'A small chamber glowed with a gentle red light. Upon a circular pedestal rested a ruby that shimmered like a thousand tiny flames trapped beneath crystal.',
          'An elderly wizard stood before it, his long silver beard stained with dust and his deep blue robes torn at the edges. He was one of the last guardians of the First Light.',
        );
        E.sfx('step');
        await enter('woman', { x: 1.15, face: -1, pose: 'box' }, 0.72, 1.4);
        E.face({ wizard: 1 });
        E.journal('wizard', 'The old wizard');
        await T(
          ['woman', 'Is it ready?'],
          ['wizard', 'Almost.'],
          ['woman', 'Almost? The outer gates have fallen. The eastern towers are burning, and the creatures of the Shadowlands are already inside the palace. We have minutes, not hours!'],
          ['wizard', 'Then we must not waste them.'],
          async () => { E.sfx('glow'); E.set({ rubyGlow: 1 }, true); await wait(0.8); },
          ['woman', 'Will it really protect Eldoria?'],
          ['wizard', 'It was created for that very purpose. But its power must never be used by someone whose heart is ruled by darkness.'],
          async () => { E.sfx('rumble'); E.shake(10, 0.8); await wait(0.9); },
          ['woman', 'They are coming!'],
          ['wizard', 'Then let them come.'],
          async () => {
            E.pose('wizard', 'raise');
            E.sfx('chime');
            E.set({ circle: 0 }, true);
            await E.tween(E.o(), 'circle', 1, 1.4);
            E.set({ symbols: true }, true);
            E.sfx('sparkle');
            E.journal('symbols', 'The six symbols');
            await wait(0.6);
            E.pose('wizard', 'staff');
          },
          'Six strange markings emerged from the stone, each representing an ancient power. One resembled a ruby, another a watch, while the remaining four were difficult to recognise.',
          ['woman', 'What are those?'],
          ['wizard', 'The keys to the future. Six ancient powers, separated and hidden when the darkness first rose.'],
          ['woman', 'Then why not keep them together?'],
          ['wizard', 'Because some doors must never be opened by the wrong hands.'],
        );
        E.sfx('dark');
        E.setTint('#0a0614', 0.25);
        E.cast({ malvek: { spec: 'malvekHood', x: 1.1, face: -1 } }, true);
        await T(['malvek', 'How touching! Still playing guardian, are we?', { name: 'A cold voice' }]);
        await E.move('malvek', 0.88, 1.2);
        E.face({ woman: 1 });
        E.mood({ woman: 'scared' });
        await E.move('woman', 0.55, 0.6, { noFace: true });
        await T(
          'At the entrance stood a tall figure wrapped in a cloak as dark as a moonless night. Two faint red lights burned where his eyes should have been.',
          ['wizard', 'Malvek.'],
          ['malvek', 'Old friend. You should have surrendered the ruby when you had the chance.'],
          ['wizard', 'Some treasures are worth dying to protect.'],
          ['malvek', 'Then you shall have your wish.'],
        );
        E.pose('wizard', 'cast');
        E.pose('malvek', 'cast');
        await E.play('barrier', {
          protectActor: 'wizard', protectOff: 0.06, radius: 0.27, sources: ['malvek'], color: '#ffcf5a', blocks: 6, hearts: 3,
          prompt: 'Hold to raise the wizard’s golden shield. Let go to let it recover.', coach: 'wizard', tiredLine: 'My strength… give me a moment!',
          hint: 'Raise the golden shield just before the darkness strikes, and lower it between attacks so it can recover.',
        });
        E.pose('malvek', 'point');
        await T(
          ['wizard', 'Take the ruby!'],
          async () => { E.sfx('chain'); E.pose('woman', 'lie'); E.sfx('hit'); E.shake(6, 0.3); await wait(0.5); },
          'She rushed towards the pedestal, but Malvek was quicker. A dark chain shot across the chamber and wrapped around her ankle.',
        );
        await E.play('spot', { spots: [[0.5, 0.71]], count: 1, show: 4, kind: 'chain', color: '#ffd36b', prompt: 'Tap the dark chain to break it!', misses: 5 });
        E.flash('#fff2c0', 0.8);
        E.sfx('flash');
        E.pose('woman', 'box');
        await T(
          'The wizard roared and unleashed a brilliant flash of light. The chain shattered.',
          ['wizard', 'Go! There is no time!'],
          ['woman', 'But what about you?'],
          ['wizard', 'I shall hold him back.'],
          ['wizard', 'Go!'],
        );
        await E.move('woman', 0.5, 0.5);
        E.set({ rubyGlow: 1.4 }, true);
        E.flash('#ff6a5a', 0.7);
        E.sfx('burst');
        E.pose('woman', 'box', { ruby: true, rubyGlow: 1 });
        E.set({ ruby: false }, true);
        await E.move('malvek', 0.95, 0.4, { noFace: true });
        await T(
          'As her fingers touched the ruby, a brilliant red light burst from the gemstone. For one breathtaking moment, the darkness seemed to retreat.',
          ['malvek', 'No! That power belongs to my master!'],
          ['wizard', 'Your master? Then the rumours are true.'],
          ['malvek', 'You know nothing of what is coming. The Shadow King has waited long enough. When the final seal is broken, every kingdom will bow before him.'],
          ['woman', 'Who is the Shadow King?'],
          ['wizard', 'Listen carefully. The ruby must be hidden beyond the reach of this world. Its power must sleep until the right guardian comes.'],
          ['woman', 'How will we know when that time has come?'],
          ['wizard', 'It will know.'],
          async () => { E.sfx('crack'); E.shake(12, 0.7); E.pose('wizard', 'raise'); await wait(0.8); },
          ['wizard', 'Remember this. The ruby does not choose the strongest. It chooses the one who understands that power is meant to protect, not control.'],
          async () => E.journal('protect', 'The old wizard’s words'),
          ['woman', 'And the other artefacts?'],
          ['wizard', 'Separate them. Hide their secrets. Let no single hand gather them all.'],
        );
        E.pose('wizard', 'cast');
        E.pose('malvek', 'cast');
        await E.play('barrier', {
          protectActor: 'wizard', protectOff: 0.1, radius: 0.33, sources: ['malvek'], color: '#ffcf5a', hearts: 3, interval: [1.0, 1.8],
          progress: { label: 'The golden box', time: 12, color: '#ffd36b' },
          prompt: 'Hold back the darkness while she opens the golden box!', coach: 'wizard', tiredLine: 'Hold… hold!',
          hint: 'Keep the shield up when the darkness strikes and rest it in between. The box needs only a little more time.',
        });
        await T(['wizard', 'Now!']);
        E.flash('#ffffff', 1);
        E.sfx('portal');
        E.remove('woman');
        E.set({ symbols: false, circle: 0, ruby: false, mark: true }, true);
        E.pose('wizard', 'staff');
        E.pose('malvek', 'stand');
        await wait(1.2);
        await T(
          'When the light faded, the woman was gone. The six symbols had disappeared, leaving only a faint red mark upon the pedestal.',
          ['malvek', 'You have made a terrible mistake.'],
          ['wizard', 'No, Malvek. I have bought the world a little more time.'],
          ['malvek', 'The Shadow King will find it.'],
          ['wizard', 'Perhaps. But not today.'],
        );
        E.sfx('dark');
        await E.fade(1, 1.6);
        await wait(0.8);
      },
      async () => {
        E.bg('spark');
        E.setFade(1);
        E.fade(0, 1.5);
        await T(
          'Far beyond the ruined kingdom, a tiny spark of red light crossed the boundary between worlds, until it disappeared into the ordinary world of men.',
          'Centuries passed. The great war became a distant memory. Yet the ruby remained. Hidden. Waiting.',
          'And somewhere, in a quiet town called Ashbourne, a young boy with red hair and blue eyes was growing up, unaware that an ancient secret was about to change his life forever.',
          'His name was Leo Smith.',
        );
        await E.card('<div class="verse"><p>The darkness had not forgotten.</p><p>And neither had the ruby.</p></div><div class="rule"></div><div class="small">The adventure was about to begin.</div>', { min: 1200 });
      },
    ],
  });

  /* ---------- Chapter One ---------- */

  C.push({
    id: 'ch1', label: 'Chapter One', title: 'The Boy Who Felt Different',
    scenes: [
      async () => {
        E.bg('dream');
        E.cast({ leo: { x: 0.5, face: 1, mood: 'worried', alpha: 0.85 } });
        await T(
          'For several weeks, Leo had been dreaming about a red light. Whenever he tried to approach it, the light grew brighter, until he could see the outline of a magnificent castle.',
          'Its towers stretched towards the clouds, and its walls seemed to shimmer as though they had been built from moonlight and silver.',
          'And somewhere inside that mysterious place, a voice called his name.',
          async () => E.sfx('voice'),
          ['voice', 'Leo…'],
          'It sounded distant, almost sorrowful, as though someone had been waiting a very long time to speak to him.',
          async () => { E.sfx('voice'); E.move('leo', 0.56, 2); },
          ['voice', 'Leo…'],
        );
        await T(['mum', 'Leo!']);
        E.flash('#fff6e0', 0.9);
      },
      async () => {
        E.bg('bedroom', { tod: 'morning' });
        E.cast({ leo: { x: 0.24, face: 1, mood: 'surprised' }, mum: { x: 0.86, face: -1, pose: 'arms' } });
        E.journal('leo', 'Leo Smith');
        E.journal('family', 'Sarah and Daniel Smith');
        await T(
          'Sunlight slipped through the curtains. His schoolbag lay beside the wardrobe, one shoe rested beneath his bed and the other had somehow found its way into the laundry basket.',
          ['mum', 'Are you planning to sleep through the entire morning?'],
          ['leo', 'I wasn’t sleeping.'],
          ['mum', 'Oh? So, you were lying there with your eyes closed, dreaming about breakfast?'],
          ['leo', 'Maybe.'],
          ['mum', 'Well, unless your breakfast is going to walk upstairs and find you, I suggest you get out of that bed.'],
        );
        const c = await E.choice(['Five minutes!', 'I’m getting up!']);
        if (c === 0) {
          await T(['mum', 'Two!'], ['leo', 'Three?'], ['mum', 'One, and I am being generous.']);
        } else {
          await T(['mum', 'One minute. And find your shoes.']);
        }
        E.move('mum', 1.2, 1.2);
        E.mood({ leo: 'calm' });
        const found = {};
        await E.explore({
          walker: 'leo', prompt: 'Get ready: find both shoes and your schoolbag',
          until: () => found.a && found.b && found.bag,
          spots: [
            { id: 'bed', x: 0.2, y: 0.66, label: 'Under the bed', run: async () => { found.a = true; E.sfx('tap'); await T(['leo', 'One shoe…']); } },
            { id: 'laundry', x: 0.94, y: 0.74, label: 'Laundry basket', run: async () => { found.b = true; await T(['leo', 'How did you get in there?']); } },
            { id: 'bag', x: 0.1, y: 0.62, label: 'Schoolbag', run: async () => { found.bag = true; E.sfx('step'); await T(['leo', 'Schoolbag. Done.']); } },
            { id: 'drawing', x: 0.27, y: 0.22, label: 'Drawing', run: async () => { await T(['leo', 'The castle from the dream. I keep drawing it.', { thought: true }]); } },
            { id: 'window', x: 0.73, y: 0.25, label: 'Window', run: async () => { await T('Outside, Ashbourne was waking up: an ordinary town, on an ordinary morning.'); } },
          ],
        });
      },
      async () => {
        E.bg('kitchen');
        E.cast({ dad: { x: 0.24, face: 1, pose: 'hold' }, mum: { x: 0.78, face: -1 }, leo: { x: 0.52, face: -1 } });
        await T(
          ['dad', 'Morning, sleepyhead.'],
          ['leo', 'Morning.'],
          ['dad', 'Did you sleep well?'],
          ['leo', 'Not really.'],
          async () => E.pose('dad', 'stand'),
          ['dad', 'Another bad dream?'],
          ['mum', 'You have been having those dreams for weeks. Perhaps you should stop watching those frightening films before bedtime.'],
          ['leo', 'They’re not frightening films, Mum.'],
          ['mum', 'Whatever they are, they are clearly doing something to your imagination.'],
          ['leo', 'They’re dreams about a castle.'],
          ['dad', 'A castle? Perhaps you are going to become a king.'],
          ['leo', 'Not interested. Kings have too much work.'],
          ['dad', 'That is probably the first sensible thing you have said all morning.'],
          'Leo wanted to tell them about the voice again, but he already knew what would happen. So, he kept quiet.',
        );
      },
      async () => {
        E.bg('school');
        E.cast({ leo: { x: 0.42, face: 1, mood: 'calm' } });
        await T('There were places in Ashbourne that seemed to belong to another time. Leo was still thinking about this when someone slapped him lightly on the shoulder.');
        await enter('oliver', { x: 1.1, face: -1 }, 0.66, 0.9);
        E.journal('oliver', 'Oliver Grant');
        await T(
          ['oliver', 'Earth to Leo! Come in, Leo!'],
          ['leo', 'What’s your problem?'],
          ['oliver', 'My problem is that I have been talking to you for nearly a minute, and you haven’t heard a word.'],
          ['leo', 'I was thinking.'],
          ['oliver', 'That is exactly what worries me. Did you finish the science homework?'],
          ['leo', 'You haven’t done it?'],
          ['oliver', 'Of course, I have.'],
          ['leo', 'Then why are you asking me?'],
          ['oliver', 'To make sure I haven’t made any mistakes.'],
          ['leo', 'You mean you want to copy mine.'],
          ['oliver', 'I am deeply offended. I prefer the phrase “compare answers”.'],
          ['leo', 'You’re a terrible liar.'],
          ['oliver', 'And yet, somehow, I remain your best friend.'],
          'During one lesson, Leo caught himself drawing a castle in the corner of his exercise book, with strange little shapes along the stonework. He did not remember drawing those shapes.',
          ['oliver', 'What’s that strange mark on the wall?'],
          ['leo', 'I don’t know. I must have drawn them without thinking.'],
          ['oliver', 'Well, you should think about drawing something useful. Like a map showing where the best chips in town are.'],
        );
        E.set({ tod: 'afternoon' });
        await T(
          'By the time the final bell rang, the strange feeling had returned. It was not fear exactly. It was more like anticipation.',
          ['oliver', 'Coming straight home?'],
          ['leo', 'Not yet. I want to take the old road.'],
          ['oliver', 'Why?'],
          ['leo', 'No reason.'],
          ['oliver', 'That usually means there is a reason. Are we looking for treasure?'],
          ['leo', 'No.'],
          ['oliver', 'Secret tunnels?'],
          ['leo', 'No.'],
          ['oliver', 'Buried gold?'],
          ['leo', 'Oliver!'],
          ['oliver', 'What? I am only trying to understand the mission.'],
          ['leo', 'There is no mission. I just want to walk.'],
          ['oliver', 'Fine. But if we find buried gold, I am taking half.'],
        );
      },
      async () => {
        E.bg('oldroad', { tod: 'late' });
        E.cast({ leo: { x: 0.3, face: 1 }, oliver: { x: 0.14, face: 1, follow: 'leo', followOff: -0.16 } });
        let seenStation = false;
        await E.explore({
          walker: 'leo', prompt: 'Tap the road to walk. Tap the glimmers to look.',
          maxX: 2.86,
          spots: [
            { id: 'shop', x: 0.62, y: 0.54, label: 'Closed shop', run: () => T('Most of the shops had closed years ago. Their signs remained above the doors, their paint peeling and their windows clouded with dust.') },
            { id: 'house', x: 1.1, y: 0.52, label: 'Old house', run: () => T(['oliver', 'It looks as though a dinosaur might walk out of one of those houses.']) },
            {
              id: 'station', x: 2.0, y: 0.5, label: 'Old railway station', run: async () => {
                seenStation = true;
                await T(
                  ['leo', 'Have you ever wondered why nobody uses this part of town anymore?'],
                  ['oliver', 'Because it looks like the setting of a ghost story?'],
                  ['leo', 'Seriously.'],
                  ['oliver', 'Maybe everyone got tired of looking at old buildings.'],
                  ['leo', 'There is something strange about this place.'],
                  ['oliver', 'Go on. Tell me about the mysterious feeling.'],
                );
              },
            },
            { id: 'tracks', x: 1.7, y: 0.78, label: 'Rusty tracks', run: () => T('Weeds had begun to push through the cracks in the ground. No train had stopped here for a very long time.') },
            {
              id: 'passage', x: 2.72, y: 0.6, label: 'A narrow passage', exit: true, when: () => seenStation, run: async () => {
                E.music(null);
                E.sfx('voice');
                await T(
                  'For a moment, the breeze seemed to disappear. The street became unusually quiet. At the end of a narrow passage stood a building, partly hidden behind a tangle of overgrown shrubs.',
                  ['leo', 'What’s that place?'],
                  ['oliver', 'That? Looks abandoned.'],
                  ['leo', 'Do you know what it is?'],
                  ['oliver', 'How should I know? I don’t collect information about creepy buildings.'],
                  ['oliver', 'Wait. Where are you going?'],
                  ['leo', 'Just having a look.'],
                  ['oliver', 'That is how people disappear in stories.'],
                  ['leo', 'Then stay here.'],
                  ['oliver', 'As if I would let you have all the adventure.'],
                );
              },
            },
          ],
        });
      },
      async () => {
        E.bg('manorGate');
        E.cast({ leo: { x: 0.36, face: -1 }, oliver: { x: 0.62, face: -1 } });
        await T(
          'At the end, the building stood silently, its windows dark and its wooden gate leaning slightly to one side. A faded metal sign hung above the entrance.',
          ['oliver', 'Blackwood Manor. That sounds cheerful.'],
          ['leo', 'You can read it?'],
          ['oliver', 'Only because it is written in enormous letters. Don’t expect me to solve any difficult puzzles today.'],
          'On the stone wall beside the gate was a small patch where the ivy had fallen away. The stone looked darker, smoother and strangely clean.',
          ['leo', 'Oliver, look at this. There’s something carved here.'],
        );
        await E.play('hold', { target: [0.16, 0.68], r: 0.1, time: 2.2, prompt: 'Press and hold on the stone to brush away the ivy', glowColor: '#c8ffb0', moved: 'Gently…', coach: 'leo' });
        E.set({ carving: true });
        E.sfx('glow');
        E.face({ oliver: -1 });
        await T(
          'It was a symbol. A circle surrounded by several curved lines, with a narrow shape running through its centre. A strange warmth spread through Leo’s fingertips.',
          ['oliver', 'What’s so special about it?'],
          'He had seen that symbol before. Not on a wall, not in a book and not in a picture. He had seen it in his dreams, carved into the walls of the mysterious castle.',
          ['oliver', 'Leo? You look like you’ve just seen a ghost.'],
          async () => { E.sfx('voice'); E.setTint('#0a0820', 0.15); },
          ['voice', 'Leo…'],
          async () => { E.face({ leo: 1 }); E.mood({ leo: 'surprised' }); },
          ['leo', 'Did you hear that? Someone called my name.'],
          ['oliver', 'Nobody’s here.'],
          async () => { E.face({ leo: -1 }); E.set({ glimmer: true }, true); E.sfx('sparkle'); await wait(1.4); E.set({ glimmer: false }, true); E.setTint(null); },
          'For one brief moment, he thought he saw a tiny red glimmer at the centre of the symbol. He blinked. It was gone.',
          ['oliver', 'Come on. We’ve been standing here long enough. My stomach is beginning to complain.'],
          'He had spent years wondering why he felt different from everyone else. Now, for the first time, he had found something that seemed to know him.',
        );
      },
    ],
  });

  /* ---------- Chapter Two ---------- */

  C.push({
    id: 'ch2', label: 'Chapter Two', title: 'The Secret of Blackwood Manor',
    scenes: [
      async () => {
        E.bg('dream');
        E.cast({ leo: { x: 0.5, face: 1, mood: 'worried', alpha: 0.85 } });
        await T(
          'That night, his dream returned. The castle stood beneath a sky filled with dark clouds, and the red light shone from somewhere beyond its tallest tower.',
          'Leo tried to move towards it, but the ground felt strangely heavy, as though invisible hands were holding him back.',
          async () => E.sfx('voice'),
          ['voice', 'Leo…'],
          async () => { E.sfx('rumble'); E.shake(10, 1.2); await wait(1); E.flash('#ff4a3a', 0.9); await wait(0.4); },
        );
      },
      async () => {
        E.bg('school');
        E.cast({ oliver: { x: 0.62, face: -1, pose: 'raise' }, leo: { x: 0.3, face: 1 } });
        await T(
          'By the time he arrived at school, he had made up his mind. He was going back to Blackwood Manor.',
          'Oliver was waiting near the classroom entrance, trying unsuccessfully to balance an apple on his head.',
          async () => E.pose('oliver', 'stand'),
          ['oliver', 'Look at that! Perfect balance. I should join the circus.'],
          ['leo', 'You should join a classroom and pay attention.'],
          ['oliver', 'Good morning to you too. You look as though you spent the whole night wrestling with a mattress.'],
          ['leo', 'I couldn’t stop thinking about that building yesterday. And the symbol on the wall. I have seen it before.'],
          ['oliver', 'Where?'],
          ['leo', 'In my dream. It was on the walls of the castle I keep telling you about.'],
          ['oliver', 'So, let me get this straight. You dream about a strange castle, find a mysterious symbol on an abandoned building, and now you think the two are connected?'],
          ['leo', 'I know how it sounds.'],
          ['oliver', 'It sounds like the beginning of a very expensive adventure.'],
          ['leo', 'Are you coming back with me after school?'],
          ['oliver', 'Will there be treasure?'],
          ['leo', 'I don’t know.'],
          ['oliver', 'Secret passages?'],
          ['leo', 'Possibly.'],
          ['oliver', 'Ghosts?'],
          ['leo', 'Oliver!'],
          ['oliver', 'All right, all right. I’ll come. Someone has to make sure you don’t do anything foolish.'],
          async () => E.set({ tod: 'afternoon' }),
          'When the final bell rang, Leo was already waiting by the school gates. Oliver arrived a moment later, carrying a packet of biscuits.',
          ['oliver', 'I brought supplies.'],
          ['leo', 'Biscuits?'],
          ['oliver', 'Every great expedition needs provisions. I don’t intend to starve while searching for ancient treasure.'],
          ['leo', 'You really are impossible.'],
          ['oliver', 'Impossible, perhaps. Unprepared, never.'],
        );
      },
      async () => {
        E.bg('courtyard');
        E.cast({ leo: { x: 0.2, face: 1 }, oliver: { x: 0.08, face: 1 } });
        E.sfx('creak');
        await T(
          'Leo pushed the gate gently. It creaked loudly, making Oliver jump backwards.',
          ['oliver', 'Brilliant. Now the whole neighbourhood knows we’re here.'],
        );
        E.cast({ oliver: { follow: 'leo', followOff: -0.15 } }, true);
        let tried = false;
        await E.explore({
          walker: 'leo', prompt: 'Find a way inside',
          spots: [
            { id: 'fountain', x: 0.5, y: 0.76, label: 'Dry fountain', run: () => T('An old fountain stood in the centre, its basin dry and cracked.') },
            { id: 'lantern', x: 0.5, y: 0.26, label: 'Rusted lantern', walk: false, run: () => T('A rusted metal lantern hung above the entrance. It had not been lit for a very long time.') },
            {
              id: 'door', x: 0.5, y: 0.46, label: 'Main door', run: async () => {
                tried = true;
                E.sfx('knock');
                await T(['oliver', 'Locked. I suppose that means our adventure is over.'], 'Leo noticed, however, that the frame on the right side had begun to separate from the wall.');
              },
            },
            {
              id: 'frame', x: 0.635, y: 0.46, label: 'Loose frame', key: true, exit: true, when: () => tried, run: async () => {
                await T(['leo', 'Maybe not.']);
                E.sfx('creak');
                await T(
                  'He pushed against it carefully. The door groaned, shifted slightly and then opened just wide enough for someone to squeeze through.',
                  ['oliver', 'You know, normal people usually knock before entering somebody else’s house.'],
                  ['leo', 'Nobody lives here.'],
                  ['oliver', 'That is what makes it worse.'],
                );
              },
            },
          ],
        });
      },
      async () => {
        E.bg('hall');
        E.cast({ leo: { x: 0.36, face: 1 }, oliver: { x: 0.18, face: 1 } });
        await T(
          'The air was cold and stale. A narrow hallway stretched ahead, its walls covered with faded wallpaper peeling away in long strips. A thick layer of dust covered almost everything.',
          async () => { E.sfx('hiss'); E.pose('oliver', 'scared'); await wait(0.4); E.pose('oliver', 'stand'); },
          ['oliver', 'Achoo!'],
          ['leo', 'Bless you.'],
          ['oliver', 'Thank you. I think this place has enough dust to bury a small village.'],
          ['leo', 'Someone must have lived here a long time ago.'],
          ['oliver', 'Well, unless the furniture moved in by itself, I would say so.'],
        );
      },
      async () => {
        E.bg('sitting');
        E.cast({ leo: { x: 0.45, face: 1 }, oliver: { x: 0.3, face: 1, follow: 'leo', followOff: -0.15 } });
        await E.explore({
          walker: 'leo', prompt: 'Look around the sitting room',
          spots: [
            { id: 'frames', x: 0.55, y: 0.3, label: 'Picture frames', run: () => T('Leo picked up one of the frames and wiped away the dust. There was no photograph inside, only a faded outline where a picture had once rested.', ['leo', 'Whoever lived here must have left in a hurry.']) },
            { id: 'clock', x: 0.79, y: 0.31, label: 'Brass clock', run: () => T('A small brass clock had stopped working.', ['oliver', 'Or perhaps they were expecting visitors and forgot to tidy up.']) },
            { id: 'sofa', x: 0.22, y: 0.68, label: 'Broken sofa', run: () => T('A broken sofa rested against one wall. A spring poked through the faded cushions.') },
            { id: 'study', x: 0.93, y: 0.44, label: 'Narrow doorway', exit: true, run: () => T(['leo', 'Let’s see what’s in there.']) },
          ],
        });
      },
      async () => {
        E.bg('study');
        E.cast({ leo: { x: 0.38, face: 1 }, oliver: { x: 0.64, face: -1 } });
        const seen = {};
        await E.explore({
          walker: 'leo', prompt: 'Search the study',
          until: () => seen.drawing && Object.keys(seen).length >= 3,
          spots: [
            { id: 'book', x: 0.15, y: 0.3, label: 'Dusty books', run: async () => { seen.book = true; E.sfx('hiss'); await T(['leo', 'Careful!'], ['oliver', 'What? I was only trying to read the title.'], ['leo', 'Without breathing in half the building?'], ['oliver', 'I can’t make it out. Something about experiments, perhaps.']); } },
            { id: 'jars', x: 0.12, y: 0.38, label: 'Glass containers', run: async () => { seen.jars = true; await T(['oliver', 'Do you think these were used for experiments?'], ['leo', 'I think so. Look at all these notes.']); } },
            { id: 'brass', x: 0.78, y: 0.5, label: 'Brass instrument', run: async () => { seen.brass = true; await T('A brass instrument with several rotating rings. One page beside it showed lines extending from a small stone, as though someone had tried to record the movement of energy.'); } },
            { id: 'crystals', x: 0.32, y: 0.53, label: 'Box of crystals', run: async () => { seen.crystals = true; E.sfx('sparkle'); await T('A wooden box filled with pieces of coloured crystal.'); } },
            {
              id: 'drawing', x: 0.5, y: 0.55, label: 'A drawing', key: true, run: async () => {
                seen.drawing = true;
                E.sfx('page');
                await T(
                  'One drawing caught his attention. It was a circle surrounded by curved lines, with a narrow shape running through its centre.',
                  ['leo', 'Oliver, come and look at this. That’s the symbol.'],
                  ['oliver', 'The one from the wall?'],
                  ['leo', 'Yes. Look at it.'],
                  ['oliver', 'Do you think this person was studying the symbol?'],
                  ['leo', 'It looks like it. I don’t think this was an ordinary laboratory. Some of these look like the symbol outside. And the one I saw in my dream.'],
                );
              },
            },
          ],
        });
        E.music(null);
        E.sfx('creak');
        await wait(0.3);
        E.sfx('tick');
        E.mood({ leo: 'surprised', oliver: 'scared' });
        await T(
          'A faint sound came from somewhere beyond the study. A soft scraping noise, followed by a quiet click.',
          ['oliver', 'Please tell me that was you.'],
          ['leo', 'Perhaps it’s a mouse.'],
          ['oliver', 'That mouse had better be the size of a biscuit.'],
          ['leo', 'Let’s look upstairs.'],
          ['oliver', 'Are you serious?'],
          ['leo', 'We came here to investigate.'],
          ['oliver', 'Yes, but I thought we would investigate from a safe distance.'],
        );
      },
      async () => {
        E.bg('manorBedroom');
        E.cast({ leo: { x: 0.3, face: 1 }, oliver: { x: 0.14, face: 1 } });
        await T(
          'Upstairs, nothing seemed unusual until Leo entered the last bedroom. Above the fireplace, someone had drawn a collection of symbols directly onto the plaster.',
          ['leo', 'Oliver. Look at these.'],
          ['oliver', 'There are six of them. Do you think they’re connected?'],
          ['leo', 'I think so.'],
          ['oliver', 'Connected to what?'],
          ['leo', 'I wish I knew.'],
          'One resembled a ring, another looked like a narrow blade, and one had the unmistakable shape of the symbol he had discovered outside. He felt the same strange warmth in his fingers.',
        );
        E.journal('symbols', 'The six symbols');
        await E.play('pick', {
          q: 'Leo raises his hand towards one of them. Which is the symbol from the wall outside?',
          options: ['ring', 'sword', 'ruby', 'crown', 'watch', 'leafcurl'], answer: 'ruby',
          prompt: 'Choose the symbol from the gate', wrong: 'No… not that one.', hint: 'Look for the circle with curved lines and a narrow shape through its centre.',
        });
        E.set({ warm: 0.8 }, true);
        E.sfx('rumble');
        E.shake(4, 0.6);
        await T(['leo', 'Did you feel that?'], ['oliver', 'Feel what?']);
        E.sfx('snap');
        await wait(0.3);
        E.sfx('grind');
        E.shake(5, 1.4);
        E.mood({ oliver: 'scared' });
        E.pose('oliver', 'scared');
        await T(['oliver', 'Tell me that isn’t happening.']);
        await wait(0.8);
        E.set({ open: true, warm: null });
        E.sfx('rumble');
        await T(
          'With a deep groan, part of the wall slowly moved aside, revealing a dark opening. A narrow staircase descended into darkness.',
          ['oliver', 'Well, I’ll be…'],
          'He had seen this place before, in his dream, just before the red light filled the castle and the mysterious voice called his name.',
          ['oliver', 'Leo, I think we should go.'],
          'But somewhere below them, a faint red glow appeared and disappeared, like a tiny star struggling to shine through the darkness.',
        );
      },
    ],
  });

  /* ---------- Chapter Three ---------- */

  C.push({
    id: 'ch3', label: 'Chapter Three', title: 'The Hidden Chamber',
    scenes: [
      async () => {
        E.bg('stairs');
        E.cast({ leo: { x: 0.42, face: 1, y: 0.8 }, oliver: { x: 0.6, face: -1, y: 0.8 } });
        await T(
          ['oliver', 'After you. You discovered the door, so I think you should have the honour of discovering whatever eats people down there.'],
          ['leo', 'You were the one who brought biscuits for an adventure. I thought you were supposed to be brave.'],
          ['oliver', 'I am brave. I am simply not interested in becoming someone’s underground lunch.'],
          ['leo', 'We’ve come this far. We can’t turn back now.'],
          ['oliver', 'Famous last words. If we disappear, I want it recorded that I was against this from the beginning.'],
          async () => { E.sfx('step'); await wait(0.3); E.sfx('drip'); },
          'Their footsteps echoed through the passage, while the air grew colder with every step. Somewhere beneath them, water dripped steadily.',
          ['leo', 'Did you feel that? The wall. It almost felt as if something moved beneath it.'],
          ['oliver', 'Perhaps the house is settling. Old buildings make strange noises, you know. At least, that’s what people say when they don’t want to investigate strange noises.'],
        );
      },
      async () => {
        E.bg('chamber', { rubyGlow: 0.15 });
        E.cast({ leo: { x: 0.3, face: 1 }, oliver: { x: 0.14, face: 1 } });
        await T(
          'Beyond a heavy stone door lay a chamber so enormous that Leo could hardly believe it existed beneath the old manor.',
          ['oliver', 'This is incredible. Who builds a room like this beneath a house?'],
          ['leo', 'Someone who doesn’t want people finding it.'],
          ['oliver', 'Brilliant observation, Sherlock. I suppose that’s why they hid the staircase behind a secret door.'],
          ['oliver', 'Now that is what I call treasure. We could be looking at something worth a fortune.'],
          ['leo', 'Don’t touch it.'],
          ['oliver', 'I wasn’t going to. I may enjoy adventures, but I’m not completely foolish.'],
        );
        E.cast({ oliver: { follow: 'leo', followOff: -0.16 } }, true);
        let read = false;
        await E.explore({
          walker: 'leo', prompt: 'Look around the chamber',
          spots: [
            { id: 'shelf', x: 0.12, y: 0.3, label: 'Stone shelves', run: () => T('Metal containers, broken instruments, carved boxes and objects whose purpose Leo could not begin to guess.') },
            {
              id: 'inscr', x: 0.5, y: 0.17, label: 'Inscription', walk: false, run: async () => {
                read = true;
                await T(
                  ['oliver', 'Leo, look at this!'],
                  'Beneath the worn writing were six symbols arranged in a circle. The symbol resembling the ruby was carved more deeply than the others, as though someone had wanted to make certain it would never be forgotten.',
                  ['oliver', 'I wish I could read this. It might tell us who owned the place, or why someone decided to build a secret room underneath it.'],
                  async () => E.sfx('voice'),
                  ['leo', 'Did you say something?'],
                  ['oliver', 'No. Why?'],
                  ['leo', 'Nothing. I thought I heard a voice.'],
                  ['oliver', 'Leo, if the walls start talking, I think we should consider leaving.'],
                );
              },
            },
            { id: 'pillar', x: 0.88, y: 0.4, label: 'Pillars', run: () => T('Thick stone pillars rose like the trunks of ancient trees. Everything seemed to point towards the centre, from the pillars to the markings carved into the floor.') },
            {
              id: 'ruby', x: 0.5, y: 0.6, label: 'The pedestal', exit: true, when: () => read, run: async () => {
                E.sfx('rumble');
                E.shake(3, 1);
                await wait(0.6);
                E.sfx('glow');
                await E.tween(E.o(), 'rubyGlow', 1.1, 2);
                await T(
                  'The ruby began to glow. A deep red shimmer spread across its surface, until the gemstone looked like a tiny star resting on the pedestal.',
                  ['oliver', 'Leo. Please tell me you can see that.'],
                  ['leo', 'I can see it.'],
                  ['oliver', 'Good. I was beginning to think the biscuits had gone bad.'],
                );
              },
            },
          ],
        });
        await E.move('leo', 0.42, 0.8);
        E.face({ leo: 1 });
        await T(
          ['oliver', 'Don’t touch it. Remember what happened in those adventure films when someone touches an ancient object? Usually, something explodes, a monster wakes up or the floor disappears.'],
          'He knew Oliver was right, yet the strange pull was almost impossible to resist.',
        );
        let c = await E.choice(['Reach for the ruby', 'Step back'], { q: 'Its surface shimmered as if a tiny flame were burning inside it.' });
        if (c === 1) {
          await E.move('leo', 0.36, 0.5, { noFace: true });
          await T(['oliver', 'Thank you.'], 'But the pull did not fade. It was as though an invisible thread had been tied around him and was gently drawing him towards the stone.');
          await E.move('leo', 0.42, 0.5);
        }
        await T(['leo', 'I just want to see it.'], ['oliver', 'Leo, I’m serious. We don’t know what that thing is.']);
        E.pose('leo', 'reach');
        await E.play('hold', {
          target: [0.5, 0.72 - (E.W / E.H) * 0.144 - 10 / E.H], r: 0.1, time: 2.6, prompt: 'Reach out: press and hold on the ruby', moved: 'Leo hesitated…', coach: 'leo',
          onTick: (k) => E.set({ rubyGlow: 1.1 + k * 0.6 }, true), drawTarget: false,
        });
        E.sfx('flash');
        E.flash('#ff5a4a', 1);
        E.shake(10, 0.6);
        await E.fade(1, 0.5, '#ffffff');
      },
      async () => {
        E.bg('vision');
        E.cast({ leo: { x: 0.5, face: 1, y: 0.9, scale: 0.9 } });
        E.setFade(1, '#ffffff');
        E.fade(0, 1.2);
        await T(
          'Leo found himself standing on a hill overlooking a magnificent kingdom. Towers of pale stone rose above shining buildings, while rivers wound through the green valleys below.',
          'It was more beautiful than anything Leo had ever imagined.',
        );
        E.sfx('thunder');
        E.music('doom');
        E.flash('#20102a', 0.8);
        E.set({ dark: true });
        E.shake(8, 1);
        E.mood({ leo: 'scared' });
        await T(
          'Then the sky darkened. Far beyond the city, dark shapes moved across the hills, spreading like a stain across a beautiful painting. Flashes of dark energy struck the kingdom’s outer walls.',
          ['leo', 'What is happening?'],
          async () => { E.set({ light: true }, true); E.sfx('glow'); },
          'In the great hall, a brilliant red light appeared above a stone platform. The light seemed to recognise him, and for an instant he felt he was standing inside the scene.',
          async () => { E.sfx('rumble'); E.shake(10, 0.8); await wait(0.6); E.music(null); E.sfx('voice'); },
          ['voice', 'The light must never fall into the hands of darkness.'],
          async () => E.journal('warning', 'The voice in the vision'),
          ['leo', 'Wait! What does it mean?'],
        );
        E.sfx('flash');
        await E.fade(1, 0.6, '#ffffff');
      },
      async () => {
        E.bg('chamber', { ruby: false, dark: true });
        E.cast({ leo: { x: 0.44, face: 1, pose: 'lie', y: 0.76 }, oliver: { x: 0.62, face: -1, pose: 'kneel', mood: 'scared' } });
        E.setFade(1, '#ffffff');
        E.fade(0, 0.8);
        await T(
          ['oliver', 'Leo! Are you all right? You just disappeared into that light, and then you fell like a sack of potatoes.'],
          async () => { E.cast({ leo: { pose: 'kneel', y: 0.73 } }, true); await wait(0.3); },
          ['leo', 'Where is it? The ruby. It was right there.'],
          ['oliver', 'I don’t know. One moment it was glowing, and the next there was a flash bright enough to blind a dragon.'],
          'Leo looked down at his hands. His right palm was closed tightly. Slowly, he opened it.',
          async () => { E.cast({ leo: { pose: 'hold', ruby: true, rubyGlow: 0.5 } }, true); E.sfx('glow'); E.journal('ruby', 'The Magic Ruby'); await wait(0.6); },
          'The ruby rested in the centre of his palm, its surface carrying a faint red glow that pulsed gently like a heartbeat.',
          ['oliver', 'That’s impossible.'],
          ['leo', 'I saw something. A kingdom. It was beautiful, but it was being attacked by something dark. There were people trying to protect it, and then I heard a voice.'],
          ['oliver', 'What did the voice say?'],
          ['leo', 'It said the light must never fall into the hands of darkness.'],
          ['oliver', 'I don’t know about you, but I think we’ve had enough exploring for one day. We can come back when we have an adult, a map and possibly a professional monster hunter.'],
          async () => { E.cast({ leo: { pose: 'stand' }, oliver: { pose: 'stand', mood: 'calm' } }, true); await both(E.move('leo', -0.2, 2.2), E.move('oliver', -0.1, 2)); },
          async () => { E.set({ firstGlow: 0.9 }, true); E.sfx('sparkle'); await wait(1.2); E.set({ firstGlow: 0 }, true); },
          'Neither noticed a faint shimmer spreading across the ancient inscription behind them. The first of the six symbols glowed briefly before returning to darkness.',
          'Far beyond Blackwood Manor, something stirred in a place neither boy could imagine.',
        );
      },
    ],
  });

  MR.journalDefs.push({ cat: 'who', key: 'ruby', art: 'ruby', name: 'The Magic Ruby', text: 'About the size of a large plum, with a flame trapped beneath crystal. It was hidden beneath Blackwood Manor for centuries, until it chose Leo.' });
  /* ---------- Small props drawn in the scenes (100 units ≈ a child) ---------- */

  const U = MR.util;
  const A = MR.art;
  const PROPS = {
    gem(g, t, a) { A.drawRuby(g, 0, -6, 6, { t, glow: a.glow == null ? 0.3 : a.glow }); },
    pencil(g, t, a) { A.drawPencil(g, 0, -1.5, 18, a.tilt || 0.04); },
    shyleaf(g, t, a) {
      const f = a.fold || 0;
      g.strokeStyle = '#3a6a2a'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -14); g.stroke();
      for (const s of [-1, 1]) {
        g.save(); g.translate(0, -12); g.rotate(s * (1.15 - f * 1.0));
        U.ellipse(g, 0, -17, 8, 18); A.fillStroke(g, '#8a4ab8', 1.2);
        g.strokeStyle = 'rgba(255,220,255,0.45)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -32); g.stroke();
        g.restore();
      }
    },
    fruitTree(g, t) {
      g.fillStyle = '#6a4a34'; g.fillRect(-3, -46, 6, 46);
      U.ellipse(g, 0, -54, 26, 16); A.fillStroke(g, '#4a9a4a', 1.2);
      for (let i = 0; i < 4; i++) {
        const x = -15 + i * 10;
        const y = -76 + Math.sin(t * 2 + i * 1.7) * 3;
        U.glow(g, x, y, 10, '#ffe08a', 0.8);
        g.beginPath(); g.arc(x, y, 3.2, 0, U.TAU); g.fillStyle = '#fff2b0'; g.fill();
      }
    },
    berries(g, t) {
      U.ellipse(g, 0, -12, 22, 13); A.fillStroke(g, '#2f6a3a', 1.2);
      const r = U.seeded(5);
      for (let i = 0; i < 14; i++) {
        const x = (r() - 0.5) * 34;
        const y = -12 + (r() - 0.5) * 16;
        U.glow(g, x, y, 5, '#6ab8ff', 0.5 + 0.3 * Math.sin(t * 2 + i));
        g.beginPath(); g.arc(x, y, 2.2, 0, U.TAU); g.fillStyle = '#4a8ae8'; g.fill();
      }
    },
    flowerBush(g) {
      U.ellipse(g, 0, -14, 24, 15); A.fillStroke(g, '#3a7a3a', 1.2);
      const r = U.seeded(9);
      for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((r() - 0.5) * 36, -14 + (r() - 0.5) * 18, 2.6, 0, U.TAU); g.fillStyle = '#ff9ad0'; g.fill(); }
    },
    yellowFlower(g, t) {
      g.strokeStyle = '#3a6a2a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -26); g.stroke();
      const k = 0.5 + 0.5 * Math.sin(t * 1.6);
      for (let i = 0; i < 7; i++) {
        g.save(); g.translate(0, -28); g.rotate((i / 7) * U.TAU);
        U.ellipse(g, 0, -4 - k * 4, 3, 4 + k * 3); g.fillStyle = '#ffd23a'; g.fill();
        g.restore();
      }
      g.beginPath(); g.arc(0, -28, 3, 0, U.TAU); g.fillStyle = '#c9842a'; g.fill();
    },
    tower(g, t) {
      // A distant tower above the trees, faint lights around its upper windows
      g.fillStyle = U.rgba('#3a4a5a', 0.25);
      U.ellipse(g, 0, -10, 40, 14); g.fill();
      g.fillStyle = '#9a9080'; g.fillRect(-7, -130, 14, 122);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(2, -130, 5, 122);
      g.fillStyle = '#8a8070'; g.fillRect(-10, -136, 20, 8);
      g.beginPath(); g.moveTo(-11, -136); g.lineTo(0, -170); g.lineTo(11, -136); g.fillStyle = '#4a4a72'; g.fill();
      for (let i = 0; i < 3; i++) {
        const y = -120 + i * 24;
        g.fillStyle = '#ffd98a'; g.fillRect(-2, y, 4, 7);
        U.glow(g, 0, y + 3, 9, '#ffd36b', 0.5 + 0.3 * Math.sin(t * 2 + i));
      }
      U.glow(g, 0, -170, 10, '#ffd36b', 0.6 + 0.3 * Math.sin(t * 3));
      U.ellipse(g, -16, -14, 22, 14); g.fillStyle = '#3a6a3a'; g.fill();
      U.ellipse(g, 16, -12, 20, 12); g.fillStyle = '#4a7a3a'; g.fill();
    },
    cloud(g, t, a) {
      const k = a.k == null ? 1 : a.k;
      for (let i = 0; i < 7; i++) U.glow(g, (i - 3) * 22, Math.sin(t * 0.7 + i) * 3, 40, '#12061c', 0.55 * k);
      for (let i = 0; i < 3; i++) U.glow(g, (i - 1) * 30, 4, 12, '#7a2ad0', 0.25 * k * (0.5 + 0.5 * Math.sin(t * 3 + i)));
    },
    arch(g, t) {
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = U.rgba('#ffe8b0', 0.5 - i * 0.12);
        g.lineWidth = 3;
        U.ellipse(g, 0, -40, 18 + i * 4, 40 + i * 4);
        g.stroke();
      }
      U.glow(g, 0, -40, 50, '#ffe8b0', 0.35 + 0.1 * Math.sin(t * 2));
    },
  };
  const prop = (kind, p) => Object.assign({ kind: 'prop', draw: PROPS[kind], noShadow: true }, p);
  MR.S.PROPS = PROPS;
  MR.S.prop = prop;

  // Keep a creature drifting between two values until the scene moves on.
  function drift(id, key, a, b, dur) {
    const act = E.actor(id);
    if (!act) return;
    const token = (act.driftToken = Math.random());
    (async () => {
      try {
        while (E.actor(id) === act && act.driftToken === token) {
          await E.tween(act, key, b, dur, U.easeInOut);
          await E.tween(act, key, a, dur, U.easeInOut);
        }
      } catch (e) { /* the scene ended */ }
    })();
  }
  MR.S.drift = drift;

  MR.journalDefs.push(
    { cat: 'who', key: 'stranger', name: 'The stranger', text: 'Tall and slender, in a dark grey coat that seems almost black. He came to Ashbourne the night the Ruby woke, and he sent word to someone far more dangerous.' },
    { cat: 'who', key: 'alaric', name: 'Professor Alaric', text: 'An elderly scholar of ancient history, forgotten languages and objects whose origins have been lost to time. He knows the way to Eldoria.' },
    { cat: 'who', key: 'librarian', name: 'The librarian', text: 'She wears silver-framed glasses and has the serious expression of someone who has spent many years reminding people to keep their voices down.' },
    { cat: 'who', key: 'pip', name: 'Pip', text: 'No bigger than a house cat, with soft green fur, long ears and wings far too small for him. He talks a great deal, and he remembers the Ruby’s light from somewhere.' },
    { cat: 'text', key: 'courage', name: 'Professor Alaric on courage', text: 'Courage is not the absence of fear. It is knowing when to keep walking despite it. Being brave does not mean you never feel frightened. It means you do not allow fear to make every decision for you.' },
  );
  MR.wonderDefs = [
    { key: 'wdeer', name: 'The winged deer' },
    { key: 'lanterns', name: 'The lantern creatures' },
    { key: 'butterfly', name: 'The golden butterfly' },
    { key: 'fish', name: 'The flying fish of the singing river' },
    { key: 'shyleaf', name: 'The shy purple leaves' },
    { key: 'fruit', name: 'The floating fruit' },
    { key: 'carriage', name: 'The floating carriages' },
    { key: 'stag', name: 'The horse with the antlers of a stag' },
  ];

  /* ---------- Chapter Four ---------- */

  C.push({
    id: 'ch4', label: 'Chapter Four', title: 'The First Sign of Magic',
    scenes: [
      async () => {
        E.bg('street', { tod: 'evening' });
        E.cast({ leo: { x: 0.36, face: 1 }, oliver: { x: 0.6, face: -1 } });
        await T(
          'By the time Leo and Oliver climbed out of the hidden staircase, the afternoon had begun to fade. Every few moments, Leo reached into his pocket to make certain the ruby was still there, and each time a faint warmth spread through his hand.',
          ['oliver', 'You know, most people come out of an abandoned house carrying an old photograph or a dusty book. You have managed to come away with a mysterious gemstone that glows, disappears and gives people strange visions.'],
          ['oliver', 'I would say you have won the prize for the most unusual afternoon.'],
          ['leo', 'Keep your voice down. We don’t know who might be listening.'],
          ['oliver', 'Who would be listening? The rats? If there are any rats in that place, they probably know more about the secret chamber than we do.'],
          ['oliver', 'Are you going to tell anyone what happened?'],
          ['leo', 'Not yet. My parents would never believe me, and I don’t even understand it myself.'],
          ['oliver', 'Well, my parents will certainly notice that I’ve been out for hours. I might tell them I was helping you with a school project, although I’m not sure they will believe that either.'],
          ['oliver', 'Next time, let’s investigate somewhere with a clock and a proper exit.'],
          'They parted at the corner where their usual routes home divided.',
          ['oliver', 'And whatever you do, don’t wake up any more ancient objects tonight. One adventure at a time, please.'],
        );
        await both(E.move('oliver', -0.2, 2.2), wait(0.6).then(() => E.move('leo', 1.2, 3)));
        await T('The gemstone felt heavier than it had in the chamber, although he knew that was impossible. The more he thought about it, the more certain he became that his life would never be quite the same.');
      },
      async () => {
        E.bg('kitchen', { tod: 'evening' });
        E.cast({ mum: { x: 0.74, face: -1, pose: 'hold' } });
        await enter('leo', { x: -0.15, face: 1 }, 0.4, 1.4);
        E.pose('mum', 'stand');
        await T(['mum', 'There you are, young man. I was beginning to wonder whether you had forgotten the way home. Where have you been all afternoon?']);
        const c = await E.choice(['“I was with Oliver.”', 'Tell her about the ruby'], { q: 'Leo paused, trying to find an answer that sounded convincing.' });
        if (c === 1) {
          await T('Yet how could he explain a gemstone that had shown him a kingdom under attack, then somehow moved from a stone pedestal into his hand? It sounded ridiculous, even to him.');
        }
        await T(
          ['leo', 'I was with Oliver. We went for a walk and lost track of time.'],
          async () => E.pose('mum', 'arms'),
          ['mum', 'A walk? You seem to have walked through half the countryside. What happened to your clothes?'],
          ['leo', 'Nothing, Mum. We took a shortcut through some bushes, and the path was muddy.'],
          ['mum', 'Well, go upstairs and wash your hands. Dinner will be ready soon, and I don’t want you bringing all that dirt into the house.'],
        );
        await E.move('leo', -0.2, 1.2);
      },
      async () => {
        E.bg('bedroom', { tod: 'evening', lamp: 0 });
        E.cast({ leo: { x: 0.2, face: 1 }, gem: prop('gem', { x: 0.66, y: 0.56, hidden: true, glow: 0.05 }) });
        E.sfx('creak');
        await T('Once inside his bedroom, he closed the door and leaned against it, letting out a long breath.');
        await E.move('leo', 0.55, 1.4);
        E.actor('gem').hidden = false;
        E.sfx('tap');
        await T(
          'He placed the ruby carefully on his desk, where the fading daylight from the window fell across its polished surface. For several seconds, nothing happened. The gemstone looked like an ordinary precious stone, beautiful but harmless.',
        );
        const gem = E.actor('gem');
        await E.play('hold', {
          target: [0.66, 0.56 - (6 * E.kidH) / 100 / E.H], r: 0.07, time: 1.2, prompt: 'Reach out and touch the ruby with one finger',
          onTick: (k) => { gem.glow = 0.05 + k * 0.9; }, drawTarget: false, coach: 'leo',
        });
        E.sfx('glow');
        gem.glow = 1;
        await T('A soft red glow appeared beneath his fingertip.');
        gem.glow = 0.05;
        E.sfx('fizzle');
        await T(
          'Leo quickly pulled his hand away, and the light disappeared. He touched it again, this time with greater caution. The same glow returned, spreading across the ruby like a tiny flame beneath a sheet of glass.',
          async () => { gem.glow = 0.9; E.sfx('glow'); await wait(0.8); },
          ['leo', 'That’s impossible.'],
          async () => { gem.glow = 0.05; E.sfx('knock'); await wait(0.2); E.sfx('knock'); E.mood({ leo: 'surprised' }); },
          ['mum', 'Leo? Are you all right in there?'],
          ['leo', 'Yes, Mum! I’m just changing!'],
          ['mum', 'Then hurry up. Dinner is almost ready.'],
        );
        E.mood({ leo: 'worried' });
        E.actor('gem').hidden = true;
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.2 });
        await E.explore({
          walker: 'leo', prompt: 'Hide the ruby, quickly!',
          spots: [{ id: 'drawer', x: 0.87, y: 0.6, label: 'The drawer', key: true, exit: true, run: async () => { E.sfx('creak'); E.pose('leo', 'stand', { ruby: false }); await T('Leo slipped the gemstone into the drawer and pushed it beneath a pile of old notebooks.'); } }],
        });
      },
      async () => {
        E.bg('kitchen', { tod: 'evening' });
        E.cast({ dad: { x: 0.24, face: 1 }, mum: { x: 0.8, face: -1 }, leo: { x: 0.52, face: -1, mood: 'worried' } });
        await T(
          'At dinner, he struggled to concentrate. His father, Daniel, was talking about a problem at work, while Sarah discussed a neighbour who had recently moved into the next street. Leo’s attention kept drifting towards the stairs.',
          ['dad', 'Leo, did you hear what I said?'],
          async () => E.mood({ leo: 'surprised' }),
          ['leo', 'Sorry, Dad. What was that?'],
          ['dad', 'I asked whether you had finished the book you borrowed from the library. You said you wanted to read it before the end of the week.'],
          ['leo', 'Oh, yes. I’m nearly finished.'],
          ['dad', 'Nearly finished? You brought it home several days ago, and I haven’t seen you open it once.'],
          ['leo', 'I’ve been busy.'],
          async () => E.mood({ dad: 'happy' }),
          ['dad', 'Busy doing what? You aren’t running a secret business behind our backs, are you?'],
          ['leo', 'Of course not.'],
        );
      },
      async () => {
        E.bg('bedroom', { tod: 'night', lamp: 1 });
        E.cast({
          leo: { x: 0.24, face: 1 },
          gem: prop('gem', { x: 0.66, y: 0.56, hidden: true, glow: 0.4 }),
          pencil: prop('pencil', { x: 0.76, y: 0.56 }),
        });
        await T('When dinner was over, Leo returned upstairs. One of the notebooks was lying on the floor, and the drawer was slightly open, although he was certain he had closed it earlier.');
        await E.move('leo', 0.8, 1.6);
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 0.5 });
        E.set({ flicker: true }, true);
        E.sfx('fizzle');
        await wait(0.7);
        E.set({ flicker: false, lamp: 0 }, true);
        E.setTint('#02030c', 0.6);
        E.music(null);
        E.mood({ leo: 'scared' });
        await T('The moment his fingers closed around it, the bedroom light flickered twice before going out completely. The only light came from the faint red glow in his hand.');
        E.set({ lamp: 1, flicker: true }, true);
        E.setTint(null);
        await wait(0.6);
        E.set({ flicker: false }, true);
        E.music('mystery');
        await T(['leo', 'What is happening to me?']);
        E.pose('leo', 'stand', { ruby: false });
        E.actor('gem').hidden = false;
        await E.move('leo', 0.46, 1, { noFace: true });
        E.face({ leo: 1 });
        // The pencil rolls off the edge
        const pen = E.actor('pencil');
        E.sfx('tick');
        await E.tween(pen, 'x', 0.93, 1.1);
        E.tween(pen, 'rot', 1.4, 0.3);
        await E.tween(pen, 'y', 0.78, 0.3);
        E.sfx('tap');
        await T('A pencil lying beside his notebook rolled towards the edge, paused for a moment and then dropped onto the floor. Before he could investigate, a book slid several inches across the surface.');
        await E.play('spot', { spots: [[0.88, 0.535]], count: 1, show: 2.2, kind: 'book', color: '#ff9a8a', prompt: 'Catch the book before it falls!', misses: 4, sfx: 'whoosh', hint: 'Tap the book the moment it starts to slide.' });
        E.actor('gem').glow = 0.9;
        E.fear = 0.4;
        await T(
          'He rushed forward and caught it. His heart was pounding now, and the ruby began glowing more brightly in response to his fear. Could the ruby be causing these things?',
          async () => { pen.rot = 0; pen.y = 0.56; pen.x = 0.76; E.actor('gem').glow = 0.4; },
          'He picked up the pencil, placed it carefully beside the book and moved several steps away. Nothing happened. Feeling slightly foolish, he approached the desk again, and the ruby’s glow grew stronger as excitement began to replace his fear.',
          ['leo', 'Move.'],
        );
        pen.hidden = true;
        await E.play('beam', {
          from: [0.66, 0.56 - (6 * E.kidH) / 100 / E.H], targets: [{ x: 0.76, y: 0.548, r: 0.06, kind: 'pencil' }], fear: 0.15,
          band: [0.42, 0.86], speed: 0.42, misses: 6, coach: 'leo',
          barks: { fizzle: 'Nothing…', burst: 'Whoa! Stop!', wide: 'The pencil. Look at the pencil.' },
          prompt: 'Stare at the pencil: press and hold on it, then let go in the gold.',
          hint: 'Hold your finger on the pencil until the ring reaches the gold, then let go. Too long and the light bursts.',
        });
        pen.hidden = false;
        pen.x = 0.8;
        await T(
          'For a moment, nothing happened. Then the pencil trembled, rolled a short distance and stopped. Leo’s mouth fell open, and he took another step backwards.',
          async () => E.move('leo', 0.42, 0.5, { noFace: true }),
          'He tried once more, concentrating as hard as he could.',
          ['leo', 'Move.'],
          async () => wait(1),
          'But the pencil remained where it was. Perhaps the movement had been an accident, or perhaps the desk had been tilted slightly.',
        );
        // The storm
        E.set({ tod: 'storm', storm: true });
        E.sfx('thunder');
        E.flash('#e8f0ff', 0.9);
        E.shake(8, 0.5);
        E.music('danger');
        E.fear = 0.85;
        E.actor('gem').glow = 1.6;
        E.set({ flicker: true }, true);
        E.mood({ leo: 'scared' });
        E.pose('leo', 'scared');
        await wait(0.4);
        for (let i = 0; i < 3; i++) { E.sfx('knock'); E.shake(3, 0.15); await wait(0.22); }
        await T(
          'A loud rumble of thunder. Rain struck the window, and lightning lit the room. Leo jumped, and the ruby blazed with a brilliant red light. The desk lamp flickered wildly, while the bedroom door rattled in its frame.',
          ['leo', 'Stop!'],
        );
        await E.play('breathe', {
          breaths: 3, prompt: 'Calm down. Hold to breathe in; let go to breathe out.',
        });
        E.fear = 0;
        E.set({ flicker: false }, true);
        E.actor('gem').glow = 0.25;
        E.pose('leo', 'stand');
        E.mood({ leo: 'worried' });
        E.music('mystery');
        await T(
          'As quickly as it had begun, the strange activity stopped. The ruby’s glow faded to a faint shimmer, the lamp steadied and the door became still.',
          'He could no longer pretend that the ruby was an ordinary stone. Something extraordinary was happening, and somehow, he was at the centre of it.',
          'He wrapped the gemstone in a piece of cloth and hid it in the drawer again. Perhaps the ruby was connected to something much bigger than he could imagine.',
        );
        await E.fade(1, 1);
      },
      async () => {
        E.bg('inn');
        E.cast({ stranger: { x: 0.5, face: 1, alpha: 0 } });
        E.setFade(1);
        E.fade(0, 1.2);
        E.sfx('creak');
        await T('Far away from Leo’s bedroom, a different kind of darkness was settling over Ashbourne. A black carriage rolled slowly into town and stopped outside a small inn near its edge.');
        await E.tween(E.actor('stranger'), 'alpha', 1, 1);
        E.sfx('step');
        await E.move('stranger', 0.34, 1.4);
        E.journal('stranger', 'The stranger');
        await T(
          'A man stepped down, carrying a narrow travelling case. He was tall and slender, dressed in a dark grey coat that seemed almost black beneath the evening sky. His face was pale, his expression unreadable.',
          'He had not come to Ashbourne for business or pleasure. Something had drawn him there, something that had stirred after centuries of silence.',
          async () => { E.face({ stranger: -1 }); await wait(0.6); },
          'Then he turned towards Blackwood Manor.',
          async () => { E.sfx('portal'); E.ring(E.W * 0.34, E.H * 0.6, '#ff6a5a', E.W * 0.9, 2.2, 2); await wait(1); },
          'A faint disturbance passed through the air, like a ripple spreading across a still pond. It was weak, but unmistakable. Somewhere in Ashbourne, an ancient magical force had awakened.',
          'A faint smile crossed his face, although there was nothing friendly about it. The ruby had been found.',
        );
        await E.move('stranger', 0.1, 1.2);
      },
      async () => {
        E.bg('innRoom');
        E.cast({ stranger: { x: 0.86, face: -1, pose: 'think' } });
        await T(
          'He locked the door, placed his travelling case on a table and opened its metal clasps. Within it lay a small black instrument with a glass surface and markings that seemed to shift whenever the light touched them.',
          async () => { E.pose('stranger', 'cast'); E.sfx('voice'); await wait(0.6); E.sfx('rumble'); E.shake(4, 1); E.vibrate(120); },
          'He spoke a few words in a language that had not been heard in Ashbourne for centuries. A thin line of red light appeared across the glass, and a deep vibration filled the room.',
          'The message would travel far beyond the human world, reaching someone whose interest in the ruby was far more dangerous than his own. Once that person received the news, there would be no turning back.',
          async () => E.pose('stranger', 'stand'),
          ['stranger', 'The ruby has awakened.'],
        );
        E.sfx('dark');
        await E.fade(1, 1.4);
      },
    ],
  });

  /* ---------- Chapter Five ---------- */

  C.push({
    id: 'ch5', label: 'Chapter Five', title: 'The Stranger at the Library',
    scenes: [
      async () => {
        E.bg('school');
        E.cast({ leo: { x: 0.36, face: 1, mood: 'worried' } });
        await T('The following morning, Leo arrived at school with the feeling that he had forgotten something important. He had hardly slept, and whenever he closed his eyes, he saw that distant kingdom surrounded by darkness.');
        await enter('oliver', { x: 1.1, face: -1, pose: 'hold' }, 0.6, 1);
        await T(
          ['oliver', 'You look as though you’ve been chased all night by a pack of wild dogs. What’s eating you?'],
          ['leo', 'I’m just thinking.'],
          ['oliver', 'That’s usually where your troubles begin. You think too much, then you find something strange, then we both end up in a place we shouldn’t be.'],
          async () => E.mood({ leo: 'calm' }),
          ['leo', 'We need to find out what those symbols mean. There must be something about them in the town library.'],
          ['oliver', 'A library? I was hoping for somewhere with fewer books and more adventure, but I suppose we can’t have everything.'],
          ['leo', 'Are you coming or not?'],
          async () => E.pose('oliver', 'shrug'),
          ['oliver', 'Of course, I’m coming. Someone has to make sure you don’t touch another mysterious object and turn yourself into a walking lamp.'],
        );
      },
      async () => {
        E.bg('library');
        E.cast({ librarian: { x: 0.77, face: -1 } });
        await T('Ashbourne’s town library stood near the old market square, a stone building with tall windows, a heavy wooden door and a clock above the entrance. Inside, the air smelled of old paper and polished wood.');
        E.cast({ leo: { x: -0.1, face: 1 }, oliver: { x: -0.25, face: 1 } }, true);
        await both(E.move('leo', 0.5, 1.6), E.move('oliver', 0.34, 1.6));
        E.journal('librarian', 'The librarian');
        await T(
          ['librarian', 'Can I help you?'],
          ['leo', 'We’re looking for information about the history of Ashbourne, especially some old symbols that we’ve discovered.'],
          async () => E.pose('librarian', 'point'),
          ['librarian', 'The local history section is over there. You may also find something useful in the archive shelves, but please don’t remove any books marked for reference without asking.'],
          async () => E.pose('librarian', 'stand'),
          ['leo', 'Thank you.'],
          async () => { E.move('librarian', 1.2, 2.2); await E.move('leo', 0.3, 0.8); E.face({ oliver: 1 }); },
          ['oliver', 'I hope she doesn’t expect us to whisper the whole afternoon. My throat isn’t built for that sort of punishment.'],
        );
        E.cast({ oliver: { follow: 'leo', followOff: -0.15 } }, true);
        const seen = {};
        await E.explore({
          walker: 'leo', prompt: 'Search the local history section', maxX: 0.6,
          spots: [
            { id: 'old', x: 0.18, y: 0.44, label: 'Local history', run: async () => { seen.old = true; await T('For nearly twenty minutes, they searched through books about Ashbourne’s earliest buildings, its former residents and the old railway station.'); } },
            {
              id: 'photo', x: 0.5, y: 0.44, label: 'Old photographs', run: async () => {
                seen.photo = true;
                E.sfx('page');
                await T(
                  ['oliver', 'Here. That could be Blackwood Manor.'],
                  ['leo', 'It is. Look at the entrance. That’s the same front door we went through.'],
                  'The property had once belonged to a wealthy family but had been abandoned many years earlier. There was no mention of unusual experiments or mysterious symbols.',
                  ['oliver', 'This isn’t getting us anywhere. We’ve been looking through books for ages, and all we’ve discovered is that Ashbourne used to have fewer cars.'],
                );
              },
            },
            {
              id: 'cabinet', x: 0.06, y: 0.56, label: 'A narrow cabinet', key: true, exit: true, when: () => seen.photo, run: async () => {
                E.sfx('creak');
                await T('Tucked into a corner behind a tall bookcase stood a narrow cabinet. Its wooden doors were slightly open, and several large volumes stood inside, their covers faded and dusty.');
              },
            },
          ],
        });
        await E.play('search', {
          rows: 4, perRow: 8, seed: 5, coach: 'leo',
          prompt: 'Slide your finger along the old volumes. Leo’s fingertips grow warm near the right one.',
          wrongLines: ['Not this one…', 'No. Just old accounts.', 'Hmm. Somewhere else.'],
        });
        await T(
          'He pulled out the thickest book. It had no title on its spine, and a strange circular marking had been pressed into its cracked leather cover. Leo’s breath caught in his throat.',
          ['leo', 'Oliver, come and see this.'],
          ['oliver', 'Please tell me you’ve found something interesting. I’m beginning to think these books are determined to bore us to death.'],
        );
        await E.play('reveal', { title: 'An untitled volume', lines: [], big: 'ruby', scribble: 7, need: 0.6, prompt: 'Brush the dust from the yellowed page' });
        E.cast({ leo: { pose: 'hold' } }, true);
        await T(
          'The symbol appeared halfway down the page, drawn in dark ink. A circle surrounded several curved lines, with a narrow shape running through the centre. Beneath it were several lines of writing in a language Leo could not recognise.',
          ['leo', 'That’s the one.'],
          ['oliver', 'No doubt about it. It’s the same symbol.'],
          'As he studied the drawings, a strange warmth spread through his fingertips. It reminded him of the moment he had touched the ruby.',
          ['leo', 'Do you think the person who wrote this knew about the ruby?'],
          ['oliver', 'Maybe. But how are we supposed to find out? We can’t exactly ask the book.'],
          ['oliver', 'Unless you’ve suddenly learned how to read ancient scribbles, we’re stuck.'],
        );
        E.cast({ alaric: { spec: 'alaricTown', x: 0.86, face: -1, pose: 'staff' } }, true);
        E.sfx('step');
        await T(['alaric', 'Perhaps I can help with that.', { name: 'A voice' }]);
        E.face({ leo: 1, oliver: 1 });
        E.mood({ leo: 'surprised', oliver: 'surprised' });
        E.cast({ oliver: { follow: null } }, true);
        await E.move('alaric', 0.6, 1, { pose: 'staff' });
        E.mood({ leo: 'calm', oliver: 'calm' });
        await T(
          'An elderly man stood a few steps away, holding a walking stick with a curved wooden handle. He was tall and slender, with neatly combed silver hair and a short white beard. His sharp eyes seemed to notice far more than an ordinary visitor would.',
          ['alaric', 'Where did you find that volume?', { name: 'The elderly man' }],
          ['leo', 'In there, sir. We were looking for information about some old symbols.'],
          ['alaric', 'May I see it?', { name: 'The elderly man' }],
          async () => { E.pose('leo', 'stand'); E.pose('alaric', 'hold'); await wait(0.8); },
          ['alaric', 'Where exactly did you see this marking?', { name: 'The elderly man' }],
          ['leo', 'At Blackwood Manor. We found it carved into a stone wall, and there were similar markings inside the building.'],
          ['alaric', 'Blackwood Manor? You have been inside that place?', { name: 'The elderly man' }],
          ['leo', 'A few days ago.'],
          async () => { E.pose('alaric', 'staff'); E.journal('alaric', 'Professor Alaric'); },
          ['alaric', 'My name is Professor Alaric. I have spent many years studying ancient history, forgotten languages and objects whose origins have been lost to time.'],
          ['alaric', 'I did not expect to find this symbol in a town library, especially not in the hands of two young boys.'],
          ['oliver', 'So, you know what it means?'],
          ['alaric', 'I know enough to understand that it should not be taken lightly. Tell me, did you discover anything else inside Blackwood Manor? Something unusual, perhaps hidden beneath the building?'],
        );
        const c = await E.choice(['Tell him about the ruby', 'Say nothing'], { q: 'Speaking about it to a stranger felt different.' });
        if (c === 1) {
          await T('Leo hesitated. But Oliver gave him a small nod, encouraging him to continue.');
        }
        await T(
          ['leo', 'We found a hidden staircase. It led to a chamber beneath the manor. There were strange objects and markings everywhere, and in the middle of the room was a red gemstone.'],
          ['alaric', 'A red gemstone? Describe it.'],
          ['leo', 'It was a ruby. Quite large, about the size of a plum. It was sitting on a stone stand, and it began to glow when I went near it.'],
          ['alaric', 'And what happened after that?'],
          ['leo', 'I touched it. There was a bright flash, and suddenly I saw a place I had never been before. It looked like a kingdom, but something terrible was happening.'],
          ['leo', 'Everything was surrounded by darkness, and I heard a voice saying, “The light must never fall into the hands of darkness.”'],
          async () => { E.mood({ alaric: 'worried' }); await wait(1); },
          ['alaric', 'You touched the ruby?'],
          ['leo', 'Yes, sir.'],
          ['alaric', 'Are you certain?'],
          ['leo', 'Of course, I’m certain. I wouldn’t make something like that up.'],
          ['alaric', 'Then the matter is more serious than I feared.'],
          ['oliver', 'Could someone please explain what is happening? Leo touched a gemstone, saw a strange kingdom and heard a voice. Why does that make you look as though you’ve just seen a ghost?'],
          ['alaric', 'Because, young man, some discoveries are best left undisturbed.'],
          ['alaric', 'There are secrets in this world that ordinary people know nothing about. Hidden histories, forgotten powers and places that cannot be found on any ordinary map. The world is far older and stranger than most people imagine.'],
          ['leo', 'Are you saying the place I saw was real?'],
          ['alaric', 'I am saying that what you experienced was not an ordinary dream. And the ruby you touched is connected to matters that began long before Ashbourne existed.'],
          ['leo', 'Then what is the ruby? And why did it show me that kingdom?'],
        );
        E.music('danger');
        E.face({ alaric: 1 });
        E.pose('alaric', 'think');
        await T(
          'Professor Alaric opened his mouth to answer, but suddenly stopped. He turned slightly, watching the reflection in the glass of a nearby cabinet.',
          ['leo', 'Professor? What is it?'],
          ['alaric', 'Nothing you need to concern yourself with. We should go.'],
          ['oliver', 'Go where? We haven’t even found out what the symbols mean.'],
        );
        await E.play('spot', {
          spots: [[0.15, 0.2], [0.5, 0.2], [0.85, 0.2]], count: 1, show: 1.5, kind: 'figure', color: '#3a4a5a', misses: 4,
          prompt: 'Someone is outside. Watch the windows…', hint: 'Keep your eyes on all three windows, and tap the figure the moment it appears.',
        });
        E.face({ oliver: -1 });
        await T(
          'A figure stood outside the library, wearing a dark coat and facing the building. Leo had the uncomfortable feeling that he was watching them.',
          ['leo', 'Oliver, look at the entrance.'],
          async () => { await wait(0.5); E.face({ oliver: 1 }); },
          ['oliver', 'What am I supposed to be looking at?'],
          'There was no sign of the stranger. Perhaps the person had simply walked away, but the uneasy feeling in Leo’s stomach refused to disappear.',
          async () => { E.face({ alaric: -1 }); E.pose('alaric', 'staff'); await E.move('alaric', 0.5, 0.6, { pose: 'staff' }); },
          ['alaric', 'Listen carefully. I will answer your questions, but not here. We have already spent too long in this place.'],
          ['leo', 'Why? Who are we hiding from?'],
          ['alaric', 'You have awakened something that should have remained hidden. We must leave this place.'],
          'The strange symbols seemed to stare back at him from the faded page. He had wanted answers, but now he was beginning to understand that some questions could lead to dangers he had never imagined.',
        );
      },
    ],
  });

  /* ---------- Chapter Six ---------- */

  C.push({
    id: 'ch6', label: 'Chapter Six', title: 'The Gateway to Eldoria',
    scenes: [
      async () => {
        E.bg('oldroad', { tod: 'late', cam: 1.3 });
        E.cast({ alaric: { spec: 'alaricTown', x: 1.55, face: 1, pose: 'staff' }, oliver: { x: 1.38, face: 1 }, leo: { x: 1.46, face: 1 } });
        E.camFollow = 'leo';
        await T(
          'The elderly man walked quickly despite his age, keeping his long coat close around him while glancing occasionally over his shoulder.',
          ['oliver', 'Professor, when you said someone was watching us, did you mean that strange fellow near the entrance?'],
          ['alaric', 'I mean that we are no longer dealing with an ordinary mystery, young man. Whoever is searching for the ruby may already know that it has been found.'],
          'Leo felt the gemstone inside his pocket grow warm.',
          ['leo', 'Are we in danger?'],
          ['alaric', 'Danger has a habit of finding those who carry things worth stealing. And the ruby is far more valuable than you can imagine.'],
          ['oliver', 'That is not exactly comforting, Professor. If you have a more cheerful version, I would be happy to hear it.'],
          async () => E.mood({ alaric: 'happy' }),
          ['alaric', 'Courage is not the absence of fear, Oliver. It is knowing when to keep walking despite it.'],
          async () => { E.mood({ alaric: 'calm' }); E.journal('courage', 'Professor Alaric on courage'); },
          ['oliver', 'That sounds like something written on the wall of a school assembly hall. Still, I suppose it will have to do.'],
        );
        await both(E.move('alaric', 2.1, 2.4, { pose: 'staff' }), E.move('leo', 2.0, 2.4), E.move('oliver', 1.9, 2.4));
        await T(
          ['leo', 'Where are we going?'],
          ['alaric', 'To a place most people in Ashbourne have forgotten. And even those who remember it would never suspect what lies beyond.'],
        );
        await both(E.move('alaric', 3.2, 2.4), E.move('leo', 3.1, 2.4), E.move('oliver', 3.0, 2.4));
        E.camFollow = null;
      },
      async () => {
        E.bg('footpath');
        E.cast({ alaric: { spec: 'alaricTown', x: 0.58, face: 1, pose: 'staff' }, leo: { x: 0.42, face: 1 }, oliver: { x: 0.26, face: 1 } });
        await T(
          'The professor led them past the station and along a narrow footpath beside a line of trees. The town gradually disappeared behind them, replaced by the rustling of leaves and the distant call of birds.',
          ['oliver', 'I hope this place has a proper entrance. I am not particularly fond of mysterious holes in the ground.'],
          ['alaric', 'You have already climbed through a hidden passage beneath Blackwood Manor. I would have thought you were becoming accustomed to them.'],
          ['oliver', 'That was different. We had no idea what we were getting into. Besides, I have learnt my lesson. From now on, I intend to investigate mysterious places only after a full meal.'],
          'Leo almost laughed, but the ruby was growing warmer with every step, as though someone had placed a small fire against his leg.',
        );
        await both(E.move('alaric', 1.2, 2.4), E.move('leo', 1.1, 2.4), E.move('oliver', 1.0, 2.4));
      },
      async () => {
        E.bg('oak', { gate: 0 });
        E.cast({ alaric: { spec: 'alaricTown', x: 0.62, face: -1, pose: 'staff' }, leo: { x: 0.3, face: 1 }, oliver: { x: 0.14, face: 1 } });
        await T(
          'Alaric stopped beside a large, ancient oak tree. Its thick branches spread over the path, while its roots twisted through the earth like the fingers of a sleeping giant.',
          ['alaric', 'Here we are.'],
          ['oliver', 'Here? Unless you are planning to introduce us to a family of squirrels, I think we may have taken a wrong turn.'],
        );
        E.pose('alaric', 'reach');
        E.sfx('hiss');
        await wait(0.6);
        E.set({ carving: true }, true);
        E.sfx('glow');
        E.pose('alaric', 'staff');
        await T(
          'Alaric brushed aside a curtain of ivy, revealing a small circular carving hidden beneath the leaves. Leo recognised the shape immediately. His fingers tingled.',
          ['leo', 'That is the symbol.'],
          ['alaric', 'Yes. It marks an ancient passage. There are places in this world where the boundaries between realms are thinner than they appear.'],
          ['oliver', 'Realms? You mean there are other worlds?'],
          ['alaric', 'There is more to existence than the world you have known. Beyond the ordinary human world lies a realm called Eldoria.'],
          ['leo', 'Eldoria is real?'],
          ['alaric', 'Very real. It has mountains, forests, rivers, kingdoms and people who have lived there for generations. Magic is woven into the fabric of that world, although not everyone possesses the ability to command it.'],
          ['oliver', 'So, you are telling us that another world has been hiding behind a tree all this time?'],
          ['alaric', 'Not exactly behind it. The gateway is concealed here. What lies beyond it is considerably larger than this tree.'],
          ['oliver', 'I knew Ashbourne was boring, but I never imagined it was hiding an entire world.'],
        );
        E.pose('alaric', 'cast');
        E.sfx('rumble');
        E.shake(4, 1.6);
        await E.tween(E.o(), 'gate', 1, 2.2);
        E.pose('alaric', 'staff');
        await T(
          'A faint blue light spread through the carved lines like water through a narrow channel. The roots of the oak began to move, revealing a narrow archway. Within it was a dark surface that rippled like a pond disturbed by a falling stone.',
          ['leo', 'What is that?'],
          ['alaric', 'The gateway. It connects this place to Eldoria.'],
          ['oliver', 'I cannot see anything. Is it supposed to look like that?'],
          ['alaric', 'It is waiting.'],
          ['leo', 'Waiting for what?'],
          ['alaric', 'For the right energy to awaken it. The ruby is the key. The gateway will not open fully until it recognises the artefact.'],
          ['leo', 'What if something comes through? What if it is dangerous?'],
          ['alaric', 'That is a sensible question. Every doorway leads somewhere, and not every place beyond a doorway is safe. But this passage has been protected for a very long time.'],
          ['oliver', 'You say that, Professor, but we have been chased by mysteries since we found that gemstone. I think we deserve at least a little explanation.'],
          ['alaric', 'You will have explanations. But some things are better understood through experience than through words.'],
          async () => E.mood({ leo: 'worried' }),
          ['leo', 'I don’t know if I can do this.'],
          ['alaric', 'You do not have to understand everything today, Leo. Nor do you have to pretend that you are not afraid.'],
          ['alaric', 'Being brave does not mean you never feel frightened. It means you do not allow fear to make every decision for you.'],
          ['oliver', 'Look, I am not pretending this is normal. It is probably the strangest thing I have ever seen, and that includes the time Mr Peterson found a frog in his lunchbox.'],
          ['oliver', 'But we have come this far together. I am not about to let you go through a mysterious doorway alone.'],
          async () => E.mood({ leo: 'calm' }),
          ['leo', 'You could always go home.'],
          ['oliver', 'And miss the chance to see another world? Not a chance. Besides, somebody has to make sure you don’t do anything completely ridiculous.'],
          ['leo', 'That is rich coming from you.'],
          'For a moment, the fear eased. Then the ruby began to glow.',
        );
        E.sfx('glow');
        E.pose('leo', 'hold', { ruby: true, rubyGlow: 1 });
        E.set({ silver: true }, true);
        E.sfx('whoosh');
        E.shake(3, 0.8);
        await wait(0.4);
        await T(
          'The carved symbol responded at once, its blue light turning silver. The gateway shuddered, and tiny sparks of light circled the archway like fireflies caught in a sudden storm.',
          ['alaric', 'Keep it steady. Do not fight its energy. Let it respond naturally.'],
        );
        const rp = E.pos('leo').ruby;
        await E.play('hold', {
          target: [rp[0] / E.W, rp[1] / E.H], r: 0.08, time: 3, slack: 16, coach: 'alaric',
          prompt: 'Hold the ruby out. Keep your finger perfectly still.', moved: 'Steady… do not fight it.', early: 'Let it respond naturally.',
          onTick: (k) => E.pose('leo', null, { rubyGlow: 1 + k }),
          hint: 'Press on the ruby and keep your finger still until the ring is full.',
        });
        await T(['leo', 'I am not doing anything!'], ['alaric', 'Sometimes that is precisely what is required.']);
        const p = E.pos('leo').ruby;
        E.sfx('beam');
        E.beamFx(p[0], p[1], E.W / 2, E.H * 0.5, '#ff4a3a', 1.2, 10);
        E.flash('#ffe8d0', 0.8);
        await wait(0.5);
        E.sfx('portal');
        E.set({ open: true }, true);
        E.music('wonder');
        E.mood({ oliver: 'surprised', leo: 'surprised' });
        E.pose('leo', 'stand', { ruby: false });
        await T(
          'A brilliant red beam travelled from the gemstone into the centre of the gateway, and the dark surface burst into a swirling circle of light. Towering mountains rose beneath a golden sky, while a river glittered across a vast green valley.',
          ['oliver', 'Blimey!'],
          ['alaric', 'Eldoria. After all these years, the passage has awakened again.'],
          ['leo', 'Is that really another world?'],
          ['alaric', 'Yes. And it has been waiting beyond this passage longer than any of us can remember.'],
          ['leo', 'Will we be able to come back?'],
          ['alaric', 'The gateway can be opened again. But crossing between worlds is not something to treat as a game. You must always understand where you are going and why.'],
          ['oliver', 'Well, I suppose there is no point standing here all day. Unless anyone has brought sandwiches for the journey?'],
          ['alaric', 'You may find that Eldoria has more interesting things to offer than sandwiches.'],
          ['oliver', 'I will believe that when I see it.'],
        );
        await E.move('alaric', 0.5, 0.8);
        E.tween(E.actor('alaric'), 'alpha', 0, 0.6);
        E.sfx('portal');
        await wait(0.8);
        E.remove('alaric');
        await T(
          ['alaric', 'Come along, boys. Stay close to me when we arrive.', { name: 'Professor Alaric' }],
          ['oliver', 'After you, fearless explorer.'],
        );
        const c = await E.choice(['Step through the gateway', 'Think of home'], { q: 'Leo hesitated one final time.' });
        if (c === 1) {
          await T(
            'Beyond it lay Ashbourne, his home, his parents and the ordinary life he had known only days earlier. He thought about the stranger at the library. Whatever had awakened might already be searching for him.',
            'Still, turning back would not make the mystery disappear. The answers he needed would not be waiting in his bedroom in Ashbourne.',
          );
        }
        await T('He tightened his grip on the gemstone and stepped forward.');
        await E.move('leo', 0.5, 0.8);
        E.sfx('portal');
        await E.fade(1, 0.8, '#fff6e0');
      },
      async () => {
        E.bg('valley');
        E.cast({
          arch: prop('arch', { x: 0.08, y: 0.84 }),
          alaric: { x: 0.44, face: -1, pose: 'staff' },
          leo: { x: 0.2, face: 1, mood: 'surprised' },
          oliver: { x: 0.12, face: 1, alpha: 0 },
          wdeer: { kind: 'wdeer', x: 0.72, y: 0.72, face: 1 },
          l1: { kind: 'lantern', x: 0.78, y: 0.46, hue: '#bff0ff' },
          l2: { kind: 'lantern', x: 0.86, y: 0.42, hue: '#ffe9a6' },
          l3: { kind: 'lantern', x: 0.94, y: 0.48, hue: '#ffd0f0' },
        });
        drift('l1', 'y', 0.46, 0.43, 2.2);
        drift('l2', 'y', 0.42, 0.45, 2.6);
        drift('l3', 'y', 0.48, 0.45, 2.4);
        E.setFade(1, '#fff6e0');
        E.fade(0, 1.4);
        await T('For a brief moment, it felt as though he were walking through a waterfall made of light. Then the brightness faded, and his shoes touched solid ground.');
        await E.tween(E.actor('oliver'), 'alpha', 1, 0.6);
        await T(
          'Leo stopped breathing. A vast valley stretched before him, covered in rich green grass. Some trees had silver trunks and leaves that shimmered blue, while others carried glowing flowers that opened and closed as though they were breathing.',
          async () => { E.sfx('whoosh'); await E.move('wdeer', 1.3, 1.3); E.remove('wdeer'); },
          'A creature with the body of a deer and delicate, feathered wings darted between two trees and disappeared into a patch of tall grass. Nearby, small floating creatures drifted by, their transparent bodies glowing softly like lanterns.',
          async () => E.face({ oliver: 1 }),
          ['oliver', 'I think I owe you an apology, Professor. This is considerably better than a sandwich.'],
          async () => E.mood({ alaric: 'happy' }),
          ['alaric', 'Welcome to Eldoria.'],
          ['leo', 'Who are all those people?'],
          ['alaric', 'Some are travellers, others are merchants, and many are simply going about their daily lives. Eldoria is home to many communities, each with its own customs and traditions.'],
          ['oliver', 'So, they know about us?'],
          ['alaric', 'Some do. Most have little reason to concern themselves with the human world, just as most humans have no idea that Eldoria exists.'],
          ['leo', 'Do they all use magic?'],
          ['alaric', 'Not all. Some possess natural abilities, while others learn through study and practice. Magic is part of this world, but it does not make everyone extraordinary.'],
          async () => { E.music(null); E.sfx('rumble'); E.mood({ leo: 'worried', alaric: 'calm' }); await wait(0.8); },
          'Yet beneath the beauty, he sensed something else. For a moment, he thought he heard a distant rumble coming from beyond the mountains.',
          ['alaric', 'What is it, Leo?'],
          ['leo', 'I don’t know. I just feel as though something is happening here.'],
          ['alaric', 'Eldoria is a wonderful place, but even wonderful places have their troubles. There are things you will need to understand before long.'],
          ['oliver', 'I hope those troubles can wait until after we have had a proper look around.'],
          ['alaric', 'Some things cannot wait forever. Come. There is much for you to see, and we must reach a safer place before nightfall.'],
          'He had crossed into another world, but the greatest mystery was only beginning to unfold.',
        );
      },
    ],
  });

  /* ---------- Chapter Seven ---------- */

  C.push({
    id: 'ch7', label: 'Chapter Seven', title: 'A World of Wonders',
    scenes: [
      async () => {
        E.bg('valley');
        E.cast({
          leo: { x: 0.22, face: 1 },
          oliver: { x: 0.1, face: 1, follow: 'leo', followOff: -0.15 },
          alaric: { x: 0.34, face: 1, pose: 'staff', follow: 'leo', followOff: 0.13 },
          bf: { kind: 'butterfly', x: 0.62, y: 0.6 },
          wdeer: { kind: 'wdeer', x: 0.98, y: 0.71, face: -1, scale: 0.9 },
          fish: { kind: 'fish', x: 1.46, y: 0.86, alpha: 0 },
          l1: { kind: 'lantern', x: 1.4, y: 0.5, hue: '#bff0ff' },
          l2: { kind: 'lantern', x: 1.5, y: 0.46, hue: '#ffe9a6' },
          shy: prop('shyleaf', { x: 1.92, y: 0.8, fold: 0 }),
          flower: prop('yellowFlower', { x: 2.02, y: 0.82 }),
          tree: prop('fruitTree', { x: 2.22, y: 0.78 }),
          rabbit: { kind: 'rabbit', x: 2.16, y: 0.79, face: 1 },
        });
        drift('bf', 'y', 0.6, 0.55, 1.4);
        drift('l1', 'y', 0.5, 0.47, 2.2);
        drift('l2', 'y', 0.46, 0.49, 2.6);
        await T(
          'The path wound gently down the hillside, leading Leo, Oliver and Professor Alaric towards the valley below. Everywhere Leo looked, something caught his attention.',
          'Back in Ashbourne, the most unusual thing he had ever seen was an unusually large spider in his bedroom, but here, even the smallest insect seemed capable of performing tricks.',
        );
        const fish = E.actor('fish');
        await E.explore({
          walker: 'leo', maxX: 2.9,
          prompt: 'Walk through the valley. Look closely: there are eight wonders to find.',
          prompt2: 'Tap the path to walk, the glimmers to look',
          spots: [
            {
              id: 'bf', x: 0.62, y: 0.55, label: 'Something golden', run: async () => {
                E.burst(0.62 * E.W - E.camX, 0.56 * E.H, '#ffd36b', 14, 50, 1.2);
                E.wonder('butterfly', 'The golden butterfly');
                await T(
                  'A golden butterfly drifted past his face, leaving a trail of sparkling dust behind it.',
                  ['leo', 'Did you see that?'],
                  ['oliver', 'I did. And I am beginning to wonder whether I have been living in the wrong world all my life.'],
                  ['alaric', 'You have barely scratched the surface, Oliver. Eldoria holds wonders that would keep you busy for a hundred lifetimes.'],
                  ['oliver', 'Excellent. I have always wanted a holiday that lasts a hundred lifetimes.'],
                );
              },
            },
            {
              id: 'wdeer', x: 0.98, y: 0.6, label: 'Between the trees', run: async () => {
                E.sfx('whoosh');
                E.wonder('wdeer', 'The winged deer');
                const d = E.actor('wdeer');
                d.fly = true;
                await E.move('wdeer', 0.7, 1.2);
                d.fly = false;
                await T('The winged deer leapt over a fallen branch and disappeared into a patch of tall grass.');
                E.remove('wdeer');
              },
            },
            {
              id: 'river', x: 1.45, y: 0.76, label: 'The bridge', key: true, run: async () => {
                E.sfx('note', 0); await wait(0.25); E.sfx('note', 2); await wait(0.25); E.sfx('note', 4);
                await T('A wide wooden bridge stretched across a sparkling river. The water flowed over smooth stones, but instead of rushing, it produced a gentle musical hum.');
                fish.alpha = 1;
                fish.x = 1.38;
                fish.y = 0.84;
                E.sfx('whoosh');
                E.tween(fish, 'x', 1.58, 1);
                E.tween(fish, 'rot', 0.8, 1);
                await E.tween(fish, 'y', 0.66, 0.5, U.easeOut);
                await E.tween(fish, 'y', 0.84, 0.5, U.easeIn);
                E.sfx('drip');
                fish.alpha = 0;
                fish.rot = 0;
                E.wonder('fish', 'The flying fish of the singing river');
                await T(
                  'One of the silver fish leapt out of the water, turned in the air and landed on the opposite bank.',
                  ['leo', 'Even the fish can fly?'],
                  ['alaric', 'Only certain varieties. They use the energy in the river to leap between the banks. It helps them escape predators and reach places where ordinary fish cannot go.'],
                  ['oliver', 'I hope they don’t decide to fly into people’s mouths. That would make eating fish rather complicated.'],
                  ['alaric', 'You will find that most creatures in Eldoria have their own ways of surviving. Some are harmless, others are not, and a few should be admired from a very safe distance.'],
                );
              },
            },
            {
              id: 'lanterns', x: 1.45, y: 0.46, label: 'Floating lights', walk: false, run: async () => {
                E.sfx('sparkle');
                E.wonder('lanterns', 'The lantern creatures');
                await T('A flock of small floating creatures drifted above the river, their transparent bodies glowing softly like lanterns.');
              },
            },
            {
              id: 'shy', x: 1.92, y: 0.7, label: 'Purple leaves', run: async () => {
                E.sfx('hiss');
                await E.tween(E.actor('shy'), 'fold', 1, 0.5);
                E.wonder('shyleaf', 'The shy purple leaves');
                await T(
                  'A plant with enormous purple leaves folded them together the moment Leo approached.',
                  ['leo', 'Are those plants magical too?'],
                  ['alaric', 'Many of them. Some respond to sound, others to touch, and a few can sense the emotions of people nearby.'],
                  ['alaric', 'Never pick an unfamiliar flower simply because it looks beautiful. Some plants are friendly, but others have rather unpleasant ways of showing their displeasure.'],
                  async () => { await E.move('oliver', 1.72, 0.4, { noFace: true }); },
                  ['oliver', 'I wasn’t planning to touch it. I was simply admiring it from a sensible distance.'],
                );
                E.tween(E.actor('shy'), 'fold', 0, 2.5).catch(() => {});
              },
            },
            {
              id: 'fruit', x: 2.22, y: 0.62, label: 'Glowing fruit', run: async () => {
                E.sfx('blip', 760);
                await T('Another plant carried round, glowing fruits that floated a few inches above its branches.');
                const r = E.actor('rabbit');
                E.face({ rabbit: 1 });
                await E.tween(r, 'y', 0.76, 0.18);
                await E.tween(r, 'y', 0.79, 0.18);
                E.sfx('blip', 980);
                E.wonder('fruit', 'The floating fruit');
                await T('A small creature resembling a rabbit sniffed one of the fruits before hopping away with a satisfied squeak.');
                E.move('rabbit', 2.7, 1.4).then(() => E.remove('rabbit')).catch(() => {});
              },
            },
            {
              id: 'clearing', x: 2.62, y: 0.7, label: 'The clearing', exit: true, when: () => true, run: async () => {
                await T('Beyond the bridge, the path opened into a broad clearing where several people were gathered around strange-looking vehicles.');
              },
            },
          ],
        });
      },
      async () => {
        E.bg('clearing');
        E.cast({
          leo: { x: 0.42, face: 1, pose: 'hold', ruby: true, rubyGlow: 0.25 },
          oliver: { x: 0.28, face: 1 },
          alaric: { x: 0.58, face: -1, pose: 'staff' },
        });
        await E.explore({
          walker: 'leo', prompt: 'Look at the floating carriages',
          spots: [{
            id: 'carriage', x: 0.8, y: 0.6, label: 'Floating carriage', key: true, exit: true, walk: false, run: async () => {
              E.sfx('glow');
              E.wonder('carriage', 'The floating carriages');
              await T(
                'Some resembled wooden carriages, except they had no horses and floated just above the ground. A man placed a glowing stone into a small opening near the front, and the carriage rose slightly and began moving without a sound.',
                ['leo', 'How does it move without horses?'],
                ['alaric', 'Magical energy. The stone provides the power, while the driver guides the carriage using a set of controls. There are also flying vessels, although some are reserved for longer journeys.'],
                ['oliver', 'So, you don’t need a driving licence here?'],
                ['alaric', 'Not in the way you understand it. But you still need to learn how to control one.'],
                ['oliver', 'Shame. I was hoping to become a driver before dinner.'],
              );
            },
          }],
        });
        await T(
          'A few people turned towards them. One elderly man in a brown hat glanced at Leo’s red hair and then at the gemstone in his hand. His expression changed for a moment, but he quickly looked away.',
          ['leo', 'Do people know what the ruby is?'],
          ['alaric', 'Some may recognise it. But it is best not to draw unnecessary attention to it. The ruby has been missing for a very long time, and its return will raise questions.'],
        );
        E.sfx('hiss');
        E.shake(2, 0.3);
        E.cast({ pip: { x: 0.95, y: 0.84, face: -1 } }, true);
        await E.move('pip', 0.12, 0.5);
        E.sfx('tap');
        E.mood({ oliver: 'scared' });
        await E.move('oliver', 0.2, 0.3, { noFace: true });
        await E.move('pip', 0.8, 0.5);
        await T(['oliver', 'What was that?']);
        E.cast({ pip: { x: 0.8, y: 0.82, face: -1 } }, true);
        await E.move('pip', 0.72, 0.6);
        E.mood({ oliver: 'surprised' });
        E.face({ leo: 1, oliver: 1, alaric: 1 });
        E.journal('pip', 'Pip');
        await T(
          'A tiny face appeared from beneath the carriage. The creature was no bigger than a house cat, with soft greenish fur, long ears, a round belly and two delicate wings that looked far too small to carry its body.',
          async () => E.mood({ alaric: 'surprised' }),
          ['alaric', 'Pip! What are you doing here?'],
          ['pip', 'I could ask you the same thing, old man. You disappear for ages, then suddenly turn up with two humans. You might at least have sent word.'],
          ['oliver', 'Did that thing just speak?'],
          async () => E.mood({ pip: 'angry', alaric: 'calm' }),
          ['pip', 'I am standing right here. And I have a name. It is Pip, not “that thing”.'],
          ['oliver', 'Well, that settles it. We are definitely not in Ashbourne anymore.'],
          async () => { E.mood({ pip: 'calm', oliver: 'calm' }); await E.move('pip', 0.56, 0.6); E.face({ pip: -1 }); },
          ['pip', 'Where did you get that?'],
          ['leo', 'I found it in an underground chamber beneath an old house in my town.'],
          async () => E.mood({ pip: 'surprised' }),
          ['pip', 'You found it? You touched it?'],
          ['leo', 'Yes. Why?'],
          async () => { E.mood({ pip: 'calm' }); E.sfx('glow'); E.pose('leo', 'hold', { rubyGlow: 0.6 }); },
          ['pip', 'I know that light. I have seen something like it before.'],
          ['alaric', 'Have you, Pip?'],
          ['pip', 'I think so. I cannot remember where, but I know that glow. It is not something you forget easily.'],
          async () => E.pose('leo', 'hold', { rubyGlow: 0.25 }),
          ['pip', 'Never mind. My memory is not the problem today. Have you heard what is happening near the borders?'],
          ['alaric', 'I have heard rumours. I was hoping they were exaggerated.'],
          async () => E.mood({ pip: 'worried' }),
          ['pip', 'They are not. Several creatures have disappeared from the eastern paths. A family of moon deer vanished near the river, and nobody has seen the little sky foxes for days. Even the forest birds have stopped singing in some places.'],
          ['oliver', 'Perhaps they have gone on holiday.'],
          async () => E.mood({ pip: 'angry' }),
          ['pip', 'Creatures do not simply vanish into thin air, human boy.'],
          ['alaric', 'Oliver. His name is Oliver.'],
          ['pip', 'I shall try to remember that. Though I cannot promise anything.'],
          async () => E.mood({ pip: 'worried' }),
          ['leo', 'What do you think happened to the missing creatures?'],
          ['pip', 'Some travellers have reported seeing dark shapes moving near the eastern borders. They say the shadows move against the wind, and strange sounds come from the forest after sunset. A few people who went looking for the missing creatures never returned.'],
          ['leo', 'Could it be connected to the ruby?'],
          ['alaric', 'It is too early to draw conclusions, Leo. But the awakening of an ancient artefact can disturb things that have remained quiet for centuries.'],
          ['pip', 'That is what I have been trying to tell everyone. Something is moving out there, and pretending everything is fine will not make it disappear.'],
        );
        // An unpleasant wind from the east
        E.music('danger');
        E.sfx('whoosh');
        E.set({ cloud: true }, true);
        E.setTint('#1a0a20', 0.18);
        E.shake(2, 0.6);
        E.pose('leo', 'hold', { rubyGlow: 0.9 });
        await T(
          'A sudden breeze swept across the clearing, carrying a faint, unpleasant smell. The floating carriages trembled, and the glowing fruits flickered.',
          ['pip', 'There it is again.'],
          ['oliver', 'What?'],
          ['pip', 'That feeling. Like something is watching us.'],
          'For a moment, Leo thought he saw a dark shape between two distant trunks, but when he looked again, nothing was there. A faint red glow appeared beneath the ruby’s surface.',
          ['alaric', 'Put the ruby away, Leo.'],
          ['leo', 'Why?'],
          ['alaric', 'Because we do not yet know what is watching.'],
        );
        E.pose('leo', 'stand', { ruby: false });
        E.set({ cloud: false }, true);
        E.setTint(null);
        E.music('wonder');
        await T(
          ['pip', 'You should take the boys somewhere safe. If the disturbances are spreading, they should not be wandering around without knowing what they are dealing with.'],
          ['alaric', 'That is precisely what I intend to do. I was planning to take them to my tower.'],
          async () => E.mood({ pip: 'surprised' }),
          ['pip', 'Your tower? You mean the old tower beyond the valley?'],
          ['alaric', 'The very same.'],
          async () => E.mood({ pip: 'happy' }),
          ['pip', 'Then I am coming with you.'],
          ['alaric', 'I did not invite you.'],
          ['pip', 'You do not need to. Besides, someone has to make sure you do not forget how things work around here.'],
          async () => E.mood({ oliver: 'happy' }),
          ['oliver', 'I think I like him.'],
          ['pip', 'You would. You look like someone who asks too many questions.'],
          ['oliver', 'I prefer to think of myself as naturally curious.'],
          ['pip', 'Some people call that being troublesome.'],
        );
        // Pip lands on Oliver's shoulder
        const pip = E.actor('pip');
        pip.fly = true;
        E.sfx('whoosh');
        await E.move('pip', 0.3, 0.5);
        pip.fly = false;
        E.cast({ pip: { perch: 'oliver' } }, true);
        E.mood({ oliver: 'surprised' });
        E.pose('oliver', 'scared');
        E.shake(2, 0.3);
        await T(
          ['oliver', 'Hey! Watch where you land!'],
          async () => E.pose('oliver', 'stand'),
          ['pip', 'Stop wobbling, then. You humans are terribly unsteady.'],
          ['oliver', 'I am not a tree. You cannot simply climb all over me.'],
          ['pip', 'Would you prefer I sit on your head?'],
          ['oliver', 'Absolutely not!'],
          ['alaric', 'If the two of you have finished arguing, we should be on our way. There is much Leo and Oliver need to learn about Eldoria, and we cannot afford to waste the afternoon.'],
        );
        await both(E.move('alaric', 1.2, 2.4), E.move('leo', 1.1, 2.4), E.move('oliver', 1.0, 2.4));
      },
      async () => {
        E.bg('hills', { music: 'wonder' });
        E.cast({
          leo: { x: 0.2, face: 1 },
          oliver: { x: 0.08, face: 1, follow: 'leo', followOff: -0.13, mood: 'calm' },
          pip: { perch: 'oliver' },
          alaric: { x: 0.3, face: 1, pose: 'staff', follow: 'leo', followOff: 0.12 },
          tower: prop('tower', { x: 0.74, y: 0.62, scale: 0.75, hidden: true }),
          bush: prop('flowerBush', { x: 0.36, y: 0.78 }),
          s1: { kind: 'sprite', x: 0.33, y: 0.64 },
          s2: { kind: 'sprite', x: 0.4, y: 0.62 },
          s3: { kind: 'sprite', x: 0.37, y: 0.67 },
          stag: { kind: 'stag', x: 0.88, y: 0.7, face: -1, scale: 0.85 },
          berries: prop('berries', { x: 0.6, y: 0.86 }),
        });
        drift('s1', 'y', 0.64, 0.6, 0.9);
        drift('s2', 'y', 0.62, 0.66, 1.1);
        drift('s3', 'x', 0.37, 0.31, 1.3);
        await T('They left the clearing and followed a narrower path towards the valley’s northern side. Pip pointed out things as they walked, explaining which plants were safe and which creatures preferred to be left alone.');
        const seen = {};
        await E.explore({
          walker: 'leo', prompt: 'Walk along the path with Pip',
          until: () => seen.stag && seen.berries,
          spots: [
            { id: 'sprites', x: 0.36, y: 0.62, label: 'Tiny winged beings', run: async () => { E.sfx('sparkle'); await T('A group of tiny winged beings gathered around a flowering bush.'); } },
            {
              id: 'stag', x: 0.86, y: 0.52, wx: 0.66, label: 'A grazing animal', run: async () => {
                seen.stag = true;
                E.wonder('stag', 'The horse with the antlers of a stag');
                await T('A large animal with the body of a horse and the antlers of a stag grazed beside the path. It lifted its head, watched them for a moment, then went back to its grass.');
              },
            },
            {
              id: 'berries', x: 0.6, y: 0.8, label: 'Blue berries', key: true, run: async () => {
                seen.berries = true;
                await T(
                  ['pip', 'Those are glow berries. They shine at night, and they taste rather good, provided you do not eat too many.'],
                  ['oliver', 'What happens if you eat too many?'],
                  ['pip', 'Your ears turn blue.'],
                  async () => E.mood({ oliver: 'surprised' }),
                  ['oliver', 'You are joking.'],
                  async () => { E.mood({ pip: 'happy', oliver: 'calm' }); E.sfx('blip', 880); },
                  ['pip', 'Of course, I am! You should see your face!'],
                  ['oliver', 'I have a feeling you and I are going to have a difficult relationship.'],
                  ['pip', 'Only if you keep asking silly questions.'],
                );
              },
            },
          ],
        });
        E.cast({ oliver: { follow: null }, alaric: { follow: null } }, true);
        await T('Leo was beginning to understand that Eldoria was not simply a place filled with strange creatures and extraordinary sights. It was a world with its own people, customs and everyday routines. Magic was not an unusual event here; it was part of life.');
        E.setTint('#ff9a5a', 0.12);
        E.actor('tower').hidden = false;
        E.actor('tower').alpha = 0;
        E.tween(E.actor('tower'), 'alpha', 1, 1.2);
        E.pose('alaric', 'point');
        E.face({ alaric: 1 });
        E.sfx('chime');
        await T(
          'As the afternoon sunlight began to soften, Alaric stopped and pointed towards a distant structure rising above the trees. Its tall spire reached towards the sky, and faint lights shimmered around its upper windows.',
          ['alaric', 'There. That is my tower. We will reach it before nightfall.'],
          async () => { E.pose('alaric', 'staff'); E.mood({ pip: 'worried' }); E.music(null); await wait(0.6); },
          ['pip', 'Something is not right.'],
          ['leo', 'What do you mean?'],
          async () => E.face({ leo: -1 }),
          ['pip', 'The shadows are getting closer.'],
        );
        E.cast({ cloud: prop('cloud', { x: 0.82, y: 0.2, k: 0, scale: 1.4 }) }, true);
        E.sfx('dark');
        E.music('doom');
        E.tween(E.actor('cloud'), 'k', 1, 3);
        await E.fade(0.35, 2.4, '#0a0614');
        await T('And far beyond the peaceful valley, where the mountains met the darkening sky, a strange black cloud began to gather.');
        await E.fade(1, 1.2, '#0a0614');
      },
    ],
  });
})(window.MR = window.MR || {});
