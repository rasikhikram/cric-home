export const matchSteps = [
  {
    n: "01",
    title: "Log in with your number",
    body: "A mobile number and a one-time code. That is the profile. Anyone who is logged in can start a match and score it. There is no team-owner role and no separate scorer account.",
  },
  {
    n: "02",
    title: "Name the match",
    body: "Type two team names. Choose the overs. Take the toss and pick bat or bowl. The teams stay saved, so the next match does not start from a blank page.",
  },
  {
    n: "03",
    title: "Add the squad by number",
    body: "Every player is a name plus a mobile number. The squad shows the name. The number sits underneath, small, so a wrong digit is easy to see. If that number is already in CricHome, it is the same player. If the scorer is playing, their logged-in number is used.",
  },
  {
    n: "04",
    title: "Score every ball",
    body: "0, 1, 2, 3, 4, and 6. Wide, no-ball, bye, and leg-bye. Wickets are bowled, caught, run out, stumped, LBW, and hit wicket. Undo a mistake. Swap the strike. Pick the next bowler when the over ends. One phone scores at a time. The same number can resume on another phone if the first one dies.",
  },
  {
    n: "05",
    title: "Send the live link",
    body: "From the scoring screen, the link goes to the WhatsApp group. People watching do not log in. They see the score move.",
  },
  {
    n: "06",
    title: "Keep the record",
    body: "When the match ends there is a scorecard: result, batting, bowling. A player who later logs in with the squad number finds every match, the runs, and the wickets already on that profile. There is no extra claim step.",
  },
] as const;

export const launchFeatures = [
  ["Login", "Phone number and OTP. Any profile can score."],
  ["Teams", "Two names, saved for the next match."],
  ["Overs", "Set the length of the innings before the first ball."],
  ["Toss", "Who won, then bat or bowl."],
  ["Squad", "Name on top, number underneath."],
  ["Identity", "One number is one player, across every match."],
  ["Runs", "0, 1, 2, 3, 4, 6."],
  ["Extras", "Wide, no-ball, bye, leg-bye."],
  ["Wickets", "Bowled, caught, run out, stumped, LBW, hit wicket."],
  ["Corrections", "Undo, strike swap, new bowler each over."],
  ["One scorer", "A second phone cannot double-count the same ball."],
  ["Resume", "Log in on another phone and continue the match."],
  ["Live link", "WhatsApp. Watchers need no account."],
  ["Scorecard", "Result, batsmen, and bowlers after the last ball."],
  ["Profile", "Log in later and the record is already there."],
] as const;

export const audiences = [
  {
    who: "Scorer",
    text: "Has the phone, knows the players' numbers, and stays with the match until the last ball.",
  },
  {
    who: "Player",
    text: "May not open the app tonight. When they do, the same number already holds their innings.",
  },
  {
    who: "Group",
    text: "Gets the live link in WhatsApp and watches the score without downloading anything.",
  },
] as const;
