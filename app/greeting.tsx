import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';

const { width, height } = Dimensions.get('window');

export default function GreetingScreen({ onFinish }: { onFinish: () => void }) {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.8)).current;
    const textAnim = useRef(new Animated.Value(0)).current;
    const iconRotate = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.sequence([
            // 1. Initial fade in and scale up logo
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    friction: 4,
                    useNativeDriver: true,
                }),
            ]),
            // 2. Rotate icon slightly and show text
            Animated.parallel([
                Animated.timing(iconRotate, {
                    toValue: 1,
                    duration: 800,
                    useNativeDriver: true,
                }),
                Animated.timing(textAnim, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
            ]),
            // 3. Wait a moment
            Animated.delay(1200),
            // 4. Fade everything out
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 800,
                useNativeDriver: true,
            }),
        ]).start(() => {
            onFinish();
        });
    }, []);

    const rotate = iconRotate.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '15deg'],
    });

    const textTranslateY = textAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [20, 0],
    });

    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['#0d001a', '#1a0033', '#000000']}
                style={StyleSheet.absoluteFill}
            />

            <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
                <View style={styles.logoWrapper}>
                    <Animated.View style={{ transform: [{ rotate }] }}>
                        <LinearGradient
                            colors={['#ff44aa', '#9944ff']}
                            style={styles.logoCircle}
                        >
                            <Ionicons name="bulb" size={80} color="#fff" />
                        </LinearGradient>
                    </Animated.View>
                    <View style={styles.glow} />
                </View>

                <Animated.View style={{ opacity: textAnim, transform: [{ translateY: textTranslateY }] }}>
                    <Text style={styles.title}>SignLink</Text>
                    <Text style={styles.subtitle}>Unlock a world of silence</Text>
                </Animated.View>
            </Animated.View>

            <Animated.View style={[styles.footer, { opacity: textAnim }]}>
                <Text style={styles.footerText}>Made for Accessibility</Text>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#0d001a',
    },
    content: {
        alignItems: 'center',
    },
    logoWrapper: {
        marginBottom: 30,
        position: 'relative',
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoCircle: {
        width: 160,
        height: 160,
        borderRadius: 80,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 20,
        shadowColor: '#ff44aa',
        shadowOpacity: 0.5,
        shadowRadius: 20,
    },
    glow: {
        position: 'absolute',
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(255, 68, 170, 0.1)',
        zIndex: -1,
    },
    title: {
        fontSize: 48,
        fontWeight: '900',
        color: '#fff',
        textAlign: 'center',
        letterSpacing: -1,
    },
    subtitle: {
        fontSize: 18,
        color: 'rgba(255,255,255,0.5)',
        textAlign: 'center',
        marginTop: 10,
        fontWeight: '600',
    },
    footer: {
        position: 'absolute',
        bottom: 50,
    },
    footerText: {
        color: 'rgba(255,255,255,0.3)',
        fontSize: 12,
        fontWeight: '800',
        textTransform: 'uppercase',
        letterSpacing: 2,
    },
});
