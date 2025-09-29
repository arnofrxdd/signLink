/**
 * Video loader utility for dynamically importing videos
 */

// Helper function to create video maps

// Pre-built alphabet video map
export const alphabetVideoMap = {
  A: require("../letter-vids/A.mp4"),
  B: require("../letter-vids/B.mp4"),
  C: require("../letter-vids/C.mp4"),
  D: require("../letter-vids/D.mp4"),
  E: require("../letter-vids/E.mp4"),
  F: require("../letter-vids/F.mp4"),
  G: require("../letter-vids/G.mp4"),
  H: require("../letter-vids/H.mp4"),
  I: require("../letter-vids/I.mp4"),
  J: require("../letter-vids/J.mp4"),
  K: require("../letter-vids/K.mp4"),
  L: require("../letter-vids/L.mp4"),
  M: require("../letter-vids/M.mp4"),
  N: require("../letter-vids/N.mp4"),
  O: require("../letter-vids/O.mp4"),
  P: require("../letter-vids/P.mp4"),
  Q: require("../letter-vids/Q.mp4"),
  R: require("../letter-vids/R.mp4"),
  S: require("../letter-vids/S.mp4"),
  T: require("../letter-vids/T.mp4"),
  U: require("../letter-vids/U.mp4"),
  V: require("../letter-vids/V.mp4"),
  W: require("../letter-vids/W.mp4"),
  X: require("../letter-vids/X.mp4"),
  Y: require("../letter-vids/Y.mp4"),
  Z: require("../letter-vids/Z.mp4"),
};

// Function to get video source by letter
export const getVideoByLetter = (letter: string) => {
  return alphabetVideoMap[letter as keyof typeof alphabetVideoMap];
};

// Async video loader (for future use with remote videos)
export const loadVideoAsync = async (letter: string): Promise<any> => {
  return new Promise((resolve, reject) => {
    try {
      const video = getVideoByLetter(letter);
      if (video) {
        resolve(video);
      } else {
        reject(new Error(`Video not found for letter: ${letter}`));
      }
    } catch (error) {
      reject(error);
    }
  });
};