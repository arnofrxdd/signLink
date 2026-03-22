import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    Dimensions,
    StyleSheet,
    Text,
    TouchableOpacity,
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
];

const allPool = [
    ...Object.entries(alphabetVideoMap).map(([k, v]) => ({ label: k, video: v })),
    ...wordsList.map(item => ({ label: item.word, video: item.video }))
];

type Card = {
    id: number;
    matchId: string;
    type: "TEXT" | "VIDEO";
    content: any;
    isMatched: boolean;
};

// Memory Card Component with flip animation
const MemoryCard = ({ card, isFlipped, onPress }: { card: Card; isFlipped: boolean; onPress: () => void }) => {
    const flipAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(flipAnim, {
            toValue: isFlipped || card.isMatched ? 180 : 0,
            duration: 400,
            useNativeDriver: true,
        }).start();
    }, [isFlipped, card.isMatched]);

    const frontInterpolate = flipAnim.interpolate({
        inputRange: [0, 180],
        outputRange: ["0deg", "180deg"],
    });

    const backInterpolate = flipAnim.interpolate({
        inputRange: [0, 180],
        outputRange: ["180deg", "360deg"],
    });

    const frontAnimatedStyle = { transform: [{ rotateY: frontInterpolate }] };
    const backAnimatedStyle = { transform: [{ rotateY: backInterpolate }] };

    const player = useVideoPlayer(card.type === "VIDEO" ? card.content : null, (p) => {
        p.loop = true;
        p.play();
    });

    return (
        <TouchableOpacity
            activeOpacity={0.9}
            onPress={onPress}
            style={styles.cardContainer}
            disabled={card.isMatched || isFlipped}
        >
            <View style={styles.cardWrapper}>
                {/* Back of Card (Hidden initially) */}
                <Animated.View style={[styles.cardSide, styles.cardBack, backAnimatedStyle, card.isMatched && styles.matchedCard]}>
                    {card.type === "TEXT" ? (
                        <Text style={styles.cardLabel}>{card.content}</Text>
                    ) : (
                        <VideoView
                            player={player}
                            style={styles.cardVideo}
                            contentFit="cover"
                            nativeControls={false}
                            allowsFullscreen={false}
                            allowsPictureInPicture={false}
                        />
                    )}
                    {card.isMatched && (
                        <View style={styles.matchOverlay}>
                            <Ionicons name="checkmark-circle" size={32} color="#44ffaa" />
                        </View>
                    )}
                </Animated.View>

                {/* Front of Card (Question mark) */}
                <Animated.View style={[styles.cardSide, styles.cardFront, frontAnimatedStyle]}>
                    <LinearGradient colors={["#ff44aa20", "#9944ff20"]} style={styles.frontInner}>
                        <Ionicons name="help-circle-outline" size={40} color="rgba(255,68,170,0.5)" />
                    </LinearGradient>
                </Animated.View>
            </View>
        </TouchableOpacity>
    );
};

