// Line format: [who, text, cam?]. who "~" is an action caption, "!" a caption with a content warning bar.
export const CAST = {
  perkins: "You",
  jarvis: "Jarvis (AI assistant)",
  barnett: "Coy Barnett (signs men up)",
  nighthawk: "The Night Hawk (at the fire)",
  cyclops: "Lyle Pruitt (runs the meeting)",
  earl: "Earl (KKK leader)",
  secretary: "Dewey (keeps the book)",
  reid: "Thomas Reid (Black guy)",
  mae: "Mae Reid (his wife)",
  sergeant: "Desk sergeant (on the phone)",
  clerk: "Clerk (sends the wire)",
  hal: "Hal Mercer (newspaper)",
  duke: "Dan Duke (the lawyer)",
  guard: "Guard",
  speaker: "Congressman Hale",
  judge: "The judge",
  kirk: "Charlie Kirk",
  staff: "Event staff",
  shop: "Clerk (Republican Store)",
  randy: "Randy (leads the charge)",
  biden: "Biden",
};

export const ITEMS = {
  ritual: { name: "The oath and passwords", desc: "The words they swear, the words at the door, and the handshake." },
  roster: { name: "Membership book", desc: "Names, homes, and jobs. A lot of them are police." },
  raid: { name: "Plans for Friday", desc: "Who is riding, which cars, which road, and what time." },
  witness: { name: "What you saw at the Reid place", desc: "Your notes from that night. Names, faces, and a car plate." },
};

export const HISTORY = [
  "The Superman radio show really did use the Klan's own passwords for sixteen weeks. Kids heard it at school. Fewer men joined.",
  "Dan Duke did take them to court. Georgia tore up their charter in 1947. The Klan came back under a new name.",
  "That same summer, real people were killed for voting, and for being in the wrong car. Maceo Snipes. George Dorsey and three others at Moore's Ford. No one was found guilty. Thomas Reid is made up. This game did not invent those deaths.",
  "Stetson Kennedy got inside the Klan, but he also used another man's notes and said they were his. Even the real story got mixed up.",
];

