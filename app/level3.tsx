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
import { usePoints } from "./PointsContext";

const { width } = Dimensions.get("window");

const words = [
    { word: "please", video: require("../words/please.mp4") },
    { word: "bad", video: require("../words/bad.mp4") },
    { word: "best", video: require("../words/best.mp4") },
    { word: "hello", video: require("../words/hello.mp4") },
    { word: "bye", video: require("../words/bye.mp4") },
    { word: "camera", video: require("../words/camera.mp4") },
    { word: "christmas", video: require("../words/christmas.mp4") },
    { word: "everyone", video: require("../words/everyone.mp4") },
    { word: "braceyourself", video: require("../words/braceyourself.mp4") },
    { word: "betray", video: require("../words/betray.mp4") },
];

const generateQuiz = () => {
    const shuffled = [...words].sort(() => Math.random() - 0.5).slice(0, 5);

    return shuffled.map((item) => {
        const otherOptions = words
            .filter((w) => w.word !== item.word)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3);

        const options = [...otherOptions.map((o) => o.word), item.word].sort(
            () => Math.random() - 0.5
        );

        const type = Math.random() > 0.5 ? "video" : "text";

        return {
            type,
            answer: item.word,
            video: item.video,
            word: item.word,
            options,
            question:
                type === "video"
                    ? "Which word matches this sign?"
                    : "Which sign matches this word?",
        };
    });
};

const VideoOption = ({ video, isSelected, isFeedback, isCorrect, onPress, scaleAnim, shakeAnim }: any) => {
    const player = useVideoPlayer(video, (p) => {
        p.loop = true;
        p.play();
    });

    const animatedStyle = isFeedback && isSelected
        ? isCorrect
            ? { transform: [{ scale: scaleAnim }] }
            : { transform: [{ translateX: shakeAnim }] }
        : {};

    return (
        <Animated.View style={[styles.optionWrapper, animatedStyle]}>
            <TouchableOpacity
                style={[
                    styles.option,
                    isSelected && !isFeedback ? styles.selectedPending : null,
                    isFeedback && isSelected && (isCorrect ? styles.correct : styles.wrong),
                ]}
                onPress={onPress}
            >
                <VideoView
                    player={player}
                    style={styles.optionVideo}
                    contentFit="contain"
                    nativeControls={false}
                />
            </TouchableOpacity>
        </Animated.View>
    );
};

