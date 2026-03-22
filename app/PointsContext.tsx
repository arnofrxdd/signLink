import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, ReactNode, useContext, useEffect, useState } from "react";

type PointsContextType = {
    points: number;
    addPoints: (pts: number) => void;
    setPoints: (pts: number) => void;
    resetPoints: () => void;
};

const PointsContext = createContext<PointsContextType | undefined>(undefined);

export const PointsProvider = ({ children }: { children: ReactNode }) => {
    const [points, setPointsState] = useState(0);

    // Load points on mount
    useEffect(() => {
        const loadPoints = async () => {
            try {
                const savedPoints = await AsyncStorage.getItem("user_points");
                if (savedPoints !== null) {
                    setPointsState(parseInt(savedPoints, 10));
                }
            } catch (e) {
                console.error("Failed to load points", e);
            }
        };
        loadPoints();
    }, []);

    // Save points whenever they change
    const updatePoints = async (newPoints: number) => {
        setPointsState(newPoints);
        try {
            await AsyncStorage.setItem("user_points", newPoints.toString());
        } catch (e) {
            console.error("Failed to save points", e);
        }
    };

    const addPoints = (pts: number) => updatePoints(points + pts);
    const setPoints = (pts: number) => updatePoints(pts);
    const resetPoints = () => updatePoints(0);

    return (
        <PointsContext.Provider value={{ points, addPoints, setPoints, resetPoints }}>
            {children}
        </PointsContext.Provider>
    );
};

export const usePoints = () => {
    const context = useContext(PointsContext);
    if (!context) throw new Error("usePoints must be used within PointsProvider");
    return context;
};
