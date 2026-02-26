# HIVE: Act 2 Hardware Integration
## Product Requirements Document (PRD) & Developer Handoff

### 1. Overview
**Objective:** Upgrade the "Act 2: Inside the Hardware" section of the HIVE application from a randomized simulation to a live, plug-and-play telemetry dashboard. This will allow physical ESP32 microcontrollers equipped with real sensors to stream data directly into the web interface.

**Target Audience:** Hardware Engineers writing the ESP32 firmware, and Frontend/Full-Stack Engineers building the data bridge.

### 2. Architecture
The system will use a **Pub/Sub architecture** to decouple the hardware from the frontend.
1. **Hardware (ESP32):** Reads sensor data and publishes JSON payloads to an MQTT broker over WiFi.
2. **Broker/Bridge:** An MQTT broker (e.g., Mosquitto) or a Node.js WebSocket server that bridges MQTT to WebSockets.
3. **Frontend (React):** Connects to the WebSocket/MQTT-over-WS, subscribes to topics, and updates the Act 2 UI in real-time.

---

### 3. Data Contracts & Payloads (The "Plug and Play" Spec)

All hardware modules must emit JSON payloads at their specified frequencies. The frontend will listen to specific topics based on the active tab.

#### A. Scout (LiDAR)
*   **Topic:** `hive/telemetry/scout`
*   **Frequency:** ~60Hz (or batched at 10Hz for web performance)
*   **Payload:**
    ```json
    {
      "drone_id": "scout-01",
      "sensor": "VL53L0X",
      "reading": {
        "distance_mm": 142,
        "status": "valid" // or "out_of_range"
      },
      "timestamp": 1708891234567
    }
    ```

#### B. Relay (LoRa Radio)
*   **Topic:** `hive/telemetry/relay`
*   **Frequency:** 2Hz
*   **Payload:**
    ```json
    {
      "drone_id": "relay-01",
      "sensor": "SX1276",
      "reading": {
        "rssi_dbm": -68,
        "snr": 9.2,
        "connected_nodes": 4
      },
      "timestamp": 1708891234567
    }
    ```

#### C. Edge Node (Processing)
*   **Topic:** `hive/telemetry/edge`
*   **Frequency:** 5Hz
*   **Payload:**
    ```json
    {
      "drone_id": "edge-01",
      "sensor": "SD_CARD_NPU",
      "reading": {
        "queue_depth_packets": 12,
        "inference_latency_ms": 14.5,
        "cpu_temp_c": 45.2
      },
      "timestamp": 1708891234567
    }
    ```

#### D. Anchor (360° Sweep)
*   **Topic:** `hive/telemetry/anchor`
*   **Frequency:** 10Hz (streaming current angle and distance)
*   **Payload:**
    ```json
    {
      "drone_id": "anchor-01",
      "sensor": "360_ARRAY",
      "reading": {
        "current_angle_deg": 185,
        "distance_mm": 4500
      },
      "timestamp": 1708891234567
    }
    ```

---

### 4. Frontend Implementation Guide (Handoff)

#### Step 1: Create a Telemetry Hook
Create a custom React hook (`useHardwareTelemetry`) that manages the WebSocket connection and state.

```typescript
// Suggested Hook Signature
interface TelemetryData {
  scout: number; // distance_mm
  relay: number; // rssi_dbm
  edge: number;  // queue_depth_packets
  anchor: number; // current_angle_deg
  isConnected: boolean;
}

function useHardwareTelemetry(wsUrl: string): TelemetryData {
  // 1. Initialize WebSocket
  // 2. Listen for messages
  // 3. Parse JSON and update state based on topic/drone_id
  // 4. Return latest readings and connection status
}
```

#### Step 2: Update `Hardware.tsx`
Modify the existing `Hardware.tsx` component to consume this hook instead of using `setInterval` and `Math.random()`.

**Key UI Changes Required:**
1.  **Connection Status Indicator:** Add a "Live / Disconnected / Simulated" pill near the section header.
2.  **Fallback Mode:** If `isConnected` is false, automatically fall back to the existing `Math.random()` simulation so the portfolio piece remains interactive when hardware is turned off.
3.  **Dynamic Bounds:** Ensure the UI progress bars scale correctly based on the incoming data (e.g., mapping RSSI from -120 to -30 dBm to a 0-100% width).

#### Step 3: Visual Polish for Live Data
*   **Smoothing:** Raw hardware data can be jittery. Apply a simple CSS `transition: width 0.1s linear` to the progress bars, or use a lerp (linear interpolation) function in React to smooth the numbers.
*   **Activity LED:** Flash the `.live-dot` (the green pulsing dot in the UI) specifically when a new packet arrives, rather than a continuous CSS pulse.

---

### 5. Hardware Setup (For the Embedded Engineer)

To build the "Plug and Play" physical unit:
1.  **Microcontroller:** ESP32 (NodeMCU or similar).
2.  **Sensors:**
    *   1x VL53L0X Time-of-Flight sensor (I2C).
    *   1x Potentiometer (to simulate RSSI/Queue depth if real LoRa/SD modules aren't available for the demo rig).
    *   1x Servo + VL53L0X (for the Anchor sweep simulation).
3.  **Firmware:**
    *   Connect to a local WiFi network.
    *   Connect to a public/local MQTT broker (e.g., `test.mosquitto.org` or a local Raspberry Pi).
    *   Publish JSON strings to the topics defined in Section 3.

### 6. Success Criteria
*   The web UI instantly reflects changes when a hand is placed in front of the physical LiDAR sensor.
*   The UI gracefully degrades to simulated data if the WebSocket connection drops.
*   Latency from physical action to UI update is < 100ms.
