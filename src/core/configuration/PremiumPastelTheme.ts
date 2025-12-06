import { Colord, colord, LabaColor } from "colord";
import { PseudoRandom } from "../PseudoRandom";
import { PlayerType, Team, TerrainType } from "../game/Game";
import { GameMap, TileRef } from "../game/GameMap";
import { PlayerView } from "../game/GameView";
import { ColorAllocator } from "./ColorAllocator";
import { Theme } from "./Config";

const premiumPastelColors: Colord[] = [
  colord("rgb(245,182,201)"),
  colord("rgb(201,211,154)"),
  colord("rgb(232,208,166)"),
  colord("rgb(214,214,214)"),
  colord("rgb(184,217,186)"),
  colord("rgb(200,180,220)"),
  colord("rgb(180,200,230)"),
  colord("rgb(230,200,180)"),
  colord("rgb(210,190,170)"),
  colord("rgb(190,210,200)"),
  colord("rgb(220,190,200)"),
  colord("rgb(195,215,175)"),
  colord("rgb(175,195,215)"),
  colord("rgb(215,195,185)"),
  colord("rgb(185,205,195)"),
  colord("rgb(205,185,210)"),
  colord("rgb(225,215,190)"),
  colord("rgb(190,220,210)"),
  colord("rgb(210,200,180)"),
  colord("rgb(180,210,190)"),
];

const premiumBotColors: Colord[] = [
  colord("rgb(180,180,180)"),
  colord("rgb(190,185,175)"),
  colord("rgb(175,180,185)"),
  colord("rgb(185,175,180)"),
];

const premiumNationColors: Colord[] = [
  colord("rgb(200,210,170)"),
  colord("rgb(170,200,180)"),
  colord("rgb(180,190,200)"),
  colord("rgb(195,185,170)"),
  colord("rgb(175,195,185)"),
  colord("rgb(185,175,195)"),
  colord("rgb(210,195,175)"),
  colord("rgb(175,205,190)"),
];

export class PremiumPastelTheme implements Theme {
  private rand = new PseudoRandom(456);
  private humanColorAllocator = new ColorAllocator(
    premiumPastelColors,
    premiumPastelColors
  );
  private botColorAllocator = new ColorAllocator(
    premiumBotColors,
    premiumBotColors
  );
  private teamColorAllocator = new ColorAllocator(
    premiumPastelColors,
    premiumPastelColors
  );
  private nationColorAllocator = new ColorAllocator(
    premiumNationColors,
    premiumNationColors
  );

  private background = colord("rgb(8,15,30)");
  private shore = colord("rgb(40,60,80)");
  private falloutColors = [
    colord("rgb(100,220,80)"),
    colord("rgb(110,230,90)"),
    colord("rgb(90,210,70)"),
    colord("rgb(105,225,85)"),
    colord("rgb(95,215,75)"),
  ];

  private deepOcean = colord("rgb(8,20,45)");
  private shallowOcean = colord("rgb(15,35,65)");
  private shorelineGlow = colord("rgb(0,80,120)");

  private _selfColor = colord("rgb(0,255,0)");
  private _allyColor = colord("rgb(255,255,0)");
  private _neutralColor = colord("rgb(128,128,128)");
  private _enemyColor = colord("rgb(255,0,0)");

  private _spawnHighlightColor = colord("rgb(255,213,79)");
  private _spawnHighlightSelfColor = colord("rgb(255,255,255)");
  private _spawnHighlightTeamColor = colord("rgb(0,255,0)");
  private _spawnHighlightEnemyColor = colord("rgb(255,0,0)");

  teamColor(team: Team): Colord {
    return this.teamColorAllocator.assignTeamColor(team);
  }

  territoryColor(player: PlayerView): Colord {
    const team = player.team();
    if (team !== null) {
      return this.teamColorAllocator.assignTeamPlayerColor(team, player.id());
    }
    if (player.type() === PlayerType.Human) {
      return this.humanColorAllocator.assignColor(player.id());
    }
    if (player.type() === PlayerType.Bot) {
      return this.botColorAllocator.assignColor(player.id());
    }
    return this.nationColorAllocator.assignColor(player.id());
  }

