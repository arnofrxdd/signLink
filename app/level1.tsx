import { ResizeMode, Video } from "expo-av";
import { LinearGradient } from "expo-linear-gradient";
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
import { getVideoByLetter } from "../utils/videoLoader";
const { width, height } = Dimensions.get("window");
const Alphabets = `ABCDEFGHIJKLMNOPQRSTUVWXYZ`;

const quizData = Alphabets.split("").map((char) => ({
  type: "video",
  video: getVideoByLetter(char), // Using utility function
  question: `Identify the letter?`,
  answer: char,
  options: [
    char,
    String.fromCharCode(((char.charCodeAt(0) - 65 + 1) % 26) + 65), // Next letter
    String.fromCharCode(((char.charCodeAt(0) - 65 + 2) % 26) + 65), // Next to next letter
    String.fromCharCode(((char.charCodeAt(0) - 65 + 3) % 26) + 65), // Next to next to next letter
  ].sort(() => Math.random() - 0.5), // Shuffle options
}));

const Learning = () => {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState(false);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const videoRef = useRef<Video>(null);

  const currentQuestion = quizData[current];
  const progress = (current + 1) / quizData.length;

  useEffect(() => {
    if (currentQuestion.type === "video" && videoRef.current) {
      videoRef.current.replayAsync().catch(() => {});
    }
  }, [current, currentQuestion.type]);

  const handleNext = () => {
    if (!selected) return;
    setFeedback(true);
    const isCorrect = selected === currentQuestion.answer;

    if (isCorrect) {
      Animated.spring(scaleAnim, { toValue: 1.1, useNativeDriver: true }).start(
        () => {
          Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
          }).start(() => nextQuestion());
        }
      );
    } else {
      shakeAnim.setValue(0);
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 10,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start(() => nextQuestion());
    }
  };

  useEffect(() => {
    setTimeout(() => {
      handleNext();
    }, 200);
  }, [selected]);

  const nextQuestion = () => {
    setSelected(null);
    setFeedback(false);
    if (current < quizData.length - 1) setCurrent(current + 1);
    else alert("🎉 Quiz Finished!");
  };

  const renderOptions = () =>
    currentQuestion.options.map((option, index) => {
      const isSelected = selected === option;
      const isCorrect = option === currentQuestion.answer;
      let animatedStyle = {};
      if (feedback && isSelected) {
        animatedStyle = isCorrect
          ? { transform: [{ scale: scaleAnim }] }
          : { transform: [{ translateX: shakeAnim }] };
      }

      return (
        <Animated.View
          key={index}
          style={[styles.optionWrapper, animatedStyle]}
        >
          <TouchableOpacity
            style={[
              styles.option,
              isSelected && !feedback ? styles.selectedPending : null,
              feedback &&
                isSelected &&
                (isCorrect ? styles.correct : styles.wrong),
            ]}
            onPress={() => {
              setSelected(option);
            }}
            // onPress={}
          >
            <Text style={styles.optionText}>{option}</Text>
          </TouchableOpacity>
        </Animated.View>
      );
    });
  return (
    <LinearGradient colors={["#0d001a", "#4b0073"]} style={styles.container}>
      <View style={styles.header}>
        <ProgressBar
          progress={progress}
          color="#ff44aa"
          style={styles.progress}
        />
        <Text style={styles.counter}>
          {current + 1} / {quizData.length}
        </Text>
      </View>

      {currentQuestion.type === "video" && (
        <View style={styles.videoContainer}>
          <Video
            ref={videoRef}
            source={currentQuestion.video}
            style={styles.video}
            resizeMode={ResizeMode.CONTAIN}
            isLooping
            useNativeControls={false}
          />
        </View>
      )}

      <ScrollView
        style={styles.quizContainer}
        contentContainerStyle={{ paddingVertical: 20 }}
      >
        <Text style={styles.questionText}>{currentQuestion.question}</Text>
        {renderOptions()}
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 40, paddingHorizontal: 10 },
  header: { marginBottom: 15 },
  progress: { height: 8, borderRadius: 5, marginBottom: 10 },
  counter: { alignSelf: "flex-end", color: "#fff", fontSize: 14 },

  videoContainer: {
    width: width * 0.9,
    aspectRatio: 600 / 900, // maintain video aspect ratio
    maxHeight: height * 0.45, // optional: prevent huge videos on big screens
    alignSelf: "center",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000",
    marginBottom: 20,
  },
  video: { width: "100%", height: "100%" },

  quizContainer: { flex: 1 },
  questionText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: "center",
  },
  optionWrapper: { width: "100%" },
  option: {
    backgroundColor: "#331155",
    padding: 14,
    borderRadius: 12,
    marginVertical: 6,
  },
  optionText: { color: "#fff", fontSize: 16, textAlign: "center" },
  selectedPending: { backgroundColor: "#6a3b9f" },
  correct: { backgroundColor: "#28a745" },
  wrong: { backgroundColor: "#dc3545" },

  bottom: { marginTop: 20, alignItems: "center", marginBottom: 20 },
  nextBtn: {
    backgroundColor: "#ff44aa",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    width: "60%",
  },
  nextText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});

export default Learning;
