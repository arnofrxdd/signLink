import numpy as np

# =============================================================================
#  ASL Gesture Detection  —  rotation-robust, balanced precision
#
#  Design goals
#  ─────────────
#  1. Rotation-robust: use palm-local frame so tilted/rotated hands still work
#  2. Balanced: not so strict it only fires when perfectly posed, not so loose
#     that everything fires at once
#  3. Fewest possible conditions per letter — only the 2-3 most physically
#     distinctive features, with generous but differentiating thresholds
#
#  Palm-local frame
#  ─────────────────
#  finger_axis : wrist → middle-MCP  ("up" direction of the hand)
#  side_axis   : index-MCP → pinky-MCP  (across knuckles)
#  palm_normal : cross(finger_axis, side_axis)  (out of palm toward camera)
#
#  finger_extension(finger) ≈ 2.0  fully extended
#                            ≈ 1.0  half out
#                            ≈ 0.0  curled
#                            < 0.0  deeply curled / hooked
# =============================================================================

# ---------------------------------------------------------------------------
# Geometry primitives
# ---------------------------------------------------------------------------

def _v(a, b):
    return np.array([b.x-a.x, b.y-a.y, b.z-a.z], dtype=np.float32)

def _u(v):
    n = np.linalg.norm(v)
    return v/n if n > 1e-6 else v

def dist(a, b):
    return float(np.linalg.norm(_v(a, b)))

def _dot(a, b):
    return float(np.dot(a, b))

def palm_frame(lms):
    fax = _u(_v(lms[0], lms[9]))
    sr  = _u(_v(lms[5], lms[17]))
    sax = _u(sr - _dot(sr, fax)*fax)
    pnm = _u(np.cross(fax, sax))
    return fax, sax, pnm

def proj(lms, a, b, axis):
    """Projection of vector (a→b) onto unit axis vector."""
    return _dot(_v(lms[a], lms[b]), axis)

# ---------------------------------------------------------------------------
# Per-finger extension score  (palm-local, scale-normalised)
# Score ≈ 2 = fully extended | ≈ 0 = curled | < 0 = hooked past PIP
# ---------------------------------------------------------------------------

_FLMS = {          # (tip, pip, mcp)
    "index":  (8,  6,  5),
    "middle": (12, 10,  9),
    "ring":   (16, 14, 13),
    "pinky":  (20, 18, 17),
}

def ext(lms, fax, name):
    tip, pip, mcp = _FLMS[name]
    scale = dist(lms[mcp], lms[pip])
    if scale < 1e-6:
        return 0.0
    return proj(lms, mcp, tip, fax) / scale

def extended(lms, fax, name, thr=1.2):
    return ext(lms, fax, name) > thr

def curled(lms, fax, name, thr=0.7):
    return ext(lms, fax, name) < thr

def hooked(lms, fax, name):
    """Tip projects LESS than PIP along finger_axis = tip bent back past PIP."""
    tip, pip, mcp = _FLMS[name]
    return proj(lms, mcp, tip, fax) < proj(lms, mcp, pip, fax) * 0.75

def all_ext(lms, fax, names, thr=1.2):
    return all(extended(lms, fax, n, thr) for n in names)

def all_cur(lms, fax, names, thr=0.7):
    return all(curled(lms, fax, n, thr) for n in names)

# Hand scale = wrist to middle-MCP distance (used for normalising distances)
def hscale(lms):
    return max(dist(lms[0], lms[9]), 1e-6)


# =============================================================================
#  Detectors  A → Z
#
#  Philosophy for the fist cluster (A / E / M / N / S / T):
#  All five are fists — the ONLY differentiator is thumb position.
#  We use 2-3 simple distance/projection checks on the thumb, nothing else.
#  Thresholds are expressed as multiples of hscale() so they work for any
#  hand size and at any rotation.
# =============================================================================

