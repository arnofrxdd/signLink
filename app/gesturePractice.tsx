import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    Dimensions,
    ActivityIndicator,
    Modal,
    ScrollView,
    Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { io, Socket } from "socket.io-client";
import { Svg, Circle, Line } from "react-native-svg";
import { getVideoByLetter } from "../utils/videoLoader";

const { width } = Dimensions.get("window");

// Hand skeleton connections (MediaPipe index mapping)
const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4], // thumb
    [0, 5], [5, 6], [6, 7], [7, 8], // index
    [5, 9], [9, 10], [10, 11], [11, 12], // middle
    [9, 13], [13, 14], [14, 15], [15, 16], // ring
    [13, 17], [17, 18], [18, 19], [19, 20], // pinky
    [0, 17], [5, 9], [9, 13], [13, 17] // palm base connections
];

export default function GesturePractice() {
    const router = useRouter();
    const [permission, requestPermission] = useCameraPermissions();
    
    const hostUri = Constants.expoConfig?.hostUri;
    const detectedIp = hostUri ? hostUri.split(":")[0] : "";
    
    const [serverIp, setServerIp] = useState(detectedIp);
    const [connected, setConnected] = useState(false);
    const [status, setStatus] = useState("Searching for PC...");
    
    const [mode, setMode] = useState<'linear' | 'manual'>('linear');
    const [showMenu, setShowMenu] = useState(false);
    const [showSkeleton, setShowSkeleton] = useState(true);
    const [cameraLayout, setCameraLayout] = useState({ w: 0, h: 0 });

    const steps = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"];
    const [currentIdx, setCurrentIdx] = useState(0); 
    const target = steps[currentIdx];

    const [isCorrect, setIsCorrect] = useState(false);
    const [holdProgress, setHoldProgress] = useState(0);
    const [showHint, setShowHint] = useState(false);
    const [landmarks, setLandmarks] = useState<any[] | null>(null);
    
    const socketRef = useRef<Socket | null>(null);
    const cameraRef = useRef<any>(null);
    const isProcessing = useRef(false);
    const missCount = useRef(0);
    const MAX_MISSES = 1;

    // Video Player
    const hintVideo = getVideoByLetter(target);
    const player = useVideoPlayer(hintVideo, (p) => {
        p.loop = true;
    });

    useEffect(() => {
        if (showHint) player.play();
        else player.pause();
    }, [showHint, target]);

    useEffect(() => {
        if (detectedIp) connectToServer(detectedIp);
        else setStatus("Enter PC IP manually");
    }, [detectedIp]);

    const connectToServer = (ip?: string) => {
        if (socketRef.current) socketRef.current.disconnect();
        const url = `http://${ip || serverIp}:5000`;
        
        socketRef.current = io(url, { transports: ["websocket"], timeout: 5000 });

        socketRef.current.on("connect", () => {
            setConnected(true);
            setServerIp(ip || serverIp);
            setStatus("Connected");
        });

        socketRef.current.on("connect_error", () => {
            setConnected(false);
            setStatus("Connection Error");
        });

        socketRef.current.on("response", (data) => {
            setLandmarks(data.landmarks);
            
            if (data.is_correct) {
                missCount.current = 0;
                setIsCorrect(true);
                setHoldProgress((prev) => (prev >= 100 ? 100 : prev + 34));
            } else {
                missCount.current += 1;
                if (missCount.current >= MAX_MISSES) {
                    setIsCorrect(false);
                    setHoldProgress(0);
                }
            }
            isProcessing.current = false;
        });
    };

    const handleNext = () => {
        if (mode === 'linear' && currentIdx < steps.length - 1) {
            setCurrentIdx(currentIdx + 1);
            resetState();
        } else if (mode === 'manual') {
            setShowMenu(true);
        } else {
            router.back();
        }
    };

    const resetState = () => {
        setIsCorrect(false);
        setHoldProgress(0);
        missCount.current = 0;
        setLandmarks(null);
    };

    const selectFromMenu = (idx: number) => {
        setCurrentIdx(idx);
        setMode('manual');
        setShowMenu(false);
        resetState();
    };

    useEffect(() => {
        let interval: any;
        if (connected) {
            interval = setInterval(async () => {
                if (cameraRef.current && !isProcessing.current && holdProgress < 100) {
                    isProcessing.current = true;
                    try {
                        const photo = await cameraRef.current.takePictureAsync({
                            base64: true,
                            quality: 0.1, 
                            scale: 0.25,
                        });
                        socketRef.current?.emit("image", {
                            image: `data:image/jpeg;base64,${photo.base64}`,
                            target: target
                        });
                    } catch (e) {
                        isProcessing.current = false;
                    }
                }
            }, 150);
        }
        return () => clearInterval(interval);
    }, [connected, target, holdProgress]);

    const renderSkeleton = () => {
        if (!showSkeleton || !landmarks || landmarks.length === 0 || cameraLayout.w === 0) return null;

        const { w, h } = cameraLayout;

        return (
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
                <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
                    {/* Connections */}
                    {HAND_CONNECTIONS.map(([p1, p2], idx) => {
                        const start = landmarks[p1];
                        const end = landmarks[p2];
                        if (!start || !end) return null;
                        
                        // Flip X coordinate for front camera mirroring
                        const x1 = (1 - start.x) * w;
                        const y1 = start.y * h;
                        const x2 = (1 - end.x) * w;
                        const y2 = end.y * h;

                        return (
                            <Line
                                key={`line-${idx}`}
                                x1={x1}
                                y1={y1}
                                x2={x2}
                                y2={y2}
                                stroke="#ff44aa"
                                strokeWidth="3"
                                strokeLinecap="round"
                                opacity="0.8"
                            />
                        );
                    })}
                    {/* Landmarks */}
                    {landmarks.map((lm, idx) => {
                        const cx = (1 - lm.x) * w;
                        const cy = lm.y * h;
                        const isTip = [4, 8, 12, 16, 20].includes(idx);
                        
                        return (
                            <Circle
                                key={`point-${idx}`}
                                cx={cx}
                                cy={cy}
                                r={isTip ? "5" : "3"}
                                fill={isTip ? "#fff" : "#ff44aa"}
                                stroke="#fff"
                                strokeWidth={isTip ? "1.5" : "0"}
                            />
                        );
                    })}
                </Svg>
            </View>
        );
    };

    return (
        <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
            <SafeAreaView style={styles.headerSafe}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtnCircle}>
                        <Ionicons name="close" size={24} color="#ff44aa" />
                    </TouchableOpacity>
                    
                    <View style={styles.headerInfo}>
                        <Text style={styles.headerTitle}>{mode === 'linear' ? "Linear Course" : "Study Mode"}</Text>
                        <Text style={styles.statusText}>{status}</Text>
                    </View>

                    <TouchableOpacity style={styles.menuIconBtn} onPress={() => setShowMenu(true)}>
                        <Ionicons name="grid-outline" size={28} color="#ff44aa" />
                        <Text style={styles.menuIconText}>Menu</Text>
                    </TouchableOpacity>
                </View>
                
                <View style={styles.subHeader}>
                    <View>
                        <Text style={styles.targetLetter}>Letter: {target}</Text>
                        <View style={styles.toggleRow}>
                            <Text style={styles.toggleText}>Skeletal View</Text>
                            <Switch
                                value={showSkeleton}
                                onValueChange={setShowSkeleton}
                                trackColor={{ false: "#333", true: "#ff44aa" }}
                                thumbColor={showSkeleton ? "#fff" : "#666"}
                                style={{ transform: [{ scaleX: .7 }, { scaleY: .7 }] }}
                            />
                        </View>
                    </View>
                    <TouchableOpacity style={styles.hintBtnSmall} onPress={() => setShowHint(true)}>
                        <Ionicons name="bulb" size={20} color="#ffcc00" />
                        <Text style={styles.hintBtnTextSmall}>Hint</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            <View 
                style={styles.cameraFrame} 
                onLayout={(e) => {
                    const { width, height } = e.nativeEvent.layout;
                    setCameraLayout({ w: width, h: height });
                }}
            >
                <CameraView style={StyleSheet.absoluteFill} facing="front" ref={cameraRef} />
                
                {renderSkeleton()}

                {holdProgress > 0 && holdProgress < 100 && (
                    <View style={styles.progressOverlay}>
                        <View style={styles.progressCircle}>
                            <Text style={styles.progressText}>{Math.ceil((100 - holdProgress) / 33.4)}s</Text>
                        </View>
                        <Text style={styles.statusMsg}>Great! Hold for {Math.ceil((100 - holdProgress) / 33.4)}s...</Text>
                    </View>
                )}

                {holdProgress >= 100 && (
                    <View style={styles.successOverlay}>
                        <Ionicons name="checkmark-circle" size={120} color="#fff" />
                        <Text style={styles.successMsg}>Perfect!</Text>
                    </View>
                )}

                {!connected && (
                    <View style={styles.loadingOverlay}>
                        <ActivityIndicator size="large" color="#ff44aa" />
                        <Text style={styles.loadingText}>Connecting to Server...</Text>
                        <TouchableOpacity style={styles.retryBtn} onPress={() => connectToServer()}>
                            <Text style={styles.retryBtnText}>Retry</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            <View style={styles.footer}>
                {holdProgress >= 100 ? (
                    <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
                        <Text style={styles.nextBtnText}>
                            {mode === 'manual' ? "Back to Menu" : currentIdx < steps.length - 1 ? `Next: '${steps[currentIdx+1]}'` : "Finish"}
                        </Text>
                        <Ionicons name="arrow-forward-circle" size={32} color="#fff" />
                    </TouchableOpacity>
                ) : (
                    <View style={styles.instructionCard}>
                        <Text style={styles.instructionMain}>Sign the letter '{target}'</Text>
                        <Text style={styles.instructionSub}>Keep it inside the frame</Text>
                    </View>
                )}
            </View>

            {/* Letter Menu Modal */}
            <Modal visible={showMenu} transparent animationType="slide">
                <View style={styles.menuModalBg}>
                    <View style={styles.menuModalContent}>
                        <View style={styles.menuHeader}>
                            <Text style={styles.menuTitle}>Choose a Sign</Text>
                            <TouchableOpacity onPress={() => setShowMenu(false)}>
                                <Ionicons name="close-circle" size={32} color="rgba(255,255,255,0.3)" />
                            </TouchableOpacity>
                        </View>
                        
                        <ScrollView contentContainerStyle={styles.menuGrid} showsVerticalScrollIndicator={false}>
                            <TouchableOpacity 
                                style={[styles.modeToggle, mode === 'linear' && styles.modeActive]}
                                onPress={() => { setMode('linear'); setShowMenu(false); }}
                            >
                                <Ionicons name="infinite" size={24} color={mode === 'linear' ? "#fff" : "#ff44aa"} />
                                <Text style={[styles.modeToggleText, mode === 'linear' && styles.modeActiveText]}>Resume linear Course</Text>
                            </TouchableOpacity>

                            <View style={styles.alphabetGrid}>
                                {steps.map((letter, idx) => (
                                    <TouchableOpacity 
                                        key={letter} 
                                        style={[styles.letterBtn, target === letter && styles.letterBtnActive]} 
                                        onPress={() => selectFromMenu(idx)}
                                    >
                                        <Text style={[styles.letterBtnText, target === letter && styles.letterBtnActiveText]}>{letter}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* Hint Modal */}
            <Modal visible={showHint} transparent animationType="fade">
                <View style={styles.modalBg}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Instruction for '{target}'</Text>
                        <View style={styles.hintVideoContainer}>
                            <VideoView player={player} style={styles.hintVideo} contentFit="contain" />
                        </View>
                        <TouchableOpacity style={styles.closeModalBtn} onPress={() => setShowHint(false)}>
                            <Text style={styles.closeModalBtnText}>Done</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerSafe: { paddingHorizontal: 20 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    backBtnCircle: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center' },
    headerInfo: { alignItems: 'center' },
    headerTitle: { color: "#fff", fontSize: 18, fontWeight: "900" },
    statusText: { color: "#ff44aa", fontSize: 11, fontWeight: 'bold' },
    menuIconBtn: { alignItems: 'center' },
    menuIconText: { color: '#ff44aa', fontSize: 10, fontWeight: 'bold' },
    
    subHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10, paddingHorizontal: 10 },
    targetLetter: { color: '#fff', fontSize: 26, fontWeight: '900' },
    toggleRow: { flexDirection: 'row', alignItems: 'center', marginTop: -2 },
    toggleText: { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 'bold', marginRight: 5 },
    hintBtnSmall: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 20, gap: 5 },
    hintBtnTextSmall: { color: '#fff', fontSize: 15, fontWeight: '700' },

    cameraFrame: {
        flex: 1, marginHorizontal: 15, borderRadius: 40,
        overflow: 'hidden', borderWidth: 3, borderColor: 'rgba(255,255,255,0.15)',
        backgroundColor: '#000', elevation: 20, shadowColor: '#ff44aa', shadowOpacity: 0.2, shadowRadius: 10
    },
    
    progressOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.2)', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 40 },
    progressCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#28a745', elevation: 10 },
    progressText: { fontSize: 20, fontWeight: '900', color: '#000' },
    statusMsg: { color: '#fff', fontWeight: 'bold', fontSize: 18, marginTop: 10, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
    
    successOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(40,167,69,0.5)', justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 50 },
    successMsg: { color: '#fff', fontWeight: 'bold', fontSize: 24, marginTop: 15, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
    
    loadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center' },
    loadingText: { color: '#fff', marginTop: 20, fontSize: 16 },
    retryBtn: { marginTop: 20, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10, backgroundColor: 'rgba(255,68,170,0.2)' },
    retryBtnText: { color: '#ff44aa', fontWeight: 'bold' },

    footer: { padding: 25, height: 140, justifyContent: 'center' },
    instructionCard: { backgroundColor: 'rgba(255,255,255,0.05)', padding: 18, borderRadius: 30, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    instructionMain: { color: '#fff', fontSize: 22, fontWeight: '900' },
    instructionSub: { color: 'rgba(255,255,255,0.4)', fontSize: 14, marginTop: 4 },
    
    nextBtn: { backgroundColor: '#28a745', flexDirection: 'row', padding: 20, borderRadius: 30, justifyContent: 'center', alignItems: 'center', gap: 15, elevation: 5 },
    nextBtnText: { color: '#fff', fontSize: 22, fontWeight: '900' },

    menuModalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'flex-end' },
    menuModalContent: { height: '80%', backgroundColor: '#1a0033', borderTopLeftRadius: 50, borderTopRightRadius: 50, padding: 30, borderTopWidth: 2, borderTopColor: 'rgba(255,68,170,0.3)' },
    menuHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
    menuTitle: { color: '#fff', fontSize: 28, fontWeight: '900' },
    menuGrid: { paddingBottom: 60 },
    modeToggle: { flexDirection: 'row', alignItems: 'center', gap: 15, padding: 22, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.05)', marginBottom: 25 },
    modeActive: { backgroundColor: '#ff44aa' },
    modeToggleText: { color: '#ff44aa', fontSize: 20, fontWeight: '700' },
    modeActiveText: { color: '#fff' },
    alphabetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
    letterBtn: { width: width * 0.19, height: width * 0.19, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)' },
    letterBtnActive: { backgroundColor: '#ff44aa', borderColor: '#fff', elevation: 10 },
    letterBtnText: { color: '#fff', fontSize: 26, fontWeight: '900' },
    letterBtnActiveText: { color: '#fff' },

    modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center' },
    modalContent: { width: width * 0.9, backgroundColor: '#1a0033', borderRadius: 45, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    modalTitle: { color: '#fff', fontSize: 26, fontWeight: '900', marginBottom: 25 },
    hintVideoContainer: { width: '100%', aspectRatio: 1, borderRadius: 35, overflow: 'hidden', backgroundColor: '#000', borderWidth: 2, borderColor: 'rgba(255,255,255,0.05)' },
    hintVideo: { width: '100%', height: '100%' },
    closeModalBtn: { backgroundColor: '#ff44aa', marginTop: 30, width: '100%', paddingVertical: 18, borderRadius: 25, alignItems: 'center', elevation: 5 },
    closeModalBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 20 },
});
