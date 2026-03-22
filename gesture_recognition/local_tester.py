import cv2
import mediapipe as mp
from gestures import verify_target_gesture, GESTURE_MAP

# Initialize MediaPipe
mp_hands = mp.solutions.hands
mp_draw = mp.solutions.drawing_utils
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

# Start Video Capture
cap = cv2.VideoCapture(0)

print("\n" + "="*50)
print("      GESTURE ENGINE - LOCAL PC TESTER")
print("  Status: Running (PC Webcam Focus Mode)")
print("  Letters Available: A to Z")
print("  Controls:")
print("    - Press any letter key (A-Z) to set the Target")
print("    - Press 'ESC' to exit")
print("="*50 + "\n")

# Default target
target_letter = "A"

while cap.isOpened():
    success, frame = cap.read()
    if not success:
        continue

    # Mirror frame for intuitive feel
    frame = cv2.flip(frame, 1)
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    
    results = hands.process(rgb_frame)
    status_text = "WAITING..."
    status_color = (0, 165, 255) # Orange

    if results.multi_hand_landmarks:
        for hand_landmarks in results.multi_hand_landmarks:
            mp_draw.draw_landmarks(frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)
            
            # Use the strict FOCUS MODE
            is_match = verify_target_gesture(hand_landmarks, target_letter)
            
            if is_match:
                status_text = "MATCH !!!"
                status_color = (0, 255, 0) # Green

    # Display UI on video frame
    cv2.rectangle(frame, (10, 10), (450, 100), (0, 0, 0), -1)
    
    cv2.putText(frame, f"Focus Target: {target_letter}", (20, 45), 
                cv2.FONT_HERSHEY_SIMPLEX, 1, (255, 255, 255), 2)
                
    cv2.putText(frame, f"Status: {status_text}", (20, 85), 
                cv2.FONT_HERSHEY_SIMPLEX, 1, status_color, 2)

    cv2.putText(frame, "Press Keys (A-Z) to change topic, 'ESC' to quit", (10, frame.shape[0] - 20), 
                cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)

    cv2.imshow('SignLink PC Trainer', frame)

    # Key Controls
    key = cv2.waitKey(5) & 0xFF
    if key == 27: # Only ESC to quit
        break
    
    # Handle typing A-T to change targets
    char_pressed = chr(key).upper()
    if char_pressed in GESTURE_MAP:
        target_letter = char_pressed
        print(f"Target changed to: {target_letter}")

cap.release()
cv2.destroyAllWindows()
