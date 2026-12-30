# Models of Night Shift: the contract between art and code

All: metres, source Z up, front toward +X, origin on the floor under the middle of the footprint unless said otherwise.
Exported `.glb` is Y up, saved in `../assets/`. Sources stay in this folder, first line = the build command.
Everything is drawn for this game: no real product or company names, no logos, no imported meshes or textures.
Look: worn but cared-for industrial, night, seen by a low chase camera from 3 to 25 m, on a mirror-polished floor (undersides show!).
Names below are node names in the `.glb`; code finds parts by them. Each part that moves has its node origin at its hinge.

## forklift.glb (sculta)
Electric counterbalance truck, 1.15 wide, body 2.0 long, roof (overhead guard) 2.1 high, mast 2.15 high at the front. Origin on the floor
midway between the axles. The camera sits behind and above it: the rear (counterweight, tail lamps) and roof are what the player sees all night.
- `body`: chassis, counterweight, seat, wheel, dash, overhead guard, lamp housings, mast rails (fixed outer rails).
- `inner`: the inner mast that slides up. Origin floor level at the mast (x of the mast face).
- `carriage`: backrest plus two forks, 1.1 long, drawn with the forks' upper face at z=0.10. Origin at the mast face, z=0. It moves up to 1.6.
- `wheel_fl` `wheel_fr` (big, front, drive) `wheel_rl` `wheel_rr` (smaller, rear, STEER). Origin in the wheel's centre, axle along Y.
- `steering`: steering wheel, origin in its hub, tilted.
- `lamps`: only the glowing glass of the two head lamps on the guard; `tail`: only the red tail lamp glass; `beacon`: amber dome on the roof.
Materials: Paint (safety yellow-orange), Dark, Rubber, Metal, Seat, Glow (separate for the lamp parts).

## driver.glb (sculta or Blender)
A simple stylised adult night worker sitting in the seat of the forklift, hands on the wheel: hi-vis vest, cap or helmet, ear muffs. Same origin
as `forklift.glb`, so that it drops straight in. Parts: `torso` (with arms, legs), `head` (origin at the neck; it turns).

## robot.glb (sculta)
A floor-polishing robot, friendly: 0.9 long, 0.8 wide, 1.0 high. `body`, `brush` (disc 0.7 across under it, origin in its centre, turns about up),
`eyes` (two round lamps in front, glowing part alone), `beacon` (blue dome). Sees where it goes: front +X.

## freighter.glb (Blender script)
A small fictional twin-turboprop freighter, high wing, upswept tail with a loading ramp. Length 17.5, span 19.5, fin top 6.8, hull about 3.3 across.
Stands level on its wheels. **Origin: on the floor, on the centre line, at the FOOT of the lowered ramp. Nose toward +X**, so the plane lies at
x = 0 .. 17.5 and the ramp climbs from (0,0) to the hold floor (z=1.0) at x = 3.6. The tail (fin, tailplane) reaches back over the ramp and stays over z=3.4
there, so that a 2.2 high forklift drives under it. The hold is HOLLOW and seen from behind: inner width 2.8, floor z=1.0, height over the floor at least 2.1,
length 8 (x = 3.6 .. 11.6), rollers in the floor, ribs, lit lamp strips in the ceiling (material `Glow`), closed wall at its front end.
- `body`; `ramp`: hinge at x=3.6, z=1.0, drawn LOWERED; code turns it up to close (about 62 degrees at most, say the exact angle);
- `hatch`: the upper door under the tail, hinged at its front edge, drawn CLOSED or OPEN (say which, and the angle); closed ramp and hatch leave no hole;
- `prop_left`, `prop_right`: origin in the hub, turn about X; 4 or 6 blades. `beacon`: red lamp top; `glass`: cockpit windows (nice, slightly lit from inside).
- empties `slot.1` .. `slot.6` on the hold floor, two abreast (y = +-0.66), spaced 1.4 along x, slot.1/2 deepest.
Materials: `Skin` (light grey-white), `Accent` (a broad band on hull and fin; code recolours it per bay), `Bare`, `Dark`, `Rubber`, `Glass`, `Glow`, `Hold` (inside).

## Hall and cargo (sculta)
The hall inside: x -36 .. 36, y (depth) -24 .. 24, eaves 10 m. One file each:
- `pallet.glb`: wooden EUR-like pallet 1.2 x 1.2 x 0.144, real gaps for the forks along X.
- Loads, footprint at most 1.1 x 1.1, bottom at z=0 (code puts them on the pallet), 0.9 to 1.25 high, each readable at 15 m by its outline alone:
  `load_boxes.glb` (stacked cartons, wrapped with straps), `load_drums.glb` (4 steel drums, strap), `load_glass.glb` (FRAGILE: tall open wooden
  frame round a big glass sculpture/vase in padding), `load_cool.glb` (chilled box: white insulated container with a small cold blue lamp, part `glow`),
  `load_mail.glb` (net over sacks and parcels). Each has a part `tag`: a thin upright 0.45 x 0.45 card on the two X sides, material `Tag` (code recolours it).
- `truss.glb`: one roof truss, spans 48 m along Y, 1.6 deep, underside at z=10, light, few triangles (used 9 times).
- `column.glb`: steel H column 10 m high, 0.4 across, yellow/black guard to 1.2 m. `lamp.glb`: hanging high-bay lamp, origin at the top of its rod,
  hangs 1.5 m down, part `glow` = the lit disc.
- `rack.glb`: pallet rack 5.4 long (X), 1.1 deep (Y), 4.5 high, 3 levels, filled with varied cartons and crates (a background thing: under 6000 triangles).
- `cone.glb` (0.7 high), `bench.glb` (workbench with vice and tool board, 2.4 long), `extinguisher.glb`, `bollard.glb` (1.0 high, yellow/black),
  `door_frame.glb`: frame round one bay's opening, 21 wide (Y) and 8.5 high, 0.8 deep (X), with a rolled-up door and its box on top.
- `gate.glb`: inbound cargo gate, 2.2 wide (Y) 2.6 high, 0.5 deep, strip curtain in it, part `lamp` (signal lamp on top, glowing part alone). Front +X.
- `dockmat.glb` none: floor markings are code.
