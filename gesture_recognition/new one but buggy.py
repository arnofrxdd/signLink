import numpy as np

def get_distance(p1, p2):
    """Calculate Euclidean distance between two MediaPipe landmarks."""
    return np.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2 + (p1.z - p2.z)**2)

def get_finger_ratio(lms, tip, pip, wrist=0):
    """Returns ratio of tip-wrist distance to pip-wrist distance."""
    d_tip = get_distance(lms[tip], lms[wrist])
    d_pip = get_distance(lms[pip], lms[wrist])
    if d_pip == 0:
        return 0
    return d_tip / d_pip

def is_finger_extended(lms, tip, pip, wrist=0, threshold=1.0):
    """Returns True if the finger is extended (tip farther from wrist than pip)."""
    return get_finger_ratio(lms, tip, pip, wrist) > threshold

def is_finger_curled(lms, tip, pip, wrist=0, threshold=0.95):
    """Returns True if the finger is curled/closed."""
    return get_finger_ratio(lms, tip, pip, wrist) < threshold

def fingers_extended(lms, fingers, threshold=1.0):
    """Check if all given fingers are extended. fingers = list of (tip, pip) tuples."""
    return all(is_finger_extended(lms, tip, pip, threshold=threshold) for tip, pip in fingers)

def fingers_curled(lms, fingers, threshold=0.95):
    """Check if all given fingers are curled. fingers = list of (tip, pip) tuples."""
    return all(is_finger_curled(lms, tip, pip, threshold=threshold) for tip, pip in fingers)

# Landmark index shortcuts
INDEX  = (8, 6)
MIDDLE = (12, 10)
RING   = (16, 14)
PINKY  = (20, 18)
ALL_FINGERS = [INDEX, MIDDLE, RING, PINKY]

# --- Gesture Functions ---

def detect_A(lms):
    """ASL 'A': Fist with thumb resting alongside (not tucked under)."""
    fist = fingers_curled(lms, ALL_FINGERS, threshold=0.9)
    # Thumb tip is beside the index finger, not touching other fingertips
    thumb_out = lms[4].x < lms[3].x  # thumb somewhat to the side (right hand)
    return fist

def detect_B(lms):
    """ASL 'B': All fingers extended flat, thumb tucked across palm."""
    extended = fingers_extended(lms, ALL_FINGERS, threshold=1.05)
    thumb_tucked = get_distance(lms[4], lms[9]) < 0.15
    return extended and thumb_tucked

def detect_C(lms):
    """ASL 'C': All fingers curved forming a 'C' shape."""
    ratios = [get_finger_ratio(lms, tip, pip) for tip, pip in ALL_FINGERS]
    curved = all(0.6 <= r <= 1.25 for r in ratios)
    thumb_index_gap = get_distance(lms[4], lms[8])
    return curved and thumb_index_gap > 0.07

def detect_D(lms):
    """ASL 'D': Index finger up, others curled, thumb touches middle finger."""
    index_up = is_finger_extended(lms, 8, 6, threshold=1.0)
    others = fingers_curled(lms, [MIDDLE, RING, PINKY], threshold=0.95)
    thumb_touch = get_distance(lms[4], lms[12]) < 0.15
    return index_up and others and thumb_touch

def detect_E(lms):
    """ASL 'E': All fingers curled down, thumb tucked beneath."""
    curled = fingers_curled(lms, ALL_FINGERS, threshold=0.85)
    thumb_tucked = (get_distance(lms[4], lms[10]) < 0.2 or
                    get_distance(lms[4], lms[14]) < 0.2)
    return curled and thumb_tucked

def detect_F(lms):
    """ASL 'F': Thumb and index touch in circle, middle/ring/pinky extended."""
    tip_gap = get_distance(lms[4], lms[8])
    others = fingers_extended(lms, [MIDDLE, RING, PINKY], threshold=0.9)
    return tip_gap < 0.1 and others

