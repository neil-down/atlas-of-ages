/* Atlas of Ages — world content: eras, maps, NPCs, quests, trials, codex.
   Maps are string grids. Legend:
   . , ground | ~ water | T tree | R rock | H house | N tent | W well |
   A altar | F fire | B boat | P pyramid | o portal pad | * flowers (walk) */
window.ATLAS = {
  tile: 24,
  eras: [
    {
      id: 'eden', name: 'The Garden', sub: 'In the beginning', sky: [10, 30, 34],
      ground: ['#2d6a4f', '#2b6248'], water: '#40916c', accent: '#f4a259',
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'T......,,......TTTT......,,......TTTT..T',
        'T..*....,,....TTTTTT......,,.....*.....T',
        'T......,,......TTTTTT.....,,.....**....T',
        'T..H...,,.......TTTT......,,...........T',
        'T......,,.................,,.....TTTT..T',
        'T......,,..**.............TT.....TTTT..T',
        'T......,,...........A......TT......TT..T',
        'T...,,,~~~~,,.....................TT..T',
        'T...,,,~~~~,,....**........R......TT..T',
        'T...,,,~~~~,,......................T..T',
        'T...,,,~~~~,,..TTTT..........**.......T',
        'T...,,,~~~~,,..TTTT....W.............oT',
        'T...,,,~~~~,,..TTTT..................TT',
        'T...,,,~~~~,,......,,....TTTT........TT',
        'T...,,,~~~~,,......,,....TTTT....*...TT',
        'T...,,,~~~~,,......,,............**..TT',
        'T...,,,~~~~,,......,,....R...........TT',
        'T......,,......**..,,................TT',
        'T..*...,,..........,,.....TTTT.......TT',
        'T......,,..........,,.....TTTT...*...TT',
        'T......,,..........,,.....TTTT.......TT',
        'T..R...,,..........,,.................TT',
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'
      ],
      playerStart: { x: 5, y: 20 },
      foes: [{ x: 30, y: 6, kind: 'normal' }, { x: 10, y: 18, kind: 'normal' }],
      npcs: [
        { id: 'keeper', x: 4, y: 6, name: 'The Keeper', emoji: '🧙', color: '#e9c46a',
          lines: ['Welcome, traveler of ages! I keep this Garden.', 'Will you help me? The first fruits are ripe — gather 3 and bring them back.'],
          quest: 'fruit' },
        { id: 'lion', x: 28, y: 10, name: 'Lion', emoji: '🦁', color: '#e76f51', animal: true,
          lines: ['Roar! (That means hello. Probably.)'], questStep: 'animals' },
        { id: 'dove', x: 12, y: 16, name: 'Dove', emoji: '🕊️', color: '#edf2f4', animal: true,
          lines: ['Coo... peace to you, traveler.'], questStep: 'animals' },
        { id: 'lamb', x: 30, y: 20, name: 'Lamb', emoji: '🐑', color: '#fefae0', animal: true,
          lines: ['Baa! The grass here is wonderful.'], questStep: 'animals' },
        { id: 'questioner', x: 34, y: 10, name: 'The Questioner', emoji: '❓', color: '#8d99ae',
          lines: ['Did God really say you may not eat? Who decides what is good and what is evil?', 'You call the command a gift. Bring me the word that came before the tree — and the word that came after.'],
          quest: 'word' }
      ],
      relics: [
        { id: 'fig', x: 6, y: 2, name: 'Fig', emoji: '🍈', questId: 'fruit' },
        { id: 'grape', x: 24, y: 5, name: 'Grapes', emoji: '🍇', questId: 'fruit' },
        { id: 'apple', x: 33, y: 15, name: 'Apple', emoji: '🍎', questId: 'fruit' },
        { id: 'apple2', x: 24, y: 11, name: 'Apple', emoji: '🍎', questId: 'fruit' },
        { id: 'scroll-eden', x: 19, y: 7, name: 'Scroll of Beginnings', emoji: '📜',
          codex: { title: 'The Garden', text: 'Genesis 1–2: God plants a garden in Eden. Four rivers water it. Adam is placed there "to work it and keep it" — the first job in history was gardening!' } },
        { id: 'scroll-grace', x: 28, y: 18, name: 'Scroll of Grace', emoji: '📜',
          codex: { title: 'Grace Alone', text: 'Ephesians 2:8-10 — "For by grace you have been saved through faith... not a result of works." The whole Atlas runs on this engine: God gives, we receive by living trust — faith alone, never alone (James 2:17) — and our walking is grateful thanks, never payment. At the Last Day Christ will judge all (Matthew 25; Revelation 20), so receive Him now. (Sola gratia, sola fide.)' } },
        { id: 'scroll-image', x: 8, y: 2, name: 'Scroll of the Image', emoji: '📜',
          codex: { title: 'Made in His Image', text: 'Genesis 1:26-27: humanity is made in God’s image and likeness — not a body like God’s, but a vocation to reflect his character and rule the creation as stewards. The image is given before the fall and is not erased by it (Gen 9:6; James 3:9); it is the ground of human dignity and of the command to love neighbour.' } },
        { id: 'scroll-word', x: 5, y: 12, name: 'The First Word', emoji: '📜', questId: 'word' }
      ],
      quests: [
        { id: 'fruit', name: '🍈 First Fruits', giver: 'keeper',
          briefing: 'Gather 3 fruits and bring them to the Keeper.',
          steps: [{ text: 'Gather fruits', need: 3 }, { text: 'Return to the Keeper', talk: 'keeper' }],
          reward: { light: 10, codex: { title: 'Firstfruits', text: 'Israel later offered the first sheaf of harvest to God (Leviticus 23). Giving God the first — not the leftovers — is thankful worship in response to His gift, never to earn it (Ephesians 2:8-10).' } } },
        { id: 'animals', name: '🦁 Name the Animals', giver: 'keeper',
          briefing: 'Greet the Lion, the Dove and the Lamb.',
          steps: [{ text: 'Greet the Lion', talk: 'lion' }, { text: 'Greet the Dove', talk: 'dove' }, { text: 'Greet the Lamb', talk: 'lamb' }, { text: 'Tell the Keeper', talk: 'keeper' }],
          reward: { light: 10, codex: { title: 'Adam Names the Animals', text: 'Genesis 2:19 — God brings every animal to Adam "to see what he would call them." Naming is the first science: observing creation closely.' } } },
        { id: 'word', name: '❓ A Gift Before a Command', giver: 'questioner',
          briefing: 'Hear the question, bring the first word, return.',
          steps: [{ text: 'Hear the questioner', talk: 'questioner' }, { text: 'Find the first word', need: 1 }, { text: 'Return to the questioner', talk: 'questioner' }],
          reward: { light: 14, codex: { title: 'A Gift Before a Command', text: 'Genesis 2:16-17 gives the command as a gift first: "You may surely eat of every tree of the garden" — the restriction comes after the generosity, not instead of it. Genesis 3:1 twists it into "Did God actually say...?" The first sin is distrust of God’s character disguised as a question about rules. But the chapter that records the fall also gives the first promise of rescue: the seed of the woman will crush the serpent’s head (Gen 3:15). Scripture introduces evil without presenting it as the final word.' } } }
      ],
      trial: {
        title: '⏳ Order the Days of Creation',
        events: ['Light separates day and night', 'Dry land and seas appear', 'Sun, moon and stars are set', 'Humans are formed'],
        note: 'The portal to Egypt sleeps until the ages stand in order.'
      },
      next: 'egypt',
      thread: 'Every story needs a beginning. This one starts in a garden — and every garden since has pointed back to it.',
      intro: {
        date: 'Before time was measured',
        facts: [
          'God plants a garden "in the east, in Eden" — the Hebrew word Eden means delight.',
          'Four rivers water it. Two are still on the map: the Tigris and the Euphrates.',
          'Adam is put there "to work it and keep it" — the first job in history was gardening.'
        ],
        verse: 'Genesis 2:15 — "The LORD God took the man and put him in the Garden of Eden to work it and keep it."'
      }
    },
    {
      id: 'egypt', name: 'Egypt & Exodus', sub: 'Let my people go', sky: [46, 32, 12],
      ground: ['#c2a05e', '#b8955a'], water: '#2a9d8f', accent: '#e76f51',
      map: [
        'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP',
        'P....................................P',
        'P..N..........,,,,..........N.......o.P',
        'P..N..........,,,,..........N........PP',
        'P.............FFFF...................P',
        'P.....R..............................P',
        'P....................................P',
        'P~~~~~~~~............................P',
        'P~~~~~~~~............................P',
        'P~~~~~~~~~~~~........................P',
        'P....~~~~~~~~~~~~~~..........H.......P',
        'P.........~~~~~~~~~~~~~~.............P',
        'P.............~~~~~~~~~~~~~~~~.......P',
        'P..N.................~~~~~~~~~~......P',
        'P..N......W.................~~~~~....P',
        'P.............................~~~~...P',
        'P.....R..............................P',
        'P..............N..........R..........P',
        'P..............N.....................P',
        'P......**............................P',
        'P....................................P',
        'P....H...........................R...P',
        'P....................................P',
        'PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP'
      ],
      playerStart: { x: 5, y: 20 },
      foes: [{ x: 30, y: 19, kind: 'normal' }, { x: 12, y: 6, kind: 'darter' }, { x: 4, y: 1, boss: true, kind: 'charger' }],
      npcs: [
        { id: 'miriam', x: 10, y: 13, name: 'Miriam', emoji: '👩', color: '#f4a259',
          lines: ['The foreman demands bricks but gives no straw! Gather 4 straw bundles for our people.', 'Hurry — and keep away from the taskmaster’s fire.'],
          quest: 'straw' },
        { id: 'foreman', x: 20, y: 4, name: 'Foreman', emoji: '👷', color: '#9c6644',
          lines: ['More bricks! Pharaoh’s quota never sleeps.', 'You carry straw? The people will sing of you.'] },
        { id: 'elder', x: 33, y: 11, name: 'Elder', emoji: '🧓', color: '#e9c46a',
          lines: ['Child, do you know the song of the sea? Bring me 3 river reeds and I will teach you.'],
          quest: 'song' },
        { id: 'scribe', x: 33, y: 5, name: 'Skeptical Scribe', emoji: '❓', color: '#8d99ae',
          lines: ['Amun built these temples. Yours is a slaves’ god — no city, no army, no temple of his own.', 'Your magicians matched our plagues until they could not. Bring me the record of that hour and I will weigh it.'],
          quest: 'finger' }
      ],
      relics: [
        { id: 'straw1', x: 6, y: 19, name: 'Straw', emoji: '🌾', questId: 'straw' },
        { id: 'straw2', x: 17, y: 21, name: 'Straw', emoji: '🌾', questId: 'straw' },
        { id: 'straw3', x: 28, y: 6, name: 'Straw', emoji: '🌾', questId: 'straw' },
        { id: 'straw4', x: 36, y: 18, name: 'Straw', emoji: '🌾', questId: 'straw' },
        { id: 'straw5', x: 24, y: 16, name: 'Straw', emoji: '🌾', questId: 'straw' },
        { id: 'reed1', x: 2, y: 10, name: 'Reed', emoji: '🎋', questId: 'song' },
        { id: 'reed2', x: 9, y: 11, name: 'Reed', emoji: '🎋', questId: 'song' },
        { id: 'reed3', x: 12, y: 12, name: 'Reed', emoji: '🎋', questId: 'song' },
        { id: 'scroll-ex', x: 33, y: 20, name: 'Scroll of the Sea', emoji: '📜',
          codex: { title: 'The Red Sea', text: 'Exodus 14: the sea parts, Israel walks through on dry ground. The Song of Moses (Exodus 15) is one of the oldest poems in the Bible.' } },
        { id: 'scroll-passover', x: 7, y: 2, name: 'Scroll of the Passover', emoji: '📜',
          codex: { title: 'The Passover', text: 'Exodus 12: a lamb is slaughtered, its blood painted on the doorposts, and the households eat in haste. The Passover is a memorial of deliverance, not a payment for it — the blood marks those already belonging to God’s people, and the meal is commanded as a remembrance for generations. It becomes the frame in which Jesus institutes the Lord’s Supper (Luke 22:14-20).' } },
        { id: 'scroll-magicians', x: 6, y: 14, name: 'The Magicians’ Record', emoji: '📜', questId: 'finger' }
      ],
      quests: [
        { id: 'straw', name: '🌾 Bricks Without Straw', giver: 'miriam',
          briefing: 'Gather 4 straw bundles, then return to Miriam.',
          steps: [{ text: 'Gather straw', need: 4 }, { text: 'Return to Miriam', talk: 'miriam' }],
          reward: { light: 12, codex: { title: 'Bricks Without Straw', text: 'Exodus 5: Pharaoh removes the straw but keeps the quota. Mudbrick with straw is real Egyptian technology — archaeologists still find straw in 3,000-year-old bricks.' } } },
        { id: 'song', name: '🎶 Song of the Sea', giver: 'elder',
          briefing: 'Bring 3 river reeds to the Elder.',
          steps: [{ text: 'Gather reeds', need: 3 }, { text: 'Return to the Elder', talk: 'elder' }],
          reward: { light: 12, codex: { title: 'Miriam’s Tambourine', text: 'Exodus 15:20 — Miriam leads the women with tambourines and dancing. Music was Israel’s first history book: they sang what God had done so they would never forget.' } } },
        { id: 'finger', name: '❓ The Finger of God', giver: 'scribe',
          briefing: 'Hear the objection, bring the magicians’ record, return.',
          steps: [{ text: 'Hear the scribe', talk: 'scribe' }, { text: 'Find the record', need: 1 }, { text: 'Return to the scribe', talk: 'scribe' }],
          reward: { light: 14, codex: { title: 'The Finger of God', text: 'Exodus 7-8: Egypt’s magicians reproduce the first plagues by their arts — until the gnats (Ex 8:18). There they stop and tell Pharaoh, "This is the finger of God." The text does not claim every plague was publicly undeniable; it locates the turn where even the opposition conceded a power beyond their own. The plagues are framed as judgment on Egypt’s gods (Ex 12:12) and as the release of a people God had heard groaning (Ex 3:7-8) — not a spectacle for its own sake.' } } }
      ],
      trial: {
        title: '⏳ Order the Exodus',
        events: ['Baby Moses in the basket', 'The burning bush', 'The ten plagues', 'Crossing the Red Sea'],
        note: 'The portal to Galilee sleeps until the ages stand in order.'
      },
      next: 'galilee',
      thread: 'The seed promised in Eden became a family, then a nation — now enslaved. But God heard their groaning.',
      intro: {
        date: 'c. 1446 BC (Bible’s chronology)',
        facts: [
          'The Bible records 430 years in Egypt — growing from 70 people into a nation the Bible numbers near two million.',
          'Mudbricks with straw are real Egyptian technology; archaeologists still find straw in 3,000-year-old bricks.',
          'The Red Sea crossing is remembered every year at Passover — the meal Jesus himself ate.'
        ],
        verse: 'Exodus 3:7 — "I have surely seen the affliction of my people... and I have come down to deliver them."'
      }
    },
    {
      id: 'galilee', name: 'Galilee', sub: 'Follow me', sky: [8, 22, 44],
      ground: ['#606c38', '#57652f'], water: '#277da1', accent: '#f9c74f',
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'T....................................T',
        'T..H......**..........H...........B..T',
        'T..H..................H..............T',
        'T....................................T',
        'T......R.............................T',
        'T....................................T',
        'T~~~~~~~~............................T',
        'T~~~~~~~~~~..........................T',
        'T~~~~~~~~~~~~......**................T',
        'T.~~~~~~~~~~~~~~.........H...........T',
        'T..~~~~~~~~~~~~~~~~......H...........T',
        'T...~~~~~~~~~~~~~~~~~................T',
        'T....~~~~~~~~~~~~~~~~~~~......B......T',
        'T.....~~~~~~~~~~~~~~~~~~~~~~........T',
        'T.......~~~~~~~~~~~~~~~~~~~~~~..R...T',
        'T.........~~~~~~~~~~~~~~~~~~~~......T',
        'T...........~~~~~~..................T',
        'T....................................T',
        'T......H.........................W..T',
        'T......H......................**...oT',
        'T...................................T',
        'T..*............................*...T',
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'
      ],
      playerStart: { x: 5, y: 18 },
      foes: [{ x: 28, y: 6, kind: 'ambusher' }, { x: 15, y: 21, kind: 'normal' }],
      npcs: [
        { id: 'peter', x: 32, y: 13, name: 'Peter', emoji: '🎣', color: '#90be6d',
          lines: ['Our nets are torn and the catch was nothing! Bring me 3 mended nets.', 'The Teacher says we will fish for people. I don’t fully understand — but I trust Him and follow.'],
          quest: 'nets' },
        { id: 'teacher', x: 10, y: 19, name: 'The Teacher', emoji: '✨', color: '#f9c74f',
          lines: ['Blessed are the curious, for they shall discover.', 'A crowd gathers and they are hungry. Bring 5 baskets — loaves and fishes — and watch.'],
          quest: 'loaves' },
        { id: 'child', x: 11, y: 3, name: 'Child', emoji: '🧒', color: '#f8961e',
          lines: ['Have you seen my boat? It is the little blue one by the lake!'] },
        { id: 'cynic', x: 33, y: 5, name: 'The Cynic', emoji: '❓', color: '#8d99ae',
          lines: ['Miracles are stories told by people who want to believe. A dead man stays dead — that is not a debate.', 'You say it happened in public. Bring me the account that names the witnesses — not a legend.'],
          quest: 'signs' }
      ],
      relics: [
        { id: 'net1', x: 20, y: 9, name: 'Net', emoji: '🥅', questId: 'nets' },
        { id: 'net2', x: 8, y: 16, name: 'Net', emoji: '🥅', questId: 'nets' },
        { id: 'net3', x: 26, y: 17, name: 'Net', emoji: '🥅', questId: 'nets' },
        { id: 'net4', x: 15, y: 5, name: 'Net', emoji: '🥅', questId: 'nets' },
        { id: 'loaf1', x: 6, y: 20, name: 'Loaf', emoji: '🍞', questId: 'loaves' },
        { id: 'loaf2', x: 30, y: 18, name: 'Loaf', emoji: '🍞', questId: 'loaves' },
        { id: 'fish1', x: 30, y: 14, name: 'Fish', emoji: '🐟', questId: 'loaves' },
        { id: 'fish2', x: 12, y: 8, name: 'Fish', emoji: '🐟', questId: 'loaves' },
        { id: 'fish3', x: 34, y: 6, name: 'Fish', emoji: '🐟', questId: 'loaves' },
        { id: 'scroll-gal', x: 34, y: 20, name: 'Scroll of the Lake', emoji: '📜',
          codex: { title: 'Sea of Galilee', text: 'A real lake 13 miles long, 700 feet below sea level. Sudden storms funnel through the hills — which is why the disciples feared the waves, and why walking on them stunned them.' } },
        { id: 'scroll-sermon', x: 6, y: 2, name: 'Scroll of the Mount', emoji: '📜',
          codex: { title: 'Blessed Are the Poor', text: 'Matthew 5-7: the Beatitudes open with those who have nothing to commend them — the poor in spirit, the meek, the persecuted. The kingdom is a gift to receivers, not a wage to earners; yet the same sermon demands a righteousness that exceeds the scribes’ (5:20). Grace and obedience are not rivals in Jesus’ teaching — the tree is known by its fruit (7:16).' } },
        { id: 'scroll-signs', x: 34, y: 10, name: 'The Sign Book', emoji: '📜', questId: 'signs' }
      ],
      quests: [
        { id: 'nets', name: '🥅 Mended Nets', giver: 'peter',
          briefing: 'Gather 3 nets and bring them to Peter.',
          steps: [{ text: 'Gather nets', need: 3 }, { text: 'Return to Peter', talk: 'peter' }],
          reward: { light: 14, codex: { title: 'Fishers of Men', text: 'Luke 5: after a night with nothing, Peter’s nets break with fish. Jesus says, "From now on you will catch people." Peter leaves everything — the biggest catch becomes the catcher.' } } },
        { id: 'loaves', name: '🍞 Loaves & Fishes', giver: 'teacher',
          briefing: 'Gather 5 baskets of food for the crowd.',
          steps: [{ text: 'Gather food', need: 5 }, { text: 'Return to the Teacher', talk: 'teacher' }],
          reward: { light: 14, codex: { title: 'Five Thousand Fed', text: 'John 6: five loaves and two fish feed 5,000 — with twelve baskets left over. It echoes the manna in the wilderness: God provides, with abundance left to share.' } } },
        { id: 'signs', name: '❓ Public Signs', giver: 'cynic',
          briefing: 'Hear the objection, bring the sign book, return.',
          steps: [{ text: 'Hear the cynic', talk: 'cynic' }, { text: 'Find the sign book', need: 1 }, { text: 'Return to the cynic', talk: 'cynic' }],
          reward: { light: 14, codex: { title: 'Public Signs', text: 'Mark 2:1-12: Jesus heals a paralyzed man in a crowded house, in view of opponents who question his authority — and the man walks out carrying his mat. The healing is tied to the claim "your sins are forgiven," which only God can make; Jesus says he does it "so that you may know that the Son of Man has authority on earth to forgive sins." The Gospels present miracles as public signs with witnesses and include the skeptics (Mark 3:22; John 11:47). Faith is not credulity — the question is what you make of the sign. An ancient report cannot be rerun in a laboratory; the claim is about what happened and what it meant.' } } }
      ],
      trial: {
        title: '⏳ Order the Gospel',
        events: ['Born in Bethlehem', 'Baptized in the Jordan', 'Calms the storm', 'Rises on the third day'],
        note: 'The way west sleeps until the ages stand in order.'
      },
      next: 'wilderness',
      thread: 'Empires rose and fell; prophets whispered of a Servant who would come. Now, on this lake, He walks.',
      intro: {
        date: 'c. AD 27–30',
        facts: [
          'The Sea of Galilee is a real lake, 13 miles long and 700 feet below sea level — sudden hill-funneled storms terrified even professional fishermen.',
          'Galilee sat on trade crossroads; its towns heard Greek, Aramaic and more — perfect ground for news that would travel.',
          'Synagogues, fishing boats, tax collectors: ordinary life into which the extraordinary walked.'
        ],
        verse: 'Mark 1:17 — "Follow me, and I will make you fishers of men."'
      }
    },
    {
      id: 'wilderness', name: 'The Wilderness', sub: 'Bread from heaven', sky: [40, 30, 16],
      ground: ['#a68a56', '#99804f'], water: '#2a9d8f', accent: '#e9c46a',
      map: [
        'RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR',
        'R......................................R',
        'R....N..................R..............R',
        'R..........F.................R.........R',
        'R......***......................R......R',
        'R...............................R......R',
        'R............W.............R...........R',
        'R.....R......***................R......R',
        'R......................................R',
        'R.....................N........R.......R',
        'R........F...................R.........R',
        'R................***............R......R',
        'R..........................R....***...R',
        'R......R.....................R.........R',
        'R......................................R',
        'R...................R..........R.......R',
        'R.........***..................R.......R',
        'R............................R...R....R',
        'R............W...............R.........R',
        'R......................................R',
        'R.......................R........o.....R',
        'R......................................R',
        'R..........R..............R..........R.R',
        'RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR'
      ],
      playerStart: { x: 5, y: 21 },
      foes: [{ x: 30, y: 8, kind: 'slinger' }, { x: 8, y: 16, kind: 'ambusher' }],
      npcs: [
        { id: 'guide', x: 10, y: 5, name: 'The Guide', emoji: '🧔', color: '#b08968',
          lines: ['Forty years, traveler. Forty years of sand and promise.', 'Each dawn brings manna — gather 4 portions for the camp, and I will tell you of the rock that gave water.'],
          quest: 'manna' },
        { id: 'caleb', x: 20, y: 9, name: 'Caleb', emoji: '🗡️', color: '#7f5539',
          lines: ['The murmurs take shape in the dark, friend — frightening shadows.', 'Stay close and be brave: drive back 2 shadows and the camp will rest. Use E when they close in!'],
          quest: 'murmurs' },
        { id: 'cook', x: 14, y: 18, name: 'Cook', emoji: '👩‍🍳', color: '#e9c46a',
          lines: ['Manna again! Grind it, bake it — it tastes like honey wafers.', 'They say the rock followed them. Drink deep, traveler.'] },
        { id: 'weary', x: 33, y: 5, name: 'Weary Traveler', emoji: '❓', color: '#8d99ae',
          lines: ['A loving God does not march his children into a desert to die. Forty years of sand is cruelty dressed up as a plan.', 'They say the desert was a test with a purpose. Bring me the word that explains it — and do not soften the deaths.'],
          quest: 'testing' }
      ],
      relics: [
        { id: 'manna1', x: 7, y: 4, name: 'Manna', emoji: '🥖', questId: 'manna' },
        { id: 'manna2', x: 12, y: 7, name: 'Manna', emoji: '🥖', questId: 'manna' },
        { id: 'manna3', x: 20, y: 11, name: 'Manna', emoji: '🥖', questId: 'manna' },
        { id: 'manna4', x: 30, y: 16, name: 'Manna', emoji: '🥖', questId: 'manna' },
        { id: 'manna5', x: 10, y: 19, name: 'Manna', emoji: '🥖', questId: 'manna' },
        { id: 'water1', x: 22, y: 3, name: 'Water', emoji: '💧', questId: 'water' },
        { id: 'water2', x: 26, y: 3, name: 'Water', emoji: '💧', questId: 'water' },
        { id: 'water3', x: 23, y: 5, name: 'Water', emoji: '💧', questId: 'water' },
        { id: 'scroll-man', x: 33, y: 12, name: 'Scroll of Manna', emoji: '📜',
          codex: { title: 'Manna', text: 'Exodus 16: thin flakes like frost, tasting of honey wafers. One omer per person — no storing (except before the Sabbath). God teaches daily dependence.' } },
        { id: 'scroll-testing', x: 6, y: 14, name: 'The Testing Scroll', emoji: '📜', questId: 'testing' }
      ],
      quests: [
        { id: 'manna', name: '🥖 Morning Manna', giver: 'guide',
          briefing: 'Gather 4 portions of manna, then return to the Guide.',
          steps: [{ text: 'Gather manna', need: 4 }, { text: 'Return to the Guide', talk: 'guide' }],
          reward: { light: 12, codex: { title: 'Water from the Rock', text: 'Exodus 17: Moses strikes the rock at Massah and Meribah ("testing" and "quarreling") — and water pours out. Centuries later Paul writes "the Rock was Christ" (1 Corinthians 10:4).' } } },
        { id: 'water', name: '💧 Strike the Rock', giver: 'guide',
          briefing: 'Draw 3 waters and bring them to the Guide.',
          steps: [{ text: 'Draw water', need: 3 }, { text: 'Return to the Guide', talk: 'guide' }],
          reward: { light: 12, codex: { title: 'Forty Years', text: 'Numbers 14: a journey of weeks becomes forty years. An entire generation learns — the hard way — that complaining is not a strategy. Only Caleb and Joshua among that adult generation enter in.' } } },
        { id: 'murmurs', name: '🗡️ Against the Murmurs', giver: 'caleb',
          briefing: 'Drive back 2 shadows. Strike with E when they close in.',
          steps: [{ text: 'Defeat shadows', slay: 2 }],
          reward: { light: 14, codex: { title: 'Caleb’s Different Spirit', text: 'Numbers 14:24 — Caleb "has a different spirit and has followed me fully." Courage, in the Bible, is rarely the absence of giants. It is trust in the middle of them.' } } },
        { id: 'testing', name: '❓ Forty Years of Testing', giver: 'weary',
          briefing: 'Hear the objection, bring the testing scroll, return.',
          steps: [{ text: 'Hear the traveler', talk: 'weary' }, { text: 'Find the scroll', need: 1 }, { text: 'Return to the traveler', talk: 'weary' }],
          reward: { light: 14, codex: { title: 'Care Inside Discipline', text: 'Deuteronomy 8:2-4 says the forty years were "to humble you and test you, to know what was in your heart" — and that their clothes did not wear out and their feet did not swell. Care inside discipline, not carelessness. Scripture does not soften the judgment: that generation died in the wilderness after refusing the land (Numbers 14). The same desert gave manna, water from the rock, quail and the law. First Corinthians 10:1-11 reads it all as written "for our instruction" — formation, not abandonment. Comfort that denies the hard parts is not the Bible’s comfort.' } } }
      ],
      trial: {
        title: '⏳ Order the Wilderness',
        events: ['Manna every morning', 'Water from the rock', 'The ten words from Sinai', 'Forty years of wandering'],
        note: 'The road to Babylon sleeps until the ages stand in order.'
      },
      next: 'exile',
      thread: 'Out of Egypt — but Egypt not yet out of them. A generation will learn daily bread in the sand.',
      intro: {
        date: 'c. 1446–1406 BC (early-date view)',
        facts: [
          'Manna fell six mornings a week for forty years — thin flakes "like frost," tasting of honey wafers.',
          'At Sinai the Ten Words are spoken amid thunder; a traveling tent — the tabernacle — becomes God’s address.',
          'A journey of weeks becomes forty years: complaining, it turns out, is not a strategy.'
        ],
        verse: 'Deuteronomy 8:3 — "Man does not live by bread alone, but by every word that comes from the mouth of the LORD."'
      }
    },
    {
      id: 'exile', name: 'Exile in Babylon', sub: 'By the rivers', sky: [24, 14, 44],
      ground: ['#8a6f4d', '#7d6547'], water: '#3a86ff', accent: '#ffd166',
      map: [
        '########################################',
        '#......................................#',
        '#.....H.............H.............o....#',
        '#........R...................R.........#',
        '#................***.............R.....#',
        '#......................................#',
        '#......W......................H........#',
        '#.............F...........F............#',
        '#....R..........................R......#',
        '#......................................#',
        '#..................N..........N........#',
        '#.........***.................R........#',
        '#..........................H..........#',
        '#.......R...................R..........#',
        '#......................................#',
        '#...............~~~............~~~.....#',
        '#..............~~~~............~~~~...#',
        '#...............~~~............~~~.....#',
        '#......................................#',
        '#....................R........R........#',
        '#........H...................H.........#',
        '#......................................#',
        '#............R.............R..........R#',
        '########################################'
      ],
      playerStart: { x: 5, y: 21 },
      foes: [{ x: 20, y: 8, kind: 'brute' }, { x: 30, y: 21, kind: 'slinger' }],
      npcs: [
        { id: 'daniel', x: 10, y: 5, name: 'Daniel', emoji: '🤲', color: '#4cc9f0',
          lines: ['Three times a day I open my window toward Jerusalem — even here.', 'The lamps of the faithful burn low. Bring 3 oil lamps and I will show you how to pray in exile.'],
          quest: 'lamps' },
        { id: 'scribe', x: 30, y: 13, name: 'Scribe', emoji: '✍️', color: '#e9c46a',
          lines: ['Jeremiah’s letter must reach every family: build houses, plant gardens, seek the city’s welfare.', 'Carry 3 sealed letters for me — the exiles must hear hope.'],
          quest: 'letters' },
        { id: 'weaver', x: 20, y: 20, name: 'Weaver', emoji: '🧵', color: '#b08968',
          lines: ['By the rivers of Babylon we hung our harps — but I kept one string.', 'Sing quietly, traveler. Even here, songs grow.'] },
        { id: 'courtier', x: 33, y: 5, name: 'Babylonian Courtier', emoji: '❓', color: '#8d99ae',
          lines: ['Your city is ash, your temple a ruin. A god who cannot keep his own house is no god at all.', 'You say this was planned? Bring me the word spoken before the walls fell and I will weigh it.'],
          quest: 'decree' }
      ],
      relics: [
        { id: 'lamp1', x: 16, y: 4, name: 'Oil lamp', emoji: '🏮', questId: 'lamps' },
        { id: 'lamp2', x: 10, y: 11, name: 'Oil lamp', emoji: '🏮', questId: 'lamps' },
        { id: 'lamp3', x: 28, y: 19, name: 'Oil lamp', emoji: '🏮', questId: 'lamps' },
        { id: 'letter1', x: 32, y: 6, name: 'Sealed letter', emoji: '✉️', questId: 'letters' },
        { id: 'letter2', x: 12, y: 20, name: 'Sealed letter', emoji: '✉️', questId: 'letters' },
        { id: 'letter3', x: 6, y: 9, name: 'Sealed letter', emoji: '✉️', questId: 'letters' },
        { id: 'scroll-riv', x: 35, y: 12, name: 'Scroll of the River', emoji: '📜',
          codex: { title: 'By the Rivers of Babylon', text: 'Psalm 137: the exiles weep, remembering Zion. Exile was God’s just discipline for long rebellion — yet with mercy. Babylon’s gardens were a wonder — yet God’s people learned home is promise, and one day Christ will judge all with mercy and justice (Matthew 25; Revelation 20).' } },
        { id: 'scroll-jeremiah', x: 6, y: 14, name: 'Jeremiah’s Scroll', emoji: '📜', questId: 'decree' }
      ],
      quests: [
        { id: 'lamps', name: '🏮 Lamps in Exile', giver: 'daniel',
          briefing: 'Gather 3 oil lamps, then return to Daniel.',
          steps: [{ text: 'Gather lamps', need: 3 }, { text: 'Return to Daniel', talk: 'daniel' }],
          reward: { light: 14, codex: { title: 'Daniel’s Open Window', text: 'Daniel 6:10 — exiled, threatened, Daniel still kneels three times a day facing Jerusalem. Living faith shows itself: faithfulness is a thankful schedule kept when no one applauds (James 2:17).' } } },
        { id: 'letters', name: '✉️ Jeremiah’s Letters', giver: 'scribe',
          briefing: 'Deliver hope: carry 3 letters, then return to the Scribe.',
          steps: [{ text: 'Carry letters', need: 3 }, { text: 'Return to the Scribe', talk: 'scribe' }],
          reward: { light: 14, codex: { title: 'Seek the City’s Welfare', text: 'Jeremiah 29: to exiles in Babylon God says: build houses, plant gardens, marry — and "seek the welfare of the city." Bloom where you are planted, even in exile.' } } },
        { id: 'still', name: '🦁 Be Still', giver: 'daniel',
          briefing: 'Drive back 2 shadows. The lions’ den taught Daniel: stillness is strength.',
          steps: [{ text: 'Defeat shadows', slay: 2 }],
          reward: { light: 14, codex: { title: 'The Lions’ Den', text: 'Daniel 6: a night among hungry lions — and not a scratch. Darius the king cannot sleep; Daniel can. Peace is the real miracle in the den.' } } },
        { id: 'decree', name: '❓ The Seventy Years', giver: 'courtier',
          briefing: 'Hear the objection, bring Jeremiah’s scroll, return.',
          steps: [{ text: 'Hear the courtier', talk: 'courtier' }, { text: 'Find the scroll', need: 1 }, { text: 'Return to the courtier', talk: 'courtier' }],
          reward: { light: 14, codex: { title: 'A Dated Hope', text: 'Jeremiah 25:11-12 announces seventy years of Babylonian rule, and Jeremiah 29:10 promises a return when that span is complete. Isaiah 44:28-45:1 goes further, naming Cyrus as the ruler who will release the captives — critical scholarship reads those chapters as addressed to exiles already in Babylon, the traditional view as prophecy beforehand. Either way the text presents exile as covenant discipline with a horizon, not a defeated god, and Ezra 1 records Cyrus’s decree going out (538 BC). A claim with a date can be checked against the calendar — unusual in ancient apology.' } } }
      ],
      trial: {
        title: '⏳ Order the Exile',
        events: ['Carried to Babylon', 'The writing on the wall', 'The lions’ den', 'Return under Cyrus'],
        note: 'The road to the upper room sleeps until the ages stand in order.'
      },
      next: 'church',
      thread: 'The kingdom fell under God’s just judgment for long rebellion (2 Chronicles 36), and the temple burned. Yet even in Babylon, lamps still burn — mercy remains — and a king will send them home.',
      intro: {
        date: '586–538 BC',
        facts: [
          'Babylon was the New York of the ancient world — Greek writers counted its hanging gardens among the wonders.',
          'Daniel served pagan kings through the whole exile without bending; his open window faced Jerusalem three times a day.',
          'In 538 BC Cyrus of Persia let the exiles return — the Cyrus Cylinder, dug from Babylon’s ruins, echoes the same royal policy of sending peoples home.'
        ],
        verse: 'Jeremiah 29:11 — "For I know the plans I have for you... plans to prosper you and not to harm you, plans to give you hope and a future."'
      }
    },
    {
      id: 'church', name: 'The Early Church', sub: 'To the ends of the earth', sky: [52, 28, 58],
      ground: ['#6a7c4f', '#5f7047'], water: '#4cc9f0', accent: '#f9c74f',
      map: [
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
        'T......................................T',
        'T......H...........H...........F.......T',
        'T............R...............R.........T',
        'T...................***..........R.....T',
        'T......................................T',
        'T........W.................H...........T',
        'T...............F........F.............T',
        'T.....R.......................R........T',
        'T......................................T',
        'T.....................H........H.......T',
        'T..........***................R........T',
        'T.........................H....***.....T',
        'T.......R...................R..........T',
        'T......................................T',
        'T.................R..........R.........T',
        'T...........~~~.............~~~........T',
        'T..........~~~~.............~~~~.......T',
        'T...........~~~.............~~~........T',
        'T......................................T',
        'T.........H.................H..........T',
        'T...............................o......T',
        'T.............R.............R..........T',
        'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'
      ],
      playerStart: { x: 5, y: 19 },
      foes: [{ x: 30, y: 9, kind: 'brute' }, { x: 8, y: 16, kind: 'darter' }, { x: 18, y: 4, kind: 'ambusher' }],
      npcs: [
        { id: 'stephen', x: 18, y: 5, name: 'Stephen', emoji: '😇', color: '#f9c74f',
          lines: ['They are hungry again — always hungry! And glad, always glad.', 'Gather 4 baskets of bread for the fellowship meal. No one eats alone here.'],
          quest: 'bread' },
        { id: 'mary', x: 27, y: 13, name: 'Mary', emoji: '🙏', color: '#e0aaff',
          lines: ['I have kept all these things in my heart since Bethlehem.', 'Tell Paul what you have seen — every witness matters.'] },
        { id: 'paul', x: 12, y: 20, name: 'Paul', emoji: '📜', color: '#90be6d',
          lines: ['From persecutor to preacher — grace has a sense of humor.', 'Wolves circle the young flock. Drive back 2 shadows with E, then tell Stephen all is well.'],
          quest: 'wolves' },
        { id: 'doubter', x: 33, y: 5, name: 'Corinthian Doubter', emoji: '❓', color: '#8d99ae',
          lines: ['The dead do not rise. A walking corpse is a tale for children — give me evidence, not wishes.', 'Bring me the oldest creed you can find — the one Paul received and delivered — and I will weigh it.'],
          quest: 'resurrection' }
      ],
      relics: [
        { id: 'bread1', x: 19, y: 4, name: 'Bread', emoji: '🍞', questId: 'bread' },
        { id: 'bread2', x: 12, y: 11, name: 'Bread', emoji: '🍞', questId: 'bread' },
        { id: 'bread3', x: 28, y: 12, name: 'Bread', emoji: '🍞', questId: 'bread' },
        { id: 'bread4', x: 20, y: 19, name: 'Bread', emoji: '🍞', questId: 'bread' },
        { id: 'scroll-fire', x: 34, y: 21, name: 'Scroll of Fire', emoji: '📜',
          codex: { title: 'Wind and Fire', text: 'Acts 2: a sound like violent wind, tongues as of fire, and suddenly Galileans speak the tongues of a dozen nations. Three thousand believe in one day — the church’s birthday party.' } },
        { id: 'scroll-chief-end', x: 20, y: 9, name: 'Scroll of the Chief End', emoji: '📜',
          codex: { title: 'Man’s Chief End', text: 'Westminster Shorter Catechism Q1 (1647): "Man’s chief end is to glorify God, and to enjoy Him for ever." Three centuries of Reformed children memorized this first — enjoy is a duty, not a bonus.' } },
        { id: 'scroll-table', x: 5, y: 2, name: 'Scroll of the Table', emoji: '📜',
          codex: { title: 'The Lord’s Table', text: '1 Corinthians 11:23-26: Paul hands on what he received — bread broken, cup poured out, a proclamation of the Lord’s death until he comes. The Supper is a memorial and a participation, a family meal for the baptised that looks backward to the cross, inward to the church’s unity, and forward to the kingdom (Matt 26:29).' } },
        { id: 'scroll-creed', x: 6, y: 14, name: 'The Oldest Creed', emoji: '📜', questId: 'resurrection' }
      ],
      quests: [
        { id: 'bread', name: '🍞 The Fellowship Meal', giver: 'stephen',
          briefing: 'Gather 4 baskets of bread, then return to Stephen.',
          steps: [{ text: 'Gather bread', need: 4 }, { text: 'Return to Stephen', talk: 'stephen' }],
          reward: { light: 14, codex: { title: 'Breaking Bread', text: 'Acts 2:42-47 — the first Christians share meals "with glad and generous hearts." The Lord’s Supper begins as supper: ordinary food made holy by sharing.' } } },
        { id: 'tongues', name: '🔥 Every Tongue', giver: 'stephen',
          briefing: 'Carry the witness: Stephen → Mary → Paul → Stephen.',
          steps: [{ text: 'Hear Stephen', talk: 'stephen' }, { text: 'Tell Mary', talk: 'mary' }, { text: 'Tell Paul', talk: 'paul' }, { text: 'Return to Stephen', talk: 'stephen' }],
          reward: { light: 14, codex: { title: 'To the Ends of the Earth', text: 'Acts 1:8 gives the whole plot: Jerusalem, Judea, Samaria, "to the end of the earth." The book of Acts never really ends — chapter 29 is being written now.' } } },
        { id: 'wolves', name: '🐺 Guard the Flock', giver: 'paul',
          briefing: 'Drive back 2 shadows, then tell Stephen.',
          steps: [{ text: 'Defeat shadows', slay: 2 }, { text: 'Tell Stephen', talk: 'stephen' }],
          reward: { light: 14, codex: { title: 'Wolves Among Sheep', text: 'Acts 20:29 — Paul warns that wolves will come. The shepherd’s answer is older than armor: stay awake, stay together, and strike when darkness closes in.' } } },
        { id: 'resurrection', name: '❓ The Oldest Creed', giver: 'doubter',
          briefing: 'Hear the objection, bring the oldest creed, return.',
          steps: [{ text: 'Hear the doubter', talk: 'doubter' }, { text: 'Find the oldest creed', need: 1 }, { text: 'Return to the doubter', talk: 'doubter' }],
          reward: { light: 14, codex: { title: 'He Is Risen Indeed', text: '1 Corinthians 15:3-8 is a creed Paul "received" and "delivered" — rabbinic terms for handing on fixed tradition. Most scholars, skeptical ones included, date it to within a few years of the cross: too early for legend to replace the core. It names witnesses — Peter, the Twelve, five hundred at once (most still alive to be questioned when Paul wrote, c. AD 55), James the skeptic brother, and Paul the persecutor. The authorities who could have produced the body instead claimed it stolen (Matt 28:13) — conceding the tomb was empty. The disciples went from cowering to bold proclamation, and would not die for what they knew they had invented.' } } }
      ],
      trial: {
        title: '⏳ Order the Church',
        events: ['The upper room', 'Wind and fire', 'Three thousand believe', 'To the ends of the earth'],
        note: 'The road to Nicaea sleeps until the ages stand in order.'
      },
      next: 'creeds',
      thread: 'Cross, tomb, upper room. The story that began in a garden has grown to the ends of the earth — and it is still being written.',
      intro: {
        date: 'AD 30 and onward',
        facts: [
          'At Pentecost, wind and fire fall on 120 believers; Peter preaches once and 3,000 are baptized — in a single day.',
          'The first Christians share meals "with glad and generous hearts" (Acts 2:46) — the church begins at a table.',
          'Acts 1:8 gives the whole plot: Jerusalem, Judea, Samaria, "to the end of the earth." Chapter 29 is being written now.'
        ],
        verse: 'Acts 1:8 — "You will be my witnesses in Jerusalem and in all Judea and Samaria, and to the end of the earth."'
      }
    },
    {
      id: 'creeds', name: 'Creeds & Councils', sub: 'One substance with the Father', sky: [26, 18, 52],
      ground: ['#7a6c8f', '#6f6385'], water: '#3a86ff', accent: '#ffd166',
      map: [
        '########################################',
        '#......................................#',
        '#.......H...........H...........F......#',
        '#............R...............R.........#',
        '#...................***..........R.....#',
        '#......................................#',
        '#........W.................H...........#',
        '#...............F........F.............#',
        '#.....R.......................R........#',
        '#......................................#',
        '#.....................H........H.......#',
        '#..........***................R........#',
        '#.........................H....***.....#',
        '#.......R...................R..........#',
        '#......................................#',
        '#.................R..........R.........#',
        '#...........~~~.............~~~........#',
        '#..........~~~~.............~~~~.......#',
        '#...........~~~.............~~~........#',
        '#......................................#',
        '#.........H.................H..........#',
        '#...............................o......#',
        '#.............R.............R..........#',
        '########################################'
      ],
      playerStart: { x: 5, y: 21 },
      foes: [{ x: 28, y: 8, kind: 'slinger' }, { x: 8, y: 16, kind: 'brute' }],
      npcs: [
        { id: 'athanasius', x: 14, y: 5, name: 'Athanasius', emoji: '⛪', color: '#e9c46a',
          lines: ['They say Christ is a creature — the highest creature, but a creature. I say: a creature cannot save creatures.', 'Gather 3 council testimonies, and we will answer from Scripture together.'],
          quest: 'testimony' },
        { id: 'follower', x: 26, y: 10, name: 'Follower of Arius', emoji: '❓', color: '#8d99ae',
          lines: ['A bleeding God? Impossible. "There was when He was not" — that is logic.', 'Bring me John’s own testimony — a scroll by the fountain — and I will read it. If it says what you claim, I will yield.'],
          quest: 'doubt' },
        { id: 'deacon', x: 20, y: 20, name: 'Deacon', emoji: '🕯️', color: '#90be6d',
          lines: ['The confession spreads faster than the confusion: shadows gather where truth is debated.', 'Drive back 2 shadows. Hold the line of Nicaea!'],
          quest: 'line' }
      ],
      relics: [
        { id: 'test1', x: 19, y: 4, name: 'Testimony', emoji: '📜', questId: 'testimony' },
        { id: 'test2', x: 12, y: 11, name: 'Testimony', emoji: '📜', questId: 'testimony' },
        { id: 'test3', x: 28, y: 12, name: 'Testimony', emoji: '📜', questId: 'testimony' },
        { id: 'john1', x: 34, y: 21, name: 'John’s Testimony', emoji: '📜', questId: 'doubt' },
        { id: 'scroll-mss', x: 36, y: 6, name: 'Scroll of Copies', emoji: '📜',
          codex: { title: 'Thousands of Witnesses', text: 'The New Testament survives in some 5,700 catalogued Greek manuscripts, plus thousands more in Latin and other tongues — by far the best-attested book of antiquity. Small copy-differences exist, as in all hand-copies, yet scholars find no essential doctrine resting on a disputed reading. Fragments like P52 (a scrap of John, c.100-200) land within decades of the events.' } }
      ],
      quests: [
        { id: 'testimony', name: '📜 Council Testimonies', giver: 'athanasius',
          briefing: 'Gather 3 testimonies, then return to Athanasius.',
          steps: [{ text: 'Gather testimonies', need: 3 }, { text: 'Return to Athanasius', talk: 'athanasius' }],
          reward: { light: 14, codex: { title: 'Homoousios', text: 'Nicaea, AD 325: 318 bishops by tradition confess Christ "of one substance (homoousios) with the Father" — fully God. He also became fully man, one Person in two natures (Chalcedon 451). Athanasius — exiled five times — anchored it in John 1:1 ("the Word was God"), John 8:58, and Thomas’s cry "My Lord and my God!" (John 20:28).' } } },
        { id: 'doubt', name: '❓ Answering Arius', giver: 'follower',
          briefing: 'Hear the objection, bring John’s testimony, return.',
          steps: [{ text: 'Hear the follower', talk: 'follower' }, { text: 'Find John’s testimony', need: 1 }, { text: 'Return to the follower', talk: 'follower' }],
          reward: { light: 14, codex: { title: 'Was Jesus Created?', text: 'Arius taught "there was when He was not." The church answered: if Christ is a creature, no creature can bear infinite wrath — and worship of Him would be idolatry. Only God incarnate — fully God and fully man (Chalcedon) — saves: "the Word became flesh" (John 1:14).' } } },
        { id: 'line', name: '🛡️ Hold the Line', giver: 'deacon',
          briefing: 'Drive back 2 shadows.',
          steps: [{ text: 'Defeat shadows', slay: 2 }],
          reward: { light: 14, codex: { title: 'Chalcedon 451', text: 'A century after Nicaea, Chalcedon confesses Christ "truly God and truly man... in two natures, without confusion, without change, without division, without separation." Precision is pastoral: get Christ wrong and comfort collapses.' } } }
      ],
      trial: {
        title: '⏳ Order the Councils',
        events: ['Fire under Rome', 'Constantine’s edict of toleration', 'Nicaea 325', 'Chalcedon 451'],
        note: 'The road to Wittenberg sleeps until the ages stand in order.'
      },
      next: 'reformation',
      thread: 'The apostles’ grandchildren faced lions; their grandchildren faced subtler beasts — ideas. The church learned to confess, precisely, who Christ is.',
      intro: {
        date: 'AD 64–451',
        facts: [
          'Rome sporadically persecuted Christians for nearly 250 years; tradition remembers martyrs singing on their way in.',
          'In 313 Constantine and Licinius granted toleration at Milan; in 325 he summoned 318 bishops by tradition to Nicaea.',
          'The Nicene Creed is still confessed weekly by hundreds of millions — among the most-recited texts in history.'
        ],
        verse: 'John 1:1 — "In the beginning was the Word, and the Word was with God, and the Word was God."'
      }
    },
    {
      id: 'reformation', name: 'Reformation', sub: 'Here I stand', sky: [50, 26, 20],
      ground: ['#8a7a5c', '#7d6e54'], water: '#2a9d8f', accent: '#ffd166',
      map: [
        '########################################',
        '#......................................#',
        '#......H............H...........F.....#',
        '#..........R.................R........#',
        '#.................***............R....#',
        '#......................................#',
        '#.......W...................H.........#',
        '#..............F..........F...........#',
        '#......R.....................R........#',
        '#......................................#',
        '#....................H.........H......#',
        '#...........***...............R.......#',
        '#........................H.....***....#',
        '#........R...................R.........#',
        '#......................................#',
        '#................R...........R........#',
        '#............~~~...........~~~........#',
        '#...........~~~~...........~~~~.......#',
        '#............~~~...........~~~........#',
        '#......................................#',
        '#..........H................H.........#',
        '#..............................o......#',
        '#..............R.............R.........#',
        '########################################'
      ],
      playerStart: { x: 5, y: 21 },
      foes: [{ x: 30, y: 8, kind: 'charger' }, { x: 8, y: 16, kind: 'slinger' }, { x: 22, y: 14, boss: true, kind: 'charger' }],
      npcs: [
        { id: 'luther', x: 12, y: 5, name: 'Luther', emoji: '⚒️', color: '#4a4e9e',
          lines: ['I posted 95 theses on that door and the world caught fire. I only wanted a debate!', 'Five scrolls carry the whole recovery — the five solas. Gather them all and bring them to me.'],
          quest: 'solas' },
        { id: 'seller', x: 30, y: 13, name: 'Pardoner', emoji: '💰', color: '#9c6644',
          lines: ['Coins in the coffer, souls out of purgatory! Grace for sale — going cheap!', 'But tell me, friend — if pardon can be priced, why does Paul say the righteous live by faith and not by payment? True repentance turns from sin to Christ, not to coins.', 'Bring me Paul’s own letter — the scroll by the east fountain — and read Romans 1:17: “But the righteous shall live by faith.” We hold thousands of copies — small differences, one gospel, no essential doctrine at stake. Many sincere folk loved Christ yet were misled; come, read freely — grace is received by repentant faith, never bought, and Christ welcomes you.'],
          quest: 'price' },
        { id: 'printer', x: 20, y: 20, name: 'Printer', emoji: '🖨️', color: '#e9c46a',
          lines: ['My press prints 3,000 pages a day. Ideas used to travel at walking pace — now they fly.', 'Darkness hates light, friend. Drive back 2 shadows while the ink dries!'],
          quest: 'stand' }
      ],
      relics: [
        { id: 'sola1', x: 18, y: 4, name: 'Sola Scriptura', emoji: '📜', questId: 'solas' },
        { id: 'sola2', x: 13, y: 11, name: 'Sola Fide', emoji: '📜', questId: 'solas' },
        { id: 'sola3', x: 27, y: 12, name: 'Sola Gratia', emoji: '📜', questId: 'solas' },
        { id: 'sola4', x: 20, y: 19, name: 'Solus Christus', emoji: '📜', questId: 'solas' },
        { id: 'sola5', x: 33, y: 6, name: 'Soli Deo Gloria', emoji: '📜', questId: 'solas' },
        { id: 'romans1', x: 35, y: 21, name: 'Paul’s Letter', emoji: '📜', questId: 'price' },
        { id: 'scroll-priesthood', x: 4, y: 2, name: 'Scroll of the Priesthood', emoji: '📜',
          codex: { title: 'A Royal Priesthood', text: '1 Peter 2:5,9: all believers are living stones and a holy priesthood, set apart to proclaim God’s excellencies. The Reformation recovered this not as a licence to ignore ordained ministry but as the loss of a mediator-caste: Christ is the one priest, and the whole church lives by his priesthood (Heb 7:24-25).' } },
        { id: 'scroll-theses', x: 10, y: 16, name: 'Scroll of Theses', emoji: '📜',
          codex: { title: 'Here I Stand', text: 'October 31, 1517: Luther sends 95 Theses (by tradition posted at Wittenberg) — his first calls for whole-life repentance, turning to Christ. 1521: summoned to Worms, he refuses to recant — "Here I stand" as tradition reports it. 1530: the Augsburg Confession defines Lutheran faith. Many medieval believers loved Christ sincerely amid error; conscience, bound by Scripture, moves empires.' } }
      ],
      quests: [
        { id: 'solas', name: '📜 The Five Solas', giver: 'luther',
          briefing: 'Gather the 5 solas, then return to Luther.',
          steps: [{ text: 'Gather the solas', need: 5 }, { text: 'Return to Luther', talk: 'luther' }],
          reward: { light: 16, codex: { title: 'The Five Solas', text: 'Sola Scriptura (Scripture alone), Sola Fide (faith alone), Sola Gratia (grace alone), Solus Christus (Christ alone), Soli Deo Gloria (glory to God alone). Five Latin watchwords (later summary): salvation is God’s work, received by living trust — faith alone, never alone (James 2:17) — revealed in Scripture.' } } },
        { id: 'price', name: '💰 What Grace Costs', giver: 'seller',
          briefing: 'Hear the pardoner, bring Paul’s letter, return.',
          steps: [{ text: 'Hear the pardoner', talk: 'seller' }, { text: 'Find Paul’s letter', need: 1 }, { text: 'Return to the pardoner', talk: 'seller' }],
          reward: { light: 14, codex: { title: 'The Righteous Shall Live by Faith', text: 'Romans 1:17 broke Luther in the tower: "But the righteous shall live by faith" — righteousness is GIVEN to repentant faith, not achieved. Tetzel’s indulgences sold what Christ gives — "without money and without price" (Isaiah 55:1). Grace for sale is grace denied. At the Last Day Christ will judge all (Matthew 25; Revelation 20), so turn and trust Him now.' } } },
        { id: 'stand', name: '🖨️ While the Ink Dries', giver: 'printer',
          briefing: 'Drive back 2 shadows.',
          steps: [{ text: 'Defeat shadows', slay: 2 }],
          reward: { light: 14, codex: { title: 'The Press and the Word', text: 'Gutenberg’s press (c. 1440) printed some 180 Bibles; by 1500, presses had produced millions of books. Luther is reported to have called printing "God’s highest act of grace" — technology in service of truth, then as now.' } } }
      ],
      trial: {
        title: '⏳ Order the Reformation',
        events: ['95 Theses nailed', 'Here I stand at Worms', 'Augsburg Confession', 'Geneva trains pastors'],
        note: 'The final seal. Order the ages to witness the dawn.'
      },
      next: null,
      thread: 'A monk, a press, and five Latin words recovered the gospel of grace — and, with Tyndale after Luther, put a Bible in the plowboy’s hands, before Christ returns to judge with mercy and justice.',
      intro: {
        date: '1517–1564',
        facts: [
          'Indulgences funded St. Peter’s Basilica; Tetzel’s jingle promised souls out of purgatory for coins.',
          'Luther translated the New Testament into German in eleven weeks at Wartburg — the language of the people, at last.',
          'Calvin’s Geneva trained hundreds of pastors and sent them across Europe; Knox took the fire to Scotland.'
        ],
        verse: 'Romans 1:17 — "But the righteous shall live by faith."'
      }
    }
  ]
};

/* Normalize: pad ragged rows with the border tile so every map is rectangular. */
(function () {
  var A = window.ATLAS;
  A.eras.forEach(function (e) {
    var w = Math.max.apply(null, e.map.map(function (r) { return r.length; }));
    var b = e.map[0][0];
    e.map = e.map.map(function (r) { while (r.length < w) r += b; return r; });
    (e.quests || []).forEach(function (q) { q.era = e.id; });
  });
})();