  structureColors(territoryColor: Colord): { light: Colord; dark: Colord } {
    const lightLAB = territoryColor.alpha(150 / 255).toLab();
    const darkLAB = this.borderColor(territoryColor).toLab();
    let contrast = this.contrast(lightLAB, darkLAB);

    const loopLimit = 10;
    const maxIterations = 50;
    const contrastTarget = 0.5;
    let loopCount = 0;
    const luminanceChange = 5;

    while (contrast < contrastTarget) {
      if (loopCount > maxIterations) {
        console.warn(`Infinite loop detected during structure color calculation.`);
        break;
      } else if (loopCount > loopLimit) {
        lightLAB.l = this.clamp(lightLAB.l + luminanceChange);
      } else {
        darkLAB.l = this.clamp(darkLAB.l - luminanceChange);
      }
      contrast = this.contrast(lightLAB, darkLAB);
      loopCount++;
    }
    return { light: colord(lightLAB), dark: colord(darkLAB) };
  }

  private contrast(first: LabaColor, second: LabaColor): number {
    return colord(first).delta(colord(second));
  }

  private clamp(num: number, low: number = 0, high: number = 100): number {
    return Math.min(Math.max(low, num), high);
  }

  borderColor(territoryColor: Colord): Colord {
    return territoryColor.darken(0.2).saturate(0.1);
  }

  defendedBorderColors(territoryColor: Colord): {
    light: Colord;
    dark: Colord;
  } {
    return {
      light: territoryColor.darken(0.25),
      dark: territoryColor.darken(0.45),
    };
  }

  focusedBorderColor(): Colord {
    return colord("rgb(0,230,255)");
  }

  textColor(player: PlayerView): string {
    return player.type() === PlayerType.Human ? "#FFFFFF" : "#CCCCCC";
  }

  terrainColor(gm: GameMap, tile: TileRef): Colord {
    const mag = gm.magnitude(tile);
    if (gm.isShore(tile)) {
      return this.shore;
    }
    switch (gm.terrainType(tile)) {
      case TerrainType.Ocean:
      case TerrainType.Lake: {
        if (gm.isShoreline(tile) && gm.isWater(tile)) {
          return this.shorelineGlow;
        }
        const depth = Math.min(mag, 15);
        const r = Math.max(this.deepOcean.rgba.r + (15 - depth), 5);
        const g = Math.max(this.deepOcean.rgba.g + (15 - depth) * 1.5, 15);
        const b = Math.max(this.deepOcean.rgba.b + (15 - depth) * 2, 35);
        return colord({ r, g, b });
      }
      case TerrainType.Plains:
        return colord({
          r: 45 + mag,
          g: 65 + mag,
          b: 40 + mag * 0.5,
        });
      case TerrainType.Highland:
        return colord({
          r: 55 + mag,
          g: 55 + mag,
          b: 50 + mag * 0.5,
        });
      case TerrainType.Mountain:
        return colord({
          r: 70 + mag,
          g: 70 + mag,
          b: 75 + mag,
        });
    }
  }

  backgroundColor(): Colord {
    return this.background;
  }

  falloutColor(): Colord {
    return this.rand.randElement(this.falloutColors);
  }

  font(): string {
    return "Overpass, sans-serif";
  }

  selfColor(): Colord {
    return this._selfColor;
  }
  allyColor(): Colord {
    return this._allyColor;
  }
  neutralColor(): Colord {
    return this._neutralColor;
  }
  enemyColor(): Colord {
    return this._enemyColor;
  }

  spawnHighlightColor(): Colord {
    return this._spawnHighlightColor;
  }
  spawnHighlightSelfColor(): Colord {
    return this._spawnHighlightSelfColor;
  }
  spawnHighlightTeamColor(): Colord {
    return this._spawnHighlightTeamColor;
  }
  spawnHighlightEnemyColor(): Colord {
    return this._spawnHighlightEnemyColor;
  }
}
