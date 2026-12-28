# Little Stars Learning

A learning game for young children on Android TV, phones and tablets (Android 5.0+).

ABC letters, numbers 1-10, colours, shapes, animals and balloon pop, with spoken words using the device's text-to-speech.


## Screenshots

![home](screenshots/home.png)

![abc](screenshots/abc.png)

![numbers](screenshots/numbers.png)

![number-quiz](screenshots/number-quiz.png)

![colours](screenshots/colours.png)

![shape-quiz](screenshots/shape-quiz.png)

![animals](screenshots/animals.png)

![balloon-pop](screenshots/balloon-pop.png)

## Install

Download `LittleStars.apk`, open it on the device and allow installation from unknown apps if asked.

## Controls

- TV remote: arrows move, OK selects, Up switches between Learn and Play, Back returns home.
- Phone or tablet: tap; use Back to return home.

## Build from source

The game is in `assets/` (HTML and JavaScript), wrapped by `src/com/kids/littlestars/MainActivity.java`.

On Ubuntu 24.04:

```sh
sudo apt-get install default-jdk aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
bash build.sh
```

The APK is written to `out/LittleStars.apk`. If there is no `release.keystore`, the script creates one. An APK signed with a new key cannot update an installed copy signed with another key, so uninstall the old app first.

## Credits

- Pictures: [Twemoji](https://github.com/jdecked/twemoji) graphics, CC BY 4.0
- Font: Fredoka, SIL Open Font License 1.1

## Exit

Press the red Exit button on the menu and confirm. With the TV remote, press Down on the menu to reach it, or press Back on the menu.
