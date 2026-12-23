/* ============ Apothecary picture ============
   A cottage with a herb banner, drying bundles and pots. Kept apart from the art files. */
BUILD_ART.apothecary = (pc, o) => {
  BUILD_ART.cottage(pc, { ...o, v: .7 });
  banner(pc, BAX - 44, BAY - 4, '#3f7a3a', 34);
  pc.rect(BAX - 40, BAY - 34, 3, 11, '#e8f2d8'); pc.rect(BAX - 44, BAY - 30, 11, 3, '#e8f2d8');
  for (const [x, y] of [[24, 0], [36, -6], [14, 6]]) { pc.rect(BAX + x, BAY + y - 6, 8, 7, '#9a5a3a'); pc.ellipse(BAX + x + 4, BAY + y - 8, 6, 4, '#5f8f3f'); pc.rect(BAX + x + 2, BAY + y - 10, 2, 2, '#e8b8d0'); }
};
const artBuildingSprite = buildingSprite;
buildingSprite = function (id, t, si, frame) {   // the apothecary needs its own winter picture
  if (id !== 'apothecary') return artBuildingSprite(id, t, si, frame);
  return spr('b_apothecary_s' + (si === 3 ? 3 : 0), BW, BH, pc => BUILD_ART.apothecary(pc, { v: .7, si, f: 0 }), true);
};
