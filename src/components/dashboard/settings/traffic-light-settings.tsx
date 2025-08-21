
"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Save, AlertTriangle, X } from 'lucide-react';
import type { TrafficLightThresholds } from '@/lib/types';
import { getTrafficLightThresholds, saveTrafficLightThresholds } from '@/lib/mock-settings-db';
import { useTranslation } from '@/contexts/language-context';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useRouter } from 'next/navigation';


export function TrafficLightSettings() {
    const { t } = useTranslation();
    const router = useRouter();
    const { toast } = useToast();
    const [thresholds, setThresholds] = useState<TrafficLightThresholds>(getTrafficLightThresholds());
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setThresholds(getTrafficLightThresholds());
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        const [color, key] = name.split('.');
        const numericValue = value === '' ? '' : Number(value);

        setThresholds(prev => ({
            ...prev,
            [color]: {
                ...prev[color as keyof TrafficLightThresholds],
                [key]: numericValue,
            }
        }));
    };

    const validateAndSaveChanges = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const { red, yellow, green } = thresholds;

        // Convert empty strings to numbers for validation
        const redUpper = Number(red.upper);
        const yellowLower = Number(yellow.lower);
        const yellowUpper = Number(yellow.upper);
        const greenLower = Number(green.lower);
        
        if (isNaN(redUpper) || isNaN(yellowLower) || isNaN(yellowUpper) || isNaN(greenLower)) {
            setError(t('thresholdsRequired'));
            return;
        }

        if (redUpper <= 0 || yellowLower <= 0 || yellowUpper <= 0 || greenLower <= 0) {
             setError(t('thresholdsPositive'));
             return;
        }
        
        // Corrected Validation: Allow equality for boundaries.
        if (redUpper > yellowLower || yellowLower >= yellowUpper || yellowUpper > greenLower) {
            setError(t('thresholdsOrder'));
            return;
        }

        saveTrafficLightThresholds(thresholds);
        toast({
            title: t('settingsSaved'),
            description: t('trafficLightSettingsDesc'),
        });
    };


    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('trafficLightThresholds')}</CardTitle>
                <CardDescription>{t('trafficLightThresholdsDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={validateAndSaveChanges} className="space-y-8">
                    {error && (
                        <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle>{t('validationError')}</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                    <div className="space-y-6">
                        {/* Red Threshold */}
                        <div>
                            <h3 className="font-semibold text-lg mb-2">{t('redThreshold')} (0% - X%)</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                <div className="space-y-2">
                                    <Label htmlFor="red.upper">{t('upperLimit')}</Label>
                                    <Input
                                        id="red.upper"
                                        name="red.upper"
                                        type="number"
                                        value={thresholds.red.upper}
                                        onChange={handleInputChange}
                                        placeholder="80"
                                        required
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="h-6 w-6 rounded-full bg-red-500" />
                                    <p className="text-sm text-muted-foreground">{t('redThresholdDesc')}</p>
                                </div>
                            </div>
                        </div>

                        {/* Yellow Threshold */}
                         <div>
                            <h3 className="font-semibold text-lg mb-2">{t('yellowThreshold')} (X% - Y%)</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                <div className="space-y-2">
                                    <Label htmlFor="yellow.lower">{t('lowerLimit')}</Label>
                                    <Input
                                        id="yellow.lower"
                                        name="yellow.lower"
                                        type="number"
                                        value={thresholds.yellow.lower}
                                        onChange={handleInputChange}
                                        placeholder="80"
                                        required
                                    />
                                </div>
                                 <div className="space-y-2">
                                    <Label htmlFor="yellow.upper">{t('upperLimit')}</Label>
                                    <Input
                                        id="yellow.upper"
                                        name="yellow.upper"
                                        type="number"
                                        value={thresholds.yellow.upper}
                                        onChange={handleInputChange}
                                        placeholder="95"
                                        required
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="h-6 w-6 rounded-full bg-yellow-500" />
                                    <p className="text-sm text-muted-foreground">{t('yellowThresholdDesc')}</p>
                                </div>
                            </div>
                        </div>

                         {/* Green Threshold */}
                        <div>
                            <h3 className="font-semibold text-lg mb-2">{t('greenThreshold')} (> Y%)</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                                <div className="space-y-2">
                                    <Label htmlFor="green.lower">{t('lowerLimit')}</Label>
                                    <Input
                                        id="green.lower"
                                        name="green.lower"
                                        type="number"
                                        value={thresholds.green.lower}
                                        onChange={handleInputChange}
                                        placeholder="95"
                                        required
                                    />
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="h-6 w-6 rounded-full bg-green-500" />
                                    <p className="text-sm text-muted-foreground">{t('greenThresholdDesc')}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => router.back()}>
                            <X className="mr-2 h-4 w-4" />
                            {t('exit')}
                        </Button>
                        <Button type="submit">
                            <Save className="mr-2 h-4 w-4" />
                            {t('saveThresholds')}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
