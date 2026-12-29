# WHITE INC AFRICA

Open-world African city game for PC. Drive, work taxi/delivery jobs, race checkpoints,
explore the capital city of any of the **54 African countries**.

**Owner: Tylor White** • © Tylor White

## Play (Windows PC)
Unzip `White-INC-Africa-PC.zip`, open the `White INC Africa` folder and double-click
**White INC Africa.exe**. No install needed. Windows may warn about an unsigned app:
**More info → Run anyway**.

You can also play in a browser: open `index.html` (keep the `js/` and `assets/` folders beside it).

## Controls
- **W A S D** move / drive, **Shift** run, **Space** jump / handbrake
- **F** enter / exit car, **H** horn, **M** mission, **R** respawn, **Esc/P** pause
- **Mouse drag** camera, **wheel** zoom, **N** next song
- **1–6** spawn a modern car: Sedan, SUV, Sports, Pickup, Taxi Van, Police

Pick any of the 54 countries on the menu — the city re-themes with its capital, flag,
currency, landmark sign, number plates and driving side (left/right). Speeding, crashing
and taking cars earns wanted stars; police chase and fine you if they catch you stopped.
Progress (money, country, car) saves automatically.

## Adding soundtracks
1. Put song files (`.mp3`, `.ogg`, `.wav`) in `assets/music/`.
2. List them in `js/playlist.js`:
   ```js
   window.SOUNDTRACK = [
     { title: 'My Song', file: 'assets/music/my-song.mp3' },
   ];
   ```
3. In game use the bottom music bar or press **N** for next track.

No music is bundled yet — the soundtrack is added by the owner.
Engine, horn, crash and UI sounds are synthesised in-game.

## Honest scope
This is a polished browser-tech 3D open-world prototype (Three.js + Electron), not a
AAA engine game: one themed capital-city map per country rather than a full country map,
stylised low-poly cars/buildings, simple traffic/pedestrian AI, no weapons/gore.
