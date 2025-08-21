
"use client";

import type { TrafficLightThresholds } from '@/lib/types';

const TRAFFIC_LIGHT_KEY = 'financeflow-traffic-light-thresholds';

const initialThresholds: TrafficLightThresholds = {
    red: { upper: 80 },
    yellow: { lower: 80, upper: 95 },
    green: { lower: 95 }
};

const isServer = typeof window === 'undefined';

export const initializeSettings = () => {
    if (isServer) return;
    if (!localStorage.getItem(TRAFFIC_LIGHT_KEY)) {
        localStorage.setItem(TRAFFIC_LIGHT_KEY, JSON.stringify(initialThresholds));
    }
};

export const getTrafficLightThresholds = (): TrafficLightThresholds => {
    if (isServer) return initialThresholds; // Return default for SSR
    initializeSettings();
    const data = localStorage.getItem(TRAFFIC_LIGHT_KEY);
    return data ? JSON.parse(data) : initialThresholds;
};

export const saveTrafficLightThresholds = (thresholds: TrafficLightThresholds) => {
    if (isServer) return;
    localStorage.setItem(TRAFFIC_LIGHT_KEY, JSON.stringify(thresholds));
    window.dispatchEvent(new Event('storage')); // Notify other tabs
};
