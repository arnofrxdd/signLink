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
import { usePoints } from "./PointsContext"; // adjust path if needed

const { width, height } = Dimensions.get("window");
const Alphabets = `ABCDEFGHIJKLMNOPQRSTUVWXYZ`;

// ---------- VIDEO QUIZ DATA ----------
const videoQuestions = Alphabets.split("").map((char) => ({
    type: "video",
    video: getVideoByLetter(char),
    question: `Identify the letter?`,
    answer: char,
    options: [
        char,
        String.fromCharCode(((char.charCodeAt(0) - 65 + 1) % 26) + 65),
        String.fromCharCode(((char.charCodeAt(0) - 65 + 2) % 26) + 65),
        String.fromCharCode(((char.charCodeAt(0) - 65 + 3) % 26) + 65),
    ].sort(() => Math.random() - 0.5),
}));

// ---------- HARD-CODED TEXT QUESTIONS ----------
const textQuestions = [
    {
        type: "text",
        question: "Which ASL sign represents 'Hello'?",
        options: ["Wave Hand", "Thumbs Up", "Pointing", "Clap Hands"],
        answer: "Wave Hand",
    },
    {
        type: "text",
        question: "How do you sign 'Thank You' in ASL?",
        options: ["Hand to chin then forward", "Wave", "Point", "Thumbs Up"],
        answer: "Hand to chin then forward",
    },
    {
        type: "text",
        question: "Which handshape is used for the letter 'B'?",
        options: ["Flat hand", "Fist", "V shape", "C shape"],
        answer: "Flat hand",
    },
    {
        type: "text",
        question: "How do you sign 'Sorry' in ASL?",
        options: ["Fist on chest", "Wave", "Point to mouth", "Thumbs Up"],
        answer: "Fist on chest",
    },
    {
        type: "text",
        question: "Which ASL sign is used for 'Yes'?",
        options: ["Fist nodding", "Flat hand up", "Thumbs Up", "Wave Hand"],
        answer: "Fist nodding",
    },
    {
        type: "text",
        question: "How do you sign 'No' in ASL?",
        options: ["Index + Middle finger tap", "Wave", "Fist on chest", "Clap Hands"],
        answer: "Index + Middle finger tap",
    },
    {
        type: "text",
        question: "Which handshape is used for the letter 'C'?",
        options: ["Curved hand", "Flat hand", "Fist", "V shape"],
        answer: "Curved hand",
    },
    {
        type: "text",
        question: "What does the 'I Love You' sign look like?",
        options: [
            "Thumb + Index + Pinky extended",
            "Fist",
            "Wave",
            "Two fingers up",
        ],
        answer: "Thumb + Index + Pinky extended",
    },
    {
        type: "text",
        question: "How do you sign 'Friend' in ASL?",
        options: [
            "Hooked index fingers together",
            "Fist on chest",
            "Wave Hand",
            "Thumbs Up",
        ],
        answer: "Hooked index fingers together",
    },
    {
        type: "text",
        question: "Which ASL sign represents 'Eat/Food'?",
        options: ["Hand to mouth", "Fist on chest", "Pointing", "Wave Hand"],
        answer: "Hand to mouth",
    },
];


// ---------- MIX VIDEO + TEXT QUESTIONS ----------
const quizData = [...videoQuestions, ...textQuestions].sort(() => Math.random() - 0.5);

const Learning = () => {
    const router = useRouter();
    const [current, setCurrent] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const [feedback, setFeedback] = useState(false);
    const { points, addPoints, resetPoints } = usePoints();

    const [rapidActive, setRapidActive] = useState(false);
    const [rapidTimeLeft, setRapidTimeLeft] = useState(10);

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const shakeAnim = useRef(new Animated.Value(0)).current;

    const currentQuestion = quizData[current];
    const progress = (current + 1) / quizData.length;

    const player = useVideoPlayer(currentQuestion.type === "video" ? (currentQuestion as any).video : null, (p) => {
        p.loop = true;
        p.play();
    });

    useEffect(() => {
        if (currentQuestion.type === "video") {
            player.replace((currentQuestion as any).video);
            player.play();
        }
    }, [current, currentQuestion.type]);

    // Randomly trigger rapid quiz with 70% chance on new question
    useEffect(() => {
        if (!rapidActive && Math.random() < 0.3) {
            setRapidActive(true);
            setRapidTimeLeft(10);
        }

    }, [current]);

    // Rapid quiz countdown timer
    useEffect(() => {
        if (!rapidActive) return;
        if (rapidTimeLeft <= 0) {
            setRapidActive(false);
            setRapidTimeLeft(10);
            return;
        }

        const timer = setTimeout(() => setRapidTimeLeft(rapidTimeLeft - 1), 1000);
        return () => clearTimeout(timer);
    }, [rapidTimeLeft, rapidActive]);

    const handleNext = () => {
        if (!selected) return;

        setFeedback(true);
        const isCorrect = selected === currentQuestion.answer;

        // Points calculation: more points if rapid mode is active
        if (isCorrect) {
            const bonus = rapidActive ? Math.ceil(rapidTimeLeft * 2) : 0; // faster = more bonus
            addPoints(2 + bonus);
        }

        if (isCorrect) {
            Animated.spring(scaleAnim, { toValue: 1.1, useNativeDriver: true }).start(() => {
                Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start(() => nextQuestion());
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
                "🎉 Quiz Finished!",
                `You scored ${points} / ${quizData.length * 10} points!`,
                [{ text: "OK", style: "default" }]
            );
        }

    };

    const restartQuiz = () => {
        setCurrent(0);
        setSelected(null);
        setFeedback(false);
        setRapidActive(false);
        setRapidTimeLeft(10);
        resetPoints();
    };

    const renderOptions = () =>
        currentQuestion.options.map((option, index) => {
            const isSelected = selected === option;
            const isCorrect = option === currentQuestion.answer;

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
        });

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

            {rapidActive && (
                <View style={styles.rapidBanner}>
                    <Text style={styles.rapidText}>⚡ RAPID MODE: {rapidTimeLeft}s</Text>
                </View>
            )}

            {currentQuestion.type === "video" && (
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
            )}

            <ScrollView style={styles.quizContainer} contentContainerStyle={{ paddingVertical: 20 }}>
                <Text style={styles.questionText}>{currentQuestion.question}</Text>
                {renderOptions()}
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
    quizContainer: { flex: 1, paddingHorizontal: 20 },
    questionText: {
        color: "#fff",
        fontSize: 22,
        fontWeight: "900",
        marginBottom: 25,
        textAlign: "center",
        letterSpacing: 0.5
    },
    rapidBanner: {
        backgroundColor: "rgba(255, 136, 0, 0.2)",
        paddingVertical: 10,
        borderRadius: 20,
        marginBottom: 20,
        alignItems: "center",
        borderWidth: 1,
        borderColor: 'rgba(255, 136, 0, 0.4)'
    },
    rapidText: {
        color: "#ff8800",
        fontWeight: "900",
        fontSize: 14,
        textTransform: 'uppercase',
        letterSpacing: 2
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

export default Learning;
