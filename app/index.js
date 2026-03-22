import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
    StyleSheet,
    Text,
    TouchableOpacity,
    UIManager,
    View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePoints } from "./PointsContext";
import GreetingScreen from "./greeting";

const { width, height } = Dimensions.get("window");

if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const HomeScreen = () => {
    const router = useRouter();
    const { points, setPoints } = usePoints();
    const [permission, requestPermission] = useCameraPermissions();
    const [showCamera, setShowCamera] = useState(false);
    const [debugCount, setDebugCount] = useState(0);
    const [showGreeting, setShowGreeting] = useState(true);
    const contentFade = useRef(new Animated.Value(0)).current;
    const contentTranslateY = useRef(new Animated.Value(30)).current;

    useEffect(() => {
        if (!showGreeting) {
            Animated.parallel([
                Animated.timing(contentFade, {
                    toValue: 1,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.spring(contentTranslateY, {
                    toValue: 0,
                    friction: 8,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [showGreeting]);

    const handleDebug = () => {
        setDebugCount(prev => {
            if (prev + 1 >= 5) {
                Alert.alert(
                    "Debug Menu",
                    "Add testing points?",
                    [
                        { text: "+100 pts", onPress: () => setPoints(points + 100) },
                        { text: "+500 pts", onPress: () => setPoints(points + 500) },
                        { text: "Reset", onPress: () => setPoints(0) },
                        { text: "Cancel", style: "cancel" }
                    ]
                );
                return 0;
            }
            return prev + 1;
        });
    };

    const scrollY = useRef(new Animated.Value(0)).current;

    // Header Animation
    const headerTranslateY = scrollY.interpolate({
        inputRange: [0, 100],
        outputRange: [0, -50],
        extrapolate: "clamp",
    });

    const headerOpacity = scrollY.interpolate({
        inputRange: [0, 100],
        outputRange: [1, 0.9],
        extrapolate: "clamp",
    });

    const handleCamera = async () => {
        if (!permission?.granted) {
            const { granted } = await requestPermission();
            if (!granted) return;
        }
        setShowCamera(true);
    };

    const foundationLessons = [
        {
            id: "abc",
            title: "ABC Mastery",
            desc: "Learn every alphabet sign",
            icon: "text-outline",
            color: "#00d2ff",
            path: "/learning",
            minPoints: 0,
        },
        {
            id: "words",
            title: "Word Library",
            desc: "Essential everyday words",
            icon: "book-outline",
            color: "#ff8800",
            path: "/learningwords",
            minPoints: 50,
        }
    ];

    const skillLevels = [
        {
            id: "level1",
            title: "Basics of ASL",
            desc: "Greetings & Basics",
            icon: "hand-right-outline",
            color: "#ff44aa",
            path: "/level1",
            minPoints: 0,
        },
        {
            id: "level2",
            title: "Daily Emotions",
            desc: "Feeling & Expressions",
            icon: "happy-outline",
            color: "#00d2ff",
            path: "/level2",
            minPoints: 100,
        },
        {
            id: "level3",
            title: "Action Words",
            desc: "Verbs & Essential signs",
            icon: "walk-outline",
            color: "#3dffbd",
            path: "/level3",
            minPoints: 300,
        },
        {
            id: "level4",
            title: "Word Building",
            desc: "Simple Sentences",
            icon: "construct-outline",
            color: "#ffcc00",
            path: "/level4",
            minPoints: 600,
        },
        {
            id: "level5",
            title: "Mastery Quest",
            desc: "Advanced Conversations",
            icon: "trophy-outline",
            color: "#ff8800",
            path: "/level5",
            minPoints: 1000,
        },
    ];

    const proChallenges = [
        {
            id: "speed",
            title: "Speed Sign",
            desc: "Rapid identification",
            icon: "flash-outline",
            color: "#ff2244",
            path: "/speedsign",
            minPoints: 200,
        },
        {
            id: "memory",
            title: "Sign Memory",
            desc: "Card matching quest",
            icon: "images-outline",
            color: "#9944ff",
            path: "/signmemory",
            minPoints: 400,
        },
        {
            id: "pop",
            title: "Sign Pop",
            desc: "Catch the signs!",
            icon: "apps-outline",
            color: "#44ffaa",
            path: "/signpop",
            minPoints: 800,
        },
    ];

    const renderProgressCard = () => (
        <LinearGradient
            colors={["rgba(255,68,170,0.15)", "rgba(153,68,255,0.15)"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.progressCard}
        >
            <View style={styles.progressHeader}>
                <View>
                    <Text style={styles.greetingText}>Welcome back,</Text>
                    <Text style={styles.userNameText}>Sign Learner! 👋</Text>
                </View>
                <View style={styles.pointsBadge}>
                    <Ionicons name="star" size={18} color="#ffcc00" />
                    <Text style={styles.pointsText}>{points}</Text>
                </View>
            </View>

            <View style={styles.dailyGoalContainer}>
                <View style={styles.goalInfo}>
                    <Text style={styles.goalLabel}>Daily Progress</Text>
                    <Text style={styles.goalValue}>
                        {Math.min(100, Math.floor((points / 500) * 100))}%
                    </Text>
                </View>
                <View style={styles.progressBarBase}>
                    <View
                        style={[
                            styles.progressBarFill,
                            { width: `${Math.min(100, Math.floor((points / 500) * 100))}%` },
                        ]}
                    />
                </View>
                <Text style={styles.goalHint}>
                    Earn {Math.max(0, 500 - points)} more points to reach daily goal!
                </Text>
            </View>
        </LinearGradient>
    );

    if (showGreeting) {
        return <GreetingScreen onFinish={() => setShowGreeting(false)} />;
    }

    return (
        <View style={styles.container}>
            <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.bgGradient} />

            <Animated.View
                style={[
                    styles.header,
                    {
                        transform: [{ translateY: headerTranslateY }],
                        opacity: headerOpacity,
                    },
                ]}
            >
                <SafeAreaView>
                    <View style={styles.headerContent}>
                        <View style={styles.logoGroup}>
                            <View style={styles.logoCircle}>
                                <Ionicons name="bulb-outline" size={24} color="#ff44aa" />
                            </View>
                            <TouchableOpacity onPress={handleDebug} activeOpacity={0.7}>
                                <Text style={styles.logoText}>SignLink</Text>
                            </TouchableOpacity>
                        </View>
                        <TouchableOpacity style={styles.cameraBtn} onPress={handleCamera}>
                            <Ionicons name="camera" size={26} color="#fff" />
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </Animated.View>

            <Animated.ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: true }
                )}
                scrollEventThrottle={16}
            >
                <Animated.View style={{ opacity: contentFade, transform: [{ translateY: contentTranslateY }] }}>
                    {renderProgressCard()}

                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Foundation</Text>
                        <Text style={styles.sectionSubtitle}>Build your core skills</Text>
                    </View>

                    {foundationLessons.map((item) => {
                        const isLocked = points < item.minPoints;
                        return (
                            <TouchableOpacity
                                key={item.id}
                                activeOpacity={isLocked ? 1 : 0.8}
                                onPress={() => isLocked ? Alert.alert("Locked", `Earn ${item.minPoints} points to unlock!`) : router.push(item.path)}
                            >
                                <View style={[styles.levelCard, isLocked && styles.lockedCard]}>
                                    <View
                                        style={[styles.levelIconBox, { backgroundColor: isLocked ? "rgba(255,255,255,0.05)" : `${item.color}20` }]}
                                    >
                                        <Ionicons name={isLocked ? "lock-closed" : item.icon} size={28} color={isLocked ? "rgba(255,255,255,0.2)" : item.color} />
                                    </View>
                                    <View style={styles.levelContent}>
                                        <Text style={[styles.levelTitleText, isLocked && styles.lockedText]}>{item.title}</Text>
                                        <Text style={styles.levelDescText}>{isLocked ? `Unlocked at ${item.minPoints} pts` : item.desc}</Text>
                                    </View>
                                    {!isLocked && <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.2)" />}
                                </View>
                            </TouchableOpacity>
                        );
                    })}

                    <View style={[styles.sectionHeader, { marginTop: 30 }]}>
                        <Text style={styles.sectionTitle}>Skill Levels</Text>
                        <Text style={styles.sectionSubtitle}>Follow your learning path</Text>
                    </View>

                    {skillLevels.map((lvl) => {
                        const isLocked = points < lvl.minPoints;
                        return (
                            <TouchableOpacity
                                key={lvl.id}
                                activeOpacity={isLocked ? 1 : 0.8}
                                onPress={() => isLocked ? Alert.alert("Locked", `Earn ${lvl.minPoints} points to unlock!`) : router.push(lvl.path)}
                            >
                                <View style={[styles.levelCard, isLocked && styles.lockedCard]}>
                                    <View
                                        style={[styles.levelIconBox, { backgroundColor: isLocked ? "rgba(255,255,255,0.05)" : `${lvl.color}20` }]}
                                    >
                                        <Ionicons name={isLocked ? "lock-closed" : lvl.icon} size={28} color={isLocked ? "rgba(255,255,255,0.2)" : lvl.color} />
                                    </View>
                                    <View style={styles.levelContent}>
                                        <Text style={[styles.levelTitleText, isLocked && styles.lockedText]}>{lvl.title}</Text>
                                        <Text style={styles.levelDescText}>{isLocked ? `Unlocked at ${lvl.minPoints} pts` : lvl.desc}</Text>
                                    </View>
                                    {!isLocked && <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.2)" />}
                                </View>
                            </TouchableOpacity>
                        );
                    })}

                    <View style={[styles.sectionHeader, { marginTop: 30 }]}>
                        <Text style={styles.sectionTitle}>Pro Challenges</Text>
                        <Text style={styles.sectionSubtitle}>Test your mastery</Text>
                    </View>

                    <View style={styles.challengeGrid}>
                        {proChallenges.map((ch) => {
                            const isLocked = points < ch.minPoints;
                            return (
                                <TouchableOpacity
                                    key={ch.id}
                                    style={[styles.challengeCard, isLocked && styles.lockedCard]}
                                    activeOpacity={isLocked ? 1 : 0.8}
                                    onPress={() => isLocked ? Alert.alert("Locked", `Earn ${ch.minPoints} points to unlock!`) : router.push(ch.path)}
                                >
                                    <LinearGradient
                                        colors={isLocked ? ["rgba(255,255,255,0.05)", "rgba(255,255,255,0.02)"] : [`${ch.color}15`, `${ch.color}05`]}
                                        style={styles.challengeInner}
                                    >
                                        <Ionicons name={isLocked ? "lock-closed" : ch.icon} size={32} color={isLocked ? "rgba(255,255,255,0.2)" : ch.color} />
                                        <Text style={[styles.challengeTitle, isLocked && styles.lockedText]}>{ch.title}</Text>
                                        <Text style={styles.challengeDesc}>{isLocked ? `${ch.minPoints} pts` : ch.desc}</Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <View style={[styles.sectionHeader, { marginTop: 30 }]}>
                        <Text style={styles.sectionTitle}>AI Lab</Text>
                        <Text style={styles.sectionSubtitle}>Experimental Sign Recognition</Text>
                    </View>

                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => router.push("/gesturePractice")}
                    >
                        <LinearGradient
                            colors={["rgba(255,68,170,0.1)", "rgba(0,210,255,0.1)"]}
                            style={styles.aiLabCard}
                        >
                            <View style={styles.aiLabIconBox}>
                                <Ionicons name="hardware-chip-outline" size={32} color="#ff44aa" />
                            </View>
                            <View style={styles.levelContent}>
                                <Text style={styles.levelTitleText}>Gesture Practice</Text>
                                <Text style={styles.levelDescText}>Real-time AI Camera Recognition (A & B)</Text>
                            </View>
                            <View style={styles.statusRow}>
                                <View style={styles.betaBadge}>
                                    <Text style={styles.betaText}>BETA</Text>
                                </View>
                                <Ionicons name="chevron-forward" size={20} color="#ff44aa" />
                            </View>
                        </LinearGradient>
                    </TouchableOpacity>

                    <View style={{ height: 100 }} />
                </Animated.View>
            </Animated.ScrollView>

            {showCamera && (
                <View style={styles.cameraContainer}>
                    <CameraView style={styles.camera} facing="back" />
                    <TouchableOpacity
                        style={styles.closeCameraBtn}
                        onPress={() => setShowCamera(false)}
                    >
                        <Ionicons name="close-circle" size={50} color="#fff" />
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#0d001a" },
    bgGradient: { ...StyleSheet.absoluteFillObject },
    header: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        backgroundColor: "rgba(13, 0, 26, 0.8)",
    },
    headerContent: {
        height: 60,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
    },
    logoGroup: { flexDirection: "row", alignItems: "center" },
    logoCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(255,68,170,0.15)",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 10,
        borderWidth: 1,
        borderColor: "rgba(255,68,170,0.3)",
    },
    logoText: {
        fontSize: 20,
        fontWeight: "900",
        color: "#fff",
        letterSpacing: 1,
    },
    cameraBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "rgba(255,255,255,0.1)",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    scrollContent: { paddingTop: 120, paddingHorizontal: 20 },

    progressCard: {
        borderRadius: 30,
        padding: 25,
        marginBottom: 30,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    progressHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        marginBottom: 25,
    },
    greetingText: { color: "rgba(255,255,255,0.6)", fontSize: 16 },
    userNameText: { color: "#fff", fontSize: 24, fontWeight: "900", marginTop: 4 },
    pointsBadge: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(0,0,0,0.3)",
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    pointsText: {
        color: "#ffcc00",
        fontWeight: "900",
        fontSize: 18,
        marginLeft: 6,
    },
    dailyGoalContainer: { marginTop: 10 },
    goalInfo: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 10,
    },
    goalLabel: { color: "#fff", fontWeight: "700", opacity: 0.8 },
    goalValue: { color: "#ff44aa", fontWeight: "900" },
    progressBarBase: {
        height: 10,
        backgroundColor: "rgba(255,255,255,0.05)",
        borderRadius: 5,
        overflow: "hidden",
    },
    progressBarFill: {
        height: "100%",
        backgroundColor: "#ff44aa",
        borderRadius: 5,
    },
    goalHint: {
        color: "rgba(255,255,255,0.4)",
        fontSize: 12,
        marginTop: 10,
        fontWeight: "600",
    },

    sectionHeader: { marginBottom: 20 },
    sectionTitle: {
        fontSize: 24,
        fontWeight: "900",
        color: "#fff",
        letterSpacing: -0.5,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: "rgba(255,255,255,0.4)",
        marginTop: 4,
        fontWeight: "600",
    },

    levelCard: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.04)",
        padding: 18,
        borderRadius: 25,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.05)",
    },
    levelIconBox: {
        width: 60,
        height: 60,
        borderRadius: 20,
        justifyContent: "center",
        alignItems: "center",
        marginRight: 15,
    },
    levelContent: { flex: 1 },
    levelTitleText: { color: "#fff", fontSize: 18, fontWeight: "800" },
    levelDescText: {
        color: "rgba(255,255,255,0.4)",
        fontSize: 14,
        marginTop: 4,
        fontWeight: "500",
    },

    challengeGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        gap: 15,
    },
    challengeCard: {
        width: (width - 55) / 2,
        aspectRatio: 0.9,
        borderRadius: 25,
        overflow: "hidden",
    },
    challengeInner: {
        flex: 1,
        padding: 20,
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.05)",
    },
    challengeTitle: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "900",
        marginTop: 15,
        textAlign: "center",
    },
    challengeDesc: {
        color: "rgba(255,255,255,0.4)",
        fontSize: 12,
        marginTop: 6,
        textAlign: "center",
        fontWeight: "600",
    },

    cameraContainer: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "#000",
        zIndex: 1000,
    },
    camera: { flex: 1 },
    closeCameraBtn: {
        position: "absolute",
        bottom: 40,
        alignSelf: "center",
        zIndex: 1001,
    },
    lockedCard: {
        opacity: 0.6,
        borderColor: "rgba(255,255,255,0.05)",
    },
    lockedText: {
        color: "rgba(255,255,255,0.4)",
    },
    aiLabCard: {
        flexDirection: "row",
        alignItems: "center",
        padding: 22,
        borderRadius: 25,
        borderWidth: 1,
        borderColor: "rgba(255,68,170,0.2)",
    },
    aiLabIconBox: {
        width: 65,
        height: 65,
        borderRadius: 22,
        backgroundColor: "rgba(255,68,170,0.1)",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 15,
        borderWidth: 1,
        borderColor: "rgba(255,68,170,0.2)",
    },
    statusRow: {
        alignItems: "flex-end",
        gap: 8,
    },
    betaBadge: {
        backgroundColor: "rgba(255,68,170,0.2)",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    betaText: {
        color: "#ff44aa",
        fontSize: 10,
        fontWeight: "900",
    },
});

export default HomeScreen;
