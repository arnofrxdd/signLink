import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useState } from "react";
import {
    Animated,
    Dimensions,
    Easing,
    StyleSheet,
    Text,
    TouchableOpacity,
    Vibration,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getVideoByLetter } from "../utils/videoLoader";
import { usePoints } from "./PointsContext";

const { width, height } = Dimensions.get("window");
const WORDS = ["BIRD", "CAT", "DOG", "STAR", "SIGN", "LINK"];
const BUBBLE_SIZE = 90;

type BubbleData = {
    id: number;
    letter: string;
    pos: Animated.ValueXY;
    scale: Animated.Value;
    opacity: Animated.Value;
    video: any;
};

const Bubble = ({ bubble, onPop }: { bubble: BubbleData, onPop: (b: BubbleData) => void }) => {
    const player = useVideoPlayer(bubble.video, (p) => {
        p.loop = true;
        p.play();
    });

    return (
        <Animated.View
            style={[
                styles.bubble,
                {
                    left: bubble.pos.x,
                    top: bubble.pos.y,
                    transform: [{ scale: bubble.scale }],
                    opacity: bubble.opacity
                }
            ]}
        >
            <TouchableOpacity activeOpacity={0.7} onPress={() => onPop(bubble)} style={styles.bubbleInner}>
                <VideoView
                    player={player}
                    style={styles.bubbleVideo}
                    contentFit="cover"
                    nativeControls={false}
                    allowsFullscreen={false}
                    allowsPictureInPicture={false}
                />
                <LinearGradient colors={["rgba(255,255,255,0.2)", "transparent"]} style={styles.bubbleGloss} />
            </TouchableOpacity>
        </Animated.View>
    );
};

