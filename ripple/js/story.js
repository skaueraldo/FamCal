// Line format: [who, text, cam?]. who "~" is an action caption, "!" a caption with a content warning bar.
export const CAST = {
  perkins: "Perkins",
  jarvis: "Jarvis",
  barnett: "Coy Barnett",
  nighthawk: "The Night Hawk",
  cyclops: "Lyle Pruitt",
  earl: "Earl",
  secretary: "Dewey",
  reid: "Thomas Reid",
  mae: "Mae Reid",
  sergeant: "Desk sergeant (phone)",
  clerk: "Clerk",
  hal: "Hal Mercer",
  duke: "Dan Duke",
};

export const ITEMS = {
  ritual: { name: "The oath and passwords", desc: "What they swear, what they say at the door, how they shake hands." },
  roster: { name: "Membership book", desc: "Names, addresses and jobs out of the secretary's ledger. Plenty of policemen." },
  raid: { name: "Plans for Friday", desc: "Who's riding, whose cars, which road, and what time." },
  witness: { name: "What you saw at the Reid place", desc: "Your notes from that night. Names, faces, a license plate." },
};

export const HISTORY = [
  "In the summer of 1946 the *Adventures of Superman* radio show ran \"Clan of the Fiery Cross\", sixteen episodes built on the Klan's real passwords and rituals. Kids played Superman versus the Klan at recess, and recruiting took a hit.",
  "Georgia Assistant Attorney General Dan Duke went after the Klan in court. In 1947 the state revoked the Association of Georgia Klans' corporate charter. They reorganized under other names.",
  "In July 1946 Maceo Snipes, an Army veteran, was shot at his home days after being the only Black man to vote in his county's primary. The same month, two couples, including veteran George Dorsey, were lynched at Moore's Ford Bridge. Nobody was convicted for either.",
  "Stetson Kennedy wrote about infiltrating the Klan in *I Rode with the Ku Klux Klan* (1954). Historians later found he folded another informant's reports into his own story. Thomas Reid and his family are made up, standing in for a lot of real people.",
];

