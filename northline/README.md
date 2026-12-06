# Northline

Northline is a first-person, endless downhill skiing game. Every run follows a new rolling piste through snow-covered pines and granite boulders. Distance is your score.

![The skier approaching a crest between pines](assets/gameplay.jpg)

## Play

Open [Northline](index.html) in a desktop browser, or choose it from the [game arcade](../index.html). All game code, artwork and sound generation are local. Keep the folder together when copying the game.

On a phone, open the same page from any static web host. To play over your own Wi-Fi, run `python3 -m http.server 8000` from the arcade folder on a computer, then open `http://<computer-LAN-IP>:8000/northline/` on the phone. Both devices should be on the same network.

| Action | Keyboard | Touchscreen |
| --- | --- | --- |
| Carve left or right | Left/right arrows or A/D | Drag horizontally on the slope. Release to straighten. |
| Tuck to accelerate | Hold Up or W | Hold **Tuck**. |
| Brake | Hold Down or S | Hold **Brake**. |
| Pause or resume | Esc or P | Tap the pause icon, then **Resume run**. |

Tuck before a convex crest to carry momentum into the air. A slower approach keeps the skis in contact with the snow. You can steer and change speed together. On landing, steer around pines and rocks to keep the run going.

A collision shows distance, top speed and longest airtime. **Ski again** starts a fresh course. The game saves your best completed distance when browser storage is available. Switching away from the game pauses your run.

## Implementation and checks

The JavaScript simulation uses metres and seconds for terrain height, gravity, steering and obstacle collisions. The renderer draws a local section of the slope in perspective, using WebGL or a software canvas renderer. The course continues to generate as you descend.

- Run `node northline/test-game.cjs` from the arcade folder for the physics and terrain tests.
- With Playwright and a browser installed, run `node northline/test-browser.cjs` to exercise offline launch, keyboard and two-finger input, takeoff, landing, pause, crashes, saved best and restart. Set `NORTHLINE_BROWSER_CHANNEL=msedge` to use an installed Edge browser or `NORTHLINE_BROWSER=webkit` for the WebKit checks.

## Creation

Created in Codex goal mode using a GPT-6-family coding agent. The request was a realistic first-person endless HTML and JavaScript ski game for phones, desktops and Mac, with steering, speed control, obstacles and flight over crests. The player selected automatic takeoff, drag steering on phones, and a distance-scored run ending on collision.

The built-in image generator created the [alpine panorama](assets/alpine.jpg) with the following prompt.

> Use case: photorealistic-natural. Full-bleed landscape photograph for a first-person alpine skiing game opening screen and mountain panorama. Extremely wide panoramic 16:9 composition. Eye level of a skier atop a perfectly groomed snow piste, overlooking an immense jagged alpine mountain amphitheatre with dramatically detailed white snow over blue slate granite and a deep teal pine-covered valley. Center horizon valley floor lies at 50% height, mountain skyline peaks sit from 12–36% height, strongest sculptural band of majestic peaks in center and right. Vivid clear midwinter blue sky with thin wisps of cloud, slanting bright sun from just outside upper left, bright white highlights, restrained soft mist over distant ridges, deep cool navy ski shadows. Lower half is an inviting open ungroomed-to-groomed rolling snow descent with curving fine corduroy lines entering bottom right, a light pair of curved ski tracks, small clusters of crisply detailed snow-dusted dark evergreen trees either side receding down the trail, especially on the right, dark left lower edge allows future interface words. Landscape editorial adventure sports photography, lucid, premium, fresh, tactile, natural, high dynamic range, photographed with wide-angle lens, strong feeling of immersion. Just the landscape. No UI, no text, no people, no ski tips, no logos, no manmade buildings, no graphic borders.
