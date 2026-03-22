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

const words = [
    { word: "MOON", emoji: "🌙" },
    { word: "RAINBOW", emoji: "🌈" },
    { word: "UNICORN", emoji: "🦄" },
    { word: "FIREWORK", emoji: "🎆" },
    { word: "BALLOON", emoji: "🎈" },
    { word: "GUITAR", emoji: "🎸" },
    { word: "ICECREAM", emoji: "🍦" },
    { word: "TELESCOPE", emoji: "🔭" },
    { word: "OCEAN", emoji: "🌊" },
    { word: "DRAGON", emoji: "🐉" },
];

const VideoLetter = ({ letter, onPress }: { letter: string; onPress: () => void }) => {
    const player = useVideoPlayer(getVideoByLetter(letter), (p) => {
        p.loop = true;
        p.play();
    });

    return (
        <TouchableOpacity style={styles.letterWrapper} onPress={onPress}>
            <VideoView
                player={player}
                style={styles.letterVideo}
                contentFit="cover"
                nativeControls={false}
            />
        </TouchableOpacity>
    );
};

export default function Level5WordPuzzle() {
    const router = useRouter();
    const [currentWordIndex, setCurrentWordIndex] = useState(0);
    const [userInput, setUserInput] = useState<string[]>([]);
    const [streak, setStreak] = useState(0);
    const [lettersPool, setLettersPool] = useState<string[]>([]);
    const { points, addPoints } = usePoints();

    const shakeAnim = useRef(new Animated.Value(0)).current;
    const currentWordObj = words[currentWordIndex];
    const currentWord = currentWordObj.word.toUpperCase();
    const progress = userInput.length / currentWord.length;

    const generateLetterPool = () => {
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
        const nextLetter = currentWord[userInput.length];
        const pool = new Set([nextLetter]);
        while (pool.size < 10) {
            const randomLetter = letters[Math.floor(Math.random() * letters.length)];
            pool.add(randomLetter);
        }
        return Array.from(pool).sort(() => Math.random() - 0.5);
    };

    useEffect(() => {
        setLettersPool(generateLetterPool());
    }, [currentWordIndex, userInput.length]);

    const handleLetterTap = (letter: string) => {
        const nextIndex = userInput.length;
        if (letter === currentWord[nextIndex]) {
            setUserInput([...userInput, letter]);
            setStreak(streak + 1);
            addPoints(10);
        } else {
            Animated.sequence([
                Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
                Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
            ]).start();
            setStreak(0);
        }
    };

    useEffect(() => {
        if (userInput.join("") === currentWord) {
            setTimeout(() => {
                Alert.alert("🎉 Word Completed!", `You spelled "${currentWord}" correctly!`, [
                    { text: "Next Word", onPress: nextWord },
                ]);
            }, 300);
        }
    }, [userInput]);

    const nextWord = () => {
        setUserInput([]);
        setStreak(0);
        if (currentWordIndex < words.length - 1) {
            setCurrentWordIndex(currentWordIndex + 1);
        } else {
            Alert.alert("🏆 Quiz Completed!", "You've finished all words!", [{ text: "OK", onPress: () => router.back() }]);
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
                            <Text style={styles.badgeText}>{currentWordIndex + 1}/{words.length}</Text>
                        </View>
                        <View style={styles.badgeSmall}>
                            <Text style={styles.badgeText}>⭐ {points}</Text>
                        </View>
                    </View>
                </View>
                <ProgressBar progress={progress} color="#ff44aa" style={styles.progress} />
            </SafeAreaView>

            <View style={styles.emojiContainer}>
                <Text style={styles.emoji}>{currentWordObj.emoji}</Text>
            </View>

            <View style={styles.wordContainer}>
                <Text style={styles.wordText}>
                    {currentWord.split("").map((letter, idx) => (
                        <Text
                            key={idx}
                            style={{ color: userInput[idx] === letter ? "#ff44aa" : "rgba(255,255,255,0.1)" }}
                        >
                            {userInput[idx] === letter ? letter : "_"}
                        </Text>
                    ))}
                </Text>
            </View>

            <ScrollView contentContainerStyle={styles.lettersGrid} showsVerticalScrollIndicator={false}>
                {lettersPool.map((letter, idx) => (
                    <VideoLetter
                        key={`${letter}-${idx}`}
                        letter={letter}
                        onPress={() => handleLetterTap(letter)}
                    />
                ))}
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
    emojiContainer: { alignSelf: "center", backgroundColor: "rgba(255, 255, 255, 0.05)", width: 100, height: 100, borderRadius: 50, justifyContent: "center", alignItems: "center", marginBottom: 20, borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.1)" },
    emoji: { fontSize: 50 },
    wordContainer: { backgroundColor: "rgba(255, 255, 255, 0.03)", marginHorizontal: 20, padding: 20, borderRadius: 25, alignItems: "center", marginBottom: 30, borderWidth: 1, borderColor: "rgba(255, 255, 255, 0.05)" },
    wordText: { fontSize: 36, fontWeight: "900", letterSpacing: 8, color: '#fff' },
    lettersGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 40 },
    letterWrapper: { width: (width - 60) / 3, aspectRatio: 1, marginBottom: 15, borderRadius: 20, overflow: "hidden", backgroundColor: "rgba(0,0,0,0.3)", borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    letterVideo: { width: "100%", height: "100%" },
});
