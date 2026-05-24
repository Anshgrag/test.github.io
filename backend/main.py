import asyncio
import json
import math
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import cv2
import mediapipe as mp
import numpy as np

app = FastAPI(title="Gesture Controlled Physics Solar System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MediaPipe setup
mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=2,
    min_detection_confidence=0.7,
    min_tracking_confidence=0.7
)

connected_clients = []

def calculate_distance(p1, p2):
    return math.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2 + (p1.z - p2.z)**2)

def process_hand_data(hand_landmarks, handedness):
    # Get landmarks
    landmarks = hand_landmarks.landmark

    # Calculate center of palm
    x = landmarks[mp_hands.HandLandmark.WRIST].x
    y = landmarks[mp_hands.HandLandmark.WRIST].y
    z = landmarks[mp_hands.HandLandmark.WRIST].z

    # Calculate openness (distance from wrist to fingertips vs base to fingertips)
    wrist = landmarks[mp_hands.HandLandmark.WRIST]
    middle_tip = landmarks[mp_hands.HandLandmark.MIDDLE_FINGER_TIP]
    middle_mcp = landmarks[mp_hands.HandLandmark.MIDDLE_FINGER_MCP]

    dist_tip_wrist = calculate_distance(wrist, middle_tip)
    dist_mcp_wrist = calculate_distance(wrist, middle_mcp)

    # Normalize openness
    openness = min(1.0, max(0.0, (dist_tip_wrist / dist_mcp_wrist - 1.0) / 1.5))
    fist_strength = 1.0 - openness

    # Pinch detection (thumb tip to index tip)
    thumb_tip = landmarks[mp_hands.HandLandmark.THUMB_TIP]
    index_tip = landmarks[mp_hands.HandLandmark.INDEX_FINGER_TIP]
    pinch_dist = calculate_distance(thumb_tip, index_tip)
    is_pinching = pinch_dist < 0.05

    gesture_type = "none"
    if is_pinching:
        gesture_type = "pinch"
    elif openness > 0.8:
        gesture_type = "open"
    elif fist_strength > 0.8:
        gesture_type = "fist"

    return {
        "x": 1.0 - x, # Flip X for mirror effect
        "y": y,
        "z": z,
        "openness": openness,
        "fistStrength": fist_strength,
        "gestureType": gesture_type,
        "isPinching": is_pinching
    }

import time

def read_frame(cap):
    return cap.read()

async def webcam_loop():
    cap = cv2.VideoCapture(0)

    # Check if webcam is available
    if not cap.isOpened():
        print("Warning: Webcam not available. Falling back to exhibition mode only.")
        while True:
            # Broadcast idle state if no webcam
            if connected_clients:
                state = {"handDetected": False, "mode": "exhibition"}
                msg = json.dumps(state)
                for client in connected_clients:
                    try:
                        await client.send_text(msg)
                    except:
                        pass
            await asyncio.sleep(0.1)

    print("Webcam initialized. Starting gesture tracking...")

    prev_positions = {}
    last_detected_time = time.time()

    while True:
        success, image = await asyncio.to_thread(read_frame, cap)
        if not success:
            await asyncio.sleep(0.01)
            continue

        image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        image.flags.writeable = False
        results = hands.process(image)

        state = {
            "handDetected": False,
            "leftHand": None,
            "rightHand": None,
            "mode": "exhibition"
        }

        if results.multi_hand_landmarks:
            last_detected_time = time.time()
            state["handDetected"] = True
            state["mode"] = "interactive"
            for i, hand_landmarks in enumerate(results.multi_hand_landmarks):
                handedness_label = results.multi_handedness[i].classification[0].label
                hand_data = process_hand_data(hand_landmarks, handedness_label)

                # Calculate velocity
                hand_id = f"hand_{i}"
                if hand_id in prev_positions:
                    prev = prev_positions[hand_id]
                    vx = hand_data["x"] - prev["x"]
                    vy = hand_data["y"] - prev["y"]
                    vz = hand_data["z"] - prev["z"]
                    velocity = math.sqrt(vx**2 + vy**2 + vz**2)
                    hand_data["velocity"] = velocity
                else:
                    hand_data["velocity"] = 0.0

                prev_positions[hand_id] = {"x": hand_data["x"], "y": hand_data["y"], "z": hand_data["z"]}

                if handedness_label == "Left":
                    state["leftHand"] = hand_data
                else:
                    state["rightHand"] = hand_data

        # Inactivity timeout logic
        if time.time() - last_detected_time < 30.0:
            state["mode"] = "interactive"
        else:
            state["mode"] = "exhibition"

        if connected_clients:
            msg = json.dumps(state)
            # Send to all connected clients
            disconnected = []
            for client in connected_clients:
                try:
                    await client.send_text(msg)
                except Exception:
                    disconnected.append(client)

            for client in disconnected:
                connected_clients.remove(client)

        await asyncio.sleep(1/60) # Target ~60FPS for webcam processing

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(webcam_loop())

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    connected_clients.append(websocket)
    try:
        while True:
            # We don't expect much data from client, but keep connection alive
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        connected_clients.remove(websocket)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