export default function SignMemoryGame() {
    const router = useRouter();
    const { addPoints } = usePoints();
    const [cards, setCards] = useState<Card[]>([]);
    const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
    const [moves, setMoves] = useState(0);
    const [matches, setMatches] = useState(0);
    const [loading, setLoading] = useState(true);

    const initGame = () => {
        setLoading(true);
        // Take 6 pairs for a 4x3 or 3x4 grid
        const selected = allPool.sort(() => Math.random() - 0.5).slice(0, 6);
        let newCards: Card[] = [];
        selected.forEach((item, idx) => {
            newCards.push({ id: idx * 2, matchId: item.label, type: "TEXT", content: item.label, isMatched: false });
            newCards.push({ id: idx * 2 + 1, matchId: item.label, type: "VIDEO", content: item.video, isMatched: false });
        });
        setCards(newCards.sort(() => Math.random() - 0.5));
        setFlippedIndices([]);
        setMoves(0);
        setMatches(0);
        setLoading(false);
    };

    useEffect(() => { initGame(); }, []);

    const handleCardPress = (index: number) => {
        if (flippedIndices.length === 2 || cards[index].isMatched || flippedIndices.includes(index)) return;

        const newFlipped = [...flippedIndices, index];
        setFlippedIndices(newFlipped);

        if (newFlipped.length === 2) {
            setMoves(m => m + 1);
            checkMatch(newFlipped);
        }
    };

    const checkMatch = (indices: number[]) => {
        const [first, second] = indices;
        if (cards[first].matchId === cards[second].matchId) {
            setTimeout(() => {
                const updatedCards = [...cards];
                updatedCards[first].isMatched = true;
                updatedCards[second].isMatched = true;
                setCards(updatedCards);
                setFlippedIndices([]);
                setMatches(m => m + 1);
                addPoints(20);
            }, 600);
        } else {
            setTimeout(() => {
                setFlippedIndices([]);
            }, 1200);
        }
    };

    useEffect(() => {
        if (matches === 6 && matches > 0) {
            setTimeout(() => {
                Alert.alert("🎉 Masterpiece!", `You identified all signs in ${moves} moves!`, [
                    { text: "Play Again", onPress: initGame },
                    { text: "Exit", onPress: () => router.replace("/") }
                ]);
            }, 1000);
        }
    }, [matches]);

    if (loading) return (
        <View style={styles.center}>
            <ActivityIndicator size="large" color="#ff44aa" />
        </View>
    );

    return (
        <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
            <SafeAreaView style={styles.headerSafe}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <Ionicons name="close" size={28} color="#fff" />
                    </TouchableOpacity>

                    <View style={styles.headerStats}>
                        <View style={styles.statBadge}>
                            <Text style={styles.badgeLabel}>MOVES</Text>
                            <Text style={styles.badgeValue}>{moves}</Text>
                        </View>
                        <View style={[styles.statBadge, { backgroundColor: "#ff44aa" }]}>
                            <Text style={styles.badgeLabel}>MATCHED</Text>
                            <Text style={styles.badgeValue}>{matches}/6</Text>
                        </View>
                    </View>
                </View>
            </SafeAreaView>

            <View style={styles.gameContainer}>
                <View style={styles.grid}>
                    {cards.map((card, index) => (
                        <MemoryCard
                            key={index}
                            card={card}
                            isFlipped={flippedIndices.includes(index)}
                            onPress={() => handleCardPress(index)}
                        />
                    ))}
                </View>
            </View>

            <View style={styles.hintContainer}>
                <Ionicons name="information-circle-outline" size={16} color="rgba(255,255,255,0.4)" />
                <Text style={styles.hintText}>Match the letter or word with its ASL sign</Text>
            </View>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0d001a" },
    headerSafe: { paddingHorizontal: 20, paddingTop: 10 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    backBtn: { width: 45, height: 45, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center' },
    headerStats: { flexDirection: 'row', gap: 10 },
    statBadge: { backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 15, alignItems: "center", minWidth: 80, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
    badgeLabel: { color: "rgba(255,255,255,0.4)", fontSize: 10, fontWeight: "900" },
    badgeValue: { color: "#fff", fontSize: 18, fontWeight: "900" },

    gameContainer: { flex: 1, justifyContent: "center", padding: 10 },
    grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 12 },

    cardContainer: { width: (width - 60) / 3, height: height * 0.18 },
    cardWrapper: { flex: 1 },
    cardSide: { ...StyleSheet.absoluteFillObject, borderRadius: 20, backfaceVisibility: "hidden", justifyContent: "center", alignItems: "center", overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
    cardFront: { backgroundColor: "rgba(255,255,255,0.05)" },
    frontInner: { ...StyleSheet.absoluteFillObject, justifyContent: "center", alignItems: "center" },
    cardBack: { backgroundColor: "rgba(255,255,255,0.15)" },
    matchedCard: { borderColor: "#44ffaa50" },
    cardLabel: { color: "#fff", fontSize: 24, fontWeight: "900" },
    cardVideo: { width: "100%", height: "100%" },
    matchOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)", justifyContent: "center", alignItems: "center" },

    hintContainer: { paddingVertical: 20, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 5 },
    hintText: { color: "rgba(255,255,255,0.4)", fontSize: 13, fontWeight: "600" },
});