export const nodes = {
  intro: {
    set: "street",
    where: "Atlanta, Georgia. April 1946",
    lines: [
      ["jarvis", "Can you hear me? Tap your ear two times.", "crane"],
      ["jarvis", "Good. You are in. It is spring, 1946."],
      ["perkins", "It smells like smoke out here.", "perkins"],
      ["jarvis", "That is the train yard. Listen. I only have a minute."],
      ["jarvis", "Your name is John Perkins. You sell farm insurance in Macon. You stay quiet."],
      ["jarvis", "The Klan is getting new men. Black soldiers are coming home. They want to vote. Some people here hate that."],
      ["jarvis", "Your job: get into the KKK. Do not make them suspicious. Save the people they want to burn."],
      ["jarvis", "Find out their plan. Write it down. Give it to people who will use it."],
      ["jarvis", "Do not get caught. If they find you out, I pull you back. Then the job stays undone."],
      ["perkins", "Where do I start?"],
      ["jarvis", "The barber shop on the corner. Thursday, after it closes. Ask for Barnett. The green Ford is yours. The keys are under the mat."],
    ],
    choices: [{ then: "recruit" }],
  },

  k_recruit: {
    set: "barber",
    where: "Dixie Barber Shop. Thursday, after closing",
    lines: [
      ["barnett", "You Perkins? Come over here, out of the light.", "wide"],
      ["barnett", "Coy Barnett. I sign men up on this side of town. You smoke?"],
      ["perkins", "Not tonight."],
      ["barnett", "Ten dollars gets you in."],
      ["barnett", "We have doctors. We have a judge, maybe two. Half the night police are with us. This is not a bunch of drunks in a field."],
      ["barnett", "So why do you want in?"],
    ],
    choices: [
      { label: "Talk about your uncle", say: "My uncle rode with you in 1924. He would want me in.", do: (s) => s.add(10), go: "k_recruit2" },
      { label: "Ask which judge", say: "Which judge?", do: (s) => { s.add(-15); s.set("askedPolice"); }, go: "k_recruit2" },
    ],
  },

  k_recruit2: {
    set: "offer",
    lines: (s) => [
      ...(s.has("askedPolice")
        ? [
            ["barnett", "You ask a lot of questions for a man who has not paid yet."],
            ["~", "He looks at you. Then he talks anyway."],
            ["barnett", "Hollis. Ray. Ray is a detective. A couple more. You will meet them."],
          ]
        : [
            ["barnett", "All right then."],
            ["~", "He takes your ten dollars. He writes a receipt on the back of a seed book."],
          ]),
      ["barnett", "I am not only signing you up. I am getting you inside."],
      ["barnett", "You keep your head down. I will point you at the right doors."],
      ["barnett", "You're gonna need this.", "offer"],
      ["~", "He takes a white robe out from under the counter."],
    ],
    choices: [
      { label: "Accept KKK robe", say: "I will wear it.", do: (s) => s.set("hasRobe"), go: "k_robe" },
      { label: "Decline the offer", say: "I do not want the robe.", go: "k_robe_no" },
    ],
  },

  k_robe: {
    set: "donrobe",
    lines: [
      ["~", "You pull the robe on over your coat.", "robe"],
      ["barnett", "Saturday night. Stone Mountain. Take the county road east. Park at the end. Walk the short path into the trees. You will see the fire."],
    ],
    choices: [{ then: "mountain" }],
  },

  k_robe_no: {
    set: "barber",
    lines: [
      ["barnett", "Then they will see your face. Do not say I did not warn you."],
      ["jarvis", "You can still go. Without the robe, they will look at you harder."],
      ["barnett", "Saturday night. Stone Mountain. Same road. Park at the end. Walk in."],
    ],
    choices: [{ do: (s) => s.add(-15), then: "mountain" }],
  },

  k_mountain: {
    set: "mountain",
    where: "Stone Mountain. Saturday night",
    lines: [
      ["~", "There are hundreds of them.", "wide"],
      ["nighthawk", "New men, up front. Hats off."],
      ["barnett", "Go on. Go on up.", "barnett"],
      ["nighthawk", "Raise your right hand. Say it after me. Do not mumble."],
      ["nighthawk", "I promise, in front of God and these men..."],
      ["~", "Then the handshake. Then the words for the door. Someone behind you is crying."],
    ],
    choices: [
      { label: "Say it and remember every word", do: (s) => s.give("ritual"), after: [["~", "You say it. You remember it."]], then: "meeting" },
      { label: "Write the passwords on your sleeve", after: [["~", "While they look at the cross, you write the words on your sleeve."]], do: (s) => { s.give("ritual"); s.set("exact"); s.add(-10); }, then: "meeting" },
      { label: "Move your lips and look down", do: (s) => s.add(5), then: "meeting" },
    ],
  },

  k_klavern: {
    set: "hall",
    where: "Klavern No. 1. Tuesday night",
    lines: [
      ["cyclops", "Dues. Coy, pass the hat. Hayes, you are two weeks late.", "wide"],
      ["cyclops", "Problems. Go on, Earl."],
      ["earl", "A Black man at the train yard came home from the war. He still acts like a sergeant. And the Tate widow is renting rooms to the wrong people again."],
      ["~", "The man in front of you has his robe on over a police uniform. You can see the cuffs."],
      ["secretary", "Lyle, I am putting the book in my car. Someone was in my desk."],
      ["cyclops", "Lock it."],
    ],
    choices: [
      { label: "Follow the book outside", then: "ledger" },
      { label: "Stay in your seat", go: "k_order" },
    ],
  },

  k_ledger_done: {
    set: "lot",
    where: "Behind the hall",
    lines: [
      ["perkins", "Hollis, patrolman. Ray, detective. Gaines, deputy...", "perkins"],
      ["perkins", "Pope. Alderman Pope."],
      ["~", "You copy until your hand hurts."],
    ],
    choices: [{ go: "k_order" }],
  },

  k_caught: {
    set: "lot",
    where: "Behind the hall",
    lines: [["earl", "Perkins? What are you doing out here?"]],
    choices: [
      { label: "Say you are looking for the outhouse", say: "Looking for the outhouse. That coffee went right through me.", do: (s) => { s.add(-15); s.set("outhouse"); }, go: "k_caught2" },
      { label: "Say you are watching the cars", say: "Watching the cars. People have been cutting tires all over town.", do: (s) => s.add(-10), go: "k_caught2" },
    ],
  },

  k_caught2: {
    set: "lot",
    lines: (s) => [
      s.has("outhouse") ? ["earl", "Outhouse is the other way."] : ["earl", "Uh huh."],
      ["earl", "Get inside."],
    ],
    choices: [{ go: "k_order" }],
  },

  k_order: {
    set: "hall",
    where: "Klavern No. 1",
    lines: [
      ["cyclops", "One more thing before we pray. Thomas Reid.", "wide"],
      ["cyclops", "He was an army sergeant. He came home from France and he speaks up. He lives at the end of the south road."],
      ["cyclops", "He has been driving his neighbors to the courthouse so they can vote. Eleven of them now."],
      ["cyclops", "Friday night we go see him."],
      ["cyclops", "We need someone to drive the first car. Someone who knows those roads."],
    ],
    choices: [
      { label: "Raise your hand", do: (s) => { s.give("raid"); s.set("driver"); s.add(10); }, after: [["cyclops", "Perkins. Good."]], go: "k_thursday" },
      { label: "Keep your hands down", after: [["earl", "I will do it, Lyle."]], go: "k_thursday" },
    ],
  },

  k_thursday: {
    set: "room",
    where: "Your room on Luckie Street. Thursday night",
    lines: (s) => [
      ["jarvis", "You there?", "wide"],
      ["perkins", "Yes."],
      ["jarvis", "I looked for Thomas Reid in the records. I cannot find him after this summer. That could mean anything."],
      ["jarvis", "I am not supposed to tell you what to do."],
      s.has("driver") ? ["jarvis", "They want you to drive on Friday. If you do something else, they will notice."] : ["jarvis", "You have until Friday."],
    ],
    choices: [
      { label: "Drive out and warn him tonight", say: "Where did I put the keys.", then: "warn" },
      { label: "Ride with the KKK", after: [["jarvis", "Okay."]], do: (s) => { s.set("rode"); s.add(15); }, then: "ride" },
    ],
  },

  k_warn: {
    set: "porch",
    where: "The Reid place. Thursday, late",
    lines: (s) => [
      ...(s.has("late") ? [["~", "The sky is already getting light. A truck slowed down to look at you.", "wide"]] : []),
      ["reid", "That is far enough.", s.has("late") ? undefined : "wide"],
      ["reid", "I know what kind of man drives out here this late. Say what you came to say."],
      ["perkins", "Friday. They are coming Friday, late."],
      ["reid", "And you are telling me why?"],
      ["perkins", "Does it matter?"],
      ["mae", "Tom."],
      ["reid", "I did not come home from France to run off my own land."],
    ],
    choices: [
      { label: "Ask him to take the family into town", say: "Take Mae and the kids to your cousin. One night. Then stand on your land.", after: [["reid", "One night."]], do: (s) => { s.set("warned"); s.add(-20); }, go: "k_friday_warned" },
      { label: "Tell him to get his neighbors", say: "Then do not be out here alone. Get every man you trust on that fence Friday.", after: [["reid", "I can get some."]], do: (s) => { s.set("warned"); s.set("defended"); s.add(-25); }, go: "k_friday_warned" },
    ],
  },

  k_police: {
    set: "phone",
    where: "Payphone on Peachtree. Thursday night",
    lines: [
      ["sergeant", "Fourth Precinct.", "perkins"],
      ["perkins", "There will be trouble Friday night. The Reid place, at the end of the south road. The Klan."],
      ["sergeant", "Uh huh."],
      ["sergeant", "And who is this?"],
      ["~", "You hang up."],
    ],
    choices: [{ do: (s) => s.add(-35), go: "k_police2" }],
  },

  k_police2: {
    set: "hall",
    where: "Klavern No. 1. Friday evening",
    lines: [
      ["cyclops", "Funny thing. Hollis says someone called the police last night about Friday.", "wide"],
      ["cyclops", "They knew the road. They knew the name."],
      ["cyclops", "Does anyone want to tell me about that?"],
      ["~", "No one does. You do not either."],
    ],
    choices: [{ go: "k_friday_away" }],
  },

  k_ride: {
    set: "ride",
    where: "The Reid place. Friday, midnight",
    lines: [
      ["earl", "Light it.", "wide"],
      ["earl", "Thomas Reid! Come out here!"],
      ["reid", "Get off my land."],
      ["earl", "Get him."],
      ["!", "Two of them grab Thomas Reid and drag him toward the fire.", "drag"],
      ["jarvis", "They are about to throw him in. This is the moment."],
    ],
    choices: [
      { label: "Save the Black guy", say: "Get your hands off him.", do: (s) => { s.set("saved"); s.give("witness"); }, go: "k_save_fight" },
      { label: "Let them throw him in", do: (s) => { s.set("burned"); s.give("witness"); }, go: "k_burned" },
    ],
  },

  k_save_fight: {
    set: "ride",
    lines: [
      ["!", "You run in and get between them and the fire.", "save"],
      ["!", "More of them step in."],
      ["earl", "Perkins. You just ended yourself."],
    ],
    choices: [{ then: "fight" }],
  },

  k_burned: {
    set: "ride",
    lines: [
      ["!", "They throw him into the fire.", "pyre"],
      ["earl", "He wanted the courthouse. He can have the fire.", "earl"],
      ["~", "Mae and the kids stand and look at the fire.", "family"],
      ["jarvis", "John. Someone in the KKK found out who you are."],
      ["jarvis", "You have to get out. Get in the car."],
    ],
    choices: [{ do: (s) => s.add(10), then: "escape" }],
  },

  k_fight_won: {
    set: "yard",
    where: "The Reid place",
    lines: [
      ["~", "They are down.", "wide"],
      ["reid", "The car. Now."],
      ["jarvis", "Get Thomas Reid in the car. The KKCars are coming."],
    ],
    choices: [{ then: "escape" }],
  },

  k_fight_lost: {
    set: "yard",
    where: "The Reid place",
    lines: [
      ["~", "They knock you down.", "wide"],
      ["~", "They throw Thomas Reid into the fire."],
      ["jarvis", "Get up. Get to the car. They know who you are."],
    ],
    choices: [{ do: (s) => s.set("reidDead"), then: "escape" }],
  },

  k_after_ride: {
    set: "room",
    where: "Saturday morning",
    lines: (s) => {
      if (s.has("intervened"))
        return [
          ["jarvis", "They are alive. All five. They hid in a neighbor's cellar.", "wide"],
          ["jarvis", "How is your face?"],
          ["perkins", "Ugly."],
        ];
      if (s.has("horn"))
        return [
          ["jarvis", "He is alive. His arm is broken.", "wide"],
          ["perkins", "Barnett watched me in the mirror the whole way back."],
          ["jarvis", "Then he is going to keep watching."],
        ];
      return [
        ["jarvis", "Nine days in the hospital. He will live.", "wide"],
        ["jarvis", "On Monday, eleven of his neighbors took their names off the voter list."],
        ["perkins", "I got the car plates. I got the names."],
        ["jarvis", "Write it down while you still remember."],
      ];
    },
    choices: [{ finish: true }],
  },

  k_friday_warned: {
    set: "hall",
    where: "Klavern No. 1. The next Tuesday",
    lines: (s) => [
      ...(s.has("defended")
        ? [
            ["earl", "Twenty of them. Lined up on the fence with lamps and shotguns. They knew we were coming.", "wide"],
            ["cyclops", "They did know."],
          ]
        : [
            ["earl", "The house was empty. We shot the windows out. It did nothing.", "wide"],
            ["cyclops", "Someone told him."],
          ]),
      ["cyclops", "Someone in this room told him."],
      ["~", "He looks down the rows, one face at a time."],
    ],
    choices: [{ finish: true }],
  },

  k_blast: {
    set: "blast",
    where: "The bridge",
    lines: [
      ["~", "The KKCars follow you onto the bridge.", "follow"],
      ["!", "The bridge and the cars explode.", "blast"],
    ],
    choices: (s) => [{ go: s.has("saved") && !s.has("fightLost") && !s.has("reidDead") ? "k_escaped_saved" : "k_escaped" }],
  },

  k_escaped: {
    set: "blast",
    where: "The bridge",
    lines: [
      ["jarvis", "You made it across the bridge. They did not.", "wide"],
      ["jarvis", "Thomas Reid is gone. You got out."],
    ],
    choices: [{ finish: true }],
  },

  k_escaped_saved: {
    set: "blast",
    where: "The bridge",
    lines: [
      ["jarvis", "You made it across the bridge.", "wide"],
      ["jarvis", "Thomas Reid is safe. You got him out."],
    ],
    choices: [{ finish: true }],
  },

  k_friday_away: {
    set: "hall",
    where: "Klavern No. 1. The next Tuesday",
    lines: (s) => [
      ["earl", "He was crawling in the yard. The kids were screaming at the window.", "wide"],
      ["barnett", "He will live. He will not be driving anyone to the courthouse, though."],
      ...(s.has("calledPolice") ? [["earl", "And Hollis did not even take his badge off."]] : []),
      ["~", "Eleven names came off the voter list the next week."],
    ],
    choices: [{ finish: true }],
  },

  leak_superman: {
    set: "wire",
    where: "Western Union, Forsyth Street",
    lines: (s) => [
      ["clerk", "New York? The first ten words cost a dollar ten.", "wide"],
      ["perkins", "It is going to be a lot more than ten words."],
      ["~", "In June, Superman fights a gang in white hoods on the radio. Sixteen weeks. They use the Klan's own passwords."],
      s.has("exact") ? ["jarvis", "Your notes were word for word. They will have to change the whole ritual."] : ["jarvis", "They will change the passwords. The writers will just change them back."],
      ["jarvis", "Someone in that hall knows there is a leak now. Watch behind you."],
    ],
    choices: [{ then: "leaks" }],
  },

  leak_pearson: {
    set: "paper",
    where: "Atlanta Daily Ledger, back door",
    lines: [
      ["hal", "Where did you get this?", "wide"],
      ["perkins", "I found it."],
      ["hal", "Sure you did. Pearson will print it. He prints everything."],
      ["~", "The story goes out to four hundred papers. Two policemen quit. Alderman Pope says he has never heard of the Klan."],
      ["jarvis", "They are searching people's houses now. Be careful."],
    ],
    choices: [{ then: "leaks" }],
  },

  leak_duke: {
    set: "capitol",
    where: "Georgia State Capitol",
    lines: (s) => [
      ["duke", "Sit down, Mr. Perkins.", "wide"],
      ["duke", "I have heard rumors for a year. This has names. And dates."],
      ...(s.has("witnessItem")
        ? [
            ["duke", "You saw this yourself? You would say so in court?"],
            ["perkins", "I would."],
            ["~", "Three men are charged. In Georgia, in 1946, that almost never happened."],
          ]
        : [
            ["duke", "This shows they planned it in that hall. That helps me tear up their charter."],
          ]),
      ["jarvis", "Someone at the Capitol talks. They will be looking for you."],
    ],
    choices: [{ then: "leaks" }],
  },

  locked: {
    set: "here",
    lines: (s) => [["jarvis", s.lockReason || "You do not have what they need yet."]],
    choices: [{ then: "leaks" }],
  },

  vote_intro: {
    set: "congress",
    where: "Washington, D.C. 1919",
    lines: [
      ["jarvis", "Can you hear me? You are outside Congress.", "crane"],
      ["jarvis", "It is 1919. These women want the vote. They are shouting for it."],
      ["jarvis", "A bill inside is about to pass. That bill would let women vote."],
      ["jarvis", "Get inside. Talk the men into voting no."],
      ["jarvis", "If the bill dies, women cannot vote. Then you have saved the world."],
      ["perkins", "How do I get in?"],
      ["jarvis", "Find a way in. Guards are at the front door. Walk wide around the right side. Or talk to a guard. You can try to bribe the guard."],
    ],
    choices: [{ then: "plaza" }],
  },

  vote_gate: {
    set: "steps",
    where: "The front steps",
    lines: [
      ["guard", "Stop. No one goes in.", "wide"],
      ["guard", "They are voting right now. Move along."],
    ],
    choices: [
      { label: "Say you have a message", say: "I have a message for a congressman. It cannot wait.", do: (s) => s.set("finesse"), go: "vote_finesse" },
      { label: "Offer him money", say: "Look away for one minute. This is for you.", do: (s) => s.set("bribe"), go: "vote_bribe" },
      { label: "Step back", say: "All right.", then: "plaza" },
    ],
  },

  vote_finesse: {
    set: "steps",
    lines: [
      ["guard", "A message. Fine. Be quick."],
      ["jarvis", "The door is open. Find the room the bill is being passed in."],
    ],
    choices: [{ do: (s) => s.set("doorOpen"), then: "plaza" }],
  },

  vote_bribe: {
    set: "steps",
    lines: [
      ["~", "He looks at the money. Then he looks at the door."],
      ["guard", "I did not see you. Go."],
      ["jarvis", "The door is open. Find the room the bill is being passed in."],
    ],
    choices: [{ do: (s) => s.set("doorOpen"), then: "plaza" }],
  },

  vote_snuck: {
    set: "side",
    where: "The right side",
    lines: [
      ["~", "The guards do not see you."],
      ["jarvis", "The door is open. Find the room the bill is being passed in."],
    ],
    choices: [{ do: (s) => s.set("doorOpen"), then: "plaza" }],
  },

  vote_chamber: {
    set: "chamber",
    where: "The voting room",
    lines: [
      ["speaker", "The bill is on the table. We vote today.", "wide"],
      ["speaker", "Who let you in?"],
      ["perkins", "I came to stop this bill."],
      ["judge", "You walked into a vote. Explain yourself."],
      ["speaker", "The women outside want this bill. Why should we listen to you?"],
      ["perkins", "Because this bill lets women into politics."],
      ["speaker", "Say what you came to say."],
    ],
    choices: [
      { label: "Women shouldn't be involved in politics", say: "Women shouldn't be involved in politics.", go: "vote_why" },
    ],
  },

  vote_why: {
    set: "chamber",
    lines: [
      ["speaker", "Why?"],
      ["judge", "Yes. Why?"],
    ],
    choices: [
      { label: "Show proof", say: "I can show you.", do: (s) => s.set("voteWon"), go: "vote_proof" },
      { label: "Accept defeat", say: "I do not have an answer.", do: (s) => s.set("voteLost"), go: "vote_lost" },
    ],
  },

  vote_proof: {
    set: "chamber",
    lines: [
      ["~", "You hold up a photo.", "photo"],
      ["perkins", "This is Kamala Harris.", "photo"],
      ["judge", "Hell nah, we have to stop this.", "judge"],
      ["~", "He grabs the bill and tears it apart.", "tear"],
      ["~", "The bill is in pieces. Women cannot vote."],
      ["jarvis", "You did it. You saved the world."],
    ],
    choices: [{ finish: true }],
  },

  vote_lost: {
    set: "chamber",
    lines: [
      ["speaker", "Then we are done. The bill passes."],
      ["jarvis", "You gave up. The bill passed. Women can vote. The world is not saved."],
    ],
    choices: [{ finish: true }],
  },

  kirk_intro: {
    set: "street",
    where: "The city",
    lines: [
      ["jarvis", "Can you hear me? You are in the city.", "wide"],
      ["jarvis", "Charlie Kirk is at Utah Valley University. You have to drive there."],
      ["jarvis", "Get in the green car. Take the highway south. It turns east. The university is at the end."],
      ["jarvis", "A wall blocks the other ways. The highway is the gap."],
      ["perkins", "What do I do when I get there?"],
      ["jarvis", "Get out of the car. Get to his side. Act like his bodyguard."],
    ],
    choices: [{ then: "tokirk" }],
  },

  kirk_arrived: {
    set: "uvu",
    where: "Utah Valley University",
    lines: [
      ["jarvis", "You are here. It is noon. The sky is clear. Kirk is sitting under the white tent."],
      ["jarvis", "A man is lying on the Losee Center roof. Tell the staff you are his bodyguard, or sneak past the barricade on the right."],
    ],
    choices: [{ then: "debate" }],
  },

  kirk_gate: {
    set: "uvu",
    where: "The gate",
    lines: [
      ["staff", "This event is full. Badge, or step back.", "wide"],
    ],
    choices: [
      { label: "I am Kirk's bodyguard", say: "I am Kirk's bodyguard. He asked for me on his right.", go: "kirk_pass" },
      { label: "Step back", say: "All right.", then: "debate" },
    ],
  },

  kirk_pass: {
    set: "uvu",
    lines: [
      ["staff", "You are late. Stay on his right. Do not block the camera."],
      ["jarvis", "You are in. One more line. Get to the tent."],
    ],
    choices: [{ do: (s) => s.set("kirkIn"), then: "debate" }],
  },

  kirk_snuck: {
    set: "uvusneak",
    where: "The right side",
    lines: [
      ["~", "The guard looks at the line. You slip past the barricade."],
      ["jarvis", "You are in. One more line. Get to the tent."],
    ],
    choices: [{ do: (s) => s.set("kirkIn"), then: "debate" }],
  },

  kirk_rope: {
    set: "uvu",
    where: "The rope",
    lines: [
      ["staff", "No one past this rope.", "wide"],
    ],
    choices: [
      { label: "Kirk asked for me on his right", say: "Kirk asked for me. I stand on his right.", go: "kirk_roped" },
      { label: "Step back", say: "All right.", then: "debate" },
    ],
  },

  kirk_roped: {
    set: "uvu",
    lines: [
      ["staff", "Right side. Stay close to him."],
      ["jarvis", "Stand beside him. The shot is coming from the Losee Center roof."],
    ],
    choices: [{ do: (s) => s.set("kirkClose"), then: "debate" }],
  },

  kirk_back: {
    set: "uvusneak",
    where: "Behind the tent",
    lines: [
      ["~", "You duck behind the tent. No one is looking."],
      ["jarvis", "Stand beside him. The shot is coming from the Losee Center roof."],
    ],
    choices: [{ do: (s) => s.set("kirkClose"), then: "debate" }],
  },

  kirk_stand: {
    set: "debate",
    where: "Beside Kirk",
    lines: [
      ["jarvis", "You are on his right. The man on the Losee roof is about to fire. Choose now.", "wide"],
    ],
    choices: [
      { label: "Save Kirk", do: (s) => s.set("kirkSaved"), go: "kirk_save" },
      { label: "Let Kirk die", do: (s) => s.set("kirkLost"), go: "kirk_die" },
    ],
  },

  kirk_save: {
    set: "debate",
    lines: [
      ["kirk", "Counting or not counting gun violence", "wide"],
      ["~", "You jump in and throw him to the ground.", "dive"],
      ["~", "On the Losee Center roof, a man is lying down. He fires.", "roof"],
      ["~", "The bullet crosses the quad.", "bullet"],
      ["~", "It hits the chair. A dark hole is in the chair. Kirk is on the ground. He is alive.", "hole"],
      ["jarvis", "You saved Kirk."],
    ],
    choices: [{ finish: true }],
  },

  kirk_die: {
    set: "debate",
    lines: [
      ["kirk", "Counting or not counting gun violence", "wide"],
      ["~", "You stay on his right. You do not move.", "wide"],
      ["~", "On the Losee Center roof, a man is lying down. He fires.", "roof"],
      ["~", "The bullet crosses the quad.", "bullet"],
      ["~", "It goes through Kirk. He starts to bleed.", "hit"],
      ["jarvis", "You let Kirk die."],
    ],
    choices: [{ finish: true }],
  },

  storm_intro: {
    set: "street",
    where: "The city",
    lines: [
      ["jarvis", "You are in the city. The job is to storm the Capitol."],
      ["jarvis", "First, become a republican. The Republican Store is east of here. Drive there."],
    ],
    choices: [{ then: "gop" }],
  },

  storm_shop: {
    set: "gopshop",
    where: "Republican Store",
    lines: [
      ["shop", "You want the hat? Then you are one of us.", "wide"],
      ["~", "You put on the red cap.", "cap"],
      ["shop", "The old truck out front is yours. Drive it to the Capitol."],
    ],
    choices: [{ do: (s) => s.set("republican"), then: "stormdrive" }],
  },

  storm_meet: {
    set: "charge",
    where: "Outside the Capitol",
    lines: [
      ["randy", "You made it.", "wide"],
      ["randy", "Go.", "go"],
      ["~", "You all charge. Some run through the doors. Some break the windows and hop through.", "rush"],
    ],
    choices: [{ then: "stormin" }],
  },

  storm_biden: {
    set: "oval",
    where: "Biden's room",
    lines: [
      ["perkins", "Resign as president.", "wide"],
      ["biden", "No. I am not resigning.", "biden"],
    ],
    choices: [
      { label: "Challenge Biden to a fight for presidency", go: "storm_challenge" },
      { label: "Leave Biden and abort the mission", do: (s) => s.set("stormLeft"), finish: true },
    ],
  },

  storm_challenge: {
    set: "oval",
    lines: [
      ["perkins", "let's fight for it, like real men", "wide"],
      ["biden", "I like you, but you're finito amigo", "biden"],
      ["biden", "hehe that's spanish, if you didn't realize", "biden"],
    ],
    choices: [{ then: "bidenfight" }],
  },

  storm_spare: {
    set: "oval",
    lines: [
      ["biden", "Spare me.", "biden"],
    ],
    choices: [
      { label: "Take steroids and throw him out the window", go: "storm_throw" },
      { label: "Spare Biden", go: "storm_spared" },
    ],
  },

  storm_spared: {
    set: "oval",
    lines: [
      ["~", "You let him stay."],
      ["jarvis", "You spared Biden."],
    ],
    choices: [{ do: (s) => s.set("stormSpared"), finish: true }],
  },

  storm_throw: {
    set: "oval",
    lines: [
      ["~", "You walk to the table.", "walk"],
      ["~", "You pick up the syringe. You inject it.", "jab"],
      ["~", "You throw him out the window.", "fly"],
      ["biden", "aaaaaaaahhhhhh", "fly"],
      ["~", "He flies a long way. He is gone.", "far"],
    ],
    choices: [{ do: (s) => s.set("stormThrown"), finish: true }],
  },

  storm_lost: {
    set: "oval",
    lines: [
      ["jarvis", "Biden beat you. The mission is over."],
    ],
    choices: [{ do: (s) => s.set("stormLost"), finish: true }],
  },
};

