/* motions-pp2.js - more body language (prefix pp2_).
 * Same channel/keyframe format as motions.js (origin = feet on the ground, y down, facing +x).
 * Fidgets, balance and sneaking, where-it-hurt reactions (toe, knee, back, behind, shoulder,
 * hand), impacts that depend on where a piece caught him (faceplant, spin-out, leg sweep),
 * riding a piece in the wind, conjuring a piece, and a heel-click celebration.
 */
(function () {
  'use strict';
  var def = window.StickMotions && window.StickMotions.define;
  if (!def) return;
  var STAND = { x: 0, y: -16.8, lean: 3, nod: 0, las: 6, lae: 12, ras: -6, rae: 16, lfx: -3, lfy: 0, rfx: 3, rfy: 0 };
  function k(t, o) { var r = {}; for (var n in STAND) r[n] = STAND[n]; for (n in o) r[n] = o[n]; return [t, r]; }

  /* ------------------------------------------------------------ FIDGETS */

  // lookAround: weight shifts, head turns back over his shoulder and forward again.
  def('pp2_lookAround', { dur: 2.0, keys: [
    k(0.0, {}),
    k(0.4, { x: -0.8, lean: -2, nod: -10, las: 0, ras: -10 }),
    k(0.9, { x: -1, lean: -14, nod: -6, las: -12, lae: 20 }),
    k(1.3, { x: 0.6, lean: 6, nod: 8 }),
    k(2.0, {})
  ]});
  // shrug: shoulders and palms up, head tilted. "Eh."
  def('pp2_shrug', { dur: 1.1, keys: [
    k(0.0, {}),
    k(0.25, { y: -17.4, nod: 10, las: 35, lae: 95, ras: 30, rae: 100 }),
    k(0.65, { y: -17.4, nod: 12, las: 38, lae: 98, ras: 33, rae: 102 }),
    k(1.1, {})
  ]});
  // crack: laces his fingers and pushes his arms out, then rolls his neck.
  def('pp2_crack', { dur: 1.4, mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { lhx: -3, lhy: -17, rhx: 3, rhy: -17 }),
    k(0.3, { lhx: 13, lhy: -30, rhx: 14, rhy: -30, lean: -4 }),
    k(0.55, { lhx: 15, lhy: -31, rhx: 16, rhy: -31, lean: -6 }),
    k(0.8, { lhx: -3, lhy: -17, rhx: 3, rhy: -17, nod: 18 }),
    k(1.05, { nod: -16, lean: -2 }),
    k(1.4, { lhx: -3, lhy: -17, rhx: 3, rhy: -17, nod: 0 })
  ]});
  // sneeze: winds up (ah... ah...) and CHOO, rocking forward.
  def('pp2_sneeze', { dur: 1.3, keys: [
    k(0.0, {}),
    k(0.3, { y: -17.2, lean: -8, nod: -20, las: 20, lae: 40, face: 'strain' }),
    k(0.65, { y: -17.6, lean: -12, nod: -26, las: 25, lae: 50 }),
    k(0.78, { y: -15.6, lean: 30, nod: 22, las: 60, lae: 70, ras: 40, rae: 70, face: 'grit' }),
    k(1.0, { y: -16.4, lean: 10, nod: 6, face: 'normal' }),
    k(1.3, {})
  ]});
  // yawn: big stretchy yawn, one hand over his mouth.
  def('pp2_yawn', { dur: 1.8, mode: { ra: 'ik' }, keys: [
    k(0.0, { rhx: 3, rhy: -17 }),
    k(0.5, { y: -17.4, lean: -8, nod: -22, las: 150, lae: 30, rhx: 6, rhy: -38, face: 'scared' }),
    k(1.2, { y: -17.4, lean: -10, nod: -26, las: 160, lae: 25, rhx: 6.5, rhy: -38 }),
    k(1.8, { rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // wipeBrow: back of the hand across his forehead. Phew, hard work.
  def('pp2_wipeBrow', { dur: 1.2, mode: { ra: 'ik' }, keys: [
    k(0.0, { rhx: 3, rhy: -17 }),
    k(0.3, { nod: -6, rhx: 0, rhy: -46 }),
    k(0.6, { nod: -2, rhx: 7, rhy: -45 }),
    k(0.8, { lean: 5, nod: 6, rhx: 10, rhy: -36, face: 'happy' }),
    k(1.2, { rhx: 3, rhy: -17, face: 'normal' })
  ]});

  /* ------------------------------------------------------------ BALANCE, SNEAKING */

  // balanceArms: perched on a one-block-wide top, arms out like a tightrope walker.
  def('pp2_balanceArms', { dur: 1.6, loop: true, face: 'strain', keys: [
    k(0.0, { x: -0.8, lean: -4, las: 95, lae: 5, ras: 85, rae: 5, lfx: -1.5, rfx: 1.5 }),
    k(0.4, { x: 0.8, lean: 5, las: 80, lae: 10, ras: 100, rae: 5 }),
    k(0.8, { x: -0.5, lean: -3, las: 98, lae: 5, ras: 82, rae: 10 }),
    k(1.2, { x: 1, lean: 6, las: 78, lae: 8, ras: 102, rae: 5 })
  ]});
  // sneak: tiptoeing under a falling piece, hunched, knees high. Origin travels ~30 px/s.
  def('pp2_sneak', { dur: 0.8, loop: true, speedable: true, face: 'scared', keys: [
    k(0.0, { y: -14.5, lean: 24, nod: -26, las: 40, lae: 90, ras: 30, rae: 95, lfx: -6, lfy: 0, rfx: 4, rfy: -5 }),
    k(0.2, { y: -15.5, lean: 22, nod: -22, lfx: -3, lfy: -1, rfx: 6, rfy: 0 }),
    k(0.4, { y: -14.5, lean: 24, nod: -26, lfx: 4, lfy: -5, rfx: -6, rfy: 0 }),
    k(0.6, { y: -15.5, lean: 22, nod: -22, lfx: 6, lfy: 0, rfx: -3, rfy: -1 })
  ]});

  /* ------------------------------------------------------------ WHERE IT HURT (after a hit) */

  // hopToe: hopping on one foot, clutching the other. MY TOE!
  def('pp2_hopToe', { dur: 1.6, face: 'strain', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: 1 }, keys: [
    k(0.0, { y: -16, lean: 18, nod: 10, lhx: 6, lhy: -9, rhx: 7, rhy: -8, lfx: -2, lfy: 0, rfx: 7, rfy: -8 }),
    k(0.2, { y: -21, lean: 16, nod: 6, lfx: -2, lfy: -5 }),
    k(0.4, { y: -16, lean: 20, nod: 12, lfx: -1, lfy: 0 }),
    k(0.6, { y: -21, lean: 15, nod: 6, lfx: -1, lfy: -5 }),
    k(0.8, { y: -16, lean: 20, nod: 12, lfx: 0, lfy: 0 }),
    k(1.0, { y: -21, lean: 16, nod: 6, lfx: 0, lfy: -5 }),
    k(1.2, { y: -16, lean: 18, nod: 10, lfx: -1, lfy: 0 }),
    k(1.6, { y: -16.8, lean: 3, nod: 0, lhx: -3, lhy: -17, rhx: 3, rhy: -17, lfx: -3, rfx: 3, rfy: 0, face: 'normal' })
  ]});
  // rubKnee: bent over rubbing his knee, then a limp step.
  def('pp2_rubKnee', { dur: 1.5, face: 'strain', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: 1 }, keys: [
    k(0.0, { y: -15, lean: 40, nod: 14, lhx: 5, lhy: -10, rhx: 6.5, rhy: -9, lfx: -4, rfx: 4 }),
    k(0.25, { lhx: 5.5, lhy: -8.5, rhx: 7, rhy: -10 }),
    k(0.5, { lhx: 4.5, lhy: -10, rhx: 6, rhy: -8.5 }),
    k(0.75, { lhx: 5.5, lhy: -8.5, rhx: 7, rhy: -10 }),
    k(1.1, { y: -15.8, lean: 12, nod: 4, lhx: -3, lhy: -17, rhx: 3, rhy: -17, rfx: 5, rfy: -2 }),
    k(1.5, { y: -16.8, lean: 3, nod: 0, rfx: 3, rfy: 0, face: 'normal' })
  ]});
  // rubBack: hands on his lower back, arching and wincing.
  def('pp2_rubBack', { dur: 1.5, face: 'strain', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: 1 }, keys: [
    k(0.0, { lean: -14, nod: -12, lhx: -6, lhy: -19, rhx: -5, rhy: -21 }),
    k(0.4, { lean: -20, nod: -18, lhx: -6.5, lhy: -20, rhx: -5.5, rhy: -22, y: -17.2 }),
    k(0.8, { lean: -10, nod: -6, lhx: -6, lhy: -18.5, rhx: -5, rhy: -20.5 }),
    k(1.5, { lean: 3, nod: 0, lhx: -3, lhy: -17, rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // rubButt: leaps up clutching his behind, then rubs it.
  def('pp2_rubButt', { dur: 1.3, face: 'scared', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: 1 }, keys: [
    k(0.0, { lhx: -6, lhy: -15, rhx: -5, rhy: -14 }),
    k(0.15, { y: -27, lean: 24, nod: -20, lhx: -7, lhy: -24, rhx: -6, rhy: -23, lfx: -5, lfy: -9, rfx: 2, rfy: -7 }),
    k(0.4, { y: -16, lean: 16, nod: 4, lhx: -6, lhy: -15, rhx: -5, rhy: -14, lfx: -3, lfy: 0, rfx: 3, rfy: 0, face: 'strain' }),
    k(0.65, { lhx: -6.5, lhy: -13.5, rhx: -5.5, rhy: -15 }),
    k(0.9, { lhx: -6, lhy: -15, rhx: -5, rhy: -13.5 }),
    k(1.3, { lean: 3, nod: 0, lhx: -3, lhy: -17, rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // shoulderRoll: clutches his shoulder and rolls it out.
  def('pp2_shoulderRoll', { dur: 1.4, face: 'strain', mode: { la: 'ik' }, bend: { la: 1 }, keys: [
    k(0.0, { lean: 8, nod: 14, lhx: 3, lhy: -31, ras: 20, rae: 30 }),
    k(0.35, { lean: 4, nod: 10, lhx: 3.5, lhy: -30, ras: 80, rae: 20 }),
    k(0.7, { lean: 6, nod: 12, lhx: 3, lhy: -31, ras: 160, rae: 10 }),
    k(1.0, { lean: 4, nod: 8, ras: -30, rae: 20 }),
    k(1.4, { lean: 3, nod: 0, lhx: -3, lhy: -17, ras: -6, rae: 16, face: 'normal' })
  ]});
  // shakeHand: shakes his hand out, then blows on his fingers.
  def('pp2_shakeHand', { dur: 1.4, face: 'strain', mode: { ra: 'ik' }, keys: [
    k(0.0, { rhx: 9, rhy: -20, nod: 8 }),
    k(0.12, { rhx: 11, rhy: -24 }),
    k(0.24, { rhx: 8, rhy: -18 }),
    k(0.36, { rhx: 11, rhy: -24 }),
    k(0.48, { rhx: 8, rhy: -18 }),
    k(0.8, { rhx: 6, rhy: -38, nod: -4, face: 'scared' }),
    k(1.1, { rhx: 6.5, rhy: -38.5 }),
    k(1.4, { rhx: 3, rhy: -17, nod: 0, face: 'normal' })
  ]});
  // brushOff: brushes his shoulders off. Not even a scratch.
  def('pp2_brushOff', { dur: 1.2, face: 'happy', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { lhx: -3, lhy: -17, rhx: 3, rhy: -17 }),
    k(0.2, { lhx: 4, lhy: -32, rhx: 3, rhy: -17, nod: -8 }),
    k(0.4, { lhx: 7, lhy: -27, rhx: 3, rhy: -17 }),
    k(0.6, { lhx: -3, lhy: -17, rhx: -4, rhy: -32, nod: 8 }),
    k(0.8, { lhx: -3, lhy: -17, rhx: -7, rhy: -27 }),
    k(1.2, { lhx: -3, lhy: -17, rhx: 3, rhy: -17, nod: -6 })
  ]});

  /* ------------------------------------------------------------ IMPACTS BY WHERE IT CAUGHT HIM */

  // faceplant: shoved in the back, he pitches forward flat on his face, then pushes up.
  def('pp2_faceplant', { dur: 1.5, face: 'scared', keys: [
    k(0.0, { lean: 20, nod: -10, las: 80, lae: 20, ras: 90, rae: 20 }),
    k(0.18, { x: 4, y: -12, lean: 55, nod: -14, las: 140, lae: 10, ras: 150, rae: 10, lfx: -6, lfy: -3, rfx: -4, rfy: 0 }),
    k(0.35, { x: 8, y: -4, lean: 85, nod: 0, las: 95, lae: 30, ras: 100, rae: 30, lfx: -9, lfy: -2, rfx: -7, rfy: 0, face: 'dizzy' }),
    k(0.9, { x: 8, y: -4, lean: 84, nod: 4, las: 0, lae: 70, ras: 5, rae: 70, lfx: -9, lfy: 0, rfx: -7, rfy: 0 }),
    k(1.2, { x: 4, y: -10, lean: 45, nod: 10, las: 10, lae: 30, ras: 15, rae: 30, lfx: -2, rfx: 2, face: 'strain' }),
    k(1.5, { face: 'normal' })
  ]});
  // spinOut: a corner catches his shoulder and spins him round once; he wobbles to a stop.
  def('pp2_spinOut', { dur: 1.1, face: 'scared', keys: [
    k(0.0, { lean: -6, las: 120, lae: 20, ras: -40, rae: 20 }),
    k(0.15, { x: -1, lean: -4, nod: 10, las: 170, lae: 10, ras: 100, rae: 10, lfx: 0, rfx: 4, rfy: -4 }),
    k(0.3, { x: 1, lean: 4, nod: -10, las: 60, lae: 40, ras: 175, rae: 10, lfx: -4, lfy: -3, rfx: 0 }),
    k(0.5, { x: -1, lean: -8, nod: 14, las: 140, lae: 20, ras: 40, rae: 40, lfx: -3, lfy: 0, rfx: 3, face: 'dizzy' }),
    k(0.75, { x: 1, lean: 8, nod: -8, las: 40, lae: 30, ras: 140, rae: 20 }),
    k(1.1, { face: 'normal' })
  ]});
  // legSweep: his legs are swept out from the side, he lands flat on his back, then sits up.
  def('pp2_legSweep', { dur: 1.4, face: 'scared', mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { x: 0, y: -16.8, lean: 3, nod: 0, las: 6, lae: 12, ras: -6, rae: 16, lls: 0, llk: 6, rls: 0, rlk: 6 }],
    [0.15, { x: -2, y: -14, lean: -40, nod: -20, las: 150, lae: 20, ras: 130, rae: 30, lls: 85, llk: 5, rls: 100, rlk: 10 }],
    [0.35, { x: -6, y: -3, lean: -84, nod: -6, las: 170, lae: 20, ras: 150, rae: 30, lls: 95, llk: 10, rls: 100, rlk: 15, face: 'dizzy' }],
    [0.9, { x: -6, y: -3, lean: -82, nod: 6, las: -150, lae: 20, ras: -140, rae: 20, lls: 92, llk: 12, rls: 96, rlk: 18 }],
    [1.4, { x: -3, y: -3.4, lean: 8, nod: 8, las: -40, lae: 12, ras: -35, rae: 18, lls: 82, llk: 14, rls: 86, rlk: 10, face: 'strain' }]
  ]});

  /* ------------------------------------------------------------ RIDING IN THE WIND, MAGIC, JOY */

  // dizzyRide: crouched on a piece you keep moving, knees wobbling, arms out, head swimming.
  def('pp2_dizzyRide', { dur: 1.2, loop: true, face: 'dizzy', keys: [
    k(0.0, { x: -1, y: -13.5, lean: -6, nod: 12, las: 100, lae: 20, ras: 70, rae: 30, lfx: -5, rfx: 5 }),
    k(0.3, { x: 1, y: -14.5, lean: 8, nod: -8, las: 70, lae: 30, ras: 105, rae: 15 }),
    k(0.6, { x: -0.5, y: -13.2, lean: -8, nod: 16, las: 110, lae: 15, ras: 65, rae: 35 }),
    k(0.9, { x: 1.2, y: -14.2, lean: 6, nod: -12, las: 75, lae: 25, ras: 100, rae: 20 })
  ]});
  // conjure: rubs his hands, swirls them, then shoves a glowing piece into being in front of him.
  def('pp2_conjure', { dur: 1.2, face: 'grit', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { lhx: 2, lhy: -27, rhx: 4, rhy: -27 }),
    k(0.15, { lhx: 4, lhy: -27, rhx: 2, rhy: -27 }),
    k(0.3, { lhx: 2, lhy: -27, rhx: 4, rhy: -27 }),
    k(0.55, { y: -15.5, lean: -10, nod: -14, lhx: -2, lhy: -44, rhx: 8, rhy: -40 }),
    k(0.75, { y: -15.5, lean: -8, nod: -18, lhx: 8, lhy: -42, rhx: -2, rhy: -44 }),
    k(0.95, { y: -16.6, lean: 22, nod: 4, lhx: 15, lhy: -31, rhx: 16, rhy: -30, lfx: -6, rfx: 4, face: 'happy' }),
    k(1.2, { lhx: -3, lhy: -17, rhx: 3, rhy: -17, face: 'happy' })
  ]});
  // heelClick: jumps and clicks his heels together in the air.
  def('pp2_heelClick', { dur: 0.9, face: 'happy', mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { x: 0, y: -16.8, lean: 3, nod: 0, las: 6, lae: 12, ras: -6, rae: 16, lls: 0, llk: 6, rls: 0, rlk: 6 }],
    [0.12, { y: -14, lean: 10, las: -20, lae: 20, ras: -25, rae: 20, lls: 20, llk: 40, rls: 15, rlk: 40 }],
    [0.35, { y: -30, lean: -6, nod: -14, las: 150, lae: 10, ras: 165, rae: 8, lls: -40, llk: 30, rls: -45, rlk: 30 }],
    [0.5, { y: -27, lean: -4, nod: -10, las: 140, lae: 15, ras: 160, rae: 10, lls: -20, llk: 10, rls: -25, rlk: 10 }],
    [0.7, { y: -15, lean: 8, nod: 2, las: 40, lae: 30, ras: 30, rae: 30, lls: 5, llk: 30, rls: -5, rlk: 30 }],
    [0.9, { y: -16.8, lean: 3, nod: 0, las: 6, lae: 12, ras: -6, rae: 16, lls: 0, llk: 6, rls: 0, rlk: 6 }]
  ]});
})();