export default function SignPopGame() {
    const router = useRouter();
    const { addPoints } = usePoints();
    const [gameState, setGameState] = useState<"IDLE" | "PLAYING" | "GAMEOVER">("IDLE");
    const [targetWord, setTargetWord] = useState("");
    const [currentIndex, setCurrentIndex] = useState(0);
    const [bubbles, setBubbles] = useState<BubbleData[]>([]);
    const [score, setScore] = useState(0);
    const [lives, setLives] = useState(3);

    const initRound = (word?: string) => {
        const nextWord = word || WORDS[Math.floor(Math.random() * WORDS.length)];
        setTargetWord(nextWord);
        setCurrentIndex(0);
        createBubbles(nextWord[0]);
    };

    const spawnSingleBubble = (letter: string, index: number) => {
        const startX = Math.random() * (width - BUBBLE_SIZE);
        const startY = height + 100;

        const pos = new Animated.ValueXY({ x: startX, y: startY });
        const scale = new Animated.Value(0);
        const opacity = new Animated.Value(1);

        const dateId = Date.now() + index + Math.random();

        Animated.parallel([
            Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: false }),
            Animated.timing(pos.y, {
                toValue: -200,
                duration: 5000 + Math.random() * 3000,
                easing: Easing.linear,
                useNativeDriver: false
            })
        ]).start(({ finished }) => {
            if (finished) {
                setBubbles(prev => {
                    const exists = prev.some(b => b.id === dateId);
                    if (!exists) return prev;

                    const filtered = prev.filter(b => b.id !== dateId);
                    // Respawn the bubble at the bottom
                    return [...filtered, spawnSingleBubble(letter, index)];
                });
            }
        });

        return { id: dateId, letter, pos, scale, opacity, video: getVideoByLetter(letter) };
    };

    const createBubbles = (correctLetter: string) => {
        const letters = [correctLetter];
        while (letters.length < 4) {
            const l = String.fromCharCode(65 + Math.floor(Math.random() * 26));
            if (!letters.includes(l)) letters.push(l);
        }
        letters.sort(() => Math.random() - 0.5);

        const newBubbles = letters.map((l, i) => spawnSingleBubble(l, i));
        setBubbles(newBubbles);
    };

    const handlePop = (bubble: BubbleData) => {
        if (gameState !== "PLAYING") return;

        if (bubble.letter === targetWord[currentIndex]) {
            Vibration.vibrate(50);
            setScore(s => s + 5);

            Animated.parallel([
                Animated.timing(bubble.scale, { toValue: 1.5, duration: 200, useNativeDriver: false }),
                Animated.timing(bubble.opacity, { toValue: 0, duration: 200, useNativeDriver: false })
            ]).start(() => {
                setBubbles([]);
                if (currentIndex === targetWord.length - 1) {
                    addPoints(25);
                    initRound();
                } else {
                    const nextIdx = currentIndex + 1;
                    setCurrentIndex(nextIdx);
                    createBubbles(targetWord[nextIdx]);
                }
            });
        } else {
            Vibration.vibrate(200);
            setLives(l => {
                if (l <= 1) {
                    setGameState("GAMEOVER");
                    return 0;
                }
                return l - 1;
            });

            Animated.sequence([
                Animated.timing(bubble.scale, { toValue: 0.8, duration: 100, useNativeDriver: false }),
                Animated.spring(bubble.scale, { toValue: 1, friction: 3, useNativeDriver: false })
            ]).start();
        }
    };

    const startGame = () => {
        setScore(0);
        setLives(3);
        setGameState("PLAYING");
        initRound();
    };

    if (gameState === "IDLE") {
        return (
            <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
                <View style={[styles.center, { paddingBottom: 100 }]}>
                    <View style={styles.heroShadow}>
                        <LinearGradient colors={["#ff44aa", "#9944ff"]} style={styles.iconCircle}>
                            <Ionicons name="apps-outline" size={80} color="#fff" />
                        </LinearGradient>
                    </View>
                    <Text style={styles.title}>Sign Pop</Text>
                    <Text style={styles.subtitle}>Catch the signs to spell the word!</Text>

                    <TouchableOpacity style={styles.mainBtn} onPress={startGame}>
                        <LinearGradient colors={["#ff44aa", "#9944ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btnInner}>
                            <Text style={styles.btnText}>PLAY NOW</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                        <Text style={styles.backBtnText}>Exit Game</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        );
    }

    if (gameState === "GAMEOVER") {
        return (
            <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
                <View style={styles.center}>
                    <Text style={styles.gameOverText}>Game Over!</Text>
                    <View style={styles.finalScoreCard}>
                        <Text style={styles.finalScoreLabel}>SCORE</Text>
                        <Text style={styles.finalScoreValue}>{score}</Text>
                    </View>

                    <TouchableOpacity style={styles.mainBtn} onPress={startGame}>
                        <LinearGradient colors={["#ff44aa", "#9944ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btnInner}>
                            <Text style={styles.btnText}>RETRY</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.backBtn} onPress={() => router.replace("/")}>
                        <Text style={styles.backBtnText}>Go Home</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        );
    }

    return (
        <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
            <SafeAreaView style={styles.headerSafe}>
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={() => setGameState("IDLE")} style={styles.exitBtn}>
                        <Ionicons name="close" size={24} color="#fff" />
                    </TouchableOpacity>

                    <View style={styles.headerStats}>
                        <View style={styles.statBadge}>
                            <Ionicons name="heart" size={18} color="#ff4466" />
                            <Text style={styles.statText}>{lives}</Text>
                        </View>
                        <View style={[styles.statBadge, { backgroundColor: "#ffcc00" }]}>
                            <Text style={[styles.statText, { color: "#000" }]}>⭐ {score}</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.targetContainer}>
                    <View style={styles.wordTarget}>
                        {targetWord.split("").map((char, i) => (
                            <View key={i} style={[styles.charContainer, i === currentIndex && styles.charCurrentContainer]}>
                                <Text style={[styles.charTarget, i < currentIndex && styles.charDone, i === currentIndex && styles.charCurrent]}>
                                    {char}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            </SafeAreaView>

            {bubbles.map(b => (
                <Bubble key={b.id} bubble={b} onPop={handlePop} />
            ))}
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 30 },
    heroShadow: { elevation: 20, shadowColor: "#ff44aa", shadowOpacity: 0.5, shadowRadius: 20, marginBottom: 20 },
    iconCircle: { width: 140, height: 140, borderRadius: 70, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 48, fontWeight: "900", color: "#fff", marginBottom: 10, letterSpacing: -1 },
    subtitle: { color: "rgba(255,255,255,0.5)", textAlign: "center", marginBottom: 40, fontSize: 16 },
    mainBtn: { width: "100%", height: 65, borderRadius: 32, overflow: "hidden" },
    btnInner: { flex: 1, justifyContent: "center", alignItems: "center" },
    btnText: { color: "#fff", fontSize: 18, fontWeight: "900", letterSpacing: 1 },
    backBtn: { marginTop: 25 },
    backBtnText: { color: "rgba(255,255,255,0.4)", fontWeight: "700" },

    gameOverText: { fontSize: 48, fontWeight: "900", color: "#fff", marginBottom: 30 },
    finalScoreCard: { backgroundColor: "rgba(255,255,255,0.05)", padding: 40, borderRadius: 40, alignItems: "center", width: "100%", marginBottom: 40, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
    finalScoreLabel: { color: "#ff44aa", fontWeight: "900", fontSize: 14, letterSpacing: 2, marginBottom: 10 },
    finalScoreValue: { color: "#fff", fontSize: 72, fontWeight: "900" },

    headerSafe: { paddingHorizontal: 20, paddingTop: 10, zIndex: 10 },
    headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    exitBtn: { width: 44, height: 44, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.1)", justifyContent: "center", alignItems: "center" },
    headerStats: { flexDirection: "row", gap: 10 },
    statBadge: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(0,0,0,0.3)", paddingHorizontal: 15, paddingVertical: 10, borderRadius: 15, gap: 8, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
    statText: { color: "#fff", fontWeight: "900", fontSize: 16 },

    targetContainer: { marginTop: 40, alignItems: "center" },
    wordTarget: { flexDirection: "row", gap: 10 },
    charContainer: { width: 45, height: 55, backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 12, justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
    charCurrentContainer: { borderColor: "#ff44aa", backgroundColor: "rgba(255,68,170,0.1)" },
    charTarget: { fontSize: 24, fontWeight: "900", color: "rgba(255,255,255,0.2)" },
    charDone: { color: "#44ffaa" },
    charCurrent: { color: "#ff44aa" },

    bubble: { position: "absolute", width: BUBBLE_SIZE, height: BUBBLE_SIZE, borderRadius: BUBBLE_SIZE / 2, elevation: 20, shadowColor: "#ff44aa", shadowOpacity: 0.3, shadowRadius: 15 },
    bubbleInner: { flex: 1, borderRadius: BUBBLE_SIZE / 2, overflow: "hidden", borderWidth: 2, borderColor: "rgba(255,255,255,0.4)" },
    bubbleVideo: { width: "100%", height: "100%" },
    bubbleGloss: { ...StyleSheet.absoluteFillObject },
});
