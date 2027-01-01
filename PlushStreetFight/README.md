# Plush Street Fight

A 3D cartoon fighting game for Android TV and phones. Fluffy chick **Amina** and penguin **Hassam** are stuffed toys who box it out on an evening street. All characters and art are made for this game.

**[Download PlushStreetFight.apk](https://github.com/sohailhex/Kids-and-learning-games/raw/main/PlushStreetFight/PlushStreetFight.apk)**

| Choose a fighter | Kick |
|---|---|
| ![Menu](screenshots/menu.png) | ![Kick](screenshots/kick.png) |

| Head butt | Champion |
|---|---|
| ![Head butt](screenshots/head-butt.png) | ![Champion](screenshots/champion.png) |

## Rules
- Pick Amina or Hassam; the computer plays the other.
- Best of three rounds: the first to win two is the champion.
- Hits lower the life bar. The winner's name is announced and the loser cries.
- **Easy** level (default) or **Normal**.

## Controls
- Mouse: click the Punch, Kick, Head and arrow buttons. Right click kicks. A click elsewhere punches.
- Touch: tap the buttons.
- TV remote: left/right move, OK punches, down kicks, up head butts.

## Build
Run `bash build.sh` (aapt, dalvik-exchange, apksigner, zipalign, Android 23 platform jar).

## Credits
three.js (MIT), Fredoka font (SIL OFL). Announcer voice generated with Piper using the public domain "norman" voice. Other sounds are made by `sounds.py`.
