# Brief: narration scripts for the annex picture films

The Signal & Cyber Corps Museum Society's virtual museum (repo C:\Users\CEO\sc-museum.github.io) has a picture film for each annex. Each film shows every picture in the annex, one after another, with a slow pan and zoom. A narrator reads one line per picture while it is on screen. The film is shown as "Movie of the Week" in the museum's auditorium.

The museum's owner reviewed the first version, where the narrator only read the room's caption, and asked:
"During the narration, describe the photos and what is happening in them; add transition comments so there are limited silent spots throughout the film and ensure it flows well."

Your job: write the narration for the annexes assigned to you.

## Inputs
- `tools/reel-scripts/<key>.input.json`: the pictures in film order, each with src (path from repo root), w, h, cap (the room's caption), alt, credit, url.
- The room page, `rooms/<file>`, which holds each picture and the text around it. Search it for the picture's src to read the surrounding section.
- The picture itself: open `C:\Users\CEO\sc-museum.github.io\<src>` with the Read tool and LOOK AT IT. You must view every picture before you describe it.

Room files: civil-war = rooms/90-civil-war.html, weather = rooms/92-weather.html, wired = rooms/95-wired.html, wireless = rooms/94-wireless.html, aviation = rooms/07-aviation.html, codes = rooms/96-codes.html, satellites = rooms/91-satellites.html, desert-storm = rooms/97-desert-storm.html.

## Output
Write `tools/reel-scripts/<key>.json` (UTF-8) in exactly this shape:

```json
{
  "intro": "spoken over the title card: 2 to 3 sentences that set the scene for the annex and lead into the first picture",
  "shots": [
    { "src": "assets/...jpg", "say": "the narration for this picture" }
  ],
  "outro": "spoken over the closing card: 2 sentences that sum up and invite viewers to visit the annex in the virtual museum; then say the sources follow"
}
```

`shots` must list every picture from the input, same order, same src, none added or dropped.

## How each picture's `say` is built (about 45 to 75 words, 3 to 5 sentences)
1. **Describe what we see.** Name what is actually visible: people, their poses and dress, equipment, buildings, landscape, how many, where they look, what they are doing. Only describe what you can see in the picture.
2. **Say what is happening and why it matters.** Use the caption and the room's own text for who, where, when and why.
3. **Bridge to the next picture.** End with a short linking sentence that carries the viewer into the next picture's subject, era or idea (read the next item before writing). Examples of the tone: "Messages flew from hilltop to hilltop, but the Army also needed wire.", "Twenty years later, that same idea took to the air." Vary the bridges; never use "Next we see" or "In our next picture". The last picture bridges into the closing.

## Strict rules
- **No new facts.** Every name, date, number, place and claim must come from the caption, the alt text or the room page. Visible details may be described, but don't guess identities, ranks, dates or places the room doesn't give. If you are unsure what something in the picture is, describe it plainly ("a tall wooden frame") rather than naming it.
- Keep the room's hedges. If the caption says "about 1909", "unverified" or "the Archives does not give the date", keep that caution.
- Say "Fort Gordon", never "Fort Eisenhower".
- Write for the ear: plain, warm, dignified documentary narration. Spell out ranks and abbreviations (Lieutenant, Captain, Sergeant, General, Major General). Write years as numerals (1863). No archive numbers, no "·", no URLs, no parentheses, no quotation marks around long passages (a short quoted phrase from the caption is fine), and no emoji.
- For a concept drawing of the planned museum room, describe it as a drawing of how the room could look in the new museum, not the architect's design.
- For maps, describe what the map shows (the lines, the units, the direction of movement) in words a visitor can follow.
- For a portrait with little context, describe the person's look and dress, then use the room's profile text for who they were.
- No sources or credits in the narration; they are shown in the credits roll.

## When done
Check: valid JSON, same count and order as the input, every `say` 35 to 85 words. Then reply with a short report: the file(s) written, the shot count, any picture you couldn't make out or whose caption seems to disagree with what the picture shows (list these, don't resolve them), and any fact you left out because the room didn't support it. Do not edit any other file and do not commit.
