import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import React, { useEffect, useRef, useState } from "react";
import {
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
const { width, height } = Dimensions.get("window");
const Alphabets = `ABCDEFGHIJKLMNOPQRSTUVWXYZ`;

const quizData = Alphabets.split("").map((char) => ({
  type: "video",
  video: getVideoByLetter(char), // Using utility function
  question: `This is letter ` + char,
}));

const Learning = () => {
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(false);

  const currentQuestion = quizData[current];
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const player = useVideoPlayer(currentQuestion.video, (p) => {
    p.loop = true;
    p.play();
  });
  const progress = (current + 1) / quizData.length;

  useEffect(() => {
    if (currentQuestion.type === "video") {
      player.play();
    }
    setTimeout(() => {
      setSelected("hi");
    }, 1000);
  }, [current, currentQuestion.type, player]);

  const handleNext = () => {
    if (!selected) return;
    setFeedback(true);
    Animated.spring(scaleAnim, { toValue: 1.1, useNativeDriver: true }).start(
      () => {
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
        }).start(() => nextQuestion());
      }
    );
  };

  const nextQuestion = () => {
    setSelected(null);
    setFeedback(false);
    if (current < quizData.length - 1) setCurrent(current + 1);
    else alert("🎉 Hurray!");
  };

  return (
    <LinearGradient colors={["#0d001a", "#1a0033"]} style={styles.container}>
      <SafeAreaView style={styles.headerSafe}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={28} color="#ff44aa" />
          </TouchableOpacity>
          <View style={styles.headerTextGroup}>
            <Text style={styles.counter}>Fundamentals</Text>
            <Text style={styles.counterSmall}>{current + 1} / {quizData.length}</Text>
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

      <ScrollView style={styles.contentScroll} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 20 }}>
        <Text style={styles.questionText}>{currentQuestion.question}</Text>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.nextBtn}
          onPress={handleNext}
        >
          <Text style={styles.nextText}>
            {current === quizData.length - 1 ? "Finish" : "Next Letter"}
          </Text>
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerSafe: { paddingHorizontal: 20, paddingTop: 10, marginBottom: 20 },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  backBtn: { width: 45, height: 45, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.05)', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  headerTextGroup: { flex: 1 },
  progress: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)' },
  counter: { color: "#fff", fontSize: 18, fontWeight: '800' },
  counterSmall: { color: "#ff44aa", fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },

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

  contentScroll: { flex: 1 },
  questionText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "900",
    marginBottom: 25,
    textAlign: "center",
  },

  bottomBar: { padding: 20, paddingBottom: 40, alignItems: "center" },
  nextBtn: {
    backgroundColor: "#ff44aa",
    paddingVertical: 18,
    borderRadius: 22,
    alignItems: "center",
    width: "100%",
    elevation: 10,
    shadowColor: '#ff44aa',
    shadowOpacity: 0.4,
    shadowRadius: 10
  },
  nextText: { color: "#fff", fontSize: 18, fontWeight: "900", letterSpacing: 1 },
});

export default Learning;
