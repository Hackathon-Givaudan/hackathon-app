/* La fiole d'échantillon, telle qu'un parfumeur la pose sur son orgue : un verre tourné au talon épais,
   une capsule noire sur une bague de laiton, et la matière que la lumière traverse.
   Le kit et l'orgue de l'accueil dessinent la même fiole, sous la même lumière de studio. */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';

/* Les mesures de la fiole, dans les unités de la scène. Le pied est à y = 0. */
const BODY = 0.18;
const NECK = 0.108;
const SHOULDER = 1;
const WALL = 0.03;
const HEEL = 0.075;
const LEVEL = 0.82;
const CAP = 0.152;
const CAP_FOOT = SHOULDER + 0.1;
const CAP_HEIGHT = 0.3;
export const VIAL_HEIGHT = CAP_FOOT + CAP_HEIGHT + 0.03;
export const VIAL_RADIUS = BODY;

/* Un arc entre deux points du profil : c'est lui qui prend le reflet */
function arc(
  cx: number,
  cy: number,
  radius: number,
  from: number,
  to: number,
  steps = 10,
) {
  return Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + ((to - from) * step) / steps;
    return new THREE.Vector2(
      cx + Math.cos(angle) * radius,
      cy + Math.sin(angle) * radius,
    );
  });
}

/* Le verre : un fond plat aux angles doux, un fût droit, un épaulement, un col court */
const GLASS = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0, 0),
    ...arc(BODY - 0.04, 0.04, 0.04, -Math.PI / 2, 0),
    new THREE.Vector2(BODY, SHOULDER - 0.09),
    ...arc(BODY - 0.09, SHOULDER - 0.09, 0.09, 0, Math.PI * 0.42),
    new THREE.Vector2(NECK, SHOULDER + 0.03),
    new THREE.Vector2(NECK, SHOULDER + 0.2),
    new THREE.Vector2(NECK - 0.03, SHOULDER + 0.2),
  ],
  96,
);

/* La matière : elle laisse voir le talon et la paroi du verre, et remonte un peu le long du verre à sa surface */
const INNER = BODY - WALL;
const LIQUID = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0, HEEL),
    ...arc(INNER - 0.03, HEEL + 0.03, 0.03, -Math.PI / 2, 0),
    new THREE.Vector2(INNER, LEVEL - 0.004),
    new THREE.Vector2(INNER, LEVEL + 0.014),
    new THREE.Vector2(INNER - 0.024, LEVEL),
    new THREE.Vector2(0, LEVEL),
  ],
  72,
);

/* La capsule : un flanc droit, qui porte le chiffre, et un dessus au bord adouci */
const CAP_SIDE = new THREE.CylinderGeometry(CAP, CAP, CAP_HEIGHT, 72, 1, true);
const CAP_CROWN = new THREE.LatheGeometry(
  [
    ...arc(CAP - 0.03, CAP_FOOT + CAP_HEIGHT, 0.03, 0, Math.PI / 2),
    new THREE.Vector2(0, CAP_FOOT + CAP_HEIGHT + 0.03),
  ],
  72,
);
const COLLAR = new THREE.CylinderGeometry(CAP + 0.012, CAP + 0.012, 0.03, 72);

const GLASS_MATERIAL = new THREE.MeshPhysicalMaterial({
  color: '#ffffff',
  transmission: 1,
  thickness: 0.05,
  ior: 1.5,
  roughness: 0.03,
  clearcoat: 1,
  clearcoatRoughness: 0.04,
  envMapIntensity: 1.4,
});
const CAP_BLACK = '#15130F';
const CAP_FINISH = {
  roughness: 0.4,
  clearcoat: 0.6,
  clearcoatRoughness: 0.3,
  envMapIntensity: 1.1,
};
const CAP_MATERIAL = new THREE.MeshPhysicalMaterial({
  color: CAP_BLACK,
  ...CAP_FINISH,
});
export const BRASS = '#C9A66B';
const BRASS_MATERIAL = new THREE.MeshStandardMaterial({
  color: BRASS,
  metalness: 1,
  roughness: 0.24,
});

