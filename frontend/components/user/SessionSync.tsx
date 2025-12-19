"use client";

import { useSession } from "next-auth/react";
import { useEffect, useRef } from "react";

export default function SessionSync() {
    const { data: session, status } = useSession();
    const syncedRef = useRef(false);

    useEffect(() => {
        if (status === 'authenticated' && session?.user && !syncedRef.current) {
            const sync = async () => {
                try {
                    // @ts-ignore
                    const { googleId, githubId, email, name } = session.user;

                    let endpoint = '';
                    let body = {};

                    if (googleId) {
                        endpoint = 'google-sync';
                        body = { email, name, googleId };
                    } else if (githubId) {
                        endpoint = 'github-sync';
                        body = { email, name, githubId };
                    }

                    if (endpoint) {
                        console.log(`[SessionSync] Syncing ${endpoint} with backend...`);
                        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

                        await fetch(`${apiUrl}/users/${endpoint}`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json'
                            },
                            credentials: 'include', // Important: This ensures the backend cookie is set on the browser
                            body: JSON.stringify(body)
                        });

                        console.log("[SessionSync] Backend session synchronized successfully");
                        syncedRef.current = true;
                    }
                } catch (e) {
                    console.error("[SessionSync] Sync failed:", e);
                }
            };

            sync();
        }
    }, [session, status]);

    return null;
}
