import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { ProgressBar } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { getVideoByLetter } from "../utils/videoLoader";
import { usePoints } from "./PointsContext";

const { width } = Dimensions.get("window");

// ---------- EMOTION DATA ----------
const emotions = [
    { word: "HAPPY", char: "H" }, // Placeholder chars for now as we use alphabet videos for some
    { word: "SAD", char: "S" },
    { word: "ANGRY", char: "A" },
    { word: "SURPRISED", char: "O" }, // Using 'O' for gasp/surprise
    { word: "LOVE", char: "L" },
    { word: "TIRED", char: "T" },
    { word: "EXCITED", char: "E" },
    { word: "CALM", char: "C" },
];

const Level2Quiz = () => {
    const router = useRouter();
    const [current, setCurrent] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const [feedback, setFeedback] = useState(false);
    const { points, addPoints } = usePoints();

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const shakeAnim = useRef(new Animated.Value(0)).current;

    // Generate 5 random questions for this session
    const [quizData] = useState(() =>
        emotions.sort(() => Math.random() - 0.5).slice(0, 5)
    );

    const currentQuestion = quizData[current];
    const progress = (current + 1) / quizData.length;



    const handleNext = () => {
        if (!selected) return;

        setFeedback(true);
        const isCorrect = selected === currentQuestion.word;
        if (isCorrect) addPoints(10);

        if (isCorrect) {
            Animated.spring(scaleAnim, { toValue: 1.1, useNativeDriver: true }).start(() => {
                Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start(() =>
                    nextQuestion()
                );
            });
        } else {
            shakeAnim.setValue(0);
            Animated.sequence([
                Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
            ]).start(() => nextQuestion());
        }
    };

    useEffect(() => {
        if (selected) {
            const timer = setTimeout(() => handleNext(), 300);
            return () => clearTimeout(timer);
        }
    }, [selected]);

    const nextQuestion = () => {
        setSelected(null);
        setFeedback(false);
        if (current < quizData.length - 1) setCurrent(current + 1);
        else {
            Alert.alert(
                "🎉 Level 2 Finished!",
                `Great job! Final score: ${points}`,
                [{ text: "Continue", onPress: () => router.back() }]
            );
        }
    };

    const [options, setOptions] = useState<string[]>([]);

    useEffect(() => {
        const currentOptions = emotions
            .filter((e) => e.word !== currentQuestion.word)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3)
            .map((e) => e.word)
            .concat(currentQuestion.word)
            .sort(() => Math.random() - 0.5);
        setOptions(currentOptions);
    }, [current, currentQuestion.word]);

    const player = useVideoPlayer(getVideoByLetter(currentQuestion.char), (p) => {
        p.loop = true;
        p.play();
    });

    useEffect(() => {
        player.replace(getVideoByLetter(currentQuestion.char));
        player.play();
    }, [current, currentQuestion.char]);

    return (
        <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
            <SafeAreaView style={styles.headerSafe}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtnCircle}>
                        <Ionicons name="close" size={24} color="#ff44aa" />
                    </TouchableOpacity>
                    <View style={styles.headerScoreGroup}>
                        <View style={styles.badgeSmall}>
                            <Text style={styles.badgeText}>{current + 1}/{quizData.length}</Text>
                        </View>
                        <View style={styles.badgeSmall}>
                            <Text style={styles.badgeText}>⭐ {points}</Text>
                        </View>
                    </View>
                </View>
                <ProgressBar progress={progress} color="#ff44aa" style={styles.progress} />
            </SafeAreaView>

            <View style={styles.videoContainer}>
                <VideoView
                    player={player}
                    style={styles.video}
                    contentFit="cover"
                    nativeControls={false}
                    allowsFullscreen={false}
                    allowsPictureInPicture={false}
                />
            </View>

            <ScrollView style={styles.quizContainer} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 20 }}>
                <Text style={styles.questionText}>Which emotion is being signed?</Text>
                {options.map((option, index) => {
                    const isSelected = selected === option;
                    const isCorrect = option === currentQuestion.word;

                    const animatedStyle = feedback && isSelected
                        ? isCorrect
                            ? { transform: [{ scale: scaleAnim }] }
                            : { transform: [{ translateX: shakeAnim }] }
                        : {};

                    return (
                        <Animated.View key={index} style={[styles.optionWrapper, animatedStyle]}>
                            <TouchableOpacity
                                style={[
                                    styles.option,
                                    isSelected && !feedback ? styles.selectedPending : null,
                                    feedback && isSelected && (isCorrect ? styles.correct : styles.wrong),
                                ]}
                                onPress={() => setSelected(option)}
                            >
                                <Text style={styles.optionText}>{option}</Text>
                            </TouchableOpacity>
                        </Animated.View>
                    );
                })}
            </ScrollView>
        </LinearGradient>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerSafe: { paddingHorizontal: 20, paddingTop: 10, marginBottom: 20 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    backBtnCircle: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    headerScoreGroup: { flexDirection: 'row', gap: 10 },
    badgeSmall: { backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    badgeText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
    progress: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)' },

    videoContainer: {
        width: width * 0.85,
        aspectRatio: 1,
        alignSelf: "center",
        borderRadius: 30,
        overflow: "hidden",
        backgroundColor: "rgba(0,0,0,0.3)",
        marginBottom: 25,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.1)',
        elevation: 20,
        shadowColor: '#000',
        shadowOpacity: 0.5,
        shadowRadius: 15
    },
    video: { width: "100%", height: "100%" },
    quizContainer: { flex: 1 },
    questionText: {
        color: "#fff",
        fontSize: 22,
        fontWeight: "900",
        marginBottom: 25,
        textAlign: "center",
    },
    optionWrapper: { width: "100%", marginBottom: 12 },
    option: {
        backgroundColor: "rgba(255, 255, 255, 0.05)",
        padding: 18,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        alignItems: "center",
    },
    optionText: { color: "#fff", fontSize: 18, fontWeight: "600" },
    selectedPending: { backgroundColor: "rgba(255, 68, 170, 0.3)", borderColor: '#ff44aa' },
    correct: { backgroundColor: "rgba(40, 167, 69, 0.3)", borderColor: '#28a745' },
    wrong: { backgroundColor: "rgba(220, 53, 69, 0.3)", borderColor: '#dc3545' },
});

export default Level2Quiz;
