import { auth } from "@/lib/auth";
import { NextRequest } from "next/server";

export async function getCurrentUser(request: NextRequest) {
    try {
        const session = await auth.api.getSession({
            headers: request.headers,
        });

        if (!session?.user) {
            return null;
        }

        return session.user;
    } catch (error) {
        console.error("Error getting current user:", error);
        return null;
    }
}

export async function requireAuth(request: NextRequest) {
    const user = await getCurrentUser(request);

    if (!user) {
        throw new Error("Authentication required");
    }

    return user;
}