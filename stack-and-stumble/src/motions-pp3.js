/* motions-pp3.js - moving with the pieces (prefix pp3_).
 * Same channel/keyframe format as motions.js (origin = feet on the ground, y down, facing +x).
 * Turning, hopping up small steps, stepping off ledges, hard landings, resting mid-climb,
 * leaning on and lounging around the blocks, reacting to each kind of piece landing nearby,
 * and more impacts and aftermaths.
 */
(function () {
  'use strict';
  var def = window.StickMotions && window.StickMotions.define;
  if (!def) return;
  var STAND = { x: 0, y: -16.8, lean: 3, nod: 0, las: 6, lae: 12, ras: -6, rae: 16, lfx: -3, lfy: 0, rfx: 3, rfy: 0 };
  function k(t, o) { var r = {}; for (var n in STAND) r[n] = STAND[n]; for (n in o) r[n] = o[n]; return [t, r]; }

  /* ------------------------------------------------------------ GETTING AROUND */

  // turn: a quick pivot, arms tucked, feet together, then he's facing the new way.
  def('pp3_turn', { dur: 0.24, keys: [
    k(0.0, { lean: -4, las: 20, lae: 60, ras: 10, rae: 60, lfx: -1, rfx: 1 }),
    k(0.12, { y: -17.4, lean: 0, nod: -4, las: 25, lae: 80, ras: 25, rae: 80, lfx: 0, lfy: -1.5, rfx: 0.5 }),
    k(0.24, { lean: 6, las: 15, lae: 30, ras: -10, rae: 25 })
  ]});
  // hopUp: a light little hop for a one-block step: knees up, arms swinging forward.
  def('pp3_hopUp', { dur: 0.3, mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { y: -17, lean: 14, nod: -6, las: 80, lae: 30, ras: 60, rae: 30, lls: 40, llk: 70, rls: 15, rlk: 40 }],
    [0.15, { y: -16.5, lean: 10, nod: -4, las: 110, lae: 20, ras: 90, rae: 20, lls: 70, llk: 110, rls: 40, rlk: 80 }],
    [0.3, { y: -16.8, lean: 6, nod: 0, las: 60, lae: 30, ras: 40, rae: 30, lls: 30, llk: 50, rls: 10, rlk: 30 }]
  ]});
  // dropDown: stepping off a ledge on purpose: one leg reaching down, arms up for balance.
  def('pp3_dropDown', { dur: 0.4, loop: true, mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { y: -17, lean: -4, nod: 10, las: 110, lae: 20, ras: 95, rae: 25, lls: 10, llk: 5, rls: 50, rlk: 70 }],
    [0.2, { y: -17.2, lean: -6, nod: 12, las: 120, lae: 15, ras: 100, rae: 20, lls: 8, llk: 8, rls: 55, rlk: 75 }]
  ]});
  // landHard: a big drop: deep squat, one hand slapping the ground, then up.
  def('pp3_landHard', { dur: 0.6, mode: { ra: 'ik' }, keys: [
    k(0.0, { y: -8, lean: 40, nod: 10, las: -20, lae: 30, rhx: 10, rhy: -1, lfx: -6, rfx: 6 }),
    k(0.25, { y: -9, lean: 36, nod: 4, las: -10, lae: 30, rhx: 10, rhy: -1 }),
    k(0.6, { rhx: 3, rhy: -17 })
  ]});
  // climbRest: halfway up a face, he hangs on one hand and shakes the other arm out.
  def('pp3_climbRest', { dur: 0.9, loop: true, face: 'strain', mode: { ra: 'ik' }, keys: [
    k(0.0, { x: -2.5, y: -15.5, lean: 8, nod: -10, rhx: 7, rhy: -40, las: -30, lae: 10, lfx: 6.5, lfy: -8, rfx: 6.5, rfy: 0 }),
    k(0.15, { las: -50, lae: 30 }),
    k(0.3, { las: -20, lae: 5 }),
    k(0.45, { las: -55, lae: 35, nod: -4 }),
    k(0.6, { las: -25, lae: 10 })
  ]});

  /* ------------------------------------------------------------ HANGING AROUND THE BLOCKS */

  // leanWall: shoulder against the block face in front of him, ankles crossed, arms folded.
  def('pp3_leanWall', { dur: 3.0, loop: true, mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: 1 }, keys: [
    k(0.0, { x: 1.5, y: -16.6, lean: 14, nod: -4, lhx: 6, lhy: -27, rhx: 3, rhy: -29, lfx: -4, rfx: -1 }),
    k(1.5, { x: 1.5, y: -16.9, lean: 13, nod: 2, lhx: 6, lhy: -27.5, rhx: 3, rhy: -29.5 })
  ]});
  // sitEdge: sitting on the edge of a ledge, legs dangling over and swinging.
  def('pp3_sitEdge', { dur: 1.6, loop: true, mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { x: 2, y: -2, lean: 4, nod: 10, las: -30, lae: 20, ras: -25, rae: 20, lls: 40, llk: 50, rls: 25, rlk: 20 }],
    [0.8, { x: 2, y: -2, lean: 6, nod: 14, las: -30, lae: 20, ras: -25, rae: 20, lls: 20, llk: 20, rls: 45, rlk: 55 }]
  ]});
  // lounge: lying back on a long flat block, hands behind his head, one knee up.
  def('pp3_lounge', { dur: 3.0, loop: true, mode: { ll: 'fk', rl: 'fk', la: 'ik', ra: 'ik' }, bend: { la: -1, ra: -1 }, keys: [
    [0.0, { x: -8, y: -3, lean: -84, nod: -6, lhx: -24, lhy: -6, rhx: -23, rhy: -5, lls: 95, llk: 5, rls: 140, rlk: 120 }],
    [1.5, { x: -8, y: -3.4, lean: -83, nod: -2, lhx: -24, lhy: -6, rhx: -23, rhy: -5.5, lls: 95, llk: 5, rls: 138, rlk: 115 }]
  ]});
  // stompTest: bounces on a fresh block to see if it holds. Seems sturdy.
  def('pp3_stompTest', { dur: 1.0, keys: [
    k(0.0, { nod: 18, lean: 8 }),
    k(0.15, { y: -18.5, nod: 16, rfy: -5 }),
    k(0.25, { y: -15.8, nod: 20, rfy: 0 }),
    k(0.4, { y: -18.5, nod: 16, rfy: -5 }),
    k(0.5, { y: -15.8, nod: 20, rfy: 0 }),
    k(0.75, { nod: -4, las: 50, lae: 100, ras: 60, rae: 100, face: 'happy' }),
    k(1.0, { face: 'normal' })
  ]});

  /* ------------------------------------------------------------ A PIECE LANDS NEAR HIM: ONE REACTION PER SHAPE */

  // I: a long one: jumps back from it, arms up. Whoa, long one!
  def('pp3_jumpBack', { dur: 0.7, face: 'scared', keys: [
    k(0.0, { lean: -10, nod: -8, las: 120, lae: 30, ras: 100, rae: 40 }),
    k(0.15, { x: -4, y: -24, lean: -16, nod: -14, las: 160, lae: 10, ras: 150, rae: 15, lfx: -6, lfy: -5, rfx: -1, rfy: -7 }),
    k(0.35, { x: -6, y: -16, lean: -6, nod: -4, las: 100, lae: 30, ras: 80, rae: 40, lfx: -8, lfy: 0, rfx: -3, rfy: 0 }),
    k(0.7, { x: 0, face: 'normal' })
  ]});
  // O: a heavy THUD: claps his hands over his ears, wincing.
  def('pp3_coverEars', { dur: 0.9, face: 'strain', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { y: -15.5, lean: 10, nod: 14, lhx: -3, lhy: -42, rhx: 5, rhy: -42 }),
    k(0.45, { y: -16, lean: 8, nod: 10, lhx: -3, lhy: -42.5, rhx: 5, rhy: -42.5 }),
    k(0.9, { lhx: -3, lhy: -17, rhx: 3, rhy: -17, face: 'normal' })
  ]});
  // T: points at it accusingly, leaning in.
  def('pp3_pointAt', { dur: 1.0, face: 'angry', keys: [
    k(0.0, { lean: 10, nod: 4, ras: 90, rae: 0, las: -20, lae: 20 }),
    k(0.2, { lean: 14, nod: 8, ras: 95, rae: 0 }),
    k(0.35, { lean: 10, nod: 2, ras: 85, rae: 5 }),
    k(0.5, { lean: 14, nod: 8, ras: 95, rae: 0 }),
    k(1.0, { face: 'normal' })
  ]});
  // S and Z: sways out of the way of its zigzag, like a limbo.
  def('pp3_sway', { dur: 0.9, face: 'scared', keys: [
    k(0.0, { lean: -20, nod: -14, las: 130, lae: 20, ras: 60, rae: 40, lfx: -2, rfx: 5 }),
    k(0.3, { lean: -30, nod: -20, las: 150, lae: 10, ras: 40, rae: 50, y: -15 }),
    k(0.6, { lean: -10, nod: -6, las: 60, lae: 30, ras: 20, rae: 30 }),
    k(0.9, { face: 'normal' })
  ]});
  // J and L: hand on his chin, inspecting the hook it made.
  def('pp3_inspect', { dur: 1.4, mode: { ra: 'ik', la: 'ik' }, bend: { la: 1 }, keys: [
    k(0.0, { lean: 8, nod: 6, rhx: 5, rhy: -36, lhx: 3, lhy: -27 }),
    k(0.5, { lean: 12, nod: 12, rhx: 5.5, rhy: -36.5, lhx: 3, lhy: -27 }),
    k(0.9, { lean: 6, nod: 2, rhx: 5, rhy: -36, lhx: 3, lhy: -27 }),
    k(1.4, { rhx: 3, rhy: -17, lhx: -3, lhy: -17 })
  ]});
  // shieldHead: a piece hovers right over him: hands over his head, peeking up.
  def('pp3_shieldHead', { dur: 1.0, loop: true, face: 'scared', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { y: -15.5, lean: 6, nod: -18, lhx: -4, lhy: -50, rhx: 6, rhy: -50 }),
    k(0.5, { y: -15.2, lean: 8, nod: -24, lhx: -4, lhy: -49, rhx: 6, rhy: -49 })
  ]});

  /* ------------------------------------------------------------ MORE IMPACTS AND AFTERMATHS */

  // blownBack: a heavy block to the chest knocks him onto his backside, sliding.
  def('pp3_blownBack', { dur: 1.3, face: 'scared', mode: { ll: 'fk', rl: 'fk' }, keys: [
    [0.0, { x: 0, y: -16.8, lean: -10, nod: -10, las: 60, lae: 30, ras: 70, rae: 30, lls: 0, llk: 6, rls: 0, rlk: 6 }],
    [0.15, { x: -4, y: -12, lean: -40, nod: -20, las: 120, lae: 20, ras: 130, rae: 20, lls: 50, llk: 20, rls: 70, rlk: 30 }],
    [0.35, { x: -5, y: -3.2, lean: -20, nod: 0, las: -40, lae: 10, ras: -35, rae: 15, lls: 85, llk: 10, rls: 90, rlk: 15, face: 'dizzy' }],
    [0.9, { x: -5, y: -3.2, lean: -12, nod: 10, las: -40, lae: 10, ras: -35, rae: 15, lls: 82, llk: 14, rls: 86, rlk: 10 }],
    [1.3, { x: -3, y: -8, lean: 30, nod: 6, las: 10, lae: 20, ras: 15, rae: 20, lls: 40, llk: 60, rls: 30, rlk: 50, face: 'strain' }]
  ]});
  // seeStars: poked in the head by a point: wobbles in a little circle, seeing stars.
  def('pp3_seeStars', { dur: 1.4, face: 'dizzy', keys: [
    k(0.0, { x: -1.5, lean: -10, nod: -12, las: 40, lae: 30, ras: 50, rae: 30 }),
    k(0.35, { x: 1.5, lean: 8, nod: 12, las: 60, lae: 30, ras: 30, rae: 40, lfx: -1, rfx: 5 }),
    k(0.7, { x: -1.5, lean: -8, nod: -10, las: 30, lae: 40, ras: 60, rae: 30, lfx: -5, rfx: 1 }),
    k(1.05, { x: 1, lean: 6, nod: 8 }),
    k(1.4, { face: 'normal' })
  ]});
  // doubleOver: winded by a hit to the gut: folds over, hands on his stomach.
  def('pp3_doubleOver', { dur: 1.3, face: 'strain', mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: 1 }, keys: [
    k(0.0, { y: -15, lean: 50, nod: 10, lhx: 6, lhy: -20, rhx: 7, rhy: -19, lfx: -4, rfx: 4 }),
    k(0.6, { y: -15.3, lean: 46, nod: 6, lhx: 6, lhy: -20.5, rhx: 7, rhy: -19.5 }),
    k(1.3, { lhx: -3, lhy: -17, rhx: 3, rhy: -17 })
  ]});
  // shakeHead: shakes his head hard to clear it.
  def('pp3_shakeHead', { dur: 0.9, keys: [
    k(0.0, { nod: -10, lean: -6, x: -1 }), k(0.12, { nod: 12, lean: 8, x: 1 }), k(0.24, { nod: -12, lean: -8, x: -1 }),
    k(0.36, { nod: 10, lean: 6, x: 1 }), k(0.5, { nod: -6, lean: -3 }), k(0.9, {})
  ]});
  // rubJaw: works his jaw side to side with his hand.
  def('pp3_rubJaw', { dur: 1.2, face: 'strain', mode: { ra: 'ik' }, keys: [
    k(0.0, { rhx: 7, rhy: -36, nod: 6 }), k(0.3, { rhx: 7.5, rhy: -35, nod: 10 }), k(0.6, { rhx: 6.5, rhy: -36.5, nod: 4 }),
    k(0.9, { rhx: 7.5, rhy: -35 }), k(1.2, { rhx: 3, rhy: -17, nod: 0 })
  ]});
  // crackBack: hands on hips, twists until his back cracks.
  def('pp3_crackBack', { dur: 1.2, mode: { la: 'ik', ra: 'ik' }, bend: { la: 1, ra: -1 }, keys: [
    k(0.0, { lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18 }),
    k(0.35, { lean: -18, nod: -16, lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18 }),
    k(0.6, { lean: 16, nod: 8, lhx: -5.5, lhy: -18, rhx: 5.5, rhy: -18, face: 'strain' }),
    k(0.9, { lean: 2, nod: -2, face: 'happy' }),
    k(1.2, { lhx: -3, lhy: -17, rhx: 3, rhy: -17, face: 'normal' })
  ]});

  // idea: drill's not cutting it. Hand on chin, thinking… then a finger shoots up: got it!
  def('pp3_idea', { dur: 1.1, mode: { ra: 'ik' }, keys: [
    k(0.0, { nod: 4, rhx: 6, rhy: -35, las: 6, lae: 12 }),
    k(0.3, { nod: 8, lean: 6, rhx: 6.5, rhy: -35.5 }),
    k(0.5, { nod: 4, lean: 2, rhx: 6, rhy: -35 }),
    k(0.65, { y: -18.5, nod: -12, lean: -4, rhx: 5, rhy: -56, las: 30, lae: 40, face: 'happy' }),
    k(0.8, { y: -16.8, nod: -10, lean: -2, rhx: 5, rhy: -55, face: 'happy' }),
    k(1.1, { nod: -4, rhx: 4, rhy: -27, face: 'happy' })
  ]});
})();