def detect_A(lms):
    """Fist. Thumb UP alongside index side, NOT crossing over knuckles.
    The distinguishing feature vs S/T: thumb sits beside the hand, not across it.
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    fist = all_cur(lms, fax, ("index","middle","ring","pinky"), thr=0.75)

    # Thumb tip beside index MCP — not too far away, not over knuckles
    thumb_beside = dist(lms[4], lms[5]) < s * 0.75

    # Thumb NOT close to any fingertip (not S which wraps over them)
    not_over = dist(lms[4], lms[8]) > s * 0.45

    # Thumb points somewhat upward along hand axis
    thumb_up = proj(lms, 0, 4, fax) > s * 0.1

    return fist and thumb_beside and not_over and thumb_up


def detect_B(lms):
    """All four fingers fully extended, thumb tucked across palm."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    four_up = all_ext(lms, fax, ("index","middle","ring","pinky"), thr=1.3)
    thumb_in = dist(lms[4], lms[9]) < s * 0.65

    return four_up and thumb_in


def detect_C(lms):
    """All fingers gently curved in open arc, thumb openly separated from fingertips."""
    fax, sax, pnm = palm_frame(lms)

    scores = [ext(lms, fax, n) for n in ("index","middle","ring","pinky")]
    curved_arc = all(0.4 < sc < 1.5 for sc in scores)

    # Key: thumb openly away from index AND pinky (open arc shape)
    s = hscale(lms)
    open_gap = dist(lms[4], lms[8]) > s * 0.60
    wide     = dist(lms[4], lms[20]) > s * 0.80

    return curved_arc and open_gap and wide


def detect_D(lms):
    """Index pointing up, thumb tip touches middle fingertip, others curled."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_up  = extended(lms, fax, "index", thr=1.1)
    rest_in = all_cur(lms, fax, ("middle","ring","pinky"), thr=0.8)
    # Thumb touches middle tip — the defining circle shape
    thumb_touch = dist(lms[4], lms[12]) < s * 0.55

    return idx_up and rest_in and thumb_touch


def detect_E(lms):
    """All four fingertips hooked past their PIP joints. Thumb tucked under.
    The ONLY letter where all four tips are hooked simultaneously.
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    all_hooks = all(hooked(lms, fax, n) for n in ("index","middle","ring","pinky"))
    # Thumb close to the finger pads (tucked under)
    thumb_under = dist(lms[4], lms[10]) < s * 0.85

    return all_hooks and thumb_under


def detect_F(lms):
    """Index+thumb pinch; middle/ring/pinky extended up."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    pinch     = dist(lms[4], lms[8]) < s * 0.40
    three_up  = all_ext(lms, fax, ("middle","ring","pinky"), thr=1.1)

    return pinch and three_up


def detect_G(lms):
    """Index + thumb point sideways (horizontally). Others curled.
    Distinguishes from L: index aims SIDEWAYS not upward along hand axis.
    """
    fax, sax, pnm = palm_frame(lms)

    idx_along = proj(lms, 5, 8, fax)          # how much index points "up"
    idx_side  = abs(proj(lms, 5, 8, sax))     # how much index points sideways
    sideways  = idx_side > abs(idx_along) * 0.7   # more sideways than up

    idx_ext   = ext(lms, fax, "index") > 0.7
    rest_in   = all_cur(lms, fax, ("middle","ring","pinky"), thr=0.8)
    s = hscale(lms)
    thumb_out = dist(lms[4], lms[5]) > s * 0.40

    return idx_ext and rest_in and thumb_out and sideways


def detect_H(lms):
    """Index + middle extended roughly together sideways. Ring+pinky curled."""
    fax, sax, pnm = palm_frame(lms)

    idx_e = extended(lms, fax, "index",  thr=0.9)
    mid_e = extended(lms, fax, "middle", thr=0.9)
    rest  = all_cur(lms, fax, ("ring","pinky"), thr=0.8)

    # Both tips at similar projection depth (parallel)
    ip = proj(lms, 0, 8,  fax)
    mp = proj(lms, 0, 12, fax)
    s  = hscale(lms)
    parallel = abs(ip - mp) < s * 0.5

    return idx_e and mid_e and rest and parallel


def detect_I(lms):
    """Only pinky extended. Thumb tucked close (not spread like J/Y)."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    pink_up  = extended(lms, fax, "pinky", thr=1.1)
    rest_in  = all_cur(lms, fax, ("index","middle","ring"), thr=0.75)
    thumb_in = dist(lms[4], lms[5]) < s * 0.55

    return pink_up and rest_in and thumb_in