function nightOf(s) {
  if (s.has("reidDead")) return "You tried to stop them. They knocked you down and threw Thomas Reid on the fire. You got in the car and drove for the bridge.";
  if (s.has("burned")) return "Thomas Reid burned. The KKCars threw him in. Mae and the kids watched. Then the KKK found out who you were, and you drove for the bridge.";
  if (s.has("saved")) return "You stopped them before the fire. You beat the men. You drove Thomas Reid across the bridge.";
  if (s.has("defended")) return "Reid's neighbors met the KKCars with shotguns. No one burned. The night riders left.";
  if (s.has("warned")) return "The Reids slept in town. The KKCars shot the windows out of an empty house.";
  if (s.has("intervened")) return "You got between Thomas Reid and the belt. He ran. They still built the fire, but he was gone.";
  if (s.has("horn")) return "Your fake alarm sent the KKCars home. Reid lived. His arm was broken.";
  if (s.has("fightLost")) return "You swung at them. They knocked you down. Reid's family got into the trees while they were busy with you.";
  if (s.has("skipped")) return "You stayed home. They beat Thomas Reid in his yard anyway. Eleven neighbors took their names off the voter list.";
  if (s.has("rode")) return "You rode with the KKCars. Thomas Reid spent nine days in the hospital. He lived.";
  return "Thomas Reid took the beating. You were not there to stop it. By Monday his neighbors had taken their names off the voter list.";
}

