# HIVE: Act 3 Sandbox Simulation
## Product Requirements Document (PRD) & Developer Handoff

### 1. Overview
**Objective:** The "Act 3: Deploy the Swarm" section is a 2D canvas simulation demonstrating the emergent behavior of the HIVE drone swarm. This document outlines the core logic, state management, and rendering loop so another developer can maintain, extend, or port the simulation.

**Target Audience:** Frontend Engineers and Simulation Developers.

### 2. Core Architecture
The simulation runs on a standard HTML5 `<canvas>` using a `requestAnimationFrame` loop. It is entirely client-side and uses a modified Boids algorithm for swarm behavior.

**Key Components:**
1.  **State:** An array of `Drone` objects containing position, velocity, type, and status.
2.  **Grid System:** A 2D array representing the terrain and tracking "coverage" (areas scanned by drones).
3.  **Update Loop:** Calculates physics, applies Boids rules, and updates positions.
4.  **Render Loop:** Draws the terrain, coverage overlay, comms lines, and drone icons.

---

### 3. Drone Behavior (The Modified Boids Algorithm)

The swarm behavior is an emergent property of three simple rules applied to every drone on every frame.

#### A. Separation (Avoid Collisions)
*   **Rule:** Drones must maintain a minimum distance from each other.
*   **Implementation:** If `distance < 40px`, calculate a vector pointing *away* from the neighbor. This vector is weighted heavily (multiplier: 2.0) to ensure collision avoidance overrides other rules.

#### B. Alignment (Move Together)
*   **Rule:** Drones of the same type should align their velocities.
*   **Implementation:** If `distance < comms_range` and `type === neighbor.type`, average the velocity vectors. Weight: 0.5.

#### C. Cohesion (Stay in the Group)
*   **Rule:** Drones should pull toward the center of mass of their local cluster.
*   **Implementation:** If `distance < comms_range`, calculate the center point of all neighbors and create a vector pointing toward it. Weight: 0.005 (gentle pull).

#### D. Role-Specific Overrides
On top of the base Boids rules, each class has a specific directive:

*   **Scout (Exploration):**
    *   Scans the local grid for uncovered cells (`coverageGrid[y][x] === 0`).
    *   Finds the nearest uncovered cell and adds a vector pulling toward it.
    *   If all local cells are covered, applies a random wander vector to keep moving.
*   **Relay (Mesh Maintenance):**
    *   Calculates the center of mass of all *Scouts* and the center of mass of all *Edge Nodes*.
    *   Finds the midpoint between those two centers.
    *   Adds a vector pulling the Relay toward that midpoint to ensure it bridges the gap.
*   **Edge Node (Command):**
    *   Calculates the center of mass of all *Scouts* within its comms range.
    *   Adds a vector pulling it toward that center, ensuring it stays close enough to process data.
*   **Anchor (Static):**
    *   Velocity is always 0. Does not move after placement.

---

### 4. Simulation State & Data Structures

#### The Drone Object
```typescript
interface Drone {
  type: 'scout' | 'relay' | 'edge' | 'anchor';
  id: string;      // e.g., "SCOUT-1"
  x: number;       // Canvas X coordinate
  y: number;       // Canvas Y coordinate
  vx: number;      // X velocity
  vy: number;      // Y velocity
  angle: number;   // Rotation (derived from velocity)
  dead: boolean;   // True if killed by user
}
```

#### Constants
*   **Comms Ranges:** `scout: 60`, `relay: 200`, `edge: 150`, `anchor: 250` (pixels)
*   **Base Speeds:** `scout: 2.5`, `relay: 1.0`, `edge: 0.8`, `anchor: 0` (pixels/frame)

---

### 5. Terrain & Coverage System

#### Terrain Generation
*   Uses a simplified Perlin noise function (`Math.sin(x*a + y*b) * c`).
*   The canvas is divided into a grid (e.g., 20x20 pixel cells).
*   Each cell gets a noise value between 0 and 1.
*   Colors are mapped based on the selected terrain type (e.g., Mountain > 0.7 = dark green, < 0.4 = black).

#### Coverage Tracking
*   `coverageGrid` is a 1D array representing the 2D grid (`Array(cols * rows).fill(0)`).
*   Every frame, active Scouts and Anchors mark the cells within their radius as `1` (covered).
*   The UI calculates the coverage percentage: `(covered_cells / total_cells) * 100`.

---

### 6. Handoff Notes for Extension

If you are taking over this codebase to add features:

1.  **Adding a new Drone Class:**
    *   Add the type to `DroneType`.
    *   Define its color, comms range, and speed in the constants.
    *   Add its specific behavior override in the `updateDrones` function.
    *   Add its rendering logic in `drawDrone`.
2.  **Improving Performance:**
    *   Currently, the Boids algorithm is O(N²). For N < 50 drones, this is fine. If scaling to 500+ drones, implement a spatial hash grid or QuadTree to optimize neighbor lookups.
3.  **Adding Obstacle Avoidance:**
    *   Currently, drones ignore terrain height. To add this, modify the `updateDrones` loop to read the `terrainData` array at the drone's projected next position. If the height value is above a threshold, apply a strong repulsion vector.