def detect_G(lms):
    """ASL 'G': Index and thumb point sideways (gun shape), others curled."""
    index_up = is_finger_extended(lms, 8, 6, threshold=0.9)
    thumb_out = get_distance(lms[4], lms[5]) > 0.08
    others = fingers_curled(lms, [MIDDLE, RING, PINKY], threshold=1.0)
    return index_up and thumb_out and others

def detect_H(lms):
    """ASL 'H': Index and middle extended sideways, others curled."""
    index_up  = is_finger_extended(lms, 8, 6, threshold=0.9)
    middle_up = is_finger_extended(lms, 12, 10, threshold=0.9)
    others = fingers_curled(lms, [RING, PINKY], threshold=1.0)
    # Fingers roughly parallel (tips at similar height)
    parallel = abs(lms[8].y - lms[12].y) < 0.08
    return index_up and middle_up and others and parallel

def detect_I(lms):
    """ASL 'I': Only pinky extended."""
    pinky_up = is_finger_extended(lms, 20, 18, threshold=1.0)
    others = fingers_curled(lms, [INDEX, MIDDLE, RING], threshold=0.95)
    return pinky_up and others

def detect_J(lms):
    """ASL 'J': Like I but with thumb extended (motion letter — static approximation)."""
    return detect_I(lms) and get_distance(lms[4], lms[5]) > 0.1

def detect_K(lms):
    """ASL 'K': Index and middle up with thumb between them, others closed."""
    index_up  = is_finger_extended(lms, 8, 6, threshold=0.9)
    middle_up = is_finger_extended(lms, 12, 10, threshold=0.9)
    others = fingers_curled(lms, [RING, PINKY], threshold=0.95)
    thumb_between = get_distance(lms[4], lms[9]) < 0.25
    # K distinguishes from H by fingers NOT being parallel — index higher
    not_parallel = lms[8].y < lms[12].y - 0.02
    return index_up and middle_up and others and thumb_between and not_parallel

def detect_L(lms):
    """ASL 'L': Index up, thumb out to side, others curled."""
    index_up  = is_finger_extended(lms, 8, 6, threshold=0.95)
    thumb_out = get_distance(lms[4], lms[8]) > 0.12
    others = fingers_curled(lms, [MIDDLE, RING, PINKY], threshold=0.95)
    return index_up and thumb_out and others

def detect_M(lms):
    """ASL 'M': Three fingers (index/middle/ring) folded over tucked thumb."""
    # Fingers are curled but the fist is slightly looser than 'A'
    ratios = [get_finger_ratio(lms, tip, pip) for tip, pip in ALL_FINGERS]
    fist_like = all(r < 1.05 for r in ratios)
    # Three fingers visible above thumb — ring noticeably lower than index
    three_over = (lms[8].y > lms[5].y and
                  lms[12].y > lms[9].y and
                  lms[16].y > lms[13].y)
    pinky_curled = is_finger_curled(lms, 20, 18, threshold=1.0)
    return fist_like and three_over and pinky_curled

def detect_N(lms):
    """ASL 'N': Two fingers (index/middle) folded over tucked thumb."""
    ratios = [get_finger_ratio(lms, tip, pip) for tip, pip in ALL_FINGERS]
    fist_like = all(r < 1.05 for r in ratios)
    two_over = (lms[8].y > lms[5].y and lms[12].y > lms[9].y)
    ring_pinky_curled = fingers_curled(lms, [RING, PINKY], threshold=1.0)
    return fist_like and two_over and ring_pinky_curled

def detect_O(lms):
    """ASL 'O': All fingers curved, thumb tip meets index/middle tips."""
    thumb_index  = get_distance(lms[4], lms[8])
    thumb_middle = get_distance(lms[4], lms[12])
    ratios = [get_finger_ratio(lms, tip, pip) for tip, pip in ALL_FINGERS]
    curved = all(r < 1.15 for r in ratios)
    return thumb_index < 0.15 and thumb_middle < 0.18 and curved

