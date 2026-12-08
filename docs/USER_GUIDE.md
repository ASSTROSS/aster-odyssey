# Player User Guide

## Start playing

1. Run the app locally with `npm run dev`, or open the hosted game.
2. Select **Start** on the home screen.
3. Choose an astronaut avatar and confirm.
4. Choose an available mission in the Mission Library. Campaign missions
   unlock in order; completed missions can be replayed. The exclusive
   **Xploration** mission is a single-player bonus and does not unlock or block
   campaign missions.

## Explore the Mars scene

The gameplay screen shows the current objective, the highlighted system, the
mission prompt, and the status of six resources: oxygen, water, food, energy,
radiation protection, and temperature control.

- Use **W**, **A**, **S**, **D** or the **arrow keys** to move.
- On a touch device, use the on-screen directional pad.
- Move close to the highlighted system, then press **E** to inspect it. You
  can also use the **Inspect System** button in the task prompt.
- Inspecting another system can provide context, but only the system for the
  current objective opens that event's response choices.
- Movement pauses while a decision panel or AstroBot dialog is open.

## Make mission decisions

1. Read the mission prompt and PIP's guidance.
2. Inspect the highlighted system to open the response panel.
3. Compare the available responses and their displayed resource effects.
4. Select one response, read its consequence, then choose **Continue Mission**.
5. Repeat for each event. Resource effects accumulate, so consider the impact
   of a decision on later events as well as the immediate problem.

If a resource is exhausted, the mission enters a stabilization outcome rather
than silently advancing. Continue to the debrief to review what happened.

## Ask AstroBot

Open AstroBot from the home screen or mission interface to ask about space
science, a mission system, or the current decision. During gameplay it can
provide a hint using the active mission and objective as context.

AstroBot prefers answers with source links. If its optional connected service
is unavailable, it uses the bundled knowledge library. That fallback does not
provide live telemetry; saved snapshots and general science explanations are
not current mission readings. Treat the mission's displayed resource state as
the game state.

## Read the debrief

After the final event, the Mission Brief shows the outcome, your decision
history, resource changes, related science facts, and a suggestion for another
attempt. From there you can replay the mission, return to the Mission Library,
or continue to the next campaign mission when one is unlocked.

## Audio and accessibility

The gameplay command bar includes audio settings. The mission also provides
keyboard controls and an on-screen Inspect System action; dialogs support
keyboard focus navigation.