def detect_J(lms):
    """Pinky up + thumb spread out. Static approximation of motion letter."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    pink_up   = extended(lms, fax, "pinky", thr=1.1)
    rest_in   = all_cur(lms, fax, ("index","middle","ring"), thr=0.75)
    thumb_out = dist(lms[4], lms[5]) > s * 0.45

    return pink_up and rest_in and thumb_out


def detect_K(lms):
    """Index + middle up; index projects noticeably further than middle."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e = extended(lms, fax, "index",  thr=1.0)
    mid_e = extended(lms, fax, "middle", thr=1.0)
    rest  = all_cur(lms, fax, ("ring","pinky"), thr=0.75)

    # Index tip further "up" than middle tip in palm frame
    ip = proj(lms, 0, 8,  fax)
    mp = proj(lms, 0, 12, fax)
    index_higher = (ip - mp) > s * 0.10

    return idx_e and mid_e and rest and index_higher


def detect_L(lms):
    """Index points up along hand axis, thumb spreads wide to the side."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e  = extended(lms, fax, "index", thr=1.1)
    rest   = all_cur(lms, fax, ("middle","ring","pinky"), thr=0.75)

    # Wide L angle — thumb tip far from index tip
    thumb_wide = dist(lms[4], lms[8]) > s * 0.65

    # Index is more vertical than sideways
    idx_up   = proj(lms, 5, 8, fax)
    idx_side = abs(proj(lms, 5, 8, sax))
    vert_dom = idx_up > idx_side * 0.6

    return idx_e and rest and thumb_wide and vert_dom


def detect_M(lms):
    """Fist. Index + middle + ring all fold over tucked thumb.
    The three finger TIPS are all close to the thumb IP joint (lms[3]).
    Ring tip also folds over — this is what separates M from N.
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    fist = all_cur(lms, fax, ("index","middle","ring","pinky"), thr=0.85)

    # All three tips close to the thumb knuckle area
    idx_fold  = dist(lms[8],  lms[3]) < s * 1.0
    mid_fold  = dist(lms[12], lms[3]) < s * 1.0
    ring_fold = dist(lms[16], lms[3]) < s * 1.1   # ring slightly further is OK

    # Thumb tucked under — close to middle base
    thumb_in = dist(lms[4], lms[9]) < s * 0.80

    return fist and idx_fold and mid_fold and ring_fold and thumb_in


def detect_N(lms):
    """Fist. Index + middle fold over tucked thumb. Ring tip does NOT fold over.
    This is M minus the ring finger drape.
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    fist = all_cur(lms, fax, ("index","middle","ring","pinky"), thr=0.85)

    # Index and middle tips fold over toward the thumb knuckle
    idx_fold = dist(lms[8],  lms[3]) < s * 1.0
    mid_fold = dist(lms[12], lms[3]) < s * 1.0

    # Ring tip is NOT folded over — it's further from thumb IP than index/middle
    ring_not_fold = dist(lms[16], lms[3]) > s * 0.85

    # Thumb tucked under
    thumb_in = dist(lms[4], lms[9]) < s * 0.80

    return fist and idx_fold and mid_fold and ring_not_fold and thumb_in


def detect_O(lms):
    """Closed circle — thumb tip pinches tightly to index+middle tips."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    # Tight pinch
    tight = dist(lms[4], lms[8]) < s * 0.45

    # All fingers moderately curved (not extended)
    scores = [ext(lms, fax, n) for n in ("index","middle","ring","pinky")]
    curved = all(sc < 1.2 for sc in scores)

    # Thumb-pinky span is narrow (circle closed, not open like C)
    narrow = dist(lms[4], lms[20]) < s * 1.0

    return tight and curved and narrow


def detect_P(lms):
    """K shape but hand pointing downward — middle tip hangs below index tip."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e = extended(lms, fax, "index",  thr=0.9)
    mid_e = extended(lms, fax, "middle", thr=0.8)
    rest  = all_cur(lms, fax, ("ring","pinky"), thr=0.80)

    # Pointing down in world space — middle tip globally lower than index
    mid_lower = lms[12].y > lms[8].y + 0.01

    return idx_e and mid_e and rest and mid_lower


def detect_Q(lms):
    """G shape but index+thumb aim downward."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e  = ext(lms, fax, "index") > 0.7
    rest   = all_cur(lms, fax, ("middle","ring","pinky"), thr=0.80)
    t_out  = dist(lms[4], lms[5]) > s * 0.35

    # Index tip hangs below its own MCP in world space
    pointing_down = lms[8].y > lms[5].y + 0.01

    return idx_e and rest and t_out and pointing_down