def detect_P(lms):
    """ASL 'P': K shape pointing downward/forward."""
    index_up  = is_finger_extended(lms, 8, 6, threshold=0.85)
    middle_up = is_finger_extended(lms, 12, 10, threshold=0.8)
    others = fingers_curled(lms, [RING, PINKY], threshold=1.05)
    # Hand pointing down: middle tip lower than index tip in image space
    pointing_down = lms[12].y > lms[8].y
    return index_up and middle_up and others and pointing_down

def detect_Q(lms):
    """ASL 'Q': G shape but pointing downward."""
    index_ratio = get_finger_ratio(lms, 8, 6)
    thumb_dist  = get_distance(lms[4], lms[5])
    others = fingers_curled(lms, [MIDDLE, RING, PINKY], threshold=1.0)
    pointing_down = lms[8].y > lms[5].y
    return index_ratio > 0.85 and thumb_dist > 0.08 and others and pointing_down

def detect_R(lms):
    """ASL 'R': Index and middle crossed, others curled."""
    index_up  = is_finger_extended(lms, 8, 6, threshold=0.9)
    middle_up = is_finger_extended(lms, 12, 10, threshold=0.9)
    others = fingers_curled(lms, [RING, PINKY], threshold=1.0)
    tips_close = get_distance(lms[8], lms[12]) < 0.08
    return index_up and middle_up and others and tips_close

def detect_S(lms):
    """ASL 'S': Fist with thumb wrapped across front of fingers."""
    curled = fingers_curled(lms, ALL_FINGERS, threshold=1.05)
    # Thumb crosses over — tip is near index/middle knuckles
    thumb_over = (get_distance(lms[4], lms[8]) < 0.2 and
                  get_distance(lms[4], lms[12]) < 0.2)
    return curled and thumb_over

def detect_T(lms):
    """ASL 'T': Fist with thumb tucked between index and middle finger."""
    curled = fingers_curled(lms, ALL_FINGERS, threshold=1.05)
    # Thumb tip near index base/knuckle
    thumb_between = get_distance(lms[4], lms[6]) < 0.18
    return curled and thumb_between

def detect_U(lms):
    """ASL 'U': Index and middle together and up, others curled."""
    index_up  = is_finger_extended(lms, 8, 6, threshold=0.95)
    middle_up = is_finger_extended(lms, 12, 10, threshold=0.95)
    others = fingers_curled(lms, [RING, PINKY], threshold=0.95)
    tips_close = get_distance(lms[8], lms[12]) < 0.06
    # Distinguish from R: fingers NOT crossed (tips not overlapping horizontally)
    not_crossed = abs(lms[8].x - lms[12].x) < 0.05
    return index_up and middle_up and others and tips_close and not_crossed

def detect_V(lms):
    """ASL 'V': Index and middle extended in V shape (spread apart), others curled."""
    index_up  = is_finger_extended(lms, 8, 6, threshold=0.95)
    middle_up = is_finger_extended(lms, 12, 10, threshold=0.95)
    others = fingers_curled(lms, [RING, PINKY], threshold=0.95)
    # Distinguish from U: tips are spread apart
    tips_spread = get_distance(lms[8], lms[12]) > 0.06
    return index_up and middle_up and others and tips_spread

def detect_W(lms):
    """ASL 'W': Index, middle, and ring extended (spread), pinky and thumb down."""
    index_up  = is_finger_extended(lms, 8, 6,  threshold=0.95)
    middle_up = is_finger_extended(lms, 12, 10, threshold=0.95)
    ring_up   = is_finger_extended(lms, 16, 14, threshold=0.95)
    pinky_curled = is_finger_curled(lms, 20, 18, threshold=1.0)
    # All three tips spread out
    spread = (get_distance(lms[8], lms[12]) > 0.04 and
              get_distance(lms[12], lms[16]) > 0.04)
    return index_up and middle_up and ring_up and pinky_curled and spread

