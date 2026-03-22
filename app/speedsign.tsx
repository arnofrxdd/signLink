import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    Dimensions,
    StyleSheet,
    Text,
    TouchableOpacity,
    Vibration,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { alphabetVideoMap } from "../utils/videoLoader";
import { usePoints } from "./PointsContext";

const { width, height } = Dimensions.get("window");

const wordsList = [
    { word: "PLEASE", video: require("../words/please.mp4") },
    { word: "BAD", video: require("../words/bad.mp4") },
    { word: "BEST", video: require("../words/best.mp4") },
    { word: "HELLO", video: require("../words/hello.mp4") },
    { word: "BYE", video: require("../words/bye.mp4") },
    { word: "CAMERA", video: require("../words/camera.mp4") },
];

const allSigns = [
    ...Object.entries(alphabetVideoMap).map(([letter, video]) => ({ label: letter, video })),
    ...wordsList.map(item => ({ label: item.word, video: item.video }))
];

export default function SpeedSignGame() {
    const router = useRouter();
    const { addPoints } = usePoints();
    const [gameState, setGameState] = useState<"IDLE" | "PLAYING" | "GAMEOVER">("IDLE");
    const [timeLeft, setTimeLeft] = useState(30);
    const [score, setScore] = useState(0);
    const [combo, setCombo] = useState(0);
    const [currentSign, setCurrentSign] = useState<any>(null);
    const [options, setOptions] = useState<string[]>([]);
    const [feedback, setFeedback] = useState<{ type: "CORRECT" | "WRONG", val: string } | null>(null);

    // Animations
    const shakeAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(1)).current;
    const timerScale = useRef(new Animated.Value(1)).current;
    const comboScale = useRef(new Animated.Value(1)).current;

    const player = useVideoPlayer(currentSign?.video, (p) => {
        p.loop = true;
        p.play();
    });

    const startNewGame = () => {
        setScore(0);
        setCombo(0);
        setTimeLeft(30);
        setGameState("PLAYING");
        generateQuestion();
    };

    const generateQuestion = () => {
        const correct = allSigns[Math.floor(Math.random() * allSigns.length)];
        setCurrentSign(correct);
        const distractors = allSigns
            .filter(s => s.label !== correct.label)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3)
            .map(s => s.label);
        setOptions([correct.label, ...distractors].sort(() => Math.random() - 0.5));
        setFeedback(null);
        fadeAnim.setValue(0);
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
        player.replace(correct.video);
        player.play();
    };

    useEffect(() => {
        let timer: any;
        if (gameState === "PLAYING" && timeLeft > 0) {
            timer = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 5) {
                        Animated.sequence([
                            Animated.timing(timerScale, { toValue: 1.2, duration: 200, useNativeDriver: true }),
                            Animated.timing(timerScale, { toValue: 1, duration: 200, useNativeDriver: true }),
                        ]).start();
                    }
                    return prev - 1;
                });
            }, 1000);
        } else if (timeLeft === 0 && gameState === "PLAYING") {
            setGameState("GAMEOVER");
        }
        return () => clearInterval(timer);
    }, [gameState, timeLeft]);

    const handleAnswer = (answer: string) => {
        if (feedback || gameState !== "PLAYING") return;

        if (answer === currentSign.label) {
            setFeedback({ type: "CORRECT", val: answer });
            const comboBonus = Math.floor(combo / 5);
            const pointsEarned = 5 + comboBonus;
            setScore(prev => prev + 1);
            setCombo(prev => prev + 1);
            setTimeLeft(prev => Math.min(prev + 2, 60));
            addPoints(pointsEarned);

            Animated.sequence([
                Animated.timing(comboScale, { toValue: 1.5, duration: 100, useNativeDriver: true }),
                Animated.spring(comboScale, { toValue: 1, friction: 4, useNativeDriver: true }),
            ]).start();

            setTimeout(generateQuestion, 400);
        } else {
            Vibration.vibrate(100);
            setFeedback({ type: "WRONG", val: answer });
            setCombo(0);
            setTimeLeft(prev => Math.max(prev - 5, 0));

            Animated.sequence([
                Animated.timing(shakeAnim, { toValue: 15, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: -15, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: 15, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
            ]).start(() => setTimeout(generateQuestion, 500));
        }
    };

    if (gameState === "IDLE") {
        return (
            <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
                <View style={[styles.center, { paddingBottom: 100 }]}>
                    <View style={styles.heroIconContainer}>
                        <LinearGradient colors={["#ff44aa", "#9944ff"]} style={styles.heroGradient}>
                            <Ionicons name="flash" size={80} color="#fff" />
                        </LinearGradient>
                    </View>
                    <Text style={styles.title}>Speed Sign</Text>
                    <Text style={styles.subtitle}>Identify signs rapidly to stay in the game!</Text>

                    <View style={styles.rulesContainer}>
                        <View style={styles.ruleItem}>
                            <Ionicons name="add-circle" size={20} color="#44ffaa" />
                            <Text style={styles.ruleText}>Correct answer: +2s & points</Text>
                        </View>
                        <View style={styles.ruleItem}>
                            <Ionicons name="remove-circle" size={20} color="#ff4466" />
                            <Text style={styles.ruleText}>Wrong answer: -5s & reset combo</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.premiumBtn} onPress={startNewGame}>
                        <LinearGradient colors={["#ff44aa", "#9944ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btnGradient}>
                            <Text style={styles.startBtnText}>START CHALLENGE</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
                        <Text style={styles.backLinkText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        );
    }

    if (gameState === "GAMEOVER") {
        return (
            <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
                <View style={styles.center}>
                    <Text style={styles.gameOverTitle}>Time's Up!</Text>

                    <View style={styles.statsGrid}>
                        <View style={styles.statCard}>
                            <Text style={styles.statLabel}>SCORE</Text>
                            <Text style={styles.statValue}>{score}</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statLabel}>COMBO</Text>
                            <Text style={styles.statValue}>{combo}</Text>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.premiumBtn} onPress={startNewGame}>
                        <LinearGradient colors={["#ff44aa", "#9944ff"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btnGradient}>
                            <Text style={styles.startBtnText}>RETRY</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.backLink} onPress={() => router.replace("/")}>
                        <Text style={styles.backLinkText}>Exit to Home</Text>
                    </TouchableOpacity>
                </View>
            </LinearGradient>
        );
    }

    return (
        <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
            <SafeAreaView style={styles.headerSafe}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => setGameState("IDLE")} style={styles.closeBtn}>
                        <Ionicons name="close" size={28} color="#fff" />
                    </TouchableOpacity>

                    <View style={styles.headerMain}>
                        <Animated.View style={[styles.timerBadge, { transform: [{ scale: timerScale }] }]}>
                            <Ionicons name="timer-outline" size={20} color={timeLeft <= 5 ? "#ff4466" : "#44ffaa"} />
                            <Text style={[styles.timerText, timeLeft <= 5 && { color: "#ff4466" }]}>{timeLeft}s</Text>
                        </Animated.View>

                        <View style={styles.scoreBadge}>
                            <Text style={styles.scoreLabel}>SC:</Text>
                            <Text style={styles.scoreValue}>{score}</Text>
                        </View>
                    </View>
                </View>

                {combo > 1 && (
                    <Animated.View style={[styles.comboContainer, { transform: [{ scale: comboScale }] }]}>
                        <Text style={styles.comboText}>{combo}x COMBO!</Text>
                    </Animated.View>
                )}
            </SafeAreaView>

            <Animated.View style={[styles.gameArea, { transform: [{ translateX: shakeAnim }], opacity: fadeAnim }]}>
                <View style={styles.videoGlass}>
                    <VideoView
                        player={player}
                        style={styles.video}
                        contentFit="cover"
                        nativeControls={false}
                        allowsFullscreen={false}
                        allowsPictureInPicture={false}
                    />
                    <LinearGradient colors={["transparent", "rgba(0,0,0,0.5)"]} style={styles.videoOverlay} />
                </View>

                <View style={styles.optionsWrapper}>
                    {options.map((opt, idx) => {
                        const isCorrect = feedback?.type === "CORRECT" && feedback.val === opt;
                        const isWrong = feedback?.type === "WRONG" && feedback.val === opt;

                        return (
                            <TouchableOpacity
                                key={idx}
                                style={[
                                    styles.optionBtn,
                                    isCorrect && styles.correctBtn,
                                    isWrong && styles.wrongBtn
                                ]}
                                onPress={() => handleAnswer(opt)}
                                disabled={!!feedback}
                            >
                                <Text style={[styles.optionText, (isCorrect || isWrong) && { color: "#fff" }]}>{opt}</Text>
                                {isCorrect && <Ionicons name="checkmark-circle" size={20} color="#fff" style={styles.optionIcon} />}
                                {isWrong && <Ionicons name="close-circle" size={20} color="#fff" style={styles.optionIcon} />}
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </Animated.View>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 20 },
    heroIconContainer: { marginBottom: 30, elevation: 20, shadowColor: "#ff44aa", shadowOpacity: 0.5, shadowRadius: 20 },
    heroGradient: { width: 140, height: 140, borderRadius: 70, justifyContent: "center", alignItems: "center" },
    title: { fontSize: 42, fontWeight: "900", color: "#fff", marginBottom: 10, letterSpacing: -1 },
    subtitle: { color: "rgba(255,255,255,0.6)", marginBottom: 30, textAlign: "center", fontSize: 16, maxWidth: "80%" },
    rulesContainer: { backgroundColor: "rgba(255,255,255,0.05)", padding: 20, borderRadius: 25, width: "100%", marginBottom: 40 },
    ruleItem: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
    ruleText: { color: "#fff", marginLeft: 10, fontWeight: "600" },
    premiumBtn: { width: "100%", height: 65, borderRadius: 20, overflow: "hidden" },
    btnGradient: { flex: 1, justifyContent: "center", alignItems: "center" },
    startBtnText: { color: "#fff", fontWeight: "900", fontSize: 18, letterSpacing: 1 },
    backLink: { marginTop: 25 },
    backLinkText: { color: "rgba(255,255,255,0.4)", fontWeight: "700" },

    gameOverTitle: { fontSize: 48, fontWeight: "900", color: "#fff", marginBottom: 40 },
    statsGrid: { flexDirection: "row", gap: 20, marginBottom: 40 },
    statCard: { backgroundColor: "rgba(255,255,255,0.05)", padding: 25, borderRadius: 25, alignItems: "center", minWidth: 140 },
    statLabel: { color: "rgba(255,255,255,0.4)", fontWeight: "800", fontSize: 12, marginBottom: 5 },
    statValue: { color: "#fff", fontSize: 32, fontWeight: "900" },

    headerSafe: { paddingHorizontal: 20, paddingTop: 10 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    closeBtn: { width: 45, height: 45, borderRadius: 15, backgroundColor: "rgba(255,255,255,0.1)", justifyContent: "center", alignItems: "center" },
    headerMain: { flexDirection: "row", gap: 12 },
    timerBadge: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(0,0,0,0.3)", paddingHorizontal: 15, paddingVertical: 10, borderRadius: 15, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
    timerText: { color: "#44ffaa", fontWeight: "900", marginLeft: 8, fontSize: 18 },
    scoreBadge: { flexDirection: "row", alignItems: "center", backgroundColor: "#ff44aa", paddingHorizontal: 15, borderRadius: 15 },
    scoreLabel: { color: "rgba(255,255,255,0.7)", fontWeight: "800", fontSize: 12, marginRight: 5 },
    scoreValue: { color: "#fff", fontWeight: "900", fontSize: 18 },

    comboContainer: { position: "absolute", top: 80, right: 20, backgroundColor: "#ffcc00", paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10, elevation: 10 },
    comboText: { color: "#000", fontWeight: "900", fontSize: 14 },

    gameArea: { flex: 1, padding: 20, justifyContent: "center" },
    videoGlass: { width: "100%", aspectRatio: 1, borderRadius: 35, overflow: "hidden", backgroundColor: "#000", elevation: 25, shadowColor: "#ff44aa", shadowOpacity: 0.3, shadowRadius: 20, marginBottom: 30, borderWidth: 2, borderColor: "rgba(255,255,255,0.1)" },
    video: { width: "100%", height: "100%" },
    videoOverlay: { ...StyleSheet.absoluteFillObject },

    optionsWrapper: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 15 },
    optionBtn: { width: (width - 55) / 2, height: 75, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 20, justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", flexDirection: "row" },
    optionText: { color: "#fff", fontWeight: "900", fontSize: 18 },
    optionIcon: { marginLeft: 10 },
    correctBtn: { backgroundColor: "#28a745", borderColor: "#28a745" },
    wrongBtn: { backgroundColor: "#dc3545", borderColor: "#dc3545" },
});