def detect_R(lms):
    """Index + middle crossed — tips very close to each other."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e = extended(lms, fax, "index",  thr=0.9)
    mid_e = extended(lms, fax, "middle", thr=0.9)
    rest  = all_cur(lms, fax, ("ring","pinky"), thr=0.75)

    # Tips close AND overlapping horizontally (crossed, not just together like U)
    tips_close = dist(lms[8], lms[12]) < s * 0.35
    crossed    = abs(lms[8].x - lms[12].x) < 0.05

    return idx_e and mid_e and rest and tips_close and crossed


def detect_S(lms):
    """Fist. Thumb wraps across the FRONT of all knuckles.

    The single most reliable feature of S:
      The thumb tip is close to ALL of index-tip, middle-tip, AND ring-tip
      simultaneously — it's draped across the whole front of the fist.
    vs A: in A thumb is only close to index MCP (beside, not across all)
    vs T: in T thumb is between index+middle bases, far from ring tip
    vs N/M: in those, fingers drape over thumb; in S, thumb drapes over fingers
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    fist = all_cur(lms, fax, ("index","middle","ring","pinky"), thr=0.75)

    # Thumb draped across: close to index, middle AND ring knuckle area
    near_idx  = dist(lms[4], lms[8])  < s * 0.85
    near_mid  = dist(lms[4], lms[12]) < s * 0.90
    near_ring = dist(lms[4], lms[16]) < s * 1.00

    return fist and near_idx and near_mid and near_ring


def detect_T(lms):
    """Fist. Thumb pokes UP between index and middle finger bases.

    The single most reliable feature of T:
      Thumb tip is close to index PIP (lms[6]) — it's nestled between
      the index and middle lower joints.
    vs S: in S thumb tip is close to ALL fingertips (draped across front)
          in T thumb tip is close to index PIP but NOT to ring tip
    vs A: in A thumb is beside the fist, not tucked between fingers
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    fist = all_cur(lms, fax, ("index","middle","ring","pinky"), thr=0.75)

    # Thumb tip nestled between index PIP and middle MCP
    near_idx_pip = dist(lms[4], lms[6]) < s * 0.65
    near_mid_mcp = dist(lms[4], lms[9]) < s * 0.70

    # NOT draped all the way to ring (that's S)
    not_S = dist(lms[4], lms[16]) > s * 0.65

    return fist and near_idx_pip and near_mid_mcp and not_S


def detect_U(lms):
    """Index + middle extended together (tips close). Ring+pinky curled."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e = extended(lms, fax, "index",  thr=1.1)
    mid_e = extended(lms, fax, "middle", thr=1.1)
    rest  = all_cur(lms, fax, ("ring","pinky"), thr=0.75)

    # Tips close together (together, not spread like V)
    tips_close = dist(lms[8], lms[12]) < s * 0.50

    return idx_e and mid_e and rest and tips_close


def detect_V(lms):
    """Index + middle spread apart. Ring+pinky curled."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e = extended(lms, fax, "index",  thr=1.1)
    mid_e = extended(lms, fax, "middle", thr=1.1)
    rest  = all_cur(lms, fax, ("ring","pinky"), thr=0.75)

    tips_spread = dist(lms[8], lms[12]) > s * 0.40

    return idx_e and mid_e and rest and tips_spread


def detect_W(lms):
    """Index + middle + ring extended and spread. Pinky curled."""
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e  = extended(lms, fax, "index",  thr=1.1)
    mid_e  = extended(lms, fax, "middle", thr=1.1)
    ring_e = extended(lms, fax, "ring",   thr=1.0)
    pink_in = curled(lms, fax, "pinky", thr=0.85)

    spread = (dist(lms[8],  lms[12]) > s * 0.20 and
              dist(lms[12], lms[16]) > s * 0.20)

    return idx_e and mid_e and ring_e and pink_in and spread


def detect_X(lms):
    """Index finger hooked (tip bends back past PIP). Others loosely curled.
    The hook is uniquely detected via tip_behind_pip in the palm-local frame.
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    # The hook: index tip projects LESS than index PIP along finger_axis
    idx_hooked = hooked(lms, fax, "index")

    # Index PIP is raised (the whole finger is up, not flat in a fist)
    pip_raised = proj(lms, 0, 6, fax) > s * 0.35

    # Other fingers loosely curled
    others_in = all_cur(lms, fax, ("middle","ring","pinky"), thr=0.80)

    # Index extension is mid-range (not fully extended)
    idx_sc = ext(lms, fax, "index")
    mid_range = 0.2 < idx_sc < 1.1

    return idx_hooked and pip_raised and others_in and mid_range