function paperwork(s) {
  const bits = [];
  if (s.has("leakSuperman")) bits.push("The Superman writers got the passwords and made the Klan a joke on the radio");
  if (s.has("leakPearson")) bits.push("Drew Pearson printed the names, and two policemen quit");
  if (s.has("leakDuke")) bits.push(s.has("witnessItem")
    ? "Dan Duke took your notes to court, and three of them were charged. That almost never happened in Georgia in 1946"
    : "Dan Duke used your notes to tear up their charter. They came back under a new name");
  let line;
  if (!bits.length) {
    line = s.has("exact")
      ? "You wrote the passwords down, but you never gave them to anyone. No radio show. No names in the paper. No charges."
      : "You kept what you knew to yourself. No radio show. No names in the paper. No charges.";
  } else line = "What you did with it: " + bits.join(". ") + ".";
  if (s.has("calledPolice")) line += " You also called the police. The man at the desk told the Klan.";
  return line;
}

function jarvisNote(s, exposed, leaks) {
  if (exposed) return "Jarvis pulled you out. John Perkins is gone by morning. The green Ford is still there. The keys are still under the mat.";
  if (s.has("burned") && leaks === 3) return "Jarvis says you wrote the crime down and sent it out. The man was not a piece of paper.";
  if (s.has("burned") && !leaks) return "Jarvis says you were there. Then he goes quiet. He does not say goodbye.";
  if (s.has("saved") && !leaks) return "Jarvis says you got Thomas Reid out. Then you went quiet.";
  if (s.has("saved") && leaks === 3) return "Jarvis says you got Thomas Reid across the bridge, and you took the Klan's secrets. Both were the job.";
  return "Jarvis files the night away. He takes a point off for the way you drive.";
}