export const nodes = {
  intro: {
    set: "street",
    where: "Atlanta, Georgia. April 1946",
    lines: [
      ["jarvis", "Can you hear me? Tap the earpiece twice if you can hear me.", "crane"],
      ["jarvis", "Okay. Good. You're in. Spring of '46."],
      ["perkins", "Smells like coal smoke out here.", "perkins"],
      ["jarvis", "That'll be the rail yards. Listen, I've only got you for a minute."],
      ["jarvis", "Your name's John Perkins. You sell farm insurance out of Macon and you don't think much about anything."],
      ["jarvis", "The Klan's signing men up again. Black soldiers are coming home and going down to the courthouse to register, and some people in this town can't stand it."],
      ["jarvis", "Your main goal is to infiltrate the KKK without raising suspicion, and rescue the captives from getting burned."],
      ["jarvis", "Get inside. Find out what they're planning, write it down, and get it to people who'll do something with it."],
      ["jarvis", "And don't get caught. If they figure you out I have to pull you, and whatever you didn't finish stays that way."],
      ["perkins", "Where do I start?"],
      ["jarvis", "Barber shop on the corner, Thursday after closing. Ask for Barnett. The green Ford at the curb is yours. Keys are under the mat."],
    ],
    choices: [{ then: "recruit" }],
  },

  k_recruit: {
    set: "barber",
    where: "Dixie Barber Shop. Thursday, after closing",
    lines: [
      ["barnett", "You Perkins? Come over here, out of the light.", "wide"],
      ["barnett", "Coy Barnett. I do the signing up for this side of town. You smoke?"],
      ["perkins", "Not tonight."],
      ["barnett", "Ten dollars gets you in. Robe's six-fifty on top of that, and don't buy the cheap one, it looks like a bedsheet."],
      ["barnett", "We got doctors. Got a judge, maybe two. Got half the night shift at the Fourth Precinct. This ain't a bunch of drunks out in a field."],
      ["barnett", "So what's your reason?"],
    ],
    choices: [
      { label: "Talk about your uncle", say: "My uncle rode with you boys back in '24. He'd want me in.", do: (s) => s.add(10), go: "k_recruit2" },
      { label: "Talk about the changes", say: "Things are moving too fast around here. Somebody's got to slow it down.", do: (s) => s.add(5), go: "k_recruit2" },
      { label: "Ask which judge", say: "Which judge?", do: (s) => { s.add(-15); s.set("askedPolice"); }, go: "k_recruit2" },
    ],
  },

  k_recruit2: {
    set: "barber",
    lines: (s) => [
      ...(s.has("askedPolice")
        ? [
            ["barnett", "Huh. You ask a lot of questions for a man who ain't paid yet."],
            ["~", "He looks at you a while. Then he can't help himself."],
            ["barnett", "Hollis. Ray, he's a detective. Couple more. You'll meet 'em."],
          ]
        : [
            ["barnett", "Well, alright then."],
            ["~", "He takes your ten dollars and writes you a receipt on the back of a seed catalog."],
          ]),
      ["barnett", "Saturday night. Stone Mountain. Take the county road east till you see the fire, you can't miss it."],
    ],
    choices: [{ then: "mountain" }],
  },

  k_mountain: {
    set: "mountain",
    where: "Stone Mountain. Saturday night",
    lines: [
      ["~", "There must be five hundred of them.", "wide"],
      ["nighthawk", "New men up front. Hats off."],
      ["barnett", "Go on. Go on up.", "barnett"],
      ["nighthawk", "Raise your right hand and say it after me. And don't mumble, the Lord can hear you and so can I."],
      ["nighthawk", "I, in the presence of God and man, most solemnly pledge, promise and swear..."],
      ["~", "Then the handshake. Then the words for the door. Somebody behind you is crying."],
    ],
    choices: [
      { label: "Say it with them and remember every word", do: (s) => s.give("ritual"), after: [["~", "You say it. You keep it."]], then: "meeting" },
      { label: "Write the passwords on your shirt cuff", after: [["~", "While they're all looking at the cross you write on your cuff with a pencil stub."]], do: (s) => { s.give("ritual"); s.set("exact"); s.add(-10); }, then: "meeting" },
      { label: "Move your lips and keep your head down", do: (s) => s.add(5), then: "meeting" },
    ],
  },

  k_klavern: {
    set: "hall",
    where: "Klavern No. 1. Tuesday night",
    lines: [
      ["cyclops", "Dues. Coy, pass the hat. Hayes, you're two weeks behind and don't think I don't know it.", "wide"],
      ["cyclops", "Complaints. Go on, Earl."],
      ["earl", "Colored fella at the rail yard, back from overseas, still thinks he's a sergeant. And the Tate widow on Ponders is renting rooms to the wrong people again."],
      ["~", "The man in front of you has his robe on over a police uniform. You can see the cuffs."],
      ["secretary", "Lyle, I'm putting the book out in my car. Somebody's been in my desk."],
      ["cyclops", "Lock it."],
    ],
    choices: [
      { label: "Slip out back after the book", then: "ledger" },
      { label: "Stay in your seat", go: "k_order" },
    ],
  },

  k_ledger_done: {
    set: "lot",
    where: "Behind the hall",
    lines: [
      ["perkins", "Hollis, patrolman. Ray, detective. Gaines, deputy sheriff...", "perkins"],
      ["perkins", "Pope. Alderman Pope. Jesus."],
      ["~", "You copy until your hand cramps."],
    ],
    choices: [{ go: "k_order" }],
  },

  k_caught: {
    set: "lot",
    where: "Behind the hall",
    lines: [["earl", "Perkins? The hell are you doing out here?"]],
    choices: [
      { label: "Say you're looking for the outhouse", say: "Looking for the outhouse. That coffee goes right through me.", do: (s) => { s.add(-15); s.set("outhouse"); }, go: "k_caught2" },
      { label: "Say you're watching the cars", say: "Watching the cars. Reds have been cutting tires all over town.", do: (s) => s.add(-10), go: "k_caught2" },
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
      ["cyclops", "Army sergeant. Came home from France with a mouth on him. Lives out the end of the south county road."],
      ["cyclops", "He's been carrying his neighbors to the courthouse to register. Eleven of 'em now."],
      ["cyclops", "Friday night we go see him."],
      ["cyclops", "Need somebody to drive the lead car. Somebody who knows those roads."],
    ],
    choices: [
      { label: "Raise your hand", do: (s) => { s.give("raid"); s.set("driver"); s.add(10); }, after: [["cyclops", "Perkins. Good man."]], go: "k_thursday" },
      { label: "Keep your hands in your lap", after: [["earl", "I'll do it, Lyle."]], go: "k_thursday" },
    ],
  },

  k_thursday: {
    set: "room",
    where: "Your room on Luckie Street. Thursday night",
    lines: (s) => [
      ["jarvis", "You there?", "wide"],
      ["perkins", "Yeah."],
      ["jarvis", "I went looking for Thomas Reid in our records. Couldn't find him after this summer. That could mean anything."],
      ["jarvis", "I'm not supposed to tell you what to do."],
      s.has("driver") ? ["jarvis", "They're expecting you behind the wheel Friday. Whatever you do, they'll notice."] : ["jarvis", "You've got till Friday."],
    ],
    choices: [
      { label: "Drive out and warn him tonight", say: "Where'd I put the keys.", then: "warn" },
      { label: "Call the police", do: (s) => s.set("calledPolice"), then: "police" },
      { label: "Stay home Friday", after: [["jarvis", "Okay."]], do: (s) => { s.set("skipped"); s.add(s.has("driver") ? -20 : -5); }, go: "k_friday_away" },
      { label: "Ride with them", after: [["jarvis", "...Okay."]], do: (s) => { s.set("rode"); s.add(15); }, then: "ride" },
    ],
  },

  k_warn: {
    set: "porch",
    where: "The Reid place. Thursday, late",
    lines: (s) => [
      ...(s.has("late") ? [["~", "The sky's already going gray. A truck slowed down on the road back there to get a look at you.", "wide"]] : []),
      ["reid", "That's far enough.", s.has("late") ? undefined : "wide"],
      ["reid", "I know what kind of man drives out here this time of night. Say what you came to say."],
      ["perkins", "Friday. They're coming Friday, late."],
      ["reid", "And you're telling me why?"],
      ["perkins", "Does it matter?"],
      ["mae", "Tom."],
      ["reid", "I didn't come back from France to run off my own land."],
    ],
    choices: [
      { label: "Ask him to take the family into town", say: "Take Mae and the kids to your cousin's. One night. Then stand on your land all you want.", after: [["reid", "...One night."]], do: (s) => { s.set("warned"); s.add(-20); }, go: "k_friday_warned" },
      { label: "Tell him to get his neighbors out", say: "Then don't be out here alone. Get every man you trust on that fence Friday.", after: [["reid", "I can get some."]], do: (s) => { s.set("warned"); s.set("defended"); s.add(-25); }, go: "k_friday_warned" },
    ],
  },

  k_police: {
    set: "phone",
    where: "Payphone on Peachtree. Thursday night",
    lines: [
      ["sergeant", "Fourth Precinct.", "perkins"],
      ["perkins", "There's going to be trouble Friday night. The Reid place, end of the south county road. Klan."],
      ["sergeant", "Uh huh."],
      ["sergeant", "And who's this?"],
      ["~", "You hang up."],
    ],
    choices: [{ do: (s) => s.add(-35), go: "k_police2" }],
  },

  k_police2: {
    set: "hall",
    where: "Klavern No. 1. Friday evening",
    lines: [
      ["cyclops", "Funny thing. Hollis says somebody called the Fourth last night about Friday.", "wide"],
      ["cyclops", "Knew the road. Knew the name."],
      ["cyclops", "Anybody want to tell me about that?"],
      ["~", "Nobody does. You don't either."],
    ],
    choices: [{ go: "k_friday_away" }],
  },

  k_ride: {
    set: "ride",
    where: "The Reid place. Friday, midnight",
    lines: [
      ["earl", "Light it.", "wide"],
      ["earl", "Thomas Reid! Come on out here!"],
      ["reid", "Get off my land."],
      ["earl", "Get him."],
      ["!", "Two of them drag Thomas Reid off the porch and down to the fire.", "drag"],
      ["earl", "He wanted the courthouse. He can have the fire.", "drag"],
    ],
    choices: [
      { label: "Save the black guy", say: "Get your hands off him.", do: (s) => { s.set("saved"); s.give("witness"); }, go: "k_saved" },
      { label: "Let him burn", do: (s) => { s.set("burned"); s.give("witness"); }, go: "k_burned" },
    ],
  },

  k_saved: {
    set: "ride",
    lines: [
      ["!", "You get between them and the fire and pull Reid clear. His shirt is scorched. He is alive.", "save"],
      ["earl", "Perkins. You just ended yourself."],
      ["~", "He gets Mae and the kids into the trees. The men in the hoods let him go. They will not let you go."],
      ["jarvis", "Get to the car. I'm bringing you home."],
    ],
    choices: [{ do: (s) => s.add(-20), finish: true }],
  },

  k_burned: {
    set: "ride",
    lines: [
      ["!", "They throw Thomas Reid onto the burning cross.", "pyre"],
      ["~", "Mae is screaming from the porch. The kids are at the window.", "window"],
      ["~", "You stay by the car.", "perkins"],
      ["jarvis", "John. Get out of there."],
    ],
    choices: [{ do: (s) => s.add(10), finish: true }],
  },

  k_fight_won: {
    set: "yard",
    where: "The Reid place",
    lines: [
      ["~", "The last one goes down with his hood turned around backwards.", "wide"],
      ["earl", "Perkins, you crazy drunk son of a bitch..."],
      ["~", "By the time they're up, the Reids are gone into the trees."],
      ["~", "They let you leave. They think you were drunk. They won't ever trust you again."],
    ],
    choices: [{ go: "k_after_ride" }],
  },

  k_fight_lost: {
    set: "yard",
    where: "The Reid place",
    lines: [
      ["~", "A boot. Then nothing.", "wide"],
      ["barnett", "You're lucky we like you, Perkins. Swinging on Earl like that."],
      ["~", "While they were busy with you, Reid got his family into the trees."],
    ],
    choices: [{ go: "k_after_ride" }],
  },

  k_after_ride: {
    set: "room",
    where: "Saturday morning",
    lines: (s) => {
      if (s.has("intervened"))
        return [
          ["jarvis", "They're alive. All five. Spent the night in a neighbor's root cellar.", "wide"],
          ["jarvis", "How's your face?"],
          ["perkins", "Ugly."],
        ];
      if (s.has("horn"))
        return [
          ["jarvis", "He's alive. Broken arm.", "wide"],
          ["perkins", "Barnett watched me in the mirror the whole way back."],
          ["jarvis", "Then he's going to keep watching."],
        ];
      return [
        ["jarvis", "Nine days in Grady Hospital. He'll live.", "wide"],
        ["jarvis", "Eleven of his neighbors went down Monday and took their names off the rolls."],
        ["perkins", "I got the plates. I got all the names."],
        ["jarvis", "Then write it down while you still remember it."],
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
            ["earl", "Twenty of 'em! Lined up on the fence with lamps and shotguns like they knew we was coming.", "wide"],
            ["cyclops", "They did know."],
          ]
        : [
            ["earl", "House was empty. We shot the windows out, for all the good it did.", "wide"],
            ["cyclops", "Somebody told him."],
          ]),
      ["cyclops", "Somebody in this room told him."],
      ["~", "He looks down the rows, one face at a time."],
    ],
    choices: [{ finish: true }],
  },

  k_friday_away: {
    set: "hall",
    where: "Klavern No. 1. The next Tuesday",
    lines: (s) => [
      ["earl", "...and he's crawling around in the yard, and the young'uns screaming at the window.", "wide"],
      ["barnett", "He'll live. Won't be carrying anybody to the courthouse, though."],
      ...(s.has("calledPolice") ? [["earl", "And Hollis didn't even bother taking his badge off."]] : []),
      ["~", "Eleven names came off the voter rolls the next week."],
    ],
    choices: [{ finish: true }],
  },

  leak_superman: {
    set: "wire",
    where: "Western Union, Forsyth Street",
    lines: (s) => [
      ["clerk", "New York? First ten words is a dollar ten.", "wide"],
      ["perkins", "It's going to be a lot more than ten words."],
      ["~", "In June, Superman goes up against a gang in white hoods on the radio. Sixteen episodes, using the Klan's own passwords."],
      s.has("exact") ? ["jarvis", "Your cuff notes were word for word. They'll have to rewrite the whole ritual."] : ["jarvis", "They'll change the passwords. The writers will just change them back."],
      ["jarvis", "Somebody in that hall knows there's a leak now. Watch behind you."],
    ],
    choices: [{ then: "leaks" }],
  },

  leak_pearson: {
    set: "paper",
    where: "Atlanta Daily Ledger, back door",
    lines: [
      ["hal", "Where'd you get this?", "wide"],
      ["perkins", "Found it."],
      ["hal", "Sure you did. Pearson'll run it. He runs everything."],
      ["~", "The column goes out to four hundred papers. Two patrolmen resign. Alderman Pope says he's never heard of the Klan."],
      ["jarvis", "They're going through people's houses now. Be careful."],
    ],
    choices: [{ then: "leaks" }],
  },

  leak_duke: {
    set: "capitol",
    where: "Georgia State Capitol",
    lines: (s) => [
      ["duke", "Sit down, Mr. Perkins.", "wide"],
      ["duke", "I've had rumors for a year. This has names in it. Dates."],
      ...(s.has("witnessItem")
        ? [
            ["duke", "You saw this yourself? You'd say so in front of a grand jury?"],
            ["perkins", "I would."],
            ["~", "Three men are indicted. In Georgia, in 1946, that almost never happened."],
          ]
        : [
            ["duke", "This shows they planned it in that hall. That helps me with the charter."],
          ]),
      ["jarvis", "Somebody at the Capitol talks. They'll be looking for you."],
    ],
    choices: [{ then: "leaks" }],
  },

  locked: {
    set: "here",
    lines: (s) => [["jarvis", s.lockReason || "You don't have anything they can use."]],
    choices: [{ then: "leaks" }],
  },
};