/* La matière n'est pas éclairée par la scène : elle rend sa propre lumière, comme un vitrail.
   Trois tons : profonde sur ses bords, où le regard traverse le plus de matière ; son cœur ; et la bande
   claire que le verre, en loupe, concentre du côté opposé à la lampe. Plus dense sous la surface,
   plus claire au pied où la lumière se rassemble. */
const LIQUID_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vToEye;
  varying float vHeight;
  varying float vUp;
  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vToEye = normalize(-seen.xyz);
    vHeight = (position.y - ${HEEL.toFixed(3)}) / ${(LEVEL - HEEL).toFixed(3)};
    vUp = normal.y;
    gl_Position = projectionMatrix * seen;
  }
`;
const LIQUID_FRAGMENT = /* glsl */ `
  uniform vec3 uLight;
  uniform vec3 uCore;
  uniform vec3 uDeep;
  uniform float uGlow;
  varying vec3 vNormal;
  varying vec3 vToEye;
  varying float vHeight;
  varying float vUp;
  void main() {
    vec3 normal = normalize(vNormal);
    float facing = clamp(dot(normal, normalize(vToEye)), 0.0, 1.0);
    float height = clamp(vHeight, 0.0, 1.0);
    vec3 color = mix(uDeep, uCore, smoothstep(0.0, 0.92, facing));
    float band = exp(-pow((normal.x - 0.34) / 0.27, 2.0));
    color = mix(color, uLight, band * 0.55);
    color *= 0.72 + 0.4 * pow(1.0 - height, 1.5);
    color += uLight * 0.28 * smoothstep(0.1, 0.0, height) * smoothstep(0.3, 0.9, facing);
    float side = 1.0 - smoothstep(0.3, 0.6, vUp);
    color += uLight * 0.32 * smoothstep(0.955, 0.99, height) * side;
    vec3 surface = mix(uDeep, uCore, 0.5) + uLight * 0.35 * pow(1.0 - facing, 2.0);
    color = mix(color, surface, smoothstep(0.5, 0.95, vUp));
    gl_FragColor = vec4(color * uGlow, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* Une fiole mise de côté perd sa couleur : elle reste lisible, mais ne tire plus l'œil */
const ASIDE = {
  light: new THREE.Color('#a39a8d'),
  core: new THREE.Color('#70685e'),
  deep: new THREE.Color('#322d27'),
};

const AMBER = new THREE.Color('#B8894A');

/* La couleur de la note, telle qu'on la verrait dans du verre : la même teinte, un peu plus franche,
   en trois tons, du plus profond au plus clair */
export function tones(color: string) {
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(color).getHSL(hsl, THREE.SRGBColorSpace);
  /* À saturation égale, un bleu ou un violet lumineux paraît bien plus vif qu'un vert ou un or */
  const cool = hsl.h > 0.58 && hsl.h < 0.82 ? 0.7 : 1;
  const saturation = Math.min(0.5, hsl.s + 0.04) * cool;
  const body = Math.min(0.5, Math.max(0.32, hsl.l * 0.8));
  /* Toutes les matières tirent un peu vers l'ambre de la scène : douze fioles côte à côte restent une
     même collection, pas douze couleurs */
  const tone = (lightness: number, pushed = saturation) =>
    new THREE.Color()
      .setHSL(hsl.h, pushed, lightness, THREE.SRGBColorSpace)
      .lerp(AMBER, 0.14);
  return {
    light: tone(body + 0.2, saturation * 0.9),
    core: tone(body),
    deep: tone(body * 0.28, Math.min(1, saturation + 0.1)),
  };
}

/* Le chiffre de la fiole, doré à chaud sur le flanc de sa capsule : celui de la liste à côté */
function useNumeral(rank?: number) {
  const numeral = useMemo(() => {
    if (rank === undefined) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 832;
    canvas.height = 256;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const material = new THREE.MeshPhysicalMaterial({
      map: texture,
      emissive: '#ffffff',
      emissiveMap: texture,
      emissiveIntensity: 0.55,
      ...CAP_FINISH,
    });
    return { canvas, texture, material };
  }, [rank]);
  useEffect(() => {
    if (!numeral) return;
    let live = true;
    const paint = () => {
      if (!live) return;
      const pen = numeral.canvas.getContext('2d')!;
      pen.fillStyle = CAP_BLACK;
      pen.fillRect(0, 0, 832, 256);
      pen.fillStyle = BRASS;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';
      pen.font = "500 168px 'Bodoni Moda Variable', Didot, serif";
      pen.fillText(String(rank), 416, 136);
      numeral.texture.needsUpdate = true;
    };
    paint();
    void document.fonts.ready.then(paint);
    return () => {
      live = false;
      numeral.texture.dispose();
      numeral.material.dispose();
    };
  }, [numeral, rank]);
  return numeral?.material ?? CAP_MATERIAL;
}

type Props = {
  color: string;
  /* Où la fiole se pose */
  position: [number, number, number];
  /* Soulevée : celle qu'on regarde ou qu'on sent */
  lifted?: boolean;
  /* Mise de côté : écartée par la marque */
  dimmed?: boolean;
  /* Sous le pointeur */
  nudged?: boolean;
  /* Le chiffre de sa capsule */
  rank?: number;
  /* Son tour, pour qu'elles se posent l'une après l'autre à l'arrivée */
  order?: number;
  still: boolean;
  onPoint?: () => void;
  onPick?: () => void;
};

const LIFT = 0.22;
/* Sous le pointeur, une fiole qu'on peut choisir se soulève à peine : elle répond avant le clic */
const NUDGE = 0.05;

export function Vial({
  color,
  position,
  lifted = false,
  dimmed = false,
  nudged = false,
  rank,
  order = 0,
  still,
  onPoint,
  onPick,
}: Props) {
  const group = useRef<THREE.Group>(null);
  const born = useRef<number | null>(null);
  const cap = useNumeral(rank);
  const tone = useMemo(() => tones(color), [color]);
  const liquid = useMemo(() => {
    const light = new THREE.Color();
    const core = new THREE.Color();
    const deep = new THREE.Color();
    const glow = { value: 1 };
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uLight: { value: light },
        uCore: { value: core },
        uDeep: { value: deep },
        uGlow: glow,
      },
      vertexShader: LIQUID_VERTEX,
      fragmentShader: LIQUID_FRAGMENT,
    });
    return { light, core, deep, glow, material };
  }, []);
  useEffect(() => () => liquid.material.dispose(), [liquid]);

  useFrame((state, delta) => {
    const vial = group.current;
    if (!vial) return;
    if (born.current === null) {
      born.current = state.clock.elapsedTime;
      vial.position.y = position[1] + (still ? 0 : 0.2);
      liquid.light.copy(tone.light);
      liquid.core.copy(tone.core);
      liquid.deep.copy(tone.deep);
    }
    const age = state.clock.elapsedTime - born.current;
    /* À l'arrivée, les fioles sont tenues au-dessus de leur place et se posent l'une après l'autre */
    const held = !still && age < 0.25 + order * 0.07;
    const ease = still ? 1 : 1 - Math.exp(-delta * (held ? 20 : 7));
    const float =
      lifted && !still ? Math.sin(state.clock.elapsedTime * 1.3) * 0.014 : 0;
    const height = held ? 0.2 : lifted ? LIFT + float : nudged ? NUDGE : 0;
    vial.position.y += (position[1] + height - vial.position.y) * ease;
    vial.rotation.x += ((lifted ? -0.07 : 0) - vial.rotation.x) * ease;
    const size = dimmed ? 0.94 : 1;
    vial.scale.setScalar(vial.scale.x + (size - vial.scale.x) * ease);
    const wanted = dimmed ? ASIDE : tone;
    liquid.light.lerp(wanted.light, ease);
    liquid.core.lerp(wanted.core, ease);
    liquid.deep.lerp(wanted.deep, ease);
    liquid.glow.value +=
      ((dimmed ? 0.75 : lifted ? 1.25 : 1) - liquid.glow.value) * ease;
  });

  return (
    <group
      ref={group}
      position-x={position[0]}
      position-z={position[2]}
      onPointerOver={
        onPoint &&
        ((event) => {
          event.stopPropagation();
          onPoint();
        })
      }
      onClick={
        onPick &&
        ((event) => {
          event.stopPropagation();
          onPick();
        })
      }
    >
      <mesh geometry={LIQUID} material={liquid.material} />
      <mesh geometry={GLASS} material={GLASS_MATERIAL} />
      <mesh
        geometry={COLLAR}
        material={BRASS_MATERIAL}
        position={[0, CAP_FOOT - 0.015, 0]}
      />
      {/* Le chiffre est peint au milieu de la texture, qui se referme derrière : la capsule tourne le dos */}
      <mesh
        geometry={CAP_SIDE}
        material={cap}
        position={[0, CAP_FOOT + CAP_HEIGHT / 2, 0]}
        rotation={[0, Math.PI, 0]}
      />
      <mesh geometry={CAP_CROWN} material={CAP_MATERIAL} />
    </group>
  );
}

