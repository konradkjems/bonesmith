// node pump.mjs   -> out/pump.glb: a petrol water pump in its carrying frame, 0.606 x 0.50 x 0.42 m, front +X
import { Prop, box, rod, pipe, lathe, tube, plate, rect, disc, gear, bolt, vent, face, ring, mirror, place, wheel, roundPath } from '../propkit.mjs'
const RED = '#a8231c', DARK = '#26282b'
const p = new Prop('pump', { size: [.608, .50, .415], tris: 20000 }).setLook({ wear: .6, dirt: .6, mud: .07, rust: .6 })
p.node('starter', { at: [-.06, .245, .15], axis: 'z' }); p.node('cap', { at: [-.07, .44, 0], axis: 'y' }); p.node('lever', { at: [.05, .3, .16], axis: 'z', turn: [-35, 35] })

// frame: two bent loops and cross bars
const loop = z => tube([[-.29, .014, z], [-.29, .486, z], [.29, .486, z], [.29, .014, z]], .014, { bend: .07, closed: true, seg: 12, end: 0 })
p.add('body', 'paint', [loop(.19), loop(-.19), ...[[-.29, .25], [.29, .25], [.15, .487], [-.15, .487], [-.16, .013], [.16, .013]].map(([x, y]) => rod([x, y, -.19], [x, y, .19], .011))], { color: DARK, name: 'frame' })
p.add('body', 'rubber', [-1, 1].flatMap(s => [-.2, .2].map(x => box([.07, .02, .035], [x, .012, s * .19], { bevel: .004 }))), { name: 'feet' })
p.add('body', 'paint', box([.42, .008, .364], [0, .022, 0], { bevel: .002 }), { color: DARK, name: 'tray' })
// engine block with cooling fins, crankcase, tank
p.add('body', 'cast', box([.2, .16, .2], [-.08, .104, 0], { bevel: .012, steps: 3 }), { name: 'case' })
p.add('body', 'cast', Array.from({ length: 7 }, (_, i) => box([.15, .005, .17], [-.08, .195 + i * .014, -.02], { bevel: .001 })), { name: 'fins' })
p.add('body', 'cast', box([.11, .115, .12], [-.08, .235, -.02], { bevel: .004 }), { name: 'cylinder' })
p.add('body', 'paint', place(plate(rect(.3, .22, .05, 5), .11, { bevel: .018, steps: 4 }), { rot: [90, 0, 0], at: [-.07, .375, 0] }), { color: RED, name: 'tank' })
p.add('cap', 'plastic', [lathe([[.03, .429], [.033, .436], [.033, .452], [.028, .456]], { at: [-.07, 0, 0], seg: 24 }), ...ring(10, box([.004, .016, .004], [-.07 + .033, .444, 0], { bevel: .001 }), { at: [-.07, 0, 0] })], { name: 'cap' })
// recoil starter
p.add('body', 'paint', lathe([[.085, .09], [.085, .135], [.075, .146], [.045, .149], [.045, .135], [0, .135]], { axis: 'z', at: [-.06, .245, 0], seg: 32 }), { color: DARK, name: 'cowl' })
p.add('body', 'cast', rod([-.06, .245, .0], [-.06, .245, .1], .03), { name: 'shaft' })
p.add('starter', 'steel', [lathe([[.038, .134], [.038, .146], [.03, .15]], { axis: 'z', at: [-.06, .245, 0], seg: 20 }), ...ring(5, box([.006, .02, .003], [-.06, .245 + .024, .151], { bevel: .001 }), { axis: 'z', at: [-.06, .245, 0] })], { name: 'cup' })
// pump volute, inlet and outlet with threaded collars
p.add('body', 'paint', lathe([[.06, .07], [.1, .075], [.112, .09], [.112, .14], [.1, .155], [.05, .165], [.045, .2]], { axis: 'x', at: [0, .145, 0], seg: 36 }), { color: RED, name: 'volute' })
p.add('body', 'cast', [pipe([.18, .145, 0], [.285, .145, 0], .04, .009), pipe([.11, .24, 0], [.11, .335, 0], .036, .008)], { name: 'ports' })
p.add('body', 'steel', [.245, .257, .269].map(x => pipe([x, .145, 0], [x + .006, .145, 0], .0435, .008)).concat([.3, .312, .324].map(y => pipe([.11, y, 0], [.11, y + .006, 0], .0395, .007))), { name: 'threads' })
p.add('body', 'steel', ring(8, bolt([.16, .145 + .088, 0], 'x', .007), { axis: 'x', at: [0, .145, 0] }), { name: 'bolts' })
// silencer, air filter, hose, throttle
p.add('body', 'steel', [box([.12, .09, .055], [-.08, .24, -.13], { bevel: .014, steps: 3 }), ...vent(5, .08, .05, [-.08, .24, -.1575], '-z')], { name: 'silencer' })
p.add('body', 'plastic', box([.1, .1, .1], [-.2, .25, -.03], { bevel: .012, steps: 3 }), { name: 'filter' })
p.add('body', 'rubber', tube([[-.15, .325, .07], [-.15, .28, .1], [-.13, .2, .11], [-.1, .17, .098]], .006), { name: 'hose' })
p.add('body', 'steel', rod([.05, .3, .1], [.05, .3, .156], .006), { name: 'pivot' }); p.add('body', 'cast', box([.03, .06, .02], [.05, .28, .1]), { name: 'bracket' }); p.add('body', 'cast', box([.09, .02, .02], [0, .265, .098]), { name: 'arm' })
p.add('lever', 'zinc', box([.014, .075, .005], [.05, .33, .1575], { bevel: .001 }), { name: 'lever' }); p.add('lever', 'plastic', rod([.05, .362, .1555], [.05, .362, .175], .012), { color: '#c22a1e', name: 'knob' })
// markings
p.text('AQUA 60', [-.07, .375, .11], 'z', .042, { finish: 'paint', color: '#f1ede2' }).stripe([-.07, .346, .11], 'z', .24, .006, { finish: 'paint' }).label(['WP 60', '1000 L/MIN'], [-.08, .1, .1], 'z', .085, .045, { finish: 'cast' })
p.warning([-.16, .37, -.11], '-z', .05, { finish: 'paint' })
p.wornAt([.05, .487, .19], .12).wornAt([-.29, .06, .19], .1)
await p.build(process.env.OUT || 'out')
