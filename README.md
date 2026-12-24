<p align="center"><img src="assets/og.jpg" alt="Deskbar: good company, day and night" width="100%"></p>

<h1 align="center">Deskbar's website</h1>

<p align="center">
  The page about <a href="https://github.com/sakshamgurbhele/ESP32-Deskbar">Deskbar</a>, a small screen for your desk that looks after itself.
</p>

<p align="center">
  <a href="#look-at-it">Look at it</a> &nbsp;·&nbsp;
  <a href="assets/film/deskbar-1080.mp4">The film</a> &nbsp;·&nbsp;
  <a href="#put-it-online">Put it online</a> &nbsp;·&nbsp;
  <a href="https://github.com/sakshamgurbhele/ESP32-Deskbar">The bar itself</a>
</p>

<table>
<tr>
<td width="50%"><img src="assets/shots/home.webp" alt="Home"></td>
<td width="50%"><img src="assets/shots/working.webp" alt="Claude at work"></td>
</tr>
<tr>
<td><img src="assets/shots/goal.webp" alt="A goal"></td>
<td><img src="assets/shots/music.webp" alt="Music"></td>
</tr>
</table>

One page about the bar, with the bar in it. Every screen you see is drawn live by the bar's own
program: the same C code that runs on the real thing, built for the browser. Swipe it, touch the
cat, tilt it, play it a tune.

It is short on purpose, about five screens from top to bottom. The first one already shows
everything by itself: the bar stands there with your own date and time on it, and a finger swipes
through its pages, with a sentence about each. Below it come the film, a closer look in six tabs
(pets, Claude, music, rules, control centre, inside), all the screens, and how to build one.

There is nothing to install and nothing to build. It is plain HTML, CSS and JavaScript, without
libraries, cookies or requests to other sites. On Vercel, the main page counts visits with Vercel Web
Analytics, which uses no cookies; anywhere else that one line does nothing.

## Look at it

Open `index.html`. That works straight from the disk. To see it the way visitors will:

```bash
node tools/serve.mjs 8791
```

and open http://localhost:8791.

## Put it online

The folder is the website: upload it as it is to any host for static files. Before that, tell it its
address once, so that links in chats show the picture and search engines find the right page:

```bash
node tools/address.mjs https://deskbar.example/
```

`node tools/address.mjs` without an address takes it out again. `_headers` holds caching and safety
rules in the form Cloudflare Pages and Netlify understand; other hosts ignore the file.
`README.md` and `tools/` needn't be uploaded.

## What is where

| | |
| --- | --- |
| `index.html`, `404.html` | the page, and the one for wrong addresses |
| `assets/css/site.css` | how it looks |
| `assets/js/site.js` | everything that moves, section by section |
| `assets/js/first.js` | picks the light of the visitor's own hour before anything is drawn |
| `assets/js/stage.js` | the bar in 3D with its landscape, desk and insides (WebGL2, shaders only) |
| `assets/js/twin.js`, `assets/sim.wasm`, `assets/sim3.wasm` | the bar's own program; the second draws three times as fine for large sharp windows |
| `assets/js/local.js` | the same files as a script, used only when the page is opened from the disk |
| `demo/` | the control centre with a pretend bar |
| `assets/film/` | the film in two sizes and two formats, and its poster |
| `assets/audio/` | the four tunes for the music part |
| `assets/shots/`, `assets/control/` | pictures of the bar's screens (listed in `assets/js/shots.js`) and of the control centre |

Everything shown is made up: the meetings, songs, flights, clubs and names.

Without 3D the bar is drawn flat and does the same things. Without JavaScript the page shows
pictures instead. For people who asked their computer for less motion, nothing flies about.

## After a change to the bar

This needs the [bar's own project](https://github.com/sakshamgurbhele/ESP32-Deskbar) in a folder called
`deskbar` next to a folder called `website` with this one. In `deskbar/firmware`:

```bash
sh web/wasm.sh && sh web/wasm.sh 3
```

```bash
node web/build.mjs ../../website
```

The first builds the program for the browser (the Mac's own clang can do that; it also needs a linker
for WebAssembly, either `wasm-ld` or the one in any Rust toolchain), the second copies it here together
with the letters, the icon and the demo. Then the pictures:

```bash
SHARP=/path/to/package.json node tools/shots.mjs
```

```bash
PLAYWRIGHT=/path/to/package.json SHARP=/path/to/package.json node tools/control.mjs
```

`PLAYWRIGHT` and `SHARP` point to the `package.json` of any project that has `playwright-core` (with
a Chromium) or `sharp` installed. Only these tools need them, the website doesn't.

## The film

Fifteen seconds, 32 beats at 128 a minute, 60 pictures a second. It is a program too: every picture
is drawn by `tools/film/` with the same 3D code and the bar's own screens, 24 times per frame for the
motion blur, and the soundtrack is calculated from scratch by `tools/film/sound.mjs`. No footage, no
samples.

```bash
cd tools/film && swiftc -O encode.swift -o encode
```

```bash
PLAYWRIGHT=/path/to/package.json ENCODER=./encode node render.mjs look out 0 8 16 24 30
```

```bash
PLAYWRIGHT=/path/to/package.json ENCODER=./encode SUB=24 node render.mjs film master.mov
```

```bash
node sound.mjs sound.wav
```

```bash
./encode final master.mov sound.wav ../../assets/film/deskbar-1080.mp4 1920 1080 6500 192
```

`look` makes single pictures at the given beats, `film` all 900 of them (about four minutes on an M1).
The page uses four files:

| File | Made with |
| --- | --- |
| `deskbar-1080-hevc.mp4` | `1920 1080 4200 192 hevc` |
| `deskbar-1080.mp4` | `1920 1080 6500 192` |
| `deskbar-720-hevc.mp4` | `1280 720 2100 160 hevc` |
| `deskbar-720.mp4` | `1280 720 3000 160` |

`tools/stills.mjs master.mov` then makes the poster and the picture for links, and
`tools/tunes.mjs` the four tunes. The encoder uses the Mac's own video chip, so
that part needs a Mac.

## Licence

MIT, like the rest of the project, see [LICENSE](LICENSE). The letters are Montserrat, under the SIL Open Font License
(`assets/OFL.txt`).