/* Le fond de la scène : exactement celui de `.stage` dans index.css, l'encre et sa lueur de bronze.
   Le verre a besoin d'un vrai fond derrière lui pour être limpide, et la scène doit se fondre dans l'écran. */
export function Backdrop() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#1D1B18';
    pen.fillRect(0, 0, 512, 512);
    pen.save();
    pen.translate(256, 0.45 * 512);
    pen.scale(0.6 * 512, 0.55 * 512);
    const glow = pen.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, 'rgba(176, 141, 87, 0.28)');
    glow.addColorStop(0.7, 'rgba(176, 141, 87, 0)');
    pen.fillStyle = glow;
    pen.fillRect(-2, -2, 4, 4);
    pen.restore();
    /* Un grain très fin : sans lui, un dégradé aussi sombre se lit en bandes */
    const pixels = pen.getImageData(0, 0, 512, 512);
    for (let at = 0; at < pixels.data.length; at += 4) {
      const grain = (Math.random() - 0.5) * 3;
      pixels.data[at] += grain;
      pixels.data[at + 1] += grain;
      pixels.data[at + 2] += grain;
    }
    pen.putImageData(pixels, 0, 0);
    const painted = new THREE.CanvasTexture(canvas);
    painted.colorSpace = THREE.SRGBColorSpace;
    return painted;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return <primitive attach="background" object={texture} />;
}

