import { Link } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome 👋</Text>

      <TouchableOpacity style={styles.btn}>
        <Link href={"/learning"} style={styles.btnText}>
          Go to Learning
        </Link>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn}>
        <Link href="/level1" style={styles.btnText}>
          Go to Level 1
        </Link>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0d001a",
  },
  title: { fontSize: 24, color: "#fff", marginBottom: 20 },
  btn: {
    backgroundColor: "#ff44aa",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  btnText: { color: "#fff", fontSize: 18 },
});