def detect_X(lms):
    """ASL 'X': Index finger hooked/bent, others curled."""
    # Index is partially extended but tip hooks back (tip closer to palm than pip)
    index_ratio = get_finger_ratio(lms, 8, 6)
    index_hooked = 0.5 < index_ratio < 0.95
    others = fingers_curled(lms, [MIDDLE, RING, PINKY], threshold=0.95)
    return index_hooked and others

def detect_Y(lms):
    """ASL 'Y': Pinky and thumb extended, others curled."""
    pinky_up  = is_finger_extended(lms, 20, 18, threshold=1.0)
    thumb_out = get_distance(lms[4], lms[5]) > 0.1
    others = fingers_curled(lms, [INDEX, MIDDLE, RING], threshold=0.95)
    # Thumb and pinky spread wide
    thumb_pinky_dist = get_distance(lms[4], lms[20])
    spread = thumb_pinky_dist > 0.15
    return pinky_up and thumb_out and others and spread

def detect_Z(lms):
    """ASL 'Z': Index extended, traces a Z — static approximation."""
    # Z is a motion letter. Static: index up, others curled, thumb tucked
    index_up = is_finger_extended(lms, 8, 6, threshold=0.9)
    others = fingers_curled(lms, [MIDDLE, RING, PINKY], threshold=0.95)
    thumb_tucked = get_distance(lms[4], lms[9]) < 0.2
    return index_up and others and thumb_tucked

# --- Registry ---
GESTURE_MAP = {
    "A": detect_A, "B": detect_B, "C": detect_C, "D": detect_D, "E": detect_E,
    "F": detect_F, "G": detect_G, "H": detect_H, "I": detect_I, "J": detect_J,
    "K": detect_K, "L": detect_L, "M": detect_M, "N": detect_N, "O": detect_O,
    "P": detect_P, "Q": detect_Q, "R": detect_R, "S": detect_S, "T": detect_T,
    "U": detect_U, "V": detect_V, "W": detect_W, "X": detect_X, "Y": detect_Y,
    "Z": detect_Z,
}

# Priority order: more specific / harder-to-confuse gestures first.
# Gestures with more distinctive landmarks go before looser/overlapping ones.
PRIORITY_ORDER = [
    "B",  # flat palm — very distinct
    "W",  # 3-finger spread
    "V",  # 2-finger spread
    "U",  # 2-finger together (before R)
    "R",  # 2-finger crossed
    "L",  # index + thumb L
    "Y",  # pinky + thumb
    "K",  # index + middle, angled
    "H",  # index + middle, parallel
    "F",  # thumb-index circle + 3 up
    "D",  # index up + thumb-middle touch
    "P",  # K pointing down
    "Q",  # G pointing down
    "G",  # index + thumb sideways
    "I",  # pinky only
    "J",  # pinky + thumb out
    "X",  # hooked index
    "Z",  # index up + thumb tucked (motion — static approx)
    "O",  # full circle
    "C",  # curved C
    "E",  # tight curl + thumb tucked
    "M",  # 3-finger over thumb
    "N",  # 2-finger over thumb
    "S",  # fist + thumb over fingers
    "T",  # fist + thumb between index/middle
    "A",  # plain fist (least specific — last)
]

def verify_target_gesture(hand_landmarks, target):
    """Check if the current hand pose matches a specific target letter."""
    if not target or target not in GESTURE_MAP:
        return False
    lms = hand_landmarks.landmark
    return bool(GESTURE_MAP[target](lms))

def identify_gesture(hand_landmarks):
    """Identify the ASL letter from current hand landmarks, or None."""
    lms = hand_landmarks.landmark
    for name in PRIORITY_ORDER:
        if GESTURE_MAP[name](lms):
            return name
    return None