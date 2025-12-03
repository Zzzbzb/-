
import { ShapeType } from './types';
import * as THREE from 'three';

const POINT_COUNT = 8000;

// Helper to map ASCII art to points
const mapAsciiToPoints = (ascii: string[], scaleX: number, scaleY: number): THREE.Vector3[] => {
  const points: THREE.Vector3[] = [];
  const rows = ascii.length;
  const cols = ascii[0].length;
  
  // Calculate total filled cells to distribute points
  let filledCells = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (ascii[r][c] !== ' ') filledCells++;
    }
  }
  
  const pointsPerCell = Math.floor(POINT_COUNT / filledCells) || 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (ascii[r][c] !== ' ') {
        const x = (c - cols / 2) * scaleX;
        const y = -(r - rows / 2) * scaleY; // Invert Y for screen coords
        
        for (let i = 0; i < pointsPerCell; i++) {
           points.push(new THREE.Vector3(
             x + (Math.random() - 0.5) * scaleX,
             y + (Math.random() - 0.5) * scaleY,
             (Math.random() - 0.5) * 0.5 // Minimal Z depth
           ));
        }
      }
    }
  }
  return points;
};

// Shape Generators
export const generateParticles = (shape: ShapeType): Float32Array => {
  const positions = new Float32Array(POINT_COUNT * 3);
  let tempPoints: THREE.Vector3[] = [];

  if (shape === ShapeType.HEART) {
    for (let i = 0; i < POINT_COUNT; i++) {
      // 3D Heart Surface/Volume
      const t = Math.random() * Math.PI * 2;
      const u = Math.random() * Math.PI; // For 3D volume
      const r = Math.pow(Math.random(), 0.3); // Push points slightly out for volume

      // Classic 2D heart extrusion with volume
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      
      const x = hx * 0.2 * r;
      const y = hy * 0.2 * r;
      const z = (Math.random() - 0.5) * 2 * r; // Thickness
      
      tempPoints.push(new THREE.Vector3(x, y, z));
    }
  } 
  else if (shape === ShapeType.FLOWER) {
    for (let i = 0; i < POINT_COUNT; i++) {
      // Rose/Flower parametric
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI; // 3D aspect
      
      // 5 Petals
      const rBase = Math.sin(5 * theta); 
      const r = (Math.abs(rBase) + 0.5) * 2.5 * Math.sqrt(Math.random());
      
      // Cup shape
      const z = Math.cos(r * 0.5) * 2 - 1 + (Math.random()-0.5); 
      
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      
      tempPoints.push(new THREE.Vector3(x, y, z));
    }
  } 
  else if (shape === ShapeType.HUAWEI) {
    // 8 Petals Fan/Radial
    const petals = 8;
    const pointsPerPetal = Math.floor(POINT_COUNT / petals);
    
    for(let p = 0; p < petals; p++) {
       // Angle for this petal (semicircle top distribution)
       // Huawei logo is roughly a fan on top.
       // Let's distribute 8 petals across 180 degrees (PI)
       const angleCenter = (Math.PI / (petals - 1)) * p; // 0 to PI
       
       for(let i=0; i<pointsPerPetal; i++) {
          // Petal shape: Teardrop
          const t = Math.random() * Math.PI * 2;
          const scale = Math.random();
          // Local petal coords
          const lx = Math.cos(t) * 0.4 * scale; 
          const ly = Math.sin(t) * 1.5 * scale + 1.5; // Offset from center
          
          // Rotate by angleCenter + offset to make it look like the logo
          const rot = angleCenter + Math.PI; // Rotate to face up/out properly
          
          const x = lx * Math.cos(rot) - ly * Math.sin(rot);
          const y = lx * Math.sin(rot) + ly * Math.cos(rot);
          
          // Shift down to center
          tempPoints.push(new THREE.Vector3(x, y + 1, (Math.random()-0.5)*0.5));
       }
    }
  }
  else if (shape === ShapeType.THUMBS_UP) {
      const art = [
          "   OOO  ",
          "  O   O ",
          "  O   O ",
          "OOO   O ",
          "O     O ",
          "O     O ",
          "OOOOOOO ",
      ];
      tempPoints = mapAsciiToPoints(art, 0.6, 0.6);
  }

  // Fill array
  for (let i = 0; i < POINT_COUNT; i++) {
    const p = tempPoints[i] || new THREE.Vector3((Math.random()-0.5)*5, (Math.random()-0.5)*5, 0);
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
  }

  return positions;
};
