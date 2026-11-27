// FEATHER & FLEE — tuning and level layouts.
// One tile is 40 px; every level is a 24 x 15 grid (960 x 600).
// Legend: '#' wall/fence, '.' open ground, 'H' hay bale (hide), 'B' bush (hide),
// 'C' corn (+50), 'F' golden feather (+200), 'P' pumpkin pie (+1 life),
// 'S' turkey start, 'E' exit, 'O' oven (hazard, level 3), 'K' knife track (level 3).
// Farmer patrol waypoints are tile coordinates listed per level.

export const TILE = 40;
export const COLS = 24;
export const ROWS = 15;
export const VIEW_W = COLS * TILE; // 960
export const VIEW_H = ROWS * TILE; // 600

export const TUNING = {
  turkeyWalk: 165, // px per second
  turkeySprint: 265,
  staminaMax: 100,
  staminaDrain: 42, // per second while sprinting
  staminaRegen: 26, // per second while not sprinting
  staminaMinSprint: 12, // need this much to start a sprint
  farmerPatrol: 78,
  farmerChase: 205,
  farmerSearch: 110,
  visionRange: 225,
  visionHalfAngle: 0.95, // radians, ~54 degrees each side
  alertFill: 95, // per second while the turkey is seen
  alertDecay: 34, // per second while unseen
  alertSprintHear: 190, // px: sprinting is heard inside this radius
  chaseLoseTime: 2.6, // seconds unseen in chase before searching
  searchTime: 3.2, // seconds the farmer searches the last-seen spot
  suspiciousTime: 1.6, // seconds the farmer pauses to look when suspicious
  catchRadius: 26, // px between farmer and turkey counts as caught
  invulnerableTime: 1.6, // seconds of grace after losing a life
  ovenGrace: 0.55, // seconds standing on the oven before it burns
  knifeSpeed: 150, // px per second along its track
  cornScore: 50,
  featherScore: 200,
  pieScore: 100,
  levelTimeBonus: 12, // points per second under par
  startLives: 3,
};

export const LEVELS = [
  {
    name: 'The Farmyard',
    sub: 'Dawn — slip past the farmer to the farm gate',
    par: 45,
    farmerSpeed: 78,
    visionRange: 225,
    waypoints: [
      [18, 2], [18, 12], [6, 12], [6, 2],
    ],
    map: [
      '########################',
      '#S.....................#',
      '#....H.....B......C....#',
      '#..........###.........#',
      '#..C.......###....H....#',
      '#.....................#',
      '#.....####.......C.....#',
      '#.....####.............#',
      '#..H........B......H...#',
      '#..................C..#',
      '#..C....####...........#',
      '#.......####.....B.....#',
      '#............H.........#',
      '#..B.........C......E..#',
      '########################',
    ],
  },
  {
    name: 'Barn & Garden',
    sub: 'Midday — the farmer walks faster and sees further',
    par: 55,
    farmerSpeed: 96,
    visionRange: 255,
    waypoints: [
      [20, 1], [20, 6], [15, 6], [15, 12], [4, 12], [4, 6],
    ],
    map: [
      '########################',
      '#S.....#......B....C...#',
      '#......#...............#',
      '#..H...#..####...H.....#',
      '#......#..####.........#',
      '#..C...#......#....C...#',
      '#......#......#........#',
      '#..B...####...#..H.....#',
      '#......####...#........#',
      '#..C......#...#....B...#',
      '#.........#...#........#',
      '#.H.......#...#...C....#',
      '#.............#........#',
      '#..C....B.....#.....E..#',
      '########################',
    ],
  },
  {
    name: 'The Kitchen',
    sub: 'Dusk — dodge the oven and the carving knife, reach the window',
    par: 60,
    farmerSpeed: 104,
    visionRange: 240,
    waypoints: [
      [20, 2], [20, 8], [12, 8], [9, 2],
    ],
    knifeTrack: { row: 5, fromCol: 3, toCol: 20 },
    map: [
      '########################',
      '#S.....................#',
      '#....H....####....C....#',
      '#.........####.........#',
      '#..C......####...H.....#',
      '#.....................#',
      '#..####.......####.....#',
      '#..####.......####..B..#',
      '#.....................#',
      '#..H....OOOOO......C...#',
      '#.......OOOOO.....#....#',
      '#..C....OOOOO.....#..E.#',
      '#.................#....#',
      '#..B........C.....#....#',
      '########################',
    ],
  },
];
