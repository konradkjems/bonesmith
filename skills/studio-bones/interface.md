# An interface of its own on Bones

The code blocks are **(tried)** on a cable car game: title, play, win, loss, settings and pause drawn; a round played from the title by keys; both end buttons pressed. Not tried: mouse, gamepad, phone, narrow screens. Lists of names come from the engine's source; of them `Enamel`, `Paper`, `Drop`, `Foot`, `turn`, `fit` and the faces of the first group were drawn.
What to design is in `studio-interface`; this is how.

## Colours for the engine's pages and buttons

`KitDesc { theme: MINE, .. }` takes a ready name or your own lines. Settings, pause and all buttons then wear them:

```blood
pub const MINE: str = """
theme MyName
surface #f6ecd4
raised #fff8e8
well #d9caa4
border #b5261c
text #23262b
dim #5f5648
accent #b5261c
accent2 #8f1a12
on_accent #f6ecd4
radius 7
border_width 3
stuff Enamel
letters brass
labels true
motion Drop
place Foot
sound soft metal click
"""
```

`stuff`: Plain Paper Wood Enamel Neon Chalk Toy Comic Sky Points. `motion`: Rise Drop Pop Slide Flicker Step Drift. `place` (title and end): Left Middle Foot.

## Own title, the engine's buttons

After `Kit.open`: `k.desc.title = ""` and `k.desc.tagline = ""`. The engine then draws only Play and Settings (`place Foot`: a row at the lower left), with keys and gamepad working, and you draw the
rest in `frame` while `g.k.menu == .Title`. It still lists the bound keys in the lower right corner: `k.unbind("left")` for those that do nothing.

## Own end page

Still call `k.over(..)` or `k.ended(..)`: tools read them. Then, in `frame`:

```blood
if g.k.aside != (g.k.menu == .Over) { g.k.lay_aside(g.k.menu == .Over) }   // hides the engine's closing page
if g.k.menu == .Over { g.ticket() }
```

and in the page, buttons of the engine at a place of yours (`z` is the picture's height / 720):

```blood
let f = z / u.scale                                          // from your units to those of the buttons
u.open("end", ui.Area { anchor: .TopLeft, dx: 86.0 * f, dy: 482.0 * f, dir: .Row, gap: 14.0 })
let again = u.button_as("Next ride", ui.Button { tone: .Accent, main: true }) || u.main
let home = u.button_as("Station", ui.Button {})
u.close()
g.k.ui = u
if again { g.k.start() } else if home { g.k.go(.Title) }
```

By keys the second button is Right, Right, Enter: the first press only shows where one stands.

## Drawing

```blood
let u = g.k.ui                                               // and g.k.ui = u at the end
u.canvas.push(0.0, 0.0, z, 1.0)                              // from here all in units of a picture 720 high; x, y, scale, alpha
let deco = u.canvas.face("brass")                            // the function needs { rhi.Host }
u.canvas.free("LAST CAR", 36.0, 137.0, ui.Free { fit: 478.0, style: ui.TextStyle { size: 88.0, font: deco, color: ui.rgb(0xb5261c) } })
u.canvas.pop()
```

- **Faces**: `brass` Art Deco, `carved` blackletter, `stencil`, `racing` slanted, `block` and `future` square, `paper` cut out, `typewriter`, `tube` thin and round; also `comic bubble starry timber chalk toy pixel5 pixel8
  terminal seven fourteen`, or `assets/fonts/NAME.ttf` of your own (licence!). `ui.SANS`, `ui.BOLD`, `ui.HEAVY` for sentences and numbers. Figures of `timber` and `starry` are uneven and jump. The word goes in quotes, or the build does not pack the file.
- **Free text** (`y` is its middle): `turn`, `bend`, `fit` a width, `rim`, `fill2`, `gloss`, `dance: .Hop .Wave .Swing .Shake .Arrive` with `time`. Text along a line: `Canvas.along`.
- **Shapes**: `rect` (`fill2`, `radii`, `border`, `turn`, `gloss`, `stuff`), `circle`, `line`, `path`, `polygon`, `shadow`, `image`. `arc(x, y, radius, width, start, sweep, a, b, round)`: radius is the middle of the band, so radius 20 and
  width 40 fill a clock's sector.
- **A key cap**: measure with `u.canvas.measure(t, style, 0.0).0`, a dark rounded box, the same in white a tenth higher, the letter on it. Longer names make it wider.
- **An entrance**: keep `shown`, seconds since `g.k.menu` last changed; `let t = (shown * 1.5).min(1.0)`, then move by `far * (1-t)^3`; none when `u.access.reduced_motion`.
- A helper gets the canvas as `fn plate(mut c: ui.Canvas, ..)`, called `plate(mut u.canvas, ..)`. A list of words is returned as `Vec<str>`, not `[str]`.
- Marks in the world: `g.k.marker_at`, `prompt_at`, `bar_over`, `number_at`, `says_at`; `bones guide interface`. Not tried here.

Pictures of every state at once: a `START` value of your own that begins a round in the middle, then four runs side by side with `BONES_SHOT`. `KIT_MENU=settings` and `KIT_MENU=pause` show the engine's pages.
