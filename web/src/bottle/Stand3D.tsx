/* Le présentoir à gradins du parfumeur, un orgue en miniature : du noyer, un filet de laiton sur chaque
   marche, une place par fiole. La lumière qui traverse une matière teinte le bois autour d'elle :
   c'est ce qui la fait lire comme un liquide dans du verre, et non comme une couleur posée. */
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor, RoundedBox } from '@react-three/drei';
import {
  Backdrop,
  BRASS,
  StudioLight,
  tones,
  Vial,
  VIAL_HEIGHT,
  VIAL_RADIUS,
} from './Vial3D';

export type Standing = {
  key: string;
  color: string;
  /* Soulevée : celle qu'on regarde ou qu'on sent */
  lifted?: boolean;
  /* Écartée : elle perd sa couleur */
  dimmed?: boolean;
  /* Gardée : l'anneau de sa place s'allume */
  kept?: boolean;
  /* Le chiffre de sa capsule */
  rank?: number;
};

type Props = {
  /* Les rangs, du plus haut, au fond, au plus bas, devant */
  rows: Standing[][];
  /* L'écart entre deux fioles, la hauteur et la profondeur d'une marche */
  gap: number;
  rise: number;
  run: number;
  /* La part de la scène que le présentoir peut occuper, en largeur et en hauteur, et son décalage vertical */
  room?: [number, number];
  shift?: number;
  still: boolean;
  onPoint?: (key: string) => void;
  onPick?: (key: string) => void;
};

/* De la dernière fiole au bord du bois, et le socle sous la marche de devant */
const MARGIN = 0.4;
const BASE = 0.2;
/* La hauteur dont une fiole se soulève : le cadre lui garde cette place */
const HEADROOM = 0.22;

/* Un disque doux, qui sert d'ombre, de halo et de tache de couleur */
function softDisc() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d')!;
  const fade = pen.createRadialGradient(128, 128, 0, 128, 128, 128);
  fade.addColorStop(0, 'rgba(255, 255, 255, 1)');
  fade.addColorStop(0.3, 'rgba(255, 255, 255, 0.6)');
  fade.addColorStop(0.65, 'rgba(255, 255, 255, 0.14)');
  fade.addColorStop(1, 'rgba(255, 255, 255, 0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

/* Un fondu d'un bord à l'autre : l'ombre qui se creuse là où une marche rencontre la suivante */
function fade() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const pen = canvas.getContext('2d')!;
  const ramp = pen.createLinearGradient(0, 0, 0, 128);
  ramp.addColorStop(0, 'rgba(255, 255, 255, 1)');
  ramp.addColorStop(0.45, 'rgba(255, 255, 255, 0.3)');
  ramp.addColorStop(1, 'rgba(255, 255, 255, 0)');
  pen.fillStyle = ramp;
  pen.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(canvas);
}

/* Le fil du noyer, dans le sens de la longueur : des veines sombres, quelques reflets clairs.
   Le tirage est fixe, pour que le bois soit le même à chaque visite. */
function walnut() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const pen = canvas.getContext('2d')!;
  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  pen.fillStyle = '#5a3d2b';
  pen.fillRect(0, 0, 2048, 1024);
  for (let band = 0; band < 26; band++) {
    pen.fillStyle =
      random() < 0.5
        ? `rgba(34, 21, 13, ${0.05 + random() * 0.12})`
        : `rgba(124, 86, 54, ${0.04 + random() * 0.08})`;
    pen.fillRect(0, random() * 1024, 2048, 12 + random() * 70);
  }
  for (let vein = 0; vein < 900; vein++) {
    const y = random() * 1024;
    pen.strokeStyle =
      random() < 0.64
        ? `rgba(22, 13, 8, ${0.05 + random() * 0.24})`
        : `rgba(150, 106, 68, ${0.04 + random() * 0.12})`;
    pen.lineWidth = 0.6 + random() * 2.4;
    const sway = 2 + random() * 12;
    const phase = random() * Math.PI * 2;
    const period = 500 + random() * 1300;
    pen.beginPath();
    for (let x = 0; x <= 2048; x += 32) {
      const wavy = y + Math.sin((x / period) * Math.PI * 2 + phase) * sway;
      if (x === 0) pen.moveTo(x, wavy);
      else pen.lineTo(x, wavy);
    }
    pen.stroke();
  }
  const wood = new THREE.CanvasTexture(canvas);
  wood.colorSpace = THREE.SRGBColorSpace;
  wood.wrapS = wood.wrapT = THREE.MirroredRepeatWrapping;
  /* Une planche de quatre unités de long : plus que le présentoir, aucun raccord ne se voit */
  wood.repeat.set(1 / 4, 1 / 2);
  wood.anisotropy = 8;
  return wood;
}