def detect_Y(lms):
    """Pinky + thumb both extended/spread wide (shaka). Middle three curled.
    Y is the hang-loose / shaka sign.
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    pink_up  = extended(lms, fax, "pinky", thr=1.0)
    rest_in  = all_cur(lms, fax, ("index","middle","ring"), thr=0.75)

    # Thumb spread away from the hand — key distinguisher
    thumb_out  = dist(lms[4], lms[5]) > s * 0.42

    # Thumb and pinky spread wide apart
    spread = dist(lms[4], lms[20]) > s * 0.70

    return pink_up and rest_in and thumb_out and spread


def detect_Z(lms):
    """Index extended upward (vertically), others curled, thumb loosely tucked.
    Static approximation of motion letter.
    Differs from L: thumb NOT spread wide.
    Differs from G: index points up not sideways.
    Differs from D: thumb NOT touching middle tip.
    """
    fax, sax, pnm = palm_frame(lms)
    s = hscale(lms)

    idx_e   = extended(lms, fax, "index", thr=1.1)
    rest_in = all_cur(lms, fax, ("middle","ring","pinky"), thr=0.75)

    # Index points more upward than sideways
    idx_up   = proj(lms, 5, 8, fax)
    idx_side = abs(proj(lms, 5, 8, sax))
    vert     = idx_up > idx_side * 0.7

    # Thumb NOT spread wide (not L)
    not_L = dist(lms[4], lms[8]) < s * 0.80

    return idx_e and rest_in and vert and not_L


# =============================================================================
#  Registry & dispatch
# =============================================================================

GESTURE_MAP = {
    "A": detect_A, "B": detect_B, "C": detect_C, "D": detect_D, "E": detect_E,
    "F": detect_F, "G": detect_G, "H": detect_H, "I": detect_I, "J": detect_J,
    "K": detect_K, "L": detect_L, "M": detect_M, "N": detect_N, "O": detect_O,
    "P": detect_P, "Q": detect_Q, "R": detect_R, "S": detect_S, "T": detect_T,
    "U": detect_U, "V": detect_V, "W": detect_W, "X": detect_X, "Y": detect_Y,
    "Z": detect_Z,
}

# Check most-distinctive / least-ambiguous first.
# The fist cluster (A/E/M/N/S/T) is last — they're all fists so we try
# everything more distinctive first, then fall through to the fist logic.
PRIORITY_ORDER = [
    "B",   # all 4 fingers fully extended — most distinctive
    "W",   # 3-finger fan
    "V",   # 2-finger spread
    "U",   # 2-finger together
    "R",   # 2-finger crossed
    "K",   # index+middle, index higher
    "H",   # index+middle parallel
    "L",   # index up + wide thumb
    "Y",   # pinky+thumb shaka
    "F",   # pinch + 3 up
    "D",   # index up + thumb-middle touch
    "X",   # hooked index
    "P",   # K pointing down
    "Q",   # G pointing down
    "G",   # index+thumb sideways
    "I",   # pinky only, thumb in
    "J",   # pinky + thumb out
    "Z",   # index up, thumb tucked
    "O",   # tight pinch circle
    "C",   # open curved arc
    "E",   # all tips hooked  ← before fist cluster
    "M",   # fist: 3 fingers over thumb
    "N",   # fist: 2 fingers over thumb
    "T",   # fist: thumb between index+middle bases
    "S",   # fist: thumb across all knuckles
    "A",   # plain fist — last resort
]


def verify_target_gesture(hand_landmarks, target):
    """Return True if the hand currently matches the target letter."""
    if not target or target not in GESTURE_MAP:
        return False
    return bool(GESTURE_MAP[target](hand_landmarks.landmark))


def identify_gesture(hand_landmarks):
    """Return the best-matching ASL letter, or None if nothing matches."""
    lms = hand_landmarks.landmark
    for name in PRIORITY_ORDER:
        if GESTURE_MAP[name](lms):
            return name
    return None