/* La lumière de studio d'un packshot de verre sur fond sombre. La caméra regarde d'en haut : un verre
   debout lui renvoie donc ce qui se trouve sous l'horizon, à la même inclinaison. Les boîtes à lumière des
   reflets sont placées là, tout autour : une large devant à gauche, un trait net à droite, deux bandes
   derrière qui dessinent le bord des fioles. Celle du fond, en hauteur, fait luire le dessus des marches. */
const AROUND = 10;
function around(azimuth: number, pitch: number): [number, number, number] {
  return [
    AROUND * Math.sin(azimuth) * Math.cos(pitch),
    AROUND * Math.sin(pitch),
    AROUND * Math.cos(azimuth) * Math.cos(pitch),
  ];
}

export function StudioLight({ pitch }: { pitch: number }) {
  return (
    <>
      <ambientLight intensity={0.32} />
      <directionalLight
        position={[-2.5, 8, 4]}
        intensity={2.5}
        color="#FFF0DE"
      />
      <directionalLight position={[4, 3, -5]} intensity={0.6} color="#DCE6F2" />
      <Environment resolution={512} frames={1}>
        <color attach="background" args={['#0b0a08']} />
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#FFF4E6"
          position={around(-0.8, -pitch)}
          scale={[5, 6, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={9}
          position={around(1.65, -pitch)}
          scale={[0.55, 7, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={10}
          position={around(-2.45, -pitch)}
          scale={[2.2, 8, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={7}
          position={around(2.45, -pitch)}
          scale={[1.6, 8, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          position={around(Math.PI, pitch)}
          scale={[16, 4, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          position={[0, 9, 2]}
          scale={[10, 6, 1]}
          target={[0, 0, 0]}
        />
      </Environment>
    </>
  );
}