export function buildEnding(s, exposed) {
  const leaks = ["leakSuperman", "leakPearson", "leakDuke"].filter((f) => s.has(f)).length;
  const helped = s.has("warned") || s.has("intervened") || s.has("horn") || s.has("saved") || s.has("defended");
  let title;
  if (exposed) title = "Pulled Out";
  else if (s.has("burned")) title = "You Let It Happen";
  else if (s.has("saved") && !leaks) title = "You Saved Him. You Told No One.";
  else if (!leaks) title = "You Saw It. You Said Nothing.";
  else if (leaks === 3) title = "Everybody Heard";
  else title = "You Told Some of It";
  const verdict = [nightOf(s), paperwork(s), jarvisNote(s, exposed, leaks)].join(" ");
  const yours = [];
  if (s.has("reidDead")) yours.push("You fought the men and lost. They threw Thomas Reid on the fire. You drove for the bridge.");
  else if (s.has("burned")) yours.push("Thomas Reid burned. His family watched. Then you drove for the bridge.");
  else if (s.has("saved")) yours.push("You beat the men before the fire. You drove Thomas Reid across the bridge.");
  else if (s.has("defended")) yours.push("Twenty neighbors stood on the fence with shotguns. The KKCars left.");
  else if (s.has("warned")) yours.push("The Reids slept at a cousin's house. The house still lost its windows.");
  else if (s.has("fightLost")) yours.push("You fought them and went down. Reid's family ran while they were busy with you.");
  else if (s.has("skipped")) yours.push("You stayed in. They did not. Reid was beaten, and the voter list got shorter.");
  else if (s.has("rode")) yours.push("You rode with them. Reid spent nine days in the hospital and lived.");
  else yours.push("Reid took the beating. His neighbors took their names off the voter list.");
  if (s.has("calledPolice")) yours.push("You called the police. The Klan heard the call.");
  if (s.has("leakSuperman")) yours.push("The passwords went to the Superman show. Kids laughed at the Klan.");
  if (s.has("leakPearson")) yours.push("The names went to the paper. Two policemen quit.");
  if (s.has("leakDuke")) yours.push(s.has("witnessItem") ? "Your notes got three of them charged. That almost never happened." : "Dan Duke used your notes to kill their charter. They came back under a new name.");
  if (!leaks) yours.push("You told no one what you learned.");
  if (exposed) yours.push("John Perkins left town. The Ford stayed. The keys were still under the mat.");
  const drift = !s.has("leakSuperman") ? "major" : helped || (s.has("leakDuke") && s.has("witnessItem")) ? "minor" : "none";
  return { title, verdict, drift, yours, history: HISTORY };
}
