import { Container, Sprite, Texture } from "pixi.js";
import { REGION_HEIGHT, REGION_WIDTH, TILE_SIZE } from "@darklands/game-core";

interface Cloud {
  view: Container;
  /** Kecepatan drift (world px/detik). */
  speed: number;
  baseY: number;
  bobPhase: number;
  bobAmp: number;
  age: number;
}

/** Jumlah awan — banyak & lebar supaya area terasa berawan tapi tetap ringan. */
const CLOUD_COUNT = 180;
/** Opasitas awan (tipis; ketebalan datang dari tumpukan blob). */
const CLOUD_ALPHA_MIN = 0.03;
const CLOUD_ALPHA_MAX = 0.08;
/** Margin di luar region sebelum awan wrap (px). */
const CLOUD_MARGIN = 500;

/** Tekstur blob lembut (radial gradient) dipakai bersama semua awan. */
let softBlob: Texture | null = null;

/**
 * Awan tipis bergaya ASAP — blob gradient lembut tanpa tepi piksel,
 * menutupi sekitar 80% area dunia dan drift pelan ke kanan.
 *
 * Layer ditaruh PALING ATAS di worldLayer supaya:
 * - ikut tersaring siklus siang/malam (gelap saat malam, jingga saat senja),
 * - menutupi objek saat lewat (kesan kabut/awan melayang di atas dunia).
 * Awan tidak menempel region — bertahan saat pemain pindah region.
 */
export class CloudLayer {
  readonly layer = new Container();
  private readonly clouds: Cloud[] = [];
  private readonly leftBound = -CLOUD_MARGIN;
  private readonly rightBound = REGION_WIDTH * TILE_SIZE + CLOUD_MARGIN;
  private readonly span: number;

  constructor(count = CLOUD_COUNT) {
    this.span = this.rightBound - this.leftBound;
    const yMin = -CLOUD_MARGIN;
    const yMax = REGION_HEIGHT * TILE_SIZE + CLOUD_MARGIN;

    for (let i = 0; i < count; i++) {
      const width = 520 + Math.random() * 780; // 520..1300 px
      const alpha =
        CLOUD_ALPHA_MIN + Math.random() * (CLOUD_ALPHA_MAX - CLOUD_ALPHA_MIN);
      const view = createCloud(width, alpha);
      const baseY = yMin + Math.random() * (yMax - yMin);
      view.x = this.leftBound + Math.random() * this.span;
      view.y = baseY;
      this.layer.addChild(view);
      this.clouds.push({
        view,
        speed: 10 + Math.random() * 18, // 10..28 px/s
        baseY,
        bobPhase: Math.random() * Math.PI * 2,
        bobAmp: 2 + Math.random() * 4,
        age: Math.random() * 10,
      });
    }
  }

  /** Drift ke kanan pelan + bob halus, wrap saat keluar area region. */
  update(dt: number): void {
    for (const cloud of this.clouds) {
      cloud.age += dt;
      cloud.view.x += cloud.speed * dt;
      cloud.view.y = cloud.baseY + Math.sin(cloud.age * 0.25 + cloud.bobPhase) * cloud.bobAmp;
      if (cloud.view.x > this.rightBound) cloud.view.x -= this.span;
    }
  }
}

/**
 * Awan ASAP: kumpulan blob gradient lembut (skala acak, tumpang tindih)
 * dengan opasitas rendah — ketebalan terbangun dari tumpukan, bukan dari
 * satu fill pekat, jadi terlihat tipis & bergradasi.
 */
function createCloud(width: number, alpha: number): Container {
  const cloud = new Container();
  const blobCount = 3 + Math.floor(Math.random() * 3); // 3..5 blob

  for (let i = 0; i < blobCount; i++) {
    const sprite = new Sprite(getSoftBlob());
    const bw = width * (0.38 + Math.random() * 0.3);
    sprite.width = bw;
    sprite.height = bw * (0.22 + Math.random() * 0.1); // pipih, tipis
    sprite.anchor.set(0.5);
    sprite.x = (Math.random() - 0.5) * width * 0.7;
    sprite.y = (Math.random() - 0.5) * width * 0.06;
    sprite.alpha = 0.28 + Math.random() * 0.32;
    cloud.addChild(sprite);
  }

  cloud.alpha = alpha;
  return cloud;
}

/** Cache tekstur radial gradient (putih → transparan). */
function getSoftBlob(): Texture {
  if (softBlob) return softBlob;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.6)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  softBlob = Texture.from(canvas);
  return softBlob;
}