const PLANE = new THREE.PlaneGeometry(1, 1);
const RING = new THREE.RingGeometry(
  VIAL_RADIUS + 0.016,
  VIAL_RADIUS + 0.036,
  72,
);
const WELL = new THREE.CircleGeometry(VIAL_RADIUS + 0.016, 48);
const WELL_MATERIAL = new THREE.MeshStandardMaterial({
  color: '#0d0b09',
  roughness: 1,
});
const INLAY_MATERIAL = new THREE.MeshStandardMaterial({
  color: BRASS,
  metalness: 1,
  roughness: 0.3,
});
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/* Ces lumières et ces ombres se mélangent au bois sans être « transparentes » : le verre ne laisse voir
   à travers lui que ce qui est dessiné avec les objets pleins. Elles passent donc après le bois, avec eux. */
function light(texture: THREE.Texture, color: THREE.ColorRepresentation) {
  return new THREE.MeshBasicMaterial({
    map: texture,
    color,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
}
function shade(texture: THREE.Texture, opacity = 0.5) {
  return new THREE.MeshBasicMaterial({
    map: texture,
    color: '#000000',
    opacity,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    depthWrite: false,
    toneMapped: false,
  });
}

/* La place d'une fiole : son logement cerclé de laiton, son ombre, la couleur qu'elle jette sur le bois */
function Seat({
  item,
  at,
  run,
  backed,
  disc,
  still,
}: {
  item: Standing;
  at: [number, number, number];
  run: number;
  /* Une marche monte derrière elle : la couleur s'y projette aussi */
  backed: boolean;
  disc: THREE.Texture;
  still: boolean;
}) {
  const [x, y, z] = at;
  const made = useMemo(() => {
    const tone = tones(item.color).light;
    return {
      ring: new THREE.MeshStandardMaterial({
        color: BRASS,
        metalness: 1,
        roughness: 0.28,
        emissive: BRASS,
        emissiveIntensity: 0,
      }),
      shadow: shade(disc),
      cast: shade(disc, 0.34),
      pool: light(disc, tone),
      wash: light(disc, tone),
      halo: light(disc, '#FFD9A0'),
    };
  }, [disc, item.color]);
  useEffect(
    () => () => Object.values(made).forEach((material) => material.dispose()),
    [made],
  );
  const { lifted, dimmed, kept } = item;
  useFrame((_, delta) => {
    const ease = still ? 1 : 1 - Math.exp(-delta * 6);
    const toward = (material: { opacity: number }, target: number) => {
      material.opacity += (target - material.opacity) * ease;
    };
    toward(made.pool, dimmed ? 0 : lifted ? 0.6 : 0.4);
    toward(made.wash, dimmed ? 0 : lifted ? 0.5 : 0.34);
    toward(made.halo, lifted ? 0.6 : 0);
    toward(made.shadow, lifted ? 0.28 : 0.55);
    toward(made.cast, lifted ? 0.2 : 0.34);
    made.ring.emissiveIntensity +=
      ((kept ? 0.7 : lifted ? 0.35 : 0) - made.ring.emissiveIntensity) * ease;
  });
  return (
    <>
      <mesh
        geometry={WELL}
        material={WELL_MATERIAL}
        position={[x, y + 0.001, z]}
        rotation={FLAT}
      />
      <mesh
        geometry={RING}
        material={made.ring}
        position={[x, y + 0.002, z]}
        rotation={FLAT}
      />
      <mesh
        geometry={PLANE}
        material={made.shadow}
        position={[x + 0.07, y + 0.003, z - 0.04]}
        rotation={FLAT}
        scale={[0.7, 0.54, 1]}
        renderOrder={1}
      />
      <mesh
        geometry={PLANE}
        material={made.pool}
        position={[x + 0.03, y + 0.004, z - 0.08]}
        rotation={FLAT}
        scale={[0.8, 0.62, 1]}
        renderOrder={2}
      />
      {backed && (
        <>
          {/* La lampe est devant à gauche : l'ombre de la fiole tombe sur la marche derrière elle, à droite */}
          <mesh
            geometry={PLANE}
            material={made.cast}
            position={[x + 0.16, y + 0.5, z - run / 2 + 0.003]}
            scale={[0.62, 1.5, 1]}
            renderOrder={1}
          />
          <mesh
            geometry={PLANE}
            material={made.wash}
            position={[x + 0.03, y + 0.42, z - run / 2 + 0.004]}
            scale={[0.8, 1.1, 1]}
            renderOrder={2}
          />
        </>
      )}
      <mesh
        geometry={PLANE}
        material={made.halo}
        position={[x, y + 0.005, z]}
        rotation={FLAT}
        scale={[1, 0.8, 1]}
        renderOrder={3}
      />
    </>
  );
}

function Stand({
  rows,
  gap,
  rise,
  run,
  room = [0.86, 0.82],
  shift = 0,
  still,
  onPoint,
  onPick,
}: Props) {
  const sway = useRef<THREE.Group>(null);
  const inside = useRef(false);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const seen = useThree((state) => state.viewport);
  const disc = useMemo(softDisc, []);
  const corner = useMemo(() => {
    const ramp = fade();
    return { ramp, material: shade(ramp, 0.5) };
  }, []);
  const ground = useMemo(
    () => ({
      sheen: Object.assign(light(disc, '#B08D57'), { opacity: 0.14 }),
      shadow: shade(disc, 0.8),
    }),
    [disc],
  );
  const [pointed, setPointed] = useState<string>();
  const tiers = rows.length;
  /* Un bois par marche : la même planche, prise à un autre endroit, pour que le fil ne se répète pas */
  const woods = useMemo(() => {
    const plank = walnut();
    return Array.from({ length: tiers }, (_, tier) => {
      const wood = tier === 0 ? plank : plank.clone();
      wood.offset.set(tier * 0.37, tier * 0.23);
      wood.needsUpdate = true;
      return new THREE.MeshPhysicalMaterial({
        map: wood,
        roughness: 0.56,
        clearcoat: 0.35,
        clearcoatRoughness: 0.42,
      });
    });
  }, [tiers]);
  useEffect(
    () => () => {
      woods.forEach((wood) => {
        wood.map?.dispose();
        wood.dispose();
      });
    },
    [woods],
  );
  useEffect(
    () => () => {
      disc.dispose();
      corner.ramp.dispose();
      corner.material.dispose();
      ground.sheen.dispose();
      ground.shadow.dispose();
    },
    [disc, corner, ground],
  );

  useEffect(() => {
    const canvas = gl.domElement;
    const enter = () => (inside.current = true);
    const leave = () => (inside.current = false);
    canvas.addEventListener('pointerenter', enter);
    canvas.addEventListener('pointerleave', leave);
    return () => {
      canvas.removeEventListener('pointerenter', enter);
      canvas.removeEventListener('pointerleave', leave);
      canvas.style.cursor = '';
    };
  }, [gl]);

  const most = Math.max(...rows.map((row) => row.length));
  const width = (most - 1) * gap + 2 * MARGIN;
  const height = BASE + (tiers - 1) * rise + VIAL_HEIGHT + HEADROOM;
  const depth = tiers * run;
  /* Ce que la caméra voit du présentoir : penchée, elle voit aussi sa profondeur */
  const pitch = Math.atan2(
    camera.position.y,
    Math.hypot(camera.position.x, camera.position.z),
  );
  const tall = height * Math.cos(pitch) + depth * Math.sin(pitch);

  const placed = useRef(false);
  useFrame((state, delta) => {
    const stand = sway.current;
    if (!stand) return;
    /* La scène peut dépasser de l'écran, sous un en-tête ou plus bas que la fenêtre : le présentoir
       se cadre dans ce qu'on en voit, et y revient quand la page défile */
    const frame = gl.domElement.getBoundingClientRect();
    const top = Math.max(frame.top, 0);
    const bottom = Math.min(frame.bottom, window.innerHeight);
    const shown = Math.max(0.5, (bottom - top) / frame.height);
    const middle =
      bottom > top
        ? (frame.top + frame.bottom - top - bottom) / 2 / frame.height
        : 0;
    const size = Math.min(
      (seen.width * room[0]) / width,
      (seen.height * shown * room[1]) / tall,
    );
    const rest = (middle + shift * shown) * seen.height;
    const settle = still || !placed.current ? 1 : 1 - Math.exp(-delta * 5);
    placed.current = true;
    stand.scale.setScalar(stand.scale.x + (size - stand.scale.x) * settle);
    stand.position.y += (rest - stand.position.y) * settle;
    if (still) return;
    /* Le présentoir suit le pointeur de quelques degrés : les reflets glissent sur le verre */
    const ease = 1 - Math.exp(-delta * 3);
    const drift = Math.sin(state.clock.elapsedTime * 0.3) * 0.03;
    const turn = (inside.current ? state.pointer.x * 0.17 : 0) + drift;
    const nod = inside.current ? -state.pointer.y * 0.045 : 0;
    stand.rotation.y += (turn - stand.rotation.y) * ease;
    stand.rotation.x += (nod - stand.rotation.x) * ease;
  });
  const hover = (key?: string) => {
    if (!onPick) return;
    gl.domElement.style.cursor = key ? 'pointer' : '';
    setPointed(key);
  };

  return (
    <group ref={sway}>
      <group
        position={[
          0,
          -(height - HEADROOM - 2 * BASE) / 2,
          ((tiers - 1) * run) / 2,
        ]}
      >
        {/* La table sous le présentoir : un reflet de la lueur, et l'ombre du bois posé dessus */}
        <mesh
          geometry={PLANE}
          material={ground.sheen}
          position={[0, -BASE - 0.002, -depth / 2 + run]}
          rotation={FLAT}
          scale={[width * 2.6, depth * 5, 1]}
          renderOrder={1}
        />
        <mesh
          geometry={PLANE}
          material={ground.shadow}
          position={[0.06, -BASE - 0.001, -depth / 2 + run / 2]}
          rotation={FLAT}
          scale={[width * 1.3, depth * 2.3, 1]}
          renderOrder={2}
        />
        {rows.map((row, place) => {
          const tier = tiers - 1 - place;
          const y = tier * rise;
          const z = -tier * run;
          const before = rows
            .slice(0, place)
            .reduce((sum, earlier) => sum + earlier.length, 0);
          return (
            <group key={tier}>
              <RoundedBox
                args={[width, BASE + y, run]}
                radius={0.024}
                smoothness={4}
                position={[0, (y - BASE) / 2, z]}
                material={woods[tier]}
              />
              <mesh
                geometry={PLANE}
                material={INLAY_MATERIAL}
                position={[0, y + 0.0015, z + run / 2 - 0.07]}
                rotation={FLAT}
                scale={[width - 0.2, 0.012, 1]}
              />
              {tier < tiers - 1 && (
                <>
                  {/* Le creux de la marche : le bois s'assombrit vers l'angle, à plat et sur la contremarche */}
                  <mesh
                    geometry={PLANE}
                    material={corner.material}
                    position={[0, y + 0.0025, z - run / 2 + 0.13]}
                    rotation={[-Math.PI / 2, 0, 0]}
                    scale={[width - 0.03, 0.26, 1]}
                    renderOrder={1}
                  />
                  <mesh
                    geometry={PLANE}
                    material={corner.material}
                    position={[0, y + 0.17, z - run / 2 + 0.0025]}
                    rotation={[0, 0, Math.PI]}
                    scale={[width - 0.03, 0.34, 1]}
                    renderOrder={1}
                  />
                </>
              )}
              {row.map((item, index) => {
                const x = (index - (row.length - 1) / 2) * gap;
                return (
                  <group
                    key={item.key}
                    onPointerOver={() => hover(item.key)}
                    onPointerOut={() => hover()}
                  >
                    <Seat
                      item={item}
                      at={[x, y, z]}
                      run={run}
                      backed={tier < tiers - 1}
                      disc={disc}
                      still={still}
                    />
                    <Vial
                      color={item.color}
                      position={[x, y, z]}
                      lifted={item.lifted}
                      dimmed={item.dimmed}
                      nudged={pointed === item.key}
                      rank={item.rank}
                      order={before + index}
                      still={still}
                      onPoint={onPoint && (() => onPoint(item.key))}
                      onPick={onPick && (() => onPick(item.key))}
                    />
                  </group>
                );
              })}
            </group>
          );
        })}
      </group>
    </group>
  );
}

/* La caméra d'un packshot : une longue focale, un peu au-dessus, pour voir le dessus des marches */
const DISTANCE = 12;
const PITCH = 0.36;
const CAMERA = {
  position: [0, DISTANCE * Math.sin(PITCH), DISTANCE * Math.cos(PITCH)] as [
    number,
    number,
    number,
  ],
  fov: 22,
  near: 3,
  far: 40,
};

/* Guette la scène à son lancement. Elle n'apparaît qu'une fois dessinée : elle se fond dans l'écran
   au lieu d'y surgir. Puis sa cadence est mesurée sur trois secondes : à moins de douze images par
   seconde, comme dans un navigateur qui dessine sans carte graphique, elle cède sa place plutôt que
   de faire ramer la page. */
function Watch({
  onReady,
  onSlow,
}: {
  onReady: () => void;
  onSlow: () => void;
}) {
  const seen = useRef({ frames: 0, from: -1, drawn: 0, done: false });
  useFrame((state, delta) => {
    const watch = seen.current;
    if (watch.done) return;
    watch.frames++;
    if (watch.frames < 3) return;
    if (watch.frames === 3) onReady();
    const now = state.clock.elapsedTime;
    /* La mesure attend que la scène soit lancée, et repart après une longue pause : un onglet resté
       en arrière-plan ne dit rien de la machine */
    if (watch.from < 0 || delta > 1) {
      watch.from = now + 1.5;
      watch.drawn = 0;
    } else if (now >= watch.from) {
      watch.drawn++;
      if (now - watch.from >= 3) {
        watch.done = true;
        if (watch.drawn < 36) onSlow();
      }
    }
  });
  return null;
}

type DisplayProps = Omit<Props, 'still'> & {
  /* Ce que la scène montre, pour un lecteur d'écran. Sans lui, la scène est un décor */
  label?: string;
};

/* La scène entière : le présentoir sous sa lumière de studio, sur le fond de l'écran */
export function Display({ label, ...stand }: DisplayProps) {
  /* Les animations coupées par le réglage du système : tout se pose d'un coup, rien ne bouge ensuite */
  const still = useMemo(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );
  const [ready, setReady] = useState(false);
  const [slow, setSlow] = useState(false);
  const [dpr, setDpr] = useState(2);
  /* La barrière autour de la scène montre alors ce qu'elle a prévu pour un navigateur sans 3D */
  if (slow) throw new Error('La scène 3D est trop lente sur cette machine');
  return (
    <Canvas
      camera={CAMERA}
      dpr={[1, dpr]}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      className={`transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <PerformanceMonitor onDecline={() => setDpr(1.25)} />
      <Watch onReady={() => setReady(true)} onSlow={() => setSlow(true)} />
      <Backdrop />
      <StudioLight pitch={PITCH} />
      <Stand {...stand} still={still} />
    </Canvas>
  );
}
