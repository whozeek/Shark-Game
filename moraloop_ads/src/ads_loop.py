"""Loop-format shorts: a regular Moraloop short wrapped by loop_ad.py with
(1) an open-loop flash on the first frame, (2) a buried 1-second fast cut mid-video,
and (3) a last frame that matches the first so the video replays seamlessly.
Render one with:  python3 loop_ad.py render ../loops <id>
"""
from ads_spec import S, M

ADS = [
    dict(id="l001_dont_tell_her", title="Don’t Tell Her", made_on="2026-10-26",
         hook="what did the last text say?",
         # phone thread: shown full-size for a few frames at the start, and in a 1s fast cut mid-video
         thread=dict(contact="Jordan", stamp="Sat 11:48 PM", msgs=[
             "hey, you up?",
             "ok I booked it for Saturday",
             "she can NOT find out before then",
             "I’ll explain everything tomorrow ❤️",
             "don’t tell her.",
         ]),
         cut_beat=1,  # the fast cut lands inside this scene beat (0-based)
         beats=[
             S("Your best friend’s partner texts you. Late at night.", ["you"], "see", ["📱", "🌙", "💬"],
               "shock", set="home_night"),
             S("Something about Saturday. Then: “Don’t tell her.”", ["you"], "think", ["📱", "🤫"], "worried",
               set="home_night"),
             M("Did you catch the whole thread?"),
         ], close="Do you tell your friend, or keep quiet?"),

    # Trend: Reddit posts about being uninvited from a childhood friend's wedding a week out (Oct 2026)
    dict(id="l002_the_uninvite", title="The Uninvite", made_on="2026-10-26",
         hook="why were you uninvited?",
         thread=dict(contact="Casey", stamp="Sun 9:12 PM", msgs=[
             "I hate doing this over text",
             "the venue cut us to 60 people",
             "we had to pick old friends or new",
             "so sorry. drinks after the honeymoon?",
             "don’t hate me 🙏",
         ]),
         cut_beat=1,
         beats=[
             S("Your childhood friend uninvites you from their wedding. One week before.", ["you"], "see",
               ["📱", "💍", "💔"], "shock", set="home"),
             S("Your gift is already bought and wrapped.", ["you"], "think", ["🎁", "🤔"], "worried", set="home"),
             M("Did you read the whole text?"),
         ], close="Do you still send the gift, or keep it?"),

    # Trend: group-costume chats on TikTok ("47 ideas, zero decisions") the week before Halloween (Oct 2026)
    dict(id="l003_the_fifth_costume", title="The Fifth Costume", made_on="2026-10-26",
         hook="what did the group chat decide?",
         thread=dict(contact="Costume Crew", stamp="Mon 6:40 PM", msgs=[
             "ok it’s settled: the four seasons 🍂",
             "wait, aren’t we five?",
             "maybe a fifth season? idk",
             "you weren’t on when we voted",
             "your call 🤷",
         ]),
         cut_beat=1,
         beats=[
             S("Your friends pick a group costume for four people. There are five of you.",
               ["friend", "friend2", "you"], "say", ["🎃", "👥", "🍂"], "worried", others="happy", set="home"),
             S("The costumes are already ordered. Halloween is Saturday.", ["you"], "think", ["📦", "👻", "🗓️"],
               "worried", set="home"),
             M("Did you catch the whole group chat?"),
         ], close="Do you sit this one out, or ask them to change?"),

    # Trend: viral posts about being let go the same day you give notice (BuzzFeed/Reddit, Oct 21 2026)
    dict(id="l004_the_two_weeks", title="The Two Weeks", made_on="2026-10-27",
         hook="what happened when they quit?",
         thread=dict(contact="Alex", stamp="Fri 5:02 PM", msgs=[
             "they cut my access in 20 min",
             "HR said effective immediately",
             "lost two weeks of pay",
             "but my boss wrote a great reference",
             "do what’s best",
         ]),
         cut_beat=1,
         beats=[
             S("You have a new job lined up. Time to tell your boss.", ["you"], "think", ["💼", "✉️", "👋"],
               "worried", set="office"),
             S("Last week, your coworker gave notice and was let go that same day.", ["coworker", "you"], "tell",
               ["📦", "🚪"], "shock", others="worried", set="office"),
             M("Did you read what your coworker sent?"),
         ], close="Do you give two weeks’ notice, or leave without it?"),

    # Trend: viral NYC neighbors trading notes through facing windows (Instagram, Oct 2026)
    dict(id="l005_the_window_note", title="The Window Note", made_on="2026-10-27",
         hook="what does the note say?",
         note=dict(title="Hey, neighbor", lines=[
             "sorry about last night 😳",
             "I didn’t know anyone could see 💃",
             "can we pretend it never happened?",
             "or...",
             "coffee?",
         ]),
         cut_beat=1,
         beats=[
             S("Last night you saw your neighbor across the way dancing. Badly. They saw you see.", ["you"],
               "laugh", ["🪟", "💃", "😳"], "laugh", set="home_night"),
             S("This morning, a note is taped to their window.", ["you"], "see", ["🪟", "📝"], "shock",
               set="home"),
             M("Did you catch the whole note?"),
         ], close="Do you write back, or act like you never saw it?"),

    # Trend: viral TikTok about a Hinge date that switched to a pricier spot, then asked about the bill (Oct 22 2026)
    dict(id="l006_the_second_spot", title="The Second Spot", made_on="2026-10-27",
         hook="what did your date text?",
         thread=dict(contact="Your date", stamp="Sat 11:20 PM", msgs=[
             "had so much fun tonight!",
             "sorry, I picked the pricey place",
             "that dessert tho 🤤",
             "same time next week?",
             "no pressure 🙂",
         ]),
         cut_beat=1,
         beats=[
             S("First date. Halfway through, your date wants to move to a fancier spot.", ["partner", "you"], "say",
               ["🍝", "🥂", "✨"], "happy", others="happy", set="cafe"),
             S("The bill comes. They ask, “How do you want to do this?”", ["partner", "you"], "say", ["🧾", "💳", "❓"],
               "worried", others="neutral", set="cafe"),
             M("Did you catch the whole text?"),
         ], close="Do you split it, or pay for just your own?"),

    # Trend: "Switch Witch" candy-swap debate among parents the week of Halloween (Oct 2026)
    dict(id="l007_the_candy_swap", title="The Candy Swap", made_on="2026-10-27",
         hook="what did the other parents say?",
         thread=dict(contact="Class Parents", stamp="Thu 8:15 PM", msgs=[
             "so are we doing the candy swap?",
             "mine cried last year lol",
             "mine still talks about the toy",
             "dentist says ration it",
             "do what works",
         ]),
         cut_beat=1,
         beats=[
             S("Halloween night. Your kid comes home with a giant bag of candy.", ["kid", "you"], "give",
               ["🎃", "🍬", "🍫"], "shock", others="happy", set="home_night"),
             S("Some parents swap the candy for a toy while kids sleep.", ["you"], "think", ["🍬", "🔄", "🧸"],
               "worried", set="home_night"),
             M("Did you catch the whole group chat?"),
         ], close="Do you swap the candy for a toy, or let them keep it?"),

    # Trend: Reddit/TikTok story about a dinner-party guest sitting on someone's partner's lap (Oct 2026)
    dict(id="l008_the_lap", title="The Lap", made_on="2026-10-27",
         hook="what did the guest text?",
         thread=dict(contact="Morgan", stamp="Sun 10:41 AM", msgs=[
             "lol last night was wild",
             "sorry if the lap thing was weird",
             "we’ve been friends since college",
             "it’s just how we joke",
             "we good? 😅",
         ]),
         cut_beat=1,
         beats=[
             S("Dinner party. Your partner’s old friend sits on their lap. As a joke.", ["friend2", "partner", "you"],
               "laugh", ["🍷", "🪑", "😬"], "shock", others="laugh", set="party"),
             S("Everyone laughs. Your partner laughs too.", ["partner", "you"], "laugh", ["😂", "🤔"], "worried",
               others="laugh", set="party"),
             M("Did you read the whole text?"),
         ], close="Do you say something, or laugh it off?"),

    # Trend: Reddit posts about hosting Thanksgiving again with little help from family (Oct 2026)
    dict(id="l009_the_host_again", title="The Host Again", made_on="2026-10-27",
         hook="what did your sibling say?",
         thread=dict(contact="Sibling", stamp="Tue 7:03 PM", msgs=[
             "so same as last year? 🦃",
             "I can bring dessert",
             "I can help clean up",
             "mom is so excited",
             "you’re the best",
         ]),
         cut_beat=1,
         beats=[
             S("You’ve hosted the big family dinner three years in a row.", ["you"], "think", ["🦃", "🍽️", "🧽"],
               "worried", set="home"),
             S("It costs you hundreds and a week of cooking. But it’s the one day everyone shows up.",
               ["sibling", "you"], "say", ["💸", "🍳", "⏰"], "worried", others="happy", set="home"),
             M("Did you catch the whole thread?"),
         ], close="Do you host again, or say no this year?"),

    # Trend: Reddit post about being "volun-told" to drive a friend's teen to work before dawn (Oct 2026)
    dict(id="l010_the_early_ride", title="The Early Ride", made_on="2026-10-28",
         hook="what did your friend ask?",
         thread=dict(contact="Riley", stamp="Sun 8:47 PM", msgs=[
             "she starts Monday at 6 🙏",
             "it’s right on your way",
             "I’d do it but my shifts…",
             "happy to pay for gas",
             "only if you can",
         ]),
         cut_beat=1,
         beats=[
             S("Your friend’s teen just got a job. It starts at six in the morning.", ["friend", "cousin", "you"],
               "say", ["🚗", "⏰", "🌙"], "worried", others="happy", set="home"),
             S("They ask if you can drive her there. Every day. You’d be up before five.", ["you"], "think",
               ["🚗", "😴", "🌅"], "worried", set="home_night"),
             M("Did you catch the whole text?"),
         ], close="Do you say yes to the rides, or say no?"),

    # Trend: Reddit post about splitting a bigger vacation rental evenly with friends who bring kids (Oct 2026)
    dict(id="l011_the_even_split", title="The Even Split", made_on="2026-10-28",
         hook="what did the trip chat say?",
         thread=dict(contact="Beach Trip", stamp="Tue 9:30 PM", msgs=[
             "bigger house booked 🏠",
             "even split keeps it simple",
             "we’ll cook every night 🍝",
             "you get the ocean room 🌊",
             "sound good?",
         ]),
         cut_beat=1,
         beats=[
             S("Your friend group rents a beach house. Two couples are bringing their kids.",
               ["friend", "friend2", "you"], "say", ["🏖️", "🏠", "👨‍👩‍👧"], "happy", others="happy", set="home"),
             S("So the house got bigger, and pricier. They want to split it evenly.", ["you"], "think",
               ["🏠", "💸", "➗"], "worried", set="home"),
             M("Did you catch the whole chat?"),
         ], close="Do you split it evenly, or ask to pay less?"),

    # Trend: TikTok boss video about a worker calling out over a bad sunburn (Daily Dot, Oct 21 2026)
    dict(id="l012_the_sunburn", title="The Sunburn", made_on="2026-10-28",
         hook="what did your coworker text?",
         thread=dict(contact="Sam (work)", stamp="Mon 6:52 AM", msgs=[
             "you coming in today?",
             "we’re short two people",
             "boss is in a mood lol",
             "it’s fine if you can’t",
             "let me know",
         ]),
         cut_beat=1,
         beats=[
             S("You wake up with a terrible sunburn. Everything hurts.", ["you"], "react", ["☀️", "🔥", "😣"],
               "shock", set="home"),
             S("Your shift starts in an hour. You could still make it.", ["you"], "think", ["⏰", "💼", "🤒"],
               "worried", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you call in sick, or go in?"),

    # Trend: TikTok couple disagreeing over tipping after slow service (Daily Dot, Oct 26 2026)
    dict(id="l013_the_tip", title="The Tip", made_on="2026-10-28",
         hook="what does the receipt say?",
         note=dict(title="Receipt", lines=[
             "2 pasta, 1 salad: $64",
             "Wrong order, remade",
             "Wait: 55 min",
             "Thanks! Jamie ☺",
             "Tip: ____",
         ]),
         cut_beat=1,
         beats=[
             S("Dinner out. The food takes almost an hour, and one order comes out wrong.", ["partner", "you"], "react",
               ["🍝", "⏳", "❌"], "worried", others="worried", set="cafe"),
             S("The bill comes. Your partner says, “We’re not tipping for that.”", ["partner", "you"], "say",
               ["🧾", "💵", "🤔"], "worried", others="angry", set="cafe"),
             M("Did you catch the whole receipt?"),
         ], close="Do you leave the full tip, or leave less?"),

    # Trend: TikTok about a partner liking strangers' photos online (Daily Dot, Oct 26 2026)
    dict(id="l014_the_likes", title="The Likes", made_on="2026-10-28",
         hook="what did your friend find?",
         thread=dict(contact="Bestie", stamp="Thu 10:15 PM", msgs=[
             "ok I checked their likes 👀",
             "mostly gym and food pics",
             "and… a lot of selfies",
             "could mean nothing tbh",
             "idk 🤷",
         ]),
         cut_beat=1,
         beats=[
             S("Your partner is great. Kind, funny, always there for you.", ["partner", "you"], "laugh",
               ["❤️", "😂", "🏠"], "happy", others="happy", set="home"),
             S("But online, they like a lot of strangers’ selfies.", ["you"], "see", ["📱", "❤️", "🤳"],
               "worried", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you bring it up, or let it go?"),

    # Trend: viral debate over wedding gifts worth less than the cost of a guest's meal (Oct 2026)
    dict(id="l015_the_plate_price", title="The Plate Price", made_on="2026-10-28",
         hook="how much is everyone giving?",
         thread=dict(contact="Jordan", stamp="Fri 4:20 PM", msgs=[
             "how much are you giving?",
             "I heard plates are $110 😬",
             "I was gonna do $100",
             "they did fly in for ours tho",
             "idk… you?",
         ]),
         cut_beat=1,
         beats=[
             S("Your friend’s wedding is this weekend. You planned to give $100.", ["you"], "think",
               ["💍", "✉️", "💵"], "happy", set="home"),
             S("Then you hear each dinner plate costs more than that.", ["friend", "you"], "tell",
               ["🍽️", "💸", "😬"], "worried", others="worried", set="home"),
             M("Did you catch the whole thread?"),
         ], close="Do you give more, or give what you planned?"),

    # Trend: TikTok about a steakhouse serving a cheaper cut than the one ordered (Fox News, Oct 26 2026)
    dict(id="l016_the_wrong_steak", title="The Wrong Steak", made_on="2026-10-29",
         hook="what did your friend say?",
         thread=dict(contact="Dana", stamp="Sat 8:14 PM", msgs=[
             "wait, it’s the cheaper cut?",
             "that’s half the price tho",
             "but you ate half lol",
             "they’re slammed tonight",
             "up to you",
         ]),
         cut_beat=1,
         beats=[
             S("You order the priciest steak on the menu. Twice the price of the next cut.", ["you"], "react",
               ["🥩", "💵", "😋"], "happy", set="cafe"),
             S("Halfway through, you realize they brought the cheaper cut.", ["you"], "think", ["🥩", "🤔", "🧾"],
               "worried", set="cafe"),
             M("Did you catch the whole text?"),
         ], close="Do you ask them to fix the bill, or just pay?"),

    # Trend: Reddit post about backing out of babysitting a coworker's kid when the boss required overtime (Oct 28 2026)
    dict(id="l017_the_overtime", title="The Overtime", made_on="2026-10-29",
         hook="what did your coworker text?",
         thread=dict(contact="Jess (work)", stamp="Thu 3:05 PM", msgs=[
             "still good for tonight? 🙏",
             "sitter fell through again",
             "pickup’s at 6",
             "if work gets crazy I get it",
             "thank you!!",
         ]),
         cut_beat=1,
         beats=[
             S("You promised to watch your coworker’s kid tonight.", ["coworker", "you"], "tell",
               ["🧸", "🕕", "🙏"], "happy", others="happy", set="office"),
             S("Then your boss says the whole team has to stay late.", ["boss", "you"], "say", ["⏰", "💼", "❗"],
               "worried", others="neutral", set="office"),
             M("Did you read the whole thread?"),
         ], close="Do you stay for overtime, or leave to babysit?"),

    # Trend: Reddit post about a teen who didn't want to share food she bought with her mom (Oct 28 2026)
    dict(id="l018_the_first_paycheck", title="The First Paycheck", made_on="2026-10-29",
         hook="what did your mom text?",
         thread=dict(contact="Mom", stamp="Fri 6:40 PM", msgs=[
             "smells amazing in here 😋",
             "I cooked all week btw",
             "but it’s your money",
             "half?? 👀",
             "or not, lol",
         ]),
         cut_beat=1,
         beats=[
             S("You buy dinner with your very first paycheck. Your favorite.", ["you"], "laugh", ["💵", "🍔", "🎉"],
               "happy", set="home"),
             S("Your mom asks if she can have half.", ["friend2", "you"], "say", ["🍔", "✋", "🤔"], "worried",
               others="happy", set="home"),
             M("Did you catch the whole thread?"),
         ], close="Do you share it, or keep it?"),

    # Trend: viral Reddit debate about a friend announcing a pregnancy at someone else's celebration (Motherly, Oct 2026)
    dict(id="l019_the_big_news", title="The Big News", made_on="2026-10-29",
         hook="what did your friend text?",
         thread=dict(contact="Kai", stamp="Sun 12:31 AM", msgs=[
             "did NOT see that coming 😳",
             "at your birthday tho?",
             "they were so nervous",
             "maybe it felt like the time",
             "you okay?",
         ]),
         cut_beat=1,
         beats=[
             S("It’s your birthday dinner. Everyone you love is here.", ["friend", "friend2", "you"], "laugh",
               ["🎂", "🎉", "🥂"], "happy", others="happy", set="party"),
             S("Then your friend stands up and announces they’re having a baby.", ["friend2", "you"], "say",
               ["👶", "🎈", "😮"], "shock", others="happy", set="party"),
             M("Did you read the whole thread?"),
         ], close="Do you tell them how it felt, or let it be their moment?"),

    # Trend: TikTok warning about getting too close to coworkers sparks debate (Daily Dot, Oct 2026)
    dict(id="l020_the_work_friend", title="The Work Friend", made_on="2026-10-29",
         hook="what did the invite say?",
         thread=dict(contact="Theo (work)", stamp="Wed 1:12 PM", msgs=[
             "small thing Saturday 🎂",
             "mostly my college friends",
             "no pressure at all",
             "would be fun though",
             "lmk 🙂",
         ]),
         cut_beat=1,
         beats=[
             S("You’re friendly at work, but you keep your weekends separate.", ["coworker", "you"], "laugh",
               ["💼", "🚪", "🏠"], "happy", others="happy", set="office"),
             S("Then a coworker invites you to their birthday this weekend.", ["coworker", "you"], "say",
               ["🎂", "🎉", "🤔"], "worried", others="happy", set="office"),
             M("Did you catch the whole invite?"),
         ], close="Do you go, or keep work and weekends apart?"),

    # Trend: Reddit story about best friends who live and work together until one burns out (TwistedSifter, Oct 2026)
    dict(id="l021_the_roommate_bestie", title="The Roommate Bestie", made_on="2026-10-29",
         hook="what did your bestie text?",
         thread=dict(contact="Bestie", stamp="Tue 9:58 PM", msgs=[
             "carpool tmrw? 🚗",
             "rent’s due friday btw",
             "I’d be lost without you lol",
             "kinda need a quiet night tho",
             "you good?",
         ]),
         cut_beat=1,
         beats=[
             S("Your best friend is also your roommate. And your coworker.", ["friend", "you"], "laugh",
               ["🏠", "💼", "👯"], "happy", others="happy", set="home"),
             S("You love them, but you never get time alone. Moving out would cost a lot.", ["you"], "think",
               ["🏠", "💸", "🔑"], "worried", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you move out, or stay?"),

    # Trend: Reddit story about a neighbor who keeps leaving the building's dog park gate open (TwistedSifter, Oct 30 2026)
    dict(id="l022_the_open_gate", title="The Open Gate", made_on="2026-10-30",
         hook="what did the building chat say?",
         thread=dict(contact="Building Chat", stamp="Thu 7:22 PM", msgs=[
             "gate was open again 🐕",
             "my pup almost got out",
             "pretty sure it’s 4B",
             "maybe a sign would help?",
             "anyone?",
         ]),
         cut_beat=1,
         beats=[
             S("Your building has a fenced dog park. Someone keeps leaving the gate open.", ["you"], "see",
               ["🐕", "🚪", "😬"], "worried", set="park"),
             S("Today you see who it is: your friendly neighbor. The chat wants a name.", ["stranger", "you"], "react",
               ["🐕", "🚪", "👋"], "shock", others="happy", set="park"),
             M("Did you catch the whole chat?"),
         ], close="Do you name them in the chat, or talk to them privately?"),

    # Trend: Reddit story about not telling a sister that their parents were moving nearby (TwistedSifter, Oct 30 2026)
    dict(id="l023_the_big_move", title="The Big Move", made_on="2026-10-30",
         hook="what did your dad text?",
         thread=dict(contact="Dad", stamp="Sun 4:48 PM", msgs=[
             "we found a place near you! 🏡",
             "don’t tell your sister yet",
             "we’ll tell her when it’s final",
             "she’ll understand… right?",
             "promise? 🤞",
         ]),
         cut_beat=1,
         beats=[
             S("Your parents are moving. Right near you, and far from your sister.", ["elder", "you"], "tell",
               ["🏡", "📦", "🗺️"], "happy", others="happy", set="home"),
             S("They ask you to keep it quiet until they tell her themselves.", ["you"], "think", ["🤫", "📱", "⏳"],
               "worried", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you tell your sister, or wait for your parents to?"),

    # Trend: Reddit post about a parent asking to be paid back for a dress stained at a paint party (Percolately, Oct 2026)
    dict(id="l024_the_paint_party", title="The Paint Party", made_on="2026-10-30",
         hook="what did your partner text?",
         thread=dict(contact="Sam", stamp="Sat 6:15 PM", msgs=[
             "wait, she wants $60?",
             "the invite did say old clothes",
             "but it was our party",
             "she’s in your book club too",
             "your move",
         ]),
         cut_beat=1,
         beats=[
             S("Your kid’s birthday is a paint party. The kids love it.", ["kid", "you"], "laugh", ["🎨", "🎂", "🎉"],
               "happy", others="happy", set="party"),
             S("Afterward, a parent says her kid’s dress is ruined. She asks you to pay for it.", ["stranger", "you"],
               "say", ["👗", "🎨", "💵"], "worried", others="worried", set="party"),
             M("Did you catch the whole thread?"),
         ], close="Do you pay for the dress, or say no?"),

    # Trend: Reddit post about a neighbor who calls for help often, including when the power went out overnight (Oct 2026)
    dict(id="l025_the_late_call", title="The Late Call", made_on="2026-10-30",
         hook="what did your neighbor text?",
         thread=dict(contact="Neighbor", stamp="Tue 2:04 AM", msgs=[
             "power’s out again 😩",
             "sorry, I know it’s late",
             "it’s not an emergency",
             "could you come look?",
             "you up?",
         ]),
         cut_beat=1,
         beats=[
             S("Your older neighbor often asks you for help. Lightbulbs, packages.", ["elder", "you"],
               "say", ["💡", "📦", "🙏"], "worried", others="happy", set="street"),
             S("Tonight it’s 2 AM. Their power is out, and you start work at seven.", ["you"], "see",
               ["📱", "🌙", "⏰"], "worried", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you go over now, or help in the morning?"),

    # Trend: Reddit post about a sister-in-law who served someone a food they're allergic to (Percolately, Oct 29 2026)
    dict(id="l026_the_allergy", title="The Allergy", made_on="2026-10-30",
         hook="what did your sister-in-law text?",
         thread=dict(contact="Sister-in-law", stamp="Mon 10:02 AM", msgs=[
             "I feel awful about Sunday",
             "I thought it was a mild one",
             "or maybe I forgot? 😣",
             "I’ll ask every time now",
             "forgive me? 🙏",
         ]),
         cut_beat=1,
         beats=[
             S("At family dinner, your sister-in-law served a dish with the food you’re allergic to.", ["friend2", "you"],
               "give", ["🍲", "🥜", "⚠️"], "shock", others="happy", set="dinner"),
             S("You got sick, but you’re okay now. Your partner says she didn’t mean it.", ["partner", "you"], "say",
               ["🤒", "💬", "🤔"], "worried", others="worried", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you let it go, or keep your distance for now?"),

    # Trend: TikTok warning to notice when someone's texting suddenly changes early in dating (Daily Dot, Oct 29 2026)
    dict(id="l027_the_short_replies", title="The Short Replies", made_on="2026-10-30",
         hook="what did they reply?",
         thread=dict(contact="Alex", stamp="Wed 9:41 PM", msgs=[
             "haha",
             "yeah",
             "busy week",
             "sounds good",
             "👍",
         ]),
         cut_beat=1,
         beats=[
             S("Three dates in, and they used to text you all day.", ["partner", "you"], "laugh", ["💬", "❤️", "📱"],
               "happy", others="happy", set="cafe"),
             S("Now every reply is one word.", ["you"], "see", ["📱", "💬", "🤔"], "worried", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you ask what changed, or match their energy?"),

    # Trend: Reddit story about a partner's parents dropping by unannounced on leftovers night (TwistedSifter, Oct 31 2026)
    dict(id="l028_the_drop_in", title="The Drop-In", made_on="2026-10-31",
         hook="what did your partner text?",
         thread=dict(contact="Partner", stamp="Sun 5:52 PM", msgs=[
             "they’re 5 min away 😅",
             "they drove an hour 😬",
             "mom’s bringing pie",
             "fridge is pretty empty tho",
             "your call",
         ]),
         cut_beat=1,
         beats=[
             S("It’s leftovers night. Just enough for the two of you.", ["partner", "you"], "laugh", ["🍲", "🛋️", "📺"],
               "happy", others="happy", set="home"),
             S("Then your partner’s parents show up. Unannounced, and right at dinnertime.", ["elder", "partner", "you"],
               "say", ["🚪", "👋", "🍽️"], "shock", others="happy", set="home"),
             M("Did you catch the whole thread?"),
         ], close="Do you stretch dinner for four, or say there’s not enough?"),

    # Trend: Reddit story about a neighbor who keeps driving over a driveway corner and cracked a tile (TwistedSifter, Oct 31 2026)
    dict(id="l029_the_driveway_corner", title="The Driveway Corner", made_on="2026-10-31",
         hook="what did your housemate text?",
         thread=dict(contact="Housemate", stamp="Wed 8:10 AM", msgs=[
             "another tile cracked 😑",
             "it’s the blue SUV again",
             "they did wave sorry once",
             "planters are like $80",
             "ideas?",
         ]),
         cut_beat=1,
         beats=[
             S("Your neighbor keeps cutting across the corner of your driveway.", ["you"], "see", ["🚙", "🏠", "😬"],
               "worried", set="street"),
             S("This morning, another tile is cracked.", ["you"], "react", ["🧱", "💥", "🤔"], "shock",
               set="street"),
             M("Did you read the whole thread?"),
         ], close="Do you knock on their door, or block the corner quietly?"),

    # Trend: Reddit post about a struggling friend crashing on someone's couch (Percolately, Oct 30 2026)
    dict(id="l030_the_couch_guest", title="The Couch Guest", made_on="2026-10-31",
         hook="what did your friend text?",
         thread=dict(contact="Jamie", stamp="Thu 4:30 PM", msgs=[
             "interview went ok! 🤞",
             "still waiting to hear",
             "sorry about the mess again",
             "another month max?",
             "thank you 🙏",
         ]),
         cut_beat=1,
         beats=[
             S("Your friend lost their apartment. They’ve been on your couch for two months.", ["friend", "you"], "say",
               ["🛋️", "📦", "⏳"], "worried", others="happy", set="home"),
             S("They’re trying to find work. But you really miss having your space.", ["you"], "think",
               ["🏠", "🔑", "😮‍💨"], "worried", set="home_night"),
             M("Did you catch the whole thread?"),
         ], close="Do you set a move-out date, or give them more time?"),

    # Trend: Reddit story about an owner who gave away a "broken" air purifier that only needed the instructions (TwistedSifter, Oct 31 2026)
    dict(id="l031_the_easy_fix", title="The Easy Fix", made_on="2026-10-31",
         hook="what did your friend say?",
         thread=dict(contact="Robin", stamp="Sat 2:14 PM", msgs=[
             "glad it found a good home",
             "it cost me so much 😭",
             "never could get it working",
             "might buy a new one 🤔",
             "enjoy it!",
         ]),
         cut_beat=1,
         beats=[
             S("Your friend gives you their pricey air purifier. They say it’s broken.", ["friend2", "you"], "give",
               ["🎁", "🌀", "💸"], "happy", others="happy", set="home"),
             S("You read the instructions. Two minutes later, it works perfectly.", ["you"], "laugh",
               ["📖", "🌀", "✅"], "happy", set="home"),
             M("Did you catch the whole thread?"),
         ], close="Do you tell them it works, or keep quiet?"),

    # Trend: Reddit story from a delivery driver whose hand-to-customer package couldn't be delivered (TwistedSifter, Oct 31 2026)
    dict(id="l032_the_doorstep", title="The Doorstep", made_on="2026-10-31",
         hook="what did the customer text?",
         thread=dict(contact="Customer", stamp="Fri 6:48 PM", msgs=[
             "can you just leave it?",
             "I’m 20 min away",
             "last one got stolen tho",
             "I’ll take the blame",
             "please? 🙏",
         ]),
         cut_beat=1,
         beats=[
             S("You drive deliveries. This package must be handed to a person.", ["you"], "think", ["📦", "✋", "🚚"],
               "neutral", set="street"),
             S("Nobody’s home. The customer begs you to leave it at the door.", ["you"], "see", ["🚪", "📱", "📦"],
               "worried", set="street"),
             M("Did you read the whole thread?"),
         ], close="Do you leave it at the door, or take it back?"),

    # Trend: Reddit post about a friend who took someone's phone and deleted an account "for her own good" (Percolately, Oct 2026)
    dict(id="l033_the_deleted_app", title="The Deleted App", made_on="2026-10-31",
         hook="what did your friend admit?",
         thread=dict(contact="Taylor", stamp="Sat 11:05 PM", msgs=[
             "ok don’t be mad",
             "I deleted the app",
             "you were on it all dinner",
             "you said you wanted a break",
             "still friends? 😬",
         ]),
         cut_beat=1,
         beats=[
             S("You lend your best friend your phone at dinner.", ["friend", "you"], "give", ["📱", "🍝", "🙂"], "happy",
               others="happy", set="dinner"),
             S("Later you notice your dating app is gone. They deleted it.", ["you"], "see", ["📱", "💔", "❓"],
               "shock", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you call them out, or let it go?"),

    # Trend: Reddit story about a friend-landlord raising one tenant's rent more than his own share (TwistedSifter, Nov 1 2026)
    dict(id="l034_the_rent_split", title="The Rent Split", made_on="2026-11-01",
         hook="what did your housemate text?",
         thread=dict(contact="Housemate", stamp="Sat 9:40 PM", msgs=[
             "did yours go up $150 too?",
             "he only pays $200 😳",
             "but he owns the place",
             "still cheap for the area",
             "u gonna ask?",
         ]),
         cut_beat=1,
         beats=[
             S("You rent a room from your friend. He just raised your rent $150.", ["friend", "you"], "tell",
               ["🏠", "💸", "📈"], "worried", others="neutral", set="home"),
             S("Then you learn he pays far less than you do. But it’s his house.", ["you"], "think",
               ["🏠", "⚖️", "🤔"], "worried", set="home_night"),
             M("Did you catch the whole thread?"),
         ], close="Do you push back on the raise, or pay it?"),

    # Trend: Reddit story about a bakery order the owner asked for, then blamed the supervisor for (TwistedSifter, Nov 1 2026)
    dict(id="l035_the_big_order", title="The Big Order", made_on="2026-11-01",
         hook="what did your boss text?",
         thread=dict(contact="Boss", stamp="Mon 7:12 AM", msgs=[
             "busy week coming 📈",
             "maybe order more?",
             "use your judgment",
             "don’t want to run out",
             "thx!",
         ]),
         cut_beat=1,
         beats=[
             S("Your boss suggests ordering more pastries. You double the order.", ["boss", "you"], "say",
               ["🥐", "📦", "📈"], "happy", others="happy", set="cafe"),
             S("Now half of it is going to waste. Your boss asks why you ordered so much.", ["boss", "you"], "say",
               ["🥐", "🗑️", "❓"], "worried", others="worried", set="cafe"),
             M("Did you read the whole thread?"),
         ], close="Do you show the texts, or take the blame?"),

    # Trend: Reddit story about a younger brother taking money from his older brother (TwistedSifter, Nov 1 2026)
    dict(id="l036_the_missing_forty", title="The Missing Forty", made_on="2026-11-01",
         hook="what did your brother text?",
         thread=dict(contact="Little bro", stamp="Thu 4:22 PM", msgs=[
             "ok yes I took the $40",
             "it was for a class trip",
             "same as last time 😅",
             "pls don’t tell mom",
             "pls 🙏",
         ]),
         cut_beat=1,
         beats=[
             S("Forty dollars is missing from your room.", ["you"], "see", ["💵", "❓", "🚪"], "shock", set="home"),
             S("Your little brother admits he took it.", ["sibling", "you"], "say", ["💵", "😬", "📱"], "worried",
               others="sad", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you tell your parents, or handle it yourself?"),

    # Trend: Reddit story about a hotel clerk and a guest who showed up on the wrong date during a sold-out week (TwistedSifter, Nov 2 2026)
    dict(id="l037_the_wrong_date", title="The Wrong Date", made_on="2026-11-02",
         hook="what did your manager text?",
         thread=dict(contact="Manager", stamp="Fri 10:48 PM", msgs=[
             "policy is no refunds",
             "but we’re slammed tonight",
             "the room’s already resold",
             "your call at the desk",
             "I trust you",
         ]),
         cut_beat=1,
         beats=[
             S("You work the front desk. A guest shows up, but their booking was for last night.", ["stranger", "you"],
               "say", ["🏨", "🌙", "❗"], "worried", others="worried", set="hall"),
             S("The hotel is sold out. They ask for a full refund.", ["stranger", "you"], "say", ["💳", "🔙", "🙏"],
               "worried", others="sad", set="hall"),
             M("Did you read the whole thread?"),
         ], close="Do you refund them, or stick to the policy?"),

    # Trend: Reddit story about a kid's art party asking guests to bring their own pricey supplies (TwistedSifter, Nov 2 2026)
    dict(id="l038_the_supply_list", title="The Supply List", made_on="2026-11-02",
         hook="what does the invite say?",
         note=dict(title="Art Party! 🎨", lines=[
             "Saturday, 2 PM",
             "Each guest please bring:",
             "canvas, paints, brushes",
             "(about $40 per kid)",
             "No gifts needed!",
         ]),
         cut_beat=1,
         beats=[
             S("Your kid is invited to a classmate’s art party.", ["kid", "you"], "laugh", ["🎨", "🎂", "💌"], "happy",
               others="happy", set="home"),
             S("Then you read the invite. Every guest brings their own supplies.", ["you"], "think", ["🖌️", "💸", "🤔"],
               "worried", set="home"),
             M("Did you catch the whole invite?"),
         ], close="Do you buy the supplies, or skip the party?"),

    # Trend: Reddit story about a neighbor's visitors repeatedly filling someone's driveway (TwistedSifter, Nov 5 2026)
    dict(id="l039_the_blocked_drive", title="The Blocked Drive", made_on="2026-11-06",
         hook="what did your neighbor text?",
         thread=dict(contact="Neighbor", stamp="Sat 7:55 PM", msgs=[
             "sorry!! my cousins are over",
             "street was full 😩",
             "they’ll move by 11?",
             "third time this month tho",
             "my bad 🙏",
         ]),
         cut_beat=1,
         beats=[
             S("You come home, and a strange car is parked in your driveway. Again.", ["you"], "see",
               ["🚗", "🏠", "😬"], "shock", set="street"),
             S("It belongs to your neighbor’s guests. You have to leave early tomorrow.", ["you"], "think",
               ["🚗", "⏰", "🤔"], "worried", set="street"),
             M("Did you read the whole thread?"),
         ], close="Do you call a tow, or wait for them to move?"),

    # Trend: Reddit story about kids stuck spending the weekend with a grandparent they didn't get along with (TwistedSifter, Nov 5 2026)
    dict(id="l040_the_weekend_sitter", title="The Weekend Sitter", made_on="2026-11-06",
         hook="what did your mom text?",
         thread=dict(contact="Mom", stamp="Wed 6:30 PM", msgs=[
             "I can take the kids Sat & Sun!",
             "no screens at my house tho",
             "bedtime is 7:30 sharp",
             "it’s free, sweetie 😊",
             "let me know!",
         ]),
         cut_beat=1,
         beats=[
             S("You and your partner need a weekend away. Your mom offers to watch the kids.", ["elder", "you"], "say",
               ["🧳", "👵", "🧸"], "happy", others="happy", set="home"),
             S("But the kids say they don’t like staying with grandma.", ["kid", "you"], "say", ["😕", "🏠", "🤔"],
               "worried", others="sad", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you take her offer, or find another sitter?"),

    # Trend: Reddit story about a regular who ordered food for twenty and asked to pay the next day (TwistedSifter, Nov 6 2026)
    dict(id="l041_the_pay_tomorrow", title="The Pay Tomorrow", made_on="2026-11-07",
         hook="what did your manager text?",
         thread=dict(contact="Manager", stamp="Fri 8:05 PM", msgs=[
             "he’s been coming for years",
             "tipped $5 on $300 last time",
             "we don’t usually do tabs",
             "but it’s a big order",
             "up to you",
         ]),
         cut_beat=1,
         beats=[
             S("A regular orders takeout for twenty people at your restaurant.", ["stranger", "you"], "say",
               ["🍝", "🥡", "🧾"], "happy", others="happy", set="cafe"),
             S("Then he says he’ll pay tomorrow. He left his wallet at home.", ["stranger", "you"], "say",
               ["💳", "❌", "⏳"], "worried", others="neutral", set="cafe"),
             M("Did you read the whole thread?"),
         ], close="Do you let him pay tomorrow, or ask for payment now?"),

    # Trend: Reddit story about a roommate who demands instant replies to texts (TwistedSifter, Nov 6 2026)
    dict(id="l042_the_instant_reply", title="The Instant Reply", made_on="2026-11-07",
         hook="what did your roommate text?",
         thread=dict(contact="Roommate", stamp="Tue 2:41 PM", msgs=[
             "did u take out the trash?",
             "hello??",
             "I get anxious when u don’t answer",
             "it’s been 20 min",
             "u ok?",
         ]),
         cut_beat=1,
         beats=[
             S("Your roommate texts you all day about the apartment.", ["friend", "you"], "say", ["📱", "🏠", "💬"],
               "worried", others="neutral", set="home"),
             S("If you don’t reply within minutes, they get upset. You’re at work.", ["you"], "see",
               ["📱", "💼", "⏰"], "worried", set="office"),
             M("Did you read the whole thread?"),
         ], close="Do you reply faster, or tell them you can’t?"),

    # Trend: Reddit story about a family whose new fence a neighbor is trying to stop (TwistedSifter, Nov 8 2026)
    dict(id="l043_the_new_fence", title="The New Fence", made_on="2026-11-08",
         hook="what did your neighbor text?",
         thread=dict(contact="Neighbor", stamp="Mon 9:20 AM", msgs=[
             "saw the fence stakes 👀",
             "it’ll block my garden’s sun",
             "it IS your yard though",
             "could it be shorter?",
             "just asking 🙏",
         ]),
         cut_beat=1,
         beats=[
             S("You’re finally building a tall fence for privacy. You’ve saved for months.", ["you"], "laugh",
               ["🏡", "🪵", "🔨"], "happy", set="yard"),
             S("Your neighbor says it will shade their vegetable garden.", ["stranger", "you"], "say",
               ["🌱", "☀️", "🤔"], "worried", others="worried", set="yard"),
             M("Did you read the whole thread?"),
         ], close="Do you build it tall, or make it shorter?"),

    # Trend: Reddit story about a customer demanding service at the post office before opening (TwistedSifter, Nov 8 2026)
    dict(id="l044_the_early_customer", title="The Early Customer", made_on="2026-11-08",
         hook="what did your coworker text?",
         thread=dict(contact="Coworker", stamp="Wed 8:41 AM", msgs=[
             "someone’s knocking already 😬",
             "says it’s urgent",
             "we open at 9 tho",
             "boss isn’t in yet",
             "your call",
         ]),
         cut_beat=1,
         beats=[
             S("You’re setting up the shop before opening. A customer knocks on the glass.", ["stranger", "you"], "see",
               ["🏪", "🚪", "⏰"], "worried", others="worried", set="store"),
             S("It’s twenty minutes early. They say they really need help now.", ["stranger", "you"], "say",
               ["⏰", "🙏", "🤔"], "worried", others="sad", set="store"),
             M("Did you read the whole thread?"),
         ], close="Do you let them in early, or wait until opening?"),

    # Trend: Reddit story about a regular who keeps skipping ahead in the coffee line (TwistedSifter, Nov 9 2026)
    dict(id="l045_the_line_skipper", title="The Line Skipper", made_on="2026-11-09",
         hook="what did your friend text?",
         thread=dict(contact="Sam", stamp="Thu 8:12 AM", msgs=[
             "the line guy is back 🙄",
             "he “just has a question” again",
             "he did look super late",
             "staff never says anything",
             "u gonna?",
         ]),
         cut_beat=1,
         beats=[
             S("Every morning, the same man walks past the coffee line to ask a quick question.", ["stranger", "you"],
               "see", ["☕", "🚶", "⏩"], "worried", others="neutral", set="cafe"),
             S("Then he orders. Today he’s right in front of you.", ["stranger", "you"], "say", ["☕", "🧾", "🤔"],
               "worried", others="happy", set="cafe"),
             M("Did you read the whole thread?"),
         ], close="Do you say something, or let it go?"),

    # Trend: Reddit story about a worker denied time off who found a work trip at the same time (TwistedSifter, Nov 9 2026)
    dict(id="l046_the_work_trip", title="The Work Trip", made_on="2026-11-09",
         hook="what did your boss text?",
         thread=dict(contact="Boss", stamp="Tue 4:10 PM", msgs=[
             "sorry, can’t approve the PTO",
             "we’re too short that week",
             "but the client trip is open",
             "same city, actually 😅",
             "interested?",
         ]),
         cut_beat=1,
         beats=[
             S("Your vacation request for your best friend’s wedding gets denied.", ["boss", "you"], "say",
               ["🏖️", "❌", "💼"], "sad", others="neutral", set="office"),
             S("Then a work trip opens up, in the same city, the same week. You take it.", ["you"], "think", ["✈️", "💼", "💍"],
               "worried", set="office"),
             M("Did you read the whole thread?"),
         ], close="Do you tell your boss about the wedding, or just go?"),

    # Trend: Reddit story about a man whose seasonal national-park jobs keep upsetting his mom (TwistedSifter, Nov 10 2026)
    dict(id="l047_the_next_season", title="The Next Season", made_on="2026-11-10",
         hook="what did your mom text?",
         thread=dict(contact="Mom", stamp="Sun 7:14 PM", msgs=[
             "so proud of you, really",
             "but you just got home 😔",
             "dad’s knee surgery is in May",
             "your cousin can help tho",
             "call me?",
         ]),
         cut_beat=1,
         beats=[
             S("You work seasonal jobs at national parks. You love it.", ["you"], "laugh", ["🏞️", "🎒", "🌲"], "happy",
               set="park"),
             S("A great new job just opened, far away. Your mom hoped you’d stay this time.", ["elder", "you"], "say",
               ["✉️", "🏠", "🤔"], "worried", others="sad", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you take the job, or stay closer to home?"),

    # Trend: Reddit story about a travel policy change that let employees keep hotel reward points (TwistedSifter, Nov 10 2026)
    dict(id="l048_the_hotel_points", title="The Hotel Points", made_on="2026-11-10",
         hook="what did your coworker text?",
         thread=dict(contact="Coworker", stamp="Wed 11:02 AM", msgs=[
             "new rule: we pay, they repay",
             "so the points are OURS 👀",
             "I booked the pricier hotel",
             "it’s technically allowed",
             "u doing it?",
         ]),
         cut_beat=1,
         beats=[
             S("Your company now has you pay for work hotels, then pays you back.", ["boss", "you"], "say",
               ["🏨", "💳", "💼"], "neutral", others="neutral", set="office"),
             S("You get to keep the reward points. Pricier hotels earn more.", ["you"], "think", ["🏨", "⭐", "🤔"],
               "worried", set="office"),
             M("Did you read the whole thread?"),
         ], close="Do you book pricier hotels, or stick to the cheapest?"),

    # Trend: Reddit story about a hiker who spotted someone using what looked like her missing poles (TwistedSifter, Nov 11 2026)
    dict(id="l049_the_hiking_poles", title="The Hiking Poles", made_on="2026-11-11",
         hook="what did your friend text?",
         thread=dict(contact="Jo", stamp="Sat 3:47 PM", msgs=[
             "wait, those look like yours",
             "same color, same tape 👀",
             "but that brand is everywhere",
             "you did leave them by the sign",
             "go ask?",
         ]),
         cut_beat=1,
         beats=[
             S("You leave your hiking poles at the trail sign and climb to the top.", ["you"], "laugh",
               ["🥾", "⛰️", "🌲"], "happy", set="park"),
             S("They’re gone when you come back. Then a hiker walks by using a pair just like them.", ["stranger", "you"],
               "see", ["🥾", "👀", "🤔"], "shock", others="neutral", set="park"),
             M("Did you read the whole thread?"),
         ], close="Do you ask him about the poles, or let it go?"),

    # Trend: Reddit story about a dad who sold his teen's old game console (TwistedSifter, Nov 11 2026)
    dict(id="l050_the_old_console", title="The Old Console", made_on="2026-11-11",
         hook="what did your mom text?",
         thread=dict(contact="Mom", stamp="Fri 6:22 PM", msgs=[
             "sold that old console today",
             "you haven’t touched it in years",
             "got $120 for it",
             "half is yours if you want",
             "we good?",
         ]),
         cut_beat=1,
         beats=[
             S("You come home and your old game console is gone.", ["you"], "see", ["🎮", "📦", "❓"], "shock",
               set="home"),
             S("Your mom sold it. You hadn’t played it in years, but it was yours.", ["elder", "you"], "say",
               ["🎮", "💵", "🤔"], "worried", others="neutral", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you let it go, or ask her to get it back?"),

    # Trend: Reddit story about a job a parent arranged, with part of the pay going to their debt (TwistedSifter, Nov 12 2026)
    dict(id="l051_the_arranged_job", title="The Arranged Job", made_on="2026-11-12",
         hook="what did your mom text?",
         thread=dict(contact="Mom", stamp="Mon 8:30 PM", msgs=[
             "the store said yes!! 🎉",
             "you start Monday",
             "part goes to my loan, ok?",
             "just till spring, promise",
             "love you",
         ]),
         cut_beat=1,
         beats=[
             S("You’ve been job hunting for months. Your mom finds you a job at a local store.", ["elder", "you"], "say",
               ["🏪", "💼", "🎉"], "happy", others="happy", set="home"),
             S("Then you learn part of your pay would go toward her debt.", ["you"], "think", ["💵", "🧾", "🤔"],
               "worried", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you take the job, or keep looking?"),

    # Trend: Reddit story about reconnecting with family and a younger brother's harsh comment (TwistedSifter, Nov 12 2026)
    dict(id="l052_the_new_brother", title="The New Brother", made_on="2026-11-12",
         hook="what did your aunt text?",
         thread=dict(contact="Aunt", stamp="Sun 10:05 PM", msgs=[
             "so glad you came today ❤️",
             "he’s just protective of mom",
             "he didn’t mean it like that",
             "or maybe he did, idk",
             "give it time?",
         ]),
         cut_beat=1,
         beats=[
             S("You’re finally getting to know the half-brother you barely met growing up.", ["sibling", "you"], "laugh",
               ["👋", "🍽️", "😊"], "happy", others="happy", set="dinner"),
             S("Then he jokes that you only showed up now that things are good.", ["sibling", "you"], "say",
               ["💬", "😶", "💔"], "shock", others="laugh", set="dinner"),
             M("Did you read the whole thread?"),
         ], close="Do you call it out, or let it slide for now?"),

    # Trend: Reddit story about a neighbor's cookout invite and her habit of commenting on appearances (TwistedSifter, Nov 13 2026)
    dict(id="l053_the_cookout", title="The Cookout", made_on="2026-11-13",
         hook="what did your neighbor text?",
         thread=dict(contact="Neighbor", stamp="Thu 5:40 PM", msgs=[
             "cookout Saturday!! 🍔",
             "you HAVE to come this time",
             "you looked so tired last week",
             "I just worry about you 💕",
             "see you there?",
         ]),
         cut_beat=1,
         beats=[
             S("Your neighbor invites you to every cookout. She’s friendly and generous.", ["stranger", "you"], "say",
               ["🍔", "🎉", "🏡"], "happy", others="happy", set="yard"),
             S("But she always comments on how you look. Your weight, your clothes, your skin.", ["you"], "think",
               ["🍔", "💬", "😕"], "worried", set="yard"),
             M("Did you read the whole thread?"),
         ], close="Do you go and say something, or skip it?"),

    # Trend: Reddit story about gifting a partner a rare game item, then being asked why not sooner (TwistedSifter, Nov 13 2026)
    dict(id="l054_the_rare_find", title="The Rare Find", made_on="2026-11-13",
         hook="what did your partner text?",
         thread=dict(contact="Partner", stamp="Wed 11:12 PM", msgs=[
             "omg you got the rare one?? 😍",
             "I’ve been hunting it for months",
             "you knew I wanted it…",
             "no pressure, it’s yours",
             "just saying 🥺",
         ]),
         cut_beat=1,
         beats=[
             S("After two years of playing, you finally find the rarest item in your favorite game.", ["you"], "laugh",
               ["🎮", "✨", "🏆"], "happy", set="home_night"),
             S("Your partner has wanted that exact item for months.", ["partner", "you"], "say", ["🎮", "💕", "🤔"],
               "worried", others="sad", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you give it to them, or keep it?"),

    # Trend: Reddit story about overtime making a team miss the last bus home (TwistedSifter, Nov 14 2026)
    dict(id="l055_the_last_bus", title="The Last Bus", made_on="2026-11-14",
         hook="what did your manager text?",
         thread=dict(contact="Manager", stamp="Tue 9:15 PM", msgs=[
             "need the order out tonight",
             "client is threatening to leave",
             "I know the bus is at 10",
             "can they grab a ride share?",
             "your call",
         ]),
         cut_beat=1,
         beats=[
             S("You run the night shift. Your manager wants everyone to stay late.", ["coworker", "you"], "say",
               ["🏭", "⏰", "📦"], "worried", others="worried", set="office"),
             S("If they stay, half your team misses the last bus home.", ["you"], "think", ["🚌", "🌙", "🤔"],
               "worried", set="office"),
             M("Did you read the whole thread?"),
         ], close="Do you keep the team late, or send them home?"),

    # Trend: Reddit story about a neighbor asked to sign off on next-door construction plans (TwistedSifter, Nov 14 2026)
    dict(id="l056_the_sign_off", title="The Sign-Off", made_on="2026-11-14",
         hook="what does the note say?",
         note=dict(title="Hi neighbor!", lines=[
             "Building a patio this spring",
             "City needs your signature",
             "It’ll be close to your trees",
             "We’ll be careful, promise!",
             "Thanks! 🌿",
         ]),
         cut_beat=1,
         beats=[
             S("Your new neighbors are friendly. They want to build a patio.", ["stranger", "you"], "say",
               ["🏡", "🔨", "😊"], "happy", others="happy", set="yard"),
             S("The city needs your signature. The plan comes close to your old trees.", ["you"], "think",
               ["📝", "🌳", "🤔"], "worried", set="yard"),
             M("Did you catch the whole note?"),
         ], close="Do you sign it, or ask them to change the plan?"),

    # Trend: Reddit story about a manager adding a shift to someone's schedule without telling them (TwistedSifter, Nov 15 2026)
    dict(id="l057_the_surprise_shift", title="The Surprise Shift", made_on="2026-11-15",
         hook="what did your manager text?",
         thread=dict(contact="Manager", stamp="Fri 9:48 PM", msgs=[
             "added you to Sunday, sorry!",
             "two people called out",
             "should’ve asked first",
             "you’d really save us",
             "can you make it?",
         ]),
         cut_beat=1,
         beats=[
             S("You check the schedule. Your manager added you to Sunday without asking.", ["you"], "see",
               ["📋", "❗", "😮"], "shock", set="office"),
             S("You had plans with friends you haven’t seen in months.", ["you"], "think", ["👯", "🍽️", "🤔"],
               "worried", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you work the shift, or keep your plans?"),

    # Trend: Reddit story about a dad upset that his teen read a book instead of swimming at the beach (TwistedSifter, Nov 15 2026)
    dict(id="l058_the_beach_book", title="The Beach Book", made_on="2026-11-15",
         hook="what did your partner text?",
         thread=dict(contact="Partner", stamp="Sat 1:20 PM", msgs=[
             "drove 3 hours for this beach 🌊",
             "they haven’t touched the water",
             "they do love that book tho",
             "it’s their vacation too",
             "back me up?",
         ]),
         cut_beat=1,
         beats=[
             S("Family beach day. Your teen sits under the umbrella reading all afternoon.", ["kid", "you"], "laugh",
               ["🏖️", "📖", "☀️"], "happy", others="happy", set="park"),
             S("Your partner wants them in the water with everyone.", ["partner", "you"], "say", ["🌊", "📖", "🤔"],
               "worried", others="worried", set="park"),
             M("Did you read the whole thread?"),
         ], close="Do you back up your partner, or let them read?"),

    # Trend: Reddit story about an office worker's free candy dish and an event committee that wanted it to fundraise (TwistedSifter, Nov 16 2026)
    dict(id="l059_the_candy_dish", title="The Candy Dish", made_on="2026-11-16",
         hook="what did the committee text?",
         thread=dict(contact="Event Committee", stamp="Tue 2:10 PM", msgs=[
             "love your candy dish! 🍬",
             "could it be $1 a piece?",
             "it’d pay for the party",
             "everyone stops by your desk",
             "think about it?",
         ]),
         cut_beat=1,
         beats=[
             S("You keep a free candy dish on your desk. Everyone at work loves it.", ["coworker", "you"], "laugh",
               ["🍬", "🍫", "💼"], "happy", others="happy", set="office"),
             S("The party committee asks you to charge for it, to raise money.", ["coworker", "you"], "say",
               ["🍬", "💵", "🎉"], "worried", others="happy", set="office"),
             M("Did you read the whole thread?"),
         ], close="Do you start charging, or keep it free?"),

    # Trend: Reddit story about a grad student whose late nights keep waking a light-sleeping roommate (TwistedSifter, Nov 16 2026)
    dict(id="l060_the_light_sleeper", title="The Light Sleeper", made_on="2026-11-16",
         hook="what did your roommate text?",
         thread=dict(contact="Roommate", stamp="Thu 2:14 AM", msgs=[
             "you up again? 😩",
             "maybe I need a fan lol",
             "I have work at 7",
             "I know finals are hard",
             "please?",
         ]),
         cut_beat=1,
         beats=[
             S("It’s finals season. You study until two every night.", ["you"], "think", ["📚", "🌙", "☕"], "worried",
               set="home_night"),
             S("Your roommate is a light sleeper. Your footsteps keep waking them up.", ["friend", "you"], "say",
               ["😴", "👣", "🤔"], "worried", others="sad", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you change your routine, or ask them to adjust?"),
    # Trend: New Year's Eve plans and pricey party tickets, debated across TikTok and Reddit (Dec 29 2026)
    dict(id="l063_the_nye_ticket", title="The NYE Ticket", made_on="2026-12-29",
         hook="what did the group chat say?",
         thread=dict(contact="NYE Crew", stamp="Tue 6:05 PM", msgs=[
             "tickets go up at midnight",
             "$150 each 😬",
             "it’s one night a year",
             "we could do cheaper too",
             "just say the word",
         ]),
         cut_beat=1,
         beats=[
             S("Your friends want to go to a big New Year’s Eve party together.", ["friend", "you", "friend2"], "laugh",
               ["🎉", "🎆", "🥂"], "happy", others="happy", set="party"),
             S("The tickets are a hundred and fifty dollars each. They’re waiting on you.", ["friend", "you"], "say",
               ["🎟️", "💵", "⏳"], "worried", others="happy", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you buy the ticket, or suggest something cheaper?"),

    # Trend: New Year's resolution "gym buddy" posts and accountability-partner talk (Dec 29 2026)
    dict(id="l064_the_gym_buddy", title="The Gym Buddy", made_on="2026-12-29",
         hook="what did your friend text?",
         thread=dict(contact="Friend", stamp="Tue 9:12 PM", msgs=[
             "new year new us 💪",
             "6 AM, every weekday",
             "I already got 2 passes",
             "passes are refundable",
             "need a buddy 🙏",
         ]),
         cut_beat=1,
         beats=[
             S("Your friend’s New Year’s resolution is to get fit, and they want you to join.", ["friend", "you"], "say",
               ["💪", "🏋️", "🎆"], "worried", others="happy", set="home"),
             S("It means six in the morning, every weekday, all year.", ["you"], "think",
               ["⏰", "🌅", "😴"], "worried", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you join them, or say it’s not for you?"),
    # Trend: viral advice post about an aunt upset that young kids didn't thank her for Christmas gifts (Dec 2026)
    dict(id="l065_the_thank_you", title="The Thank-You", made_on="2026-12-30",
         hook="what did your aunt text?",
         thread=dict(contact="Aunt", stamp="Tue 4:40 PM", msgs=[
             "did the gifts arrive? 🎁",
             "haven’t heard a peep",
             "a call would be nice",
             "they’re little, I know",
             "just wondering 🙂",
         ]),
         cut_beat=1,
         beats=[
             S("Your aunt sent your little kids gifts for the holidays.", ["elder", "kid"], "say",
               ["🎁", "🧸", "🎄"], "happy", others="happy", set="home"),
             S("The kids are three and five. Nobody has said thank you yet.", ["you", "kid"], "think",
               ["📞", "✉️", "🤔"], "worried", others="happy", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you have the kids call, or thank her yourself?"),

    # Trend: post-holiday threads about hosts and guests arguing over who takes the leftovers (Dec 2026)
    dict(id="l066_the_leftovers", title="The Leftovers", made_on="2026-12-30",
         hook="what did your sister text?",
         thread=dict(contact="Sister", stamp="Tue 9:03 AM", msgs=[
             "dinner was amazing 😍",
             "any leftovers left?",
             "the kids loved the ham",
             "can I grab some today?",
             "only if extra!",
         ]),
         cut_beat=1,
         beats=[
             S("You hosted the holiday dinner and cooked for two days.", ["you"], "laugh",
               ["🍗", "🥧", "🍽️"], "happy", set="dinner"),
             S("You planned to eat the leftovers all week. Now your sister wants some.", ["sibling", "you"], "say",
               ["🥡", "🍗", "🤔"], "worried", others="happy", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you share the leftovers, or keep them?"),
    # Trend: Daily Dot story about a boss texting a worker one minute after they clocked out (Dec 2026)
    dict(id="l067_the_after_hours_text", title="The After-Hours Text", made_on="2026-12-31",
         hook="what did your boss text?",
         thread=dict(contact="Boss", stamp="Wed 5:01 PM", msgs=[
             "hey, quick question",
             "client moved the call up",
             "need the slides by 9 AM",
             "no rush tonight tho",
             "whenever works",
         ]),
         cut_beat=1,
         beats=[
             S("You just left work for the day. You’re finally off the clock.", ["you"], "laugh",
               ["🏠", "🛋️", "⏰"], "happy", set="home"),
             S("One minute later, your boss texts you about tomorrow’s meeting.", ["boss", "you"], "say",
               ["📱", "💼", "🌙"], "worried", others="neutral", set="home_night"),
             M("Did you read the whole thread?"),
         ], close="Do you answer tonight, or wait until morning?"),

    # Trend: New Year's resolution diets and "snack-free house" debates between partners (Dec 31 2026)
    dict(id="l068_the_snack_shelf", title="The Snack Shelf", made_on="2026-12-31",
         hook="what did your partner text?",
         thread=dict(contact="Partner", stamp="Sat 3:22 PM", msgs=[
             "day 3 of the new plan 💪",
             "the chips keep calling me",
             "could we skip snacks?",
             "just for january",
             "or hide them? 😅",
         ]),
         cut_beat=1,
         beats=[
             S("Your partner’s New Year’s resolution is to eat healthier.", ["partner", "you"], "laugh",
               ["🥗", "🎆", "💪"], "happy", others="happy", set="home"),
             S("They ask you to stop keeping your snacks in the house.", ["partner", "you"], "say",
               ["🍿", "🍫", "🤔"], "worried", others="neutral", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you stop buying snacks, or keep your own?"),
    # Trend: early-January "when do the holiday lights come down?" neighbor and HOA debates (Jan 1 2027)
    dict(id="l069_the_holiday_lights", title="The Holiday Lights", made_on="2027-01-01",
         hook="what did your neighbor text?",
         thread=dict(contact="Neighbor", stamp="Fri 7:48 PM", msgs=[
             "love the lights! 🎄",
             "HOA says down by the 15th",
             "they shine in our window",
             "not a big deal tho",
             "just a heads up",
         ]),
         cut_beat=1,
         beats=[
             S("Your kids love the holiday lights on your house. They beg you to keep them up.", ["you", "kid"], "laugh",
               ["🎄", "✨", "🏠"], "happy", others="happy", set="street"),
             S("It’s January now. Your neighbor texts you about the lights.", ["stranger", "you"], "say",
               ["📱", "💡", "🤔"], "worried", others="neutral", set="street"),
             M("Did you read the whole thread?"),
         ], close="Do you take them down now, or wait until the 15th?"),

    # Trend: post-holiday posts about gift cards that turned out to have no balance (Jan 2027)
    dict(id="l070_the_empty_gift_card", title="The Empty Gift Card", made_on="2027-01-01",
         hook="what did your coworker text?",
         thread=dict(contact="Coworker", stamp="Fri 12:15 PM", msgs=[
             "did you like the card? 🎁",
             "lost the receipt tho",
             "hope you find something!",
             "tell me what you get",
             "so curious 👀",
         ]),
         cut_beat=1,
         beats=[
             S("Your coworker gave you a gift card for the holidays.", ["coworker", "you"], "laugh",
               ["🎁", "💳", "🎄"], "happy", others="happy", set="office"),
             S("At the register, the card has zero dollars on it.", ["you"], "see",
               ["💳", "0️⃣", "😬"], "shock", set="store"),
             M("Did you read the whole thread?"),
         ], close="Do you tell them it’s empty, or let it go?"),
    # Trend: first big winter storms of January and "should you shovel the neighbor's walk?" threads (Jan 2027)
    dict(id="l072_the_snow_shovel", title="The Snow Shovel", made_on="2027-01-02",
         hook="what did your neighbor ask?",
         thread=dict(contact="Neighbor", stamp="Sat 8:10 PM", msgs=[
             "big storm tonight ❄️",
             "could you do mine too?",
             "happy to pay $20",
             "my back’s been bad",
             "only if you can",
         ]),
         cut_beat=1,
         beats=[
             S("A snowstorm is coming. You shovel your driveway before work.", ["you"], "think",
               ["❄️", "🏠", "⏰"], "neutral", set="yard"),
             S("Your neighbor asks you to shovel theirs too. It would add an hour every storm.", ["stranger", "you"], "say",
               ["❄️", "💵", "🤔"], "worried", others="neutral", set="yard"),
             M("Did you read the whole thread?"),
         ], close="Do you shovel theirs too, or just your own?"),

    # Trend: January group chats locking in summer trips and asking for deposits early (Jan 2027)
    dict(id="l073_the_trip_deposit", title="The Trip Deposit", made_on="2027-01-02",
         hook="what did the trip chat say?",
         thread=dict(contact="Summer Trip", stamp="Sat 1:30 PM", msgs=[
             "booking the house friday!",
             "$300 deposit each",
             "refundable till march",
             "we need 6 to get it",
             "you in? 🏖️",
         ]),
         cut_beat=1,
         beats=[
             S("Your friends are planning a big summer trip together.", ["friend", "you", "friend2"], "laugh",
               ["🏖️", "☀️", "🏠"], "happy", others="happy", set="cafe"),
             S("They need your deposit now. You don’t know if you can go in July.", ["you"], "think",
               ["💵", "⏳", "🤔"], "worried", set="home"),
             M("Did you read the whole thread?"),
         ], close="Do you pay the deposit, or sit this one out?"),
]
