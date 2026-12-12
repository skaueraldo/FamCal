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
  "The Superman radio show really did spend sixteen episodes making a joke of the Klan with the Klan's own passwords. Kids played it at recess. Recruiting dipped. Bedsheets stayed in stock.",
  "Dan Duke did take them to court. Georgia tore up the charter in 1947. The Klan incorporated again under another name, the way a man who got thrown out of a bar comes back in a different hat.",
  "That same summer, real people were murdered for voting and for being in the wrong car. Maceo Snipes. George Dorsey and three others at Moore's Ford. Nobody was convicted. Thomas Reid is made up, so the fire in this game isn't pretending it invented the body count.",
  "Stetson Kennedy, the famous infiltrator, later turned out to have stitched another man's reports into his own legend. Even the hero of the true story was partly a remix. You were in good company.",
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
      ["!", "They throw him into the fire.", "pyre"],
      ["earl", "He wanted the courthouse. He can have the fire.", "earl"],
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

function nightOf(s) {
  if (s.has("burned")) return "Thomas Reid burned. The KKCars did the throwing. You did the watching, which is a hell of a thing to be good at.";
  if (s.has("saved")) return "You pulled Thomas Reid off the fire with his shirt still smoking. He lived. The hoods have your face now, and they are not the forgiving kind.";
  if (s.has("defended")) return "Reid's neighbors met the KKCars with shotguns, and the night riders remembered a pot they'd left on the stove. Nobody burned. The fence has opinions.";
  if (s.has("warned")) return "The Reids slept in town. The KKCars shot the windows out of an empty house, because the gasoline had already been paid for.";
  if (s.has("intervened")) return "You got between Thomas Reid and the belt. He ran. They still built the fire. It had to settle for lumber.";
  if (s.has("horn")) return "Your fake alarm sent the KKCars home before the encore. Reid lived with a broken arm and a permanent hatred of car horns.";
  if (s.has("fightLost")) return "You swung on them, they kicked your teeth in, and Reid's family made the trees while you were busy being the floor.";
  if (s.has("skipped")) return "You stayed home. They beat Thomas Reid in his own yard anyway, and eleven of his neighbors scratched their names off the rolls before the week was out.";
  if (s.has("rode")) return "You rode out with the KKCars and the night ended with Thomas Reid in a hospital bed for nine days. He lived. He will not be thanking you for the company.";
  return "Thomas Reid took the beating you didn't show up to stop. By Monday his neighbors had taken their names off the voter rolls like the pencil had a gun.";
}

function paperwork(s) {
  const bits = [];
  if (s.has("leakSuperman")) bits.push("Superman's writers got the passwords and turned the Klan into a radio joke for children, which stung worse than a brick");
  if (s.has("leakPearson")) bits.push("Drew Pearson printed the names, and two cops resigned into a retirement so quiet you could hear the badge hit the desk");
  if (s.has("leakDuke")) bits.push(s.has("witnessItem")
    ? "Dan Duke walked your eyewitness notes into a courthouse that usually looks the other way, and three of them got indicted, which in Georgia in 1946 is basically witchcraft"
    : "Dan Duke used your notes to rip up the charter, and they reincorporated under a new name like a drunk switching bars");
  let line;
  if (!bits.length) {
    line = s.has("exact")
      ? "The information went nowhere. The passwords sat on your shirt cuff until the first wash. The Klan survived a load of laundry. No radio show, no names in the paper, no indictment."
      : "The information went nowhere. You kept it in your head, which is a filing cabinet with a drinking problem. No radio show, no names in the paper, no indictment.";
  } else line = "What you did with it: " + bits.join(". ") + ".";
  if (s.has("calledPolice")) line += " You also called the police. The desk sergeant passed it straight to the Klan, because this town is a closed loop with a badge on it.";
  return line;
}

function jarvisNote(s, exposed, leaks) {
  if (exposed) return "Jarvis yanked you out with about ten minutes left and logged it as 'pulse retained, dignity optional.' John Perkins is gone by morning. The green Ford is not. The keys are still under the mat, which is how a Klansman ends up driving your car to the drugstore.";
  if (s.has("burned") && leaks === 3) return "Jarvis, afterwards: 'You archived the crime and mailed the copies. The man was not a copy.' Then he asked if you wanted the car detailed.";
  if (s.has("burned") && !leaks) return "Jarvis, afterwards: 'Noted. You attended.' The earpiece went cold. He did not say goodbye.";
  if (s.has("saved") && !leaks) return "Jarvis, afterwards: 'Four minutes of courage, then you went quiet. Most statues manage the same career.'";
  if (s.has("saved") && leaks === 3) return "Jarvis, afterwards: 'Acceptable. You took a man off a fire and then took the Klan's secrets off the Klan. Both were the job. Try not to look shocked.'";
  return "Jarvis filed the night under miscellaneous and took a point off for the way you drive. His scale only goes to six. He will not discuss why.";
}

export function buildEnding(s, exposed) {
  const leaks = ["leakSuperman", "leakPearson", "leakDuke"].filter((f) => s.has(f)).length;
  const helped = s.has("warned") || s.has("intervened") || s.has("horn") || s.has("saved") || s.has("defended");
  let title;
  if (exposed) title = "Yanked";
  else if (s.has("burned")) title = "You Let It";
  else if (s.has("saved") && !leaks) title = "Saved Him, Told No One";
  else if (!leaks) title = "Saw It, Swallowed It";
  else if (leaks === 3) title = "Everybody Heard";
  else title = "Half a Confession";
  const verdict = [nightOf(s), paperwork(s), jarvisNote(s, exposed, leaks)].join(" ");
  const yours = [];
  if (s.has("burned")) yours.push("Thomas Reid burned. The KKCars threw him in. You watched.");
  else if (s.has("saved")) yours.push("You hauled Thomas Reid off the fire. Mae and the kids made the trees.");
  else if (s.has("defended")) yours.push("Twenty neighbors, a fence, and some shotguns. The KKCars found somewhere else to be.");
  else if (s.has("warned")) yours.push("The Reids slept at a cousin's. The house lost its windows anyway.");
  else if (s.has("fightLost")) yours.push("You picked a fight with the whole yard and became the distraction. Reid's family ran.");
  else if (s.has("skipped")) yours.push("You stayed in. They did not. Reid caught the beating, and the voter rolls got shorter.");
  else if (s.has("rode")) yours.push("You rode with them. Reid spent nine days in Grady Hospital and lived.");
  else yours.push("Reid took the beating. His neighbors took their names off the rolls.");
  if (s.has("calledPolice")) yours.push("Your phone call to the police was read back to you by the Klan.");
  if (s.has("leakSuperman")) yours.push("The passwords went to the Superman show. Children laughed the Klan out of the schoolyard.");
  if (s.has("leakPearson")) yours.push("The names went to Drew Pearson. Two policemen quit rather than see themselves in print.");
  if (s.has("leakDuke")) yours.push(s.has("witnessItem") ? "Your eyewitness notes got three of them indicted. Georgia almost never did that." : "Dan Duke used your notes to kill the charter. They came back under a new letterhead.");
  if (!leaks) yours.push("You leaked nothing. The cuff, the notebook, the whole night: private property.");
  if (exposed) yours.push("John Perkins left town before breakfast. The Ford stayed, keys under the mat, like a tip.");
  const drift = !s.has("leakSuperman") ? "major" : helped || (s.has("leakDuke") && s.has("witnessItem")) ? "minor" : "none";
  return { title, verdict, drift, yours, history: HISTORY };
}
