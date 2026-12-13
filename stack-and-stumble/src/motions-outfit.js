/* motions-outfit.js - each unlockable climber moves like himself (prefix o_<outfit>_).
 * Same channel/keyframe format as motions.js (origin = feet on the ground, y down, facing +x).
 */
(function () {
  'use strict';
  var def = window.StickMotions && window.StickMotions.define;
  if (!def) return;
  var STAND = { x: 0, y: -16.8, lean: 3, nod: 0, las: 6, lae: 12, ras: -6, rae: 16, lfx: -3, lfy: 0, rfx: 3, rfy: 0 };
  function k(t, o) { var r = {}; for (var n in STAND) r[n] = STAND[n]; for (n in o) r[n] = o[n]; return [t, r]; }

  /* ---- Party Animal: can't stand still ---- */
  def('o_party_shimmy', { dur: 0.8, loop: true, face: 'happy', keys: [
    k(0.0, { x: -1.5, y: -16, lean: -6, nod: -8, las: 60, lae: 90, ras: 120, rae: 40, lfx: -4, rfx: 2 }),
    k(0.2, { x: 0, y: -16.8, lean: 0, nod: 6, las: 90, lae: 60, ras: 90, rae: 60 }),
    k(0.4, { x: 1.5, y: -16, lean: 6, nod: -8, las: 120, lae: 40, ras: 60, rae: 90, lfx: -2, rfx: 4 }),
    k(0.6, { x: 0, y: -16.8, lean: 0, nod: 6, las: 90, lae: 60, ras: 90, rae: 60 })
  ]});
  // disco: point up, point down, hip swing.
  def('o_party_disco', { dur: 1.0, loop: true, face: 'happy', keys: [
    k(0.0, { x: -1.5, lean: -6, nod: -16, las: 20, lae: 70, ras: 165, rae: 4, lfx: -5, rfx: 3 }),
    k(0.25, { x: 0, y: -16, lean: 0, nod: 0, las: 20, lae: 70, ras: 120, rae: 20 }),
    k(0.5, { x: 1.5, lean: 8, nod: 14, las: 20, lae: 70, ras: 50, rae: 4, lfx: -3, rfx: 5 }),
    k(0.75, { x: 0, y: -16, lean: 0, nod: 0, las: 20, lae: 70, ras: 120, rae: 20 })
  ]});

  /* ---- Hard Hat: on the job ---- */
  // helmetTap: knocks twice on his hard hat, then thumbs up.
  def('o_hardhat_tap', { dur: 1.6, mode: { ra: 'ik' }, keys: [
    k(0.0, { rhx: 3, rhy: -17 }),
    k(0.3, { nod: 6, rhx: 3, rhy: -50 }),
    k(0.42, { nod: 10, rhx: 3, rhy: -48 }),
    k(0.54, { nod: 6, rhx: 3, rhy: -50 }),
    k(0.66, { nod: 10, rhx: 3, rhy: -48 }),
    k(1.1, { nod: -4, rhx: 10, rhy: -32, face: 'happy' }),
    k(1.6, { rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // survey: hand shading his eyes, sizing up the stack like a building site.
  def('o_hardhat_survey', { dur: 2.0, loop: true, mode: { ra: 'ik', la: 'ik' }, bend: { la: 1 }, keys: [
    k(0.0, { lean: -4, nod: -14, rhx: 6, rhy: -44, lhx: -5.5, lhy: -18 }),
    k(1.0, { lean: -2, nod: -22, rhx: 6.5, rhy: -44.5, lhx: -5.5, lhy: -18 })
  ]});
  def('o_hardhat_thumbs', { dur: 0.8, loop: true, face: 'happy', keys: [
    k(0.0, { y: -16.8, las: 60, lae: 100, ras: 70, rae: 100, lfx: -4, rfx: 4 }),
    k(0.4, { y: -17.6, lean: -4, las: 75, lae: 95, ras: 85, rae: 95 })
  ]});

  /* ---- Ninja: still, then sudden ---- */
  def('o_ninja_stance', { dur: 2.4, loop: true, keys: [
    k(0.0, { x: -1, y: -12.5, lean: 10, nod: -4, las: 100, lae: 60, ras: 70, rae: 110, lfx: -9, rfx: 7 }),
    k(1.2, { x: -1, y: -12.9, lean: 9, nod: -6, las: 102, lae: 62, ras: 72, rae: 112 })
  ]});
  // bow: palm to fist, a slow bow.
  def('o_ninja_bow', { dur: 1.6, loop: true, mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { lhx: 6, lhy: -28, rhx: 7, rhy: -29, lfx: -2, rfx: 2 }),
    k(0.6, { lean: 40, nod: 14, lhx: 12, lhy: -22, rhx: 13, rhy: -23 }),
    k(1.1, { lean: 40, nod: 16, lhx: 12, lhy: -22, rhx: 13, rhy: -23 })
  ]});
  // tuck: a tight somersault tuck in the air (the engine spins it).
  def('o_ninja_tuck', { dur: 0.4, loop: true, mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { x: -4, y: -12, lean: 50, nod: 30, las: 120, lae: 90, ras: 110, rae: 100, lls: 120, llk: 140, rls: 125, rlk: 140 }],
    [0.2, { x: -4, y: -12.5, lean: 52, nod: 32, las: 125, lae: 95, ras: 115, rae: 100, lls: 118, llk: 138, rls: 128, rlk: 142 }]
  ]});

  /* ---- Diver: always half underwater ---- */
  def('o_diver_stroke', { dur: 1.4, loop: true, keys: [
    k(0.0, { lean: 10, nod: -6, las: 170, lae: 10, ras: 20, rae: 20 }),
    k(0.35, { lean: 14, nod: -2, las: 100, lae: 20, ras: -40, rae: 10 }),
    k(0.7, { lean: 10, nod: -6, las: 20, lae: 20, ras: 170, rae: 10 }),
    k(1.05, { lean: 14, nod: -2, las: -40, lae: 10, ras: 100, rae: 20 })
  ]});
  // dive: arms together over his head, rising onto his toes, ready to dive.
  def('o_diver_dive', { dur: 1.2, loop: true, face: 'happy', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { y: -17.6, lean: -2, nod: -10, lhx: 3, lhy: -58, rhx: 4, rhy: -58 }),
    k(0.6, { y: -15.5, lean: 18, nod: 6, lhx: 12, lhy: -52, rhx: 13, rhy: -52 })
  ]});
  // tread: treading water with his chin up (used in water).
  def('o_diver_tread', { dur: 1.0, loop: true, face: 'strain', mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { y: -17, lean: 0, nod: -20, las: 70, lae: 20, ras: 110, rae: 20, lls: 20, llk: 60, rls: -10, rlk: 30 }],
    [0.5, { y: -17.4, lean: 0, nod: -22, las: 110, lae: 20, ras: 70, rae: 20, lls: -10, llk: 30, rls: 20, rlk: 60 }]
  ]});

  /* ---- Firefighter: hose in hand ---- */
  def('o_fire_hose', { dur: 0.6, loop: true, face: 'grit', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { x: -1, y: -15.5, lean: 14, lhx: 6, lhy: -24, rhx: 13, rhy: -27, lfx: -8, rfx: 5 }),
    k(0.15, { x: -1.4, lhx: 5.5, lhy: -25, rhx: 12.5, rhy: -28 }),
    k(0.3, { x: -1, lhx: 6, lhy: -24, rhx: 13, rhy: -27 }),
    k(0.45, { x: -1.4, lhx: 5.5, lhy: -23, rhx: 12.5, rhy: -26 })
  ]});
  def('o_fire_salute', { dur: 1.2, loop: true, mode: { ra: 'ik' }, keys: [
    k(0.0, { y: -17.2, lean: -2, nod: -6, las: 2, lae: 6, rhx: 6, rhy: -44, lfx: -1.5, rfx: 1.5 }),
    k(0.6, { y: -17.2, lean: -2, nod: -8, las: 2, lae: 6, rhx: 6, rhy: -44.5 })
  ]});

  /* ---- King: nose in the air ---- */
  // royalWave: a slow cupped-hand wave from the wrist, chin up.
  def('o_crown_wave', { dur: 1.2, loop: true, face: 'happy', keys: [
    k(0.0, { lean: -4, nod: -12, las: -20, lae: 40, ras: 120, rae: 80 }),
    k(0.3, { lean: -4, nod: -12, ras: 125, rae: 95 }),
    k(0.6, { lean: -4, nod: -12, ras: 120, rae: 80 }),
    k(0.9, { lean: -4, nod: -12, ras: 125, rae: 95 })
  ]});
  // triumph: one fist raised high, nose up, the other hand on his hip.
  def('o_crown_triumph', { dur: 1.0, loop: true, face: 'happy', mode: { la: 'ik' }, bend: { la: 1 }, keys: [
    k(0.0, { y: -17.2, lean: -8, nod: -22, lhx: -5.5, lhy: -18, ras: 172, rae: 4 }),
    k(0.5, { y: -17.8, lean: -10, nod: -24, lhx: -5.5, lhy: -18, ras: 176, rae: 2 })
  ]});

  /* ---- Astronaut: low gravity, always ---- */
  def('o_astro_float', { dur: 3.0, loop: true, keys: [
    k(0.0, { y: -17.2, lean: 0, nod: -4, las: 50, lae: 30, ras: 40, rae: 30 }),
    k(1.5, { y: -18.4, lean: 2, nod: 2, las: 65, lae: 25, ras: 55, rae: 25, lfy: -1, rfy: -0.5 })
  ]});
  // flag: plants a flag pole with both hands, then salutes it.
  def('o_astro_flag', { dur: 1.6, loop: true, face: 'happy', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { lean: 12, lhx: 9, lhy: -30, rhx: 10, rhy: -22 }),
    k(0.3, { y: -15.8, lean: 18, lhx: 9, lhy: -24, rhx: 10, rhy: -16 }),
    k(0.8, { lean: -2, nod: -8, lhx: -5.5, lhy: -18, rhx: 6, rhy: -44 }),
    k(1.3, { lean: -2, nod: -8, lhx: -5.5, lhy: -18, rhx: 6, rhy: -44.5 })
  ]});
  // spacewalk: drifting through the air, limbs slow and wide.
  def('o_astro_spacewalk', { dur: 2.0, loop: true, face: 'happy', mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { y: -17, lean: -4, nod: -6, las: 110, lae: 20, ras: 80, rae: 30, lls: 20, llk: 30, rls: -20, rlk: 20 }],
    [1.0, { y: -17.4, lean: 4, nod: 4, las: 80, lae: 30, ras: 115, rae: 20, lls: -15, llk: 20, rls: 25, rlk: 35 }]
  ]});

  /* ================= each outfit's own reaction to a piece landing near him, and its own way of shaking off a hit ================= */

  // Party: dodges the landing with a spin-and-point dance move.
  def('o_party_dodge', { dur: 1.0, face: 'happy', keys: [
    k(0.0, { x: -3, lean: -14, nod: -10, las: 40, lae: 80, ras: 160, rae: 6, lfx: -6, rfx: 0 }),
    k(0.25, { x: -2, y: -15.6, lean: 8, nod: 10, las: 90, lae: 60, ras: 40, rae: 100 }),
    k(0.5, { x: -1, lean: -8, nod: -14, las: 20, lae: 70, ras: 165, rae: 4, lfx: -5, rfx: 3 }),
    k(0.75, { x: 0, y: -16, lean: 6, las: 120, lae: 40, ras: 60, rae: 90 }),
    k(1.0, {})
  ]});
  // Party: shrugs a hit off with a little shoulder shimmy.
  def('o_party_after', { dur: 1.2, face: 'happy', keys: [
    k(0.0, { y: -17.6, las: 30, lae: 80, ras: 30, rae: 80, nod: -6 }),
    k(0.2, { y: -16.4, las: 10, lae: 40, ras: 10, rae: 40, lean: -4 }),
    k(0.4, { y: -17.6, las: 30, lae: 80, ras: 30, rae: 80, lean: 4 }),
    k(0.6, { y: -16.4, las: 10, lae: 40, ras: 10, rae: 40, lean: -4 }),
    k(0.85, { las: 100, lae: 30, ras: 100, rae: 30, nod: -10 }),
    k(1.2, {})
  ]});
  // Hard Hat: crouches by the new block and knocks on it, checking it's sound.
  def('o_hardhat_land', { dur: 1.4, keys: [
    k(0.0, { y: -12, lean: 30, nod: 14, ras: 70, rae: 40, las: 10, lae: 30, lfx: -5, rfx: 5 }),
    k(0.25, { y: -12, lean: 32, nod: 16, ras: 80, rae: 60 }),
    k(0.4, { y: -12, lean: 32, nod: 16, ras: 70, rae: 30 }),
    k(0.55, { y: -12, lean: 32, nod: 16, ras: 80, rae: 60 }),
    k(0.7, { y: -12, lean: 32, nod: 16, ras: 70, rae: 30 }),
    k(1.0, { lean: 0, nod: -4, ras: 70, rae: 100, las: 0, face: 'happy' }),
    k(1.4, { face: 'normal' })
  ]});
  // Hard Hat: taps his helmet, checks for a dent, carries on.
  def('o_hardhat_after', { dur: 1.3, mode: { ra: 'ik' }, keys: [
    k(0.0, { rhx: 2, rhy: -46, nod: -6 }),
    k(0.2, { rhx: 2, rhy: -44, nod: -2 }),
    k(0.4, { rhx: 2, rhy: -46, nod: -6 }),
    k(0.6, { rhx: 2, rhy: -44, nod: -2 }),
    k(0.9, { rhx: 9, rhy: -30, nod: 4, face: 'happy' }),
    k(1.3, { rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // Ninja: a guard-block, then a slow ready stance.
  def('o_ninja_land', { dur: 1.1, face: 'grit', keys: [
    k(0.0, { x: -2, y: -14, lean: -6, nod: -4, las: 120, lae: 100, ras: 90, rae: 110, lfx: -7, rfx: 4 }),
    k(0.3, { x: -2, y: -13.6, lean: -4, nod: -4, las: 125, lae: 105, ras: 95, rae: 115 }),
    k(0.7, { x: -1, y: -13, lean: 4, nod: 0, las: 60, lae: 100, ras: 110, rae: 10, lfx: -7, rfx: 6 }),
    k(1.1, { face: 'normal' })
  ]});
  // Ninja: shrugs it off with a crisp bow and a dust-off of the shoulder.
  def('o_ninja_after', { dur: 1.2, mode: { ra: 'ik' }, keys: [
    k(0.0, { rhx: -2, rhy: -33, nod: 8 }),
    k(0.2, { rhx: 1, rhy: -33, nod: 8 }),
    k(0.35, { rhx: -2, rhy: -33, nod: 8 }),
    k(0.7, { lean: 24, nod: 20, rhx: 4, rhy: -26 }),
    k(1.0, { lean: 3, nod: 0, rhx: 3, rhy: -17 }),
    k(1.2, {})
  ]});
  // Diver: holds his nose and ducks, like jumping into the deep end.
  def('o_diver_land', { dur: 1.1, face: 'strain', mode: { ra: 'ik' }, keys: [
    k(0.0, { y: -15, lean: 4, nod: 6, rhx: 5, rhy: -38, las: 160, lae: 6 }),
    k(0.3, { y: -11, lean: 12, nod: 14, rhx: 5, rhy: -32, las: 170, lae: 4, lfx: -4, rfx: 4 }),
    k(0.7, { y: -11, lean: 12, nod: 14, rhx: 5, rhy: -32, las: 170, lae: 4 }),
    k(1.1, { rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // Diver: shakes himself off like he just came out of the water.
  def('o_diver_after', { dur: 1.1, keys: [
    k(0.0, { x: -1, lean: -8, nod: -10, las: 40, lae: 20, ras: 30, rae: 20 }),
    k(0.12, { x: 1, lean: 8, nod: 10, las: 20, lae: 30, ras: 50, rae: 30 }),
    k(0.24, { x: -1, lean: -8, nod: -10, las: 50, lae: 20, ras: 20, rae: 20 }),
    k(0.36, { x: 1, lean: 8, nod: 10, las: 20, lae: 30, ras: 50, rae: 30 }),
    k(0.6, { lean: 0, nod: -6, las: 70, lae: 90, ras: 70, rae: 90, face: 'happy' }),
    k(1.1, { face: 'normal' })
  ]});
  // Fire: hose up, sprays the dust cloud where it landed.
  def('o_fire_land', { dur: 1.3, face: 'grit', mode: { la: 'ik', ra: 'ik' }, bend: { la: -1, ra: -1 }, keys: [
    k(0.0, { x: -1, lean: -4, lhx: 6, lhy: -24, rhx: 13, rhy: -26, lfx: -6, rfx: 3 }),
    k(0.3, { x: -1, lean: -6, lhx: 6, lhy: -26, rhx: 13, rhy: -30 }),
    k(0.6, { x: -1, lean: -2, lhx: 6, lhy: -22, rhx: 13, rhy: -22 }),
    k(0.9, { x: -1, lean: -6, lhx: 6, lhy: -26, rhx: 13, rhy: -30 }),
    k(1.3, { x: 0, lhx: -3, lhy: -17, rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // Fire: pats himself down, like he's putting out a spark.
  def('o_fire_after', { dur: 1.3, mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: 1 }, keys: [
    k(0.0, { nod: 14, lhx: 2, lhy: -30, rhx: 4, rhy: -24 }),
    k(0.15, { nod: 14, lhx: 3, lhy: -25, rhx: 3, rhy: -31 }),
    k(0.3, { nod: 16, lhx: 2, lhy: -20, rhx: 4, rhy: -26 }),
    k(0.45, { nod: 16, lhx: 3, lhy: -27, rhx: 3, rhy: -20 }),
    k(0.6, { nod: 18, lhx: 2, lhy: -16, rhx: 4, rhy: -15 }),
    k(0.9, { nod: -4, lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18 }),
    k(1.3, { lhx: -3, lhy: -17, rhx: 3, rhy: -17 })
  ]});
  // King: indignant: hands on hips, nose in the air, foot tapping.
  def('o_crown_land', { dur: 1.4, face: 'angry', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { lean: -10, nod: -22, lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18 }),
    k(0.25, { lean: -10, nod: -22, lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18, rfy: -3 }),
    k(0.4, { lean: -10, nod: -22, lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18, rfy: 0 }),
    k(0.55, { lean: -10, nod: -22, lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18, rfy: -3 }),
    k(0.7, { lean: -10, nod: -22, lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18, rfy: 0 }),
    k(1.4, { lhx: -3, lhy: -17, rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // King: straightens his crown with both hands and brushes off his robe.
  def('o_crown_after', { dur: 1.4, mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { nod: -6, lhx: -4, lhy: -50, rhx: 6, rhy: -50 }),
    k(0.2, { nod: -2, lhx: -3, lhy: -49, rhx: 7, rhy: -51 }),
    k(0.4, { nod: -8, lhx: -5, lhy: -51, rhx: 5, rhy: -49 }),
    k(0.7, { nod: 10, lean: 6, lhx: 3, lhy: -26, rhx: 5, rhy: -18 }),
    k(0.9, { nod: 10, lean: 6, lhx: 4, lhy: -20, rhx: 5, rhy: -24 }),
    k(1.1, { nod: -18, lean: -6, lhx: -3, lhy: -17, rhx: 3, rhy: -17, face: 'happy' }),
    k(1.4, { face: 'normal' })
  ]});
  // Astronaut: a slow-motion floaty duck, arms drifting up.
  def('o_astro_land', { dur: 1.6, face: 'scared', keys: [
    k(0.0, { y: -16, lean: -6, nod: -10, las: 80, lae: 30, ras: 70, rae: 30 }),
    k(0.5, { y: -13, lean: 8, nod: 10, las: 130, lae: 20, ras: 120, rae: 30, lfx: -5, rfx: 5 }),
    k(1.0, { y: -13.5, lean: 6, nod: 8, las: 140, lae: 20, ras: 130, rae: 25 }),
    k(1.6, { y: -17.2, las: 50, lae: 30, ras: 40, rae: 30, face: 'normal' })
  ]});
  // Astronaut: taps his helmet glass, checks his air gauge, thumbs up.
  def('o_astro_after', { dur: 1.5, mode: { ra: 'ik', la: 'ik' }, bend: { la: 1 }, keys: [
    k(0.0, { rhx: 9, rhy: -40, lhx: -3, lhy: -17 }),
    k(0.15, { rhx: 8, rhy: -40, nod: -2 }),
    k(0.3, { rhx: 9, rhy: -40 }),
    k(0.6, { rhx: 3, rhy: -17, lhx: 4, lhy: -29, nod: 18 }),
    k(0.95, { rhx: 3, rhy: -17, lhx: 4, lhy: -29, nod: 18 }),
    k(1.15, { rhx: 9, rhy: -31, lhx: -3, lhy: -17, nod: -4, face: 'happy' }),
    k(1.5, { rhx: 3, rhy: -17, face: 'normal' })
  ]});
})();