export default function Level3Quiz() {
    const router = useRouter();
    const [quizData] = useState(() => generateQuiz());
    const [current, setCurrent] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const { points, addPoints } = usePoints();
    const [feedback, setFeedback] = useState(false);
    const [rapidActive, setRapidActive] = useState(false);
    const [rapidTimeLeft, setRapidTimeLeft] = useState(10);

    const scaleAnim = useRef(new Animated.Value(1)).current;
    const shakeAnim = useRef(new Animated.Value(0)).current;

    const currentQuestion = quizData[current];
    const progress = (current + 1) / quizData.length;

    const mainPlayer = useVideoPlayer(currentQuestion.type === "video" ? currentQuestion.video : null, (p) => {
        p.loop = true;
        p.play();
    });

    useEffect(() => {
        if (currentQuestion.type === "video") {
            mainPlayer.replace(currentQuestion.video);
            mainPlayer.play();
        }
    }, [current, currentQuestion.type]);

    useEffect(() => {
        if (!rapidActive && Math.random() < 0.3) {
            setRapidActive(true);
            setRapidTimeLeft(10);
        }
    }, [current]);

    useEffect(() => {
        if (!rapidActive) return;
        if (rapidTimeLeft <= 0) {
            setRapidActive(false);
            setRapidTimeLeft(10);
            return;
        }
        const t = setTimeout(() => setRapidTimeLeft(prev => prev - 1), 1000);
        return () => clearTimeout(t);
    }, [rapidTimeLeft, rapidActive]);

    const handleNext = () => {
        if (!selected) return;
        setFeedback(true);
        const isCorrect = selected === currentQuestion.answer;
        if (isCorrect) {
            const bonus = rapidActive ? Math.ceil(rapidTimeLeft * 2) : 0;
            addPoints(10 + bonus);
            Animated.sequence([
                Animated.spring(scaleAnim, { toValue: 1.1, useNativeDriver: true }),
                Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true })
            ]).start(() => nextQuestion());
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
            const t = setTimeout(() => handleNext(), 300);
            return () => clearTimeout(t);
        }
    }, [selected]);

    const nextQuestion = () => {
        setSelected(null);
        setFeedback(false);
        if (current < quizData.length - 1) setCurrent(current + 1);
        else {
            Alert.alert("🎉 Level 3 Finished!", `You scored ${points} points!`, [{ text: "OK", onPress: () => router.back() }]);
        }
    };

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
                        player={mainPlayer}
                        style={styles.video}
                        contentFit="cover"
                        nativeControls={false}
                    />
                </View>
            )}

            {currentQuestion.type === "text" && (
                <View style={styles.textWordContainer}>
                    <Text style={styles.wordText}>{currentQuestion.word.toUpperCase()}</Text>
                </View>
            )}

            <ScrollView style={styles.quizContainer} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 20 }}>
                <Text style={styles.questionText}>{currentQuestion.question}</Text>
                {currentQuestion.options.map((option, index) => {
                    const isSelected = selected === option;
                    const isCorrect = option === currentQuestion.answer;

                    if (currentQuestion.type === "video") {
                        return (
                            <Animated.View key={index} style={[styles.optionWrapper, feedback && isSelected && { transform: [isCorrect ? { scale: scaleAnim } : { translateX: shakeAnim }] }]}>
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
                    } else {
                        return (
                            <VideoOption
                                key={index}
                                video={words.find((w) => w.word === option)?.video}
                                isSelected={isSelected}
                                isFeedback={feedback}
                                isCorrect={isCorrect}
                                onPress={() => setSelected(option)}
                                scaleAnim={scaleAnim}
                                shakeAnim={shakeAnim}
                            />
                        );
                    }
                })}
            </ScrollView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    headerSafe: { paddingHorizontal: 20, paddingTop: 10, marginBottom: 20 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    backBtnCircle: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    headerScoreGroup: { flexDirection: 'row', gap: 10 },
    badgeSmall: { backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    badgeText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
    progress: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)' },
    videoContainer: { width: width * 0.85, aspectRatio: 1, alignSelf: "center", borderRadius: 30, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.3)", marginBottom: 25, borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)', elevation: 20 },
    video: { width: "100%", height: "100%" },
    textWordContainer: { width: width * 0.85, aspectRatio: 1, alignSelf: "center", borderRadius: 30, backgroundColor: "rgba(255, 255, 255, 0.05)", justifyContent: "center", alignItems: "center", marginBottom: 25, borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)' },
    wordText: { fontSize: 42, fontWeight: "900", color: "#fff", textShadowColor: '#ff44aa', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 },
    quizContainer: { flex: 1 },
    questionText: { color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 25, textAlign: "center" },
    rapidBanner: { backgroundColor: "rgba(255, 136, 0, 0.2)", paddingVertical: 10, borderRadius: 20, marginBottom: 20, alignItems: "center" },
    rapidText: { color: "#ff8800", fontWeight: "900", fontSize: 14, letterSpacing: 2 },
    optionWrapper: { width: "100%", marginBottom: 12 },
    option: { backgroundColor: "rgba(255, 255, 255, 0.05)", padding: 18, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', alignItems: "center" },
    optionText: { color: "#fff", fontSize: 18, fontWeight: "600" },
    optionVideo: { width: "60%", aspectRatio: 1, borderRadius: 15 },
    selectedPending: { backgroundColor: "rgba(255, 68, 170, 0.3)", borderColor: '#ff44aa' },
    correct: { backgroundColor: "rgba(40, 167, 69, 0.3)", borderColor: '#28a745' },
    wrong: { backgroundColor: "rgba(220, 53, 69, 0.3)", borderColor: '#dc3545' },
});
