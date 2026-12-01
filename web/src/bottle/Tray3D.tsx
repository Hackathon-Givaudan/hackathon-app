/* Le kit de fioles en 3D : une fiole par note proposée.
   Celle qu'on est en train de sentir se soulève ; celles qu'on écarte s'estompent. */
import { Canvas, useThree } from '@react-three/fiber';

export type Vial = {
  label: string;
  color: string;
  state: 'current' | 'kept' | 'left' | 'waiting';
};

const GAP = 0.82;

function VialMesh({ vial, x }: { vial: Vial; x: number }) {
  const lifted = vial.state === 'current' ? 0.35 : 0;
  const faded = vial.state === 'left';
  return (
    <group
      position={[x, lifted, 0]}
      scale={vial.state === 'current' ? 1.12 : 1}
    >
      {/* Le verre */}
      <mesh>
        <cylinderGeometry args={[0.24, 0.24, 1.3, 48]} />
        <meshPhysicalMaterial
          color="#FAF8F5"
          transparent
          opacity={faded ? 0.12 : 0.28}
          roughness={0.08}
        />
      </mesh>
      {/* La matière : aux deux tiers pour une fiole gardée ou en cours, un fond pour les autres */}
      <mesh position={[0, faded ? -0.5 : -0.2, 0]}>
        <cylinderGeometry args={[0.2, 0.2, faded ? 0.2 : 0.8, 48]} />
        <meshStandardMaterial
          color={vial.color}
          transparent
          opacity={faded ? 0.35 : 0.95}
          roughness={0.35}
        />
      </mesh>
      {/* Le bouchon */}
      <mesh position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.26, 32]} />
        <meshStandardMaterial color="#1D1B18" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

/* Le kit entier tient dans le cadre, quel que soit le nombre de fioles et la forme de la scène :
   sur un écran étroit, la scène est plus haute que large et le champ horizontal se resserre. */
function Kit({ vials }: { vials: Vial[] }) {
  const visible = useThree((state) => state.viewport.width);
  const width = (vials.length - 1) * GAP;
  return (
    <group scale={Math.min(1, (visible * 0.88) / (width + 1.2))}>
      {vials.map((vial, index) => (
        <VialMesh key={vial.label} vial={vial} x={index * GAP - width / 2} />
      ))}
      <mesh position={[0, -0.76, 0]}>
        <boxGeometry args={[width + 1.2, 0.14, 1.3]} />
        <meshStandardMaterial color="#6B4A36" roughness={0.6} />
      </mesh>
    </group>
  );
}

export default function Tray3D({ vials }: { vials: Vial[] }) {
  return (
    <Canvas
      camera={{ position: [0, 1.5, 6.4], fov: 34 }}
      dpr={[1, 2]}
      aria-label="Votre kit de fioles"
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} />
      <directionalLight position={[-4, 2, 2]} intensity={0.7} />
      <Kit vials={vials} />
    </Canvas>
  );
}