export function buildEnding(s, exposed) {
  const leaks = ["leakSuperman", "leakPearson", "leakDuke"].filter((f) => s.has(f)).length;
  const helped = s.has("warned") || s.has("intervened") || s.has("horn") || s.has("saved");
  let title, verdict;
  if (exposed) {
    title = "Burned";
    verdict = "They figured out who it was. Jarvis got you out with about ten minutes to spare.";
  } else if (s.has("burned")) {
    title = "The Fire";
    verdict = "They threw him on it. You watched.";
  } else if (s.has("saved") && leaks === 0) {
    title = "He Lived";
    verdict = "You pulled Thomas Reid off the fire. What you saw stayed with you.";
  } else if (leaks === 0) {
    title = "Silent Witness";
    verdict = "You saw all of it and didn't tell anybody.";
  } else if (leaks === 3) {
    title = "Unmasked";
    verdict = "Laughed at on the radio, named in the papers, dragged into court.";
  } else {
    title = "Partial Exposure";
    verdict = "Some of it got out. Some of it didn't.";
  }
  const yours = [];
  if (s.has("burned")) yours.push("You let them throw Thomas Reid onto the fire. He died there, in front of his family.");
  else if (s.has("saved")) yours.push("You pulled Thomas Reid off the bonfire. He got Mae and the kids into the trees.");
  else if (s.has("defended")) yours.push("Twenty of Reid's neighbors stood on his fence with shotguns. The cars turned around.");
  else if (s.has("warned")) yours.push("The Reids slept at a cousin's in town. They lost their windows.");
  else if (s.has("intervened")) yours.push("You got between Thomas Reid and the belt. He got away.");
  else if (s.has("horn")) yours.push("Your fake alarm broke it up early. Reid lived, with a broken arm.");
  else if (s.has("stayed")) yours.push("You stood by the car while they beat Thomas Reid in front of his kids.");
  else yours.push("They beat Thomas Reid while you stayed home. His neighbors took their names off the rolls.");
  if (s.has("calledPolice")) yours.push("Your call to the police went straight back to the Klan.");
  if (s.has("leakSuperman")) yours.push("Superman fought the Klan on the radio with its own passwords.");
  if (s.has("leakPearson")) yours.push("Drew Pearson printed the names. Two policemen quit.");
  if (s.has("leakDuke")) yours.push(s.has("witnessItem") ? "Dan Duke got three of the men indicted." : "Dan Duke used what you brought him against the Klan's charter.");
  if (!leaks) yours.push("Without your leaks, the Superman episodes never aired.");
  if (exposed) yours.push("John Perkins left Atlanta overnight and nobody saw him again.");
  const drift = !s.has("leakSuperman") ? "major" : helped || (s.has("leakDuke") && s.has("witnessItem")) ? "minor" : "none";
  return { title, verdict, drift, yours, history: HISTORY };
}
