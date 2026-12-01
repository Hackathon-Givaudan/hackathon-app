/* Le boîtier de poche d'un parfum solide : un baume dans un boîtier rond, couvercle posé derrière.
   Les notes de la formule teintent le baume, la plus présente au centre. Purement illustratif. */
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import type { Layer } from './Bottle3D';

type Props = { layers: Layer[]; title: string; sub: string };

const RADIUS = 0.95;
/* L'inclinaison du boîtier vers la marque, et la hauteur où il repose sur le socle */
const TILT = 1.02;
const REST = -0.98;

/* Le baume : un dégradé du centre vers le bord, chaque note sur une largeur à la mesure de sa part */
function useBalm(layers: Layer[]) {
  const balm = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, []);
  /* Les parts et les couleurs en une chaîne : la liste est recréée à chaque rendu de l'écran,
     la chaîne ne change que si le baume change. Sans elle, il serait repeint à chaque lettre tapée. */
  const recipe = layers.map((layer) => `${layer.p}@${layer.c}`).join('|');
  useEffect(() => {
    const parts = recipe
      .split('|')
      .filter(Boolean)
      .map((part) => {
        const at = part.indexOf('@');
        return { share: Number(part.slice(0, at)), color: part.slice(at + 1) };
      });
    const paint = balm.canvas.getContext('2d')!;
    const total = parts.reduce((sum, part) => sum + part.share, 0) || 1;
    const fill = paint.createRadialGradient(256, 256, 0, 256, 256, 256);
    let reached = 0;
    parts.forEach((part) => {
      fill.addColorStop(
        Math.min(1, (reached + part.share / 2) / total),
        part.color,
      );
      reached += part.share;
    });
    if (parts.length === 0) fill.addColorStop(0, '#D8D0C4');
    paint.fillStyle = fill;
    paint.fillRect(0, 0, 512, 512);
    balm.texture.needsUpdate = true;
  }, [balm, recipe]);
  return balm.texture;
}

/* L'étiquette ronde du couvercle : le nom de l'étape, puis celui de la création */
function useLabel(title: string, sub: string) {
  const label = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16;
    return { canvas, texture };
  }, []);
  useEffect(() => {
    let live = true;
    const paint = () => {
      if (!live) return;
      const g = label.canvas.getContext('2d')!;
      g.fillStyle = '#FAF8F5';
      g.fillRect(0, 0, 1024, 1024);
      g.strokeStyle = '#1D1B18';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(512, 512, 470, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#1D1B18';
      g.textAlign = 'center';
      g.font = "600 150px 'Bodoni Moda Variable', Didot, serif";
      g.fillText(title, 512, 520);
      /* Un nom long rétrécit pour tenir dans l'étiquette ronde */
      g.font = "500 54px 'Hanken Grotesk Variable', sans-serif";
      const wide = g.measureText(sub).width;
      if (wide > 720)
        g.font = `500 ${Math.floor((54 * 720) / wide)}px 'Hanken Grotesk Variable', sans-serif`;
      g.fillText(sub, 512, 620);
      label.texture.needsUpdate = true;
    };
    paint();
    void document.fonts.ready.then(paint);
    return () => {
      live = false;
    };
  }, [label, title, sub]);
  return label.texture;
}

function Compact({ layers, title, sub }: Props) {
  const root = useRef<THREE.Group>(null);
  const balm = useBalm(layers);
  const label = useLabel(title, sub);
  const still = useMemo(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  useFrame((state, delta) => {
    if (!root.current || still) return;
    root.current.position.y =
      REST + Math.sin(state.clock.elapsedTime * 0.7) * 0.02;
    root.current.rotation.y = THREE.MathUtils.damp(
      root.current.rotation.y,
      -0.22 + state.pointer.x * 0.3,
      3.2,
      delta,
    );
  });

  return (
    <group ref={root} position={[0, REST, 0]} rotation={[0, -0.22, 0]}>
      {/* Le boîtier, incliné vers la marque : on voit le baume */}
      <group position={[-0.25, 0, 0.55]} rotation={[TILT, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[RADIUS, RADIUS, 0.36, 128, 1, true]} />
          <meshStandardMaterial
            color="#1D1B18"
            metalness={0.65}
            roughness={0.28}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, -0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[RADIUS, 128]} />
          <meshStandardMaterial
            color="#1D1B18"
            metalness={0.65}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[RADIUS, 0.022, 16, 128]} />
          <meshStandardMaterial color="#C9A66B" metalness={1} roughness={0.2} />
        </mesh>
        {/* Le baume, juste sous le bord */}
        <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[RADIUS - 0.01, 128]} />
          {/* Teinte assombrie : sous le projecteur, les couleurs claires des notes blanchissent */}
          <meshStandardMaterial map={balm} color="#A9A49C" roughness={0.6} />
        </mesh>
      </group>
      {/* Le couvercle, adossé derrière le boîtier, son étiquette vers la marque */}
      <group position={[0.55, 0.62, -0.75]} rotation={[TILT - 0.12, 0, 0.1]}>
        <mesh>
          <cylinderGeometry args={[RADIUS + 0.02, RADIUS + 0.02, 0.2, 128]} />
          <meshStandardMaterial
            color="#1D1B18"
            metalness={0.65}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 0.101, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[RADIUS - 0.12, 128]} />
          <meshStandardMaterial map={label} roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

export default function Compact3D(props: Props) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 1.15, 12.6], fov: 27 }}
      onCreated={({ camera }) => camera.lookAt(0, -0.1, 0)}
      gl={{
        alpha: true,
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      style={{ background: 'transparent' }}
      aria-hidden
    >
      <ambientLight intensity={0.16} />
      <directionalLight position={[3, 5, 4]} intensity={2} />
      <spotLight
        position={[-3.4, 6, 4]}
        angle={0.42}
        penumbra={0.9}
        intensity={70}
        color="#FFF1E0"
      />
      {/* Le même socle que le flacon */}
      <mesh position={[0, -2.24, 0]}>
        <cylinderGeometry args={[1.82, 1.88, 0.62, 192]} />
        <meshPhysicalMaterial
          color="#3A2A22"
          roughness={0.58}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[0, -1.93, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.8, 0.01, 12, 128]} />
        <meshStandardMaterial color="#C9A66B" metalness={1} roughness={0.25} />
      </mesh>
      <ContactShadows
        position={[0, -1.915, 0]}
        scale={5.2}
        resolution={1024}
        blur={2.4}
        opacity={0.9}
        far={2.6}
        color="#0B0907"
      />
      <Environment resolution={512} frames={1}>
        <Lightformer
          form="rect"
          intensity={5}
          position={[0, 4, 3]}
          scale={[8, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={9}
          position={[-5, 1, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[1.2, 9, 1]}
        />
      </Environment>
      <Compact {...props} />
    </Canvas>
  );
}
