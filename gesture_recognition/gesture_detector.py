import cv2
import mediapipe as mp
import base64
import numpy as np
from flask import Flask
from flask_socketio import SocketIO, emit
from flask_cors import CORS
import time
import socket
from gestures import verify_target_gesture, identify_gesture

# --- Server Config ---
app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='eventlet', ping_timeout=10, ping_interval=5)

# --- AI Config ---
mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

@socketio.on('image')
def handle_image(data):
    try:
        image_data = data.get('image')
        target = data.get('target') # The specific letter the user is practicing
        
        # Decode Base64
        header, encoded = image_data.split(",", 1)
        data_bytes = base64.b64decode(encoded)
        nparr = np.frombuffer(data_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if frame is None:
            return

        # Process hand detection
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = hands.process(rgb_frame)
        
        is_correct = False
        detected = None
        landmarks_data = None
        
        if results.multi_hand_landmarks:
            landmarks = results.multi_hand_landmarks[0]
            
            # Prepare landmark data for client-side drawing
            landmarks_data = [{"x": lm.x, "y": lm.y} for lm in landmarks.landmark]
            
            if target:
                # LINEAR MODE: ONLY look for the target letter
                # This prevents 'A' from blocking 'E'
                is_correct = verify_target_gesture(landmarks, target)
                detected = target if is_correct else None
                
                # Console feedback
                status = "✅ MATCH" if is_correct else "⏳ WAITING"
                print(f"[{time.strftime('%H:%M:%S')}] FOCUS ON: {target} | Status: {status}")
            else:
                # FREE MODE (No target provided)
                detected = identify_gesture(landmarks)

        emit('response', {
            'detected': detected,
            'is_correct': is_correct,
            'target': target,
            'landmarks': landmarks_data
        })

    except Exception as e:
        print(f"Error: {e}")

if __name__ == '__main__':
    # Auto-detect IP
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('8.8.8.8', 1))
        local_ip = s.getsockname()[0]
    except:
        local_ip = '127.0.0.1'
    finally:
        s.close()

    print(f"\n" + "="*45)
    print(f"      SIGNLINK AI GESTURE ENGINE (OCD MODE)")
    print(f"  FOCUS: ONLY EVALUATING TARGET LETTER")
    print(f"  PC IP ADDRESS: {local_ip}")
    print(f"  PORT: 5000")
    print("="*45 + "\n")
    
    socketio.run(app, host='0.0.0.0', port=5000)
