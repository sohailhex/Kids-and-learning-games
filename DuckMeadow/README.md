# Duck Meadow

An original 3D duck-catching game for Android TV and phones, inspired by classic light-gun duck games. Ducks are caught in bubbles and float safely down. All art and sounds are made for this game; nothing is taken from Nintendo's Duck Hunt.

**[Download DuckMeadow.apk](https://github.com/sohailhex/Kids-and-learning-games/raw/main/DuckMeadow/DuckMeadow.apk)**

| Menu | One Duck |
|---|---|
| ![Menu](screenshots/menu.png) | ![One duck](screenshots/one-duck.png) |

| Two Ducks | Clay Discs |
|---|---|
| ![Two ducks](screenshots/two-ducks.png) | ![Clay discs](screenshots/clay-discs.png) |

## Rules
- Three games: One Duck, Two Ducks, Clay Discs.
- 3 shots for each launch. A duck flies away if you miss or are too slow.
- 10 targets in a round. Faster every round. Score carries on; 10 out of 10 earns a bonus.
- **Baby level** (default): slower, bigger hit area, no game over.
- **Classic level**: catch at least 6 (rising to 10) to reach the next round.

## Controls
- Mouse: move the red circle and click.
- Touch: tap.
- TV remote: arrows move the circle, OK shoots.
- Exit button asks before closing.

## Build
Run `bash build.sh` (needs aapt, dalvik-exchange, apksigner, zipalign and the Android 23 platform jar).

## Credits
three.js (MIT), Fredoka font (SIL OFL). Licence files are in `assets/`.
